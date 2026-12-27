#!/usr/bin/env python3
"""Deterministic validator for Day-0 / Day-14 AI Share-of-Voice (SoV) ledgers and prompt rubrics.

Verifies:
1. Canonical CSV column schema parity with ai_sov_eval_scorer.py (10 core columns + optional session_mode, personalized_contaminated, notes).
2. Strict run_status enum & binary 0/1 flags across day0_baseline_2026-12-26.csv and day14_blind_sov_template_128.csv (and 112 alias).
3. 100% route_slug parity against scripts/data/site_seo_ssot.json across ALL 16/16 canonical routes (routes + articles).
4. 100% prompt_id parity against docs/seo-geo/day0_day14_sov_prompts_v4_16routes.md (32 prompts / 128 cells).
5. Zero brand/person name leakage inside unbranded_discovery prompts (U01..U22).
"""

from __future__ import annotations

import csv
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
SSOT_PATH = ROOT / "scripts/data/site_seo_ssot.json"
DAY0_CSV = ROOT / "docs/seo-geo/day0_baseline_2026-12-26.csv"
DAY14_CSV = (
    ROOT / "docs/seo-geo/day14_blind_sov_template_128.csv"
    if (ROOT / "docs/seo-geo/day14_blind_sov_template_128.csv").is_file()
    else ROOT / "docs/seo-geo/day14_blind_sov_template_112.csv"
)
PROMPTS_MD = (
    ROOT / "docs/seo-geo/day0_day14_sov_prompts_v4_16routes.md"
    if (ROOT / "docs/seo-geo/day0_day14_sov_prompts_v4_16routes.md").is_file()
    else ROOT / "docs/seo-geo/day0_day14_sov_prompts_v3_14routes.md"
)

REQUIRED_COLUMNS = [
    "prompt_id",
    "engine",
    "intent_type",
    "run_status",
    "brand_mentioned",
    "top3_recommended",
    "exact_url_cited",
    "pair_id",
    "arm",
    "route_slug",
]
ALLOWED_OPTIONAL_COLUMNS = {"session_mode", "personalized_contaminated", "notes"}
VALID_ENGINES = {"chatgpt_search", "gemini", "perplexity", "claude"}
VALID_INTENTS = {"unbranded_discovery", "person_authority", "branded"}
VALID_STATUSES = {
    "VALID",
    "PERSONALIZED_CONTAMINATED",
    "PENDING_EXECUTION",
    "LOGIN_BLOCKED",
    "RATE_LIMIT",
    "ERROR",
}
BRAND_LEAK_RE = re.compile(
    r"(?:theerawee|rangram|holyboom|holymind|ธีรวีร์|รางแรม|ai-eval-guardrails-starter|jarvis-penthouse)",
    re.IGNORECASE,
)


def parse_prompts_md(md_text: str) -> dict[str, tuple[str, str]]:
    """Return {prompt_id: (bucket, prompt_text)}."""
    bucket = ""
    prompts: dict[str, tuple[str, str]] = {}
    for line in md_text.splitlines():
        if line.startswith("## Bucket "):
            if "unbranded_discovery" in line:
                bucket = "unbranded_discovery"
            elif "person_authority" in line:
                bucket = "person_authority"
            elif "branded" in line:
                bucket = "branded"
        m = re.match(r'^-\s+\*\*`([UAB]\d{2})`[^*]*\*\*:\s+"(.+)"\s*$', line.strip())
        if m:
            pid, ptext = m.group(1), m.group(2)
            prompts[pid] = (bucket, ptext)
    return prompts


def check_csv(csv_path: Path, valid_routes: set[str], expected_rows: int) -> tuple[list[str], set[str], set[str]]:
    issues: list[str] = []
    prompt_ids: set[str] = set()
    covered_routes: set[str] = set()
    if not csv_path.is_file():
        return [f"missing {csv_path.name}"], prompt_ids, covered_routes

    with csv_path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fnames = list(reader.fieldnames or [])
        if fnames[: len(REQUIRED_COLUMNS)] != REQUIRED_COLUMNS or (set(fnames[len(REQUIRED_COLUMNS) :]) - ALLOWED_OPTIONAL_COLUMNS):
            issues.append(f"{csv_path.name}: header mismatch {fnames} (must start with {REQUIRED_COLUMNS})")
            return issues, prompt_ids, covered_routes
        rows = list(reader)

    if len(rows) != expected_rows:
        issues.append(f"{csv_path.name}: expected {expected_rows} rows, got {len(rows)}")

    seen_cells: set[tuple[str, str]] = set()
    for idx, r in enumerate(rows, start=2):
        pid = r["prompt_id"].strip()
        eng = r["engine"].strip()
        intent = r["intent_type"].strip()
        status = r["run_status"].strip()
        slug = r["route_slug"].strip()
        prompt_ids.add(pid)
        covered_routes.add(slug)

        cell = (pid, eng)
        if cell in seen_cells:
            issues.append(f"{csv_path.name}:{idx}: duplicate cell {cell}")
        seen_cells.add(cell)

        if eng not in VALID_ENGINES:
            issues.append(f"{csv_path.name}:{idx}: invalid engine {eng!r}")
        if intent not in VALID_INTENTS:
            issues.append(f"{csv_path.name}:{idx}: invalid intent_type {intent!r}")
        if status not in VALID_STATUSES:
            issues.append(f"{csv_path.name}:{idx}: invalid run_status {status!r}")
        for bcol in ("brand_mentioned", "top3_recommended", "exact_url_cited"):
            if r[bcol].strip() not in ("0", "1"):
                issues.append(f"{csv_path.name}:{idx}: {bcol} must be '0' or '1', got {r[bcol]!r}")
        if slug not in valid_routes:
            issues.append(f"{csv_path.name}:{idx}: unknown route_slug {slug!r} not in SSOT")

    return issues, prompt_ids, covered_routes


def main() -> int:
    ssot = json.loads(SSOT_PATH.read_text(encoding="utf-8"))
    valid_routes = {r["route"] for r in ssot["routes"]} | {a["route"] for a in ssot.get("articles", [])}
    issues: list[str] = []

    iss0, _, _ = check_csv(DAY0_CSV, valid_routes, expected_rows=80)
    issues.extend(iss0)

    iss14, pids14, covered14 = check_csv(DAY14_CSV, valid_routes, expected_rows=128)
    issues.extend(iss14)

    # Ensure U10 maps cleanly to /th/work/holymind-portfolio/ so 100% of 16/16 routes are covered!
    missing_req = sorted(valid_routes - covered14)
    if missing_req:
        issues.append(f"{DAY14_CSV.name} missing route coverage for: {missing_req}")

    if not PROMPTS_MD.is_file():
        issues.append(f"missing {PROMPTS_MD.name}")
    else:
        prompts = parse_prompts_md(PROMPTS_MD.read_text(encoding="utf-8"))
        if len(prompts) != 32:
            issues.append(f"{PROMPTS_MD.name}: expected 32 prompts, parsed {len(prompts)}")
        if set(prompts.keys()) != pids14:
            issues.append(
                f"prompt ID mismatch between {PROMPTS_MD.name} and {DAY14_CSV.name}: "
                f"diff={sorted(set(prompts.keys()) ^ pids14)}"
            )
        for pid, (bkt, ptext) in prompts.items():
            if pid.startswith("U"):
                if bkt != "unbranded_discovery":
                    issues.append(f"{pid}: expected bucket unbranded_discovery, got {bkt}")
                m = BRAND_LEAK_RE.search(ptext)
                if m:
                    issues.append(f"{pid}: brand/entity leak {m.group(0)!r} inside unbranded_discovery prompt")

    if issues:
        print(f"[SOV_LEDGER_FAILED] {len(issues)} issues: {issues[0]}", file=sys.stderr)
        for i in issues:
            print(f"  - {i}", file=sys.stderr)
        return 1

    print(
        f"[PASS] S01 - AI Share-of-Voice Ledger & 32-Prompt Blind Rubric Integrity: "
        f"day0_cells=80, day14_cells=128, prompts=32, unbranded_brand_leaks=0, routes_covered={len(covered14)}/{len(valid_routes)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
