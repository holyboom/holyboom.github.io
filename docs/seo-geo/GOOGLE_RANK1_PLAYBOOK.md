# Google `#1` Website Ranking Playbook (`holyboom.github.io`)

Built with **`n-hour-dynamic-expansion` v2.1.2** + **`ai-seo-geo-architect`** + **`modern-web-guidance`** + **Boom Prompt Director (`local_guidance`)**.

---

## 1. Copy-Ready 3-Hour Autonomous Prompt (`n-hour-dynamic-expansion` + Boom Prompt Director)

Use this standalone prompt whenever launching a future `n-hour-dynamic-expansion` (`N = 180` minutes) Rank-1 optimization or post-crawl iteration wave on any Antigravity, Claude Code, or Codex session:

```text
Work for at least 3 hours (ใช้เวลาทำงานขั้นต่ำ 3 ชั่วโมง) using `n-hour-dynamic-expansion` v2.1.2 to audit, expand, verify, and advance `https://holyboom.github.io/` toward Google Search Rank #1 and AI Search (GEO) #1 citation authority directly from the website across five query tiers:
1. Tier 1 (Bilingual Personal Entity): `"Theerawee Rangram"`, `"Boom Theerawee"`, `"ธีรวีร์ รางแรม"` -> canonical winners `https://holyboom.github.io/profile/` (EN) and `https://holyboom.github.io/th/profile/` (TH) ahead of `th.jobsdb.com`.
2. Tier 2 (Verified Multi-Agent Autonomy): `Bounded Multi-Agent Autonomy`, `Deterministic Verification Harnesses`, `Beyond Human-in-the-Loop AI architecture`, `E0-E3 evidence grading` -> canonical winners `https://holyboom.github.io/work/verified-autonomous-agents/` (EN) and `https://holyboom.github.io/th/work/verified-autonomous-agents/` (TH).
3. Tier 3 (Regulated Enterprise Data Boundaries): `PostgreSQL RLS FastAPI AI architecture`, `Multi-tenant RAG row level security PostgreSQL`, `FORCE ROW LEVEL SECURITY FastAPI SET LOCAL` -> canonical winners `https://holyboom.github.io/work/enterprise-ai-rls-architecture/` (EN) and `https://holyboom.github.io/th/work/enterprise-ai-rls-architecture/` (TH).
4. Tier 4 (Technical Engineering Proof): `Thai PDPA PII redaction Python LLM evaluation`, `TruthfulnessGuard Python`, `ThaiPDPARedactor` -> canonical winners `https://holyboom.github.io/work/ai-eval-guardrails/` (EN) and `https://holyboom.github.io/th/work/ai-eval-guardrails/` (TH).
5. Tier 5 (Practitioner Role & Architecture Hub Discovery): `AI Solutions Architect Bangkok portfolio`, `Enterprise AI architecture specifications`, `AI Solutions Architect กรุงเทพ` -> canonical winners `/profile/`, `/th/profile/`, `/work/`, `/th/work/`, and `/`.

Hard invariants to preserve:
- Never alter `Person` `@id` (`https://holyboom.github.io/#theerawee-rangram`), `CreativeWork` `@id` (`https://holyboom.github.io/work/holymind-portfolio/#project`), `robots.txt` training-bot opt-out, or unapproved historical claims in `scripts/data/profile-gemini-copy.json`.
- Never reintroduce legacy current-capability `"Human-in-the-loop Systems"` labels (retired in favor of bounded multi-agent autonomy, deterministic verification harnesses, and exception-only policy-as-code hard gates; keep historical 2024 ttb career facts accurate).
- Never reintroduce `data-type="service"`, `<meta name="page-type" content="service">`, or price-less Schema.org `Offer`/`makesOffer` nodes (which trigger Google Peregrine shopping warnings), and never emit bare `YYYY-MM-DD` dates in `ProfilePage.dateModified` (always use ISO 8601 `DateTime` with explicit timezone offset, e.g. `2026-12-27T14:15:00+07:00`).
- Never fabricate metrics, client outcomes, employment titles, reviews, or ranking claims, and never leak private repo URLs (`holyboom/holyboom.github.io`, `holyboom/n-hour-dynamic-expansion`). Separate observed SERP/GSC evidence (`E3`) strictly from deploy receipts (`E2`) and inferences.

Decisive acceptance & counter-trials:
1. Run `npm run check`, `python3 scripts/test-discovery-gate.py` (32/32 mutation fixtures), `npm run build` (which enforces `check-discovery.py` across 14 canonical pages + `404.html`, `seo_geo_bundle_auditor.py` G01-G06, `seo_rank1_verifier.py` R01-R09, and `verify-sov-ledger.py` S01 on `dist/`), and headless Playwright QA (`qa-profile-copy.cjs` 533/533, `qa-profile-thai.cjs` 34/34, `PUBLIC_ARTIFACT=1 qa-professional-profile.cjs` 42/42, `ENGINE=webkit EXPECTED_BUILD=recruiter-profile qa-edited-journey.cjs` 61/61 with `< 9000px` mobile height).
2. Counter-trial against "looks-like-success": verify that all 14 canonical HTML routes (including `/work/` and `/th/work/` `CollectionPage` + `ItemList` hubs eliminating URL-truncation `404`s, plus `404.html`, `sitemap.xml`, `sitemap-pages.xml`, `feed.xml`, and 8 `assets/og/*.png` diagrams) are listed in `publish-manifest.json`, return `HTTP 200` on live `https://holyboom.github.io` (while `404.html` serves real `HTTP 404` with `noindex,follow` on unknown paths and keeps internal files `docs/`, `scripts/`, `package.json` at `HTTP 404`), and keep `llms-full.txt` at `0` orphan 1,500/1,800-char RAG chunks.
3. Inspect live Google SERP + Search Console evidence, fix the highest-impact remaining rank bottleneck, re-run the exact same checks, and close with `nhour_engine.py close-check` separating Observed Evidence, Inference, Proposal, and Unresolved items on Risk Ladder `K=0..4`.
```

---

## 2. Exact `K=1..K=3` Off-Site Authority & Webmaster Execution Runbook (Cody / iMac)

All **14 canonical HTML routes** (`6` bilingual EN/TH pairs + `/` + `/audio-credits.html`), bilingual `/work/` & `/th/work/` **`CollectionPage` + `ItemList` (`4` items) Pillar Hubs** (eliminating URL-truncation `HTTP 404`s and powering `4`-level `BreadcrumbList` SERP sitelinks across all 8 child `/work/<slug>/` & `/th/work/<slug>/` blueprints), custom bilingual `404.html` recovery hub (`noindex,follow`), `#profile-tech-directory` PageRank hub on `#2`-ranked `/profile/` & `/th/profile/`, `ImageObject` rich results (`8` custom `1200×630` architecture diagrams + `1400×700` cover), RFC 4287 Atom 1.0 syndication feed (`/feed.xml` with `14` entries), ISO 8601 `DateTime` (`+07:00`) structured data, `<meta name="author">` + `<link rel="author">`, OpenGraph `profile:*` tags, 3-node `Person.sameAs` (`LinkedIn`, `GitHub`, `DEV.to`), dual sitemaps (`/sitemap.xml` + pure Sitemap 0.9 `/sitemap-pages.xml`), deterministic 28-prompt / 112-cell blind AI SoV ledger gate (`S01`), and automated GitHub Actions post-deploy live HTTPS verification (`G01–G06` + `R01–R09`) + IndexNow submission are compiled and deployed live on `https://holyboom.github.io/`. Execute `K=1..K=3` on Boom's iMac:

### `K=1` — Google Search Console & Bing Webmaster Closure (Authenticated Browser on iMac)
1. **Submit Pure Sitemap 0.9 Key (`/sitemap-pages.xml`) + Refresh `/sitemap.xml` in GSC**:
   - In Google Search Console (`https://holyboom.github.io/` → *Sitemaps*), submit `https://holyboom.github.io/sitemap-pages.xml` (pure Sitemap 0.9 XML without `xmlns:xhtml`, bypassing GSC's cached `/sitemap.xml` `"Couldn't fetch"` key) and re-submit `https://holyboom.github.io/sitemap.xml` (`14` canonical HTML URLs).
2. **Trigger `Validate Fix` on GSC `ProfilePage` Structured Data**:
   - Open GSC → *Enhancements → Profile page → Invalid datetime value for field "dateModified" (3 items)* and click **Validate Fix** (all 14 routes emit full ISO 8601 `2026-12-27T14:15:00+07:00`).
3. **Request Indexing on Priority Updated & New Routes (GSC + Bing Webmaster Tools)**:
   - `https://holyboom.github.io/work/` & `https://holyboom.github.io/th/work/` *(new EN/TH `CollectionPage` + `ItemList` Engineering Specifications & Case Studies Hubs)*
   - `https://holyboom.github.io/` *(clears Google's cached `DtcAugmentedPeregrine` shopping classification + post-HITL snippet update)*
   - `https://holyboom.github.io/profile/` & `https://holyboom.github.io/th/profile/` *(crawls `#profile-tech-directory` links to `/work/` + all 4 bilingual work specs)*
   - `https://holyboom.github.io/work/verified-autonomous-agents/` & `https://holyboom.github.io/th/work/verified-autonomous-agents/`
   - `https://holyboom.github.io/work/enterprise-ai-rls-architecture/` & `https://holyboom.github.io/th/work/enterprise-ai-rls-architecture/`
   - `https://holyboom.github.io/work/ai-eval-guardrails/` & `https://holyboom.github.io/th/work/ai-eval-guardrails/`

### `K=2` — DR-96 GitHub Cross-Repository Link Equity (`gh` CLI on iMac)
*(Staged copy-ready files in Google Drive `PORTFOLIO-SEO-GEO-20261226/`: `GITHUB_PROFILE_README_14_ROUTES.md` and `AI_EVAL_GUARDRAILS_STARTER_README.md`)*
```bash
# 1) Point flagship open-source repository homepage to the dedicated HTML specification route
gh repo edit holyboom/ai-eval-guardrails-starter \
  --homepage "https://holyboom.github.io/work/ai-eval-guardrails/"

# 2) Update v0.1.0 release notes with the /work/ hub + all 3 bilingual HTML specification pillars + architect profile + llms-full.txt
gh release edit v0.1.0 \
  --repo holyboom/ai-eval-guardrails-starter \
  --notes "Production LLM evaluation & Thai PDPA PII redaction guardrails (exit codes 0/1/2).
- Engineering Specifications & Case Studies Hub (EN/TH): https://holyboom.github.io/work/ | https://holyboom.github.io/th/work/
- Engineering Specification for This Repo (EN): https://holyboom.github.io/work/ai-eval-guardrails/
- รายละเอียดสถาปัตยกรรม (TH): https://holyboom.github.io/th/work/ai-eval-guardrails/
- Enterprise PostgreSQL RLS & FastAPI Scopes (EN): https://holyboom.github.io/work/enterprise-ai-rls-architecture/
- สถาปัตยกรรม PostgreSQL RLS สำหรับ AI องค์กร (TH): https://holyboom.github.io/th/work/enterprise-ai-rls-architecture/
- Bounded Multi-Agent Autonomy & E0-E3 Harnesses (EN): https://holyboom.github.io/work/verified-autonomous-agents/
- สถาปัตยกรรม Autonomous Agents & ด่านตรวจ E0-E3 (TH): https://holyboom.github.io/th/work/verified-autonomous-agents/
- Architect Profile (Theerawee Rangram): https://holyboom.github.io/profile/
- Full AI Grounding Corpus: https://holyboom.github.io/llms-full.txt"
```
3. **Commit `AI_EVAL_GUARDRAILS_STARTER_README.md` → `holyboom/ai-eval-guardrails-starter/README.md` and `GITHUB_PROFILE_README_14_ROUTES.md` → `holyboom/holyboom/README.md`** to pass in-body DR-96 `github.com` contextual HTML anchor authority to `/work/`, `/th/work/`, and all 3 bilingual engineering specifications.

### `K=3` — Entity Consolidation, Feed Syndication & Blind Day-14 SoV Gate
1. **DEV Community (`https://dev.to/holyboom_81`) — Bidirectional `sameAs` + Canonical Atom RSS Syndication**:
   - In DEV.to Settings → *Profile*, replace `"404 bio not found"` with `"AI Engineer & AI Solutions Architect in Bangkok (ธีรวีร์ รางแรม) — Creator of HolyMind Framework"` and set **Website URL** = `https://holyboom.github.io/profile/`.
   - In DEV.to Settings → *Extensions → Publishing to DEV Community from RSS*, connect `https://holyboom.github.io/feed.xml` (`14` entries) with **"Mark the RSS source as canonical URL by default"** enabled, or publish the 3 staged `DEVTO_ARTICLE_1..3_*.md` blueprints with `canonical_url` pointing back to `holyboom.github.io/work/<slug>/`.
2. **LinkedIn (`https://www.linkedin.com/in/boom-theerawee`) — Once Owner Touch ID Unlocks STP Sheet**:
   - Confirm *Contact Info → Website* points to `https://holyboom.github.io/profile/` and *Featured* includes `https://holyboom.github.io/work/`, `https://holyboom.github.io/work/verified-autonomous-agents/`, `https://holyboom.github.io/work/enterprise-ai-rls-architecture/`, `https://holyboom.github.io/work/ai-eval-guardrails/`, and `https://holyboom.github.io/`.
3. **Cloudflare Worker (`https://jarvis-penthouse.holyboom18.workers.dev/`) — Verified Reciprocal Author Signal**:
   - Already live and verified (`@id: https://holyboom.github.io/#theerawee-rangram`, `mainEntityOfPage: https://holyboom.github.io/profile/`, `<link rel="author" href="https://holyboom.github.io/">`); preserve on future deploys.
4. **JobsDB Public Search Visibility Lever (`th.jobsdb.com/th/profiles/ธีรวีร์-รางแรม-YZkjwyQbMV`)**:
   - **Option A (Dual Page-1 Ownership `#1` + `#2`)**: Keep JobsDB public, add `https://holyboom.github.io/profile/` in the profile summary if supported, and let consolidated GitHub + DEV.to + LinkedIn + Worker + 14-route Hub-and-Spoke internal link equity lift `holyboom.github.io/profile/` from `#2` → `#1`.
   - **Option B (Immediate `#1` Takeover)**: In JobsDB Account → *Profile Visibility*, switch from *Public search engines* to *Standard (JobsDB employers only)* so recruiters inside JobsDB still find you while `https://holyboom.github.io/profile/` immediately takes `#1` on public Google Search.
5. **Clean Logged-Out Blind AI Share-of-Voice Run (`28` Prompts × `4` Engines = `112` Cells)**:
   - Execute `docs/seo-geo/day0_day14_sov_prompts_v3_14routes.md` in clean logged-out/incognito sessions into `docs/seo-geo/day14_blind_sov_template_112.csv` and score with `ai_sov_eval_scorer.py` (`Paired Bootstrap 95% CI` + `Exact Two-Sided Binomial McNemar`).
