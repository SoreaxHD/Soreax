// 2D crayon-scribble overlays drawn on top of the 3D render (the hand-drawn look of these videos).
import { rng, clamp } from './lib.js';

const BOIL_FPS = 8; // scribbles "boil" (re-jitter) at 8 fps like hand animation
export const boil = t => Math.floor(t * BOIL_FPS);

function smoothPath(g, pts, n) {
  g.beginPath(); if (!pts.length) return;
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
  if (n > 1) g.lineTo(pts[n - 1][0], pts[n - 1][1]);
}
// draw a crayon stroke along pts (draw-on via progress), jittered per boil frame
export function crayon(g, pts, { color = '#111', width = 12, seed = 1, t = 0, jitter = 2.2, progress = 1, alpha = 1 } = {}) {
  const n = Math.max(2, Math.floor(pts.length * clamp(progress)));
  if (progress <= 0) return;
  const r = rng(seed * 977 + boil(t) * 13);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
  for (let pass = 0; pass < 3; pass++) {
    const jp = pts.slice(0, n).map(([x, y]) => [x + (r() - .5) * jitter * 2, y + (r() - .5) * jitter * 2]);
    g.globalAlpha = alpha * (pass === 0 ? 0.95 : 0.45); g.lineWidth = pass === 0 ? width : width * (0.35 + r() * 0.3);
    smoothPath(g, jp, n); g.stroke();
  }
  g.restore();
}
// ---- shape generators (return point lists) ----
export function loopPts(cx, cy, rx, ry, turns = 6, seed = 1, wobble = 0.35, steps = 30) {
  const r = rng(seed); const pts = []; const N = Math.floor(turns * steps);
  let ox = 0, oy = 0;
  for (let i = 0; i <= N; i++) {
    if (i % steps === 0) { ox = (r() - .5) * rx * 0.5; oy = (r() - .5) * ry * 0.5; }
    const a = i / steps * Math.PI * 2 + r() * 0.15; const k = 1 - wobble + r() * wobble * 2;
    pts.push([cx + ox + Math.cos(a) * rx * k, cy + oy + Math.sin(a) * ry * k]);
  }
  return pts;
}
export function linePts(x1, y1, x2, y2, n = 12, bend = 0, seed = 1) {
  const r = rng(seed); const pts = []; const nx = -(y2 - y1), ny = x2 - x1; const L = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= n; i++) { const u = i / n; const b = Math.sin(u * Math.PI) * bend + (r() - .5) * 4; pts.push([x1 + (x2 - x1) * u + nx / L * b, y1 + (y2 - y1) * u + ny / L * b]); }
  return pts;
}
export function heartPts(cx, cy, s) {
  const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const x = 16 * Math.pow(Math.sin(a), 3); const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); pts.push([cx + x * s / 16, cy - y * s / 16]); }
  return pts;
}
export function arcPts(cx, cy, r, a0, a1, n = 24) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }

// ---- composite doodles ----
export function note(g, x, y, s, o) {
  crayon(g, loopPts(x, y, s * 0.32, s * 0.24, 3, o.seed || 1, 0.25, 14), { ...o, width: (o.width || 10) * 1.2 });
  crayon(g, linePts(x + s * 0.3, y, x + s * 0.3, y - s * 1.1, 6), o);
  crayon(g, [[x + s * 0.3, y - s * 1.1], [x + s * 0.6, y - s * 0.9], [x + s * 0.75, y - s * 0.6]], o);
}
export function heart(g, x, y, s, o) { crayon(g, heartPts(x, y, s), o); crayon(g, heartPts(x + 3, y + 2, s * 0.92), { ...o, width: (o.width || 10) * 0.6, seed: (o.seed || 1) + 5 }); }
export function question(g, x, y, s, o) {
  crayon(g, [...arcPts(x, y - s * 0.5, s * 0.45, Math.PI * 1.1, Math.PI * 2.35, 16), [x + s * 0.05, y + s * 0.1], [x, y + s * 0.35]], o);
  crayon(g, loopPts(x, y + s * 0.7, s * 0.07, s * 0.07, 2, 3, 0.2, 8), o);
}
export function exclaim(g, x, y, s, o) { crayon(g, linePts(x, y - s * 0.6, x, y + s * 0.25, 6), o); crayon(g, loopPts(x, y + s * 0.6, s * 0.07, s * 0.07, 2, 3, 0.2, 8), o); }
export function impact(g, x, y, s, o) {
  const r = rng(o.seed || 1);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + r() * 0.3; crayon(g, linePts(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, x + Math.cos(a) * s * (0.95 + r() * 0.3), y + Math.sin(a) * s * (0.95 + r() * 0.3), 4), { ...o, seed: (o.seed || 1) + i }); }
  crayon(g, arcPts(x, y, s * 0.4, 0, Math.PI * 2, 20), { ...o, seed: (o.seed || 1) + 20, width: (o.width || 10) * 0.6 });
}
export function monster(g, cx, cy, s, o) {
  // dense tangled scribble body with long reaching arms, two hollow eyes
  const seed = o.seed || 1; const prog = o.progress ?? 1;
  crayon(g, loopPts(cx, cy, s * 0.42, s * 0.62, 14, seed, 0.45, 26), { ...o, progress: prog, width: o.width || 14 });
  crayon(g, loopPts(cx, cy - s * 0.8, s * 0.3, s * 0.3, 9, seed + 1, 0.4, 22), { ...o, progress: prog * 1.1, width: o.width || 14 });
  const r = rng(seed + 9);
  for (let k = 0; k < 4; k++) {
    const side = k % 2 ? 1 : -1; const pts = []; let x = cx + side * s * 0.3, y = cy - s * 0.3 + k * s * 0.15;
    for (let i = 0; i < 26; i++) { x += side * s * 0.055 + (r() - .5) * s * 0.03; y += (r() - .3) * s * 0.06; pts.push([x + Math.sin(i * 1.7) * s * 0.03, y + Math.cos(i * 1.3) * s * 0.03]); }
    crayon(g, pts, { ...o, seed: seed + 30 + k, progress: clamp(prog * 1.3 - 0.3), width: (o.width || 14) * 0.7 });
  }
  if (prog > 0.6) {
    g.save(); g.globalAlpha = clamp((prog - 0.6) * 3);
    for (const dx of [-0.11, 0.11]) { g.fillStyle = '#f4f1e8'; g.beginPath(); g.ellipse(cx + dx * s, cy - s * 0.82, s * 0.07, s * 0.09, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(cx + dx * s, cy - s * 0.8, s * 0.025, 0, 7); g.fill(); }
    g.restore();
  }
}
export function reachingHand(g, x0, y0, x1, y1, s, o) {
  // scribbled arm from (x0,y0) towards (x1,y1) ending in long fingers
  const prog = o.progress ?? 1; const pts = [];
  for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([x0 + (x1 - x0) * u + Math.sin(u * 20) * s * 0.06, y0 + (y1 - y0) * u + Math.cos(u * 17) * s * 0.06]); }
  crayon(g, pts, { ...o, progress: prog, width: o.width || 16 });
  const ang = Math.atan2(y1 - y0, x1 - x0);
  if (prog > 0.8) for (let f = -2; f <= 2; f++) { const a = ang + f * 0.28; crayon(g, linePts(x1, y1, x1 + Math.cos(a) * s * 0.45, y1 + Math.sin(a) * s * 0.45, 6, 6, f + 9), { ...o, seed: (o.seed || 1) + f + 3, progress: (prog - 0.8) * 5, width: (o.width || 16) * 0.55 }); }
}
export function crack(g, x, y, s, o) {
  const r = rng(o.seed || 1); const prog = o.progress ?? 1;
  for (let k = 0; k < 7; k++) { const a = r() * Math.PI * 2; const pts = [[x, y]]; let px = x, py = y; for (let i = 0; i < 5; i++) { px += Math.cos(a + (r() - .5) * 0.8) * s * 0.12; py += Math.sin(a + (r() - .5) * 0.8) * s * 0.12; pts.push([px, py]); } crayon(g, pts, { ...o, seed: (o.seed || 1) + k, progress: prog }); }
}
export function doodleKid(g, x, y, s, o) { // the little brother as a crayon doodle, singing
  crayon(g, loopPts(x, y, s * 0.4, s * 0.38, 2, o.seed || 1, 0.08, 20), o);
  for (let i = -2; i <= 2; i++) crayon(g, linePts(x + i * s * 0.12, y - s * 0.36, x + i * s * 0.17, y - s * 0.6, 3), { ...o, seed: (o.seed || 1) + i + 10, width: (o.width || 10) * 0.7 });
  crayon(g, arcPts(x - s * 0.15, y - s * 0.02, s * 0.07, Math.PI * 1.1, Math.PI * 1.9, 8), { ...o, width: (o.width || 10) * 0.7 });
  crayon(g, arcPts(x + s * 0.15, y - s * 0.02, s * 0.07, Math.PI * 1.1, Math.PI * 1.9, 8), { ...o, width: (o.width || 10) * 0.7 });
  crayon(g, loopPts(x, y + s * 0.18, s * 0.09, s * 0.11, 2, 5, 0.1, 10), o);
}
export function cake(g, x, y, s, o) {
  crayon(g, [[x - s * 0.5, y], [x + s * 0.5, y], [x + s * 0.5, y + s * 0.45], [x - s * 0.5, y + s * 0.45], [x - s * 0.5, y]], o);
  crayon(g, linePts(x - s * 0.5, y + s * 0.18, x + s * 0.5, y + s * 0.18, 10, 6, 2), { ...o, width: (o.width || 10) * 0.6 });
  for (const dx of [-0.25, 0, 0.25]) { crayon(g, linePts(x + dx * s, y, x + dx * s, y - s * 0.25, 3), o); crayon(g, loopPts(x + dx * s, y - s * 0.32, s * 0.04, s * 0.07, 2, 3, 0.1, 8), { ...o, color: '#ffb02e' }); }
}
export function crayonText(g, text, x, y, size, { color = '#111', seed = 1, t = 0, rot = 0, progress = 1 } = {}) {
  const r = rng(seed * 31 + boil(t) * 7);
  const shown = text.slice(0, Math.ceil(text.length * clamp(progress)));
  g.save(); g.translate(x, y); g.rotate(rot + (r() - .5) * 0.02); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${size}px Inter`; g.lineJoin = 'round';
  for (let p = 0; p < 3; p++) { g.globalAlpha = p === 0 ? 0.95 : 0.4; g.lineWidth = size * (p === 0 ? 0.08 : 0.04); g.strokeStyle = color; g.strokeText(shown, (r() - .5) * 4, (r() - .5) * 4); }
  g.globalAlpha = 0.85; g.fillStyle = color; g.fillText(shown, 0, 0);
  g.restore();
}

// ---- caption (one word at a time, like the reference) ----
export function caption(g, word, W, H, ai = false) {
  if (!word) return;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (ai) { let size = 92; g.font = `700 ${size}px Inter`; while (g.measureText(word).width > W * 0.86 && size > 40) { size -= 4; g.font = `700 ${size}px Inter`; }
    const y = H * 0.585; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#000'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.strokeText(word, W / 2, y);
    g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.fillText(word, W / 2, y); g.restore(); return; }
  let size = 104; g.font = `600 ${size}px Inter`;
  while (g.measureText(word).width > W * 0.86 && size > 40) { size -= 4; g.font = `600 ${size}px Inter`; }
  const y = H * 0.725;
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 10; g.shadowOffsetX = 4; g.shadowOffsetY = 6;
  g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineJoin = 'round'; g.strokeText(word, W / 2, y);
  g.fillStyle = '#ffffff'; g.fillText(word, W / 2, y);
  g.shadowColor = 'transparent'; g.fillText(word, W / 2, y);
  g.restore();
}
export function vignette(g, W, H, k = 0.45) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
