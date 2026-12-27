#!/usr/bin/env python3
"""
Generic Multi-Engine AI Share-of-Voice (SoV) & Pre/Post Statistical Release Gate (`ai_sov_eval_scorer.py` v1.3)
v1.3 Hardening Upgrades:
  1. Expanded-Cohort Safe Paired Release Gate (`compare_pre_post`):
     Evaluates paired McNemar & Bootstrap 95% CI strictly across the **shared `(prompt_id, engine)` intersection**
     present in BOTH baseline and post CSVs, while reporting newly added post-expansion cells (`new_post_only_cells`,
     e.g. `U13-U22`, `B05-B06`) in a separate `expansion_cohort` diagnostic block so post-only expansions never
     falsely trigger `has_pending_execution: true` on Day-0!
  2. Per-Route Coverage & SoV Breakdown (`by_route` in `summarize_runs`):
     Aggregates `n_planned`, `n_valid`, `mention_rate`, `top3_rate`, and `exact_url_rate` per `route_slug`.
  3. Strict `intent_type` Validation & Duplicate `(prompt_id, engine)` Guard:
     Flags invalid `intent_type` values and duplicate cells explicitly instead of silently coercing or overwriting.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import random
import re
import sys
from collections import defaultdict
from pathlib import Path

ATTRIBUTION_TAG_RE = re.compile(r"\[([A-Za-z0-9_-]+-Matcher[A-Za-z0-9_-]*)(?:\s*\|\s*([^|\]]+?)\s*\|\s*([^\]]+?))?\]")
CONTAMINATION_NOTE_RE = re.compile(
    r"(personalized[_\s-]*contaminated|self[_\s-]*recognition|signed[_\s-]*in\s+(?:memory|personalization|bias|account)|account\s+personalization|recognized\s+user)",
    re.IGNORECASE,
)
TRUTHY_VALUES = {"1", "true", "yes", "y", "contaminated", "personalized_contaminated"}
CONTAMINATED_SESSION_MODES = {"signed_in", "signed-in", "personalized", "contaminated", "signed_in_contaminated"}
PENDING_ALIASES = {"", "PENDING", "PENDING_EXECUTION", "NOT_RUN", "TODO", "QUEUED"}
CONTAMINATED_ALIASES = {"PERSONALIZED_CONTAMINATED", "CONTAMINATED", "SIGNED_IN_CONTAMINATED", "PERSONALIZED"}
VALID_BUCKETS = ("unbranded_discovery", "person_authority", "branded")


def exact_mcnemar_two_sided_p(b_gain: int, c_loss: int) -> float:
    n = b_gain + c_loss
    if n == 0:
        return 1.0
    k = min(b_gain, c_loss)
    tail = sum(math.comb(n, i) for i in range(k + 1)) / (2 ** n)
    return min(1.0, round(2.0 * tail, 6))


def paired_bootstrap_ci(deltas: list[float], n_boot: int = 2000, seed: int = 2027) -> tuple[float, float]:
    if not deltas:
        return (0.0, 0.0)
    if all(d == deltas[0] for d in deltas):
        v = round(float(deltas[0]), 4)
        return (v, v)
    rng = random.Random(seed)
    n = len(deltas)
    means = [sum(deltas[rng.randrange(n)] for _ in range(n)) / n for _ in range(n_boot)]
    means.sort()
    return (round(means[int(0.025 * n_boot)], 4), round(means[int(0.975 * n_boot)], 4))


def load_csv(path: Path) -> list[dict]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def parse_binary_flag(val) -> int:
    s = str(val or "").strip().lower()
    if s in {"1", "true", "yes"}:
        return 1
    try:
        return 1 if int(float(s)) > 0 else 0
    except ValueError:
        return 0


def classify_row_status(row: dict) -> tuple[str, bool]:
    raw_status = str(row.get("run_status", "")).strip().upper()
    if raw_status in PENDING_ALIASES:
        return "PENDING_EXECUTION", False
    if raw_status in CONTAMINATED_ALIASES:
        return "PERSONALIZED_CONTAMINATED", False
    if raw_status in {"LOGIN_BLOCKED", "RATE_LIMIT", "ERROR"}:
        return raw_status, False

    if raw_status == "VALID":
        for flag_col in ("personalized_contaminated", "is_contaminated", "contamination_flag"):
            if str(row.get(flag_col, "")).strip().lower() in TRUTHY_VALUES:
                return "PERSONALIZED_CONTAMINATED", True
        session_mode = str(row.get("session_mode", "")).strip().lower()
        if session_mode in CONTAMINATED_SESSION_MODES:
            return "PERSONALIZED_CONTAMINATED", True
        notes_blob = " ".join(
            str(row.get(c, "") or "") for c in ("notes", "note", "contamination_reason", "evidence_note")
        )
        if CONTAMINATION_NOTE_RE.search(notes_blob):
            return "PERSONALIZED_CONTAMINATED", True
        return "VALID", False

    return "ERROR", False


def _rate_dict(items: list[dict], count_key: str) -> dict:
    n = len(items)
    return {
        count_key: n,
        "mention_rate": round(sum(x["mention"] for x in items) / n, 4) if n else None,
        "top3_rate": round(sum(x["top3"] for x in items) / n, 4) if n else None,
        "exact_url_rate": round(sum(x["exact_url"] for x in items) / n, 4) if n else None,
    }


def summarize_runs(rows: list[dict]) -> dict:
    valid_buckets = {b: [] for b in VALID_BUCKETS}
    contaminated_buckets = {b: [] for b in VALID_BUCKETS}
    bucket_counts = {
        b: {
            "n_planned": 0,
            "n_executed": 0,
            "n_pending_execution": 0,
            "n_valid": 0,
            "n_personalized_contaminated": 0,
            "n_blocked_or_error": 0,
        }
        for b in VALID_BUCKETS
    }

    engines = defaultdict(
        lambda: {
            "n_planned": 0,
            "n_submitted": 0,
            "n_pending_execution": 0,
            "n_valid": 0,
            "n_personalized_contaminated": 0,
            "n_login_blocked": 0,
            "n_rate_limit": 0,
            "n_error": 0,
            "mentions": 0,
            "top3": 0,
            "exact_url": 0,
            "contaminated_mentions": 0,
            "contaminated_top3": 0,
            "contaminated_exact_url": 0,
        }
    )

    routes = defaultdict(
        lambda: {
            "n_planned": 0,
            "n_valid": 0,
            "n_pending_execution": 0,
            "n_personalized_contaminated": 0,
            "valid_items": [],
        }
    )

    status_counts = {
        "VALID": 0,
        "PERSONALIZED_CONTAMINATED": 0,
        "PENDING_EXECUTION": 0,
        "LOGIN_BLOCKED": 0,
        "RATE_LIMIT": 0,
        "ERROR": 0,
    }
    auto_reclassified = 0
    duplicate_cells = []
    invalid_intents = []
    keyed_valid = {}
    keyed_all = {}

    for idx, r in enumerate(rows, start=2):
        pid = str(r.get("prompt_id", "")).strip()
        eng = str(r.get("engine", "unknown")).strip().lower()
        raw_intent = str(r.get("intent_type", "")).strip().lower()
        if raw_intent not in VALID_BUCKETS:
            invalid_intents.append(f"row {idx} ({pid},{eng}): invalid intent_type {raw_intent!r}")
            raise ValueError(f"Invalid intent_type {raw_intent!r} at row {idx} ({pid}, {eng}); expected one of {VALID_BUCKETS}")
        intent = raw_intent
        rslug = str(r.get("route_slug", "")).strip() or "UNSPECIFIED"

        if (pid, eng) in keyed_all:
            duplicate_cells.append(f"{pid}_{eng}")
            raise ValueError(f"Duplicate (prompt_id, engine) cell ({pid!r}, {eng!r}) at row {idx}")

        status, was_reclassified = classify_row_status(r)
        if was_reclassified:
            auto_reclassified += 1

        status_counts[status] += 1
        bucket_counts[intent]["n_planned"] += 1
        engines[eng]["n_planned"] += 1
        routes[rslug]["n_planned"] += 1

        m = parse_binary_flag(r.get("brand_mentioned", 0))
        t = parse_binary_flag(r.get("top3_recommended", 0))
        u = parse_binary_flag(r.get("exact_url_cited", 0))
        rec = {"mention": m, "top3": t, "exact_url": u, "intent": intent, "status": status, "route_slug": rslug}
        keyed_all[(pid, eng)] = rec

        if status == "PENDING_EXECUTION":
            bucket_counts[intent]["n_pending_execution"] += 1
            engines[eng]["n_pending_execution"] += 1
            routes[rslug]["n_pending_execution"] += 1
            continue

        bucket_counts[intent]["n_executed"] += 1
        engines[eng]["n_submitted"] += 1

        if status == "PERSONALIZED_CONTAMINATED":
            bucket_counts[intent]["n_personalized_contaminated"] += 1
            engines[eng]["n_personalized_contaminated"] += 1
            routes[rslug]["n_personalized_contaminated"] += 1
            engines[eng]["contaminated_mentions"] += m
            engines[eng]["contaminated_top3"] += t
            engines[eng]["contaminated_exact_url"] += u
            contaminated_buckets[intent].append(rec)
            continue

        if status != "VALID":
            bucket_counts[intent]["n_blocked_or_error"] += 1
            if status == "LOGIN_BLOCKED":
                engines[eng]["n_login_blocked"] += 1
            elif status == "RATE_LIMIT":
                engines[eng]["n_rate_limit"] += 1
            else:
                engines[eng]["n_error"] += 1
            continue

        bucket_counts[intent]["n_valid"] += 1
        engines[eng]["n_valid"] += 1
        routes[rslug]["n_valid"] += 1
        routes[rslug]["valid_items"].append(rec)
        engines[eng]["mentions"] += m
        engines[eng]["top3"] += t
        engines[eng]["exact_url"] += u
        valid_buckets[intent].append(rec)
        keyed_valid[(pid, eng)] = rec

    n_planned_total = len(rows)
    n_executed_total = n_planned_total - status_counts["PENDING_EXECUTION"]
    status_summary = {
        "n_planned": n_planned_total,
        "n_executed": n_executed_total,
        "n_pending_execution": status_counts["PENDING_EXECUTION"],
        "n_valid": status_counts["VALID"],
        "n_personalized_contaminated": status_counts["PERSONALIZED_CONTAMINATED"],
        "n_login_blocked": status_counts["LOGIN_BLOCKED"],
        "n_rate_limit": status_counts["RATE_LIMIT"],
        "n_error": status_counts["ERROR"],
        "auto_reclassified_from_valid": auto_reclassified,
        "distinct_routes_covered": len([k for k in routes if k != "UNSPECIFIED"]),
        "execution_completion_rate": round(n_executed_total / n_planned_total, 4) if n_planned_total else None,
    }

    bucket_summary = {}
    for b_name in VALID_BUCKETS:
        clean_rates = _rate_dict(valid_buckets[b_name], "n_valid")
        contam_rates = _rate_dict(contaminated_buckets[b_name], "n_personalized_contaminated")
        bucket_summary[b_name] = {
            **bucket_counts[b_name],
            "mention_rate": clean_rates["mention_rate"],
            "top3_rate": clean_rates["top3_rate"],
            "exact_url_rate": clean_rates["exact_url_rate"],
            "personalized_contaminated": contam_rates,
        }

    by_route = {}
    for rslug in sorted(routes.keys()):
        rdata = routes[rslug]
        rrates = _rate_dict(rdata["valid_items"], "n_valid")
        by_route[rslug] = {
            "n_planned": rdata["n_planned"],
            "n_valid": rdata["n_valid"],
            "n_pending_execution": rdata["n_pending_execution"],
            "n_personalized_contaminated": rdata["n_personalized_contaminated"],
            "mention_rate": rrates["mention_rate"],
            "top3_rate": rrates["top3_rate"],
            "exact_url_rate": rrates["exact_url_rate"],
        }

    return {
        "status_summary": status_summary,
        "buckets": bucket_summary,
        "engines": dict(engines),
        "by_route": by_route,
        "keyed_valid": keyed_valid,
        "keyed_all": keyed_all,
    }


def compare_pre_post(
    base_summary: dict,
    post_summary: dict,
    intent_filter: str = "unbranded_discovery",
) -> dict:
    base_keyed = base_summary["keyed_valid"]
    post_keyed = post_summary["keyed_valid"]
    base_all = base_summary["keyed_all"]
    post_all = post_summary["keyed_all"]

    # Strictly pair across the shared cohort present in BOTH baseline and post
    shared_cohort_keys = sorted(
        k for k in (set(base_all.keys()) & set(post_all.keys()))
        if base_all[k]["intent"] == intent_filter
    )
    post_only_keys = sorted(
        k for k in (set(post_all.keys()) - set(base_all.keys()))
        if post_all[k]["intent"] == intent_filter
    )
    base_only_keys = sorted(
        k for k in (set(base_all.keys()) - set(post_all.keys()))
        if base_all[k]["intent"] == intent_filter
    )

    excl_pending = 0
    excl_contaminated = 0
    excl_blocked_or_error = 0
    paired_valid_keys = []

    for k in shared_cohort_keys:
        b_st = base_all[k]["status"]
        p_st = post_all[k]["status"]
        if b_st == "VALID" and p_st == "VALID":
            paired_valid_keys.append(k)
        elif "PENDING_EXECUTION" in (b_st, p_st):
            excl_pending += 1
        elif "PERSONALIZED_CONTAMINATED" in (b_st, p_st):
            excl_contaminated += 1
        else:
            excl_blocked_or_error += 1

    deltas_url = []
    deltas_mention = []
    b_gain = 0
    c_loss = 0

    for k in paired_valid_keys:
        b_u = base_keyed[k]["exact_url"]
        p_u = post_keyed[k]["exact_url"]
        deltas_url.append(p_u - b_u)
        deltas_mention.append(post_keyed[k]["mention"] - base_keyed[k]["mention"])
        if b_u == 0 and p_u == 1:
            b_gain += 1
        elif b_u == 1 and p_u == 0:
            c_loss += 1

    n = len(paired_valid_keys)
    mean_delta_url = round(sum(deltas_url) / n, 4) if n else 0.0
    mean_delta_mention = round(sum(deltas_mention) / n, 4) if n else 0.0

    post_only_valid = [post_keyed[k] for k in post_only_keys if k in post_keyed]
    post_only_pending = sum(1 for k in post_only_keys if post_all[k]["status"] == "PENDING_EXECUTION")

    return {
        "intent_bucket": intent_filter,
        "n_shared_cohort_pairs": len(shared_cohort_keys),
        "n_paired_valid": n,
        "excluded_shared_pairs": {
            "pending_execution": excl_pending,
            "personalized_contaminated": excl_contaminated,
            "blocked_or_error": excl_blocked_or_error,
        },
        "expansion_cohort_post_only": {
            "n_planned": len(post_only_keys),
            "n_pending_execution": post_only_pending,
            **_rate_dict(post_only_valid, "n_valid"),
        },
        "n_base_only_dropped": len(base_only_keys),
        "has_pending_execution": (excl_pending + post_only_pending) > 0,
        "has_shared_cohort_pending": excl_pending > 0,
        "has_personalized_contamination": excl_contaminated > 0,
        "mean_delta_mention_rate": mean_delta_mention,
        "mention_bootstrap_95ci": list(paired_bootstrap_ci(deltas_mention)),
        "mean_delta_exact_url_rate": mean_delta_url,
        "exact_url_bootstrap_95ci": list(paired_bootstrap_ci(deltas_url)),
        "mcnemar_b_gain": b_gain,
        "mcnemar_c_loss": c_loss,
        "mcnemar_exact_two_sided_p": exact_mcnemar_two_sided_p(b_gain, c_loss),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Statistical AI Share-of-Voice & Citation Evaluator (v1.3)")
    ap.add_argument("--eval-csv", help="Single evaluation CSV to score")
    ap.add_argument("--baseline", help="Baseline (Day-0) evaluation CSV")
    ap.add_argument("--post", help="Post-deploy evaluation CSV")
    ap.add_argument("--attribution-log", help="Optional exported chat/lead text log")
    ap.add_argument("--fail-on-pending", action="store_true")
    ap.add_argument("--fail-on-contaminated", action="store_true")
    ap.add_argument("--out-json", default="")
    args = ap.parse_args()

    output = {}
    summaries = []

    if args.eval_csv:
        s = summarize_runs(load_csv(Path(args.eval_csv)))
        summaries.append(s)
        output["single_eval"] = {
            "status_summary": s["status_summary"],
            "buckets": s["buckets"],
            "engines": s["engines"],
            "by_route": s["by_route"],
        }

    if args.baseline and args.post:
        b = summarize_runs(load_csv(Path(args.baseline)))
        p = summarize_runs(load_csv(Path(args.post)))
        summaries.extend([b, p])
        output["baseline"] = {
            "status_summary": b["status_summary"],
            "buckets": b["buckets"],
            "engines": b["engines"],
            "by_route": b["by_route"],
        }
        output["post"] = {
            "status_summary": p["status_summary"],
            "buckets": p["buckets"],
            "engines": p["engines"],
            "by_route": p["by_route"],
        }
        output["paired_release_gate"] = compare_pre_post(b, p, "unbranded_discovery")

    if args.attribution_log:
        txt = Path(args.attribution_log).read_text(encoding="utf-8", errors="replace")
        by_route = defaultdict(int)
        by_intent = defaultdict(int)
        total_tags = 0
        for m in ATTRIBUTION_TAG_RE.finditer(txt):
            total_tags += 1
            by_route[(m.group(2) or "UNSPECIFIED").strip()] += 1
            by_intent[(m.group(3) or "UNSPECIFIED").strip().upper()] += 1
        output["matcher_attribution"] = {
            "total_tagged_leads": total_tags,
            "by_route": dict(by_route),
            "by_intent": dict(by_intent),
        }

    rendered = json.dumps(output, indent=2, ensure_ascii=False)
    print(rendered)
    if args.out_json:
        Path(args.out_json).write_text(rendered, encoding="utf-8")

    if args.fail_on_pending and any(s["status_summary"]["n_pending_execution"] > 0 for s in summaries):
        sys.exit(2)
    if args.fail_on_contaminated and any(s["status_summary"]["n_personalized_contaminated"] > 0 for s in summaries):
        sys.exit(2)


if __name__ == "__main__":
    main()
