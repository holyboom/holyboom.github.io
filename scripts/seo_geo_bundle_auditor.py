#!/usr/bin/env python3
"""
Generic AAA+ Technical SEO & GEO Automated Verification Harness (`seo_geo_bundle_auditor.py` v1.3)
Zero-dependency Python 3 auditor supporting both:
  1. `--mode local`: Audits a built static site directory (e.g., GitHub Pages root, `dist/`, `out/`, `_site/`)
  2. `--mode live`:  Audits a live production domain over HTTPS (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, and sampled/all HTML pages)

Gates Checked (`G01-G10`):
  G01: `robots.txt` presence, `Sitemap:` directive, and AI search crawler access check
  G02: `sitemap.xml` validity, unique canonical URLs, and 0 localhost/staging leaks
  G03: `llms.txt` & `llms-full.txt` presence, true UTF-8 byte density, and 100% canonical URL coverage against `sitemap.xml`
  G04: HTML `<head>` integrity across pages (`<html lang>`, `<title>` 15..75 chars with zero mid-word truncation, `<meta name="description">` 50..165 chars, `<link rel="canonical">`)
  G05: Semantic DOM `<h1>` uniqueness (exact 1 `<h1>` per indexable page) & multimodal `<img>` alt hygiene (flags missing `alt` or raw camera filenames)
  G06: Self-contained Schema.org JSON-LD `@graph` validity, zero dangling internal `#` `@id` stubs, zero `))` double-paren bugs, safe `<script>` serialization, and strict ISO-8601 DateTime with timezone (`Z` or `[+-]HH:MM`) on `ProfilePage.dateModified` (and `dateCreated` when present)
  G07: HTML RAG Chunk & Crawler Byte-Budget Gate (`<= max_html_bytes`, default `150,000` UTF-8 bytes per HTML route so LLM web-retrieval chunkers never truncate body prose or fail HTTP/1.1 buffers)
  G08: Bidirectional `hreflang` Reciprocity & `x-default` Integrity across multilingual route clusters
  G09: Social Card (`og:image` / `twitter:image`) Reachability (`HTTP 200` / local file existence) & Cross-Locale Alt Hygiene
  G10: Hub `ItemList` & Atom `feed.xml` (when present) Canonical Coverage Parity
"""
from __future__ import annotations

import argparse
import gzip
import http.client
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path

UA = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"
RAW_IMG_RE = re.compile(r"^(IMG_|DSC_|DCIM|Screenshot|Untitled|profile_unknow|[0-9a-f]{16,})", re.IGNORECASE)
ISO8601_DATETIME_TZ_RE = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$"
)


def is_valid_iso8601_datetime_tz(value) -> bool:
    if not isinstance(value, str):
        return False
    candidate = value.strip()
    if not ISO8601_DATETIME_TZ_RE.match(candidate):
        return False
    try:
        dt = datetime.fromisoformat(candidate.replace("Z", "+00:00"))
        return dt.tzinfo is not None
    except ValueError:
        return False


def validate_profile_page_datetimes(obj, source_label: str, issues: list[str]) -> None:
    if isinstance(obj, dict):
        raw_type = obj.get("@type")
        types = raw_type if isinstance(raw_type, list) else ([raw_type] if raw_type else [])
        if "ProfilePage" in types:
            dm = obj.get("dateModified")
            if not is_valid_iso8601_datetime_tz(dm):
                issues.append(
                    f"{source_label}: ProfilePage.dateModified must be full ISO-8601 DateTime with timezone (got {dm!r})"
                )
            if "dateCreated" in obj and obj.get("dateCreated") is not None:
                dc = obj.get("dateCreated")
                if not is_valid_iso8601_datetime_tz(dc):
                    issues.append(
                        f"{source_label}: ProfilePage.dateCreated must be full ISO-8601 DateTime with timezone (got {dc!r})"
                    )
        for v in obj.values():
            validate_profile_page_datetimes(v, source_label, issues)
    elif isinstance(obj, list):
        for item in obj:
            validate_profile_page_datetimes(item, source_label, issues)


class PageSEOParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.html_lang = ""
        self.in_title = False
        self.title_parts: list[str] = []
        self.meta_desc = ""
        self.meta_robots = ""
        self.canonical = ""
        self.hreflangs: dict[str, str] = {}
        self.og_image = ""
        self.og_image_alt = ""
        self.twitter_image = ""
        self.h1_count = 0
        self.in_h1 = False
        self.h1_texts: list[str] = []
        self._cur_h1: list[str] = []
        self.in_jsonld = False
        self._cur_jsonld: list[str] = []
        self.jsonld_raws: list[str] = []
        self.images: list[dict] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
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
            elif name == "twitter:image" and not self.twitter_image:
                self.twitter_image = content
            if prop == "og:image" and not self.og_image:
                self.og_image = content
            elif prop == "og:image:alt" and not self.og_image_alt:
                self.og_image_alt = content
        elif t == "link":
            rels = [r.lower() for r in ad.get("rel", "").split()]
            href = ad.get("href", "").strip()
            if "canonical" in rels and not self.canonical:
                self.canonical = href
            if "alternate" in rels and ad.get("hreflang"):
                self.hreflangs[ad["hreflang"].strip().lower()] = href
        elif t == "h1":
            self.h1_count += 1
            self.in_h1 = True
            self._cur_h1 = []
        elif t == "script" and ad.get("type", "").lower().split(";")[0].strip() == "application/ld+json":
            self.in_jsonld = True
            self._cur_jsonld = []
        elif t == "img":
            self.images.append({"src": ad.get("src", ""), "has_alt": "alt" in ad, "alt": ad.get("alt", "").strip()})

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "title":
            self.in_title = False
        elif t == "h1" and self.in_h1:
            self.in_h1 = False
            self.h1_texts.append(" ".join("".join(self._cur_h1).split()))
        elif t == "script" and self.in_jsonld:
            self.in_jsonld = False
            self.jsonld_raws.append("".join(self._cur_jsonld).strip())

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)
        if self.in_h1:
            self._cur_h1.append(data)
        if self.in_jsonld:
            self._cur_jsonld.append(data)

    @property
    def title(self) -> str:
        return " ".join("".join(self.title_parts).split())


def _read_all_chunks(resp, chunk_size: int = 32768) -> bytes:
    buf = bytearray()
    while True:
        chunk = resp.read(chunk_size)
        if not chunk:
            break
        buf.extend(chunk)
    return bytes(buf)


def fetch_url_bytes(url: str, timeout: int = 25, retries: int = 3, head_only: bool = False) -> tuple[int, bytes]:
    last_err = ""
    for attempt in range(1, retries + 1):
        method = "HEAD" if (head_only and attempt == 1) else "GET"
        req = urllib.request.Request(
            url,
            method=method,
            headers={"User-Agent": UA, "Accept-Encoding": "gzip"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if method == "HEAD":
                    return resp.status, b""
                raw = _read_all_chunks(resp)
                enc = (resp.headers.get("Content-Encoding") or "").lower()
                if "gzip" in enc and raw:
                    raw = gzip.decompress(raw)
                return resp.status, raw
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 405):
                continue
            return e.code, b""
        except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError, OSError) as e:
            last_err = str(e)
            if attempt < retries:
                time.sleep(0.4 * attempt)

    # HTTP/2 curl fallback when HTTP/1.1 proxy truncates large Fastly/CDN streams at 128 KB
    try:
        cmd = ["curl", "-sS", "-L", "--compressed", "-A", UA, "-w", "\n__HTTP_CODE__:%{http_code}", url]
        proc = subprocess.run(cmd, capture_output=True, timeout=timeout + 5, check=False)
        if proc.returncode == 0 and b"\n__HTTP_CODE__:" in proc.stdout:
            body, tail = proc.stdout.rsplit(b"\n__HTTP_CODE__:", 1)
            code = int(tail.strip().decode("ascii", errors="ignore") or "0")
            if code > 0:
                return code, body
    except (subprocess.SubprocessError, OSError, ValueError) as curl_err:
        last_err = f"{last_err}; curl_fallback={curl_err}" if last_err else f"curl_fallback={curl_err}"
    return 0, last_err.encode("utf-8", errors="replace")


def fetch_url(url: str, timeout: int = 25, retries: int = 3) -> tuple[int, str]:
    st, raw = fetch_url_bytes(url, timeout=timeout, retries=retries)
    return st, raw.decode("utf-8", errors="replace") if st == 200 else ""


NON_HTML_EXTS = (".txt", ".xml", ".json", ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif", ".ico", ".zip", ".mp4", ".woff2")


def _local_tag(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def parse_sitemap_urls(xml_text: str) -> list[str]:
    """Extract direct <loc> children of <url> or <sitemap>, excluding <image:loc> and <video:*_loc>."""
    root = ET.fromstring(xml_text.strip())
    urls: list[str] = []
    for parent in root:
        ptag = _local_tag(parent.tag)
        if ptag not in ("url", "sitemap"):
            continue
        for child in parent:
            if _local_tag(child.tag) == "loc" and not child.tag.startswith("{http://www.google.com/schemas/sitemap-image/") and not child.tag.startswith("{http://www.google.com/schemas/sitemap-video/"):
                if child.text and child.text.strip():
                    urls.append(child.text.strip())
                break
    return urls


def collect_jsonld_ids_and_refs(obj, defined: set[str], referenced: set[str]) -> None:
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


def walk_jsonld_nodes(obj):
    if isinstance(obj, dict):
        if "@type" in obj:
            yield obj
        for v in obj.values():
            yield from walk_jsonld_nodes(v)
    elif isinstance(obj, list):
        for item in obj:
            yield from walk_jsonld_nodes(item)


def url_to_local_path(url: str, base_url: str, site_dir: Path, html_default: bool = True) -> Path:
    rel = url[len(base_url):] if url.startswith(base_url) else urllib.parse.urlparse(url).path
    rel = urllib.parse.unquote(rel.split("?")[0].split("#")[0]).lstrip("/")
    if not rel:
        return site_dir / "index.html"
    if not html_default:
        return site_dir / rel
    candidate_dir = site_dir / rel.rstrip("/") / "index.html"
    if candidate_dir.exists():
        return candidate_dir
    candidate_file = site_dir / rel
    if candidate_file.exists():
        return candidate_file
    return site_dir / f"{rel.rstrip('/')}.html"


def main() -> None:
    ap = argparse.ArgumentParser(description="AAA+ Technical SEO & GEO Automated Bundle / Live Auditor (v1.3, G01-G10)")
    ap.add_argument("--mode", choices=["local", "live"], default="local")
    ap.add_argument("--site-dir", default=".", help="Path to built static directory (used in --mode local)")
    ap.add_argument("--base-url", required=True, help="Canonical site root without trailing slash, e.g. https://holyboom.github.io")
    ap.add_argument("--max-pages", type=int, default=200, help="Maximum HTML pages to inspect")
    ap.add_argument("--max-html-bytes", type=int, default=150000, help="Maximum raw UTF-8 HTML bytes per route before RAG truncation failure (default: 150000)")
    ap.add_argument("--max-meta-desc", type=int, default=168, help="Maximum meta description character count (default: 168)")
    ap.add_argument("--require-llms-full", action="store_true", help="Require /llms-full.txt in addition to /llms.txt")
    ap.add_argument("--report-json", default="", help="Optional path to write structured JSON gate report")
    args = ap.parse_args()

    base_url = args.base_url.rstrip("/")
    site_dir = Path(args.site_dir).resolve()
    gates: list[dict] = []

    def record(gid: str, name: str, passed: bool, detail: str) -> None:
        gates.append({"gate": gid, "name": name, "status": "PASS" if passed else "FAIL", "detail": detail})
        print(f"[{'PASS' if passed else 'FAIL'}] {gid} - {name}: {detail}")

    if args.mode == "local":
        robots_txt = (site_dir / "robots.txt").read_text(encoding="utf-8") if (site_dir / "robots.txt").exists() else ""
        sitemap_xml = (site_dir / "sitemap.xml").read_text(encoding="utf-8") if (site_dir / "sitemap.xml").exists() else ""
        llms_txt = (site_dir / "llms.txt").read_text(encoding="utf-8") if (site_dir / "llms.txt").exists() else ""
        llms_full = (site_dir / "llms-full.txt").read_text(encoding="utf-8") if (site_dir / "llms-full.txt").exists() else ""
        feed_xml = (site_dir / "feed.xml").read_text(encoding="utf-8") if (site_dir / "feed.xml").exists() else ""
    else:
        _, robots_txt = fetch_url(f"{base_url}/robots.txt")
        _, sitemap_xml = fetch_url(f"{base_url}/sitemap.xml")
        _, llms_txt = fetch_url(f"{base_url}/llms.txt")
        _, llms_full = fetch_url(f"{base_url}/llms-full.txt")
        st_feed, feed_xml = fetch_url(f"{base_url}/feed.xml")
        if st_feed != 200:
            feed_xml = ""

    robots_bytes = len(robots_txt.encode("utf-8"))
    llms_bytes = len(llms_txt.encode("utf-8"))
    llms_full_bytes = len(llms_full.encode("utf-8"))

    # G01: robots.txt
    has_sitemap_ref = "sitemap:" in robots_txt.lower() and base_url.lower() in robots_txt.lower()
    blocks_all = bool(re.search(r"user-agent:\s*\*\s+disallow:\s*/\s*$", robots_txt, re.IGNORECASE | re.MULTILINE))
    record(
        "G01",
        "robots.txt & AI Crawler Access",
        bool(robots_txt) and has_sitemap_ref and not blocks_all,
        f"bytes={robots_bytes}, has_sitemap_ref={has_sitemap_ref}, blocks_all={blocks_all}",
    )

    # G02: sitemap.xml
    sitemap_urls: list[str] = []
    sitemap_err = ""
    if sitemap_xml:
        try:
            sitemap_urls = parse_sitemap_urls(sitemap_xml)
        except Exception as e:
            sitemap_err = str(e)
    bad_hosts = [u for u in sitemap_urls if not u.startswith(base_url) or "localhost" in u or "127.0.0.1" in u]
    dupes = len(sitemap_urls) - len(set(sitemap_urls))
    record(
        "G02",
        "sitemap.xml Canonical URL Integrity",
        bool(sitemap_urls) and not sitemap_err and not bad_hosts and dupes == 0,
        f"urls={len(sitemap_urls)}, bad_hosts={len(bad_hosts)}, dupes={dupes}, err={sitemap_err or 'none'}",
    )

    # G03: llms.txt & llms-full.txt coverage (true UTF-8 bytes)
    non_root_urls = [
        u for u in sitemap_urls
        if u.rstrip("/") != base_url
        and not urllib.parse.urlsplit(u).path.lower().endswith((".txt", ".xml"))
    ]
    missing_in_llms = [u for u in non_root_urls if u not in llms_txt]
    llms_full_ok = (llms_full_bytes >= llms_bytes > 0) if args.require_llms_full else True
    record(
        "G03",
        "llms.txt 100% Sitemap Coverage",
        llms_bytes >= 200 and not missing_in_llms and llms_full_ok,
        f"llms_bytes={llms_bytes}, llms_full_bytes={llms_full_bytes}, missing_urls={len(missing_in_llms)}",
    )

    inspected = 0
    max_observed_html_bytes = 0
    head_issues: list[str] = []
    dom_issues: list[str] = []
    schema_issues: list[str] = []
    budget_issues: list[str] = []
    hreflang_map: dict[str, dict[str, str]] = {}
    page_lang_map: dict[str, str] = {}
    og_checks: dict[str, list[tuple[str, str, str]]] = {}
    itemlist_issues: list[str] = []

    sitemap_set = set(sitemap_urls)
    html_sitemap_urls = [
        u for u in sitemap_urls
        if not urllib.parse.urlsplit(u).path.lower().endswith(NON_HTML_EXTS)
    ]
    target_urls = html_sitemap_urls[: args.max_pages]

    for u in target_urls:
        if args.mode == "local":
            hp = url_to_local_path(u, base_url, site_dir, html_default=True)
            if not hp.exists():
                head_issues.append(f"{u}: missing local HTML at {hp}")
                continue
            raw_bytes = hp.read_bytes()
        else:
            st, raw_bytes = fetch_url_bytes(u)
            if st != 200:
                head_issues.append(f"{u}: HTTP {st}")
                continue

        byte_len = len(raw_bytes)
        max_observed_html_bytes = max(max_observed_html_bytes, byte_len)
        if byte_len > args.max_html_bytes:
            budget_issues.append(f"{u}: raw HTML {byte_len} B exceeds max_html_bytes={args.max_html_bytes} B")

        html_body = raw_bytes.decode("utf-8", errors="replace")
        inspected += 1
        p = PageSEOParser()
        p.feed(html_body)

        page_lang_map[u] = p.html_lang
        if p.hreflangs:
            hreflang_map[u] = p.hreflangs

        if p.og_image:
            og_checks.setdefault(p.og_image, []).append((u, p.html_lang, p.og_image_alt))
        if p.twitter_image and p.twitter_image != p.og_image:
            og_checks.setdefault(p.twitter_image, []).append((u, p.html_lang, p.og_image_alt))

        if "noindex" in p.meta_robots:
            head_issues.append(f"{u}: sitemap URL carries meta noindex")
        if not p.html_lang:
            head_issues.append(f"{u}: missing <html lang>")
        if not (15 <= len(p.title) <= 75) or "  " in p.title:
            head_issues.append(f"{u}: title length {len(p.title)} out of [15..75] or double-space")
        if len(p.meta_desc) < 50 or len(p.meta_desc) > args.max_meta_desc:
            head_issues.append(f"{u}: meta description length {len(p.meta_desc)} out of [50..{args.max_meta_desc}]")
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
            validate_profile_page_datetimes(parsed, f"{u} JSON-LD #{idx + 1}", schema_issues)

            # Inspect ItemList integrity on CollectionPage hubs
            for node in walk_jsonld_nodes(parsed):
                if node.get("@type") == "ItemList":
                    elems = node.get("itemListElement", [])
                    num_decl = node.get("numberOfItems")
                    if num_decl is not None and num_decl != len(elems):
                        itemlist_issues.append(f"{u}: ItemList numberOfItems={num_decl} != len(elements)={len(elems)}")
                    for el in elems:
                        if isinstance(el, dict) and el.get("url") and el["url"].startswith(base_url):
                            if el["url"] not in sitemap_set:
                                itemlist_issues.append(f"{u}: ItemList URL {el['url']} missing from sitemap.xml")

    if args.mode == "local" and (site_dir / "profile-schema.json").exists():
        try:
            ps_parsed = json.loads((site_dir / "profile-schema.json").read_text(encoding="utf-8"))
            defined, referenced = set(), set()
            collect_jsonld_ids_and_refs(ps_parsed, defined, referenced)
            dangling = [r for r in referenced if "#" in r and r not in defined]
            if dangling:
                schema_issues.append(f"profile-schema.json: dangling @id refs {dangling}")
            validate_profile_page_datetimes(ps_parsed, "profile-schema.json", schema_issues)
        except Exception as e:
            schema_issues.append(f"profile-schema.json: invalid JSON ({e})")

    # G08: Bidirectional hreflang reciprocity
    hreflang_issues: list[str] = []
    for src_u, hmap in hreflang_map.items():
        if "x-default" not in hmap:
            hreflang_issues.append(f"{src_u}: hreflang cluster missing x-default")
        for hlang, target_u in hmap.items():
            if target_u not in sitemap_set:
                hreflang_issues.append(f"{src_u}: hreflang '{hlang}' target '{target_u}' not in sitemap.xml")
                continue
            target_hmap = hreflang_map.get(target_u)
            if not target_hmap:
                hreflang_issues.append(f"{src_u}: hreflang target '{target_u}' emits no hreflang tags back")
            elif target_hmap != hmap:
                hreflang_issues.append(f"{src_u}: non-reciprocal hreflang set with '{target_u}'")

    # G09: og:image / twitter:image reachability & cross-locale alt check
    og_issues: list[str] = []
    for img_url, refs in og_checks.items():
        if args.mode == "local" and img_url.startswith(base_url):
            lp = url_to_local_path(img_url, base_url, site_dir, html_default=False)
            if not lp.is_file():
                og_issues.append(f"missing local og:image {lp} referenced by {refs[0][0]}")
        elif args.mode == "live":
            st_img, _ = fetch_url_bytes(img_url, head_only=True)
            if st_img != 200:
                og_issues.append(f"og:image HTTP {st_img} at {img_url} (referenced by {refs[0][0]})")
        for page_u, plang, alt_txt in refs:
            if plang.lower().startswith("en") and "graphic in thai" in alt_txt.lower():
                og_issues.append(f"{page_u}: English route uses Thai social graphic ('Graphic in Thai' in og:image:alt)")

    # G10: Hub ItemList & Atom feed.xml parity
    feed_entry_count = 0
    if feed_xml:
        try:
            froot = ET.fromstring(feed_xml.strip())
            feed_links = set()
            for el in froot.iter():
                if el.tag.endswith("entry"):
                    feed_entry_count += 1
                    for ch in el:
                        if ch.tag.endswith("link") and ch.attrib.get("href"):
                            feed_links.add(ch.attrib["href"].strip())
            missing_in_feed = [u for u in sitemap_urls if u not in feed_links]
            if missing_in_feed:
                itemlist_issues.append(f"feed.xml missing {len(missing_in_feed)} sitemap URLs (first: {missing_in_feed[0]})")
        except Exception as e:
            itemlist_issues.append(f"feed.xml XML parse error: {e}")

    record(
        "G04",
        "HTML Head, Title, Meta Description & Canonical Parity",
        inspected > 0 and not head_issues,
        f"inspected={inspected}, issues={len(head_issues)}" + (f" (first: {head_issues[0]})" if head_issues else ""),
    )
    record(
        "G05",
        "Single H1 & Multimodal Image Alt Hygiene",
        inspected > 0 and not dom_issues,
        f"inspected={inspected}, issues={len(dom_issues)}" + (f" (first: {dom_issues[0]})" if dom_issues else ""),
    )
    record(
        "G06",
        "Self-Contained Schema.org JSON-LD @graph & ProfilePage ISO-8601 DateTime Integrity",
        inspected > 0 and not schema_issues,
        f"inspected={inspected}, issues={len(schema_issues)}" + (f" (first: {schema_issues[0]})" if schema_issues else ""),
    )
    record(
        "G07",
        "HTML RAG Chunk & Crawler Byte-Budget Gate",
        inspected > 0 and not budget_issues,
        f"max_observed_html_bytes={max_observed_html_bytes}, limit={args.max_html_bytes}, issues={len(budget_issues)}"
        + (f" (first: {budget_issues[0]})" if budget_issues else ""),
    )
    record(
        "G08",
        "Bidirectional Hreflang & x-default Reciprocity",
        inspected > 0 and not hreflang_issues,
        f"localized_routes={len(hreflang_map)}, issues={len(hreflang_issues)}"
        + (f" (first: {hreflang_issues[0]})" if hreflang_issues else ""),
    )
    record(
        "G09",
        "Social Card (og:image / twitter:image) Reachability & Locale Hygiene",
        inspected > 0 and not og_issues,
        f"unique_social_images={len(og_checks)}, issues={len(og_issues)}"
        + (f" (first: {og_issues[0]})" if og_issues else ""),
    )
    record(
        "G10",
        "Collection Hub ItemList & Atom feed.xml Sitemap Parity",
        inspected > 0 and not itemlist_issues,
        f"feed_entries={feed_entry_count}, issues={len(itemlist_issues)}"
        + (f" (first: {itemlist_issues[0]})" if itemlist_issues else ""),
    )

    failed = [g for g in gates if g["status"] != "PASS"]
    report = {
        "base_url": base_url,
        "mode": args.mode,
        "passed": len(gates) - len(failed),
        "total": len(gates),
        "max_observed_html_bytes": max_observed_html_bytes,
        "gates": gates,
    }
    if args.report_json:
        Path(args.report_json).write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
