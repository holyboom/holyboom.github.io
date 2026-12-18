/* HolyMind Stage v29 — Unified fixed atmospheric canvas, deterministic chromatic polarity,
 * floating drawer sync, live HUD telemetry, and reversible geometric horizon.
 * Never overrides showcase.js transforms, native scrolling, or existing audio/motion rules.
 */
(() => {
 'use strict';
 const root = document.documentElement;
 const body = document.body;
 const main = document.querySelector('main');
 if (!main) return;

 const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
 const smooth = t => t * t * (3 - 2 * t);
 const lerp = (a, b, t) => a + (b - a) * t;
 const q = s => document.querySelector(s);

 // Deterministic PRNG (mulberry32) so every particle identity is identical forward & reverse.
 function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
   a = (a + 0x6D2B79F5) >>> 0;
   let t = Math.imul(a ^ (a >>> 15), 1 | a);
   t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
   return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
 }

 // Mount backdrop canvas at body start (z-index: 0) strictly beneath main (z-index: 1) and body overlays (7, 8, 28, 38, 40).
 const canvas = document.createElement('canvas');
 canvas.id = 'hm-stage-canvas';
 canvas.setAttribute('aria-hidden', 'true');
 body.prepend(canvas);
 const ctx = canvas.getContext('2d', { alpha: true });

 // Mount drawer backdrop scrim (z:38) and right-edge scroll rail (z:40).
 const backdrop = document.createElement('div');
 backdrop.className = 'hm-nav-backdrop';
 backdrop.setAttribute('aria-hidden', 'true');
 body.append(backdrop);

 const rail = document.createElement('div');
 rail.className = 'hm-scroll-rail';
 rail.setAttribute('aria-hidden', 'true');
 const thumb = document.createElement('div');
 thumb.className = 'hm-scroll-thumb';
 rail.append(thumb);
 body.append(rail);

 // DOM references
 const masthead = q('.masthead');
 const menuToggle = q('#menu-toggle');
 const primaryNav = q('#primary-nav');
 const soundMixAnchor = q('#sound-mix-anchor');
 const menuSoundLink = q('.hm-menu-sound-link');
 const menuSoundState = q('#hm-menu-sound-state');
 const heroEl = q('#top');
 const mindEl = q('#mind-flow');
 const frameworkEl = q('#framework');
 const approachEl = q('#what-i-do');
 const aboutEl = q('#about');
 const connectEl = q('#connect');
 const footerEl = q('#connect footer');
 const hudPhaseIndex = q('#hm-mind-index');
 const hudMatrixDots = [...document.querySelectorAll('#hm-mind-matrix i')];
 const backdropLines = [...document.querySelectorAll('.hm-backdrop-type span')];

 // Sync drawer backdrop + keyboard focus management (fixes DOM order Tab trap).
 let wasMenuOpen = false;
 function drawerFocusables() {
  if (!primaryNav || !menuToggle) return [];
  const links = [...primaryNav.querySelectorAll('a[href], button:not([disabled])')].filter(el => el.offsetParent !== null);
  return [menuToggle, ...links];
 }
 function syncDrawerBackdrop() {
  const open = menuToggle?.getAttribute('aria-expanded') === 'true';
  backdrop.dataset.open = String(open);
  if (open && !wasMenuOpen) {
   requestAnimationFrame(() => {
    const first = primaryNav?.querySelector('a[href]');
    first?.focus({ preventScroll: true });
   });
  }
  wasMenuOpen = open;
 }
 document.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || menuToggle?.getAttribute('aria-expanded') !== 'true') return;
  const items = drawerFocusables();
  if (items.length < 2) return;
  e.preventDefault();
  const idx = items.indexOf(document.activeElement);
  const next = e.shiftKey
   ? (idx <= 0 ? items.length - 1 : idx - 1)
   : (idx === -1 || idx >= items.length - 1 ? 0 : idx + 1);
  items[next].focus();
 });
 backdrop.addEventListener('click', () => {
  if (menuToggle?.getAttribute('aria-expanded') === 'true') menuToggle.click();
 });
 if (menuToggle && window.MutationObserver) {
  new MutationObserver(syncDrawerBackdrop).observe(menuToggle, { attributes: true, attributeFilter: ['aria-expanded'] });
 }
 syncDrawerBackdrop();

 // Sound mix link inside Command Drawer: site.js natively closes #primary-nav on <a> click;
 // open <details id="sound-mix-anchor"> and move focus on next rAF so focus lands cleanly inside.
 menuSoundLink?.addEventListener('click', () => {
  if (!soundMixAnchor) return;
  requestAnimationFrame(() => {
   soundMixAnchor.open = true;
   window.ScrollTrigger?.refresh?.();
   requestAnimationFrame(() => {
    soundMixAnchor.querySelector('summary')?.focus({ preventScroll: false });
   });
  });
 });

 // Sync audio status label in Command Drawer with holymind:audio-state (honoring piano layer toggle).
 function syncAudioLabel(detail) {
  if (!menuSoundState) return;
  const s = detail || {};
  const pianoOn = s.piano !== undefined ? s.piano : (document.getElementById('sound-piano')?.checked !== false);
  if (body.dataset.sound === 'enabled' || (s.enabled && s.unlocked && !s.needsGesture)) {
   menuSoundState.textContent = pianoOn ? 'Mozart K.545 · Live' : 'Soundscape · Live';
  } else if (body.dataset.sound === 'muted' || s.enabled === false) {
   menuSoundState.textContent = 'Sound muted';
  } else {
   menuSoundState.textContent = pianoOn ? 'Sound mix · Mozart K.545' : 'Sound mix · Settings';
  }
 }
 document.addEventListener('holymind:audio-state', e => syncAudioLabel(e.detail));
 syncAudioLabel();

 // Sync Mind Flow HUD index & dot-matrix with data-phase ('reason' | 'build' | 'verify').
 function syncMindHud() {
  const phase = mindEl?.dataset.phase || 'reason';
  const idx = phase === 'verify' ? 3 : phase === 'build' ? 2 : 1;
  if (hudPhaseIndex) hudPhaseIndex.textContent = `[[ 00${idx} / 003 ]]`;
  const lit = idx === 1 ? 6 : idx === 2 ? 13 : 20;
  hudMatrixDots.forEach((dot, i) => dot.classList.toggle('is-lit', i < lit));
 }
 if (mindEl && window.MutationObserver) {
  new MutationObserver(syncMindHud).observe(mindEl, { attributes: true, attributeFilter: ['data-phase'] });
 }
 syncMindHud();

 // Seeded particle collections (Hero neural mist + Finale geometric horizon).
 const rngHero = mulberry32(20261218);
 const heroMotes = Array.from({ length: 78 }, (_, i) => ({
  angle: rngHero() * Math.PI * 2,
  radius: 0.14 + Math.pow(rngHero(), 0.72) * 0.42,
  size: 1.2 + rngHero() * 3.1,
  speed: (0.04 + rngHero() * 0.12) * (i % 2 ? 1 : -1),
  depth: 0.35 + rngHero() * 0.65,
  hue: i % 9 === 0 ? '#67e8f9' : i % 13 === 0 ? '#f2cc8f' : i % 3 === 0 ? '#c49bff' : '#ffffff',
  phase: rngHero() * Math.PI * 2
 }));

 const rngHorizon = mulberry32(290545);
 const horizonShapes = ['square', 'triangle', 'circle', 'cross', 'diamond'];
 const horizonParticles = Array.from({ length: 120 }, (_, i) => ({
  nx: rngHorizon(),
  band: Math.pow(rngHorizon(), 0.68), // 0 = flush on footer top, 1 = higher crest
  size: 4 + rngHorizon() * 5.8,
  rot: rngHorizon() * Math.PI * 2,
  rotDelta: (rngHorizon() - 0.5) * 2.4,
  shape: horizonShapes[i % horizonShapes.length],
  lift: 60 + rngHorizon() * 210,
  stagger: rngHorizon() * 0.36
 }));

 // State owned by single shared rAF loop.
 let width = 0, height = 0, dpr = 1;
 let raf = 0, lastSurface = 'void', lastOverLight = false, lastCtaLine = '';
 let pointerX = 0, pointerY = 0, smoothPX = 0, smoothPY = 0;
 let needsDraw = true, elapsed = 0, lastNow = performance.now();
 const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

 addEventListener('pointermove', e => {
  if (!finePointer.matches || document.hidden) return;
  pointerX = (e.clientX / Math.max(1, innerWidth) - 0.5) * 2;
  pointerY = (e.clientY / Math.max(1, innerHeight) - 0.5) * 2;
 }, { passive: true });

 function resizeCanvas() {
  const maxDpr = innerWidth <= 680 ? 1.5 : 2;
  const targetDpr = window.HolyMindVisualBudget?.canvasDpr?.(maxDpr) ?? Math.min(maxDpr, devicePixelRatio || 1);
  if (width !== innerWidth || height !== innerHeight || dpr !== targetDpr) {
   width = innerWidth;
   height = innerHeight;
   dpr = targetDpr;
   canvas.width = Math.round(width * dpr);
   canvas.height = Math.round(height * dpr);
   if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
   needsDraw = true;
  }
 }

 function drawContourWaves(yBase, alpha, tint, scrollShift, amplitude) {
  if (!ctx || alpha <= 0.01) return;
  ctx.save();
  ctx.lineWidth = 1;
  const rows = width <= 680 ? 6 : 9;
  const stepX = width <= 680 ? 28 : 22;
  for (let r = 0; r < rows; r++) {
   const ratio = r / (rows - 1);
   const yRow = yBase + ratio * (height * 0.34);
   ctx.strokeStyle = tint;
   ctx.globalAlpha = alpha * (0.14 + ratio * 0.28);
   ctx.beginPath();
   for (let x = -20; x <= width + 20; x += stepX) {
    const nx = x / Math.max(1, width);
    const wave =
     Math.sin(nx * 5.2 + r * 0.72 + scrollShift * 1.4) * amplitude * (0.55 + ratio * 0.7) +
     Math.cos(nx * 11.4 - r * 0.55 + scrollShift * 0.9) * (amplitude * 0.32);
    const py = yRow + wave;
    if (x === -20) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
   }
   ctx.stroke();
  }
  ctx.restore();
 }

 function drawHeroNebula(heroVis, tSec) {
  if (!ctx || heroVis <= 0.01) return;
  const mobile = width <= 680;
  const cx = (mobile ? width * 0.5 : width * 0.72) + smoothPX * 16;
  const cy = (mobile ? height * 0.30 : height * 0.46) + smoothPY * 12;
  const minDim = Math.min(width, height);

  ctx.save();
  // Subtle chromatic ambient halo behind original pixel-neon brain
  const g = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.52);
  g.addColorStop(0, `rgba(116, 56, 232, ${(0.24 * heroVis).toFixed(3)})`);
  g.addColorStop(0.45, `rgba(30, 15, 230, ${(0.14 * heroVis).toFixed(3)})`);
  g.addColorStop(0.76, `rgba(103, 232, 249, ${(0.05 * heroVis).toFixed(3)})`);
  g.addColorStop(1, 'rgba(5, 3, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Subtle concentric refraction ring
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.14)';
  ctx.lineWidth = 1;
  ctx.globalAlpha = heroVis * 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * (mobile ? 0.38 : 0.31), 0, Math.PI * 2);
  ctx.stroke();

  // Volumetric floating micro-particles
  const count = mobile ? 38 : heroMotes.length;
  for (let i = 0; i < count; i++) {
   const m = heroMotes[i];
   const a = m.angle + tSec * m.speed;
   const rad = m.radius * minDim * (mobile ? 1.15 : 1.05);
   const px = cx + Math.cos(a) * rad + smoothPX * 22 * m.depth;
   const py = cy + Math.sin(a) * rad * 0.78 + smoothPY * 16 * m.depth;
   const pulse = 0.5 + 0.5 * Math.sin(tSec * 1.4 + m.phase);
   ctx.globalAlpha = heroVis * (0.14 + 0.48 * pulse) * m.depth;
   ctx.fillStyle = m.hue;
   ctx.beginPath();
   ctx.arc(px, py, m.size * (0.75 + 0.35 * pulse), 0, Math.PI * 2);
   ctx.fill();
  }
  ctx.restore();
 }

 function drawGeometricHorizon(connectProg, footerTop) {
  if (!ctx || connectProg <= 0.01) return;
  const baseline = Math.min(height, footerTop);
  if (baseline <= 80) return;

  const mobile = width <= 680;
  const bandHeight = mobile ? 96 : 148;
  const count = mobile ? 56 : horizonParticles.length;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;

  for (let i = 0; i < count; i++) {
   const p = horizonParticles[i];
   const local = smooth(clamp((connectProg - p.stagger) / (1 - p.stagger)));
   if (local <= 0.01) continue;

   const x = p.nx * width;
   const settledY = baseline - 6 - p.band * bandHeight;
   const y = settledY + (1 - local) * p.lift;
   if (y > baseline + 8 || y < -20) continue;

   const alpha = local * (0.35 + (1 - p.band) * 0.62);
   const s = p.size * (0.65 + 0.35 * local);
   const angle = p.rot + (1 - local) * p.rotDelta;

   ctx.save();
   ctx.translate(x, y);
   ctx.rotate(angle);
   ctx.globalAlpha = alpha;

   if (p.shape === 'square') {
    ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
   } else if (p.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
   } else if (p.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62);
    ctx.lineTo(s * 0.62, 0);
    ctx.lineTo(0, s * 0.62);
    ctx.lineTo(-s * 0.62, 0);
    ctx.closePath();
    ctx.fill();
   } else if (p.shape === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.6);
    ctx.lineTo(s * 0.58, s * 0.5);
    ctx.lineTo(-s * 0.58, s * 0.5);
    ctx.closePath();
    ctx.fill();
   } else {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, 0);
    ctx.lineTo(s * 0.5, 0);
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(0, s * 0.5);
    ctx.stroke();
   }
   ctx.restore();
  }
  ctx.restore();
 }

 function tick(now) {
  raf = 0;
  if (document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000));
  lastNow = now;
  elapsed += dt;
  resizeCanvas();

  smoothPX += (pointerX - smoothPX) * Math.min(1, dt * 6);
  smoothPY += (pointerY - smoothPY) * Math.min(1, dt * 6);

  // READ PHASE: measure section bounds once per frame
  const headerBottom = masthead ? masthead.getBoundingClientRect().bottom : 80;
  const heroR = heroEl?.getBoundingClientRect();
  const mindR = mindEl?.getBoundingClientRect();
  const approachR = approachEl?.getBoundingClientRect();
  const aboutR = aboutEl?.getBoundingClientRect();
  const connectR = connectEl?.getBoundingClientRect();
  const footerR = footerEl?.getBoundingClientRect();
  const approachCardsR = q('.approach-list')?.getBoundingClientRect();
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
  const scrollFrac = clamp(scrollY / maxScroll);

  // Determine 3-act dark chromatic polarity (NEVER turns body white -> zero white-on-white risk!)
  const midY = height * 0.48;
  let surface = 'void';
  if (connectR && connectR.top <= midY) {
   surface = 'electric';
  } else if (aboutR && aboutR.top <= midY) {
   surface = 'midnight';
  } else if (approachR && approachR.top <= midY) {
   surface = 'electric';
  }

  // Invert masthead wordmark & pill border when white footer OR any white service card overlaps the wordmark
  const overFooter = !!(footerR && footerR.top <= headerBottom - 6 && footerR.bottom > 12);
  const wordmarkR = masthead?.querySelector('.wordmark')?.getBoundingClientRect();
  const overCards = !!(wordmarkR && [...document.querySelectorAll('.approach-list details')].some(el => {
   const r = el.getBoundingClientRect();
   return r.top <= headerBottom - 6 && r.bottom > 16 && wordmarkR.right > r.left + 4 && wordmarkR.left < r.right - 4;
  }));
  const overLight = overFooter || overCards;

  // Compute deterministic progress values for visual chapters
  const heroVis = heroR ? clamp(1 - (-heroR.top) / Math.max(1, heroR.height * 0.85)) : 0;
  const mindVis = mindR && mindR.top < height * 0.82 && mindR.bottom > 80
   ? clamp(Math.min((height * 0.82 - mindR.top) / 280, (mindR.bottom - 80) / 280))
   : 0;
  const aboutVis = aboutR && aboutR.top < height * 0.85 && aboutR.bottom > 80
   ? clamp(Math.min((height * 0.85 - aboutR.top) / 260, (aboutR.bottom - 80) / 260))
   : 0;
  const connectProg = connectR && footerR
   ? clamp((height - connectR.top) / Math.max(1, height * 0.95))
   : 0;
  const ctaLine = connectR ? clamp((height * 0.92 - connectR.top) / Math.max(1, height * 0.62), 0.16, 1) : 0.22;

  // WRITE PHASE: DOM attributes & lightweight transforms
  if (surface !== lastSurface) {
   root.dataset.surface = surface;
   lastSurface = surface;
  }
  if (overLight !== lastOverLight) {
   root.dataset.overLight = String(overLight);
   if (masthead) masthead.dataset.overLight = String(overLight);
   lastOverLight = overLight;
  }
  if (connectEl) {
   const v = ctaLine.toFixed(3);
   if (v !== lastCtaLine) {
    connectEl.style.setProperty('--hm-cta-line', v);
    lastCtaLine = v;
   }
  }
  // Right-edge scroll thumb
  thumb.style.transform = `translate3d(0, ${(scrollFrac * (128 - 32)).toFixed(1)}px, 0)`;

  // Subtle horizontal parallax on desktop giant outline backdrops
  if (width > 680 && backdropLines.length) {
   backdropLines.forEach((line, i) => {
    const dir = i % 2 === 0 ? -1 : 1;
    const shift = (scrollFrac - 0.5) * 160 * dir;
    line.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
   });
  }

  // Paint unified fixed background canvas
  if (ctx) {
   ctx.clearRect(0, 0, width, height);
   if (heroVis > 0.01) drawHeroNebula(heroVis, elapsed);
   if (mindVis > 0.01) drawContourWaves(height * 0.58, mindVis * 0.78, '#7a5af8', scrollFrac * 4, 24);
   if (aboutVis > 0.01) drawContourWaves(height * 0.66, aboutVis * 0.95, '#67e8f9', scrollFrac * 6, 20);
   if (connectProg > 0.01 && footerR && footerR.top > 40) {
    drawGeometricHorizon(connectProg, footerR.top);
   }
  }

  // Keep animating smoothly when Hero nebula is visible; otherwise sleep cleanly until next scroll/resize.
  const needsContinuous = heroVis > 0.02 || Math.abs(pointerX - smoothPX) > 0.004;
  if (needsContinuous || needsDraw) {
   needsDraw = false;
   raf = requestAnimationFrame(tick);
  }
 }

 function wake() {
  if (document.hidden) return;
  needsDraw = true;
  if (!raf) {
   lastNow = performance.now();
   raf = requestAnimationFrame(tick);
  }
 }

 function suspend() {
  if (raf) {
   cancelAnimationFrame(raf);
   raf = 0;
  }
 }

 addEventListener('scroll', wake, { passive: true });
 addEventListener('resize', wake, { passive: true });
 document.addEventListener('toggle', wake, true);
 if (window.ResizeObserver) new ResizeObserver(wake).observe(main);
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
  else wake();
 });
 addEventListener('pagehide', suspend);
 addEventListener('pageshow', wake);

 root.dataset.surface = 'void';
 wake();

 window.HolyMindStage = Object.freeze({
  version: 'holymind-stage-v29',
  snapshot: () => ({
   surface: lastSurface,
   overLight: lastOverLight,
   heroParticles: heroMotes.length,
   horizonParticles: horizonParticles.length,
   running: !!raf
  })
 });
})();
