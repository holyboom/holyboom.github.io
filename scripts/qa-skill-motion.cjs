/* HolyMind Skill Capability Animation QA (34/34 coverage + edge races + mobile zero-clip) */
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
 const base = process.env.TEST_URL || 'http://127.0.0.1:4173/';
 const shotDir = process.env.SHOT_DIR || '';
 if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

 const browser = await chromium.launch({
  headless: true,
  executablePath: process.platform === 'darwin'
   ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
   : undefined
 });

 const checks = [];
 const errors = [];
 const check = (name, pass, details = {}) => {
  checks.push({ name, pass, ...details });
  console.log(name, pass ? 'PASS' : 'FAIL', pass ? '' : JSON.stringify(details));
 };
 const hashCanvas = async page => crypto
  .createHash('sha256')
  .update(await page.locator('#skill-motion-canvas').evaluate(c => c.toDataURL('image/png')))
  .digest('hex');

 try {
  // 1. Desktop (1280x800) full 34-skill behavioral, race & uniqueness verification
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.HolyMindSkills && window.HolyMindSkillMotion && window.HolyMindEngine && window.HolyMindSkills.list().length === 34);

  // Idle check before opening dialog
  const idle0 = await page.evaluate(() => window.HolyMindSkillMotion.snapshot());
  await page.waitForTimeout(250);
  const idle1 = await page.evaluate(() => window.HolyMindSkillMotion.snapshot());
  check('closed-dialog-zero-idle-work', !idle0.running && !idle1.running && idle0.frames === 0 && idle1.frames === 0, { idle0, idle1 });

  // Exact 34-skill bijection & zero example key exposure
  const coverage = await page.evaluate(() => {
   const list = window.HolyMindSkills.list();
   const dataIds = list.map(s => s.id).sort();
   const sceneIds = window.HolyMindSkillMotion.skills().sort();
   const missing = dataIds.filter(id => !sceneIds.includes(id));
   const extra = sceneIds.filter(id => !dataIds.includes(id));
   const anyExample = list.some(s => Object.prototype.hasOwnProperty.call(s, 'example'));
   return { dataCount: dataIds.length, sceneCount: sceneIds.length, missing, extra, anyExample };
  });
  check('all-34-skills-registered-and-clean', coverage.dataCount === 34 && coverage.sceneCount === 34 && coverage.missing.length === 0 && coverage.extra.length === 0 && !coverage.anyExample, coverage);

  // Open via #instrument-open
  await page.locator('#skill-instrument').scrollIntoViewIfNeeded();
  await page.locator('#instrument-open').click();
  await page.waitForFunction(() => document.getElementById('skill-dialog')?.open && window.HolyMindSkillMotion.snapshot().running);

  const openSnap0 = await page.evaluate(() => window.HolyMindSkillMotion.snapshot());
  const hOpen0 = await hashCanvas(page);
  await page.waitForTimeout(420);
  const openSnap1 = await page.evaluate(() => window.HolyMindSkillMotion.snapshot());
  const hOpen1 = await hashCanvas(page);
  check('open-dialog-animates-live', openSnap1.running && openSnap1.frames > openSnap0.frames + 5 && hOpen0 !== hOpen1, { openSnap0, openSnap1 });

  // Verify dialog geometry fits cleanly, Where it helps absent, and HolyMindEngine strictly present & suspended
  const modalAudit = await page.evaluate(() => {
   const d = document.getElementById('skill-dialog');
   const r = d.getBoundingClientRect();
   const s = document.getElementById('skill-motion-stage').getBoundingClientRect();
   const icon = document.getElementById('skill-dialog-icon');
   return {
    fitsViewport: r.height <= window.innerHeight - 24 && r.top >= 0 && r.bottom <= window.innerHeight,
    noVerticalScroll: d.scrollHeight <= d.clientHeight + 2,
    stageVisible: s.width >= 400 && s.height >= 200,
    iconLoaded: icon.complete && icon.naturalWidth > 0,
    noWhereItHelps: !d.textContent.includes('Where it helps') && !document.getElementById('skill-dialog-example'),
    enginePresentAndSuspended: !!window.HolyMindEngine && !window.HolyMindEngine.snapshot().running
   };
  });
  check('desktop-modal-geometry-and-cleanliness', Object.values(modalAudit).every(Boolean), modalAudit);

  // Phase jumper buttons
  await page.locator('.skill-phase-btn[data-phase-idx="2"]').click();
  await page.waitForTimeout(80);
  const phase2 = await page.evaluate(() => ({
   phase: window.HolyMindSkillMotion.snapshot().phaseIndex,
   current: document.querySelector('.skill-phase-btn[data-phase-idx="2"]')?.getAttribute('aria-current')
  }));
  check('phase-button-seeks-cleanly', phase2.phase === 2 && phase2.current === 'step', phase2);

  // Replay button & canvas tap
  await page.locator('#skill-motion-replay').click();
  await page.waitForTimeout(60);
  const afterReplay = await page.evaluate(() => ({
   open: document.getElementById('skill-dialog').open,
   progress: window.HolyMindSkillMotion.snapshot().progress
  }));
  check('replay-resets-cleanly', afterReplay.open && afterReplay.progress < 0.16, afterReplay);

  await page.locator('.skill-phase-btn[data-phase-idx="2"]').click();
  await page.waitForTimeout(60);
  await page.locator('.skill-motion-viewport').click({ position: { x: 160, y: 90 } });
  await page.waitForTimeout(60);
  const afterCanvasTap = await page.evaluate(() => ({
   open: document.getElementById('skill-dialog').open,
   progress: window.HolyMindSkillMotion.snapshot().progress
  }));
  check('canvas-click-replays-without-closing', afterCanvasTap.open && afterCanvasTap.progress < 0.16, afterCanvasTap);

  // Rapid close -> immediate reopen race (queued close event must NOT stop new animation or leak overflow:hidden)
  const raceResult = await page.evaluate(async () => {
   const d = document.getElementById('skill-dialog');
   const opener = document.getElementById('instrument-open');
   d.close();
   document.dispatchEvent(new CustomEvent('holymind:open-skill', { detail: { id: 'subagent-fanout', opener } }));
   await new Promise(r => setTimeout(r, 140));
   const mid = {
    open: d.open,
    skillId: window.HolyMindSkillMotion.snapshot().skillId,
    running: window.HolyMindSkillMotion.snapshot().running,
    overflowDuring: document.body.style.overflow
   };
   d.close();
   await new Promise(r => setTimeout(r, 80));
   return {
    ...mid,
    closedAfter: !d.open,
    runningAfter: window.HolyMindSkillMotion.snapshot().running,
    overflowAfter: document.body.style.overflow
   };
  });
  check('rapid-reopen-race-no-scroll-lock', raceResult.open && raceResult.skillId === 'subagent-fanout' && raceResult.running && raceResult.overflowDuring === 'hidden' && raceResult.closedAfter && !raceResult.runningAfter && raceResult.overflowAfter === '', raceResult);

  // Prototype-key & NaN hardening check
  await page.locator('#instrument-open').click();
  await page.waitForFunction(() => document.getElementById('skill-dialog').open);
  const protoCheck = await page.evaluate(() => {
   window.HolyMindSkillMotion.pause();
   window.HolyMindSkillMotion.setSkill('constructor', 'toString');
   const s1 = window.HolyMindSkillMotion.snapshot();
   window.HolyMindSkillMotion.renderAt('__proto__', Number.NaN, 'valueOf');
   const s2 = window.HolyMindSkillMotion.snapshot();
   return { s1, s2 };
  });
  check('invalid-and-prototype-inputs-hardened', protoCheck.s1.skillId === 'the-crystallizer' && protoCheck.s1.category === 'reason' && Number.isFinite(protoCheck.s2.progress), protoCheck);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('skill-dialog').open);

  // Open ALL 34 skills through the REAL library UI & deterministically hash paused frames (0.22 vs 0.72)
  await page.locator('#skill-library > summary').click();
  const skillsList = await page.evaluate(() => window.HolyMindSkills.list());
  const peakHashes = new Set();
  const staticFailures = [];
  const captureSet = new Set([
   'the-crystallizer',
   'angle-agents',
   'mcp-orchestrator',
   'subagent-fanout',
   'chain-of-verification',
   'fleet-pause-resume',
   'constraint-discovery-loop',
   'pre-registered-triggers'
  ]);

  for (const s of skillsList) {
   await page.evaluate(id => {
    const card = document.querySelector(`.skill-card[data-skill="${id}"]`);
    card?.click();
   }, s.id);
   await page.waitForFunction(id => document.getElementById('skill-dialog')?.open && window.HolyMindSkillMotion.snapshot().skillId === id, s.id);

   await page.evaluate(id => {
    window.HolyMindSkillMotion.pause();
    window.HolyMindSkillMotion.renderAt(id, 0.22);
   }, s.id);
   const hEarly = await hashCanvas(page);

   await page.evaluate(id => {
    window.HolyMindSkillMotion.renderAt(id, 0.72);
   }, s.id);
   const hPeak = await hashCanvas(page);

   if (hEarly === hPeak) staticFailures.push(s.id);
   peakHashes.add(hPeak);

   if (shotDir && captureSet.has(s.id)) {
    await page.waitForFunction(() => document.getElementById('skill-dialog-icon').complete);
    await page.waitForTimeout(180);
    await page.locator('#skill-dialog').screenshot({ path: path.join(shotDir, `desktop-${s.id}.png`) });
   }

   await page.keyboard.press('Escape');
   await page.waitForFunction(() => !document.getElementById('skill-dialog').open);
  }
  check('all-34-skills-animate-between-phases', staticFailures.length === 0, { staticFailures });
  check('all-34-skills-visually-distinct', peakHashes.size === 34, { unique: peakHashes.size });

  // Verify focus returns & rAF stays stopped after Escape
  await page.locator('#close-skill-library').click();
  await page.locator('#instrument-open').click();
  await page.waitForFunction(() => document.getElementById('skill-dialog').open);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('skill-dialog').open);
  const closed0 = await page.evaluate(() => ({ snap: window.HolyMindSkillMotion.snapshot(), focused: document.activeElement?.id }));
  await page.waitForTimeout(240);
  const closed1 = await page.evaluate(() => window.HolyMindSkillMotion.snapshot());
  check('close-stops-loop-and-returns-focus', !closed0.snap.running && !closed1.running && closed0.snap.frames === closed1.frames && closed0.focused === 'instrument-open', { closed0, closed1 });
  await page.close();

  // 2. Mobile (390x844 AND 320x667): zero overflow + ZERO phase-label clipping across ALL 34 skills (102 labels!)
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  mob.on('pageerror', e => errors.push('mob pageerror: ' + e.message));
  mob.on('console', m => { if (m.type() === 'error') errors.push('mob console: ' + m.text()); });
  mob.on('response', r => { if (r.status() >= 400) errors.push('mob ' + r.status() + ' ' + r.url()); });

  await mob.goto(base, { waitUntil: 'networkidle' });
  await mob.waitForFunction(() => window.HolyMindSkills && window.HolyMindSkillMotion);
  await mob.locator('#instrument-open').scrollIntoViewIfNeeded();
  await mob.locator('#instrument-open').tap();
  await mob.waitForFunction(() => document.getElementById('skill-dialog').open && window.HolyMindSkillMotion.snapshot().running);

  const mobAudit = await mob.evaluate(() => {
   const d = document.getElementById('skill-dialog');
   const r = d.getBoundingClientRect();
   const s = document.getElementById('skill-motion-stage').getBoundingClientRect();
   const bar = document.querySelector('.skill-motion-bar');
   const btns = [...bar.querySelectorAll('button')].map(b => b.getBoundingClientRect());
   const singleRow = btns.every(b => Math.abs(b.top - btns[0].top) <= 6);
   return {
    noHorizontalOverflow: d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth,
    fitsHeight: r.height <= window.innerHeight - 20,
    stageVisible: s.width >= 280 && s.height >= 170,
    singleRowBar: singleRow
   };
  });
  check('mobile-390-modal-and-single-row-bar', Object.values(mobAudit).every(Boolean), mobAudit);

  const checkAllLabelsAtWidth = async width => {
   await mob.setViewportSize({ width, height: width <= 320 ? 667 : 844 });
   const clipped = await mob.evaluate(list => {
    const out = [];
    window.HolyMindSkillMotion.pause();
    for (const s of list) {
     window.HolyMindSkillMotion.setSkill(s.id, s.category);
     window.HolyMindSkillMotion.pause();
     const labels = [...document.querySelectorAll('.skill-phase-label')];
     labels.forEach((el, i) => {
      if (el.scrollWidth > el.clientWidth + 0.5) {
       out.push({ width: window.innerWidth, id: s.id, phase: i, text: el.textContent, scrollW: el.scrollWidth, clientW: el.clientWidth });
      }
     });
    }
    return out;
   }, skillsList);
   check(`mobile-${width}-zero-phase-label-truncation-all-34`, clipped.length === 0, { clippedCount: clipped.length, sample: clipped.slice(0, 6) });
  };

  await checkAllLabelsAtWidth(390);
  await checkAllLabelsAtWidth(320);

  // Capture crisp 390px mobile shots across all 5 representative skills
  await mob.setViewportSize({ width: 390, height: 844 });
  if (shotDir) {
   for (const id of ['the-crystallizer', 'mcp-orchestrator', 'subagent-fanout', 'chain-of-verification', 'fleet-pause-resume']) {
    await mob.evaluate(skillId => {
     const opener = document.getElementById('instrument-open');
     document.dispatchEvent(new CustomEvent('holymind:open-skill', { detail: { id: skillId, opener } }));
     window.HolyMindSkillMotion.pause();
     window.HolyMindSkillMotion.renderAt(skillId, 0.72);
    }, id);
    await mob.waitForFunction(() => document.getElementById('skill-dialog-icon').complete);
    await mob.waitForTimeout(180);
    await mob.locator('#skill-dialog').screenshot({ path: path.join(shotDir, `mobile-${id}.png`) });
   }
  }
  await mob.close();
 } finally {
  await browser.close();
 }

 const failed = checks.filter(c => !c.pass);
 console.log(JSON.stringify({ total: checks.length, passed: checks.length - failed.length, failed, errors }, null, 2));
 if (failed.length || errors.length) process.exitCode = 1;
})().catch(e => {
 console.error(e);
 process.exit(1);
});
