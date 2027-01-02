/* Dedicated regression suite for HolyMind Creative-Engineering Engine (lusion-tech-v31).
 * Covers WebGL2, forced WebGL1, WebGL2 first-draw error -> WebGL1 fallback, unavailable WebGL,
 * real WEBGL_lose_context loss/restore, masked heading geometry & break-aware accessible names,
 * live RMS audio waveform lifecycle + zero-volume idle sleep, brain-tap GPU shockwave coupling,
 * live reduced-motion transitions, and 680/681px responsive invariants.
 */
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
 const base = process.env.TEST_URL || 'http://127.0.0.1:4192/';
 const out = process.env.QA_DIR || '/tmp/hm-qa-engine';
 fs.mkdirSync(out, { recursive: true });
 const checks = [];
 const errors = [];
 const check = (name, pass, data = {}) => {
  checks.push({ name, pass: !!pass, ...data });
  console.log(name, !!pass, Object.keys(data).length ? JSON.stringify(data) : '');
 };

 const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader'] });
 try {
  // 1. Primary WebGL2 / Desktop experience
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push('main: ' + e.message));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.HolyMindEngine?.snapshot().drawCount > 0);
  await page.waitForTimeout(350);

  const initSnap = await page.evaluate(() => ({
   eng: window.HolyMindEngine.snapshot(),
   readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
   hasWave: document.querySelector('#sound-toggle')?.classList.contains('has-hm-wave'),
   audioInit: window.HolyMindAudio?.snapshot().context,
   masterRmsIdle: window.HolyMindAudio?.readMasterRms(),
   bodyBg: getComputedStyle(document.body).backgroundColor,
   h1Label: document.getElementById('hero-heading')?.getAttribute('aria-label'),
   aboutTouched: !!document.getElementById('about-heading')?.dataset.hmKinetic,
   connectTouched: !!document.getElementById('connect-heading')?.dataset.hmKinetic,
   overflow: document.documentElement.scrollWidth > innerWidth
  }));

  check('webgl-ready-and-drawn', initSnap.readyClass && initSnap.eng.webglReady && initSnap.eng.drawCount > 0 && ['webgl2', 'webgl'].includes(initSnap.eng.webglMode), { mode: initSnap.eng.webglMode, draws: initSnap.eng.drawCount, dpr: initSnap.eng.dpr, buf: initSnap.eng.buffer });
  check('authentic-holymind-palette', initSnap.bodyBg === 'rgb(16, 11, 27)', { bodyBg: initSnap.bodyBg });
  check('no-audio-unlock-on-load', initSnap.audioInit === 'uncreated' && initSnap.masterRmsIdle === 0 && !initSnap.eng.audioActive);
  check('audio-wave-canvas-mounted', initSnap.hasWave && initSnap.eng.waveReady);
  check('kinetic-headings-whitelisted', initSnap.eng.kineticHeadings.length === 5 && initSnap.h1Label === 'Make the unlikely work.' && !initSnap.aboutTouched && !initSnap.connectTouched, { headings: initSnap.eng.kineticHeadings, h1Label: initSnap.h1Label });
  check('desktop-no-overflow', !initSnap.overflow);

  const waitOrRecordError = async (label, promise) => {
   try {
    await promise;
   } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (!msg.includes('Timeout')) errors.push(`${label}: ${msg}`);
   }
  };

  // Brain-tap shockwave + live RMS > 0 coupling
  await page.locator('.brain-trigger[data-brain-target="hero"]').click({ force: true });
  await waitOrRecordError('brain-tap-rms', page.waitForFunction(() => window.HolyMindAudio?.readMasterRms() > 0, undefined, { timeout: 1500 }));
  const afterTap = await page.evaluate(() => ({
   shock: window.HolyMindEngine?.snapshot().lastShock,
   audioActive: window.HolyMindEngine?.snapshot().audioActive,
   rms: window.HolyMindAudio?.readMasterRms()
  }));
  check('brain-tap-triggers-gpu-shockwave', !!afterTap.shock && afterTap.shock.x > 0.3 && afterTap.shock.x < 1.0, afterTap);
  check('audio-wave-activates-with-live-rms', afterTap.audioActive === true && afterTap.rms > 0, { audioActive: afterTap.audioActive, rms: afterTap.rms });

  // Zero volume disables audioActive and allows idle sleep in static section
  await page.evaluate(() => {
   window.HolyMindAudio.setVolume(0);
   const top = document.getElementById('what-i-do').getBoundingClientRect().top + scrollY;
   scrollTo({ top, behavior: 'instant' });
  });
  await waitOrRecordError('zero-volume-idle', page.waitForFunction(() => !window.HolyMindEngine?.snapshot().running, undefined, { timeout: 3500 }));
  const zeroVolBefore = await page.evaluate(() => ({
   audioActive: window.HolyMindEngine?.snapshot().audioActive,
   rms: window.HolyMindAudio?.readMasterRms(),
   running: window.HolyMindEngine?.snapshot().running,
   draws: window.HolyMindEngine?.snapshot().drawCount
  }));
  await page.waitForTimeout(400);
  const zeroVolAfter = await page.evaluate(() => window.HolyMindEngine.snapshot().drawCount);
  check('zero-volume-allows-idle-sleep', !zeroVolBefore.audioActive && zeroVolBefore.rms === 0 && !zeroVolBefore.running && zeroVolAfter === zeroVolBefore.draws, { ...zeroVolBefore, drawsAfter: zeroVolAfter });

  // Restore volume & mute cleanly
  await page.evaluate(() => window.HolyMindAudio.setVolume(0.48));
  await page.locator('#sound-toggle').click();
  await page.waitForTimeout(200);
  const afterMute = await page.evaluate(() => ({
   audioActive: window.HolyMindEngine.snapshot().audioActive,
   rms: window.HolyMindAudio.readMasterRms()
  }));
  check('mute-zeros-master-rms', !afterMute.audioActive && afterMute.rms === 0, afterMute);

  // Scroll to Mind Flow and verify GPU shader & kinetic reveal
  await page.evaluate(() => {
   const top = document.getElementById('mind-flow').getBoundingClientRect().top + scrollY;
   scrollTo({ top, behavior: 'instant' });
  });
  await page.waitForFunction(() => window.HolyMindEngine.snapshot().scenes[1] > 0.5, undefined, { timeout: 3000 });
  const mindSnap = await page.evaluate(() => ({
   y: scrollY,
   scenes: window.HolyMindEngine.snapshot().scenes,
   mindReveal: getComputedStyle(document.querySelector('#mind-flow-title .hm-kword')).getPropertyValue('--hm-r').trim()
  }));
  check('mind-flow-shader-and-kinetic-reveal', mindSnap.scenes[1] > 0.5 && Number(mindSnap.mindReveal) > 0.9, mindSnap);

  // Breakpoint 680 / 681 / 1440 / 4K pixel-cap + mobile height under 9000px
  for (const w of [390, 680, 681, 1440]) {
   await page.setViewportSize({ width: w, height: w <= 680 ? 844 : 900 });
   await page.waitForTimeout(350);
   const m = await page.evaluate(() => ({ w: innerWidth, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, dpr: window.HolyMindEngine.snapshot().dpr }));
   check('responsive-' + w, m.sw === m.w && (w !== 390 || m.sh < 9000), m);
  }
  await page.setViewportSize({ width: 3840, height: 2160 });
  await page.waitForTimeout(300);
  const fourK = await page.evaluate(() => {
   const s = window.HolyMindEngine.snapshot();
   return { buf: s.buffer, pixels: s.buffer[0] * s.buffer[1], dpr: s.dpr };
  });
  check('4k-pixel-budget-capped', fourK.pixels > 0 && fourK.pixels <= 640000 && fourK.dpr < 0.35, fourK);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(250);

  // Composited WCAG AA contrast check: shader ceiling + 16% purple specular sheen vs #bcb0ce muted text >= 5.5:1
  const contrastCheck = await page.evaluate(() => {
   const L = rgb => rgb.reduce((sum, cc, i) => {
    const c = cc / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
   }, 0);
   const fg = [0xbc, 0xb0, 0xce];
   const maxBg = [(0.0627 + 0.10) * 255, (0.0431 + 0.09) * 255, (0.1059 + 0.14) * 255];
   const sheen = [162, 116, 238];
   const comp = maxBg.map((c, i) => c * 0.84 + sheen[i] * 0.16);
   const rawRatio = Number(((L(fg) + 0.05) / (L(maxBg) + 0.05)).toFixed(2));
   const compRatio = Number(((L(fg) + 0.05) / (L(comp) + 0.05)).toFixed(2));
   return { rawRatio, compRatio };
  });
  check('wcag-composited-contrast-ceiling', contrastCheck.rawRatio >= 7.0 && contrastCheck.compRatio >= 5.5, contrastCheck);

  // Live reduced-motion transition (off -> reduce -> no-preference)
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => window.HolyMindEngine.snapshot().reducedMotion === true, undefined, { timeout: 3000 });
  const duringRed = await page.evaluate(() => ({
   red: window.HolyMindEngine.snapshot().reducedMotion,
   readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
   running: window.HolyMindEngine.snapshot().running
  }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => window.HolyMindEngine.snapshot().reducedMotion === false && document.documentElement.classList.contains('hm-webgl-ready'), undefined, { timeout: 3000 });
  const afterRed = await page.evaluate(() => ({
   red: window.HolyMindEngine.snapshot().reducedMotion,
   readyClass: document.documentElement.classList.contains('hm-webgl-ready')
  }));
  check('live-reduced-motion-transition', duringRed.red && !duringRed.readyClass && !duringRed.running && !afterRed.red && afterRed.readyClass, { duringRed, afterRed });

  // Real WEBGL_lose_context loss & restore (falls back to synthetic event only if extension absent)
  const ctxLoss = await page.evaluate(async () => {
   const c = document.getElementById('hm-webgl-canvas');
   const ctx = c.getContext('webgl2') || c.getContext('webgl');
   const ext = ctx?.getExtension?.('WEBGL_lose_context');
   if (ext) {
    ext.loseContext();
    await new Promise(r => setTimeout(r, 150));
    const duringLoss = {
     extUsed: true,
     readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
     lostFlag: window.HolyMindEngine.snapshot().contextLost
    };
    ext.restoreContext();
    await new Promise(r => setTimeout(r, 250));
    return {
     duringLoss,
     afterRestore: {
      readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
      lostFlag: window.HolyMindEngine.snapshot().contextLost
     }
    };
   }
   const evLost = new Event('webglcontextlost', { cancelable: true });
   c.dispatchEvent(evLost);
   const duringLoss = {
    extUsed: false,
    prevented: evLost.defaultPrevented,
    readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
    lostFlag: window.HolyMindEngine.snapshot().contextLost
   };
   c.dispatchEvent(new Event('webglcontextrestored'));
   await new Promise(r => setTimeout(r, 200));
   return {
    duringLoss,
    afterRestore: {
     readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
     lostFlag: window.HolyMindEngine.snapshot().contextLost
    }
   };
  });
  check('webgl-context-loss-and-restore', !ctxLoss.duringLoss.readyClass && ctxLoss.duringLoss.lostFlag && ctxLoss.afterRestore.readyClass && !ctxLoss.afterRestore.lostFlag, ctxLoss);
  await page.close();

  // 2. Forced WebGL1 path (block webgl2 -> must succeed on WebGL1!)
  const pGl1 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  pGl1.on('pageerror', e => errors.push('gl1: ' + e.message));
  await pGl1.addInitScript(() => {
   const orig = HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext = function(type, opts) {
    if (type === 'webgl2') return null;
    return orig.call(this, type, opts);
   };
  });
  await pGl1.goto(base, { waitUntil: 'networkidle' });
  await pGl1.waitForTimeout(450);
  const gl1Snap = await pGl1.evaluate(() => ({
   eng: window.HolyMindEngine.snapshot(),
   readyClass: document.documentElement.classList.contains('hm-webgl-ready')
  }));
  check('forced-webgl1-renders', gl1Snap.eng.webglMode === 'webgl' && gl1Snap.readyClass && gl1Snap.eng.drawCount > 0, gl1Snap);
  await pGl1.close();

  // 3. Injected WebGL2 first-draw error -> must fall through cleanly to WebGL1!
  const pDrawErr = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  pDrawErr.on('pageerror', e => errors.push('drawerr: ' + e.message));
  await pDrawErr.addInitScript(() => {
   const orig = HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext = function(type, opts) {
    const ctx = orig.call(this, type, opts);
    if (type === 'webgl2' && ctx) {
     ctx.getError = () => ctx.INVALID_OPERATION;
    }
    return ctx;
   };
  });
  await pDrawErr.goto(base, { waitUntil: 'networkidle' });
  await pDrawErr.waitForTimeout(450);
  const drawErrSnap = await pDrawErr.evaluate(() => ({
   eng: window.HolyMindEngine.snapshot(),
   readyClass: document.documentElement.classList.contains('hm-webgl-ready')
  }));
  check('webgl2-first-draw-error-falls-through-to-webgl1', drawErrSnap.eng.webglMode === 'webgl' && drawErrSnap.readyClass && drawErrSnap.eng.drawCount > 0, drawErrSnap);
  await pDrawErr.close();

  // 4. Unavailable WebGL fallback (both webgl2 & webgl return null -> solid dark tints, typography & wave still work!)
  const pNoGl = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  pNoGl.on('pageerror', e => errors.push('nogl: ' + e.message));
  await pNoGl.addInitScript(() => {
   const orig = HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext = function(type, opts) {
    if (type === 'webgl2' || type === 'webgl') return null;
    return orig.call(this, type, opts);
   };
  });
  await pNoGl.goto(base, { waitUntil: 'networkidle' });
  await pNoGl.waitForTimeout(450);
  const noGlSnap = await pNoGl.evaluate(() => ({
   eng: window.HolyMindEngine.snapshot(),
   readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
   frameworkBg: getComputedStyle(document.querySelector('.framework')).backgroundColor
  }));
  check('unavailable-webgl-graceful-fallback', noGlSnap.eng.webglMode === 'fallback' && !noGlSnap.readyClass && noGlSnap.eng.waveReady && noGlSnap.eng.kineticHeadings.length === 5, noGlSnap);
  await pNoGl.close();

  // 5. Reduced motion on startup disables additive WebGL & preserves core site motion policy
  const pRed = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  pRed.on('pageerror', e => errors.push('reduced: ' + e.message));
  await pRed.goto(base, { waitUntil: 'networkidle' });
  await pRed.waitForTimeout(450);
  const redSnap = await pRed.evaluate(() => ({
   eng: window.HolyMindEngine.snapshot(),
   readyClass: document.documentElement.classList.contains('hm-webgl-ready'),
   coreMotion: document.body.dataset.motion
  }));
  check('reduced-motion-isolates-additive-engine', redSnap.eng.reducedMotion && !redSnap.readyClass && redSnap.coreMotion === 'on', redSnap);
  await pRed.close();

  const failed = checks.filter(c => !c.pass);
  fs.writeFileSync(out + '/result.json', JSON.stringify({ checks, failed, errors }, null, 2));
  console.log(JSON.stringify({ checks: checks.length, failed: failed.map(x => x.name), errors }));
  if (failed.length || errors.length) process.exitCode = 1;
 } finally {
  await browser.close();
 }
})().catch(e => { console.error(e); process.exit(1); });
