#!/usr/bin/env python3
"""Deterministic Google Rank-1 Readiness Verifier (R01-R09) for holyboom.github.io.

Validates both local built artifacts (--mode local --site-dir dist) and live
production endpoints (--mode live --base-url https://holyboom.github.io):
  R01 - Zero Shopping / Offer Classifier Poisoning
  R02 - 16-Route Dual Sitemap (0.9 + xhtml) & Reciprocal Hreflang Symmetry
  R03 - Internal PageRank, Profile-to-Spec Links & Bilingual Cross-Name Anchors
  R04 - 6-Route Bilingual Technical Authority Tables & Visible FAQ Parity
  R05 - Schema.org Entity Continuity, ImageObject Rich Results, ISO DateTime & Author Head
  R06 - llms-full.txt Zero-Orphan RAG Chunks & 16-Route Post-HITL Coverage
  R07 - Atom 1.0 Syndication Feed (/feed.xml) Validity & 16-Route Entry Parity
  R08 - Custom 404 Recovery Hub (noindex,follow, 16-Route Directory & HTTP 404 Boundary)
  R09 - Hub-and-Spoke Pillar Topology (CollectionPage + ItemList & 4-Level Semantic Breadcrumbs)
"""

from __future__ import annotations

import argparse
from collections import deque
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET


def check_not_future_iso(val: str, label: str, issues: list[str]) -> None:
    raw = (val or "").strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(raw)
        if dt.tzinfo is None:
            issues.append(f"{label}: timestamp {val!r} missing timezone offset")
            return
        dt_utc = dt.astimezone(timezone.utc)
        now_utc = datetime.now(timezone.utc)
        if dt_utc > now_utc + timedelta(seconds=60):
            issues.append(f"{label}: future timestamp {val!r} exceeds now_utc ({now_utc.isoformat()})")
    except ValueError as exc:
        issues.append(f"{label}: invalid ISO timestamp {val!r} ({exc})")

EXPECTED_ROUTES = (
    "/work/waymo-forecast/",
    "/th/work/waymo-forecast/",
    "/",
    "/profile/",
    "/th/profile/",
    "/work/",
    "/th/work/",
    "/work/holymind-portfolio/",
    "/th/work/holymind-portfolio/",
    "/work/ai-eval-guardrails/",
    "/th/work/ai-eval-guardrails/",
    "/work/verified-autonomous-agents/",
    "/th/work/verified-autonomous-agents/",
    "/work/enterprise-ai-rls-architecture/",
    "/th/work/enterprise-ai-rls-architecture/",
    "/audio-credits.html",
)

BILINGUAL_PAIRS = (
    ("/work/waymo-forecast/", "/th/work/waymo-forecast/"),
    ("/profile/", "/th/profile/"),
    ("/work/", "/th/work/"),
    ("/work/holymind-portfolio/", "/th/work/holymind-portfolio/"),
    ("/work/ai-eval-guardrails/", "/th/work/ai-eval-guardrails/"),
    ("/work/verified-autonomous-agents/", "/th/work/verified-autonomous-agents/"),
    ("/work/enterprise-ai-rls-architecture/", "/th/work/enterprise-ai-rls-architecture/"),
)

WORK_HUB_ROUTES = (
    "/work/",
    "/th/work/",
)

CHILD_WORK_ROUTES = (
    "/work/holymind-portfolio/",
    "/th/work/holymind-portfolio/",
    "/work/ai-eval-guardrails/",
    "/th/work/ai-eval-guardrails/",
    "/work/verified-autonomous-agents/",
    "/th/work/verified-autonomous-agents/",
    "/work/enterprise-ai-rls-architecture/",
    "/th/work/enterprise-ai-rls-architecture/",
    "/work/waymo-forecast/",
    "/th/work/waymo-forecast/",
)

TECH_SPEC_ROUTES = (
    "/work/ai-eval-guardrails/",
    "/th/work/ai-eval-guardrails/",
    "/work/verified-autonomous-agents/",
    "/th/work/verified-autonomous-agents/",
    "/work/enterprise-ai-rls-architecture/",
    "/th/work/enterprise-ai-rls-architecture/",
)

PERSON_ID = "https://holyboom.github.io/#theerawee-rangram"
ISO_DATETIME_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$")
REQUIRED_SAME_AS = (
    "https://www.linkedin.com/in/boom-theerawee",
    "https://github.com/holyboom",
    "https://dev.to/holyboom_81",
)


class RouteDocParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.html_attrs: dict[str, str] = {}
        self.metas: list[dict[str, str]] = []
        self.links: list[dict[str, str]] = []
        self.anchors: list[tuple[str, str]] = []
        self.jsonld_blocks: list[str] = []
        self.tables = 0
        self.captions = 0
        self.th_col = 0
        self.th_row = 0
        self.details_count = 0
        self.breadcrumb_ol_count = 0
        self.breadcrumb_li_count = 0
        self.breadcrumb_aria_current = False
        self._in_breadcrumb_nav = False
        self._in_a_href: str | None = None
        self._a_text: list[str] = []
        self._in_jsonld = False
        self._jsonld_buf: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = {k.lower(): (v or "") for k, v in attrs}
        t = tag.lower()
        if t == "html":
            self.html_attrs = ad
        elif t == "meta":
            self.metas.append(ad)
        elif t == "link":
            self.links.append(ad)
        elif t == "nav" and "breadcrumb" in ad.get("class", "").lower().split():
            self._in_breadcrumb_nav = True
        elif t == "ol" and self._in_breadcrumb_nav:
            self.breadcrumb_ol_count += 1
        elif t == "li" and self._in_breadcrumb_nav:
            self.breadcrumb_li_count += 1
        elif t == "a" and "href" in ad:
            if self._in_breadcrumb_nav and ad.get("aria-current") == "page":
                self.breadcrumb_aria_current = True
            self._in_a_href = ad["href"]
            self._a_text = []
        elif t == "script" and ad.get("type", "").lower() == "application/ld+json":
            self._in_jsonld = True
            self._jsonld_buf = []
        elif t == "table":
            self.tables += 1
        elif t == "caption":
            self.captions += 1
        elif t == "th":
            scope = ad.get("scope", "").lower()
            if scope == "col":
                self.th_col += 1
            elif scope == "row":
                self.th_row += 1
        elif t == "details":
            self.details_count += 1

    def handle_data(self, data: str) -> None:
        if self._in_a_href is not None:
            self._a_text.append(data)
        if self._in_jsonld:
            self._jsonld_buf.append(data)

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "nav" and self._in_breadcrumb_nav:
            self._in_breadcrumb_nav = False
        elif t == "a" and self._in_a_href is not None:
            text = " ".join("".join(self._a_text).split())
            self.anchors.append((self._in_a_href, text))
            self._in_a_href = None
            self._a_text = []
        elif t == "script" and self._in_jsonld:
            self.jsonld_blocks.append("".join(self._jsonld_buf).strip())
            self._in_jsonld = False
            self._jsonld_buf = []


def walk_jsonld_nodes(obj):
    if isinstance(obj, dict):
        if "@type" in obj:
            yield obj
        for v in obj.values():
            yield from walk_jsonld_nodes(v)
    elif isinstance(obj, list):
        for item in obj:
            yield from walk_jsonld_nodes(item)


def collect_ids_refs(obj, defined: set[str], referenced: set[str]) -> None:
    if isinstance(obj, dict):
        if "@id" in obj and isinstance(obj["@id"], str):
            if len(obj.keys()) == 1:
                referenced.add(obj["@id"])
            else:
                defined.add(obj["@id"])
        for k, v in obj.items():
            if k != "@id":
                collect_ids_refs(v, defined, referenced)
    elif isinstance(obj, list):
        for item in obj:
            collect_ids_refs(item, defined, referenced)


def normalize_internal_route(href: str, current_url: str, base_url: str) -> str | None:
    if not href or href.startswith(("mailto:", "tel:", "javascript:")):
        return None
    full = urllib.parse.urljoin(current_url, href)
    parsed = urllib.parse.urlsplit(full)
    base_parsed = urllib.parse.urlsplit(base_url)
    if (parsed.scheme, parsed.netloc) != (base_parsed.scheme, base_parsed.netloc):
        return None
    return parsed.path or "/"


def read_resource(path_or_route: str, mode: str, site_dir: Path, base_url: str) -> str:
    if mode == "local":
        rel = path_or_route.lstrip("/")
        if not rel:
            fp = site_dir / "index.html"
        elif rel.endswith("/"):
            fp = site_dir / rel.rstrip("/") / "index.html"
        else:
            fp = site_dir / rel
        return fp.read_text(encoding="utf-8")
    url = base_url + (path_or_route if path_or_route.startswith("/") else "/" + path_or_route)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "HolyMind-Rank1-Verifier/1.2",
            "Cache-Control": "no-cache",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description="Verify Google Rank-1 technical & entity readiness (R01-R07).")
    ap.add_argument("--mode", choices=("local", "live"), required=True)
    ap.add_argument("--site-dir", default="dist")
    ap.add_argument("--base-url", default="https://holyboom.github.io")
    args = ap.parse_args()

    base_url = args.base_url.rstrip("/")
    site_dir = Path(args.site_dir)

    results: list[tuple[str, str, bool, str]] = []

    def record(code: str, title: str, passed: bool, detail: str) -> None:
        results.append((code, title, passed, detail))
        tag = "PASS" if passed else "FAIL"
        print(f"[{tag}] {code} - {title}: {detail}")

    docs: dict[str, RouteDocParser] = {}
    fetch_errors: list[str] = []
    for route in EXPECTED_ROUTES:
        try:
            raw_html = read_resource(route, args.mode, site_dir, base_url)
            parser = RouteDocParser()
            parser.feed(raw_html)
            docs[route] = parser
        except Exception as exc:
            fetch_errors.append(f"{route}: {exc}")

    # R01: Zero Shopping / Offer Classifier Poisoning
    r01_issues: list[str] = list(fetch_errors)
    for route, doc in docs.items():
        if doc.html_attrs.get("data-type", "").lower() in {"service", "product", "shopping"}:
            r01_issues.append(f"{route}: html data-type={doc.html_attrs.get('data-type')}")
        for m in doc.metas:
            if m.get("name", "").lower() == "page-type" and m.get("content", "").lower() in {"service", "product"}:
                r01_issues.append(f"{route}: meta page-type={m.get('content')}")
        for raw_j in doc.jsonld_blocks:
            parsed = json.loads(raw_j)
            for node in walk_jsonld_nodes(parsed):
                ntype = node.get("@type")
                types = ntype if isinstance(ntype, list) else [ntype]
                if any(t in {"Offer", "Product", "AggregateOffer"} for t in types):
                    r01_issues.append(f"{route}: commercial {types} node triggers shopping classifier")
                if "makesOffer" in node:
                    r01_issues.append(f"{route}: makesOffer present in JSON-LD")
    record(
        "R01",
        "Zero Shopping / Offer Classifier Poisoning",
        not r01_issues,
        f"routes={len(docs)}, issues={len(r01_issues)}" + (f" ({r01_issues[0]})" if r01_issues else ""),
    )

    # R02: 10-Route Dual Sitemap (0.9 + xhtml) & Reciprocal Hreflang Symmetry
    r02_issues: list[str] = list(fetch_errors)
    sitemap_locs: list[str] = []
    sitemap_pages_locs: list[str] = []
    sitemap_hreflangs: dict[str, dict[str, str]] = {}
    try:
        sitemap_raw = read_resource("/sitemap.xml", args.mode, site_dir, base_url)
        root = ET.fromstring(sitemap_raw)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "xhtml": "http://www.w3.org/1999/xhtml"}
        for url_el in root.findall("sm:url", ns):
            loc_el = url_el.find("sm:loc", ns)
            lastmod_el = url_el.find("sm:lastmod", ns)
            if loc_el is not None and loc_el.text:
                loc = loc_el.text.strip()
                sitemap_locs.append(loc)
                if lastmod_el is None or not lastmod_el.text or not ISO_DATETIME_RE.match(lastmod_el.text.strip()):
                    r02_issues.append(f"sitemap.xml invalid ISO DateTime lastmod for {loc}")
                else:
                    check_not_future_iso(lastmod_el.text.strip(), f"sitemap.xml:{loc}", r02_issues)
                hl_map: dict[str, str] = {}
                for xel in url_el.findall("xhtml:link", ns):
                    if xel.attrib.get("rel") == "alternate" and xel.attrib.get("hreflang"):
                        hl_map[xel.attrib["hreflang"]] = xel.attrib.get("href", "")
                sitemap_hreflangs[loc] = hl_map
    except Exception as exc:
        r02_issues.append(f"sitemap.xml: {exc}")

    try:
        sitemap_pages_raw = read_resource("/sitemap-pages.xml", args.mode, site_dir, base_url)
        if "xmlns:xhtml" in sitemap_pages_raw or "xhtml:link" in sitemap_pages_raw:
            r02_issues.append("sitemap-pages.xml must be pure Sitemap 0.9 XML without xhtml namespace")
        root_pages = ET.fromstring(sitemap_pages_raw)
        ns_pure = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for url_el in root_pages.findall("sm:url", ns_pure):
            loc_el = url_el.find("sm:loc", ns_pure)
            lastmod_el = url_el.find("sm:lastmod", ns_pure)
            if loc_el is not None and loc_el.text:
                loc = loc_el.text.strip()
                sitemap_pages_locs.append(loc)
                if lastmod_el is None or not lastmod_el.text or not ISO_DATETIME_RE.match(lastmod_el.text.strip()):
                    r02_issues.append(f"sitemap-pages.xml invalid ISO DateTime lastmod for {loc}")
                else:
                    check_not_future_iso(lastmod_el.text.strip(), f"sitemap-pages.xml:{loc}", r02_issues)
    except Exception as exc:
        r02_issues.append(f"sitemap-pages.xml: {exc}")

    try:
        robots_raw = read_resource("/robots.txt", args.mode, site_dir, base_url)
        for sm_path in ("/sitemap.xml", "/sitemap-pages.xml"):
            if f"{base_url}{sm_path}" not in robots_raw:
                r02_issues.append(f"robots.txt missing Sitemap: {base_url}{sm_path}")
    except Exception as exc:
        r02_issues.append(f"robots.txt: {exc}")

    expected_urls = [base_url + r for r in EXPECTED_ROUTES]
    if sorted(sitemap_locs) != sorted(expected_urls):
        r02_issues.append(f"sitemap.xml URLs mismatch: got {len(sitemap_locs)}, expected {len(expected_urls)}")
    if sorted(sitemap_pages_locs) != sorted(expected_urls):
        r02_issues.append(f"sitemap-pages.xml URLs mismatch: got {len(sitemap_pages_locs)}, expected {len(expected_urls)}")

    for route, doc in docs.items():
        expected_u = base_url + route
        canon = [l.get("href") for l in doc.links if "canonical" in l.get("rel", "").lower().split()]
        if canon != [expected_u]:
            r02_issues.append(f"{route}: canonical={canon}, expected [{expected_u}]")

    for en_r, th_r in BILINGUAL_PAIRS:
        expected_hl = {"en": base_url + en_r, "th": base_url + th_r, "x-default": base_url + en_r}
        for r in (en_r, th_r):
            if r not in docs:
                continue
            page_hl = {
                l.get("hreflang"): l.get("href")
                for l in docs[r].links
                if "alternate" in l.get("rel", "").lower().split() and l.get("hreflang")
            }
            if page_hl != expected_hl:
                r02_issues.append(f"{r}: HTML hreflang mismatch {page_hl}")
            if sitemap_hreflangs.get(base_url + r) != expected_hl:
                r02_issues.append(f"{r}: sitemap hreflang mismatch {sitemap_hreflangs.get(base_url + r)}")

    record(
        "R02",
        "16-Route Dual Sitemap (0.9 + xhtml) & Reciprocal Hreflang Symmetry",
        not r02_issues,
        f"sitemap_urls={len(sitemap_locs)}, pure_sitemap_urls={len(sitemap_pages_locs)}, bilingual_pairs={len(BILINGUAL_PAIRS)}, issues={len(r02_issues)}"
        + (f" ({r02_issues[0]})" if r02_issues else ""),
    )

    # R03: Internal PageRank, Profile-to-Spec Links & Bilingual Entity Anchor Concentration
    r03_issues: list[str] = list(fetch_errors)
    adj: dict[str, set[str]] = {r: set() for r in EXPECTED_ROUTES}
    inbound_count: dict[str, int] = {r: 0 for r in EXPECTED_ROUTES}
    home_anchors_by_route: dict[str, list[str]] = {r: [] for r in EXPECTED_ROUTES}
    profile_en_anchors: list[tuple[str, str]] = []
    profile_th_anchors: list[tuple[str, str]] = []

    for src_r, doc in docs.items():
        seen_targets_on_page: set[str] = set()
        for href, text in doc.anchors:
            norm = normalize_internal_route(href, base_url + src_r, base_url)
            if src_r == "/profile/" and norm:
                profile_en_anchors.append((norm, text))
            elif src_r == "/th/profile/" and norm:
                profile_th_anchors.append((norm, text))
            if norm in adj:
                adj[src_r].add(norm)
                if src_r == "/" and text:
                    home_anchors_by_route[norm].append(text)
                if norm != src_r and norm not in seen_targets_on_page:
                    inbound_count[norm] += 1
                    seen_targets_on_page.add(norm)

    depth: dict[str, int] = {"/": 0}
    q = deque(["/"])
    while q:
        cur = q.popleft()
        for nxt in adj.get(cur, ()):
            if nxt not in depth:
                depth[nxt] = depth[cur] + 1
                q.append(nxt)

    for r in EXPECTED_ROUTES:
        if r not in depth or depth[r] > 2:
            r03_issues.append(f"{r}: click depth from / is {depth.get(r)} (must be <= 2)")
        if r != "/" and inbound_count[r] < 2:
            r03_issues.append(f"{r}: only {inbound_count[r]} distinct inbound HTML pages link to it (need >= 2)")

    if not any("Theerawee" in t or "Profile" in t for t in home_anchors_by_route.get("/profile/", [])):
        r03_issues.append("/: missing descriptive anchor to /profile/")
    if not any("ธีรวีร์" in t for t in home_anchors_by_route.get("/th/profile/", [])):
        r03_issues.append("/: missing Thai name anchor 'ธีรวีร์' to /th/profile/")
    for spec_r in (*WORK_HUB_ROUTES, *TECH_SPEC_ROUTES):
        if not home_anchors_by_route.get(spec_r):
            r03_issues.append(f"/: missing direct homepage link to {spec_r}")

    en_profile_targets = {n for n, _ in profile_en_anchors}
    th_profile_targets = {n for n, _ in profile_th_anchors}
    for en_spec in ("/work/", "/work/verified-autonomous-agents/", "/work/enterprise-ai-rls-architecture/", "/work/ai-eval-guardrails/"):
        if en_spec not in en_profile_targets:
            r03_issues.append(f"/profile/: missing visible PageRank <a> link to {en_spec}")
    for th_spec in ("/th/work/", "/th/work/verified-autonomous-agents/", "/th/work/enterprise-ai-rls-architecture/", "/th/work/ai-eval-guardrails/"):
        if th_spec not in th_profile_targets:
            r03_issues.append(f"/th/profile/: missing visible PageRank <a> link to {th_spec}")
    if not any("ธีรวีร์" in t for n, t in profile_en_anchors if n == "/th/profile/"):
        r03_issues.append("/profile/: missing visible Thai cross-name anchor 'ธีรวีร์' to /th/profile/")
    if not any("Theerawee" in t for n, t in profile_th_anchors if n == "/profile/"):
        r03_issues.append("/th/profile/: missing visible English cross-name anchor 'Theerawee' to /profile/")

    record(
        "R03",
        "Internal PageRank, Profile-to-Spec Links & Bilingual Cross-Name Anchors",
        not r03_issues,
        f"max_click_depth={max(depth.values()) if depth else 'N/A'}, min_inbound={min(v for k,v in inbound_count.items() if k!='/')}, profile_hub_spec_links=4+4, issues={len(r03_issues)}"
        + (f" ({r03_issues[0]})" if r03_issues else ""),
    )

    # R04: 6-Route Bilingual Technical Authority Tables & Visible FAQ Parity
    r04_issues: list[str] = []
    for r in TECH_SPEC_ROUTES:
        doc = docs.get(r)
        if not doc:
            r04_issues.append(f"{r}: route not loaded")
            continue
        if doc.tables < 3 or doc.captions < 3 or doc.th_col < 9 or doc.th_row < 10:
            r04_issues.append(
                f"{r}: insufficient semantic spec tables (tables={doc.tables}, captions={doc.captions}, th_col={doc.th_col}, th_row={doc.th_row})"
            )
        if doc.details_count < 3:
            r04_issues.append(f"{r}: expected >=3 visible FAQ <details>, found {doc.details_count}")
        if not any("github.com/holyboom/ai-eval-guardrails-starter" in h for h, _ in doc.anchors):
            r04_issues.append(f"{r}: missing outbound verification link to ai-eval-guardrails-starter repo")
        parsed = json.loads(doc.jsonld_blocks[0])
        types = {
            t
            for n in walk_jsonld_nodes(parsed)
            for t in (n["@type"] if isinstance(n["@type"], list) else [n["@type"]])
        }
        for req_t in ("Person", "WebSite", "WebPage", "TechArticle", "SoftwareSourceCode", "BreadcrumbList", "FAQPage", "ImageObject"):
            if req_t not in types:
                r04_issues.append(f"{r}: missing {req_t} in @graph")

    record(
        "R04",
        "6-Route Bilingual Technical Authority Tables & Visible FAQ Parity",
        not r04_issues,
        f"spec_routes={len(TECH_SPEC_ROUTES)}, tables_per_route=3, issues={len(r04_issues)}"
        + (f" ({r04_issues[0]})" if r04_issues else ""),
    )

    # R05: Schema.org Entity Continuity, ImageObject Rich Results, ISO DateTime, 3-node sameAs & Head Links
    r05_issues: list[str] = []
    max_len = 0
    expected_author_href = f"{base_url}/profile/"
    expected_feed_href = f"{base_url}/feed.xml"
    for route, doc in docs.items():
        author_metas = [m.get("content", "") for m in doc.metas if m.get("name", "").lower() == "author"]
        if len(author_metas) != 1 or "Theerawee Rangram" not in author_metas[0]:
            r05_issues.append(f"{route}: missing or invalid <meta name='author'>")
        og_site_names = [m.get("content", "") for m in doc.metas if m.get("property", "").lower() == "og:site_name"]
        if og_site_names != ["Holyboom"]:
            r05_issues.append(f"{route}: expected og:site_name='Holyboom', got {og_site_names}")
        author_links = [l.get("href", "") for l in doc.links if "author" in l.get("rel", "").lower().split()]
        if author_links != [expected_author_href]:
            r05_issues.append(f"{route}: expected <link rel='author' href='{expected_author_href}'>, got {author_links}")
        atom_links = [
            l.get("href", "")
            for l in doc.links
            if "alternate" in l.get("rel", "").lower().split() and l.get("type", "").lower() == "application/atom+xml"
        ]
        if atom_links != [expected_feed_href]:
            r05_issues.append(f"{route}: missing <link rel='alternate' type='application/atom+xml' href='{expected_feed_href}'>")

        og_types = [m.get("content", "") for m in doc.metas if m.get("property", "").lower() == "og:type"]
        if "profile" in og_types:
            og_props = {m.get("property", "").lower(): m.get("content", "") for m in doc.metas if m.get("property")}
            if (
                og_props.get("profile:first_name") != "Theerawee"
                or og_props.get("profile:last_name") != "Rangram"
                or og_props.get("profile:username") != "holyboom"
            ):
                r05_issues.append(f"{route}: missing/mismatched OpenGraph profile:* tags")

        if len(doc.jsonld_blocks) != 1:
            r05_issues.append(f"{route}: expected 1 JSON-LD block, got {len(doc.jsonld_blocks)}")
            continue
        raw_j = doc.jsonld_blocks[0]
        max_len = max(max_len, len(raw_j))
        if len(raw_j) >= 10000:
            r05_issues.append(f"{route}: JSON-LD length {len(raw_j)} >= 10000")
        parsed = json.loads(raw_j)
        defined: set[str] = set()
        referenced: set[str] = set()
        collect_ids_refs(parsed, defined, referenced)
        dangling = [x for x in referenced if "#" in x and x not in defined]
        if dangling:
            r05_issues.append(f"{route}: dangling @id {dangling}")

        ws_nodes = [n for n in walk_jsonld_nodes(parsed) if n.get("@type") == "WebSite" and "name" in n]
        if not ws_nodes or any(w.get("name") != "Holyboom" for w in ws_nodes):
            r05_issues.append(f"{route}: WebSite.name must equal 'Holyboom', got {[w.get('name') for w in ws_nodes]}")

        date_fields_checked = 0
        has_image_obj = False
        has_primary_image = False
        for node in walk_jsonld_nodes(parsed):
            nt = node.get("@type")
            nt_list = nt if isinstance(nt, list) else ([nt] if isinstance(nt, str) else [])
            if "ImageObject" in nt_list and node.get("url") and node.get("width") and node.get("height"):
                has_image_obj = True
            if any(x in ("ProfilePage", "WebPage", "CollectionPage") for x in nt_list) and "primaryImageOfPage" in node:
                has_primary_image = True
            for df in ("dateModified", "dateCreated", "datePublished"):
                if df in node:
                    date_fields_checked += 1
                    val = str(node[df])
                    if not ISO_DATETIME_RE.match(val):
                        r05_issues.append(f"{route}: {nt} {df}={val!r} is not ISO 8601 DateTime")
                    else:
                        check_not_future_iso(val, f"{route}:{nt}.{df}", r05_issues)
        if date_fields_checked == 0:
            r05_issues.append(f"{route}: missing dateModified in JSON-LD")
        if not has_image_obj or not has_primary_image:
            r05_issues.append(f"{route}: missing ImageObject or primaryImageOfPage")

        people = [n for n in walk_jsonld_nodes(parsed) if n.get("@type") == "Person"]
        if not people or any(p.get("@id") != PERSON_ID for p in people):
            r05_issues.append(f"{route}: missing or mismatched Person @id")
        else:
            p0 = people[0]
            if not p0.get("image"):
                r05_issues.append(f"{route}: Person missing image property")
            if p0.get("jobTitle") != "AI Solutions Architect, AI Experience Engineer, and AI Engineer":
                r05_issues.append(f"{route}: Person.jobTitle mismatch ({p0.get('jobTitle')!r})")
            alt_names = p0.get("alternateName", [])
            if len(alt_names) != 5 or "บูม" not in alt_names:
                r05_issues.append(f"{route}: Person.alternateName expected 5 entries incl. 'บูม', got {alt_names}")
            knows = p0.get("knowsAbout", [])
            if len(knows) != 22 or "AI Experience Engineering" not in knows or "Human-Centered Agentic AI" not in knows:
                r05_issues.append(f"{route}: Person.knowsAbout expected 22 canonical entries, got {len(knows)}")
            occs = p0.get("hasOccupation", [])
            occ_names = [o.get("name") for o in occs if isinstance(o, dict)] if isinstance(occs, list) else []
            if occ_names != ["AI Solutions Architect", "AI Experience Engineer", "AI Engineer"]:
                r05_issues.append(f"{route}: Person.hasOccupation mismatch {occ_names}")
            same_as = p0.get("sameAs", [])
            for req_sa in REQUIRED_SAME_AS:
                if req_sa not in same_as:
                    r05_issues.append(f"{route}: Person.sameAs missing {req_sa}")
            if any("instagram.com" in str(u).lower() for u in same_as):
                r05_issues.append(f"{route}: forbidden instagram.com in Person.sameAs")

        for sw_node in (n for n in walk_jsonld_nodes(parsed) if n.get("@type") == "SoftwareSourceCode"):
            if sw_node.get("version") != "0.2.0":
                r05_issues.append(f"{route}: SoftwareSourceCode.version={sw_node.get('version')!r} must match live release '0.2.0'")

    ssot_file = Path(__file__).resolve().parent / "data" / "site_seo_ssot.json"
    if args.mode == "local" and ssot_file.is_file():
        frozen_map = json.loads(ssot_file.read_text(encoding="utf-8")).get("frozen_files_sha256") or {}
        for rel_p, exp_sha in sorted(frozen_map.items()):
            fp = site_dir / rel_p
            if not fp.is_file():
                r05_issues.append(f"frozen artifact missing in {site_dir}: {rel_p}")
            else:
                act_sha = hashlib.sha256(fp.read_bytes()).hexdigest()
                if act_sha != exp_sha.lower():
                    r05_issues.append(f"frozen SHA-256 mismatch on {rel_p}: expected {exp_sha}, got {act_sha}")

    for json_endpoint in ("/profile/person.json", "/profile-schema.json"):
        try:
            raw_ep = read_resource(json_endpoint, args.mode, site_dir, base_url)
            ep_obj = json.loads(raw_ep)
            ep_person = ep_obj if ep_obj.get("@type") == "Person" else ep_obj.get("mainEntity", {})
            if ep_person.get("jobTitle") != "AI Solutions Architect, AI Experience Engineer, and AI Engineer":
                r05_issues.append(f"{json_endpoint}: stale jobTitle {ep_person.get('jobTitle')!r}")
            if len(ep_person.get("knowsAbout", [])) != 22 or len(ep_person.get("alternateName", [])) != 5:
                r05_issues.append(f"{json_endpoint}: Person knowsAbout/alternateName parity mismatch")
        except Exception as exc:
            r05_issues.append(f"{json_endpoint}: {exc}")

    record(
        "R05",
        "Schema.org Entity, ImageObject Rich Results, ISO DateTime & Author/Feed Head",
        not r05_issues,
        f"routes={len(docs)}, max_jsonld_chars={max_len}, knowsAbout=22, occupations=3, sameAs={len(REQUIRED_SAME_AS)}, issues={len(r05_issues)}"
        + (f" ({r05_issues[0]})" if r05_issues else ""),
    )

    # R06: llms-full.txt Zero-Orphan RAG Chunk & 100% 16-Route Coverage
    r06_issues: list[str] = []
    chunks_1800 = 0
    try:
        llms_txt = read_resource("/llms.txt", args.mode, site_dir, base_url)
        llms_full = read_resource("/llms-full.txt", args.mode, site_dir, base_url)
        for r in EXPECTED_ROUTES:
            u = base_url + r
            if u not in llms_txt:
                r06_issues.append(f"llms.txt missing {u}")
            if u not in llms_full:
                r06_issues.append(f"llms-full.txt missing {u}")
        for req_phrase in (
            "AI Experience Engineer",
            "I make complex AI systems feel simple to use and easier for enterprises to trust.",
        ):
            if req_phrase not in llms_txt or req_phrase not in llms_full:
                r06_issues.append(f"llms.txt / llms-full.txt missing Wave 6.2 phrase: {req_phrase!r}")
        if "Human-in-the-loop Systems" in llms_full or "human-in-the-loop review" in llms_txt:
            r06_issues.append("legacy HITL capability label found in llms.txt / llms-full.txt")
        for size in (1500, 1800):
            chunks = [llms_full[i : i + size] for i in range(0, len(llms_full), size)]
            if size == 1800:
                chunks_1800 = len(chunks)
            bad = [idx for idx, c in enumerate(chunks) if "Theerawee" not in c or "holyboom.github.io" not in c]
            if bad:
                r06_issues.append(f"llms-full.txt orphan chunks at window={size}: {bad}")
    except Exception as exc:
        r06_issues.append(str(exc))

    record(
        "R06",
        "llms-full.txt Zero-Orphan RAG Chunks & 16-Route Post-HITL Coverage",
        not r06_issues,
        f"chunks_450tok={chunks_1800}, orphan_chunks=0, issues={len(r06_issues)}"
        + (f" ({r06_issues[0]})" if r06_issues else ""),
    )

    # R07: Atom 1.0 Syndication Feed (/feed.xml) Validity & 16-Route Entry Parity
    r07_issues: list[str] = []
    feed_entries: list[str] = []
    try:
        feed_raw = read_resource("/feed.xml", args.mode, site_dir, base_url)
        feed_root = ET.fromstring(feed_raw)
        ns_atom = {"a": "http://www.w3.org/2005/Atom"}
        upd_el = feed_root.find("a:updated", ns_atom)
        if upd_el is None or not upd_el.text or not ISO_DATETIME_RE.match(upd_el.text.strip()):
            r07_issues.append("feed.xml missing valid ISO 8601 <updated>")
        else:
            check_not_future_iso(upd_el.text.strip(), "feed.xml:updated", r07_issues)
        for ent in feed_root.findall("a:entry", ns_atom):
            link_el = ent.find("a:link", ns_atom)
            e_upd = ent.find("a:updated", ns_atom)
            href = link_el.attrib.get("href", "") if link_el is not None else ""
            if href:
                feed_entries.append(href)
            if e_upd is None or not e_upd.text or not ISO_DATETIME_RE.match(e_upd.text.strip()):
                r07_issues.append("feed.xml entry missing valid ISO 8601 <updated>")
            else:
                check_not_future_iso(e_upd.text.strip(), f"feed.xml:{href}", r07_issues)
        if sorted(feed_entries) != sorted(expected_urls):
            r07_issues.append(f"feed.xml entries mismatch: got {len(feed_entries)}, expected {len(expected_urls)}")
    except Exception as exc:
        r07_issues.append(f"feed.xml: {exc}")

    record(
        "R07",
        "Atom 1.0 Syndication Feed (/feed.xml) Validity & 16-Route Parity",
        not r07_issues,
        f"entries={len(feed_entries)}, issues={len(r07_issues)}"
        + (f" ({r07_issues[0]})" if r07_issues else ""),
    )

    # R08: Custom 404 Recovery Hub (noindex,follow, 16-Route Directory & HTTP 404 Boundary)
    r08_issues: list[str] = []
    not_found_links: set[str] = set()
    try:
        if args.mode == "local":
            raw_404 = (site_dir / "404.html").read_text(encoding="utf-8")
        else:
            probe_req = urllib.request.Request(
                f"{base_url}/__rank1_404_probe__",
                headers={"User-Agent": "HolyMind-Rank1-Verifier/1.4", "Cache-Control": "no-cache"},
            )
            try:
                with urllib.request.urlopen(probe_req, timeout=20) as resp:
                    r08_issues.append(f"__rank1_404_probe__ returned HTTP {resp.status}, expected 404")
                    raw_404 = resp.read().decode("utf-8", errors="replace")
            except urllib.error.HTTPError as exc:
                if exc.code != 404:
                    r08_issues.append(f"__rank1_404_probe__ returned HTTP {exc.code}, expected 404")
                raw_404 = exc.read().decode("utf-8", errors="replace")
        if "16 canonical public routes." not in raw_404 or "14 canonical public routes." in raw_404:
            r08_issues.append("404.html must display accurate '16 canonical public routes.' count")
        p404 = RouteDocParser()
        p404.feed(raw_404)
        robots_404 = [m.get("content", "").lower() for m in p404.metas if m.get("name", "").lower() == "robots"]
        if not any("noindex" in r and "follow" in r for r in robots_404):
            r08_issues.append(f"404 recovery page missing noindex,follow robots meta: {robots_404}")
        for href, _ in p404.anchors:
            norm = normalize_internal_route(href, f"{base_url}/404.html", base_url)
            if norm:
                not_found_links.add(norm)
        for req_r in EXPECTED_ROUTES:
            if req_r not in not_found_links:
                r08_issues.append(f"404 recovery directory missing link to {req_r}")
    except Exception as exc:
        r08_issues.append(f"404.html: {exc}")

    record(
        "R08",
        "Custom 404 Recovery Hub (noindex,follow, 16-Route Directory & HTTP 404 Boundary)",
        not r08_issues,
        f"recovery_routes={len(not_found_links & set(EXPECTED_ROUTES))}/{len(EXPECTED_ROUTES)}, issues={len(r08_issues)}"
        + (f" ({r08_issues[0]})" if r08_issues else ""),
    )

    # R09: Hub-and-Spoke Pillar Topology (CollectionPage + ItemList, Three-Tier Badges & 4-Level Semantic Breadcrumbs)
    r09_issues: list[str] = []
    for hub_r in WORK_HUB_ROUTES:
        hdoc = docs.get(hub_r)
        if not hdoc or not hdoc.jsonld_blocks:
            r09_issues.append(f"{hub_r}: work hub missing or lacks JSON-LD")
            continue
        raw_hub_html = read_resource(hub_r, args.mode, site_dir, base_url)
        for badge_cls in ("tier-implemented", "tier-validated", "tier-reference", "evidence-legend"):
            if badge_cls not in raw_hub_html:
                r09_issues.append(f"{hub_r}: missing three-tier evidence badge markup '{badge_cls}'")
        if hdoc.th_col != 5 or hdoc.th_row < 6:
            r09_issues.append(f"{hub_r}: expected 5-column comparison matrix with >=6 rows, got th_col={hdoc.th_col}, th_row={hdoc.th_row}")
        if hdoc.breadcrumb_ol_count != 1 or hdoc.breadcrumb_li_count != 3 or not hdoc.breadcrumb_aria_current:
            r09_issues.append(
                f"{hub_r}: expected 1 <ol> with 3 <li> and aria-current=page in breadcrumb, got ol={hdoc.breadcrumb_ol_count}, li={hdoc.breadcrumb_li_count}, cur={hdoc.breadcrumb_aria_current}"
            )
        hparsed = json.loads(hdoc.jsonld_blocks[0])
        hnodes = list(walk_jsonld_nodes(hparsed))
        col_pages = [
            n
            for n in hnodes
            if "CollectionPage" in (n.get("@type") if isinstance(n.get("@type"), list) else [n.get("@type")])
        ]
        item_lists = [n for n in hnodes if n.get("@type") == "ItemList"]
        if not col_pages or not item_lists:
            r09_issues.append(f"{hub_r}: missing CollectionPage or ItemList in @graph")
        else:
            il = item_lists[0]
            elems = il.get("itemListElement", [])
            expected_children = {
                base_url + c
                for c in CHILD_WORK_ROUTES
                if (c.startswith("/th/work/") if hub_r == "/th/work/" else c.startswith("/work/"))
            }
            got_urls = {e.get("url") for e in elems if isinstance(e, dict)}
            if il.get("numberOfItems") != 5 or got_urls != expected_children:
                r09_issues.append(f"{hub_r}: ItemList URLs mismatch {got_urls} vs {expected_children}")

    for child_r in CHILD_WORK_ROUTES:
        cdoc = docs.get(child_r)
        if not cdoc or not cdoc.jsonld_blocks:
            r09_issues.append(f"{child_r}: child work route missing")
            continue
        if cdoc.breadcrumb_ol_count != 1 or cdoc.breadcrumb_li_count != 4 or not cdoc.breadcrumb_aria_current:
            r09_issues.append(
                f"{child_r}: expected 1 <ol> with 4 <li> and aria-current=page in breadcrumb, got ol={cdoc.breadcrumb_ol_count}, li={cdoc.breadcrumb_li_count}, cur={cdoc.breadcrumb_aria_current}"
            )
        cparsed = json.loads(cdoc.jsonld_blocks[0])
        bcs = [n for n in walk_jsonld_nodes(cparsed) if n.get("@type") == "BreadcrumbList"]
        expected_hub = base_url + ("/th/work/" if child_r.startswith("/th/") else "/work/")
        if not bcs or len(bcs[0].get("itemListElement", [])) != 4:
            r09_issues.append(f"{child_r}: BreadcrumbList JSON-LD must have 4 items")
        elif bcs[0]["itemListElement"][2].get("item") != expected_hub:
            r09_issues.append(f"{child_r}: BreadcrumbList position 3 must point to {expected_hub}")

    record(
        "R09",
        "Hub-and-Spoke Pillar Topology (CollectionPage + ItemList & 4-Level Breadcrumbs)",
        not r09_issues,
        f"hubs={len(WORK_HUB_ROUTES)}, items_per_hub=5, child_4step_breadcrumbs={len(CHILD_WORK_ROUTES)}, issues={len(r09_issues)}"
        + (f" ({r09_issues[0]})" if r09_issues else ""),
    )

    failed = [code for code, _, ok, _ in results if not ok]
    if failed:
        print(f"[RANK1_VERIFIER_FAILED] Failing gates: {failed}", file=sys.stderr)
        return 1
    print("[RANK1_VERIFIER_PASS] All 9/9 Google Rank-1 readiness gates passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
