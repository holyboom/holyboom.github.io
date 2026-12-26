# Google `#1` Website Ranking Playbook (`holyboom.github.io`)

Built with **`n-hour-dynamic-expansion` v2.1.2** + **`ai-seo-geo-architect`** + **Boom Prompt Director (`local_guidance`)**.

---

## 1. Copy-Ready 3-Hour Autonomous Prompt (`n-hour-dynamic-expansion` + Boom Prompt Director)

Use this standalone prompt whenever launching a future `n-hour-dynamic-expansion` (`N = 180` minutes) Rank-1 optimization or post-crawl iteration wave on any Antigravity, Claude Code, or Codex session:

```text
Work for at least 3 hours (ใช้เวลาทำงานขั้นต่ำ 3 ชั่วโมง) using `n-hour-dynamic-expansion` v2.1.2 to audit, expand, verify, and advance `https://holyboom.github.io/` toward Google Search Rank #1 directly from the website across three query tiers:
1. Tier 1 (Bilingual Personal Entity): `"Theerawee Rangram"`, `"Boom Theerawee"`, `"ธีรวีร์ รางแรม"` -> canonical winners `https://holyboom.github.io/profile/` (EN) and `https://holyboom.github.io/th/profile/` (TH) ahead of `th.jobsdb.com`.
2. Tier 2 (Technical Engineering Proof): `Thai PDPA PII redaction Python LLM evaluation`, `TruthfulnessGuard Python`, `ThaiPDPARedactor` -> canonical winners `https://holyboom.github.io/work/ai-eval-guardrails/` (EN) and `https://holyboom.github.io/th/work/ai-eval-guardrails/` (TH).
3. Tier 3 (Practitioner Role Discovery): `AI Solutions Architect Bangkok portfolio`, `Agentic AI Solutions Architect Bangkok`, `AI Solutions Architect กรุงเทพ` -> canonical winners `/profile/`, `/th/profile/`, and `/`.

Hard invariants to preserve:
- Never alter `Person` `@id` (`https://holyboom.github.io/#theerawee-rangram`), `CreativeWork` `@id` (`https://holyboom.github.io/work/holymind-portfolio/#project`), `robots.txt` training-bot opt-out, or any of the 533 approved strings in `scripts/data/profile-gemini-copy.json`.
- Never reintroduce `data-type="service"`, `<meta name="page-type" content="service">`, or price-less Schema.org `Offer`/`makesOffer` nodes (which trigger Google Peregrine shopping warnings).
- Never fabricate metrics, client outcomes, employment titles, reviews, or ranking claims. Separate observed SERP/GSC evidence (`E3`) strictly from deploy receipts (`E2`) and inferences.

Decisive acceptance & counter-trials:
1. Run `npm run check`, `python3 scripts/test-discovery-gate.py`, `npm run build` (which enforces `check-discovery.py`, `seo_geo_bundle_auditor.py` G01-G06, and `seo_rank1_verifier.py` R01-R06 on `dist/`), and headless Playwright QA (`qa-profile-copy.cjs`, `qa-profile-thai.cjs`, `qa-professional-profile.cjs`, `qa-edited-journey.cjs`).
2. Counter-trial against "looks-like-success": verify that every new or updated route is listed in `publish-manifest.json`, returns `HTTP 200` on live `https://holyboom.github.io`, keeps internal files (`docs/`, `scripts/`, `package.json`) at `HTTP 404`, and keeps `llms-full.txt` at `0` orphan 1,500/1,800-char RAG chunks.
3. Inspect live Google SERP + Search Console evidence, fix the highest-impact remaining rank bottleneck, re-run the exact same checks, and close with `nhour_engine.py close-check` separating Observed Evidence, Inference, Proposal, and Unresolved items on Risk Ladder `K=0..4`.
```

---

## 2. Exact Off-Site Authority Consolidation Steps (Cody / iMac Execution)

Now that all **8 canonical HTML routes** are pre-rendered and live on `https://holyboom.github.io/`, execute these four off-site steps to concentrate DR-96 GitHub + Cloudflare Worker + Search Console equity directly onto your canonical pages and overtake `th.jobsdb.com` (`#1` → `#2`):

### Step A — Point `holyboom/ai-eval-guardrails-starter` (`v0.1.0`) to `/work/ai-eval-guardrails/`
```bash
# Point repo homepage directly to the new dedicated HTML specification page (or keep /profile/ and link /work/ai-eval-guardrails/ at top of README.md)
gh repo edit holyboom/ai-eval-guardrails-starter \
  --homepage "https://holyboom.github.io/work/ai-eval-guardrails/"

# Update v0.1.0 release notes to include both HTML spec pages + llms-full.txt
gh release edit v0.1.0 \
  --repo holyboom/ai-eval-guardrails-starter \
  --notes "Production LLM evaluation & Thai PDPA PII redaction guardrails (exit codes 0/1/2).
- Engineering Specification (EN): https://holyboom.github.io/work/ai-eval-guardrails/
- รายละเอียดสถาปัตยกรรม (TH): https://holyboom.github.io/th/work/ai-eval-guardrails/
- Architect Profile (Theerawee Rangram): https://holyboom.github.io/profile/
- Full AI Grounding Corpus: https://holyboom.github.io/llms-full.txt"
```

### Step B — Add the 2 New Engineering Routes to `holyboom/holyboom` Profile `README.md`
Add under **Public Engineering Proof**:
- `https://holyboom.github.io/work/ai-eval-guardrails/` (EN specification)
- `https://holyboom.github.io/th/work/ai-eval-guardrails/` (TH specification)

### Step C — Reciprocal Author Link from `jarvis-penthouse.holyboom18.workers.dev`
Ensure the footer and JSON-LD `author` / `creator` on `https://jarvis-penthouse.holyboom18.workers.dev/` include:
- `<a href="https://holyboom.github.io/profile/" rel="author">Theerawee Rangram (Boom) — AI Solutions Architect</a>`
- `"author": {"@type": "Person", "@id": "https://holyboom.github.io/#theerawee-rangram", "name": "Theerawee Rangram", "url": "https://holyboom.github.io/profile/"}`

### Step D — Google Search Console & JobsDB Lever
1. **Google Search Console (`https://holyboom.github.io/`)**:
   - Re-submit `https://holyboom.github.io/sitemap.xml` (`8` canonical HTML URLs).
   - Run **URL Inspection → Request Indexing** on:
     1. `https://holyboom.github.io/` *(clears Google's cached `document_shopping_classification` tag now that `data-type="service"`, `page-type="service"`, and `makesOffer` are purged)*
     2. `https://holyboom.github.io/work/ai-eval-guardrails/` *(indexes the new EN Python PDPA/Eval HTML route)*
     3. `https://holyboom.github.io/th/work/ai-eval-guardrails/` *(indexes the new TH Python PDPA/Eval HTML route)*
2. **JobsDB Profile (`th.jobsdb.com/th/profiles/ธีรวีร์-รางแรม-YZkjwyQbMV`)**:
   - **Option 1 (Keep both `#1` & `#2` on Page 1)**: Keep JobsDB public, add `https://holyboom.github.io/profile/` in the profile summary if supported, and let consolidated GitHub + Worker + internal link equity push `holyboom.github.io/profile/` from `#2` → `#1`.
   - **Option 2 (Immediate `#1` takeover)**: In JobsDB Account → *Profile Visibility*, switch from *Public search engines* to *Standard (JobsDB employers only)* so recruiters inside JobsDB still find you while `https://holyboom.github.io/profile/` immediately takes `#1` on public Google Search.
