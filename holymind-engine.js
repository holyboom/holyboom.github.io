/* HolyMind Creative-Engineering Engine (lusion-tech-v31)
 * Adapts Lusion-class interactive technology strictly inside HolyMind's authentic visual DNA:
 *  1. Unified GPU WebGL2/WebGL1 GLSL neural fluid, topographic iso-contours, spatial assembly
 *     grid, carrier backlight, portal convergence & brain-tap refractive shockwaves (#100b1b palette).
 *  2. Reversible scroll-masked kinetic reveals on whitelisted static Sora display headings.
 *  3. Live RMS-reactive retina canvas sine-wave visualizer inside #sound-toggle.
 *  4. Conflict-free specular cursor sheen & magnetic spring CTA micro-physics.
 *  5. Single bounded rAF scheduler with true idle sleep, context-loss recovery & reduced-motion guard.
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

 const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
 const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
 let reducedMotion = reduceMQ.matches;
 let finePointer = fineMQ.matches;
 const syncPointerClass = () => root.classList.toggle('hm-pointer-fine', finePointer && !reducedMotion);
 syncPointerClass();

 // Section & DOM handles
 const heroEl = q('#top');
 const mindEl = q('#mind-flow');
 const workbenchEl = q('#workbench');
 const frameworkEl = q('#framework');
 const aboutEl = q('#about');
 const connectEl = q('#connect');
 const skillDialog = q('#skill-dialog');
 const soundToggle = q('#sound-toggle');

 // ==========================================================================
 // 1. GLSL ES 1.00 SHADER SOURCE (shared cleanly across WebGL2 & WebGL1)
 // ==========================================================================
 const VERT_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
   vUv = aPos * 0.5 + 0.5;
   gl_Position = vec4(aPos, 0.0, 1.0);
  }
 `;

 const FRAG_SRC = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
   precision highp float;
  #else
   precision mediump float;
  #endif

  varying vec2 vUv;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uScroll;
  uniform float uVelocity;
  uniform vec2 uMouse;
  uniform float uMouseVel;
  uniform vec4 uScenes;     // x: hero, y: mindFlow, z: bench+framework, w: portal
  uniform float uPhase;     // 0.0 reason violet, 1.0 build cyan, 2.0 verify gold
  uniform float uAssembly;  // 0..1 exploded assembly separation
  uniform float uBoomDim;   // 0..1 dims quietly during Boom fireworks
  uniform vec3 uCarrier;    // xy: normalized viewport pos, z: visibility 0..1
  uniform vec4 uShock;      // xy: origin uv, z: age (0..1.6s), w: amplitude
  uniform float uAudio;     // 0..1 live master RMS

  float hash21(vec2 p) {
   p = fract(p * vec2(123.34, 456.21));
   p += dot(p, p + 45.32);
   return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
   vec2 i = floor(p);
   vec2 f = fract(p);
   vec2 u = f * f * (3.0 - 2.0 * f);
   float a = hash21(i);
   float b = hash21(i + vec2(1.0, 0.0));
   float c = hash21(i + vec2(0.0, 1.0));
   float d = hash21(i + vec2(1.0, 1.0));
   return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
   float v = 0.0;
   float a = 0.54;
   mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
   for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02 + vec2(11.7, 7.3);
    a *= 0.48;
   }
   return v;
  }

  void main() {
   vec2 uv = vUv;
   float aspect = uRes.x / max(1.0, uRes.y);
   vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
   vec2 mp = (uMouse - 0.5) * vec2(aspect, 1.0);

   // Authentic HolyMind obsidian-plum base (#100b1b) & accent palette
   vec3 baseNight = vec3(0.0627, 0.0431, 0.1059);
   vec3 colViolet = vec3(0.635, 0.455, 0.933);   // #a274ee
   vec3 colDeep   = vec3(0.357, 0.129, 0.714);   // #5b21b6
   vec3 colCyan   = vec3(0.404, 0.910, 0.976);   // #67e8f9
   vec3 colGold   = vec3(0.949, 0.800, 0.561);   // #f2cc8f

   // Interactive brain-tap / step refractive GPU shockwave (strict GLSL ES 1.00: no pow on negative values)
   float shockRing = 0.0;
   vec2 shockWarp = vec2(0.0);
   if (uShock.w > 0.005) {
    vec2 sp = (uShock.xy - 0.5) * vec2(aspect, 1.0);
    vec2 sd = p - sp;
    float dist = length(sd);
    float radius = uShock.z * 0.95;
    float sDelta = (dist - radius) * 14.0;
    float band = exp(-(sDelta * sDelta));
    float env = exp(-uShock.z * 2.2) * uShock.w;
    shockRing = band * env;
    shockWarp = normalize(sd + vec2(0.0001)) * shockRing * 0.022;
   }

   // Spring-damped cursor fluid distortion & velocity shear
   vec2 md = p - mp;
   float mDist = length(md);
   float mField = exp(-mDist * mDist * 5.2);
   vec2 swirl = vec2(-md.y, md.x) * mField * (0.04 + uMouseVel * 0.11);
   vec2 wp = p + swirl + shockWarp + vec2(0.0, uVelocity * 0.032);

   vec3 glow = vec3(0.0);

   // ACT 1 — HERO: Volumetric neural curl-noise nebula + optical refraction halo behind brain
   if (uScenes.x > 0.01) {
    vec2 brainAnchor = (aspect < 0.85) ? vec2(0.0, 0.18) : vec2(aspect * 0.22, 0.02);
    vec2 bp = wp - brainAnchor;
    float bDist = length(bp);
    float t = uTime * 0.18;
    float n1 = fbm(bp * 2.2 + vec2(t, -t * 0.7));
    float n2 = fbm(bp * 3.8 + vec2(n1 * 1.4 - t * 0.5, n1 * 1.1));
    float aura = exp(-bDist * bDist * 3.4) * (0.38 + 0.62 * n2);
    float rDelta = (bDist - (0.32 + 0.012 * sin(uTime * 0.9))) * 46.0;
    float ring = exp(-(rDelta * rDelta));
    vec3 heroCol = mix(colDeep, colViolet, n2) * aura * 0.28 + colCyan * ring * (0.075 + uAudio * 0.11);
    glow += heroCol * uScenes.x;
   }

   // ACT 2 — MIND FLOW: Analytical GPU topographic iso-contour field (Reason -> Build -> Verify)
   if (uScenes.y > 0.01) {
    float t = uTime * 0.10 + uScroll * 2.8;
    float elev = fbm(wp * vec2(2.1, 2.6) + vec2(t * 0.35, -uScroll * 1.6));
    float phaseLine = fract(elev * 13.0);
    float contour = smoothstep(0.91, 0.99, phaseLine) + (1.0 - smoothstep(0.01, 0.09, phaseLine));
    float softBand = smoothstep(0.32, 0.74, elev);
    vec3 phaseAccent = (uPhase < 1.0)
     ? mix(colViolet, colCyan, clamp(uPhase, 0.0, 1.0))
     : mix(colCyan, colGold, clamp(uPhase - 1.0, 0.0, 1.0));
    vec3 mindCol = mix(colDeep, phaseAccent, 0.65) * (contour * (0.14 + uAudio * 0.12) + softBand * 0.06);
    glow += mindCol * uScenes.y;
   }

   // ACT 3 — WORKBENCH & 34 SKILLS: Perspective spatial depth lattice coupled to assembly separation
   if (uScenes.z > 0.01) {
    float depthScale = mix(1.0, 1.55, uAssembly);
    float py = abs(wp.y) + 0.38;
    vec2 gridUv = vec2(wp.x / py * 2.4, (1.15 / py) - uScroll * 3.0) * depthScale;
    vec2 gf = abs(fract(gridUv - 0.5) - 0.5);
    float gx = smoothstep(0.45, 0.495, 0.5 - gf.x);
    float gy = smoothstep(0.45, 0.495, 0.5 - gf.y);
    float edgeFrame = smoothstep(0.14, 0.62, length(wp * vec2(0.85, 1.05)));
    float lattice = max(gx, gy) * exp(-abs(wp.y) * 2.0) * (0.35 + 0.65 * edgeFrame);
    float caustic = fbm(wp * 2.8 + vec2(uAssembly * 1.2, uTime * 0.12));
    vec3 benchCol = mix(colViolet, colCyan, uAssembly * 0.72) * (lattice * (0.068 + uAssembly * 0.065) + caustic * 0.04);
    glow += benchCol * uScenes.z;
   }

   // ACT 4 — CONNECT PORTAL: Octagonal harmonic convergence behind .contact-portal
   if (uScenes.w > 0.01) {
    vec2 portalCenter = (aspect < 0.85) ? vec2(0.0, -0.04) : vec2(aspect * 0.24, 0.02);
    vec2 pp = wp - portalCenter;
    float oct = max(max(abs(pp.x), abs(pp.y)), (abs(pp.x) + abs(pp.y)) * 0.7071);
    float waves = 0.5 + 0.5 * sin(oct * 28.0 - uTime * 1.4 - uScroll * 8.0);
    float sharp = pow(waves, 8.0) * exp(-oct * 3.4);
    vec3 portalCol = mix(colViolet, colGold, clamp(oct * 2.2, 0.0, 1.0)) * sharp * (0.18 + uAudio * 0.15);
    glow += portalCol * uScenes.w;
   }

   // Subtle volumetric backlight tracking HolyMindContinuity carrier
   if (uCarrier.z > 0.01) {
    vec2 cp = (uCarrier.xy - 0.5) * vec2(aspect, 1.0);
    float cDist = length(p - cp);
    float cHalo = exp(-cDist * cDist * 14.0);
    glow += mix(colCyan, colViolet, 0.45) * cHalo * 0.15 * uCarrier.z;
   }

   // Subtle interactive cursor rim refraction (desktop fine pointer)
   glow += mix(colViolet, colCyan, 0.55) * mField * (0.045 + min(0.11, uMouseVel * 0.14));

   // Shockwave optical ring bloom
   glow += mix(colCyan, colGold, 0.35) * shockRing * 0.26;

   // Subtle scroll-velocity shimmer
   float velEnergy = min(1.0, abs(uVelocity) * 0.75);
   glow += colViolet * velEnergy * 0.032 * fbm(p * 3.0 + vec2(0.0, uScroll * 6.0));

   // Quiet step-back during Boom golden fireworks so foreground sparks own maximum contrast
   glow *= (1.0 - clamp(uBoomDim, 0.0, 1.0) * 0.84);

   // Strict WCAG AA/AAA contrast safety ceiling behind reading surfaces (>= 7.0:1 raw, >= 5.8:1 with 16% sheen vs #bcb0ce)
   vec3 finalCol = baseNight + min(glow, vec3(0.10, 0.09, 0.14));
   gl_FragColor = vec4(finalCol, 1.0);
  }
 `;

 // ==========================================================================
 // 2. WEBGL ENGINE WITH CONTEXT-LOSS RECOVERY & BOUNDED PHYSICAL-PIXEL BUDGET
 // ==========================================================================
 let canvas = null;
 let gl = null;
 let webglMode = 'none';
 let webglReady = false;
 let contextLost = false;
 let program = null;
 let quadBuf = null;
 let uniforms = null;
 let dpr = 1;
 let quality = 1;
 let cw = 0;
 let ch = 0;
 let drawCount = 0;
 let submitMeanMs = 0;

 function compileShader(ctx, type, src) {
  const sh = ctx.createShader(type);
  if (!sh) return null;
  ctx.shaderSource(sh, src);
  ctx.compileShader(sh);
  if (!ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) {
   ctx.deleteShader(sh);
   return null;
  }
  return sh;
 }

 function buildProgram(ctx) {
  const vs = compileShader(ctx, ctx.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(ctx, ctx.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;
  const prog = ctx.createProgram();
  if (!prog) return null;
  ctx.attachShader(prog, vs);
  ctx.attachShader(prog, fs);
  ctx.linkProgram(prog);
  ctx.deleteShader(vs);
  ctx.deleteShader(fs);
  if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
   ctx.deleteProgram(prog);
   return null;
  }
  const buf = ctx.createBuffer();
  if (!buf) { ctx.deleteProgram(prog); return null; }
  ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
  ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);
  const loc = ctx.getAttribLocation(prog, 'aPos');
  if (loc < 0) { ctx.deleteBuffer(buf); ctx.deleteProgram(prog); return null; }
  ctx.enableVertexAttribArray(loc);
  ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
  const names = ['uRes', 'uTime', 'uScroll', 'uVelocity', 'uMouse', 'uMouseVel', 'uScenes', 'uPhase', 'uAssembly', 'uBoomDim', 'uCarrier', 'uShock', 'uAudio'];
  const u = {};
  for (const name of names) u[name] = ctx.getUniformLocation(prog, name);
  return { prog, buf, u };
 }

 function teardownWebGL() {
  webglReady = false;
  root.classList.remove('hm-webgl-ready');
  program = null;
  quadBuf = null;
  uniforms = null;
 }

 function attachCanvas(el) {
  el.id = 'hm-webgl-canvas';
  el.setAttribute('aria-hidden', 'true');
  el.addEventListener('webglcontextlost', e => {
   e.preventDefault();
   contextLost = true;
   teardownWebGL();
  }, false);
  el.addEventListener('webglcontextrestored', () => {
   contextLost = false;
   if (!gl) return;
   const built = buildProgram(gl);
   if (built) {
    program = built.prog;
    quadBuf = built.buf;
    uniforms = built.u;
    sizeWebGL(true);
    wake();
   }
  }, false);
  body.prepend(el);
 }

 function computeBufferSize() {
  const vp = window.HolyMindViewport?.measure?.() || { width: innerWidth, height: innerHeight };
  const w = Math.max(1, Math.round(vp.width || innerWidth));
  const h = Math.max(1, Math.round(vp.height || innerHeight));
  const cap = w <= 680 ? 0.75 : 0.85;
  const budgetDpr = window.HolyMindVisualBudget?.canvasDpr?.(1.35) ?? Math.min(1.35, devicePixelRatio || 1);
  let baseDpr = Math.max(0.55, Math.min(cap, budgetDpr * 0.75));
  // Strict physical-pixel cap (~620K pixels) FIRST, then apply adaptive quality scaling (no absolute DPR floor defeating 4K cap)
  const pxCount = w * h * baseDpr * baseDpr;
  if (pxCount > 620000) baseDpr *= Math.sqrt(620000 / pxCount);
  const targetDpr = baseDpr * quality;
  return { bw: Math.max(1, Math.round(w * targetDpr)), bh: Math.max(1, Math.round(h * targetDpr)), targetDpr };
 }

 function validateFirstDraw(ctx, built, bw, bh) {
  try {
   ctx.viewport(0, 0, bw, bh);
   ctx.useProgram(built.prog);
   ctx.bindBuffer(ctx.ARRAY_BUFFER, built.buf);
   ctx.uniform2f(built.u.uRes, bw, bh);
   ctx.uniform1f(built.u.uTime, 0);
   ctx.uniform1f(built.u.uScroll, 0);
   ctx.uniform1f(built.u.uVelocity, 0);
   ctx.uniform2f(built.u.uMouse, 0.5, 0.42);
   ctx.uniform1f(built.u.uMouseVel, 0);
   ctx.uniform4f(built.u.uScenes, 1, 0, 0, 0);
   ctx.uniform1f(built.u.uPhase, 0);
   ctx.uniform1f(built.u.uAssembly, 0);
   ctx.uniform1f(built.u.uBoomDim, 0);
   ctx.uniform3f(built.u.uCarrier, 0.5, 0.5, 0);
   ctx.uniform4f(built.u.uShock, 0.5, 0.45, 9, 0);
   ctx.uniform1f(built.u.uAudio, 0);
   ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4);
   return ctx.getError() === ctx.NO_ERROR;
  } catch (_) {
   return false;
  }
 }

 function initWebGL() {
  if (reducedMotion) return false;
  const opts = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false };
  const attempts = ['webgl2', 'webgl'];
  const sized = computeBufferSize();
  for (const kind of attempts) {
   const c = document.createElement('canvas');
   c.width = sized.bw;
   c.height = sized.bh;
   let ctx = null;
   try { ctx = c.getContext(kind, opts); } catch (_) { ctx = null; }
   if (!ctx) continue;
   const built = buildProgram(ctx);
   if (!built) continue;
   if (!validateFirstDraw(ctx, built, sized.bw, sized.bh)) {
    try { ctx.deleteBuffer(built.buf); ctx.deleteProgram(built.prog); } catch (_) {}
    continue;
   }
   canvas = c;
   gl = ctx;
   webglMode = kind;
   program = built.prog;
   quadBuf = built.buf;
   uniforms = built.u;
   cw = sized.bw;
   ch = sized.bh;
   dpr = sized.targetDpr;
   attachCanvas(canvas);
   webglReady = true;
   drawCount = 1;
   root.classList.add('hm-webgl-ready');
   return true;
  }
  webglMode = 'fallback';
  return false;
 }

 function sizeWebGL(force = false) {
  if (!canvas || !gl || contextLost) return;
  const { bw, bh, targetDpr } = computeBufferSize();
  if (force || bw !== cw || bh !== ch) {
   cw = bw;
   ch = bh;
   dpr = targetDpr;
   canvas.width = bw;
   canvas.height = bh;
   gl.viewport(0, 0, bw, bh);
  }
 }

 // ==========================================================================
 // 3. WHITELISTED REVERSIBLE MASKED KINETIC TYPOGRAPHY
 // ==========================================================================
 // Leave #about-heading (boom-celebration.css + mobile <br> hide) & #connect-heading (intent-journey.js) untouched.
 const KINETIC_IDS = ['hero-heading', 'mind-flow-title', 'bench-heading', 'framework-heading', 'approach-heading'];
 const kineticItems = [];

 function breakAwareLabel(el) {
  let out = '';
  const walk = node => {
   if (node.nodeType === 3) out += node.nodeValue;
   else if (node.nodeType === 1) {
    if (node.tagName === 'BR') out += ' ';
    else node.childNodes.forEach(walk);
   }
  };
  walk(el);
  return out.replace(/\s+/g, ' ').trim();
 }

 function initKineticHeadings() {
  if (reducedMotion || kineticItems.length) return;
  for (const id of KINETIC_IDS) {
   const el = document.getElementById(id);
   if (!el || el.dataset.hmKinetic === 'ready') continue;
   const originalHtml = el.innerHTML;
   const beforeH = el.offsetHeight;
   const accessible = breakAwareLabel(el);
   if (!accessible || beforeH <= 0) continue;

   // Split into lines around explicit <br>, then wrap each word inside a single overflow:hidden mask
   const frag = document.createDocumentFragment();
   const words = [];
   const lines = [];
   let currentLine = [];
   el.childNodes.forEach(node => {
    if (node.nodeType === 1 && node.tagName === 'BR') {
     lines.push(currentLine);
     currentLine = [];
    } else if (node.nodeType === 3) {
     const parts = node.nodeValue.split(/(\s+)/);
     for (const part of parts) {
      if (part) currentLine.push(part);
     }
    } else if (node.nodeType === 1) {
     currentLine.push(node.cloneNode(true));
    }
   });
   lines.push(currentLine);

   lines.forEach((tokens, lineIdx) => {
    if (lineIdx > 0) frag.appendChild(document.createElement('br'));
    for (const token of tokens) {
     if (typeof token === 'string') {
      if (/^\s+$/.test(token)) {
       frag.appendChild(document.createTextNode(' '));
      } else {
       const mask = document.createElement('span');
       mask.className = 'hm-kline';
       mask.setAttribute('aria-hidden', 'true');
       const word = document.createElement('span');
       word.className = 'hm-kword';
       word.textContent = token;
       mask.appendChild(word);
       frag.appendChild(mask);
       words.push(word);
      }
     } else {
      token.setAttribute('aria-hidden', 'true');
      frag.appendChild(token);
     }
    }
   });

   el.setAttribute('aria-label', accessible);
   el.textContent = '';
   el.appendChild(frag);
   const afterH = el.offsetHeight;
   if (Math.abs(afterH - beforeH) > 2) {
    // Strictly preserve layout geometry: auto-revert if wrapping changed height
    el.innerHTML = originalHtml;
    el.removeAttribute('aria-label');
    continue;
   }
   el.dataset.hmKinetic = 'ready';
   kineticItems.push({ el, id, words, lastProg: -1 });
  }
  updateKineticHeadings(1, true);
 }

 function revealAllKinetic() {
  for (const item of kineticItems) {
   item.lastProg = 1;
   for (const w of item.words) w.style.setProperty('--hm-r', '1');
  }
 }

 function updateKineticHeadings(heroEntrance, immediate = false) {
  if (!kineticItems.length) return;
  if (reducedMotion || immediate) {
   revealAllKinetic();
   return;
  }
  const vh = Math.max(1, innerHeight);
  for (const item of kineticItems) {
   let prog = 1;
   if (item.id === 'hero-heading') {
    prog = clamp(heroEntrance);
   } else {
    const r = item.el.getBoundingClientRect();
    // Smoothly unmasks from lower viewport entry (98%) to reading zone (70%), fully reversible on scroll back
    prog = smooth(clamp((vh * 0.98 - r.top) / Math.max(110, vh * 0.28)));
   }
   if (Math.abs(prog - item.lastProg) < 0.004) continue;
   item.lastProg = prog;
   const count = item.words.length;
   for (let i = 0; i < count; i++) {
    const stagger = count > 1 ? (i / (count - 1)) * 0.24 : 0;
    const local = smooth(clamp((prog - stagger) / (1 - stagger)));
    item.words[i].style.setProperty('--hm-r', local.toFixed(3));
   }
  }
 }

 // ==========================================================================
 // 4. LIVE RMS SINE-WAVE VISUALIZER INSIDE #sound-toggle
 // ==========================================================================
 let waveCanvas = null;
 let waveCtx = null;
 let waveReady = false;
 let audioActive = false;
 let smoothRms = 0;

 function initAudioWave() {
  if (!soundToggle) return;
  waveCanvas = document.createElement('canvas');
  waveCanvas.className = 'hm-audio-wave';
  waveCanvas.setAttribute('aria-hidden', 'true');
  const scale = Math.min(2, devicePixelRatio || 1);
  waveCanvas.width = Math.round(22 * scale);
  waveCanvas.height = Math.round(18 * scale);
  waveCtx = waveCanvas.getContext('2d');
  if (!waveCtx) return;
  waveCtx.setTransform(scale, 0, 0, scale, 0, 0);
  soundToggle.prepend(waveCanvas);
  soundToggle.classList.add('has-hm-wave');
  waveReady = true;
  syncAudioActive();
  drawAudioWave(0, 0);
 }

 function syncAudioActive(detail) {
  const s = detail || {};
  const bodySound = body.dataset.sound;
  const volControl = document.getElementById('sound-volume');
  const vol = typeof s.volume === 'number'
   ? s.volume
   : volControl
    ? Number(volControl.value) / 100
    : (window.HolyMindAudio?.snapshot?.().volume ?? 0.48);
  audioActive = vol > 0 && (bodySound === 'enabled' || (s.enabled === true && s.unlocked === true && !s.needsGesture));
  if (!audioActive) smoothRms = 0;
  wake();
 }

 function drawAudioWave(tSec, rms) {
  if (!waveCtx || !waveReady) return;
  const w = 22;
  const h = 18;
  const mid = h * 0.5;
  waveCtx.clearRect(0, 0, w, h);
  waveCtx.lineWidth = 1.6;
  waveCtx.lineCap = 'round';
  waveCtx.beginPath();

  if (!audioActive || reducedMotion) {
   // Clean calm flat baseline when audio is locked, muted, suspended, or awaiting gesture
   waveCtx.strokeStyle = audioActive ? '#67e8f9' : '#bcb0ce';
   waveCtx.moveTo(2, mid);
   waveCtx.lineTo(w - 2, mid);
   waveCtx.stroke();
   return;
  }

  const grad = waveCtx.createLinearGradient(2, 0, w - 2, 0);
  grad.addColorStop(0, '#d3b4ff');
  grad.addColorStop(0.55, '#67e8f9');
  grad.addColorStop(1, '#a274ee');
  waveCtx.strokeStyle = grad;

  const amp = clamp(2.1 + rms * 24.0, 2.1, 6.8);
  for (let x = 2; x <= w - 2; x += 1) {
   const nx = (x - 2) / (w - 4);
   const env = Math.sin(nx * Math.PI);
   const y = mid +
    Math.sin(nx * Math.PI * 3.0 - tSec * 6.5) * amp * env +
    Math.sin(nx * Math.PI * 6.0 + tSec * 4.2) * (amp * 0.28) * env;
   if (x === 2) waveCtx.moveTo(x, y);
   else waveCtx.lineTo(x, y);
  }
  waveCtx.stroke();
 }

 // ==========================================================================
 // 5. CONFLICT-FREE SPECULAR CURSOR SHEEN & MAGNETIC CTA SPRING PHYSICS
 // ==========================================================================
 const SPECULAR_SEL = '.strategy-panel, .challenge-picker button, .approach-list details, .brief-drawer, .skill-library, .skill-card';
 const MAGNETIC_SEL = '.nav-contact, .connect-action .button-primary, #instrument-open, #copy-brief';
 let activeSpecEl = null;
 let activeMagEl = null;

 function clearSpecular() {
  if (activeSpecEl) {
   delete activeSpecEl.dataset.hmLit;
   activeSpecEl = null;
  }
 }

 function clearMagnetic() {
  if (activeMagEl) {
   delete activeMagEl.dataset.hmMagActive;
   activeMagEl.style.removeProperty('--hm-mag-x');
   activeMagEl.style.removeProperty('--hm-mag-y');
   activeMagEl = null;
  }
 }

 document.addEventListener('pointermove', e => {
  if (!finePointer || reducedMotion || document.hidden) return;
  const target = e.target instanceof Element ? e.target : null;

  // Delegated specular rim sheen on allowlisted dark surfaces (auto-supports dynamic .skill-card tiles)
  const spec = target?.closest(SPECULAR_SEL) || null;
  if (spec !== activeSpecEl) {
   clearSpecular();
   activeSpecEl = spec;
   if (spec) spec.dataset.hmLit = '1';
  }
  if (spec) {
   const r = spec.getBoundingClientRect();
   spec.style.setProperty('--hm-mx', `${(e.clientX - r.left).toFixed(1)}px`);
   spec.style.setProperty('--hm-my', `${(e.clientY - r.top).toFixed(1)}px`);
  }

  // Magnetic spring pull on allowlisted primary CTAs (standalone CSS translate, capped +-6px)
  const mag = target?.closest(MAGNETIC_SEL) || null;
  if (mag !== activeMagEl) {
   clearMagnetic();
   activeMagEl = mag;
   if (mag) mag.dataset.hmMagActive = '1';
  }
  if (mag && document.activeElement !== mag) {
   const r = mag.getBoundingClientRect();
   const dx = clamp((e.clientX - (r.left + r.width * 0.5)) / Math.max(1, r.width * 0.5), -1, 1) * 6;
   const dy = clamp((e.clientY - (r.top + r.height * 0.5)) / Math.max(1, r.height * 0.5), -1, 1) * 5;
   mag.style.setProperty('--hm-mag-x', `${dx.toFixed(2)}px`);
   mag.style.setProperty('--hm-mag-y', `${dy.toFixed(2)}px`);
  }
 }, { passive: true });

 document.addEventListener('pointerleave', () => { clearSpecular(); clearMagnetic(); }, true);
 document.addEventListener('pointercancel', () => { clearSpecular(); clearMagnetic(); }, true);
 document.addEventListener('focusin', e => {
  if (activeMagEl && e.target === activeMagEl) clearMagnetic();
 });

 // ==========================================================================
 // 6. WHISPER-QUIET DESKTOP SCROLL-VELOCITY DEPTH RAIL
 // ==========================================================================
 const depthRail = document.createElement('div');
 depthRail.className = 'hm-depth-rail';
 depthRail.setAttribute('aria-hidden', 'true');
 const depthThumb = document.createElement('div');
 depthThumb.className = 'hm-depth-thumb';
 depthRail.appendChild(depthThumb);
 body.appendChild(depthRail);

 // ==========================================================================
 // 7. SHARED STATE, HOLYMIND EVENT COUPLING & SINGLE BOUNDED rAF SCHEDULER
 // ==========================================================================
 let raf = 0;
 let elapsed = 0;
 let lastNow = performance.now();
 let lastScrollY = scrollY;
 let scrollVel = 0;
 let pointerX = 0.5;
 let pointerY = 0.42;
 let smoothPX = 0.5;
 let smoothPY = 0.42;
 let mouseVel = 0;
 let assemblySep = 0;
 let targetPhase = 0;
 let smoothPhase = 0;
 let heroEntrance = 1;
 let shock = { x: 0.5, y: 0.45, age: 9, amp: 0, startedAt: -1e6 };
 let lastShockMeta = null;
 let lastViewportWidth = innerWidth;
 let lastViewportHeight = innerHeight;
 let surfaceWeights = [1, 0, 0, 0];
 let dirty = true;

 function syncMindPhase() {
  const phase = mindEl?.dataset.phase || 'reason';
  targetPhase = phase === 'verify' ? 2 : phase === 'build' ? 1 : 0;
  wake();
 }

 function triggerShock(uvX, uvY, amp = 0.9, source = 'event') {
  if (reducedMotion) return;
  shock = { x: clamp(uvX), y: clamp(1 - uvY), age: 0, amp: clamp(amp, 0, 1), startedAt: performance.now() };
  lastShockMeta = { x: Number(shock.x.toFixed(3)), y: Number(shock.y.toFixed(3)), source };
  wake();
 }

 // Initialize from live snapshots (engine loads last with defer)
 function initFromSnapshots() {
  const asm = window.HolyMindAssembly?.snapshot?.();
  if (asm && typeof asm.value === 'number') assemblySep = clamp(asm.value / 100);
  syncMindPhase();
  syncAudioActive();
 }

 addEventListener('pointermove', e => {
  if (!finePointer || reducedMotion || document.hidden) return;
  const nx = clamp(e.clientX / Math.max(1, innerWidth));
  const ny = clamp(1 - e.clientY / Math.max(1, innerHeight));
  const dist = Math.hypot(nx - pointerX, ny - pointerY);
  pointerX = nx;
  pointerY = ny;
  mouseVel = Math.min(1.5, mouseVel + dist * 6.5);
  wake();
 }, { passive: true });

 // Couple GPU shockwave directly to HolyMind's 14 brain reactions using actual brain DOM coords
 document.addEventListener('holymind:brain-burst', e => {
  const d = e.detail || {};
  const img = d.target === 'orbit' ? q('.orbit-brain') : q('.hero-brain');
  const r = img?.getBoundingClientRect();
  if (r && r.width > 0 && r.height > 0) {
   const vx = (r.left + clamp(Number(d.x) || 0.5) * r.width) / Math.max(1, innerWidth);
   const vy = (r.top + clamp(Number(d.y) || 0.5) * r.height) / Math.max(1, innerHeight);
   triggerShock(vx, vy, d.rare ? 1.0 : 0.78, d.styleId || 'brain-burst');
  }
 });

 document.addEventListener('holymind:assembly', e => {
  const v = Number(e.detail?.expanded);
  if (Number.isFinite(v)) {
   assemblySep = clamp(v / 100);
   wake();
  }
 });

 document.addEventListener('holymind:step', () => {
  const icon = q('#stage-icon')?.getBoundingClientRect();
  if (icon && icon.width > 0) {
   triggerShock((icon.left + icon.width * 0.5) / Math.max(1, innerWidth), (icon.top + icon.height * 0.5) / Math.max(1, innerHeight), 0.52, 'step');
  }
 });

 document.addEventListener('holymind:audio-state', e => syncAudioActive(e.detail));

 if (mindEl && window.MutationObserver) {
  new MutationObserver(syncMindPhase).observe(mindEl, { attributes: true, attributeFilter: ['data-phase'] });
 }

 function sectionWeight(el, vh) {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  if (r.bottom < -vh * 0.05 || r.top > vh * 1.02) return 0;
  const enter = clamp((vh * 1.02 - r.top) / Math.max(160, vh * 0.55));
  const leave = clamp((r.bottom + vh * 0.05) / Math.max(160, vh * 0.55));
  return smooth(Math.min(enter, leave));
 }

 function drawWebGL(vh, scrollFrac, boomDim, carrier) {
  if (!gl || gl.isContextLost?.() || !program || !uniforms || contextLost || reducedMotion) return;
  const t0 = performance.now();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.uniform2f(uniforms.uRes, cw, ch);
  gl.uniform1f(uniforms.uTime, elapsed);
  gl.uniform1f(uniforms.uScroll, scrollFrac);
  gl.uniform1f(uniforms.uVelocity, clamp(scrollVel, -1.5, 1.5));
  gl.uniform2f(uniforms.uMouse, smoothPX, smoothPY);
  gl.uniform1f(uniforms.uMouseVel, clamp(mouseVel, 0, 1.5));
  gl.uniform4f(uniforms.uScenes, surfaceWeights[0], surfaceWeights[1], surfaceWeights[2], surfaceWeights[3]);
  gl.uniform1f(uniforms.uPhase, smoothPhase);
  gl.uniform1f(uniforms.uAssembly, assemblySep);
  gl.uniform1f(uniforms.uBoomDim, boomDim);
  gl.uniform3f(uniforms.uCarrier, carrier.x, carrier.y, carrier.vis);
  gl.uniform4f(uniforms.uShock, shock.x, shock.y, shock.age, shock.amp);
  gl.uniform1f(uniforms.uAudio, clamp(smoothRms * 5.0, 0, 1));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  if (!webglReady) {
   const err = gl.getError();
   if (err === gl.NO_ERROR) {
    webglReady = true;
    root.classList.add('hm-webgl-ready');
   } else {
    teardownWebGL();
    return;
   }
  }
  drawCount++;
  const submitMs = performance.now() - t0;
  submitMeanMs = submitMeanMs ? submitMeanMs * 0.9 + submitMs * 0.1 : submitMs;
  // Independent internal GPU quality safeguard (never touches Boom's HolyMindVisualBudget)
  if (drawCount > 24 && submitMeanMs > 8.5 && quality > 0.75) {
   quality = 0.72;
   sizeWebGL(true);
  }
 }

 function tick(now) {
  raf = 0;
  if (document.hidden || skillDialog?.open) return;

  const rawDt = Math.min(0.5, Math.max(0.008, (now - lastNow) / 1000));
  const dt = Math.min(0.05, rawDt);
  lastNow = now;
  elapsed += dt;

  // Native scroll velocity (smoothed & strictly non-intercepting; ignores giant instant anchor jumps, settles in real wall-clock ~250ms)
  const curY = scrollY;
  const dy = curY - lastScrollY;
  lastScrollY = curY;
  if (Math.abs(dy) > 0.25 && Math.abs(dy) < Math.max(600, innerHeight * 1.5)) {
   const instantVel = clamp(dy / Math.max(1, rawDt * 1600), -1.5, 1.5);
   scrollVel += (instantVel - scrollVel) * (1 - Math.exp(-rawDt * 14));
  } else {
   scrollVel *= Math.exp(-rawDt * 14);
  }
  if (Math.abs(scrollVel) < 0.008) scrollVel = 0;

  // Smooth springs with wall-clock exponential decay and clean settle snapping
  const ptrAlpha = 1 - Math.exp(-rawDt * 12);
  smoothPX += (pointerX - smoothPX) * ptrAlpha;
  smoothPY += (pointerY - smoothPY) * ptrAlpha;
  if (Math.abs(pointerX - smoothPX) < 0.003) smoothPX = pointerX;
  if (Math.abs(pointerY - smoothPY) < 0.003) smoothPY = pointerY;
  mouseVel *= Math.exp(-rawDt * 8.5);
  if (mouseVel < 0.003) mouseVel = 0;

  if (shock.amp > 0.004) {
   shock.age = Math.max(0, (now - shock.startedAt) / 1000);
   if (shock.age > 1.45) shock.amp = 0;
  }

  // Live master RMS (single zero-alloc read, strictly 0 when locked/muted/suspended)
  const rawRms = audioActive && typeof window.HolyMindAudio?.readMasterRms === 'function'
   ? window.HolyMindAudio.readMasterRms()
   : 0;
  smoothRms += (rawRms - smoothRms) * Math.min(1, dt * 14);
  if (!audioActive && smoothRms < 0.0005) smoothRms = 0;

  const vh = Math.max(1, innerHeight);
  const vw = Math.max(1, innerWidth);
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  const scrollFrac = clamp(curY / maxScroll);

  // Scene weights for GPU shader morphology
  const wHero = sectionWeight(heroEl, vh);
  const wMind = sectionWeight(mindEl, vh);
  const wBench = Math.max(sectionWeight(workbenchEl, vh), sectionWeight(frameworkEl, vh));
  const wPortal = sectionWeight(connectEl, vh);
  surfaceWeights = [wHero, wMind, wBench, wPortal];

  // Snap offscreen Mind Flow phase immediately so hidden phase changes never keep GPU awake
  if (wMind < 0.01) {
   smoothPhase = targetPhase;
  } else {
   smoothPhase += (targetPhase - smoothPhase) * (1 - Math.exp(-dt * 9));
   if (Math.abs(targetPhase - smoothPhase) < 0.005) smoothPhase = targetPhase;
  }

  // Quiet step-back during Boom golden fireworks (strictly clamped 0..1 before smoothstep!)
  const boomSnap = window.HolyMindBoomCelebration?.snapshot?.();
  const boomDim = boomSnap && boomSnap.visible && boomSnap.progress > 0.02 && boomSnap.progress < 0.99
   ? smooth(clamp(Math.min(boomSnap.progress / 0.18, (1 - boomSnap.progress) / 0.18)))
   : 0;

  // Continuity carrier backlight coordinates
  const contSnap = window.HolyMindContinuity?.snapshot?.();
  const carrier = contSnap && contSnap.state !== 'static' && Number.isFinite(contSnap.x) && Number.isFinite(contSnap.y)
   ? { x: clamp(contSnap.x / vw), y: clamp(1 - contSnap.y / vh), vis: contSnap.lineTravel?.lineVisible ? 1 : 0.45 }
   : { x: 0.5, y: 0.5, vis: 0 };

  // Update Hero entrance curve (brief initial unmask only on top load)
  if (heroEntrance < 1) heroEntrance = Math.min(1, heroEntrance + dt * 2.2);

  // Update kinetic masked headings, WebGL canvas, live audio wave & depth thumb
  updateKineticHeadings(heroEntrance);
  drawWebGL(vh, scrollFrac, boomDim, carrier);
  drawAudioWave(elapsed, smoothRms);

  if (!reducedMotion) {
   depthThumb.style.transform = `translate3d(0, ${(scrollFrac * (96 - 26)).toFixed(1)}px, 0)`;
   depthThumb.style.setProperty('--hm-vel-glow', Math.min(1, Math.abs(scrollVel) * 1.4).toFixed(3));
  }

  // True idle sleep: keep running ONLY while motion, audio wave, shockwave, springs, or visible Hero/Portal drift are active
  const pointerMoving = Math.abs(pointerX - smoothPX) > 0.003 || Math.abs(pointerY - smoothPY) > 0.003 || mouseVel > 0.005;
  const phaseMoving = Math.abs(targetPhase - smoothPhase) > 0.005;
  const heroAlive = !reducedMotion && webglReady && (wHero > 0.25 || wPortal > 0.45);
  const keepRunning =
   dirty ||
   heroEntrance < 1 ||
   Math.abs(scrollVel) > 0.003 ||
   pointerMoving ||
   phaseMoving ||
   shock.amp > 0.004 ||
   (audioActive && !reducedMotion) ||
   heroAlive;

  dirty = false;
  if (keepRunning) raf = requestAnimationFrame(tick);
 }

 function wake() {
  if (document.hidden || skillDialog?.open || reducedMotion) return;
  dirty = true;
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
  scrollVel = 0;
  mouseVel = 0;
  clearSpecular();
  clearMagnetic();
 }

 // Lifecycle & viewport listeners (width-change guard avoids mobile chrome height churn)
 addEventListener('scroll', wake, { passive: true });
 addEventListener('resize', () => {
  const dw = Math.abs(innerWidth - lastViewportWidth);
  const dh = Math.abs(innerHeight - lastViewportHeight);
  if (dw >= 2 || (innerWidth > 680 && dh >= 2) || dh > 140) {
   lastViewportWidth = innerWidth;
   lastViewportHeight = innerHeight;
   sizeWebGL(true);
   wake();
  }
 }, { passive: true });
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
  else { lastScrollY = scrollY; wake(); }
 });
 addEventListener('pagehide', suspend);
 addEventListener('pageshow', () => { lastScrollY = scrollY; sizeWebGL(true); wake(); });

 if (skillDialog && window.MutationObserver) {
  new MutationObserver(() => {
   if (skillDialog.open) suspend();
   else wake();
  }).observe(skillDialog, { attributes: true, attributeFilter: ['open'] });
 }

 let fontsReady = false;
 const onPrefChange = () => {
  reducedMotion = reduceMQ.matches;
  finePointer = fineMQ.matches;
  syncPointerClass();
  if (reducedMotion) {
   suspend();
   teardownWebGL();
   revealAllKinetic();
   drawAudioWave(0, 0);
  } else {
   if (!gl) {
    initWebGL();
   } else if (!program && !contextLost && !gl.isContextLost?.()) {
    const built = buildProgram(gl);
    if (built) {
     program = built.prog;
     quadBuf = built.buf;
     uniforms = built.u;
     sizeWebGL(true);
    }
   }
   if (fontsReady && !kineticItems.length) initKineticHeadings();
   wake();
  }
 };
 reduceMQ.addEventListener?.('change', onPrefChange);
 fineMQ.addEventListener?.('change', onPrefChange);

 // Boot each subsystem independently so a WebGL failure never blocks typography, waveform, or pointer physics
 initFromSnapshots();
 initAudioWave();
 try { initWebGL(); } catch (_) { webglMode = 'fallback'; }

 if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
   fontsReady = true;
   initKineticHeadings();
   wake();
  });
 } else {
  fontsReady = true;
  initKineticHeadings();
 }

 root.classList.add('hm-engine-ready');
 wake();

 window.HolyMindEngine = Object.freeze({
  version: 'lusion-tech-v31',
  triggerShock,
  snapshot: () => ({
   version: 'lusion-tech-v31',
   webglMode,
   webglReady,
   contextLost,
   dpr: Number(dpr.toFixed(3)),
   quality,
   buffer: [cw, ch],
   drawCount,
   meanSubmitMs: Number(submitMeanMs.toFixed(3)),
   running: !!raf,
   reducedMotion,
   finePointer,
   kineticHeadings: kineticItems.map(i => i.id),
   waveReady,
   audioActive,
   rms: Number(smoothRms.toFixed(5)),
   assemblySep: Number(assemblySep.toFixed(3)),
   phase: Number(smoothPhase.toFixed(3)),
   scenes: surfaceWeights.map(n => Number(n.toFixed(3))),
   lastShock: lastShockMeta
  })
 });
})();
