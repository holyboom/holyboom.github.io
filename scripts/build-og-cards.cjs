#!/usr/bin/env node
/* Generate deterministic 1200x630 bilingual architecture OG & Rich Result PNG cards. */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'og');
fs.mkdirSync(OUT_DIR, { recursive: true });

function fontBase64(rel) {
  return fs.readFileSync(path.join(ROOT, rel)).toString('base64');
}

const soraB64 = fontBase64('assets/fonts/sora-latin.woff2');
const dmB64 = fontBase64('assets/fonts/dm-sans-latin.woff2');
const thaiB64 = fontBase64('assets/fonts/noto-sans-thai.woff2');

const CARDS = [
  {
    file: 'ai-eval-guardrails-en.png',
    eyebrow: 'OPEN-SOURCE MIT PYTHON ARCHITECTURE · HOLYBOOM.GITHUB.IO',
    title: 'Deterministic LLM Evaluation & Thai PDPA PII Redaction',
    subtitle: 'Zero-dependency Python 3.9+ runtime & merge-blocking CI gates',
    nodes: [
      { step: '01 / EVIDENCE GATE', name: 'TruthfulnessGuard', detail: 'Unicode NFC claim check & banned-phrase precedence' },
      { step: '02 / PRIVACY MASK', name: 'ThaiPDPARedactor', detail: 'ASCII 0–9 + Thai ๐–๙ numerals & idempotent PDPA masking' },
      { step: '03 / CI HARNESS', name: 'eval_gate.py', detail: '8 golden fixtures · Exit codes 0 / 1 / 2 in GitHub Actions' },
    ],
    author: 'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) — AI Engineer & AI Solutions Architect, Bangkok',
    badge: 'v0.2.0 · Python stdlib',
  },
  {
    file: 'ai-eval-guardrails-th.png',
    eyebrow: 'สถาปัตยกรรม OPEN-SOURCE MIT PYTHON · HOLYBOOM.GITHUB.IO',
    title: 'การประเมินความถูกต้อง LLM และการคัดกรองข้อมูล PDPA ภาษาไทย',
    subtitle: 'ด่านตรวจสอบเชิงกำหนด (Deterministic Gate) ไร้แพ็กเกจภายนอกบน Python 3.9+ และ CI',
    nodes: [
      { step: '01 / ตรวจหลักฐาน', name: 'TruthfulnessGuard', detail: 'เทียบหลักฐาน Unicode NFC และสกัดข้อความต้องห้ามทันที' },
      { step: '02 / ปิดบังข้อมูล PDPA', name: 'ThaiPDPARedactor', detail: 'รองรับเลขอารบิก 0–9 และเลขไทย ๐–๙ แบบ Idempotent' },
      { step: '03 / ด่านบล็อก CI', name: 'eval_gate.py', detail: 'ชุดทดสอบมาตรฐาน 8 เคส · Exit Code 0 / 1 / 2 บน GitHub Actions' },
    ],
    author: 'ธีรวีร์ รางแรม (Theerawee Rangram · Boom) — AI Engineer & AI Solutions Architect กรุงเทพฯ',
    badge: 'v0.2.0 · Python stdlib',
  },
  {
    file: 'verified-autonomous-agents-en.png',
    eyebrow: '2026 ENTERPRISE AI ARCHITECTURE · BEYOND HUMAN-IN-THE-LOOP',
    title: 'Bounded Multi-Agent Autonomy & E0–E3 Verification Harnesses',
    subtitle: 'Replace manual step-by-step review queues with capability scopes & deterministic proof',
    nodes: [
      { step: '01 / CAPABILITY SCOPE', name: 'Disjoint Write Bounds', detail: 'Scoped tokens, PostgreSQL RLS & isolated worker lanes' },
      { step: '02 / GRADED PROOF', name: 'E0 → E3 Harness', detail: 'Counter-trials, live HTTP checks & SHA-256 readback parity' },
      { step: '03 / POLICY AS CODE', name: 'Exception Hard Gates', detail: 'Zero-noise autonomy · pause strictly on irreversible ops' },
    ],
    author: 'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) — Creator of HolyMind Framework, Bangkok',
    badge: 'E0–E3 Verified Autonomy',
  },
  {
    file: 'verified-autonomous-agents-th.png',
    eyebrow: 'สถาปัตยกรรม AI ระดับองค์กร 2026 · ก้าวข้าม HUMAN-IN-THE-LOOP',
    title: 'ระบบ Multi-Agent อัตโนมัติแบบจำกัดขอบเขตสิทธิ์และด่านตรวจ E0–E3',
    subtitle: 'แทนที่คอขวดการนั่งตรวจทีละขั้น ด้วย Policy-as-Code และการอ่านค่ากลับแบบพิสูจน์แฮช',
    nodes: [
      { step: '01 / ขอบเขตสิทธิ์โค้ด', name: 'Disjoint Write Scopes', detail: 'จำกัดพาร์ทิชันงาน, Scoped Tokens และ PostgreSQL RLS' },
      { step: '02 / พิสูจน์หลักฐานจริง', name: 'E0 → E3 Harness', detail: 'รัน Counter-Trial, ตรวจ Live HTTP และเทียบแฮช SHA-256' },
      { step: '03 / ด่านความเสี่ยงสูง', name: 'Exception Hard Gates', detail: 'รันอัตโนมัติไร้เสียงรบกวน หยุดถามเฉพาะธุรกรรมย้อนกลับไม่ได้' },
    ],
    author: 'ธีรวีร์ รางแรม (Theerawee Rangram · Boom) — ผู้สร้าง HolyMind Framework กรุงเทพฯ',
    badge: 'E0–E3 Verified Autonomy',
  },
  {
    file: 'enterprise-ai-rls-en.png',
    eyebrow: 'REGULATED ENTERPRISE AI ARCHITECTURE · BANGKOK, THAILAND',
    title: 'PostgreSQL Row-Level Security (RLS) & FastAPI Capability Scopes',
    subtitle: 'Zero-leak multi-tenant RAG & agentic tool boundaries enforced at the database kernel',
    nodes: [
      { step: '01 / IDENTITY & SCOPE', name: 'FastAPI Capability Token', detail: 'Least-privilege claims bound to transaction-local SET LOCAL context' },
      { step: '02 / KERNEL ISOLATION', name: 'PostgreSQL FORCE RLS', detail: 'NOBYPASSRLS tenant & clearance policies on relational + vector rows' },
      { step: '03 / EGRESS GUARDRAIL', name: 'PDPA & Truthfulness Gate', detail: 'Deterministic PII masking & citation verification before response' },
    ],
    author: 'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) — AI Engineer & AI Solutions Architect, Bangkok',
    badge: 'PostgreSQL RLS · FastAPI',
  },
  {
    file: 'enterprise-ai-rls-th.png',
    eyebrow: 'สถาปัตยกรรม AI องค์กรภายใต้การกำกับดูแล · กรุงเทพฯ ประเทศไทย',
    title: 'การคุมสิทธิ์ระดับแถวด้วย PostgreSQL RLS และขอบเขตสิทธิ์ FastAPI',
    subtitle: 'ป้องกันข้อมูลรั่วไหลข้ามสิทธิ์ในระบบ RAG และ Agentic AI ตั้งแต่ระดับฐานข้อมูล',
    nodes: [
      { step: '01 / ยืนยันสิทธิ์คำขอ', name: 'FastAPI Capability Scope', detail: 'ผูกสิทธิ์ขั้นต่ำเข้ากับ Transaction ด้วย SET LOCAL ป้องกัน Pool รั่ว' },
      { step: '02 / บังคับสิทธิ์ใน DB', name: 'PostgreSQL FORCE RLS', detail: 'นโยบาย NOBYPASSRLS ตรวจทุกแถวทั้งข้อมูลตารางและ Vector Search' },
      { step: '03 / ด่านกรองขาออก', name: 'PDPA & Truthfulness Gate', detail: 'ปิดบังข้อมูลส่วนบุคคลและตรวจหลักฐานคำตอบก่อนส่งออกทุกครั้ง' },
    ],
    author: 'ธีรวีร์ รางแรม (Theerawee Rangram · Boom) — AI Engineer & AI Solutions Architect กรุงเทพฯ',
    badge: 'PostgreSQL RLS · FastAPI',
  },
  {
    file: 'engineering-work-en.png',
    eyebrow: 'ENTERPRISE AI ARCHITECTURE HUB · HOLYBOOM.GITHUB.IO/WORK/',
    title: 'Enterprise AI Specifications, Case Studies & Open-Source Proof',
    subtitle: 'Three-pillar production trilogy + interactive HolyMind workflow architecture',
    nodes: [
      { step: 'PILLAR 01 / AUTONOMY', name: 'Bounded Multi-Agent', detail: 'Disjoint write scopes, E0–E3 proof & exception hard gates' },
      { step: 'PILLAR 02 / DATA KERNEL', name: 'PostgreSQL FORCE RLS', detail: 'NOBYPASSRLS multi-tenant RAG & FastAPI SET LOCAL scopes' },
      { step: 'PILLAR 03 / EVAL & PDPA', name: 'Python CI Guardrails', detail: 'TruthfulnessGuard, Thai ๐–๙ PII redaction & exit 0/1/2' },
    ],
    author: 'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) — AI Engineer & AI Solutions Architect, Bangkok',
    badge: '4 Bilingual Specs · MIT',
  },
  {
    file: 'engineering-work-th.png',
    eyebrow: 'ศูนย์รวมสเปกสถาปัตยกรรม AI ระดับองค์กร · HOLYBOOM.GITHUB.IO/TH/WORK/',
    title: 'สารบัญสเปกวิศวกรรม AI ระดับองค์กร กรณีศึกษา และโค้ดต้นแบบ',
    subtitle: 'ครบทั้ง 3 เสาหลักระบบ Autonomous AI องค์กร และสถาปัตยกรรม HolyMind สองภาษา',
    nodes: [
      { step: 'เสาหลัก 01 / อัตโนมัติ', name: 'Bounded Autonomy', detail: 'แยก Disjoint Scopes, พิสูจน์ผล E0–E3 และหยุดเฉพาะข้อยกเว้น' },
      { step: 'เสาหลัก 02 / ฐานข้อมูล', name: 'PostgreSQL FORCE RLS', detail: 'คุมสิทธิ์ระดับแถวด้วย NOBYPASSRLS และ FastAPI SET LOCAL' },
      { step: 'เสาหลัก 03 / ตรวจคำตอบ', name: 'Thai PDPA & Eval Gate', detail: 'ตรวจหลักฐานคำตอบ ปิดบังเลขไทย ๐–๙ และบล็อก CI อัตโนมัติ' },
    ],
    author: 'ธีรวีร์ รางแรม (Theerawee Rangram · Boom) — AI Engineer & AI Solutions Architect กรุงเทพฯ',
    badge: '4 สเปกสองภาษา · MIT',
  },
];

function renderCardHtml(card) {
  const boxes = card.nodes
    .map(
      (n, idx) => `
      <div class="node">
        <div class="node-step">${n.step}</div>
        <div class="node-name">${n.name}</div>
        <div class="node-detail">${n.detail}</div>
        ${idx < 2 ? '<div class="arrow">→</div>' : ''}
      </div>`
    )
    .join('');

  return `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  @font-face { font-family: 'SoraLocal'; src: url(data:font/woff2;base64,${soraB64}) format('woff2'); font-weight: 400 700; }
  @font-face { font-family: 'DMLocal'; src: url(data:font/woff2;base64,${dmB64}) format('woff2'); font-weight: 400 600; }
  @font-face { font-family: 'ThaiLocal'; src: url(data:font/woff2;base64,${thaiB64}) format('woff2'); font-weight: 400 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: radial-gradient(circle at 86% 16%, rgba(164, 108, 255, 0.24), transparent 44%),
                radial-gradient(circle at 14% 88%, rgba(77, 226, 214, 0.16), transparent 42%),
                linear-gradient(155deg, #100b1b 0%, #171026 55%, #110c1d 100%);
    color: #f6f1ff;
    font-family: 'SoraLocal', 'ThaiLocal', 'DMLocal', sans-serif;
    padding: 50px 58px 44px;
    display: flex; flex-direction: column; justify-content: space-between;
    border: 2px solid rgba(188, 148, 255, 0.28);
  }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .eyebrow { font-size: 14px; font-weight: 600; letter-spacing: 0.11em; color: #67e8f9; text-transform: uppercase; }
  .badge {
    font-size: 13px; font-weight: 600; color: #e9d5ff;
    background: rgba(168, 85, 247, 0.18); border: 1px solid rgba(192, 132, 252, 0.42);
    padding: 6px 14px; border-radius: 999px;
  }
  .hero { margin-top: 8px; }
  h1 { font-size: 40px; line-height: 1.24; font-weight: 700; color: #ffffff; max-width: 1040px; letter-spacing: -0.015em; }
  .sub { margin-top: 12px; font-size: 20px; line-height: 1.45; color: #cbd5e1; font-family: 'DMLocal', 'ThaiLocal', sans-serif; }
  .pipeline { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 16px; }
  .node {
    position: relative;
    background: rgba(27, 19, 43, 0.92);
    border: 1px solid rgba(192, 132, 252, 0.34);
    border-top: 3px solid #67e8f9;
    border-radius: 14px;
    padding: 20px 22px;
    min-height: 166px;
    display: flex; flex-direction: column; justify-content: flex-start;
  }
  .node:nth-child(2) { border-top-color: #c084fc; }
  .node:nth-child(3) { border-top-color: #34d399; }
  .node-step { font-size: 12px; font-weight: 700; letter-spacing: 0.08em; color: #94a3b8; }
  .node-name { margin-top: 8px; font-size: 22px; font-weight: 700; color: #f8fafc; }
  .node-detail { margin-top: 10px; font-size: 15.5px; line-height: 1.48; color: #cbd5e1; font-family: 'DMLocal', 'ThaiLocal', sans-serif; }
  .arrow {
    position: absolute; right: -18px; top: 50%; transform: translateY(-50%);
    font-size: 20px; font-weight: 700; color: #67e8f9; z-index: 3;
  }
  .footer {
    display: flex; justify-content: space-between; align-items: center;
    padding-top: 16px; border-top: 1px solid rgba(148, 163, 184, 0.22);
    font-size: 15px; color: #e2e8f0;
  }
  .brand { font-weight: 700; color: #c084fc; letter-spacing: 0.02em; }
</style></head>
<body>
  <div>
    <div class="top">
      <div class="eyebrow">${card.eyebrow}</div>
      <div class="badge">${card.badge}</div>
    </div>
    <div class="hero">
      <h1>${card.title}</h1>
      <div class="sub">${card.subtitle}</div>
    </div>
  </div>
  <div class="pipeline">${boxes}</div>
  <div class="footer">
    <div>${card.author}</div>
    <div class="brand">holyboom.github.io</div>
  </div>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    for (const card of CARDS) {
      await page.setContent(renderCardHtml(card), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(OUT_DIR, card.file);
      await page.screenshot({ path: outPath, type: 'png' });
      const size = fs.statSync(outPath).size;
      console.log(`Generated ${card.file} (${size} bytes)`);
    }
  } finally {
    await browser.close();
  }
})();
