# Google `#1` Website Ranking Playbook (`holyboom.github.io`)

Built with **`n-hour-dynamic-expansion` v2.1.2** + **`ai-seo-geo-architect`** + **`modern-web-guidance`** + **Boom Prompt Director (`local_guidance`)**.

---

## 1. Copy-Ready 3-Hour Autonomous Prompt (`n-hour-dynamic-expansion` + Boom Prompt Director)

Use this standalone prompt whenever launching a future `n-hour-dynamic-expansion` (`N = 180` minutes) Rank-1 optimization or post-crawl iteration wave on any Antigravity, Claude Code, or Codex session:

```text
Work for at least 3 hours (ใช้เวลาทำงานขั้นต่ำ 3 ชั่วโมง) using `n-hour-dynamic-expansion` v2.1.2 to audit, expand, verify, and advance `https://holyboom.github.io/` toward Google Search Rank #1 directly from the website across four query tiers:
1. Tier 1 (Bilingual Personal Entity): `"Theerawee Rangram"`, `"Boom Theerawee"`, `"ธีรวีร์ รางแรม"` -> canonical winners `https://holyboom.github.io/profile/` (EN) and `https://holyboom.github.io/th/profile/` (TH) ahead of `th.jobsdb.com`.
2. Tier 2 (Verified Multi-Agent Autonomy): `Bounded Multi-Agent Autonomy`, `Deterministic Verification Harnesses`, `Beyond Human-in-the-Loop AI architecture`, `E0-E3 evidence grading` -> canonical winners `https://holyboom.github.io/work/verified-autonomous-agents/` (EN) and `https://holyboom.github.io/th/work/verified-autonomous-agents/` (TH).
3. Tier 3 (Technical Engineering Proof): `Thai PDPA PII redaction Python LLM evaluation`, `TruthfulnessGuard Python`, `ThaiPDPARedactor` -> canonical winners `https://holyboom.github.io/work/ai-eval-guardrails/` (EN) and `https://holyboom.github.io/th/work/ai-eval-guardrails/` (TH).
4. Tier 4 (Practitioner Role Discovery): `AI Solutions Architect Bangkok portfolio`, `Agentic AI Solutions Architect Bangkok`, `AI Solutions Architect กรุงเทพ` -> canonical winners `/profile/`, `/th/profile/`, and `/`.

Hard invariants to preserve:
- Never alter `Person` `@id` (`https://holyboom.github.io/#theerawee-rangram`), `CreativeWork` `@id` (`https://holyboom.github.io/work/holymind-portfolio/#project`), `robots.txt` training-bot opt-out, or unapproved historical claims in `scripts/data/profile-gemini-copy.json`.
- Never reintroduce legacy current-capability `"Human-in-the-loop Systems"` labels (retired in favor of bounded multi-agent autonomy, deterministic verification harnesses, and exception-only policy-as-code hard gates; keep historical 2024 ttb career facts accurate).
- Never reintroduce `data-type="service"`, `<meta name="page-type" content="service">`, or price-less Schema.org `Offer`/`makesOffer` nodes (which trigger Google Peregrine shopping warnings), and never emit bare `YYYY-MM-DD` dates in `ProfilePage.dateModified` (always use ISO 8601 `DateTime` with explicit timezone offset, e.g. `2026-12-27T11:55:00+07:00`).
- Never fabricate metrics, client outcomes, employment titles, reviews, or ranking claims, and never leak private repo URLs (`holyboom/holyboom.github.io`, `holyboom/n-hour-dynamic-expansion`). Separate observed SERP/GSC evidence (`E3`) strictly from deploy receipts (`E2`) and inferences.

Decisive acceptance & counter-trials:
1. Run `npm run check`, `python3 scripts/test-discovery-gate.py`, `npm run build` (which enforces `check-discovery.py`, `seo_geo_bundle_auditor.py` G01-G06, and `seo_rank1_verifier.py` R01-R07 on `dist/`), and headless Playwright QA (`qa-profile-copy.cjs`, `qa-profile-thai.cjs`, `PUBLIC_ARTIFACT=1 qa-professional-profile.cjs`, `ENGINE=webkit EXPECTED_BUILD=recruiter-profile qa-edited-journey.cjs`).
2. Counter-trial against "looks-like-success": verify that all 10 canonical HTML routes (plus `sitemap.xml`, `sitemap-pages.xml`, `feed.xml`, and `assets/og/*.png`) are listed in `publish-manifest.json`, return `HTTP 200` on live `https://holyboom.github.io`, keep internal files (`docs/`, `scripts/`, `package.json`) at `HTTP 404`, and keep `llms-full.txt` at `0` orphan 1,500/1,800-char RAG chunks.
3. Inspect live Google SERP + Search Console evidence, fix the highest-impact remaining rank bottleneck, re-run the exact same checks, and close with `nhour_engine.py close-check` separating Observed Evidence, Inference, Proposal, and Unresolved items on Risk Ladder `K=0..4`.
```

---

## 2. Exact `K=1..K=3` Off-Site Authority & Webmaster Execution Runbook (Cody / iMac)

All **10 canonical HTML routes**, `ImageObject` rich results (`4` custom `1200×630` architecture diagrams + `1400×700` cover), RFC 4287 Atom 1.0 syndication feed (`/feed.xml`), ISO 8601 `DateTime` (`+07:00`) structured data, `<meta name="author">` + `<link rel="author">`, OpenGraph `profile:*` tags, 3-node `Person.sameAs` (`LinkedIn`, `GitHub`, `DEV.to`), dual sitemaps (`/sitemap.xml` + pure Sitemap 0.9 `/sitemap-pages.xml`), and automated GitHub Actions post-deploy live HTTPS verification + IndexNow submission are compiled and deployed live on `https://holyboom.github.io/`. Execute `K=1..K=3` on Boom's iMac:

### `K=1` — Google Search Console & Bing Webmaster Closure (Authenticated Browser on iMac)
1. **Submit Pure Sitemap 0.9 Key (`/sitemap-pages.xml`) + Refresh `/sitemap.xml` in GSC**:
   - In Google Search Console (`https://holyboom.github.io/` → *Sitemaps*), submit `https://holyboom.github.io/sitemap-pages.xml` (pure Sitemap 0.9 XML without `xmlns:xhtml`, bypassing GSC's cached `/sitemap.xml` `"Couldn't fetch"` key) and re-submit `https://holyboom.github.io/sitemap.xml` (`10` canonical HTML URLs).
2. **Trigger `Validate Fix` on GSC `ProfilePage` Structured Data**:
   - Open GSC → *Enhancements → Profile page → Invalid datetime value for field "dateModified" (3 items)* and click **Validate Fix** (all 10 routes emit full ISO 8601 `2026-12-27T11:55:00+07:00`).
3. **Request Indexing on Priority Updated & New Routes (GSC + Bing Webmaster Tools)**:
   - `https://holyboom.github.io/` *(clears Google's cached `DtcAugmentedPeregrine` shopping classification)*
   - `https://holyboom.github.io/work/verified-autonomous-agents/` *(new EN Bounded Multi-Agent Autonomy & E0–E3 specification route)*
   - `https://holyboom.github.io/th/work/verified-autonomous-agents/` *(new TH Bounded Multi-Agent Autonomy & E0–E3 specification route)*
   - `https://holyboom.github.io/work/ai-eval-guardrails/` *(new EN Python PDPA/Eval HTML specification route)*
   - `https://holyboom.github.io/th/work/ai-eval-guardrails/` *(new TH Python PDPA/Eval HTML specification route)*
   - *(If daily GSC quota permits)* `https://holyboom.github.io/profile/` and `https://holyboom.github.io/th/profile/` to accelerate `ProfilePage` `dateModified`, `ImageObject`, & 3-node `sameAs` recrawl.

### `K=2` — DR-96 GitHub Cross-Repository Link Equity (`gh` CLI on iMac)
*(Note: `holyboom/ai-eval-guardrails-starter` and `holyboom/holyboom` are now attached to the Antigravity Project resources for future Cloud conversations as well!)*
```bash
# 1) Point flagship open-source repository homepage to the dedicated HTML specification route
gh repo edit holyboom/ai-eval-guardrails-starter \
  --homepage "https://holyboom.github.io/work/ai-eval-guardrails/"

# 2) Update v0.1.0 release notes with all bilingual HTML specification routes + architect profile + llms-full.txt
gh release edit v0.1.0 \
  --repo holyboom/ai-eval-guardrails-starter \
  --notes "Production LLM evaluation & Thai PDPA PII redaction guardrails (exit codes 0/1/2).
- Engineering Specification (EN): https://holyboom.github.io/work/ai-eval-guardrails/
- รายละเอียดสถาปัตยกรรม (TH): https://holyboom.github.io/th/work/ai-eval-guardrails/
- Bounded Multi-Agent Autonomy & E0-E3 Harnesses (EN): https://holyboom.github.io/work/verified-autonomous-agents/
- สถาปัตยกรรม Autonomous Agents & ด่านตรวจ E0-E3 (TH): https://holyboom.github.io/th/work/verified-autonomous-agents/
- Architect Profile (Theerawee Rangram): https://holyboom.github.io/profile/
- Full AI Grounding Corpus: https://holyboom.github.io/llms-full.txt"
```
3. **Update `holyboom/holyboom` Profile `README.md`** to include direct links to:
   - `https://holyboom.github.io/work/verified-autonomous-agents/` (EN Bounded Autonomy & E0–E3 specification)
   - `https://holyboom.github.io/th/work/verified-autonomous-agents/` (TH Bounded Autonomy & E0–E3 specification)
   - `https://holyboom.github.io/work/ai-eval-guardrails/` (EN Python PDPA & Eval specification)
   - `https://holyboom.github.io/th/work/ai-eval-guardrails/` (TH Python PDPA & Eval specification)

### `K=3` — Entity Consolidation & Feed Syndication to Overtake `#1` `th.jobsdb.com` (`"Theerawee Rangram"` & `"ธีรวีร์ รางแรม"`)
1. **DEV Community (`https://dev.to/holyboom_81`) — Bidirectional `sameAs` + Optional Atom RSS Canonical Syndication**:
   - `https://holyboom.github.io/` includes `https://dev.to/holyboom_81` in `Person.sameAs` across all 10 routes.
   - In DEV.to Settings → *Profile*, replace `"404 bio not found"` with `"AI Engineer & AI Solutions Architect in Bangkok (ธีรวีร์ รางแรม) — Creator of HolyMind Framework"` and set **Website URL** = `https://holyboom.github.io/profile/`.
   - *(Optional high-leverage syndication)* In DEV.to Settings → *Extensions → Publishing to DEV Community from RSS*, connect `https://holyboom.github.io/feed.xml` with **"Mark the RSS source as canonical URL by default"** enabled so drafts inherit `rel="canonical"` back to `holyboom.github.io`.
2. **LinkedIn (`https://www.linkedin.com/in/boom-theerawee`) — Once Owner Touch ID Unlocks STP Sheet**:
   - Confirm *Contact Info → Website* points to `https://holyboom.github.io/profile/` and *Featured* includes `https://holyboom.github.io/work/verified-autonomous-agents/`, `https://holyboom.github.io/work/ai-eval-guardrails/`, and `https://holyboom.github.io/`.
3. **Cloudflare Worker (`https://jarvis-penthouse.holyboom18.workers.dev/`) — Verified Reciprocal Author Signal**:
   - Already live and verified (`@id: https://holyboom.github.io/#theerawee-rangram`, `mainEntityOfPage: https://holyboom.github.io/profile/`, `<link rel="author" href="https://holyboom.github.io/">`); preserve on future deploys.
4. **JobsDB Public Search Visibility Lever (`th.jobsdb.com/th/profiles/ธีรวีร์-รางแรม-YZkjwyQbMV`)**:
   - **Option A (Dual Page-1 Ownership `#1` + `#2`)**: Keep JobsDB public, add `https://holyboom.github.io/profile/` in the profile summary if supported, and let consolidated GitHub + DEV.to + LinkedIn + Worker + 10-route internal link equity lift `holyboom.github.io/profile/` from `#2` → `#1`.
   - **Option B (Immediate `#1` Takeover)**: In JobsDB Account → *Profile Visibility*, switch from *Public search engines* to *Standard (JobsDB employers only)* so recruiters inside JobsDB still find you while `https://holyboom.github.io/profile/` immediately takes `#1` on public Google Search.
