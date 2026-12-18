/* HolyMind Skill Capability Visualizer (skill-motion-v33)
 * 34 bespoke, deterministic capability choreographies rendered on a retina 2D canvas
 * inside #skill-dialog. Runs strictly while #skill-dialog is open and visible.
 */
(() => {
 'use strict';
 const TAU = Math.PI * 2;
 const VW = 540;
 const VH = 220;
 const CYCLE_SEC = 5.4;

 const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
 const lerp = (a, b, t) => a + (b - a) * t;
 const seg = (p, a, b) => clamp((p - a) / Math.max(0.0001, b - a));
 const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
 const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
 const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
 const spring = t => {
  t = clamp(t);
  if (t === 0 || t === 1) return t;
  return 1 - Math.pow(2, -9 * t) * Math.cos(t * Math.PI * 2.4);
 };
 const hash = n => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
 };
 const quadPt = (x0, y0, cx, cy, x1, y1, t) => {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
 };

 const PALETTE = {
  reason: { main: [162, 116, 238], sec: [103, 232, 249], hi: [242, 204, 143], soft: [216, 198, 247], hex: '#a274ee' },
  build:  { main: [103, 232, 249], sec: [162, 116, 238], hi: [242, 204, 143], soft: [204, 246, 255], hex: '#67e8f9' },
  verify: { main: [242, 204, 143], sec: [103, 232, 249], hi: [162, 116, 238], soft: [252, 236, 204], hex: '#f2cc8f' }
 };
 const C_VIOLET = [162, 116, 238];
 const C_CYAN = [103, 232, 249];
 const C_GOLD = [242, 204, 143];
 const C_WHITE = [248, 244, 255];
 const C_MUTED = [164, 150, 188];
 const C_CORAL = [244, 128, 166];

 const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1).toFixed(3)})`;

 // ============================================================================
 // OPTICAL RENDER PRIMITIVES (Additive bloom, luminous paths, geometric shapes)
 // ============================================================================
 function glowNode(ctx, x, y, r, rgb, intensity = 1) {
  if (intensity <= 0.01 || r <= 0.2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.4);
  g.addColorStop(0, rgba(rgb, 0.56 * intensity));
  g.addColorStop(0.35, rgba(rgb, 0.22 * intensity));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 4.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = rgba(rgb, 0.92 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();

  ctx.fillStyle = rgba(C_WHITE, 0.9 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.44, 0, TAU);
  ctx.fill();
 }

 function glowStroke(ctx, drawPath, rgb, width = 1.8, alpha = 0.9) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(rgb, alpha * 0.30);
  ctx.lineWidth = width * 3.4;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(rgb, alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();
  ctx.restore();
 }

 function pulseRing(ctx, x, y, r, rgb, alpha = 0.65, width = 1.4) {
  if (alpha <= 0.01 || r <= 0.5) return;
  ctx.save();
  ctx.strokeStyle = rgba(rgb, alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
 }

 function drawPoly(ctx, x, y, r, sides, rot = 0) {
  for (let i = 0; i < sides; i++) {
   const a = rot + (i * TAU) / sides;
   const px = x + Math.cos(a) * r;
   const py = y + Math.sin(a) * r;
   if (i === 0) ctx.moveTo(px, py);
   else ctx.lineTo(px, py);
  }
  ctx.closePath();
 }

 function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
 }

 function drawCheck(ctx, x, y, s, rgb, alpha = 1) {
  glowStroke(ctx, c => {
   c.moveTo(x - s * 0.55, y + s * 0.05);
   c.lineTo(x - s * 0.12, y + s * 0.48);
   c.lineTo(x + s * 0.62, y - s * 0.44);
  }, rgb, 2.0, alpha);
 }

 function drawTag(ctx, x, y, label, rgb, alpha = 0.85, size = 10) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.font = `600 ${size}px "DM Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rgba(rgb, alpha);
  ctx.fillText(label, x, y);
  ctx.restore();
 }

 // ============================================================================
 // 34 BESPOKE CAPABILITY CHOREOGRAPHIES (100% unique per skill.id)
 // ============================================================================
 const SCENES = {

  // 1. Goal-driven execution — scattered drifts pull magnetically onto locked goal vector
  'goal-driven-execution': {
   phases: ['Ambition', 'Align', 'Outcome'],
   sr: 'Drifting ideas align magnetically onto a clear vector toward a pulsing target outcome.',
   draw(ctx, p, env, pal) {
    const gx = 432, gy = 110;
    const align = easeInOut(seg(p, 0.16, 0.64));
    const impact = easeOut(seg(p, 0.62, 0.88));
    // Target beacon
    for (let i = 3; i >= 1; i--) {
     pulseRing(ctx, gx, gy, 14 * i + Math.sin(p * TAU * 2) * 1.6, pal.main, (0.16 + impact * 0.25) / i, 1.2);
    }
    glowNode(ctx, gx, gy, 6.5 + impact * 2.5, impact > 0.25 ? C_GOLD : pal.main, (0.85 + impact * 0.25) * env);
    // Progress arc around target
    glowStroke(ctx, c => {
     c.arc(gx, gy, 34, -Math.PI / 2, -Math.PI / 2 + TAU * easeOut(seg(p, 0.25, 0.82)));
    }, C_GOLD, 2.2, 0.85 * env);

    // 7 drifting intention streams curving cleanly into the target
    for (let i = 0; i < 7; i++) {
     const y0 = 42 + i * 22.5;
     const x0 = 62 + (i % 2) * 26;
     const strayY = y0 + (i - 3) * 14 * (1 - align);
     const mx = lerp(180 + i * 8, 255, align);
     const my = lerp(strayY, gy + (i - 3) * 4 * (1 - align), align);
     const tTravel = clamp(seg(p, 0.08 + i * 0.03, 0.72 + i * 0.02));
     glowStroke(ctx, c => {
      c.moveTo(x0, y0);
      c.quadraticCurveTo(mx, my, gx, gy);
     }, i === 3 ? pal.main : pal.sec, i === 3 ? 2.0 : 1.15, (0.20 + align * 0.48) * env);

     const [px, py] = quadPt(x0, y0, mx, my, gx, gy, easeInOut(tTravel));
     glowNode(ctx, px, py, i === 3 ? 4.4 : 2.8, i === 3 ? C_GOLD : pal.main, (1 - seg(p, 0.78, 0.92) * 0.5) * env);
    }
    if (impact > 0.02) {
     pulseRing(ctx, gx, gy, 18 + impact * 58, C_GOLD, (1 - impact) * 0.75 * env, 2.0);
    }
   }
  },

  // 2. Angle agents — 4 orthogonal perspective beams illuminate hidden facets of a central prism
  'angle-agents': {
   phases: ['Question', 'Angles', 'Facets'],
   sr: 'Four orbital perspective beams scan a central prism from orthogonal angles to reveal hidden facets.',
   draw(ctx, p, env, pal) {
    const cx = 270, cy = 110;
    const rot = p * TAU * 0.45;
    const reveal = easeOut(seg(p, 0.22, 0.78));
    const agents = [
     { a: -Math.PI * 0.78, col: C_VIOLET, r: 92 },
     { a: -Math.PI * 0.22, col: C_CYAN,   r: 92 },
     { a:  Math.PI * 0.22, col: C_GOLD,   r: 92 },
     { a:  Math.PI * 0.78, col: [204, 152, 255], r: 92 }
    ];
    // Orbit ring
    ctx.save();
    ctx.setLineDash([3, 6]);
    pulseRing(ctx, cx, cy, 92, C_MUTED, 0.26 * env, 1);
    ctx.restore();

    agents.forEach((ag, i) => {
     const sweep = ag.a + Math.sin(p * TAU + i * 1.4) * 0.16;
     const ax = cx + Math.cos(sweep) * ag.r * 1.45;
     const ay = cy + Math.sin(sweep) * ag.r * 0.78;
     const beam = easeOut(seg(p, 0.10 + i * 0.13, 0.34 + i * 0.13));
     // Translucent perspective sight cone
     if (beam > 0.02) {
      const angToC = Math.atan2(cy - ay, cx - ax);
      const spread = 0.26;
      const dist = Math.hypot(cx - ax, cy - ay);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(ax, ay, 4, ax, ay, dist);
      g.addColorStop(0, rgba(ag.col, 0.34 * beam * env));
      g.addColorStop(1, rgba(ag.col, 0.0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.arc(ax, ay, dist, angToC - spread, angToC + spread);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      glowStroke(ctx, c => { c.moveTo(ax, ay); c.lineTo(cx, cy); }, ag.col, 1.2, 0.45 * beam * env);
     }
     glowNode(ctx, ax, ay, 4.5, ag.col, (0.55 + beam * 0.45) * env);
    });

    // Central multi-facet diamond prism lighting up side by side
    const pr = 34;
    const pts = [];
    for (let i = 0; i < 6; i++) {
     const a = rot + (i * TAU) / 6;
     pts.push([cx + Math.cos(a) * pr, cy + Math.sin(a) * pr]);
    }
    for (let i = 0; i < 6; i++) {
     const n = pts[(i + 1) % 6];
     const col = i % 3 === 0 ? C_VIOLET : i % 3 === 1 ? C_CYAN : C_GOLD;
     ctx.fillStyle = rgba(col, (0.07 + 0.22 * reveal) * env);
     ctx.beginPath();
     ctx.moveTo(cx, cy);
     ctx.lineTo(pts[i][0], pts[i][1]);
     ctx.lineTo(n[0], n[1]);
     ctx.closePath();
     ctx.fill();
     glowStroke(ctx, c => { c.moveTo(cx, cy); c.lineTo(pts[i][0], pts[i][1]); }, col, 1.1, (0.28 + 0.55 * reveal) * env);
    }
    glowStroke(ctx, c => drawPoly(c, cx, cy, pr, 6, rot), C_WHITE, 1.6, (0.55 + 0.4 * reveal) * env);
    glowNode(ctx, cx, cy, 4 + reveal * 2, C_WHITE, env);
   }
  },

  // 3. MCP orchestration — central hexagonal hub routing synchronized tool packets
  'mcp-orchestrator': {
   phases: ['Connect', 'Route', 'Unified'],
   sr: 'A central hexagonal hub coordinates synchronized luminous signals across five orbital tool nodes.',
   draw(ctx, p, env, pal) {
    const cx = 270, cy = 110;
    const sync = easeInOut(seg(p, 0.58, 0.86));
    const nodes = [
     { x: 108, y: 58,  col: C_CYAN,   shape: 4 },
     { x: 122, y: 164, col: C_VIOLET, shape: 3 },
     { x: 432, y: 58,  col: C_GOLD,   shape: 6 },
     { x: 418, y: 164, col: C_CYAN,   shape: 5 },
     { x: 270, y: 34,  col: C_VIOLET, shape: 0 }
    ];
    nodes.forEach((n, i) => {
     const connect = easeOut(seg(p, 0.05 + i * 0.06, 0.28 + i * 0.06));
     const midX = lerp(cx, n.x, 0.5) + (n.y < cy ? 0 : (n.x < cx ? -16 : 16));
     const midY = lerp(cy, n.y, 0.5) - 12;
     glowStroke(ctx, c => { c.moveTo(cx, cy); c.quadraticCurveTo(midX, midY, n.x, n.y); }, n.col, 1.4, (0.28 + connect * 0.45) * env);
     // Traveling pulse out & back
     const cycle = ((p * 2.2 - i * 0.14) % 1 + 1) % 1;
     const tPos = cycle < 0.5 ? cycle * 2 : (1 - cycle) * 2;
     const [px, py] = quadPt(cx, cy, midX, midY, n.x, n.y, easeInOut(tPos));
     if (connect > 0.2) glowNode(ctx, px, py, 3.2, n.col, 0.92 * env);

     // Outer tool node glyph
     ctx.fillStyle = 'rgba(18,12,31,0.92)';
     ctx.beginPath();
     if (n.shape === 0) ctx.arc(n.x, n.y, 13, 0, TAU);
     else drawPoly(ctx, n.x, n.y, 14, n.shape, -Math.PI / 2);
     ctx.fill();
     glowStroke(ctx, c => {
      if (n.shape === 0) c.arc(n.x, n.y, 13, 0, TAU);
      else drawPoly(c, n.x, n.y, 14, n.shape, -Math.PI / 2);
     }, n.col, 1.5, (0.55 + sync * 0.45) * env);
     glowNode(ctx, n.x, n.y, 2.8, n.col, (0.7 + sync * 0.3) * env);
    });

    // Unified harmonic ring at peak
    if (sync > 0.02) {
     pulseRing(ctx, cx, cy, 42 + sync * 14, C_CYAN, sync * 0.55 * env, 1.6);
    }
    // Central hexagonal conductor
    ctx.fillStyle = 'rgba(20,13,35,0.96)';
    ctx.beginPath();
    drawPoly(ctx, cx, cy, 24, 6, p * 0.5);
    ctx.fill();
    glowStroke(ctx, c => drawPoly(c, cx, cy, 24, 6, p * 0.5), pal.main, 2.1, env);
    glowNode(ctx, cx, cy, 5.5 + sync * 2, C_WHITE, env);
   }
  },

  // 4. Chain of verification — answer splits into 3 claims matched against evidence below
  'chain-of-verification': {
   phases: ['Claims', 'Proof', 'Verified'],
   sr: 'An answer splits into three atomic claims checked against evidence anchors below.',
   draw(ctx, p, env) {
    const split = easeInOut(seg(p, 0.08, 0.34));
    const lock = easeOut(seg(p, 0.66, 0.88));
    const cols = [150, 270, 390];
    const topY = 66, botY = 160;

    // Connecting horizontal chain bar
    glowStroke(ctx, c => { c.moveTo(cols[0], topY); c.lineTo(cols[2], topY); }, C_GOLD, 1.3, (0.25 + lock * 0.65) * env);

    cols.forEach((x, i) => {
     const cx = lerp(270, x, split);
     const checkT = easeOut(seg(p, 0.34 + i * 0.11, 0.54 + i * 0.11));
     // Evidence anchor below
     ctx.fillStyle = 'rgba(20,14,32,0.92)';
     ctx.beginPath();
     roundRectPath(ctx, x - 24, botY - 13, 48, 26, 6);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x - 24, botY - 13, 48, 26, 6), C_CYAN, 1.3, (0.35 + checkT * 0.6) * env);
     // Mini evidence bars inside anchor
     glowStroke(ctx, c => {
      c.moveTo(x - 13, botY - 3); c.lineTo(x + 13, botY - 3);
      c.moveTo(x - 13, botY + 4); c.lineTo(x + 6, botY + 4);
     }, C_CYAN, 1.2, (0.35 + checkT * 0.55) * env);

     // Vertical inspection beam
     if (checkT > 0.02) {
      const beamY = lerp(topY + 18, botY - 13, checkT);
      glowStroke(ctx, c => { c.moveTo(cx, topY + 18); c.lineTo(cx, beamY); }, C_GOLD, 1.6, 0.8 * env);
      glowNode(ctx, cx, beamY, 3.0, C_GOLD, (1 - lock * 0.4) * env);
     }

     // Claim node above
     const ok = checkT > 0.85;
     ctx.fillStyle = 'rgba(22,15,34,0.96)';
     ctx.beginPath();
     ctx.arc(cx, topY, 18, 0, TAU);
     ctx.fill();
     glowStroke(ctx, c => c.arc(cx, topY, 18, 0, TAU), ok ? C_GOLD : C_VIOLET, 1.8, (0.55 + split * 0.45) * env);
     if (ok) {
      drawCheck(ctx, cx, topY, 11, C_GOLD, easeOut(seg(p, 0.52 + i * 0.10, 0.66 + i * 0.10)) * env);
     } else {
      glowNode(ctx, cx, topY, 3.5, C_VIOLET, 0.85 * env);
     }
    });
    if (lock > 0.05) {
     pulseRing(ctx, 270, topY, 22 + lock * 42, C_GOLD, (1 - lock) * 0.65 * env, 1.8);
    }
   }
  },

  // 5. Spec before build — drafting blueprint frame locks first, then system builds inside
  'spec-before-build': {
   phases: ['Bounds', 'Lock', 'Build'],
   sr: 'Architectural drafting boundaries lock cleanly in place before internal system modules materialize inside.',
   draw(ctx, p, env) {
    const drawFrame = easeInOut(seg(p, 0.06, 0.38));
    const lock = easeOut(seg(p, 0.36, 0.50));
    const build = easeOut(seg(p, 0.48, 0.84));
    const bx = 135, by = 44, bw = 270, bh = 132;

    // Animated drafting perimeter (traces around all 4 sides cleanly)
    const perim = (bw + bh) * 2;
    const len = perim * drawFrame;
    glowStroke(ctx, c => {
     c.moveTo(bx, by);
     let rem = len;
     const s1 = Math.min(rem, bw); c.lineTo(bx + s1, by); rem -= s1;
     if (rem > 0) { const s2 = Math.min(rem, bh); c.lineTo(bx + bw, by + s2); rem -= s2; }
     if (rem > 0) { const s3 = Math.min(rem, bw); c.lineTo(bx + bw - s3, by + bh); rem -= s3; }
     if (rem > 0) { const s4 = Math.min(rem, bh); c.lineTo(bx, by + bh - s4); }
    }, lock > 0.5 ? C_CYAN : C_VIOLET, 1.8, 0.9 * env);

    // Corner tolerance brackets
    const corners = [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx + bw, by + bh, -1, -1], [bx, by + bh, 1, -1]];
    corners.forEach(([x, y, dx, dy]) => {
     glowStroke(ctx, c => {
      c.moveTo(x - dx * 8, y); c.lineTo(x + dx * 12, y);
      c.moveTo(x, y - dy * 8); c.lineTo(x, y + dy * 12);
     }, C_GOLD, 1.4, lock * 0.85 * env);
     if (lock > 0.2) glowNode(ctx, x, y, 2.5, C_GOLD, lock * env);
    });

    // Internal modular architecture materializing strictly inside locked bounds
    if (build > 0.01) {
     const mods = [
      { x: bx + 20, y: by + 22, w: 68, h: 88, col: C_VIOLET, d: 0 },
      { x: bx + 102, y: by + 22, w: 72, h: 38, col: C_CYAN, d: 0.14 },
      { x: bx + 102, y: by + 72, w: 72, h: 38, col: C_CYAN, d: 0.24 },
      { x: bx + 188, y: by + 22, w: 62, h: 88, col: C_GOLD, d: 0.36 }
     ];
     mods.forEach(m => {
      const mt = easeOut(seg(build, m.d, m.d + 0.55));
      if (mt <= 0.01) return;
      ctx.fillStyle = rgba(m.col, 0.14 * mt * env);
      ctx.beginPath();
      roundRectPath(ctx, m.x, m.y + (1 - mt) * 10, m.w, m.h * mt, 6);
      ctx.fill();
      glowStroke(ctx, c => roundRectPath(c, m.x, m.y + (1 - mt) * 10, m.w, m.h * mt, 6), m.col, 1.4, 0.85 * mt * env);
     });
     // Internal connectors
     const conn = easeOut(seg(build, 0.55, 0.95));
     if (conn > 0.02) {
      glowStroke(ctx, c => {
       c.moveTo(bx + 88, by + 42); c.lineTo(bx + 102, by + 42);
       c.moveTo(bx + 88, by + 91); c.lineTo(bx + 102, by + 91);
       c.moveTo(bx + 174, by + 42); c.lineTo(bx + 188, by + 42);
       c.moveTo(bx + 174, by + 91); c.lineTo(bx + 188, by + 91);
      }, C_WHITE, 1.4, conn * 0.85 * env);
     }
    }
   }
  },

  // 6. Subagent fanout — single root splits into 4 parallel runners then merges cleanly
  'subagent-fanout': {
   phases: ['Split', 'Parallel', 'Merge'],
   sr: 'One task splits into four parallel agent lanes running independently before merging into a unified result.',
   draw(ctx, p, env) {
    const sx = 78, ex = 462, cy = 110;
    const lanes = [-64, -22, 22, 64];
    const open = easeOut(seg(p, 0.06, 0.30));
    const run = seg(p, 0.14, 0.78);
    const merge = easeOut(seg(p, 0.72, 0.90));

    lanes.forEach((dy, i) => {
     const ly = cy + dy;
     const col = i % 2 === 0 ? C_CYAN : C_VIOLET;
     glowStroke(ctx, c => {
      c.moveTo(sx, cy);
      c.bezierCurveTo(sx + 68, cy, sx + 56, ly, sx + 105, ly);
      c.lineTo(ex - 105, ly);
      c.bezierCurveTo(ex - 56, ly, ex - 68, cy, ex, cy);
     }, col, 1.4, (0.24 + open * 0.45) * env);

     // Independent runner with subtle staggered speed along lane
     const lt = clamp((run - i * 0.03) / 0.88);
     if (lt > 0 && lt < 1) {
      let rx, ry;
      if (lt < 0.26) {
       const u = easeInOut(lt / 0.26);
       rx = lerp(sx, sx + 105, u);
       ry = lerp(cy, ly, ease(u));
      } else if (lt < 0.74) {
       const u = (lt - 0.26) / 0.48;
       rx = lerp(sx + 105, ex - 105, u);
       ry = ly;
      } else {
       const u = easeInOut((lt - 0.74) / 0.26);
       rx = lerp(ex - 105, ex, u);
       ry = lerp(ly, cy, ease(u));
      }
      // Luminous tail
      glowStroke(ctx, c => { c.moveTo(Math.max(sx, rx - 24), ry); c.lineTo(rx, ry); }, col, 2.2, 0.65 * env);
      glowNode(ctx, rx, ry, 4.2, col, env);
     }
    });

    // Source prism left
    glowStroke(ctx, c => drawPoly(c, sx, cy, 14, 4, 0), C_CYAN, 1.8, env);
    glowNode(ctx, sx, cy, 4.5, C_CYAN, env);
    // Synthesized prism right
    glowStroke(ctx, c => drawPoly(c, ex, cy, 14 + merge * 5, 6, merge * 0.5), C_GOLD, 1.9, (0.35 + merge * 0.65) * env);
    glowNode(ctx, ex, cy, 4.5 + merge * 3, C_GOLD, (0.4 + merge * 0.65) * env);
    if (merge > 0.04) pulseRing(ctx, ex, cy, 18 + merge * 36, C_GOLD, (1 - merge) * 0.7 * env, 1.8);
   }
  },

  // 7. Grounded synthesis — 4 anchored sources weave continuously into a traceable crest
  'source-grounded-synthesis': {
   phases: ['Sources', 'Weave', 'Trace'],
   sr: 'Four grounded source anchors weave luminous threads upward into one unified synthesis without severing provenance.',
   draw(ctx, p, env) {
    const anchors = [110, 215, 325, 430];
    const ay = 172, tx = 270, ty = 58;
    const weave = easeInOut(seg(p, 0.14, 0.64));
    const crest = easeOut(seg(p, 0.58, 0.88));

    // Ground rail
    glowStroke(ctx, c => { c.moveTo(76, ay); c.lineTo(464, ay); }, C_MUTED, 1.1, 0.35 * env);

    anchors.forEach((ax, i) => {
     const col = i % 2 === 0 ? C_GOLD : C_CYAN;
     const cx = lerp(ax, tx, 0.5);
     const cy = lerp(ay, ty, 0.5) - 10;
     // Persistent provenance tether
     const drawTo = clamp(weave * 1.15 - i * 0.04);
     if (drawTo > 0.01) {
      glowStroke(ctx, c => {
       c.moveTo(ax, ay);
       const steps = 20;
       for (let s = 1; s <= steps; s++) {
        const u = (s / steps) * drawTo;
        const [px, py] = quadPt(ax, ay, cx, cy, tx, ty, u);
        c.lineTo(px, py);
       }
      }, col, 1.6, (0.55 + crest * 0.35) * env);
      // Flowing provenance bead
      const bt = ((p * 1.6 + i * 0.25) % 1);
      const [bx, by] = quadPt(ax, ay, cx, cy, tx, ty, bt * drawTo);
      glowNode(ctx, bx, by, 2.8, col, 0.85 * env);
     }
     // Anchored source block
     ctx.fillStyle = 'rgba(20,14,32,0.95)';
     ctx.beginPath();
     roundRectPath(ctx, ax - 18, ay - 10, 36, 20, 5);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, ax - 18, ay - 10, 36, 20, 5), col, 1.5, env);
     glowNode(ctx, ax, ay, 2.5, col, env);
    });

    // Synthesized crest above
    ctx.fillStyle = 'rgba(22,16,35,0.95)';
    ctx.beginPath();
    drawPoly(ctx, tx, ty, 20 + crest * 4, 6, Math.PI / 6);
    ctx.fill();
    glowStroke(ctx, c => drawPoly(c, tx, ty, 20 + crest * 4, 6, Math.PI / 6), C_GOLD, 2.0, (0.35 + crest * 0.65) * env);
    glowNode(ctx, tx, ty, 5 + crest * 2, C_WHITE, (0.4 + crest * 0.6) * env);
   }
  },

  // 8. Decision card — 3 options reveal weighed trade-offs before highlighting the clear choice
  'decision-card': {
   phases: ['Options', 'Weigh', 'Choose'],
   sr: 'Three candidate options lay out side-by-side trade-off meters before illuminating the deliberate decision.',
   draw(ctx, p, env) {
    const enter = easeOut(seg(p, 0.05, 0.28));
    const weigh = easeInOut(seg(p, 0.26, 0.62));
    const pick = easeOut(seg(p, 0.62, 0.85));
    const cards = [
     { x: 78,  w: 112, gain: 0.56, risk: 0.68, chosen: false },
     { x: 214, w: 112, gain: 0.88, risk: 0.26, chosen: true },
     { x: 350, w: 112, gain: 0.72, risk: 0.62, chosen: false }
    ];
    cards.forEach((cd, i) => {
     const lift = cd.chosen ? -8 * pick : 4 * pick;
     const y = 44 + (1 - enter) * 18 + lift;
     const h = 134;
     const col = cd.chosen ? (pick > 0.3 ? C_GOLD : C_VIOLET) : C_MUTED;
     const alpha = cd.chosen ? 1 : (1 - pick * 0.48);
     ctx.fillStyle = rgba(cd.chosen ? [32, 22, 54] : [19, 13, 30], 0.94 * alpha * env);
     ctx.beginPath();
     roundRectPath(ctx, cd.x, y, cd.w, h, 10);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, cd.x, y, cd.w, h, 10), col, cd.chosen ? 1.8 + pick * 0.6 : 1.1, alpha * env);

     // Header dot & bar
     glowNode(ctx, cd.x + 18, y + 20, 3.2, cd.chosen ? C_GOLD : C_VIOLET, alpha * env);
     glowStroke(ctx, c => { c.moveTo(cd.x + 30, y + 20); c.lineTo(cd.x + cd.w - 16, y + 20); }, C_WHITE, 2.2, 0.5 * alpha * env);

     // Gain meter (cyan) & trade-off meter (coral) with rounded pill caps
     const bx = cd.x + 16, bw = cd.w - 32;
     ctx.fillStyle = 'rgba(255,255,255,0.08)';
     ctx.beginPath(); roundRectPath(ctx, bx, y + 48, bw, 7, 3.5); ctx.fill();
     ctx.beginPath(); roundRectPath(ctx, bx, y + 72, bw, 7, 3.5); ctx.fill();

     if (bw * cd.gain * weigh > 2) {
      ctx.fillStyle = rgba(C_CYAN, 0.88 * alpha * env);
      ctx.beginPath(); roundRectPath(ctx, bx, y + 48, bw * cd.gain * weigh, 7, 3.5); ctx.fill();
     }
     if (bw * cd.risk * weigh > 2) {
      ctx.fillStyle = rgba(C_CORAL, 0.72 * alpha * env);
      ctx.beginPath(); roundRectPath(ctx, bx, y + 72, bw * cd.risk * weigh, 7, 3.5); ctx.fill();
     }

     if (cd.chosen && pick > 0.2) {
      drawCheck(ctx, cd.x + cd.w / 2, y + 108, 11, C_GOLD, pick * env);
     } else {
      glowStroke(ctx, c => { c.moveTo(bx, y + 108); c.lineTo(bx + bw * 0.55, y + 108); }, C_MUTED, 1.5, 0.32 * alpha * env);
     }
    });
   }
  },

  // 9. Hindsight review (anti-harking-reviewer) — locked original baseline rejects quiet drift
  'anti-harking-reviewer': {
   phases: ['Baseline', 'Hold', 'Compare'],
   sr: 'An immutable original baseline target resists hindsight drift so the true outcome delta stays visible.',
   draw(ctx, p, env) {
    const lock = easeOut(seg(p, 0.05, 0.24));
    const outcome = easeOut(seg(p, 0.24, 0.52));
    // Attempt to nudge baseline up toward outcome, then spring cleanly back to locked truth
    const nudge = Math.sin(seg(p, 0.44, 0.68) * Math.PI) * 14 * (1 - seg(p, 0.58, 0.72));
    const snap = easeOut(seg(p, 0.64, 0.86));
    const baseY = 128;
    const actualY = 74;

    // Immutable locked baseline rail
    glowStroke(ctx, c => { c.moveTo(80, baseY); c.lineTo(460, baseY); }, C_GOLD, 2.0, lock * env);
    // Lock diamond pin on left
    ctx.fillStyle = 'rgba(24,16,34,0.96)';
    ctx.beginPath();
    drawPoly(ctx, 108, baseY, 13, 4, 0);
    ctx.fill();
    glowStroke(ctx, c => drawPoly(c, 108, baseY, 13, 4, 0), C_GOLD, 1.8, lock * env);
    glowNode(ctx, 108, baseY, 3.8, C_GOLD, lock * env);

    // Ghost attempted rewrite line that gets rejected
    if (nudge > 0.5) {
     ctx.save();
     ctx.setLineDash([4, 5]);
     glowStroke(ctx, c => { c.moveTo(140, baseY - nudge); c.lineTo(440, baseY - nudge); }, C_CORAL, 1.3, 0.65 * env);
     ctx.restore();
    }

    // Outcome wave arriving on right
    if (outcome > 0.02) {
     glowStroke(ctx, c => {
      for (let i = 0; i <= 36; i++) {
       const u = i / 36;
       const x = lerp(160, 440, u * outcome);
       const y = lerp(baseY, actualY, easeInOut(u)) + Math.sin(u * Math.PI * 3) * 5;
       if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
     }, C_CYAN, 2.0, 0.9 * env);
     const ex = lerp(160, 440, outcome);
     const ey = lerp(baseY, actualY, easeInOut(outcome));
     glowNode(ctx, ex, ey, 4.5, C_CYAN, env);
    }

    // Honest vertical delta caliper between locked baseline and actual outcome
    if (snap > 0.04) {
     const dx = 376;
     glowStroke(ctx, c => {
      c.moveTo(dx, baseY); c.lineTo(dx, lerp(baseY, actualY, snap));
      c.moveTo(dx - 9, baseY); c.lineTo(dx + 9, baseY);
      c.moveTo(dx - 9, actualY); c.lineTo(dx + 9, actualY);
     }, C_WHITE, 1.6, snap * 0.9 * env);
     glowNode(ctx, dx, (baseY + actualY) / 2, 3.6, C_GOLD, snap * env);
     pulseRing(ctx, 108, baseY, 15 + snap * 24, C_GOLD, (1 - snap) * 0.7 * env, 1.6);
    }
   }
  },

  // 10. Choose a skill — compass needle scans arc of 7 skill glyphs and locks best fit
  'choose': {
   phases: ['Sense', 'Scan', 'Lock'],
   sr: 'A resonant compass needle sweeps across seven candidate skills and locks onto the best starting point.',
   draw(ctx, p, env) {
    const cx = 270, cy = 172, rad = 116;
    const count = 7;
    const targetIdx = 4;
    // Sweep needle across arc before settling on targetIdx
    const scanT = seg(p, 0.10, 0.62);
    const lock = easeOut(seg(p, 0.60, 0.84));
    const angles = [];
    for (let i = 0; i < count; i++) angles.push(lerp(-Math.PI * 0.86, -Math.PI * 0.14, i / (count - 1)));
    const activeAngle = lerp(
     lerp(angles[0], angles[count - 1], easeInOut(clamp(scanT * 1.15))),
     angles[targetIdx],
     easeInOut(seg(p, 0.48, 0.70))
    );

    // Subtle arc rail
    glowStroke(ctx, c => c.arc(cx, cy, rad, -Math.PI * 0.88, -Math.PI * 0.12), C_VIOLET, 1.2, 0.35 * env);

    // 7 candidate skill nodes on the arc
    angles.forEach((a, i) => {
     const nx = cx + Math.cos(a) * rad;
     const ny = cy + Math.sin(a) * rad;
     const dist = Math.abs(activeAngle - a);
     const prox = clamp(1 - dist * 5.2);
     const isTarget = i === targetIdx && lock > 0.35;
     const col = isTarget ? C_GOLD : (prox > 0.3 ? C_CYAN : C_VIOLET);
     const nr = isTarget ? 12 + lock * 3 : 8 + prox * 3;
     ctx.fillStyle = 'rgba(18,12,30,0.94)';
     ctx.beginPath();
     drawPoly(ctx, nx, ny, nr, 4 + (i % 3), a);
     ctx.fill();
     glowStroke(ctx, c => drawPoly(c, nx, ny, nr, 4 + (i % 3), a), col, isTarget ? 2.0 : 1.3, (0.35 + prox * 0.65) * env);
     glowNode(ctx, nx, ny, isTarget ? 4.2 : 2.2 + prox * 1.4, col, (0.45 + prox * 0.55) * env);
     if (isTarget) pulseRing(ctx, nx, ny, 16 + lock * 22, C_GOLD, (1 - lock) * 0.8 * env, 1.8);
    });

    // Compass needle
    const tipX = cx + Math.cos(activeAngle) * (rad - 20);
    const tipY = cy + Math.sin(activeAngle) * (rad - 20);
    glowStroke(ctx, c => { c.moveTo(cx, cy); c.lineTo(tipX, tipY); }, lock > 0.4 ? C_GOLD : C_CYAN, 2.1, env);
    glowNode(ctx, cx, cy, 6.5, C_VIOLET, env);
    glowNode(ctx, tipX, tipY, 3.6, lock > 0.4 ? C_GOLD : C_CYAN, env);
   }
  },

  // 11. Environment setup (claude-environment-config) — modular scaffolding snaps into clean frame
  'claude-environment-config': {
   phases: ['Gather', 'Snap', 'Ready'],
   sr: 'Modular workspace panels glide into calibrated snap-fit alignment around a ready core.',
   draw(ctx, p, env) {
    const cx = 270, cy = 110;
    const ready = easeOut(seg(p, 0.62, 0.88));
    const pieces = [
     { dx: -130, dy: -46, tx: -84, ty: -44, w: 72, h: 36, col: C_CYAN },
     { dx:  130, dy: -46, tx:  12, ty: -44, w: 72, h: 36, col: C_VIOLET },
     { dx: -130, dy:  46, tx: -84, ty:   8, w: 72, h: 36, col: C_VIOLET },
     { dx:  130, dy:  46, tx:  12, ty:   8, w: 72, h: 36, col: C_CYAN }
    ];
    // Outer calibrated perimeter
    glowStroke(ctx, c => roundRectPath(c, cx - 102, cy - 58, 204, 116, 12), ready > 0.2 ? C_CYAN : C_MUTED, 1.4, (0.25 + ready * 0.65) * env);

    pieces.forEach((m, i) => {
     const t = spring(seg(p, 0.10 + i * 0.07, 0.56 + i * 0.05));
     const x = cx + lerp(m.dx, m.tx, t);
     const y = cy + lerp(m.dy, m.ty, t);
     ctx.fillStyle = rgba(m.col, (0.09 + ready * 0.09) * env);
     ctx.beginPath();
     roundRectPath(ctx, x, y, m.w, m.h, 7);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x, y, m.w, m.h, 7), m.col, 1.5, (0.55 + ready * 0.45) * env);
     glowNode(ctx, x + 12, y + m.h / 2, 2.6, ready > 0.4 ? C_GOLD : m.col, env);
    });

    // Central calibrated core glow
    glowNode(ctx, cx, cy, 5 + ready * 3, ready > 0.3 ? C_GOLD : C_CYAN, (0.4 + ready * 0.6) * env);
    if (ready > 0.04) pulseRing(ctx, cx, cy, 20 + ready * 56, C_CYAN, (1 - ready) * 0.65 * env, 1.8);
   }
  },

  // 12. Task offload (codex-offload) — bounded capsule glides to specialist worker and returns result
  'codex-offload': {
   phases: ['Bound', 'Delegate', 'Return'],
   sr: 'A bounded task capsule detaches from the main core, runs inside a specialist worker, and returns verified.',
   draw(ctx, p, env) {
    const lx = 122, rx = 418, cy = 110;
    const send = easeInOut(seg(p, 0.12, 0.44));
    const work = seg(p, 0.42, 0.66);
    const ret = easeInOut(seg(p, 0.66, 0.88));

    // Clean bridge rails (top out, bottom return)
    glowStroke(ctx, c => { c.moveTo(lx + 42, cy - 18); c.lineTo(rx - 44, cy - 18); }, C_CYAN, 1.3, 0.42 * env);
    glowStroke(ctx, c => { c.moveTo(rx - 44, cy + 18); c.lineTo(lx + 42, cy + 18); }, C_GOLD, 1.3, (0.20 + ret * 0.6) * env);

    // Main core on left (stays light & serene)
    pulseRing(ctx, lx, cy, 34, C_VIOLET, 0.55 * env, 1.6);
    pulseRing(ctx, lx, cy, 22, C_CYAN, 0.35 * env, 1.1);
    glowNode(ctx, lx, cy, 6, C_VIOLET, env);

    // Specialist worker chamber on right
    ctx.fillStyle = 'rgba(18,14,32,0.92)';
    ctx.beginPath();
    roundRectPath(ctx, rx - 38, cy - 34, 76, 68, 12);
    ctx.fill();
    glowStroke(ctx, c => roundRectPath(c, rx - 38, cy - 34, 76, 68, 12), work > 0 && work < 1 ? C_GOLD : C_CYAN, 1.7, env);
    // Spinning internal gear arc while executing
    if (work > 0.02) {
     glowStroke(ctx, c => c.arc(rx, cy, 18, work * TAU * 2, work * TAU * 2 + Math.PI * 1.25), C_GOLD, 2.2, (1 - ret * 0.6) * env);
    }

    // Outbound bounded capsule
    if (p < 0.48) {
     const cx = lerp(lx + 38, rx - 40, send);
     ctx.fillStyle = 'rgba(20,30,44,0.95)';
     ctx.beginPath();
     roundRectPath(ctx, cx - 16, cy - 28, 32, 20, 6);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, cx - 16, cy - 28, 32, 20, 6), C_CYAN, 1.8, env);
     glowNode(ctx, cx, cy - 18, 3, C_CYAN, env);
    }

    // Return result packet with check glow
    if (ret > 0.01) {
     const bx = lerp(rx - 40, lx + 38, ret);
     ctx.fillStyle = 'rgba(34,26,20,0.95)';
     ctx.beginPath();
     roundRectPath(ctx, bx - 16, cy + 8, 32, 20, 6);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, bx - 16, cy + 8, 32, 20, 6), C_GOLD, 1.8, env);
     drawCheck(ctx, bx, cy + 18, 7.5, C_GOLD, env);
    }
   }
  },

  // 13. Constraint discovery — probe bounces off invisible wall, illuminating the true boundary
  'constraint-discovery-loop': {
   phases: ['Probe', 'Reveal', 'Route'],
   sr: 'A probe discovers a hidden system boundary, illuminating the constraint wall so subsequent trajectories route safely over it.',
   draw(ctx, p, env) {
    const hitT = seg(p, 0.06, 0.36);
    const wallReveal = easeOut(seg(p, 0.34, 0.56));
    const safeRun = easeInOut(seg(p, 0.50, 0.90));
    const wx = 296, wallTop = 82, wallBot = 184;

    // Revealed vertical constraint boundary wall with clear upper cap
    if (wallReveal > 0.01) {
     glowStroke(ctx, c => {
      c.moveTo(wx, wallTop);
      c.lineTo(wx, wallBot);
     }, C_GOLD, 2.4, wallReveal * env);
     glowNode(ctx, wx, wallTop, 3.8, C_GOLD, wallReveal * env);
     // Subtle hatched restricted zone right of wall (strictly below wallTop)
     ctx.save();
     ctx.strokeStyle = rgba(C_GOLD, 0.14 * wallReveal * env);
     ctx.lineWidth = 1;
     for (let y = wallTop + 10; y <= wallBot - 6; y += 14) {
      ctx.beginPath();
      ctx.moveTo(wx + 4, y);
      ctx.lineTo(wx + 24, y - 8);
      ctx.stroke();
     }
     ctx.restore();
    }

    // First probe moving straight horizontally into hidden wall & sparking
    const px1 = lerp(88, wx - 12, easeOut(hitT));
    const py1 = 128;
    glowStroke(ctx, c => { c.moveTo(88, py1); c.lineTo(px1, py1); }, C_VIOLET, 1.5, (0.78 - safeRun * 0.45) * env);
    if (hitT < 1 || wallReveal < 0.7) {
     glowNode(ctx, px1, py1, 4.2, C_CORAL, (1 - safeRun * 0.7) * env);
    }
    if (wallReveal > 0.01 && wallReveal < 0.95) {
     pulseRing(ctx, wx - 8, py1, 8 + wallReveal * 30, C_GOLD, (1 - wallReveal) * 0.85 * env, 2.0);
    }

    // Second adapted trajectory routing strictly through the open upper corridor (>= 26px above wallTop)
    if (safeRun > 0.01) {
     const safePt = u => {
      if (u < 0.45) {
       const k = easeInOut(u / 0.45);
       return [lerp(88, 224, k), lerp(128, 48, k)];
      }
      const k = easeInOut((u - 0.45) / 0.55);
      return [lerp(224, 444, k), lerp(48, 52, k) - Math.sin(k * Math.PI) * 6];
     };
     glowStroke(ctx, c => {
      c.moveTo(88, 128);
      const steps = 30;
      for (let i = 1; i <= steps; i++) {
       const [x, y] = safePt((i / steps) * safeRun);
       c.lineTo(x, y);
      }
     }, C_CYAN, 2.1, env);
     const [rx, ry] = safePt(safeRun);
     glowNode(ctx, rx, ry, 4.6, C_CYAN, env);
    }
   }
  },

  // 14. Context thrift — dense noisy cloud funnels through optical lens into 5 essential gems
  'context-thrift': {
   phases: ['Noise', 'Filter', 'Core'],
   sr: 'A dense cloud of raw fragments filters through an optical aperture, keeping only five high-signal essentials.',
   draw(ctx, p, env) {
    const lensX = 278, cy = 110;
    const flow = seg(p, 0.04, 0.88);
    // Funnel aperture guides
    glowStroke(ctx, c => {
     c.moveTo(165, 34); c.quadraticCurveTo(240, 62, lensX, 82);
     c.moveTo(165, 186); c.quadraticCurveTo(240, 158, lensX, 138);
    }, C_VIOLET, 1.3, 0.42 * env);
    // Optical lens ring
    glowStroke(ctx, c => c.ellipse(lensX, cy, 8, 30, 0, 0, TAU), C_CYAN, 1.9, 0.88 * env);

    // 22 noisy specks dissolving before aperture
    for (let i = 0; i < 22; i++) {
     const x0 = 56 + hash(i * 3.1) * 145;
     const y0 = 36 + hash(i * 7.7) * 148;
     const t = clamp(flow * 1.15 - hash(i * 5.2) * 0.25);
     const x = lerp(x0, lensX - 18, easeOut(t));
     const y = lerp(y0, cy + (y0 - cy) * 0.35, easeOut(t));
     const fade = (1 - seg(t, 0.45, 0.92)) * 0.55;
     if (fade > 0.02) glowNode(ctx, x, y, 2.1, C_MUTED, fade * env);
    }

    // 5 bright high-signal essentials passing through cleanly and locking neatly
    for (let i = 0; i < 5; i++) {
     const x0 = 76 + i * 22;
     const y0 = 52 + i * 29;
     const targetX = 336 + i * 32;
     const targetY = cy;
     const t = easeInOut(seg(p, 0.10 + i * 0.05, 0.72 + i * 0.04));
     const x = lerp(x0, targetX, t);
     const y = t < 0.5
      ? lerp(y0, cy, easeInOut(t * 2))
      : targetY;
     glowNode(ctx, x, y, 4.4, i === 2 ? C_GOLD : C_CYAN, env);
    }
    // Compact gem tray right
    const pack = easeOut(seg(p, 0.62, 0.86));
    if (pack > 0.02) {
     glowStroke(ctx, c => roundRectPath(c, 316, cy - 18, 168, 36, 18), C_CYAN, 1.5, pack * 0.8 * env);
    }
   }
  },

  // 15. Calibrated inference (controlled-gap-fill-inference) — dotted inference span between solid anchors
  'controlled-gap-fill-inference': {
   phases: ['Anchors', 'Bridge', 'Marked'],
   sr: 'Two solid knowledge anchors connect across an open gap via a distinctly dashed calibrated inference bridge.',
   draw(ctx, p, env) {
    const cy = 118;
    const bridge = easeInOut(seg(p, 0.18, 0.62));
    const band = easeOut(seg(p, 0.58, 0.86));

    // Left & Right solid verified islands
    [[118, C_CYAN], [422, C_CYAN]].forEach(([x, col]) => {
     ctx.fillStyle = rgba(col, 0.16 * env);
     ctx.beginPath();
     roundRectPath(ctx, x - 54, cy - 28, 108, 56, 12);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x - 54, cy - 28, 108, 56, 12), col, 2.0, env);
     glowNode(ctx, x, cy, 4.8, col, env);
    });

    // Translucent uncertainty confidence envelope over the bridge
    if (band > 0.02) {
     ctx.fillStyle = rgba(C_VIOLET, 0.14 * band * env);
     ctx.beginPath();
     ctx.moveTo(174, cy);
     ctx.quadraticCurveTo(270, cy - 54, 366, cy);
     ctx.quadraticCurveTo(270, cy - 14, 174, cy);
     ctx.closePath();
     ctx.fill();
    }

    // Explicitly dashed inference arc across the gap (never pretending solid ground)
    if (bridge > 0.01) {
     ctx.save();
     ctx.setLineDash([6, 6]);
     glowStroke(ctx, c => {
      c.moveTo(174, cy);
      const steps = 24;
      for (let i = 1; i <= steps; i++) {
       const u = (i / steps) * bridge;
       const [px, py] = quadPt(174, cy, 270, cy - 42, 366, cy, u);
       c.lineTo(px, py);
      }
     }, C_GOLD, 2.0, 0.92 * env);
     ctx.restore();
     const [bx, by] = quadPt(174, cy, 270, cy - 42, 366, cy, bridge);
     glowNode(ctx, bx, by, 4.0, C_GOLD, env);
    }
   }
  },

  // 16. Resolve a deadlock (debate-deadlock-resolver) — head-on clash reframes upward to third plane
  'debate-deadlock-resolver': {
   phases: ['Clash', 'Reframe', 'New path'],
   sr: 'Two opposing vectors locked in head-on stalemate elevate onto a higher reframed plane where both converge.',
   draw(ctx, p, env) {
    const cx = 270, baseY = 148, topY = 58;
    const clash = seg(p, 0.05, 0.34);
    const reframe = easeInOut(seg(p, 0.34, 0.72));
    const resolve = easeOut(seg(p, 0.68, 0.90));
    const jitter = clash > 0.5 && reframe < 0.35 ? Math.sin(p * 85) * 3.5 * (1 - reframe * 2.5) : 0;

    // Opposing vectors on lower plane
    const lx = lerp(90, cx - 14, easeOut(clash)) + jitter;
    const rx = lerp(450, cx + 14, easeOut(clash)) - jitter;
    glowStroke(ctx, c => { c.moveTo(86, baseY); c.lineTo(lx, baseY); }, C_VIOLET, 2.0, (0.9 - reframe * 0.5) * env);
    glowStroke(ctx, c => { c.moveTo(454, baseY); c.lineTo(rx, baseY); }, C_CORAL, 2.0, (0.9 - reframe * 0.5) * env);

    // Clash sparks
    if (clash > 0.6 && reframe < 0.5) {
     pulseRing(ctx, cx, baseY, 6 + (1 - reframe) * 14, C_CORAL, 0.6 * (1 - reframe) * env, 1.5);
    }

    // Elevated synthesis arcs climbing smoothly from both sides to new plane
    if (reframe > 0.02) {
     glowStroke(ctx, c => {
      c.moveTo(86, baseY);
      const steps = 20;
      for (let i = 1; i <= steps; i++) {
       const u = (i / steps) * reframe;
       const [px, py] = quadPt(86, baseY, 175, topY + 6, cx, topY, u);
       c.lineTo(px, py);
      }
     }, C_CYAN, 2.1, env);
     glowStroke(ctx, c => {
      c.moveTo(454, baseY);
      const steps = 20;
      for (let i = 1; i <= steps; i++) {
       const u = (i / steps) * reframe;
       const [px, py] = quadPt(454, baseY, 365, topY + 6, cx, topY, u);
       c.lineTo(px, py);
      }
     }, C_GOLD, 2.1, env);

     const [p1x, p1y] = quadPt(86, baseY, 175, topY + 6, cx, topY, reframe);
     const [p2x, p2y] = quadPt(454, baseY, 365, topY + 6, cx, topY, reframe);
     glowNode(ctx, p1x, p1y, 4.0, C_CYAN, env);
     glowNode(ctx, p2x, p2y, 4.0, C_GOLD, env);
    }

    // Elevated synthesis diamond
    if (resolve > 0.02) {
     glowStroke(ctx, c => drawPoly(c, cx, topY, 16 + resolve * 4, 4, 0), C_WHITE, 1.8, resolve * env);
     glowNode(ctx, cx, topY, 5.5, C_GOLD, resolve * env);
     pulseRing(ctx, cx, topY, 18 + resolve * 34, C_CYAN, (1 - resolve) * 0.7 * env, 1.6);
    }
   }
  },

  // 17. Dual-agent debate — thesis & counter-argument exchange waves refining a rough core into symmetry
  'dual-agent-debate': {
   phases: ['Thesis', 'Critique', 'Refined'],
   sr: 'Two opposing resonators exchange alternating waves that smooth a rough proposal into a balanced core.',
   draw(ctx, p, env) {
    const lx = 104, rx = 436, cx = 270, cy = 110;
    const refine = easeInOut(seg(p, 0.14, 0.84));
    // Left (Violet) & Right (Cyan) agent resonators
    [[lx, C_VIOLET], [rx, C_CYAN]].forEach(([x, col], i) => {
     pulseRing(ctx, x, cy, 24, col, 0.45 * env, 1.4);
     glowNode(ctx, x, cy, 6.2, col, env);
     // Alternating wave pulses toward center
     const w1 = ((p * 2.4 + i * 0.5) % 1);
     const wx = lerp(x, cx, easeInOut(w1));
     const wy = cy + Math.sin(w1 * Math.PI) * (i === 0 ? -36 : 36);
     glowStroke(ctx, c => {
      c.moveTo(x, cy);
      c.quadraticCurveTo((x + cx) / 2, cy + (i === 0 ? -48 : 48), cx, cy);
     }, col, 1.2, 0.34 * env);
     glowNode(ctx, wx, wy, 3.6, col, Math.sin(w1 * Math.PI) * env);
    });

    // Central morphing core: starts jagged/irregular (refine=0) -> smooth crystal circle/octagon (refine=1)
    const pts = 24;
    const baseR = 30;
    ctx.fillStyle = rgba(C_VIOLET, (0.12 + refine * 0.12) * env);
    glowStroke(ctx, c => {
     for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * TAU + p * 0.6;
      const roughness = (1 - refine) * (Math.sin(a * 5 + 1.2) * 8 + Math.cos(a * 3) * 5);
      const r = baseR + roughness;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
     }
     c.closePath();
    }, refine > 0.65 ? C_GOLD : C_WHITE, 2.0, env);
    ctx.fill();
    glowNode(ctx, cx, cy, 4 + refine * 3, refine > 0.65 ? C_GOLD : C_CYAN, env);
   }
  },

  // 18. Skill sequencing (dynamic-skill-sequencer) — scattered nodes snap into ordered chain & execute
  'dynamic-skill-sequencer': {
   phases: ['Scatter', 'Order', 'Execute'],
   sr: 'Five unordered skill nodes resolve dependencies into a clean sequence before an electric impulse runs through.',
   draw(ctx, p, env) {
    const order = spring(seg(p, 0.12, 0.56));
    const run = easeInOut(seg(p, 0.56, 0.90));
    const scattered = [
     [312, 54], [128, 162], [418, 152], [186, 56], [362, 118]
    ];
    const ordered = [
     [96, 110], [183, 110], [270, 110], [357, 110], [444, 110]
    ];
    const pos = scattered.map((s, i) => [lerp(s[0], ordered[i][0], order), lerp(s[1], ordered[i][1], order)]);

    // Dependency links
    for (let i = 0; i < 4; i++) {
     const active = run * 4 >= i;
     glowStroke(ctx, c => { c.moveTo(pos[i][0], pos[i][1]); c.lineTo(pos[i + 1][0], pos[i + 1][1]); }, active ? C_CYAN : C_VIOLET, active ? 2.0 : 1.1, (0.28 + order * 0.55) * env);
    }

    // Skill tiles 1..5
    pos.forEach(([x, y], i) => {
     const lit = run > 0 && run * 4.2 >= i;
     const col = lit ? C_GOLD : C_CYAN;
     ctx.fillStyle = 'rgba(18,12,30,0.95)';
     ctx.beginPath();
     roundRectPath(ctx, x - 18, y - 18, 36, 36, 9);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x - 18, y - 18, 36, 36, 9), col, lit ? 2.0 : 1.4, env);
     drawTag(ctx, x, y + 0.5, String(i + 1), lit ? C_GOLD : C_WHITE, 0.9 * env, 12);
    });

    // Impulse bead riding the ordered chain
    if (run > 0.01) {
     const rx = lerp(ordered[0][0], ordered[4][0], run);
     glowNode(ctx, rx, 110, 5.2, C_GOLD, env);
    }
   }
  },

  // 19. Enhancement engine — optical scanner locks weakest leverage bar and elevates silhouette
  'enhancement-engine': {
   phases: ['Scan', 'Focus', 'Elevate'],
   sr: 'An optical scanner locates the highest-leverage weak point in a system profile and lifts it into peak harmony.',
   draw(ctx, p, env) {
    const scan = easeInOut(seg(p, 0.06, 0.42));
    const lift = spring(seg(p, 0.42, 0.80));
    const bars = [0.64, 0.72, 0.34, 0.76, 0.68, 0.80];
    const target = 2;
    const baseY = 174, maxH = 112;
    const xs = bars.map((_, i) => 112 + i * 63);
    const scanX = lerp(90, xs[target], scan);

    // Baseline
    glowStroke(ctx, c => { c.moveTo(80, baseY); c.lineTo(460, baseY); }, C_MUTED, 1.1, 0.35 * env);

    bars.forEach((v, i) => {
     const val = i === target ? lerp(v, 0.90, lift) : v;
     const h = val * maxH;
     const x = xs[i];
     const isTarget = i === target;
     const col = isTarget ? (lift > 0.2 ? C_GOLD : C_CORAL) : C_CYAN;
     ctx.fillStyle = rgba(col, (isTarget ? 0.24 : 0.14) * env);
     ctx.beginPath();
     roundRectPath(ctx, x - 16, baseY - h, 32, h, 6);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x - 16, baseY - h, 32, h, 6), col, isTarget ? 2.0 : 1.3, env);
     glowNode(ctx, x, baseY - h, isTarget ? 4.5 : 2.6, col, env);
    });

    // Scanner beam homing onto target bar
    const lockFade = 1 - seg(p, 0.78, 0.92);
    if (lockFade > 0.02) {
     glowStroke(ctx, c => { c.moveTo(scanX, 38); c.lineTo(scanX, baseY); }, C_CYAN, 1.5, 0.65 * lockFade * env);
     pulseRing(ctx, xs[target], baseY - lerp(bars[target], 0.90, lift) * maxH, 12 + lift * 18, C_GOLD, (1 - lift * 0.7) * env, 1.6);
    }
   }
  },

  // 20. Evaluate and improve (evaluator-optimizer) — feedback loop closes gap to benchmark curve
  'evaluator-optimizer': {
   phases: ['Measure', 'Feedback', 'Improve'],
   sr: 'An initial output curve is measured against a benchmark, fed through an evaluation loop, and refined onto target.',
   draw(ctx, p, env) {
    const pass1 = easeInOut(seg(p, 0.06, 0.36));
    const loop = easeInOut(seg(p, 0.36, 0.62));
    const pass2 = easeInOut(seg(p, 0.56, 0.88));
    const targetY = x => 84 - Math.sin((x - 96) / 348 * Math.PI) * 28;
    const draftY = x => 148 - Math.sin((x - 96) / 348 * Math.PI) * 18;

    // Benchmark dashed curve
    ctx.save();
    ctx.setLineDash([5, 5]);
    glowStroke(ctx, c => {
     for (let i = 0; i <= 28; i++) {
      const x = lerp(96, 444, i / 28);
      if (i === 0) c.moveTo(x, targetY(x)); else c.lineTo(x, targetY(x));
     }
    }, C_GOLD, 1.5, 0.68 * env);
    ctx.restore();

    // Pass 1 curve (shows gap)
    glowStroke(ctx, c => {
     for (let i = 0; i <= 24; i++) {
      const x = lerp(96, 444, (i / 24) * pass1);
      if (i === 0) c.moveTo(x, draftY(x)); else c.lineTo(x, draftY(x));
     }
    }, C_VIOLET, 1.6, (0.8 - pass2 * 0.45) * env);

    // Feedback return arc underneath
    if (loop > 0.02) {
     glowStroke(ctx, c => {
      c.moveTo(444, draftY(444));
      c.bezierCurveTo(444, 198, 96, 198, 96, draftY(96));
     }, C_GOLD, 1.4, 0.45 * env);
     const fx = lerp(444, 96, loop);
     const fy = draftY(444) + Math.sin(loop * Math.PI) * 44;
     glowNode(ctx, fx, fy, 4.0, C_GOLD, (1 - pass2 * 0.7) * env);
    }

    // Pass 2 refined curve tightly hugging the benchmark
    if (pass2 > 0.01) {
     glowStroke(ctx, c => {
      for (let i = 0; i <= 28; i++) {
       const x = lerp(96, 444, (i / 28) * pass2);
       const y = targetY(x) + 3 * (1 - pass2);
       if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
     }, C_CYAN, 2.3, env);
     const ex = lerp(96, 444, pass2);
     glowNode(ctx, ex, targetY(ex), 4.8, C_GOLD, env);
    }
   }
  },

  // 21. Evidence manifest — scattered proof cards index into ledger spine with live trace lines
  'evidence-manifest-builder': {
   phases: ['Collect', 'Index', 'Trace'],
   sr: 'Scattered supporting proofs snap neatly into an indexed evidence ledger connected by fine trace threads.',
   draw(ctx, p, env) {
    const trace = easeOut(seg(p, 0.54, 0.86));
    const lx = 176, rx = 388;
    // Central ledger spine
    ctx.fillStyle = 'rgba(20,14,32,0.92)';
    ctx.beginPath();
    roundRectPath(ctx, lx - 56, 36, 112, 148, 10);
    ctx.fill();
    glowStroke(ctx, c => roundRectPath(c, lx - 56, 36, 112, 148, 10), C_GOLD, 1.6, env);

    const rows = [62, 94, 126, 158];
    const origins = [[62, 46], [56, 174], [320, 44], [336, 178]];
    rows.forEach((ry, i) => {
     const t = spring(seg(p, 0.08 + i * 0.07, 0.48 + i * 0.06));
     const px = lerp(origins[i][0], lx - 32, t);
     const py = lerp(origins[i][1], ry, t);
     glowNode(ctx, px, py, 3.6, i % 2 === 0 ? C_GOLD : C_CYAN, env);
     glowStroke(ctx, c => { c.moveTo(px + 10, py); c.lineTo(px + 68 * t, py); }, C_WHITE, 1.6, (0.35 + t * 0.55) * env);

     // Trace thread to claim badge on right
     if (trace > 0.02) {
      const cy = 110;
      const ex = lerp(lx + 56, rx - 28, trace);
      const ey = lerp(ry, cy, trace);
      glowStroke(ctx, c => {
       c.moveTo(lx + 56, ry);
       c.quadraticCurveTo(286, ry, ex, ey);
      }, C_GOLD, 1.3, 0.72 * trace * env);
     }
    });

    // Verified claim badge on right
    ctx.fillStyle = 'rgba(22,16,35,0.95)';
    ctx.beginPath();
    drawPoly(ctx, rx, 110, 26, 6, 0);
    ctx.fill();
    glowStroke(ctx, c => drawPoly(c, rx, 110, 26, 6, 0), C_GOLD, 1.8, (0.35 + trace * 0.65) * env);
    if (trace > 0.45) drawCheck(ctx, rx, 110, 12, C_GOLD, easeOut((trace - 0.45) / 0.55) * env);
   }
  },

  // 22. Pause and resume (fleet-pause-resume) — 4 parallel tracks freeze cleanly at gate then resume intact
  'fleet-pause-resume': {
   phases: ['Running', 'Pause', 'Resume'],
   sr: 'Four coordinated workflow runners pause synchronously at a checkpoint gate with state intact, then resume together.',
   draw(ctx, p, env) {
    const lanes = [56, 92, 128, 164];
    const gateX = 270;
    // Piecewise time: 0..0.34 run to gate, 0.34..0.64 held cleanly at gate, 0.64..0.94 resume smoothly
    const isPaused = p >= 0.34 && p <= 0.64;
    const gateVis = easeOut(seg(p, 0.28, 0.38)) * (1 - easeOut(seg(p, 0.60, 0.70)));
    const phase1 = easeOut(seg(p, 0.04, 0.34));
    const phase2 = easeInOut(seg(p, 0.64, 0.94));
    const resumed = p > 0.64;

    lanes.forEach((y, i) => {
     const col = i % 2 === 0 ? C_CYAN : C_VIOLET;
     glowStroke(ctx, c => { c.moveTo(74, y); c.lineTo(466, y); }, col, 1.1, 0.32 * env);
     const stopX = gateX - 18 - (i % 2) * 14;
     const rx = p < 0.34
      ? lerp(84, stopX, phase1)
      : (p <= 0.64 ? stopX : lerp(stopX, 456, phase2));
     // Subtle preserved checkpoint tick so resumed frames still show exact pause mark
     if (resumed) {
      glowStroke(ctx, c => { c.moveTo(stopX, y - 7); c.lineTo(stopX, y + 7); }, C_GOLD, 1.3, 0.45 * env);
     }
     // Progress trail
     glowStroke(ctx, c => { c.moveTo(74, y); c.lineTo(rx, y); }, col, 2.0, 0.75 * env);
     glowNode(ctx, rx, y, 4.4, isPaused ? C_GOLD : col, env);
     if (isPaused) {
      pulseRing(ctx, rx, y, 9 + Math.sin(p * 22) * 1.6, C_GOLD, 0.75 * env, 1.4);
     }
    });

    // Vertical pause checkpoint gate (leaves whisper-subtle dashed trace after lifting)
    if (gateVis > 0.01) {
     glowStroke(ctx, c => {
      c.moveTo(gateX - 4, 34); c.lineTo(gateX - 4, 186);
      c.moveTo(gateX + 4, 34); c.lineTo(gateX + 4, 186);
     }, C_GOLD, 2.0, gateVis * 0.9 * env);
    } else if (resumed) {
     ctx.save();
     ctx.setLineDash([3, 6]);
     glowStroke(ctx, c => { c.moveTo(gateX, 38); c.lineTo(gateX, 182); }, C_GOLD, 1.1, 0.24 * env);
     ctx.restore();
    }
   }
  },

  // 23. Plan mode — lookahead scout traces 3 future forks, prunes dead ends, locks ready route
  'plan-mode': {
   phases: ['Scout', 'Map', 'Route'],
   sr: 'A scout ray projects forward across three possible forks, pruning dead ends so the optimal route is clear before moving.',
   draw(ctx, p, env) {
    const sx = 92, cy = 110;
    const scout = easeInOut(seg(p, 0.08, 0.52));
    const lock = easeOut(seg(p, 0.52, 0.84));
    const branches = [
     { pts: [[sx, cy], [190, 62], [310, 50], [430, 58]], best: false },
     { pts: [[sx, cy], [196, 108], [312, 86], [442, 104]], best: true },
     { pts: [[sx, cy], [186, 158], [306, 170], [418, 166]], best: false }
    ];

    branches.forEach(br => {
     const alpha = br.best ? (0.4 + lock * 0.6) : (0.55 * (1 - lock * 0.75));
     const col = br.best ? (lock > 0.35 ? C_CYAN : C_VIOLET) : C_MUTED;
     ctx.save();
     if (!br.best || lock < 0.35) ctx.setLineDash([4, 5]);
     glowStroke(ctx, c => {
      const segs = br.pts.length - 1;
      const total = scout * segs;
      c.moveTo(br.pts[0][0], br.pts[0][1]);
      for (let i = 0; i < segs; i++) {
       const u = clamp(total - i);
       if (u <= 0) break;
       c.lineTo(lerp(br.pts[i][0], br.pts[i + 1][0], u), lerp(br.pts[i][1], br.pts[i + 1][1], u));
      }
     }, col, br.best ? 2.2 : 1.2, alpha * env);
     ctx.restore();

     br.pts.slice(1).forEach(([nx, ny], idx) => {
      const vis = clamp(scout * 3 - idx);
      if (vis > 0.1) glowNode(ctx, nx, ny, br.best ? 4.2 : 2.6, col, vis * alpha * env);
     });
    });

    // Main actor stays poised at start node until plan is locked, then steps cleanly onto node 1
    const step = easeInOut(seg(p, 0.74, 0.92));
    const ax = lerp(sx, 196, step);
    const ay = lerp(cy, 108, step);
    pulseRing(ctx, sx, cy, 14, C_VIOLET, 0.55 * env, 1.4);
    glowNode(ctx, ax, ay, 5.5, C_GOLD, env);
   }
  },

  // 24. Pre-registered triggers — Go/Stop threshold rails lock first, then signal crosses GO cleanly
  'pre-registered-triggers': {
   phases: ['Rules', 'Signal', 'Trigger'],
   sr: 'Pre-committed upper and lower threshold rails lock in place before a live signal crosses and trips the gate.',
   draw(ctx, p, env) {
    const rules = easeOut(seg(p, 0.04, 0.24));
    const flow = seg(p, 0.24, 0.88);
    const goY = 66, stopY = 154, uCross = 0.64;
    const trigX = lerp(76, 456, uCross);
    const crossed = flow >= uCross - 1e-9;

    // Pre-registered Go (top cyan) & Stop (bottom coral) threshold rails
    glowStroke(ctx, c => { c.moveTo(76, goY); c.lineTo(lerp(76, 464, rules), goY); }, C_CYAN, 1.5, 0.72 * env);
    glowStroke(ctx, c => { c.moveTo(76, stopY); c.lineTo(lerp(76, 464, rules), stopY); }, C_CORAL, 1.4, 0.55 * env);
    if (rules > 0.5) {
     drawTag(ctx, 92, goY - 12, 'GO', C_CYAN, 0.8 * rules * env, 9);
     drawTag(ctx, 96, stopY + 13, 'STOP', C_CORAL, 0.7 * rules * env, 9);
    }

    // Signal curve anchored to cross y === goY at EXACTLY u === uCross (trigX, goY) and climb cleanly above GO
    if (flow > 0.01) {
     const waveY = u => {
      const y = 114 - 48 * Math.pow(u / uCross, 1.75) + Math.sin((u - uCross) * Math.PI * 2.8) * 12 * (1 - Math.abs(u - uCross));
      return clamp(y, 40, 146);
     };
     glowStroke(ctx, c => {
      const steps = 44;
      for (let i = 0; i <= steps; i++) {
       const u = (i / steps) * flow;
       const x = lerp(76, 456, u);
       const y = waveY(u);
       if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
     }, crossed ? C_GOLD : C_VIOLET, 2.2, env);
     const sx = lerp(76, 456, flow);
     const sy = waveY(flow);
     glowNode(ctx, sx, sy, 4.6, crossed ? C_GOLD : C_WHITE, env);
    }

    // Latch pulse at exact crossing point (trigX, goY)
    if (crossed) {
     const lt = easeOut(seg(flow, uCross, 0.98));
     glowNode(ctx, trigX, goY, 5.2, C_GOLD, env);
     pulseRing(ctx, trigX, goY, 10 + lt * 32, C_GOLD, (1 - lt) * 0.85 * env, 2.0);
    }
   }
  },

  // 25. Scope bridge — two distinct domain rings connected via explicit pier boundaries
  'scope-bridge': {
   phases: ['Domains', 'Span', 'Linked'],
   sr: 'Two separate domain rings connect across a bounded suspension span that transfers ideas without blurring limits.',
   draw(ctx, p, env) {
    const lx = 148, rx = 392, cy = 114, r = 54;
    const span = easeInOut(seg(p, 0.16, 0.54));
    const carry = easeInOut(seg(p, 0.48, 0.88));

    // Left & Right bounded domain rings
    [[lx, C_VIOLET], [rx, C_CYAN]].forEach(([x, col], idx) => {
     ctx.fillStyle = rgba(col, 0.07 * env);
     ctx.beginPath();
     ctx.arc(x, cy, r, 0, TAU);
     ctx.fill();
     glowStroke(ctx, c => c.arc(x, cy, r, 0, TAU), col, 1.7, 0.85 * env);
     // Internal domain orbital dots
     for (let k = 0; k < 4; k++) {
      const a = p * TAU * 0.45 * (idx === 0 ? 1 : -1) + (k * TAU) / 4;
      glowNode(ctx, x + Math.cos(a) * 28, cy + Math.sin(a) * 28, 2.5, col, 0.72 * env);
     }
    });

    // Explicit boundary piers
    const p1x = lx + r, p2x = rx - r;
    glowNode(ctx, p1x, cy, 4.0, C_GOLD, env);
    glowNode(ctx, p2x, cy, 4.0, C_GOLD, env);

    // Graceful suspension bridge arc
    if (span > 0.01) {
     glowStroke(ctx, c => {
      const steps = 20;
      c.moveTo(p1x, cy);
      for (let i = 1; i <= steps; i++) {
       const u = (i / steps) * span;
       const [bx, by] = quadPt(p1x, cy, 270, cy - 42, p2x, cy, u);
       c.lineTo(bx, by);
      }
     }, C_GOLD, 2.0, env);
     // Lower return chord
     glowStroke(ctx, c => {
      c.moveTo(p1x, cy);
      c.lineTo(lerp(p1x, p2x, span), cy);
     }, C_WHITE, 1.1, 0.35 * env);
    }

    // Selected insight packet crossing cleanly
    if (carry > 0.01) {
     const [ix, iy] = quadPt(p1x, cy, 270, cy - 42, p2x, cy, carry);
     glowNode(ctx, ix, iy, 5.0, C_WHITE, env);
     pulseRing(ctx, ix, iy, 9, C_GOLD, 0.65 * env, 1.2);
    }
   }
  },

  // 26. Seed expansion — single center seed sprouts into branching constellation map
  'seed-expansion-via-search': {
   phases: ['Seed', 'Branch', 'Map'],
   sr: 'One luminous seed node branches into primary leads and blooms into a connected radial knowledge map.',
   draw(ctx, p, env) {
    const cx = 270, cy = 110;
    const r1 = easeOut(seg(p, 0.12, 0.46));
    const r2 = easeOut(seg(p, 0.44, 0.84));
    const primaries = [
     [-102, -46], [102, -46], [110, 44], [-110, 44]
    ];
    const secondaries = [
     [-176, -66], [-152, -8], [176, -66], [152, -8],
     [180, 62], [62, 78], [-180, 62], [-62, 78]
    ];

    // Expanding depth pulse rings
    pulseRing(ctx, cx, cy, 24 + r1 * 56, C_VIOLET, (0.38 - r2 * 0.2) * env, 1.1);
    if (r2 > 0.02) pulseRing(ctx, cx, cy, 76 + r2 * 70, C_CYAN, (0.28 * (1 - r2 * 0.5)) * env, 1.0);

    // First-ring branches
    primaries.forEach(([dx, dy], i) => {
     const px = cx + dx * r1, py = cy + dy * r1;
     glowStroke(ctx, c => { c.moveTo(cx, cy); c.lineTo(px, py); }, C_VIOLET, 1.6, 0.8 * env);
     if (r1 > 0.1) glowNode(ctx, px, py, 4.2, C_VIOLET, r1 * env);

     // Two secondary shoots per primary
     if (r2 > 0.02) {
      [i * 2, i * 2 + 1].forEach(si => {
       const [sdx, sdy] = secondaries[si];
       const sx = lerp(px, cx + sdx, r2);
       const sy = lerp(py, cy + sdy, r2);
       glowStroke(ctx, c => { c.moveTo(px, py); c.lineTo(sx, sy); }, C_CYAN, 1.2, 0.72 * r2 * env);
       glowNode(ctx, sx, sy, 3.0, C_CYAN, r2 * env);
      });
     }
    });

    // Central seed
    glowNode(ctx, cx, cy, 6.2 + Math.sin(p * TAU) * 0.8, C_GOLD, env);
   }
  },

  // 27. Skill inspection (skill-md-inspector) — optical lens scans layered spec strata with precision
  'skill-md-inspector': {
   phases: ['Open', 'Inspect', 'Clear'],
   sr: 'A luminous inspection lens glides across layered capability specifications to highlight boundaries and structure.',
   draw(ctx, p, env) {
    const cx = 270;
    const layers = [
     { y: 58,  w: 230, col: C_GOLD,   bars: [0.35, 0.72] },
     { y: 108, w: 256, col: C_CYAN,   bars: [0.28, 0.85] },
     { y: 158, w: 214, col: C_VIOLET, bars: [0.42, 0.66] }
    ];
    // Lens glides smoothly down and across all three specification strata
    const scanT = easeInOut(seg(p, 0.06, 0.86));
    const lx = cx + Math.sin(scanT * TAU * 1.1) * 76;
    const ly = lerp(58, 158, scanT);

    layers.forEach(lyObj => {
     const dist = Math.abs(ly - lyObj.y);
     const focus = clamp(1 - dist / 46);
     const x = cx - lyObj.w / 2;
     ctx.fillStyle = rgba(lyObj.col, (0.06 + focus * 0.14) * env);
     ctx.beginPath();
     roundRectPath(ctx, x, lyObj.y - 16, lyObj.w, 32, 8);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x, lyObj.y - 16, lyObj.w, 32, 8), lyObj.col, 1.3 + focus * 0.9, (0.36 + focus * 0.64) * env);

     // Internal spec lines illuminated when under lens
     glowStroke(ctx, c => {
      c.moveTo(x + 18, lyObj.y - 4); c.lineTo(x + lyObj.w * lyObj.bars[0], lyObj.y - 4);
      c.moveTo(x + 18, lyObj.y + 5); c.lineTo(x + lyObj.w * lyObj.bars[1], lyObj.y + 5);
     }, C_WHITE, 1.5, (0.25 + focus * 0.7) * env);
    });

    // Precision optical magnifier lens reticle
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    g.addColorStop(0, rgba(C_GOLD, 0.24 * env));
    g.addColorStop(1, rgba(C_GOLD, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 34, 0, TAU);
    ctx.fill();
    ctx.restore();

    glowStroke(ctx, c => c.arc(lx, ly, 24, 0, TAU), C_GOLD, 2.0, env);
    glowStroke(ctx, c => {
     c.moveTo(lx - 8, ly); c.lineTo(lx + 8, ly);
     c.moveTo(lx, ly - 8); c.lineTo(lx, ly + 8);
    }, C_WHITE, 1.1, 0.75 * env);
   }
  },

  // 28. Triad techniques — three complementary equilateral lenses overlap to ignite center diamond
  'skill-triad-techniques': {
   phases: ['Triad', 'Overlap', 'Focus'],
   sr: 'Three complementary translucent lenses glide inward from equilateral points to triangulate one luminous center.',
   draw(ctx, p, env) {
    const cx = 270, cy = 116;
    const converge = easeInOut(seg(p, 0.08, 0.56));
    const ignite = easeOut(seg(p, 0.54, 0.86));
    const offset = lerp(66, 26, converge);
    const radius = 50;
    const lenses = [
     { a: -Math.PI / 2, col: C_VIOLET },
     { a: Math.PI / 6,  col: C_CYAN },
     { a: Math.PI * 5 / 6, col: C_GOLD }
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    lenses.forEach(l => {
     const x = cx + Math.cos(l.a) * offset;
     const y = cy + Math.sin(l.a) * offset;
     ctx.fillStyle = rgba(l.col, 0.16 * env);
     ctx.beginPath();
     ctx.arc(x, y, radius, 0, TAU);
     ctx.fill();
    });
    ctx.restore();

    lenses.forEach(l => {
     const x = cx + Math.cos(l.a) * offset;
     const y = cy + Math.sin(l.a) * offset;
     glowStroke(ctx, c => c.arc(x, y, radius, 0, TAU), l.col, 1.6, 0.85 * env);
     glowNode(ctx, x + Math.cos(l.a) * 14, y + Math.sin(l.a) * 14, 3.0, l.col, env);
    });

    // Triangulated focal diamond in center
    if (ignite > 0.02) {
     glowStroke(ctx, c => drawPoly(c, cx, cy, 14 + ignite * 4, 3, -Math.PI / 2), C_WHITE, 1.9, ignite * env);
     glowNode(ctx, cx, cy, 5 + ignite * 3, C_WHITE, ignite * env);
     pulseRing(ctx, cx, cy, 16 + ignite * 34, C_GOLD, (1 - ignite) * 0.7 * env, 1.6);
    }
   }
  },

  // 29. Structured Thai output — loose floating stream snaps into clean balanced Thai-inspired card grid
  'structured-output-thai': {
   phases: ['Stream', 'Layout', 'Clear'],
   sr: 'Unstructured drifting lines snap into a crisp, scannable layout with clear hierarchy and comparison rows.',
   draw(ctx, p, env) {
    const snap = spring(seg(p, 0.14, 0.62));
    const glow = easeOut(seg(p, 0.60, 0.86));
    const bx = 136, by = 38, bw = 268, bh = 144;

    // Outer structured card frame fades in as lines align
    ctx.fillStyle = rgba([20, 14, 34], 0.86 * snap * env);
    ctx.beginPath();
    roundRectPath(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    glowStroke(ctx, c => roundRectPath(c, bx, by, bw, bh, 12), C_CYAN, 1.6, (0.18 + snap * 0.76) * env);

    // Flowing ribbons snapping into crisp header + 3 structured rows + highlight callout
    const rows = [
     { sx: 58,  sy: 48,  tx: bx + 20, ty: by + 24, w: 124, h: 9,  col: C_GOLD },
     { sx: 410, sy: 176, tx: bx + 20, ty: by + 54, w: 224, h: 6,  col: C_WHITE },
     { sx: 68,  sy: 162, tx: bx + 20, ty: by + 76, w: 186, h: 6,  col: C_CYAN },
     { sx: 380, sy: 44,  tx: bx + 20, ty: by + 98, w: 204, h: 6,  col: C_VIOLET },
     { sx: 96,  sy: 112, tx: bx + 20, ty: by + 118, w: 146, h: 10, col: C_CYAN }
    ];
    rows.forEach((r, i) => {
     const t = spring(seg(p, 0.10 + i * 0.06, 0.56 + i * 0.05));
     const x = lerp(r.sx, r.tx, t);
     const y = lerp(r.sy, r.ty, t);
     const rot = (1 - t) * (i % 2 === 0 ? -0.35 : 0.35);
     ctx.save();
     ctx.translate(x, y);
     ctx.rotate(rot);
     ctx.fillStyle = rgba(r.col, (0.45 + glow * 0.45) * env);
     ctx.beginPath();
     roundRectPath(ctx, 0, -r.h / 2, r.w, r.h, r.h / 2);
     ctx.fill();
     ctx.restore();
    });

    // Subtle Thai-script-inspired graceful accent curve in top-right badge of card
    if (glow > 0.05) {
     glowStroke(ctx, c => {
      c.moveTo(bx + bw - 48, by + 26);
      c.bezierCurveTo(bx + bw - 38, by + 14, bx + bw - 28, by + 34, bx + bw - 18, by + 20);
     }, C_GOLD, 1.8, glow * env);
     glowNode(ctx, bx + bw - 18, by + 20, 3.0, C_GOLD, glow * env);
    }
   }
  },

  // 30. The crystallizer — 24 scattered sparks spiral into a faceted glowing octahedron crystal
  'the-crystallizer': {
   phases: ['Scatter', 'Condense', 'Crystal'],
   sr: 'Twenty-four scattered thoughts spiral inward and condense into a sharp, faceted crystal core.',
   draw(ctx, p, env) {
    const cx = 270, cy = 110;
    const condense = easeInOut(seg(p, 0.10, 0.62));
    const crystal = easeOut(seg(p, 0.56, 0.88));
    const rot = p * 0.9;

    // 24 logarithmic-spiral sparks pulling inward
    for (let i = 0; i < 24; i++) {
     const a0 = (i / 24) * TAU + hash(i * 4.3) * 0.4;
     const dist0 = 66 + hash(i * 9.1) * 124;
     const a = a0 + condense * 1.85;
     const d = lerp(dist0, 22, condense);
     const x = cx + Math.cos(a) * d * (1.25 - condense * 0.25);
     const y = cy + Math.sin(a) * d * 0.68;
     const col = i % 3 === 0 ? C_VIOLET : i % 3 === 1 ? C_CYAN : C_GOLD;
     glowNode(ctx, x, y, lerp(2.8, 1.8, condense), col, (1 - crystal * 0.62) * env);
    }

    // Faceted rotating crystal forming at center
    if (crystal > 0.02) {
     const rx = 38 * crystal;
     const ry = 52 * crystal;
     const top = [cx, cy - ry];
     const bot = [cx, cy + ry];
     const midL = [cx - rx, cy];
     const midR = [cx + rx, cy];
     const midC = [cx + Math.sin(rot * 2) * rx * 0.38, cy + 4];

     ctx.fillStyle = rgba(C_VIOLET, 0.20 * crystal * env);
     ctx.beginPath();
     ctx.moveTo(...top); ctx.lineTo(...midR); ctx.lineTo(...bot); ctx.lineTo(...midL); ctx.closePath();
     ctx.fill();

     ctx.fillStyle = rgba(C_CYAN, 0.16 * crystal * env);
     ctx.beginPath();
     ctx.moveTo(...top); ctx.lineTo(...midR); ctx.lineTo(...midC); ctx.closePath();
     ctx.fill();

     glowStroke(ctx, c => {
      c.moveTo(...top); c.lineTo(...midR); c.lineTo(...bot); c.lineTo(...midL); c.closePath();
      c.moveTo(...top); c.lineTo(...midC); c.lineTo(...bot);
      c.moveTo(...midL); c.lineTo(...midC); c.lineTo(...midR);
     }, C_WHITE, 1.7, crystal * env);
     glowNode(ctx, midC[0], midC[1], 4.8 * crystal, C_CYAN, crystal * env);
     pulseRing(ctx, cx, cy, 24 + crystal * 44, C_VIOLET, (1 - crystal) * 0.7 * env, 1.8);
    }
   }
  },

  // 31. Context handoff (token-aware-handoff) — Session A distills baton & passes intact into Session B
  'token-aware-handoff': {
   phases: ['Distill', 'Relay', 'Unfold'],
   sr: 'One session condenses its active context into a compact relay baton and unfolds it intact inside the next session.',
   draw(ctx, p, env) {
    const lx = 140, rx = 400, cy = 110;
    const pack = easeInOut(seg(p, 0.06, 0.34));
    const relay = easeInOut(seg(p, 0.32, 0.64));
    const unfold = easeOut(seg(p, 0.62, 0.90));

    // Session A & Session B threshold rings
    pulseRing(ctx, lx, cy, 48, C_VIOLET, (0.65 - relay * 0.35) * env, 1.6);
    pulseRing(ctx, rx, cy, 48, C_CYAN, (0.30 + unfold * 0.60) * env, 1.8);
    // Threshold seam line
    ctx.save();
    ctx.setLineDash([4, 5]);
    glowStroke(ctx, c => { c.moveTo(270, 40); c.lineTo(270, 180); }, C_MUTED, 1.1, 0.42 * env);
    ctx.restore();

    // 5 orbiting memory beads: gather in A -> travel braided across seam -> unfold cleanly in B
    for (let i = 0; i < 5; i++) {
     const a = (i / 5) * TAU + p * 1.4;
     const ax = lx + Math.cos(a) * 30 * (1 - pack);
     const ay = cy + Math.sin(a) * 30 * (1 - pack);
     const bx = rx + Math.cos(a) * 30 * unfold;
     const by = cy + Math.sin(a) * 30 * unfold;
     let x, y;
     if (p < 0.34) { x = ax; y = ay; }
     else if (p < 0.64) {
      x = lerp(lx, rx, relay);
      y = cy + Math.sin(relay * TAU + i * 1.2) * 5;
     } else { x = bx; y = by; }
     const col = i === 0 ? C_GOLD : (relay > 0.5 ? C_CYAN : C_VIOLET);
     glowNode(ctx, x, y, 3.6, col, env);
    }

    // Compact baton capsule during relay
    if (relay > 0.04 && unfold < 0.7) {
     const bx = lerp(lx, rx, relay);
     const alpha = Math.sin(clamp(relay) * Math.PI);
     glowStroke(ctx, c => roundRectPath(c, bx - 18, cy - 11, 36, 22, 11), C_GOLD, 1.8, alpha * env);
    }
    if (unfold > 0.25) pulseRing(ctx, rx, cy, 48 + unfold * 18, C_CYAN, (1 - unfold) * 0.65 * env, 1.6);
   }
  },

  // 32. Watcher (watcher-boost) — calm radar sweep detects anomalous signal and locks reticle
  'watcher-boost': {
   phases: ['Watch', 'Detect', 'Lock'],
   sr: 'A calm radar scan monitors a live telemetry stream, immediately locking a focus reticle onto an important signal shift.',
   draw(ctx, p, env) {
    const cx = 270, cy = 110;
    const sweep = p * TAU * 1.35;
    const alert = easeOut(seg(p, 0.34, 0.56));
    const lock = easeOut(seg(p, 0.52, 0.86));
    const anomaly = [342, 78];

    // Radar concentric rings
    [34, 68, 100].forEach(r => pulseRing(ctx, cx, cy, r, C_MUTED, 0.22 * env, 1));
    // Sweeping translucent radar wedge
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 104);
    g.addColorStop(0, rgba(C_CYAN, 0.22 * env));
    g.addColorStop(1, rgba(C_CYAN, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 104, sweep - 0.55, sweep);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    glowStroke(ctx, c => { c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sweep) * 102, cy + Math.sin(sweep) * 102); }, C_CYAN, 1.4, 0.65 * env);

    // Calm baseline telemetry nodes
    const blips = [[188, 86], [224, 152], [312, 146], [216, 66], [358, 128]];
    blips.forEach(([x, y]) => glowNode(ctx, x, y, 2.5, C_CYAN, 0.52 * env));

    // Important signal shift node + focused reticle lock
    glowNode(ctx, anomaly[0], anomaly[1], 3.5 + alert * 2.5, alert > 0.2 ? C_GOLD : C_CYAN, env);
    if (alert > 0.05) {
     pulseRing(ctx, anomaly[0], anomaly[1], 10 + alert * 18, C_GOLD, (1 - alert * 0.4) * env, 1.6);
    }
    if (lock > 0.05) {
     const s = lerp(28, 15, lock);
     const [ax, ay] = anomaly;
     glowStroke(ctx, c => {
      c.moveTo(ax - s, ay - s + 6); c.lineTo(ax - s, ay - s); c.lineTo(ax - s + 6, ay - s);
      c.moveTo(ax + s - 6, ay - s); c.lineTo(ax + s, ay - s); c.lineTo(ax + s, ay - s + 6);
      c.moveTo(ax + s, ay + s - 6); c.lineTo(ax + s, ay + s); c.lineTo(ax + s - 6, ay + s);
      c.moveTo(ax - s + 6, ay + s); c.lineTo(ax - s, ay + s); c.lineTo(ax - s, ay + s - 6);
     }, C_GOLD, 1.8, lock * env);
    }
   }
  },

  // 33. Workflow blueprint — goal cloud unfurls into crisp lanes, role nodes & directional flow
  'workflow-blueprint': {
   phases: ['Goal', 'Lanes', 'Flow'],
   sr: 'An abstract goal unfurls downward into structured lanes, role blocks, and clear directional arrows.',
   draw(ctx, p, env) {
    const unfurl = easeInOut(seg(p, 0.12, 0.56));
    const connect = easeOut(seg(p, 0.54, 0.86));
    const cols = [126, 270, 414];

    // Top goal beacon
    glowNode(ctx, 270, 44, 5.5, C_VIOLET, env);
    pulseRing(ctx, 270, 44, 15, C_VIOLET, 0.5 * env, 1.3);

    // Schematic horizontal lane rails drawing outward
    [98, 152].forEach((y, li) => {
     const w = lerp(0, 368, easeOut(seg(unfurl, li * 0.18, 0.85)));
     glowStroke(ctx, c => { c.moveTo(270 - w / 2, y); c.lineTo(270 + w / 2, y); }, C_CYAN, 1.1, 0.36 * env);
    });

    // Role cards dropping into 3 blueprint columns
    cols.forEach((x, i) => {
     const drop = spring(seg(p, 0.18 + i * 0.09, 0.58 + i * 0.08));
     const y = lerp(44, 125, drop);
     glowStroke(ctx, c => { c.moveTo(270, 44); c.lineTo(x, y - 22); }, C_VIOLET, 1.1, 0.38 * drop * env);
     ctx.fillStyle = 'rgba(20,14,34,0.94)';
     ctx.beginPath();
     roundRectPath(ctx, x - 38, y - 22, 76, 44, 8);
     ctx.fill();
     glowStroke(ctx, c => roundRectPath(c, x - 38, y - 22, 76, 44, 8), i === 2 ? C_GOLD : C_CYAN, 1.6, drop * env);
     glowStroke(ctx, c => {
      c.moveTo(x - 22, y - 5); c.lineTo(x + 22, y - 5);
      c.moveTo(x - 22, y + 6); c.lineTo(x + 8, y + 6);
     }, C_WHITE, 1.4, 0.65 * drop * env);
    });

    // Directional connector pulses between columns
    if (connect > 0.02) {
     [0, 1].forEach(i => {
      const x1 = cols[i] + 38, x2 = cols[i + 1] - 38;
      glowStroke(ctx, c => { c.moveTo(x1, 125); c.lineTo(lerp(x1, x2, connect), 125); }, C_GOLD, 2.0, env);
      glowNode(ctx, lerp(x1, x2, connect), 125, 3.4, C_GOLD, env);
     });
    }
   }
  },

  // 34. Workflow execution (workflow-executor) — 4-station kinetic track clears checkpoints & ships
  'workflow-executor': {
   phases: ['Start', 'Gates', 'Ship'],
   sr: 'A live kinetic runner advances across four execution stations, clearing every checkpoint gate to delivery.',
   draw(ctx, p, env) {
    const stations = [98, 212, 328, 442];
    const cy = 108;
    const run = easeInOut(seg(p, 0.08, 0.84));
    const ship = easeOut(seg(p, 0.80, 0.94));
    const curX = lerp(stations[0], stations[3], run);

    // Track rail
    glowStroke(ctx, c => { c.moveTo(stations[0], cy); c.lineTo(stations[3], cy); }, C_MUTED, 2.0, 0.36 * env);
    // Illuminated completed rail
    glowStroke(ctx, c => { c.moveTo(stations[0], cy); c.lineTo(curX, cy); }, C_CYAN, 2.8, env);

    stations.forEach((sx, i) => {
     const reached = curX >= sx - 2;
     const isLast = i === 3;
     const col = isLast && reached ? C_GOLD : (reached ? C_CYAN : C_MUTED);
     ctx.fillStyle = 'rgba(18,12,30,0.96)';
     ctx.beginPath();
     ctx.arc(sx, cy, isLast ? 19 : 15, 0, TAU);
     ctx.fill();
     glowStroke(ctx, c => c.arc(sx, cy, isLast ? 19 : 15, 0, TAU), col, reached ? 2.0 : 1.3, env);
     if (reached) {
      drawCheck(ctx, sx, cy, isLast ? 10 : 7.5, col, env);
     } else {
      glowNode(ctx, sx, cy, 2.8, C_MUTED, 0.65 * env);
     }
    });

    // Moving runner glow
    glowNode(ctx, curX, cy, 5.4, C_WHITE, (1 - ship * 0.4) * env);
    if (ship > 0.02) {
     pulseRing(ctx, stations[3], cy, 20 + ship * 38, C_GOLD, (1 - ship) * 0.8 * env, 2.0);
    }
   }
  }
 };

 // ============================================================================
 // STAGE CONTROLLER (Lifecycle, Retina DPI, Phase Sync, Interactive Ripple)
 // ============================================================================
 const dialog = document.getElementById('skill-dialog');
 const stage = document.getElementById('skill-motion-stage');
 const viewport = stage?.querySelector('.skill-motion-viewport');
 const canvas = document.getElementById('skill-motion-canvas');
 const phaseBtns = [...(stage?.querySelectorAll('.skill-phase-btn') || [])];
 const replayBtn = document.getElementById('skill-motion-replay');
 const srSummary = document.getElementById('skill-motion-sr');

 if (!dialog || !stage || !canvas) return;
 const ctx = canvas.getContext('2d');
 if (!ctx) return;

 let skillId = dialog.dataset.skill || 'the-crystallizer';
 let category = dialog.dataset.category || 'reason';
 let raf = 0;
 let frames = 0;
 let progress = 0;
 let lastNow = 0;
 let cw = 540;
 let ch = 220;
 let dpr = 1;
 let ptrX = 0.5;
 let ptrY = 0.5;
 let ptrActive = false;
 let ripple = { x: 0.5, y: 0.5, age: 1, active: false };
 let lastPhaseIdx = -1;

 const hasScene = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SCENES, id);
 const hasPalette = cat => typeof cat === 'string' && Object.prototype.hasOwnProperty.call(PALETTE, cat);

 function getScene(id) {
  return hasScene(id) ? SCENES[id] : SCENES['the-crystallizer'];
 }

 function sizeCanvas() {
  const rect = viewport?.getBoundingClientRect();
  const w = Math.max(260, Math.round(rect?.width || 540));
  const h = Math.max(150, Math.round(rect?.height || 220));
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
  if (w === cw && h === ch && nextDpr === dpr && canvas.width > 0) return;
  cw = w;
  ch = h;
  dpr = nextDpr;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
 }

 function syncPhaseUI(p) {
  const idx = p < 0.34 ? 0 : (p < 0.66 ? 1 : 2);
  const segFills = [
   clamp(p / 0.34),
   clamp((p - 0.34) / 0.32),
   clamp((p - 0.66) / 0.34)
  ];
  phaseBtns.forEach((btn, i) => {
   btn.style.setProperty('--phase-fill', segFills[i].toFixed(3));
   if (idx !== lastPhaseIdx) {
    if (i === idx) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
   }
  });
  if (idx !== lastPhaseIdx) {
   stage.dataset.phase = String(idx);
   lastPhaseIdx = idx;
  }
 }

 function drawBackdrop(pal) {
  ctx.clearRect(0, 0, cw, ch);

  // Subtle ambient obsidian radial depth tinted by skill category
  const bg = ctx.createRadialGradient(cw * 0.5, ch * 0.5, 10, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.68);
  bg.addColorStop(0, rgba(pal.main, 0.11));
  bg.addColorStop(0.55, rgba(pal.sec, 0.035));
  bg.addColorStop(1, 'rgba(8,5,15,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // Fine architectural dot-matrix laboratory floor
  ctx.fillStyle = 'rgba(216,198,247,0.085)';
  const step = 22;
  const ox = ((cw % step) * 0.5) | 0;
  const oy = ((ch % step) * 0.5) | 0;
  for (let y = oy + 10; y < ch - 8; y += step) {
   for (let x = ox + 10; x < cw - 8; x += step) {
    ctx.fillRect(x, y, 1, 1);
   }
  }

  // Delicate corner reticle hairlines
  ctx.strokeStyle = rgba(pal.main, 0.24);
  ctx.lineWidth = 1;
  const m = 11, l = 7;
  ctx.beginPath();
  ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
  ctx.moveTo(cw - m - l, m); ctx.lineTo(cw - m, m); ctx.lineTo(cw - m, m + l);
  ctx.moveTo(m, ch - m - l); ctx.lineTo(m, ch - m); ctx.lineTo(m + l, ch - m);
  ctx.moveTo(cw - m - l, ch - m); ctx.lineTo(cw - m, ch - m); ctx.lineTo(cw - m, ch - m - l);
  ctx.stroke();

  // Gentle cursor specular sheen
  if (ptrActive) {
   ctx.save();
   ctx.globalCompositeOperation = 'lighter';
   const gx = ptrX * cw, gy = ptrY * ch;
   const sg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 110);
   sg.addColorStop(0, rgba(pal.main, 0.11));
   sg.addColorStop(1, rgba(pal.main, 0));
   ctx.fillStyle = sg;
   ctx.fillRect(0, 0, cw, ch);
   ctx.restore();
  }
 }

 function drawFrame(p, idOverride) {
  sizeCanvas();
  const id = idOverride || skillId;
  const scene = getScene(id);
  const pal = PALETTE[category] || PALETTE.reason;
  const env = seg(p, 0, 0.06) * (1 - seg(p, 0.94, 1.0));

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackdrop(pal);

  // Uniform centered transform from logical 540x220 stage into live responsive canvas
  const scale = Math.min(cw / VW, ch / VH);
  const tx = (cw - VW * scale) * 0.5;
  const ty = (ch - VH * scale) * 0.5;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(scale, scale);
  scene.draw(ctx, p, Math.max(0.08, env), pal);
  ctx.restore();

  // Interactive tap/replay optical ripple
  if (ripple.active) {
   const rt = easeOut(ripple.age);
   pulseRing(ctx, ripple.x * cw, ripple.y * ch, 8 + rt * 92, pal.main, (1 - rt) * 0.55, 1.6);
  }
  ctx.restore();
  syncPhaseUI(p);
  frames++;
 }

 function tick(now) {
  raf = 0;
  if (!dialog.open || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
  lastNow = now;
  progress = (progress + dt / CYCLE_SEC) % 1;
  if (ripple.active) {
   ripple.age += dt * 1.9;
   if (ripple.age >= 1) ripple.active = false;
  }
  drawFrame(progress);
  raf = requestAnimationFrame(tick);
 }

 function start() {
  if (!dialog.open || document.hidden) return;
  sizeCanvas();
  drawFrame(progress);
  if (!raf) {
   lastNow = performance.now();
   raf = requestAnimationFrame(tick);
  }
 }

 function stop() {
  if (raf) {
   cancelAnimationFrame(raf);
   raf = 0;
  }
 }

 function setSkill(id, cat) {
  skillId = hasScene(id) ? id : 'the-crystallizer';
  category = hasPalette(cat) ? cat : 'reason';
  if (dialog.dataset.category !== category) dialog.dataset.category = category;
  stage.dataset.category = category;
  stage.dataset.skill = skillId;
  const scene = getScene(skillId);
  phaseBtns.forEach((btn, i) => {
   const label = btn.querySelector('.skill-phase-label');
   if (label) label.textContent = scene.phases[i] || '';
  });
  if (srSummary) srSummary.textContent = scene.sr || '';
  progress = 0;
  lastPhaseIdx = -1;
  ripple.active = false;
  if (dialog.open) start();
 }

 function syncOpenDialog() {
  if (!dialog.open) { stop(); return; }
  const nextId = hasScene(dialog.dataset.skill) ? dialog.dataset.skill : 'the-crystallizer';
  const nextCat = hasPalette(dialog.dataset.category) ? dialog.dataset.category : 'reason';
  if (stage.dataset.skill !== nextId || stage.dataset.category !== nextCat) {
   setSkill(nextId, nextCat);
  } else {
   start();
  }
 }

 function triggerReplay(nx = 0.5, ny = 0.5) {
  progress = 0;
  lastPhaseIdx = -1;
  ripple = { x: clamp(Number.isFinite(nx) ? nx : 0.5), y: clamp(Number.isFinite(ny) ? ny : 0.5), age: 0, active: true };
  if (dialog.open) start();
 }

 function seekPhase(idx) {
  const anchors = [0.04, 0.36, 0.68];
  const safeIdx = Number.isFinite(idx) ? Math.round(clamp(idx, 0, 2)) : 0;
  progress = anchors[safeIdx] || 0.04;
  lastPhaseIdx = -1;
  if (dialog.open) start();
 }

 // Event wiring
 document.addEventListener('holymind:skill-dialog-open', e => {
  const d = e.detail || {};
  setSkill(d.id || dialog.dataset.skill, d.category || dialog.dataset.category);
 });

 dialog.addEventListener('close', () => {
  if (dialog.open) return;
  stop();
  ptrActive = false;
 });

 if (window.MutationObserver) {
  new MutationObserver(() => {
   syncOpenDialog();
  }).observe(dialog, { attributes: true, attributeFilter: ['open', 'data-skill', 'data-category'] });
 }

 document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  else syncOpenDialog();
 });
 addEventListener('pagehide', stop);
 addEventListener('pageshow', syncOpenDialog);
 addEventListener('resize', () => { if (dialog.open) { sizeCanvas(); drawFrame(progress); } }, { passive: true });

 viewport?.addEventListener('pointermove', e => {
  const r = viewport.getBoundingClientRect();
  if (!r.width || !r.height) return;
  ptrX = clamp((e.clientX - r.left) / r.width);
  ptrY = clamp((e.clientY - r.top) / r.height);
  ptrActive = true;
 }, { passive: true });
 viewport?.addEventListener('pointerleave', () => { ptrActive = false; }, { passive: true });
 viewport?.addEventListener('click', e => {
  const r = viewport.getBoundingClientRect();
  const nx = r.width ? (e.clientX - r.left) / r.width : 0.5;
  const ny = r.height ? (e.clientY - r.top) / r.height : 0.5;
  triggerReplay(nx, ny);
 });

 replayBtn?.addEventListener('click', () => triggerReplay(0.5, 0.5));
 phaseBtns.forEach((btn, i) => btn.addEventListener('click', () => seekPhase(i)));

 // Sync immediately if dialog was already opened before this deferred script executed
 if (dialog.open) syncOpenDialog();

 window.HolyMindSkillMotion = Object.freeze({
  version: 'skill-motion-v33',
  setSkill,
  replay: () => triggerReplay(0.5, 0.5),
  seekPhase,
  pause: stop,
  resume: start,
  renderAt: (id, p = 0.72, cat) => {
   if (hasScene(id)) skillId = id;
   if (hasPalette(cat)) {
    category = cat;
    dialog.dataset.category = cat;
    stage.dataset.category = cat;
   }
   lastPhaseIdx = -1;
   progress = Number.isFinite(p) ? clamp(p) : 0.72;
   drawFrame(progress, skillId);
  },
  skills: () => Object.keys(SCENES),
  snapshot: () => ({
   version: 'skill-motion-v33',
   skillId,
   category,
   running: !!raf,
   frames,
   progress: Number(progress.toFixed(3)),
   phaseIndex: lastPhaseIdx,
   sceneCount: Object.keys(SCENES).length,
   size: [cw, ch]
  })
 });
})();
