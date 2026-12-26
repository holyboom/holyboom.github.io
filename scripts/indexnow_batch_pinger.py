#!/usr/bin/env python3
"""
Generic IndexNow Batch URL Submitter (`indexnow_batch_pinger.py`)
Pings Bing, ChatGPT Search, Microsoft Copilot, DuckDuckGo, Yandex, and Seznam immediately upon deployment.

Usage:
  python3 indexnow_batch_pinger.py --sitemap ./dist/sitemap.xml --host holyboom.github.io --dry-run
  python3 indexnow_batch_pinger.py --sitemap https://holyboom.github.io/sitemap.xml --host holyboom.github.io --key <32_HEX_KEY> --submit
"""
import argparse
import json
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

UA = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"


def load_urls_from_sitemap(source: str) -> list[str]:
    if source.startswith("http://") or source.startswith("https://"):
        req = urllib.request.Request(source, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=20) as r:
            xml_text = r.read().decode("utf-8", errors="replace")
    else:
        xml_text = Path(source).read_text(encoding="utf-8")

    root = ET.fromstring(xml_text.strip())
    return [el.text.strip() for el in root.iter() if el.tag.endswith("loc") and el.text]


def main():
    ap = argparse.ArgumentParser(description="Batch IndexNow Submitter for Static & CMS Deployments")
    ap.add_argument("--sitemap", required=True, help="Local file path or HTTPS URL to sitemap.xml")
    ap.add_argument("--host", required=True, help="Canonical hostname, e.g. holyboom.github.io")
    ap.add_argument("--key", default="", help="32-char hex IndexNow key hosted at https://<host>/<key>.txt")
    ap.add_argument("--key-location", default="", help="Optional explicit keyLocation URL if not at root")
    ap.add_argument("--dry-run", action="store_true", help="Validate URL list and payload without network POST")
    ap.add_argument("--submit", action="store_true", help="Execute live POST to api.indexnow.org")
    args = ap.parse_args()

    urls = sorted(set(load_urls_from_sitemap(args.sitemap)))
    bad = [u for u in urls if args.host.lower() not in u.lower()]
    if bad:
        raise ValueError(f"Found {len(bad)} URLs in sitemap not matching host {args.host}: {bad[:3]}")

    payload = {
        "host": args.host,
        "key": args.key or "REPLACE_WITH_32_HEX_INDEXNOW_KEY",
        "urlList": urls,
    }
    if args.key_location:
        payload["keyLocation"] = args.key_location

    if args.dry_run or not args.submit:
        print(f"[INDEXNOW_DRY_RUN_PASS] Validated {len(urls)} canonical URLs for host '{args.host}'.")
        return

    if not args.key or len(args.key) < 8:
        raise ValueError("Provide a valid --key (hosted at https://<host>/<key>.txt) when running with --submit.")

    req = urllib.request.Request(
        "https://api.indexnow.org/indexnow",
        method="POST",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": UA},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        print(f"[INDEXNOW_SUBMITTED] HTTP {resp.status} for {len(urls)} URLs on {args.host}.")


if __name__ == "__main__":
    main()
