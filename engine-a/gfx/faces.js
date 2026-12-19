// gfx: drawn faces with a personality. Key = '<expr>#p<id>[|blink]'; the id picks eye shape, brows, mouth width,
// freckles, blush, glasses and lashes, so no two side characters share a face. Drawn on a 256 x 256 grid.
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function faceLook(id) {
  const r = rng(id * 7 + 3); r(); r();
  const pick = (a) => a[Math.floor(r() * a.length)];
  return {
    eye: pick(['oval', 'shine', 'big', 'dot', 'sleepy', 'lash', 'shine', 'big']),
    brow: pick(['thin', 'thick', 'none', 'arch', 'thin']),
    gap: 30 + r() * 14, eyeY: 108 + r() * 10, size: 0.85 + r() * 0.35, mouthW: 0.8 + r() * 0.45, mouthY: r() * 10,
    freckles: r() < 0.25, blush: r() < 0.35, glasses: r() < 0.22 ? pick(['round', 'square']) : null,
    iris: pick(['#3b2a1e', '#2d4f8a', '#2f6b3c', '#111111', '#5a3a1e']),
  };
}

export function personFace(g, key) {
  const [ex0, bl] = key.split('|'); const [expr, fst] = ex0.split('#'); const blink = bl === 'blink';
  const fm = /p(\d+)(?:-b(\d)-([0-9a-fA-F]{6}))?/.exec(fst) || [], f = faceLook(Number(fm[1]) || 0), beard = Number(fm[2] || 0), bcol = '#' + (fm[3] || '3b2414');
  g.scale(2, 2); g.clearRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = 128 - f.gap, R = 128 + f.gap, EY = f.eyeY, k = f.size, MY = 168 + f.mouthY, MW = f.mouthW;
  const ink = '#141414';
  if (f.blush || expr === 'shy') { g.fillStyle = 'rgba(255,105,120,0.32)'; for (const x of [L - 14, R + 14]) { g.beginPath(); g.ellipse(x, EY + 34, 17, 9, 0, 0, 7); g.fill(); } }
  if (f.freckles) { g.fillStyle = 'rgba(140,80,40,0.55)'; for (const [x, y] of [[-20, 30], [-10, 36], [-26, 38], [20, 30], [10, 36], [26, 38]]) { g.beginPath(); g.arc(128 + x + (x < 0 ? -f.gap + 30 : f.gap - 30), EY + y, 2.4, 0, 7); g.fill(); } }
  // ---- eyes ----
  const closed = (x, y, up) => { g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); if (up) g.arc(x, y + 10, 14 * k, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(x - 13 * k, y + 2); g.quadraticCurveTo(x, y + 9, x + 13 * k, y + 2); } g.stroke(); };
  const eye = (x, y, side) => {
    if (blink) return closed(x, y, false);
    if (expr === 'happy' || expr === 'talkhappy') return closed(x, y, true);
    const wide = ['shock', 'scared', 'surprised'].includes(expr) ? 1.25 : 1;
    if (f.eye === 'dot') { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, 7 * k * wide, 9 * k * wide, 0, 0, 7); g.fill(); return; }
    if (f.eye === 'big' || wide > 1) {
      g.fillStyle = '#fbfbfb'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 15 * k * wide, 19 * k * wide, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = f.iris; g.beginPath(); g.ellipse(x + side * 1.5, y + 3, 9 * k, 11 * k, 0, 0, 7); g.fill();
      g.fillStyle = ink; g.beginPath(); g.ellipse(x + side * 1.5, y + 3, 5 * k, 6.5 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3 + side * 1.5, y - 2, 3.2 * k, 0, 7); g.fill(); return;
    }
    g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, 10 * k, 16 * k, 0, 0, 7); g.fill();
    if (f.eye === 'shine' || f.eye === 'lash') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 3 * k, y - 6 * k, 3.6 * k, 4.6 * k, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 3 * k, y + 6 * k, 1.8 * k, 0, 7); g.fill(); }
    if (f.eye === 'sleepy') { g.fillStyle = 'rgba(0,0,0,0)'; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(x - 14 * k, y - 18 * k, 28 * k, 13 * k); g.restore(); g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12 * k, y - 5 * k); g.lineTo(x + 12 * k, y - 5 * k); g.stroke(); }
    if (f.eye === 'lash') { g.strokeStyle = ink; g.lineWidth = 3.5; for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(x + side * 8 * k, y - 10 * k); g.lineTo(x + side * (14 + a * 6) * k, y - (16 - a * 6) * k); g.stroke(); } }
  };
  eye(L, EY, -1); eye(R, EY, 1);
  // ---- brows ----
  const bro = (x1, y1, x2, y2, w) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const bw = f.brow === 'thick' ? 9 : f.brow === 'none' ? 0 : 5.5, by = EY - 26 * k;
  const tin = expr === 'angry' ? 9 : ['worried', 'scared', 'talkworried', 'shy'].includes(expr) ? -9 : 0; // inner end down (angry) / up (worried)
  const lift = ['shock', 'surprised', 'scared'].includes(expr) ? -8 : 0;
  for (const [x, s] of [[L, -1], [R, 1]]) {
    if (!bw && !tin) continue; const w = bw || 5;
    if (f.brow === 'arch' && !tin) { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.arc(x, by + 14 + lift, 16, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else bro(x - s * 15, by + lift + tin, x + s * 15, by + lift - tin * 0.3, w);
  }
  // ---- beard: 1 stubble, 2 full beard, 3 moustache, 4 goatee ----
  if (beard) drawBeard(g, beard, bcol, MY, MW);
  // ---- mouth ----
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 6.5;
  const red = (w, h) => { g.fillStyle = ink; g.beginPath(); g.moveTo(128 - w, MY - 6); g.quadraticCurveTo(128, MY + h * 1.25, 128 + w, MY - 6); g.closePath(); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, MY + h * 0.42, w * 0.5, h * 0.28, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(128 - w * 0.62, MY - 5, w * 1.24, 5); };
  switch (expr) {
    case 'smile': g.beginPath(); g.moveTo(128 - 22 * MW, MY - 4); g.quadraticCurveTo(128, MY + 16, 128 + 22 * MW, MY - 4); g.stroke(); break;
    case 'happy': case 'grin': red(24 * MW, 26); break;
    case 'talk': case 'talkworried': case 'talkhappy': g.beginPath(); g.ellipse(128, MY + 2, 13 * MW, 12, 0, 0, 7); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, MY + 8, 8 * MW, 5, 0, 0, 7); g.fill(); break;
    case 'shock': case 'surprised': case 'scared': g.beginPath(); g.ellipse(128, MY + 6, 13, 20, 0, 0, 7); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, MY + 16, 8, 7, 0, 0, 7); g.fill(); break;
    case 'worried': case 'angry': g.beginPath(); g.arc(128, MY + 22, 20 * MW, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
    case 'smirk': g.beginPath(); g.moveTo(108, MY + 4); g.quadraticCurveTo(134, MY + 14, 152, MY - 6); g.stroke(); break;
    case 'shy': g.beginPath(); g.moveTo(116, MY + 4); g.quadraticCurveTo(128, MY, 140, MY + 4); g.stroke(); break;
    default: g.beginPath(); g.moveTo(128 - 16 * MW, MY + 2); g.quadraticCurveTo(128, MY + 6, 128 + 16 * MW, MY + 1); g.stroke();
  }
  // ---- glasses ----
  if (f.glasses) { g.strokeStyle = '#1c1c1c'; g.lineWidth = 5; const rr = 22 * k;
    for (const x of [L, R]) { g.beginPath(); if (f.glasses === 'round') g.arc(x, EY + 1, rr, 0, 7); else g.roundRect(x - rr, EY - rr * 0.75, rr * 2, rr * 1.5, 6); g.stroke(); g.fillStyle = 'rgba(200,230,255,0.18)'; g.fill(); }
    g.beginPath(); g.moveTo(L + rr, EY - 2); g.quadraticCurveTo(128, EY - 10, R - rr, EY - 2); g.stroke(); }
}

function drawBeard(g, type, col, MY, MW) {
  // beards are drawn as many short hair strokes in a lighter and a darker shade of the colour, never one flat shape
  const r = rng(7), c = hexRgb(col), shade = (k, a) => `rgba(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)},${a})`;
  const strokes = (n, inside, len, w, alpha) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * 256, y = 100 + r() * 156; if (!inside(x, y)) continue; const k = 0.62 + r() * 0.5; g.strokeStyle = shade(Math.min(k, 1.08), alpha * (0.6 + r() * 0.4)); g.lineWidth = w * (0.7 + r() * 0.6); const a = Math.PI / 2 + (x - 128) / 260 + (r() - 0.5) * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); } };
  const jaw = new Path2D(); jaw.moveTo(20, 122); jaw.quadraticCurveTo(24, 234, 128, 248); jaw.quadraticCurveTo(232, 234, 236, 122); jaw.lineTo(210, 128); jaw.quadraticCurveTo(204, 198, 128, MY + 28); jaw.quadraticCurveTo(52, 198, 46, 128); jaw.closePath();
  const inJaw = (x, y) => g.isPointInPath(jaw, x * 2, y * 2); // the context is scaled by 2
  g.save();
  if (type === 1) { g.save(); g.clip(jaw); g.fillStyle = shade(0.9, 0.16); g.fillRect(0, 0, 256, 256); g.restore(); strokes(1400, inJaw, 2.6, 1.6, 0.45); }
  if (type === 2) { g.save(); g.clip(jaw); g.fillStyle = shade(0.72, 0.85); g.fillRect(0, 0, 256, 256); g.restore(); strokes(2600, inJaw, 9, 2.6, 0.9); }
  const mous = new Path2D(); for (const s of [-1, 1]) { mous.moveTo(128, MY - 12); mous.quadraticCurveTo(128 + s * 26 * MW, MY - 24, 128 + s * 40 * MW, MY - 3); mous.quadraticCurveTo(128 + s * 22 * MW, MY - 7, 128, MY - 4); mous.closePath(); }
  if (type === 2 || type === 3) { g.fillStyle = shade(0.72, 0.9); g.fill(mous); strokes(900, (x, y) => g.isPointInPath(mous, x * 2, y * 2), 6, 2.2, 0.95); }
  if (type === 4) { const gt = new Path2D(); gt.ellipse(128, MY + 22, 16, 14, 0, 0, 7); for (const s of [-1, 1]) gt.ellipse(128 + s * 14, MY - 9, 14, 5, s * -0.2, 0, 7); g.fillStyle = shade(0.8, 0.9); g.fill(gt); strokes(700, (x, y) => g.isPointInPath(gt, x * 2, y * 2), 4, 2, 0.9); }
  g.restore();
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
