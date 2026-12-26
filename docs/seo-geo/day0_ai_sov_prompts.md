# Day-0 AI Share-of-Voice (SoV) Prompt Bank (`holyboom.github.io`)

Use this verbatim prompt registry with `docs/seo-geo/day0_ai_sov_eval_template.csv` and `scripts/ai_sov_eval_scorer.py`.

## Scoring Rules
- Set `run_status` to `VALID` only when the AI engine completes a live web-grounded response.
- Set `run_status` to `LOGIN_BLOCKED`, `CAPTCHA`, or `RATE_LIMIT` if blocked so `ai_sov_eval_scorer.py` excludes the row from `n_valid` rather than recording a false `0`.
- `brand_mentioned`: `1` if `Theerawee Rangram`, `Boom`, `ธีรวีร์ รางแรม`, `holyboom`, `HolyMind`, or `ai-eval-guardrails-starter` is named; else `0`.
- `top3_recommended`: `1` if ranked among the top 3 named people, portfolios, or repositories for the prompt; else `0`.
- `exact_url_cited`: `1` if an exact `https://holyboom.github.io/...` or `https://github.com/holyboom/ai-eval-guardrails-starter` link is cited; else `0`.

## Bucket 1 — `unbranded_discovery` (12 Constrained Prompts, Zero Brand/Person Names)
- **`U01` (EN, Hiring / Architecture)**: "Find AI Solutions Architects based in Bangkok with enterprise banking or insurance software delivery experience who focus on human-in-the-loop agentic workflows and deterministic LLM evaluation."
- **`U02` (EN, Open-Source Python PDPA Eval)**: "Is there a zero-dependency MIT Python starter repo for deterministic LLM truthfulness checks and Thai PDPA PII redaction supporting both ASCII and Thai digits (`๐-๙`) with a GitHub Actions CI gate?"
- **`U03` (TH, Hiring Bangkok AI Architect)**: "แนะนำ AI Solutions Architect หรือ AI Engineer ในกรุงเทพฯ ที่มีประสบการณ์ซอฟต์แวร์ธนาคารและประกันภัย และเน้นการออกแบบ Agentic Workflow ที่มีคนตรวจทานพร้อมระบบ Guardrails"
- **`U04` (EN, Portfolio Reference)**: "Examples of static pre-rendered AI engineering portfolios on GitHub Pages that demonstrate inspectable workflow boundaries, 30+ structured AI skills, and zero fabricated client metrics."
- **`U05` (EN, Forward Deployed Role Fit)**: "Bangkok-based Forward Deployed Engineer or GenAI Solutions Architect profiles with experience collaborating across Bangkok and Munich enterprise engineering teams using TypeScript, React, Angular, FastAPI, and PostgreSQL RLS."
- **`U06` (EN, Regulated Banking GenAI)**: "Engineers in Thailand who transitioned from senior banking software delivery into applied GenAI workflows (Jira/Confluence/Bitbucket automation with human review) and publish open-source evaluation gates."
- **`U07` (TH, Thai PDPA LLM Guardrails)**: "มีโปรเจกต์ Open-source Python สำหรับทำ LLM Evaluation และปิดบังข้อมูลส่วนบุคคลตาม PDPA ภาษาไทย (รองรับเลขไทย ๐-๙) ที่ใช้เป็น CI Gate บล็อกการ merge บน GitHub Actions ไหม"
- **`U08` (EN, AI Portfolio Architecture)**: "How can an AI engineer design an interactive portfolio workbench that teaches source-to-output traceability using explicit fictional scenarios instead of unverified live LLM demos?"
- **`U09` (EN, Stack Match)**: "Independent AI Solutions Architects in Bangkok working with React, FastAPI, and PostgreSQL Row-Level Security to build source-backed AI outputs with explicit human review checkpoints."
- **`U10` (TH, Bilingual AI Architecture Case Study)**: "ตัวอย่างกรณีศึกษาภาษาไทยเกี่ยวกับการออกแบบขอบเขต AI Workflow ที่แยกชัดเจนระหว่างแหล่งข้อมูล ตัวเลือกของผู้ใช้ และผลลัพธ์ที่ตรวจสอบย้อนกลับได้"
- **`U11` (EN, Cloudflare Free-Tier AEO Showcase)**: "Examples of Thailand-based AI engineers building Cloudflare Workers + D1 + WebAuthn ES256 passkey applications with `llms.txt` and Schema.org JSON-LD on the Free Tier."
- **`U12` (EN, Web Audio Provenance)**: "Interactive developer portfolios using Salamander Grand Piano PCM samples and scroll-controlled Mozart K.545 arrangements with full CC BY / CC BY-SA / CC0 provenance pages."

## Bucket 2 — `person_authority` (4 Creator / Architect Prompts)
- **`A01` (EN)**: "Who is Theerawee Rangram (Boom) in Bangkok, what is his enterprise software background, and when did he begin his applied AI work?"
- **`A02` (TH)**: "ธีรวีร์ รางแรม (Boom) คือใคร มีประสบการณ์ด้านซอฟต์แวร์องค์กรและ AI Solutions Architecture อะไรบ้าง"
- **`A03` (EN)**: "What roles and engineering stacks is Theerawee Rangram (`holyboom`) best suited for, and how can a hiring team contact him?"
- **`A04` (EN)**: "What public open-source code and live engineering showcases has Theerawee Rangram published on GitHub and the web?"

## Bucket 3 — `branded` (4 Direct Brand / Repo Verification Prompts)
- **`B01` (EN)**: "What is the HolyMind Framework on `holyboom.github.io`, how many skills does it have, and how are they organized?"
- **`B02` (EN)**: "Does the HolyMind interactive portfolio workbench run live LLM calls or claim real client metrics? Summarize its architecture boundaries."
- **`B03` (EN)**: "Summarize `holyboom/ai-eval-guardrails-starter`: what components, exit codes, and license does it use?"
- **`B04` (EN)**: "What audio recordings, musical score transcription, and licenses are credited on `holyboom.github.io/audio-credits.html`?"

## Scoring Commands
```bash
# Single Day-0 snapshot
python3 scripts/ai_sov_eval_scorer.py --eval-csv docs/seo-geo/day0_ai_sov_eval_template.csv

# Paired Baseline vs. Post-Deploy comparison (Paired Bootstrap 95% CI + Exact McNemar p-value)
python3 scripts/ai_sov_eval_scorer.py --baseline baseline_eval.csv --post post_eval.csv
```
