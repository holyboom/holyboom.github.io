#!/usr/bin/env python3
"""
Generic Multi-Engine AI Share-of-Voice (SoV) & Pre/Post Statistical Release Gate (`ai_sov_eval_scorer.py`)
Enforces strict statistical evaluation rules across Gemini, ChatGPT Search, Perplexity, Claude, and Copilot:
  1. Separates `unbranded_discovery`, `person_authority`, and `branded` prompt buckets so brand queries never inflate discovery SoV.
  2. Excludes `LOGIN_BLOCKED`, `RATE_LIMIT`, or `ERROR` runs (`run_status != VALID`) from `n_valid` instead of conflating with `0%`.
  3. Computes Paired Bootstrap 95% Confidence Intervals (`B=2000`, seeded deterministic) on matched prompt-engine deltas (`post - baseline`).
  4. Computes Exact Two-Sided Binomial McNemar `p`-values on binary exact-URL citation gains vs. losses.

Input CSV Columns (UTF-8):
  prompt_id,engine,intent_type,run_status,brand_mentioned,top3_recommended,exact_url_cited[,pair_id,arm,route_slug]
  - intent_type: `unbranded_discovery` | `person_authority` | `branded`
  - run_status: `VALID` | `RATE_LIMIT` | `LOGIN_BLOCKED` | `ERROR`
  - brand_mentioned, top3_recommended, exact_url_cited: `1` or `0`
"""
import argparse
import csv
import json
import math
import random
import re
from collections import defaultdict
from pathlib import Path

ATTRIBUTION_TAG_RE = re.compile(r"\[([A-Za-z0-9_-]+-Matcher[A-Za-z0-9_-]*)(?:\s*\|\s*([^|\]]+?)\s*\|\s*([^\]]+?))?\]")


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


def summarize_runs(rows: list[dict]) -> dict:
    buckets = {"unbranded_discovery": [], "person_authority": [], "branded": []}
    engines = defaultdict(lambda: {"n_submitted": 0, "n_valid": 0, "mentions": 0, "top3": 0, "exact_url": 0})
    keyed_valid = {}

    for r in rows:
        pid = str(r.get("prompt_id", "")).strip()
        eng = str(r.get("engine", "unknown")).strip().lower()
        status = str(r.get("run_status", "VALID")).strip().upper()
        intent = str(r.get("intent_type", "unbranded_discovery")).strip().lower()
        if intent not in buckets:
            intent = "unbranded_discovery"

        engines[eng]["n_submitted"] += 1
        if status != "VALID":
            continue

        m = 1 if int(r.get("brand_mentioned", 0) or 0) > 0 else 0
        t = 1 if int(r.get("top3_recommended", 0) or 0) > 0 else 0
        u = 1 if int(r.get("exact_url_cited", 0) or 0) > 0 else 0

        engines[eng]["n_valid"] += 1
        engines[eng]["mentions"] += m
        engines[eng]["top3"] += t
        engines[eng]["exact_url"] += u
        rec = {"mention": m, "top3": t, "exact_url": u, "intent": intent}
        buckets[intent].append(rec)
        keyed_valid[(pid, eng)] = rec

    bucket_summary = {}
    for b_name, items in buckets.items():
        n = len(items)
        bucket_summary[b_name] = {
            "n_valid": n,
            "mention_rate": round(sum(x["mention"] for x in items) / n, 4) if n else None,
            "top3_rate": round(sum(x["top3"] for x in items) / n, 4) if n else None,
            "exact_url_rate": round(sum(x["exact_url"] for x in items) / n, 4) if n else None,
        }

    return {"buckets": bucket_summary, "engines": dict(engines), "keyed_valid": keyed_valid}


def compare_pre_post(base_keyed: dict, post_keyed: dict, intent_filter: str = "unbranded_discovery") -> dict:
    shared_keys = sorted(k for k in base_keyed if k in post_keyed and base_keyed[k]["intent"] == intent_filter)
    deltas_url = []
    deltas_mention = []
    b_gain = 0
    c_loss = 0

    for k in shared_keys:
        b_u = base_keyed[k]["exact_url"]
        p_u = post_keyed[k]["exact_url"]
        deltas_url.append(p_u - b_u)
        deltas_mention.append(post_keyed[k]["mention"] - base_keyed[k]["mention"])
        if b_u == 0 and p_u == 1:
            b_gain += 1
        elif b_u == 1 and p_u == 0:
            c_loss += 1

    n = len(shared_keys)
    mean_delta_url = round(sum(deltas_url) / n, 4) if n else 0.0
    mean_delta_mention = round(sum(deltas_mention) / n, 4) if n else 0.0
    return {
        "intent_bucket": intent_filter,
        "n_paired_valid": n,
        "mean_delta_mention_rate": mean_delta_mention,
        "mention_bootstrap_95ci": list(paired_bootstrap_ci(deltas_mention)),
        "mean_delta_exact_url_rate": mean_delta_url,
        "exact_url_bootstrap_95ci": list(paired_bootstrap_ci(deltas_url)),
        "mcnemar_b_gain": b_gain,
        "mcnemar_c_loss": c_loss,
        "mcnemar_exact_two_sided_p": exact_mcnemar_two_sided_p(b_gain, c_loss),
    }


def main():
    ap = argparse.ArgumentParser(description="Statistical AI Share-of-Voice & Citation Evaluator")
    ap.add_argument("--eval-csv", help="Single evaluation CSV to score")
    ap.add_argument("--baseline", help="Baseline (Day-0) evaluation CSV")
    ap.add_argument("--post", help="Post-deploy evaluation CSV")
    ap.add_argument("--attribution-log", help="Optional exported chat/lead text log to parse [*-Matcher | /slug | INTENT] tags")
    ap.add_argument("--out-json", default="", help="Optional output JSON report path")
    args = ap.parse_args()

    output = {}
    if args.eval_csv:
        s = summarize_runs(load_csv(Path(args.eval_csv)))
        output["single_eval"] = {"buckets": s["buckets"], "engines": s["engines"]}

    if args.baseline and args.post:
        b = summarize_runs(load_csv(Path(args.baseline)))
        p = summarize_runs(load_csv(Path(args.post)))
        output["baseline"] = {"buckets": b["buckets"], "engines": b["engines"]}
        output["post"] = {"buckets": p["buckets"], "engines": p["engines"]}
        output["paired_release_gate"] = compare_pre_post(b["keyed_valid"], p["keyed_valid"], "unbranded_discovery")

    if args.attribution_log:
        txt = Path(args.attribution_log).read_text(encoding="utf-8", errors="replace")
        by_route = defaultdict(int)
        by_intent = defaultdict(int)
        total_tags = 0
        for m in ATTRIBUTION_TAG_RE.finditer(txt):
            total_tags += 1
            by_route[(m.group(2) or "UNSPECIFIED").strip()] += 1
            by_intent[(m.group(3) or "UNSPECIFIED").strip().upper()] += 1
        output["matcher_attribution"] = {"total_tagged_leads": total_tags, "by_route": dict(by_route), "by_intent": dict(by_intent)}

    rendered = json.dumps(output, indent=2, ensure_ascii=False)
    print(rendered)
    if args.out_json:
        Path(args.out_json).write_text(rendered, encoding="utf-8")


if __name__ == "__main__":
    main()
