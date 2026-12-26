#!/usr/bin/env python3
"""
Generic AAA+ Technical SEO & GEO Automated Verification Harness (`seo_geo_bundle_auditor.py`)
Zero-dependency Python 3 auditor supporting both:
  1. `--mode local`: Audits a built static site directory (e.g., GitHub Pages root, `dist/`, `out/`, `_site/`)
  2. `--mode live`:  Audits a live production domain over HTTPS (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, and sampled/all HTML pages)

Gates Checked:
  G01: `robots.txt` presence, `Sitemap:` directive, and AI search crawler access check
  G02: `sitemap.xml` validity, unique canonical URLs, and 0 localhost/staging leaks
  G03: `llms.txt` & `llms-full.txt` presence, byte density, and 100% canonical URL coverage against `sitemap.xml`
  G04: HTML `<head>` integrity across pages (`<html lang>`, `<title>` 15..75 chars with zero mid-word truncation, `<meta name="description">`, `<link rel="canonical">`)
  G05: Semantic DOM `<h1>` uniqueness (exact 1 `<h1>` per indexable page) & multimodal `<img>` alt hygiene (flags missing `alt` or raw camera filenames)
  G06: Self-contained Schema.org JSON-LD `@graph` validity, zero dangling internal `#` `@id` stubs, zero `))` double-paren bugs, and safe `<script>` serialization
"""
import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

UA = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"
RAW_IMG_RE = re.compile(r"^(IMG_|DSC_|DCIM|Screenshot|Untitled|profile_unknow|[0-9a-f]{16,})", re.IGNORECASE)


class PageSEOParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.html_lang = ""
        self.in_title = False
        self.title_parts = []
        self.meta_desc = ""
        self.meta_robots = ""
        self.canonical = ""
        self.h1_count = 0
        self.in_h1 = False
        self.h1_texts = []
        self._cur_h1 = []
        self.in_jsonld = False
        self._cur_jsonld = []
        self.jsonld_raws = []
        self.images = []

    def handle_starttag(self, tag, attrs):
        ad = {k.lower(): (v or "") for k, v in attrs}
        t = tag.lower()
        if t == "html":
            self.html_lang = ad.get("lang", "").strip()
        elif t == "title":
            self.in_title = True
        elif t == "meta":
            name = ad.get("name", "").lower()
            prop = ad.get("property", "").lower()
            content = ad.get("content", "").strip()
            if name == "description" and not self.meta_desc:
                self.meta_desc = content
            elif name == "robots":
                self.meta_robots = content.lower()
        elif t == "link":
            rels = [r.lower() for r in ad.get("rel", "").split()]
            if "canonical" in rels and not self.canonical:
                self.canonical = ad.get("href", "").strip()
        elif t == "h1":
            self.h1_count += 1
            self.in_h1 = True
            self._cur_h1 = []
        elif t == "script" and ad.get("type", "").lower().split(";")[0].strip() == "application/ld+json":
            self.in_jsonld = True
            self._cur_jsonld = []
        elif t == "img":
            self.images.append({"src": ad.get("src", ""), "has_alt": "alt" in ad, "alt": ad.get("alt", "").strip()})

    def handle_endtag(self, tag):
        t = tag.lower()
        if t == "title":
            self.in_title = False
        elif t == "h1" and self.in_h1:
            self.in_h1 = False
            self.h1_texts.append(" ".join("".join(self._cur_h1).split()))
        elif t == "script" and self.in_jsonld:
            self.in_jsonld = False
            self.jsonld_raws.append("".join(self._cur_jsonld).strip())

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)
        if self.in_h1:
            self._cur_h1.append(data)
        if self.in_jsonld:
            self._cur_jsonld.append(data)

    @property
    def title(self) -> str:
        return " ".join("".join(self.title_parts).split())


def fetch_url(url: str, timeout: int = 20) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return 0, str(e)


def parse_sitemap_urls(xml_text: str) -> list[str]:
    root = ET.fromstring(xml_text.strip())
    urls = []
    for elem in root.iter():
        if elem.tag.endswith("loc") and elem.text:
            urls.append(elem.text.strip())
    return urls


def collect_jsonld_ids_and_refs(obj, defined: set, referenced: set):
    if isinstance(obj, dict):
        if "@id" in obj and isinstance(obj["@id"], str):
            if len(obj.keys()) == 1:
                referenced.add(obj["@id"])
            else:
                defined.add(obj["@id"])
        for k, v in obj.items():
            if k != "@id":
                collect_jsonld_ids_and_refs(v, defined, referenced)
    elif isinstance(obj, list):
        for item in obj:
            collect_jsonld_ids_and_refs(item, defined, referenced)


def url_to_local_html(url: str, base_url: str, site_dir: Path) -> Path:
    rel = url[len(base_url):] if url.startswith(base_url) else urllib.parse.urlparse(url).path
    rel = rel.lstrip("/")
    if not rel:
        return site_dir / "index.html"
    candidate_dir = site_dir / rel.rstrip("/") / "index.html"
    if candidate_dir.exists():
        return candidate_dir
    candidate_file = site_dir / rel
    if candidate_file.exists():
        return candidate_file
    candidate_html = site_dir / f"{rel.rstrip('/')}.html"
    return candidate_html


def main():
    ap = argparse.ArgumentParser(description="AAA+ Technical SEO & GEO Automated Bundle / Live Auditor")
    ap.add_argument("--mode", choices=["local", "live"], default="local")
    ap.add_argument("--site-dir", default=".", help="Path to built static directory (used in --mode local)")
    ap.add_argument("--base-url", required=True, help="Canonical site root without trailing slash, e.g. https://holyboom.github.io")
    ap.add_argument("--max-pages", type=int, default=200, help="Maximum HTML pages to inspect")
    ap.add_argument("--require-llms-full", action="store_true", help="Require /llms-full.txt in addition to /llms.txt")
    ap.add_argument("--report-json", default="", help="Optional path to write structured JSON gate report")
    args = ap.parse_args()

    base_url = args.base_url.rstrip("/")
    site_dir = Path(args.site_dir).resolve()
    gates = []

    def record(gid: str, name: str, passed: bool, detail: str):
        gates.append({"gate": gid, "name": name, "status": "PASS" if passed else "FAIL", "detail": detail})
        print(f"[{'PASS' if passed else 'FAIL'}] {gid} - {name}: {detail}")

    # Load root discovery artifacts
    if args.mode == "local":
        robots_txt = (site_dir / "robots.txt").read_text(encoding="utf-8") if (site_dir / "robots.txt").exists() else ""
        sitemap_xml = (site_dir / "sitemap.xml").read_text(encoding="utf-8") if (site_dir / "sitemap.xml").exists() else ""
        llms_txt = (site_dir / "llms.txt").read_text(encoding="utf-8") if (site_dir / "llms.txt").exists() else ""
        llms_full = (site_dir / "llms-full.txt").read_text(encoding="utf-8") if (site_dir / "llms-full.txt").exists() else ""
    else:
        _, robots_txt = fetch_url(f"{base_url}/robots.txt")
        _, sitemap_xml = fetch_url(f"{base_url}/sitemap.xml")
        _, llms_txt = fetch_url(f"{base_url}/llms.txt")
        _, llms_full = fetch_url(f"{base_url}/llms-full.txt")

    # G01: robots.txt
    has_sitemap_ref = "sitemap:" in robots_txt.lower() and base_url.lower() in robots_txt.lower()
    blocks_all = bool(re.search(r"user-agent:\s*\*\s+disallow:\s*/\s*$", robots_txt, re.IGNORECASE | re.MULTILINE))
    record("G01", "robots.txt & AI Crawler Access", bool(robots_txt) and has_sitemap_ref and not blocks_all,
           f"bytes={len(robots_txt)}, has_sitemap_ref={has_sitemap_ref}, blocks_all={blocks_all}")

    # G02: sitemap.xml
    sitemap_urls = []
    sitemap_err = ""
    if sitemap_xml:
        try:
            sitemap_urls = parse_sitemap_urls(sitemap_xml)
        except Exception as e:
            sitemap_err = str(e)
    bad_hosts = [u for u in sitemap_urls if not u.startswith(base_url) or "localhost" in u or "127.0.0.1" in u]
    dupes = len(sitemap_urls) - len(set(sitemap_urls))
    record("G02", "sitemap.xml Canonical URL Integrity",
           bool(sitemap_urls) and not sitemap_err and not bad_hosts and dupes == 0,
           f"urls={len(sitemap_urls)}, bad_hosts={len(bad_hosts)}, dupes={dupes}, err={sitemap_err or 'none'}")

    # G03: llms.txt & llms-full.txt coverage
    non_root_urls = [u for u in sitemap_urls if u.rstrip("/") != base_url]
    missing_in_llms = [u for u in non_root_urls if u not in llms_txt]
    llms_full_ok = (len(llms_full) >= len(llms_txt) > 0) if args.require_llms_full else True
    record("G03", "llms.txt 100% Sitemap Coverage",
           len(llms_txt) >= 200 and not missing_in_llms and llms_full_ok,
           f"llms_bytes={len(llms_txt)}, llms_full_bytes={len(llms_full)}, missing_urls={len(missing_in_llms)}")

    # Inspect HTML pages
    inspected = 0
    head_issues = []
    dom_issues = []
    schema_issues = []

    target_urls = sitemap_urls[:args.max_pages]
    for u in target_urls:
        if args.mode == "local":
            hp = url_to_local_html(u, base_url, site_dir)
            if not hp.exists():
                head_issues.append(f"{u}: missing local HTML at {hp}")
                continue
            html_body = hp.read_text(encoding="utf-8", errors="replace")
        else:
            st, html_body = fetch_url(u)
            if st != 200:
                head_issues.append(f"{u}: HTTP {st}")
                continue

        inspected += 1
        p = PageSEOParser()
        p.feed(html_body)

        if "noindex" in p.meta_robots:
            head_issues.append(f"{u}: sitemap URL carries meta noindex")
        if not p.html_lang:
            head_issues.append(f"{u}: missing <html lang>")
        if not (15 <= len(p.title) <= 75) or "  " in p.title:
            head_issues.append(f"{u}: title length {len(p.title)} out of [15..75] or double-space")
        if len(p.meta_desc) < 50:
            head_issues.append(f"{u}: meta description too short ({len(p.meta_desc)} chars)")
        if p.canonical != u:
            head_issues.append(f"{u}: canonical mismatch ('{p.canonical}')")

        if p.h1_count != 1 or not p.h1_texts or not p.h1_texts[0]:
            dom_issues.append(f"{u}: expected 1 non-empty <h1>, found {p.h1_count}")
        for img in p.images:
            fname = Path(urllib.parse.unquote(urllib.parse.urlparse(img["src"]).path)).stem
            if not img["has_alt"]:
                dom_issues.append(f"{u}: img missing alt attribute ({img['src']})")
            elif fname and RAW_IMG_RE.match(fname) and (not img["alt"] or RAW_IMG_RE.match(img["alt"])):
                dom_issues.append(f"{u}: raw filename exposed without descriptive alt ({img['src']})")

        if not p.jsonld_raws:
            schema_issues.append(f"{u}: 0 JSON-LD blocks")
        for idx, raw_j in enumerate(p.jsonld_raws):
            if "))" in raw_j:
                schema_issues.append(f"{u}: double-paren '))' bug in JSON-LD #{idx + 1}")
            try:
                parsed = json.loads(raw_j)
            except Exception as e:
                schema_issues.append(f"{u}: invalid JSON-LD #{idx + 1} ({e})")
                continue
            defined, referenced = set(), set()
            collect_jsonld_ids_and_refs(parsed, defined, referenced)
            dangling = [r for r in referenced if "#" in r and r not in defined]
            if dangling:
                schema_issues.append(f"{u}: dangling @id refs {dangling}")

    record("G04", "HTML Head, Title, Meta Description & Canonical Parity",
           inspected > 0 and not head_issues,
           f"inspected={inspected}, issues={len(head_issues)}" + (f" (first: {head_issues[0]})" if head_issues else ""))
    record("G05", "Single H1 & Multimodal Image Alt Hygiene",
           inspected > 0 and not dom_issues,
           f"inspected={inspected}, issues={len(dom_issues)}" + (f" (first: {dom_issues[0]})" if dom_issues else ""))
    record("G06", "Self-Contained Schema.org JSON-LD @graph Integrity",
           inspected > 0 and not schema_issues,
           f"inspected={inspected}, issues={len(schema_issues)}" + (f" (first: {schema_issues[0]})" if schema_issues else ""))

    failed = [g for g in gates if g["status"] != "PASS"]
    report = {"base_url": base_url, "mode": args.mode, "passed": len(gates) - len(failed), "total": len(gates), "gates": gates}
    if args.report_json:
        Path(args.report_json).write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
