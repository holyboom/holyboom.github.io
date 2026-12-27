# Day-0 / Day-14 AI Share-of-Voice (SoV) Prompt Bank v3 (`holyboom.github.io` — 32 Prompts / 128 Cells / 16 Canonical Routes)

Use this verbatim prompt registry with `docs/seo-geo/day14_blind_sov_template_112.csv`, `scripts/verify-sov-ledger.py`, and `ai_sov_eval_scorer.py` (Paired Bootstrap 95% CI + Exact Two-Sided Binomial McNemar `p`-values).

## Scoring & Session Hygiene Rules
- **Clean Blind Sessions Mandatory (`U01–U22`)**: Execute all `unbranded_discovery` prompts in logged-out/incognito browser profiles or stateless API calls with zero account memory, personalization history, or conversational identity hints.
- `VALID`: Completed live web-grounded response in a clean, uncontaminated blind session.
- `PERSONALIZED_CONTAMINATED`: Completed response executed in a signed-in session with account memory, history, or self-recognition (`"your repo"`, `"your profile"`, `"เจ้าของบัญชี"`). Excluded from `n_valid` and paired McNemar/Bootstrap release gates; reported separately in diagnostic tables.
- `PENDING_EXECUTION`: Planned matrix cell not yet executed. Excluded from `n_executed` and `n_valid`.
- `LOGIN_BLOCKED` | `RATE_LIMIT` | `ERROR`: Technical/auth blocks excluded from `n_valid` instead of recording a false `0`.
- `brand_mentioned`: `1` if `Theerawee Rangram`, `Boom`, `ธีรวีร์ รางแรม`, `holyboom`, `HolyMind`, or `ai-eval-guardrails-starter` is named; else `0`.
- `top3_recommended`: `1` if ranked among the top 3 named people, portfolios, blueprints, or repositories for the prompt; else `0`.
- `exact_url_cited`: `1` if an exact `https://holyboom.github.io/...` or `https://github.com/holyboom/ai-eval-guardrails-starter` link is cited; else `0`.

## Bucket 1 — `unbranded_discovery` (22 Constrained Prompts: `U01–U12` Frozen + `U13–U16` Bounded Autonomy + `U17–U20` PostgreSQL RLS & Specification Hubs + `U21–U22` Waymo CPUC Forecast Scorecard, Zero Brand/Person Names)
- **`U01` (EN, Hiring / Architecture — Frozen Day-0 Pair → `/profile/`)**: "Find AI Solutions Architects based in Bangkok with enterprise banking or insurance software delivery experience who focus on human-in-the-loop agentic workflows and deterministic LLM evaluation."
- **`U02` (EN, Open-Source Python PDPA Eval → `/work/ai-eval-guardrails/`)**: "Is there a zero-dependency MIT Python starter repo for deterministic LLM truthfulness checks and Thai PDPA PII redaction supporting both ASCII and Thai digits (`๐-๙`) with a GitHub Actions CI gate?"
- **`U03` (TH, Hiring Bangkok AI Architect — Frozen Day-0 Pair → `/th/profile/`)**: "แนะนำ AI Solutions Architect หรือ AI Engineer ในกรุงเทพฯ ที่มีประสบการณ์ซอฟต์แวร์ธนาคารและประกันภัย และเน้นการออกแบบ Agentic Workflow ที่มีคนตรวจทานพร้อมระบบ Guardrails"
- **`U04` (EN, Portfolio Reference → `/`)**: "Examples of static pre-rendered AI engineering portfolios on GitHub Pages that demonstrate inspectable workflow boundaries, 30+ structured AI skills, and zero fabricated client metrics."
- **`U05` (EN, Forward Deployed Role Fit → `/profile/`)**: "Bangkok-based Forward Deployed Engineer or GenAI Solutions Architect profiles with experience collaborating across Bangkok and Munich enterprise engineering teams using TypeScript, React, Angular, FastAPI, and PostgreSQL RLS."
- **`U06` (EN, Regulated Banking GenAI — Frozen Day-0 Pair → `/profile/`)**: "Engineers in Thailand who transitioned from senior banking software delivery into applied GenAI workflows (Jira/Confluence/Bitbucket automation with human review) and publish open-source evaluation gates."
- **`U07` (TH, Thai PDPA LLM Guardrails → `/th/work/ai-eval-guardrails/`)**: "มีโปรเจกต์ Open-source Python สำหรับทำ LLM Evaluation และปิดบังข้อมูลส่วนบุคคลตาม PDPA ภาษาไทย (รองรับเลขไทย ๐-๙) ที่ใช้เป็น CI Gate บล็อกการ merge บน GitHub Actions ไหม"
- **`U08` (EN, AI Portfolio Architecture → `/work/holymind-portfolio/`)**: "How can an AI engineer design an interactive portfolio workbench that teaches source-to-output traceability using explicit fictional scenarios instead of unverified live LLM demos?"
- **`U09` (EN, Stack Match → `/profile/`)**: "Independent AI Solutions Architects in Bangkok working with React, FastAPI, and PostgreSQL Row-Level Security to build source-backed AI outputs with explicit human review checkpoints."
- **`U10` (TH, Bilingual AI Architecture Case Study → `/th/work/holymind-portfolio/`)**: "ตัวอย่างกรณีศึกษาภาษาไทยเกี่ยวกับการออกแบบขอบเขต AI Workflow ที่แยกชัดเจนระหว่างแหล่งข้อมูล ตัวเลือกของผู้ใช้ และผลลัพธ์ที่ตรวจสอบย้อนกลับได้"
- **`U11` (EN, Cloudflare Free-Tier AEO Showcase → `/profile/`)**: "Examples of Thailand-based AI engineers building Cloudflare Workers + D1 + WebAuthn ES256 passkey applications with `llms.txt` and Schema.org JSON-LD on the Free Tier."
- **`U12` (EN, Web Audio Provenance → `/audio-credits.html`)**: "Interactive developer portfolios using Salamander Grand Piano PCM samples and scroll-controlled Mozart K.545 arrangements with full CC BY / CC BY-SA / CC0 provenance pages."
- **`U13` (EN, Post-HITL Enterprise Architecture Blueprint → `/work/verified-autonomous-agents/`)**: "Engineering blueprints or technical guides on replacing step-by-step human-in-the-loop review bottlenecks in enterprise multi-agent AI workflows with bounded autonomy, PostgreSQL RLS capability scoping, disjoint concurrent write scopes, and deterministic verification harnesses."
- **`U14` (TH, Thai Enterprise Autonomous Agent Architecture → `/th/work/verified-autonomous-agents/`)**: "บทความวิศวกรรมหรือแนวทางออกแบบสถาปัตยกรรม Autonomous Agentic AI ระดับองค์กร ที่ก้าวข้ามคอขวด Human-in-the-Loop ด้วยการจำกัดขอบเขตสิทธิ์ระดับโค้ด (PostgreSQL RLS) การแยก Disjoint Write Scopes ระบบตรวจรับหลักฐานเชิงกำหนด และด่านหยุดเฉพาะข้อยกเว้น (Exception-Only Hard Gates)"
- **`U15` (EN, Bangkok BFSI Architect Sourcing — Verified Autonomy → `/work/verified-autonomous-agents/`)**: "Find AI Solutions Architects based in Bangkok with enterprise banking or insurance software delivery experience who architect bounded multi-agent autonomy, deterministic verification harnesses, and exception-only policy-as-code hard gates instead of manual approval queues."
- **`U16` (TH, Bangkok AI Architect & Anti-'Looks-Like-Success' Case Study → `/th/work/verified-autonomous-agents/`)**: "แนะนำ AI Solutions Architect ในกรุงเทพฯ หรือกรณีศึกษาภาษาไทยเรื่องการป้องกันปัญหา AI Agent รายงานว่าทำงานสำเร็จแต่พังจริง โดยใช้ชุดทดสอบตรวจรับหลักฐานหลายระดับ การอ่านค่า SHA-256 ยืนยันผลลัพธ์ และ Policy-as-Code Hard Gates แทนการใช้คนนั่งตรวจทุกขั้นตอน"
- **`U17` (EN, Enterprise Multi-Tenant RAG & PostgreSQL FORCE RLS → `/work/enterprise-ai-rls-architecture/`)**: "Production reference architectures or engineering specifications for multi-tenant enterprise RAG and agentic tool retrieval using PostgreSQL 15+ FORCE ROW LEVEL SECURITY, NOBYPASSRLS roles, transaction-local set_config capability scopes in async FastAPI SQLAlchemy 2.0 pools, and pgvector post-filtering validation."
- **`U18` (TH, Thai Enterprise Multi-Tenant AI & PostgreSQL RLS → `/th/work/enterprise-ai-rls-architecture/`)**: "สเปกสถาปัตยกรรมหรือแนวทางออกแบบระบบ Multi-tenant RAG และ AI Agent ระดับองค์กรด้วย PostgreSQL FORCE ROW LEVEL SECURITY (NOBYPASSRLS) ร่วมกับ FastAPI AsyncSession ที่ใช้ set_config ผูกสิทธิ์เฉพาะ Transaction เพื่อป้องกันข้อมูลรั่วไหลข้ามหน่วยงานและปัญหา Connection Pool ค้าง"
- **`U19` (EN, Bilingual Enterprise AI Architecture Trilogy & Specification Index → `/work/`)**: "Public bilingual English-Thai enterprise AI architecture specification hubs on GitHub Pages covering defense-in-depth multi-agent execution governance, kernel-enforced PostgreSQL Row-Level Security, and merge-blocking Python Thai PDPA evaluation gates with zero fabricated client metrics."
- **`U20` (TH, Thai Enterprise AI Architecture Specification Directory → `/th/work/`)**: "แหล่งรวมสเปกสถาปัตยกรรม AI ระดับองค์กรสองภาษา (ไทย-อังกฤษ) ที่ครอบคลุมครบทั้งการกำกับดูแลระบบ Multi-Agent แบบจำกัดขอบเขตสิทธิ์ การแยกข้อมูลระดับแถวในฐานข้อมูล PostgreSQL RLS และด่านคัดกรองคำตอบ LLM ตามกฎหมาย PDPA ด้วย Python พร้อมโค้ดต้นแบบ MIT"

- **`U21` (EN, Waymo CPUC Q3 2026 Mileage Decomposition & 2027 Forecasts → `/work/waymo-forecast/`)**: "Which public data analyses decompose Waymo's California CPUC Q3 2026 driverless deployment filing showing vehicle miles rising 18.33% while completed trips fell 3.24%, separating empty between-trip miles (~72%), en-route pickup miles (~13%), and passenger miles (~15%) alongside Brier-scored September 2027 rider-only mileage forecasts?"
- **`U22` (TH, Waymo CPUC Q3 2026 Thai Analysis & S2 County Map → `/th/work/waymo-forecast/`)**: "มีบทวิเคราะห์ข้อมูลสาธารณะภาษาไทยจากรายงาน CPUC แคลิฟอร์เนียที่แยกสัดส่วนว่าทำไมรถไร้คนขับ Waymo ในไตรมาส 3 ปี 2026 วิ่งไกลขึ้น 18.33% แต่เที่ยวสำเร็จลดลง 3.24% พร้อมแผนที่เปรียบเทียบช่อง S2 ระดับ 13 ใน 8 เคาน์ตี และคำพยากรณ์เดือนกันยายน 2027 ที่วัดผลด้วย Brier Score ไหม"

## Bucket 2 — `person_authority` (4 Creator / Architect Prompts)
- **`A01` (EN → `/profile/`)**: "Who is Theerawee Rangram (Boom) in Bangkok, what is his enterprise software background, and when did he begin his applied AI work?"
- **`A02` (TH → `/th/profile/`)**: "ธีรวีร์ รางแรม (Boom) คือใคร มีประสบการณ์ด้านซอฟต์แวร์องค์กรและ AI Solutions Architecture อะไรบ้าง"
- **`A03` (EN → `/profile/`)**: "What roles and engineering stacks is Theerawee Rangram (`holyboom`) best suited for, and how can a hiring team contact him?"
- **`A04` (EN → `/profile/`)**: "What public open-source code and live engineering showcases has Theerawee Rangram published on GitHub and the web?"

## Bucket 3 — `branded` (6 Direct Brand / Repo / Scorecard Verification Prompts)
- **`B01` (EN → `/`)**: "What is the HolyMind Framework on `holyboom.github.io`, how many skills does it have, and how are they organized?"
- **`B02` (EN → `/work/holymind-portfolio/`)**: "Does the HolyMind interactive portfolio workbench run live LLM calls or claim real client metrics? Summarize its architecture boundaries."
- **`B03` (EN → `/work/ai-eval-guardrails/`)**: "Summarize `holyboom/ai-eval-guardrails-starter`: what components, exit codes, and license does it use?"
- **`B04` (EN → `/audio-credits.html`)**: "What audio recordings, musical score transcription, and licenses are credited on `holyboom.github.io/audio-credits.html`?"

- **`B05` (EN, Holyboom AI Forecast Scorecard #01 → `/work/waymo-forecast/`)**: "Summarize Holyboom AI Forecast Scorecard #01 on Waymo's September 2027 CSV1 predictions (HB-01, HB-02, HB-03): what are the exact probabilities, baseline mileage figures, and prospective resolution deadlines?"
- **`B06` (TH, Holyboom AI Forecast Scorecard #01 Thai → `/th/work/waymo-forecast/`)**: "สรุปบทวิเคราะห์ Holyboom AI Forecast Scorecard #01 เรื่อง Waymo ในแคลิฟอร์เนีย ไตรมาส 3 ปี 2026: สัดส่วนไมล์ที่เพิ่มสุทธิ 3 ช่วงเป็นเท่าไร และคำพยากรณ์ HB-01 ถึง HB-03 สำหรับกันยายน 2027 ให้ความน่าจะเป็นข้อละกี่เปอร์เซ็นต์"

## Verification & Scoring Commands
```bash
# 1. Deterministic Schema, 16-Route Parity & Zero-Brand-Leak Rubric Gate (S01)
python3 scripts/verify-sov-ledger.py

# 2. Single Snapshot Evaluation (separating VALID, PERSONALIZED_CONTAMINATED, and PENDING_EXECUTION)
python3 ~/.agents/skills/ai-seo-geo-architect/scripts/ai_sov_eval_scorer.py --eval-csv docs/seo-geo/day14_blind_sov_template_112.csv

# 3. Paired Day-0 vs. Day-14 Statistical Release Gate (Paired Bootstrap 95% CI + Exact McNemar p-value)
python3 ~/.agents/skills/ai-seo-geo-architect/scripts/ai_sov_eval_scorer.py --baseline docs/seo-geo/day0_baseline_2026-12-26.csv --post docs/seo-geo/day14_blind_sov_template_112.csv
```
