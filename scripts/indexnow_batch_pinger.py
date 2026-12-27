#!/usr/bin/env python3
"""
Generic IndexNow Batch URL Submitter (`indexnow_batch_pinger.py` v1.3)
Pings Bing, ChatGPT Search, Microsoft Copilot, DuckDuckGo, Yandex, and Seznam immediately upon deployment.

v1.3 Hardening Upgrades:
  1. Strict Hostname Netloc Validation (`urllib.parse.urlsplit(u).netloc.lower() == args.host.lower()`) — eliminates substring bypasses.
  2. Gzip Decompression Support (`Accept-Encoding: gzip`) on remote sitemap fetches.
  3. Live Key Ownership Pre-Flight (`--verify-key-live`): verifies `https://<host>/<key>.txt` returns `HTTP 200` and exact `<key>` body before submitting to `api.indexnow.org`.
"""
from __future__ import annotations

import argparse
import gzip
import json
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

UA = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"


def fetch_text_gzip(url: str, timeout: int = 20) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
        if "gzip" in (r.headers.get("Content-Encoding") or "").lower() and raw:
            raw = gzip.decompress(raw)
        return r.status, raw.decode("utf-8", errors="replace")


def load_urls_from_sitemap(source: str) -> list[str]:
    if source.startswith("http://") or source.startswith("https://"):
        _, xml_text = fetch_text_gzip(source)
    else:
        xml_text = Path(source).read_text(encoding="utf-8")

    root = ET.fromstring(xml_text.strip())
    urls: list[str] = []
    for parent in root:
        ptag = parent.tag.rsplit("}", 1)[-1] if "}" in parent.tag else parent.tag
        if ptag not in ("url", "sitemap"):
            continue
        for child in parent:
            ctag = child.tag.rsplit("}", 1)[-1] if "}" in child.tag else child.tag
            if ctag == "loc" and not child.tag.startswith("{http://www.google.com/schemas/sitemap-image/") and not child.tag.startswith("{http://www.google.com/schemas/sitemap-video/"):
                if child.text and child.text.strip():
                    urls.append(child.text.strip())
                break
    return urls


def main() -> None:
    ap = argparse.ArgumentParser(description="Batch IndexNow Submitter for Static & CMS Deployments (v1.3)")
    ap.add_argument("--sitemap", required=True, help="Local file path or HTTPS URL to sitemap.xml")
    ap.add_argument("--host", required=True, help="Canonical hostname, e.g. holyboom.github.io")
    ap.add_argument("--key", default="", help="32-char hex IndexNow key hosted at https://<host>/<key>.txt")
    ap.add_argument("--key-location", default="", help="Optional explicit keyLocation URL if not at root")
    ap.add_argument("--verify-key-live", action="store_true", help="Verify key file is live over HTTPS before POST")
    ap.add_argument("--dry-run", action="store_true", help="Validate URL list and payload without network POST")
    ap.add_argument("--submit", action="store_true", help="Execute live POST to api.indexnow.org")
    args = ap.parse_args()

    expected_host = args.host.strip().lower()
    urls = sorted(set(load_urls_from_sitemap(args.sitemap)))
    bad = [u for u in urls if urllib.parse.urlsplit(u).netloc.lower() != expected_host]
    if bad:
        raise ValueError(f"Found {len(bad)} URLs in sitemap with netloc != '{expected_host}': {bad[:3]}")

    payload = {
        "host": args.host.strip(),
        "key": args.key or "REPLACE_WITH_32_HEX_INDEXNOW_KEY",
        "urlList": urls,
    }
    if args.key_location:
        payload["keyLocation"] = args.key_location

    if args.dry_run or not args.submit:
        print(f"[INDEXNOW_DRY_RUN_PASS] Validated {len(urls)} canonical URLs for host '{expected_host}'.")
        return

    if not args.key or len(args.key) < 8:
        raise ValueError("Provide a valid --key (hosted at https://<host>/<key>.txt) when running with --submit.")

    key_url = args.key_location or f"https://{expected_host}/{args.key}.txt"
    if args.verify_key_live:
        st, body = fetch_text_gzip(key_url)
        if st != 200 or body.strip() != args.key.strip():
            raise ValueError(f"Live IndexNow key check failed at {key_url}: HTTP {st}, body={body[:60]!r}")

    req = urllib.request.Request(
        "https://api.indexnow.org/indexnow",
        method="POST",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": UA},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        print(f"[INDEXNOW_SUBMITTED] HTTP {resp.status} for {len(urls)} URLs on {expected_host}.")


if __name__ == "__main__":
    main()
