import * as THREE from 'three';
import { personFace } from './faces.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeModelChar, hasModel, autoStyle } from './model.js';
export { THREE };

// ---------- utils ----------
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true, nearest = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
  if (nearest) { t.magFilter = THREE.NearestFilter; }
  return t;
}
const texCache = new Map();
function cached(key, fn) { if (!texCache.has(key)) texCache.set(key, fn()); return texCache.get(key); }

// ---------- textures ----------
export function woodTex(base = '#8a5a35', { planks = 4, repeat = [1, 1], seed = 1, rot = false } = {}) {
  const t = canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    const pw = w / planks;
    for (let p = 0; p < planks; p++) {
      g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,220'},${r() * 0.1})`; g.fillRect(p * pw, 0, pw, h);
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = `rgba(50,25,8,${0.06 + r() * 0.14})`; g.lineWidth = 0.8 + r() * 2.2; g.beginPath();
        const x0 = p * pw + r() * pw, a = 1 + r() * 5, f = 0.01 + r() * 0.03, ph = r() * 9;
        for (let y = 0; y <= h; y += 8) { const x = x0 + Math.sin(y * f + ph) * a; y === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = 'rgba(25,12,4,0.55)'; g.fillRect(p * pw, 0, 3, h);
      const seam = r() * h; g.fillRect(p * pw, seam, pw, 2);
    }
  }, { repeat });
  if (rot) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
  return t;
}
export function sidingTex(base = '#e9e2d2', { repeat = [1, 1] } = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const y = i * h / n;
      const gr = g.createLinearGradient(0, y, 0, y + h / n);
      gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.15, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.06)');
      g.fillStyle = gr; g.fillRect(0, y, w, h / n);
    }
    const r = rng(7); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 6 + r() * 20, 1); }
  }, { repeat });
}
export function grassTex(repeat = [20, 20], base = '#4f8a3a') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,60,10' : '140,200,90'},${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2 + r() * 4); }
  }, { repeat });
}
export function concreteTex(repeat = [4, 4], base = '#bdb8ad', tiles = true) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
    if (tiles) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }
  }, { repeat });
}
export function asphaltTex(repeat = [2, 20]) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3c3c40'; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = '#e8c547'; g.fillRect(w / 2 - 4, 0, 8, h * 0.55);
  }, { repeat });
}
export function wallpaperTex(base = '#c9b79c', stripe = 'rgba(255,255,255,0.12)', repeat = [6, 2]) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = stripe; g.fillRect(0, 0, w / 3, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 10; y < h; y += 32) for (let x = w / 2; x < w; x += 64) { g.beginPath(); g.arc(x + 20, y, 5, 0, 7); g.fill(); }
  }, { repeat });
}
export function carpetTex(repeat = [6, 6]) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1b1238'; g.fillRect(0, 0, w, h); const r = rng(11);
    const cols = ['#ff3fa4', '#2fe6ff', '#ffe23a', '#7c4dff', '#3cff7a'];
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = cols[i % cols.length]; g.lineWidth = 4; g.globalAlpha = 0.55; const x = r() * w, y = r() * h;
      if (i % 3 === 0) { g.beginPath(); g.arc(x, y, 8 + r() * 10, 0, 7); g.stroke(); }
      else if (i % 3 === 1) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y + 10); g.lineTo(x + 5, y + 25); g.closePath(); g.stroke(); }
      else { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(x + k * 8, y + (k % 2) * 10); g.stroke(); }
    }
    g.globalAlpha = 1;
  }, { repeat });
}
export function brickTex(repeat = [4, 4], base = '#8e3b2e') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, w, h); const r = rng(13);
    const bh = 32, bw = 64;
    for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) {
      const off = (y / bh) % 2 ? bw / 2 : 0; g.fillStyle = base; g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
    }
  }, { repeat });
}
export function skyTex(night = true) {
  return cached('sky' + night, () => canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#02031a'); gr.addColorStop(0.35, '#060b3a'); gr.addColorStop(0.5, '#13226b'); gr.addColorStop(1, '#0a0f30'); }
    else { gr.addColorStop(0, '#3d8de8'); gr.addColorStop(0.45, '#8cc4ff'); gr.addColorStop(0.5, '#d9ecff'); gr.addColorStop(1, '#a9c9e8'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(21);
    if (night) {
      for (let i = 0; i < 900; i++) { const y = r() * h * 0.5; g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.06 ? 3 : 1.6; g.fillRect(r() * w, y, s, s); }
      g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(w * 0.62, h * 0.18, 26, 0, 7); g.fill();
    } else {
      for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.12 + r() * 0.3); g.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + k * 22, y + Math.sin(k) * 8, 22 + r() * 14, 0, 7); g.fill(); } }
    }
  }, { repeat: [1, 1] }));
}

// ---------- faces ----------
function redMouth(g, cx, cy, rw, rh) { g.save(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(cx - rw, cy); g.quadraticCurveTo(cx, cy + rh * 2, cx + rw, cy); g.closePath(); g.fill();
  g.clip(); g.fillStyle = '#e0333c'; g.beginPath(); g.ellipse(cx, cy + rh * 1.05, rw * 0.62, rh * 0.5, 0, 0, 7); g.fill(); g.restore(); }
export function faceTex(key) {
  if (/#p\d/.test(key)) return cached('face' + key, () => canvasTex(512, 512, (g) => personFace(g, key)));
  return cached('face' + key, () => canvasTex(512, 512, (g) => {
    const [ex0, bl] = key.split('|'); const [expr, fst] = ex0.split('#'); const loop = fst === 'loop' || fst === 'av'; const av = fst === 'av'; const blink = bl === 'blink'; const w = 256, h = 256; g.scale(2, 2); if (loop && !av) g.translate(0, 16);
    g.clearRect(0, 0, w, h); g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineCap = 'round'; g.lineJoin = 'round';
    const eye = (x, y, rx, ry) => { if (loop) { rx *= av ? 1.35 : 1.2; ry *= av ? 1.55 : 1.4; } if (blink) { g.save(); g.lineWidth = 6; g.beginPath(); g.moveTo(x - rx - 2, y + 2); g.quadraticCurveTo(x, y + 8, x + rx + 2, y + 2); g.stroke(); g.restore(); return; } g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); if (loop) return; g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x - rx * 0.3, y - ry * 0.4, Math.max(2, rx * 0.3), 0, 7); g.fill(); g.fillStyle = '#111'; };
    const brow = (x1, y1, x2, y2) => { g.lineWidth = 9; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const L = 92, R = 164, EY = 112;
    switch (expr) {
      case 'smile':
        eye(L, EY, 11, 18); eye(R, EY, 11, 18); redMouth(g, 128, 152, 34, 30); break;
      case 'happy':
        g.lineWidth = 10; g.beginPath(); g.arc(L, EY + 10, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(R, EY + 10, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        redMouth(g, 128, 150, 38, 40); break;
      case 'neutral':
        eye(L, EY, 11, 18); eye(R, EY, 11, 18); g.lineWidth = 8; g.beginPath(); g.moveTo(108, 170); g.lineTo(148, 170); g.stroke(); break;
      case 'worried':
        eye(L, EY + 4, 11, 17); eye(R, EY + 4, 11, 17); brow(70, 82, 108, 70); brow(186, 82, 148, 70);
        g.lineWidth = 8; g.beginPath(); g.arc(128, 190, 24, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
      case 'confused':
        eye(L, EY + 4, 11, 17); eye(R, EY, 13, 20); brow(70, 80, 110, 78); brow(146, 64, 186, 74);
        g.lineWidth = 8; g.beginPath(); g.moveTo(104, 175); g.quadraticCurveTo(120, 165, 134, 175); g.quadraticCurveTo(146, 184, 156, 172); g.stroke(); break;
      case 'scared':
        if (!blink) { g.fillStyle = '#fff'; g.lineWidth = 6; for (const x of [L, R]) { g.beginPath(); g.ellipse(x, EY, 20, 25, 0, 0, 7); g.fill(); g.stroke(); } }
        g.fillStyle = '#111'; eye(L, EY + 3, blink ? 16 : 6, 7); eye(R, EY + 3, blink ? 16 : 6, 7); brow(66, 76, 108, 66); brow(190, 76, 148, 66);
        g.beginPath(); g.ellipse(128, 182, 18, 26, 0, 0, 7); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, 194, 12, 11, 0, 0, 7); g.fill(); break;
      case 'shock':
        eye(L, EY, 11, 19); eye(R, EY, 11, 19); g.fillStyle = '#111'; g.beginPath(); g.ellipse(128, 180, 15, 28, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(128, 176, 8, 18, 0, 0, 7); g.fill(); break;
      case 'whisper':
        eye(L, EY + 4, 11, 17); eye(R, EY + 4, 11, 17); brow(70, 80, 108, 70); brow(186, 80, 148, 70);
        g.lineWidth = 7; g.beginPath(); g.ellipse(128, 180, 10, 12, 0, 0, 7); g.stroke(); break;
      case 'singing':
        g.lineWidth = 10; g.beginPath(); g.arc(L, EY + 10, 15, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(R, EY + 10, 15, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.beginPath(); g.ellipse(128, 172, 20, 24, 0, 0, 7); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, 184, 13, 11, 0, 0, 7); g.fill(); break;
      case 'copy': // the one behind the glass: blank stare, too-wide smile
        eye(L, EY, 9, 9); eye(R, EY, 9, 9); g.lineWidth = 6; g.beginPath(); g.moveTo(84, 168); g.quadraticCurveTo(128, 186, 172, 168); g.stroke(); break;
      case 'angry':
        eye(L, EY + 6, 11, 16); eye(R, EY + 6, 11, 16); brow(68, 72, 110, 90); brow(188, 72, 146, 90);
        g.lineWidth = 8; g.beginPath(); g.arc(128, 196, 26, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
      case 'grin':
        eye(L, EY, 12, 19); eye(R, EY, 12, 19); g.lineWidth = 7; g.beginPath(); g.moveTo(112, 172); g.quadraticCurveTo(134, 188, 158, 166); g.stroke(); break;
      case 'smirk':
        eye(L, EY + 2, 11, 17); eye(R, EY + 2, 11, 17); g.lineWidth = 7; g.beginPath(); g.moveTo(150, 74); g.quadraticCurveTo(170, 56, 192, 70); g.stroke();
        g.lineWidth = 7; g.beginPath(); g.moveTo(104, 178); g.quadraticCurveTo(136, 192, 158, 166); g.stroke(); break;
      case 'grin':
        eye(L, EY, 11, 18); eye(R, EY, 11, 18); redMouth(g, 128, 150, 46, 40); break;
      case 'talk': case 'talkworried': case 'talkhappy': // open mouth for speaking lines
        if (expr === 'talkhappy') { g.lineWidth = 10; g.beginPath(); g.arc(L, EY + 10, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(R, EY + 10, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        else { eye(L, EY + 2, 11, 18); eye(R, EY + 2, 11, 18); if (expr === 'talkworried') { brow(70, 82, 108, 70); brow(186, 82, 148, 70); } }
        g.fillStyle = '#111'; g.beginPath(); g.ellipse(128, 172, 17, 15, 0, 0, 7); g.fill(); g.fillStyle = '#d8323a'; g.beginPath(); g.ellipse(128, 179, 10, 6, 0, 0, 7); g.fill(); break;
      case 'shy': // looking down, embarrassed
        g.lineWidth = 8; g.beginPath(); g.arc(L, EY + 6, 12, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); g.beginPath(); g.arc(R, EY + 6, 12, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); brow(72, 80, 108, 72); brow(184, 80, 148, 72);
        g.fillStyle = 'rgba(255,90,110,0.45)'; g.beginPath(); g.ellipse(70, 150, 18, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(186, 150, 18, 10, 0, 0, 7); g.fill(); g.fillStyle = '#111';
        g.lineWidth = 7; g.beginPath(); g.moveTo(112, 178); g.quadraticCurveTo(128, 172, 144, 178); g.stroke(); break;
      default:
        eye(L, EY, 11, 18); eye(R, EY, 11, 18);
    }
  }));
}

function shirtTex(base, pattern, accent) {
  return cached(`shirt${base}${pattern}${accent}`, () => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (pattern === 'stripes') { g.fillStyle = accent; for (let y = 0; y < h; y += 24) g.fillRect(0, y, w, 11); }
    if (pattern === 'hoodie') { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(24, 78, 80, 36); g.fillStyle = accent; g.fillRect(48, 0, 5, 44); g.fillRect(75, 0, 5, 44); }
    if (pattern === 'sweater') { g.fillStyle = accent; g.fillRect(0, 96, w, 8); g.fillRect(0, 110, w, 4); g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(64, 30); g.lineTo(88, 0); g.fill(); }
    if (pattern === 'buttons') { g.fillStyle = accent; for (let y = 20; y < h; y += 26) { g.beginPath(); g.arc(64, y, 5, 0, 7); g.fill(); } g.fillRect(62, 0, 4, h); }
    }, { repeat: [1, 1] }));
}
function pantsTex(base, jeans) {
  return cached('pants' + base + jeans, () => canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (jeans) { const r = rng(2); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.07})`; g.fillRect(r() * w, r() * h, 1, 3); } g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(w - 3, 0, 3, h); }
  }));
}

// ---------- characters ----------
export function lam(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, ...opts }); }

export function makeChar(o = {}) {
  const { skin = '#f0c29b', shirt = '#c0392b', pattern = null, accent = '#fff', pants = '#2d3e66', jeans = true,
    shoes = '#ffffff', shoeAccent = '#e53935', hair = '#4a2f1b', hairStyle = 'short', expr = 'neutral', scale = 1, kid = false, bow = null, faceStyle = '', sole = '#f1f1f1' } = o; const FS = faceStyle ? '#' + faceStyle : '';
  if (o.model && hasModel()) { // LoopKid's Roblox model; 'auto' = a look built from the character's own colours
    let hair = null;
    if (o.model !== 'loopkid') { const donor = makeChar({ ...o, model: null, scale: 1, kid: false }); ALL_CHARS.pop(); hair = donor.head.children.find((c) => c.isGroup) || null; if (hair) hair.removeFromParent(); }
    const style = o.model === 'auto' ? autoStyle(o) : o.model;
    const ch = makeModelChar(style, { scale: scale * (kid ? 0.8 : 1), skin, hair, faceTex, expr }); ch.expr = expr; ALL_CHARS.push(ch); return ch;
  }
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const std = (p) => new THREE.MeshStandardMaterial({ roughness: 0.55, ...p });
  const shirtMat = std({ map: shirtTex(shirt, pattern, accent) });
  const sleeveMat = std({ map: shirtTex(shirt, pattern === 'stripes' ? 'stripes' : null, accent) });
  const skinMat = std({ color: skin, roughness: 0.55 }), pantMat = std({ map: pantsTex(pants, jeans) }), shoeMat = std({ color: shoes, roughness: 0.6 }), hairMat = std({ color: hair, roughness: 0.62 });
  const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const RB = (w, h, d, r = 0.07, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);
  const mkLimb = (x, y, top, bot, topMat, botMat, isLeg) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); body.add(g);
    add(RB(0.97, top + 0.04, 0.97), topMat, g, 0, -top / 2, 0);
    add(RB(0.95, bot, 0.95, 0.1), botMat, g, 0, -top - bot / 2, 0);
    if (isLeg) { add(RB(0.99, 0.1, 0.99, 0.03), std({ color: shoeAccent }), g, 0, -top - 0.08, 0); add(RB(0.96, 0.08, 1.02, 0.03), std({ color: sole }), g, 0, -top - bot + 0.04, 0.01); }
    return g;
  };
  const legL = mkLimb(-0.5, 2, 1.68, 0.32, pantMat, shoeMat, true), legR = mkLimb(0.5, 2, 1.68, 0.32, pantMat, shoeMat, true);
  const torsoMats = [sleeveMat, sleeveMat, sleeveMat, sleeveMat, shirtMat, sleeveMat];
  const torso = add(RB(2, 2, 1, 0.08), sleeveMat, body, 0, 3, 0);
  const front = add(new THREE.PlaneGeometry(1.86, 1.86), shirtMat, body, 0, 3, 0.501); front.castShadow = false;
  const armL = mkLimb(-1.5, 4, 1.4, 0.6, sleeveMat, skinMat), armR = mkLimb(1.5, 4, 1.4, 0.6, sleeveMat, skinMat);
  const head = new THREE.Group(); head.position.set(0, 4, 0); body.add(head);
  add(new RoundedBoxGeometry(1.32, 1.22, 1.22, 6, 0.44), skinMat, head, 0, 0.66, 0);
  add(new THREE.CylinderGeometry(0.3, 0.32, 0.2, 16), skinMat, head, 0, 0.06, 0);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex(expr + FS), transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), faceMat); face.position.set(0, 0.62, 0.632); head.add(face);
  // ---- hair: rounded caps that hug the head ----
  const hg = new THREE.Group(); head.add(hg);
  const HB = (w, h, d, r, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = add(new RoundedBoxGeometry(w, h, d, 5, r), hairMat, hg, x, y, z); m.rotation.set(rx, ry, rz); return m; };
  const HS = (rad, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(new THREE.SphereGeometry(rad, 20, 14), hairMat, hg, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const cap = (back = 0.9) => { HB(1.44, 0.62, 1.4, 0.3, 0, 1.17, -0.04); HB(1.44, back, 0.46, 0.2, 0, 1.25 - back / 2, -0.47); HB(0.2, 0.62, 0.95, 0.09, -0.67, 0.95, -0.17); HB(0.2, 0.62, 0.95, 0.09, 0.67, 0.95, -0.17); };
  if (hairStyle === 'short') { cap(); HB(0.62, 0.34, 0.34, 0.15, -0.32, 1.2, 0.52, 0.5, 0, 0.25); HB(0.62, 0.32, 0.34, 0.15, 0.22, 1.22, 0.53, 0.5, 0, -0.2); HB(0.42, 0.28, 0.3, 0.12, 0.55, 1.13, 0.48, 0.4, 0, -0.5); }
  if (hairStyle === 'curly') { cap(0.8); const r = rng(8); for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, rr = r() * 0.55; HS(0.27 + r() * 0.06, Math.cos(a) * rr, 1.38 + r() * 0.12, Math.sin(a) * rr - 0.05); } for (let i = 0; i < 5; i++) HS(0.24, -0.5 + i * 0.25, 1.24, 0.5 - Math.abs(i - 2) * 0.05, 1, 0.85, 0.8); }
  if (hairStyle === 'spiky') { cap(0.8); const r = rng(4); for (let i = 0; i < 11; i++) { const c = add(new THREE.ConeGeometry(0.24, 0.62, 10), hairMat, hg, -0.5 + (i % 4) * 0.33, 1.52, -0.45 + Math.floor(i / 4) * 0.42); c.rotation.set(-0.5 + r() * 0.3, 0, (r() - 0.5) * 0.7); } for (const x of [-0.35, 0, 0.32]) { const c = add(new THREE.ConeGeometry(0.2, 0.5, 10), hairMat, hg, x, 1.22, 0.55); c.rotation.set(1.9, 0, (x) * 0.8); } }
  if (hairStyle === 'long' || hairStyle === 'bob') { cap(1.6); HB(0.3, 1.45, 1.05, 0.14, -0.72, 0.62, -0.1); HB(0.3, 1.45, 1.05, 0.14, 0.72, 0.62, -0.1); HB(1.2, 0.3, 0.36, 0.14, -0.12, 1.2, 0.52, 0.45, 0, 0.12);
    if (hairStyle === 'long') HB(1.5, 1.4, 0.4, 0.18, 0, -0.1, -0.5); }
  if (hairStyle === 'dad') { HB(1.42, 0.42, 1.38, 0.2, 0, 1.24, -0.06); HB(1.42, 0.7, 0.36, 0.16, 0, 1.0, -0.5); HB(0.16, 0.45, 0.9, 0.07, -0.67, 1.0, -0.2); HB(0.16, 0.45, 0.9, 0.07, 0.67, 1.0, -0.2); HB(1.3, 0.22, 0.3, 0.1, 0.05, 1.32, 0.48, 0.3); }
  if (hairStyle === 'alien') { // lime alien beanie: three eyes, two pointed ear flaps, small antenna
    HB(1.5, 0.72, 1.46, 0.34, 0, 1.2, -0.02); HB(1.5, 0.5, 0.5, 0.2, 0, 0.98, -0.5); HB(1.52, 0.2, 1.48, 0.1, 0, 0.92, -0.02);
    for (const sx of [-1, 1]) { const e = add(new THREE.ConeGeometry(0.22, 0.6, 4), hairMat, hg, sx * 0.62, 1.62, 0); e.rotation.z = -sx * 0.45; e.rotation.y = Math.PI / 4; }
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), hairMat, hg, 0, 1.78, 0); add(new THREE.SphereGeometry(0.12, 12, 10), hairMat, hg, 0, 2.05, 0);
    const eyeW = std({ color: '#ffffff', roughness: 0.3 }), eyeB = std({ color: '#111111', roughness: 0.2 });
    for (const [x, y, r] of [[-0.36, 1.3, 0.16], [0, 1.36, 0.18], [0.36, 1.3, 0.16]]) { const w = add(new THREE.SphereGeometry(r, 16, 12), eyeW, hg, x, y, 0.7); w.scale.z = 0.4; const b = add(new THREE.SphereGeometry(r * 0.55, 12, 10), eyeB, hg, x, y - 0.02, 0.76); b.scale.z = 0.4; }
  }
  if (hairStyle === 'loophood') { // LoopKid: full lime hood, three big eyes on the forehead, pointed ears, antenna
    HB(1.8, 1.02, 1.5, 0.46, 0, 1.44, -0.13); HB(1.74, 0.24, 0.2, 0.09, 0, 1.04, 0.6);
    for (const sx of [-1, 1]) { HB(0.28, 1.12, 1.5, 0.13, sx * 0.8, 0.52, -0.08); HB(0.24, 1.0, 0.2, 0.09, sx * 0.78, 0.52, 0.6);
      const e = add(new THREE.ConeGeometry(0.32, 0.85, 4), hairMat, hg, sx * 1.12, 1.08, -0.05); e.rotation.set(0, 0, -sx * (Math.PI / 2 - 0.55)); e.scale.z = 0.45; }
    HB(1.74, 1.05, 0.3, 0.13, 0, 0.55, -0.8);
    const st = add(new THREE.CylinderGeometry(0.065, 0.075, 0.6, 10), hairMat, hg, 0.06, 2.18, -0.08); st.rotation.z = -0.22; add(new THREE.SphereGeometry(0.18, 16, 12), hairMat, hg, 0.13, 2.5, -0.08);
    const eyeW = std({ color: '#d9d9d9', roughness: 0.85 }), eyeB = std({ color: '#111111', roughness: 0.6 });
    for (const [x, y, r] of [[-0.5, 1.48, 0.25], [0, 1.56, 0.28], [0.5, 1.48, 0.25]]) { const w = add(new THREE.CylinderGeometry(r, r, 0.14, 24), eyeW, hg, x, y, 0.66); w.rotation.x = Math.PI / 2 - 0.3; w.rotation.z = -x * 0.5;
      const b = add(new THREE.CylinderGeometry(r * 0.46, r * 0.46, 0.06, 18), eyeB, hg, x * 0.9, y - 0.01, 0.74); b.rotation.x = Math.PI / 2 - 0.3; b.rotation.z = -x * 0.5; }
  }
  if (hairStyle === 'aviator') { // new LoopKid: rounded lime aviator cap, goggles on the forehead, dark green ear flaps
    const dome = add(new THREE.SphereGeometry(0.84, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hairMat, hg, 0, 1.12, -0.02); dome.scale.set(1, 0.88, 0.96);
    HB(1.66, 0.2, 1.56, 0.09, 0, 1.13, -0.02); HB(1.5, 0.8, 0.3, 0.13, 0, 0.75, -0.66);
    const seam = std({ color: '#86c41c' }); for (const sx of [-1, 1]) { const s = add(new THREE.TorusGeometry(0.83, 0.025, 6, 40, Math.PI), seam, hg, sx * 0.0, 1.12, -0.02); s.rotation.y = Math.PI / 2; s.scale.set(0.96, 0.88, 1); break; }
    const flap = std({ color: '#2f6e25', roughness: 0.8 });
    for (const sx of [-1, 1]) add(new RoundedBoxGeometry(0.26, 0.95, 0.72, 5, 0.12), flap, hg, sx * 0.8, 0.66, 0.02);
    const strap = std({ color: '#7a4a22', roughness: 0.7 }), lens = std({ color: '#ffa21a', roughness: 0.25, emissive: '#7a3d00', emissiveIntensity: 0.25 });
    const band = add(new THREE.TorusGeometry(0.8, 0.055, 8, 48), strap, hg, 0, 1.34, -0.02); band.rotation.x = Math.PI / 2; band.scale.set(1, 0.95, 1);
    for (const sx of [-1, 1]) { const gg = new THREE.Group(); gg.position.set(sx * 0.31, 1.42, 0.7); gg.rotation.set(-0.5, sx * 0.3, 0); hg.add(gg);
      add(new THREE.TorusGeometry(0.23, 0.065, 10, 24), strap, gg, 0, 0, 0); const l = add(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 24), lens, gg, 0, 0, 0); l.rotation.x = Math.PI / 2; }
    add(new RoundedBoxGeometry(0.2, 0.1, 0.08, 2, 0.03), strap, hg, 0, 1.42, 0.76);
  }
  if (bow) { const bm = std({ color: bow }); const bg = new THREE.Group(); bg.position.set(0.42, 1.48, 0.15); bg.rotation.z = -0.3; hg.add(bg); for (const sx of [-1, 1]) { const m = add(new THREE.SphereGeometry(0.2, 16, 12), bm, bg, sx * 0.2, 0, 0); m.scale.set(1.2, 0.8, 0.6); } add(new THREE.SphereGeometry(0.1, 12, 10), bm, bg, 0, 0, 0.04); }
  root.scale.setScalar(scale * (kid ? 0.8 : 1));
  const seed = Math.random() * 100;
  const ch = { root, body, head, torso, armL, armR, legL, legR, faceMat, expr, seed, busy: false,
    FS, setExpr(e) { if (ch.expr !== e) { ch.expr = e; faceMat.map = faceTex(e + FS); faceMat.needsUpdate = true; } },
    pose() { for (const p of [armL, armR, legL, legR, head]) p.rotation.set(0, 0, 0); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); },
  };
  ALL_CHARS.push(ch);
  return ch;
}
export const ALL_CHARS = [];
const sn = (t, s) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.1 + s * 1.7) * 0.3 + Math.sin(t * 0.7 + s * 2.3) * 0.2; // smooth noise
// natural secondary motion layered on top of every pose: breathing, weight shift, head drift, blinking
export function life(ch, t) {
  if (ch.statue) return; // statues hold still
  const s = ch.seed;
  ch.body.position.y += Math.sin(t * 2.4 + s) * 0.025;
  ch.body.rotation.z += sn(t * 0.6, s) * 0.025;
  ch.head.rotation.y += sn(t * 0.8, s + 3) * 0.12; ch.head.rotation.x += sn(t * 0.7, s + 5) * 0.05; ch.head.rotation.z += sn(t * 0.5, s + 7) * 0.04;
  ch.armL.rotation.z += -0.06 - (Math.sin(t * 2.4 + s) * 0.5 + 0.5) * 0.04; ch.armR.rotation.z += 0.06 + (Math.sin(t * 2.4 + s) * 0.5 + 0.5) * 0.04;
  ch.armL.rotation.x += sn(t * 0.9, s + 11) * 0.05; ch.armR.rotation.x += sn(t * 0.9, s + 13) * 0.05;
  const bt = (t + s) % 3.3; const blink = bt < 0.12 && !['happy', 'singing'].includes(ch.expr);
  const key = ch.expr + (ch.FS || '') + (blink ? '|blink' : ''); if (ch._face !== key) { ch._face = key; ch.faceMat.map = faceTex(key); ch.faceMat.needsUpdate = true; }
}
export function walk(ch, t, amp = 0.6, speed = 7) {
  const s = Math.sin(t * speed); ch.legL.rotation.x = s * amp; ch.legR.rotation.x = -s * amp; ch.armL.rotation.x = -s * amp * 0.75; ch.armR.rotation.x = s * amp * 0.75;
  ch.body.position.y = (1 - Math.abs(Math.cos(t * speed))) * 0.12; ch.body.rotation.y = s * 0.06; ch.body.rotation.z = Math.cos(t * speed) * 0.03; ch.head.rotation.y = -s * 0.05;
}
export function idle(ch, t, k = 1) { ch.body.position.y = Math.sin(t * 2) * 0.03 * k; ch.armL.rotation.z = -0.05 - Math.sin(t * 2) * 0.02; ch.armR.rotation.z = 0.05 + Math.sin(t * 2) * 0.02; }

// ---------- props ----------
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
}
export function plane(w, h, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.receiveShadow = true; if (parent) parent.add(m); return m;
}

function grilleTex() {
  return cached('grille', () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9c9a3'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a18';
    for (let y = 8; y < h; y += 14) for (let x = 8 + ((y / 14) % 2) * 7; x < w; x += 14) { g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); }
  }));
}
function dialTex(red) {
  return cached('dial' + red, () => canvasTex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, red ? '#ff5a3c' : '#ffd27a'); gr.addColorStop(1, red ? '#a3120a' : '#f0a43c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,20,0,0.8)'; g.lineWidth = 3; g.fillStyle = 'rgba(60,20,0,0.85)';
    g.font = 'bold 18px Inter'; for (let i = 0; i <= 10; i++) { const x = 20 + i * 21.6; g.beginPath(); g.moveTo(x, 30); g.lineTo(x, i % 2 ? 44 : 54); g.stroke(); if (i % 2 === 0) g.fillText(String(54 + i * 10), x - 10, 80); }
    g.fillStyle = red ? '#300' : '#7a1a00'; g.fillRect(150, 14, 5, 100);
  }, { repeat: [1, 1] }));
}
export function makeRadio() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#6b3b1f', { planks: 2, seed: 3, rot: true }) });
  box(2.6, 1.5, 1, wood, 0, 0.75, 0, g);
  box(2.7, 0.12, 1.08, lam('#3b2010'), 0, 1.52, 0, g);
  const gr = plane(1.15, 1.05, new THREE.MeshStandardMaterial({ map: grilleTex() }), -0.6, 0.78, 0.505, g);
  const dialMat = new THREE.MeshBasicMaterial({ map: dialTex(false) });
  const dial = plane(1.0, 0.5, dialMat, 0.68, 1.0, 0.505, g);
  for (const x of [0.4, 0.95]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16), lam('#2a1a0e')); k.rotation.x = Math.PI / 2; k.position.set(x, 0.45, 0.55); k.castShadow = true; g.add(k); }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), lam('#bbbbbb')); ant.position.set(0.9, 2.4, -0.2); ant.rotation.z = -0.45; g.add(ant);
  const glow = new THREE.PointLight('#ffb347', 3, 6, 1.5); glow.position.set(0.7, 1, 1.2); g.add(glow);
  return { group: g, setRed(on) { dialMat.map = dialTex(on); dialMat.needsUpdate = true; glow.color.set(on ? '#ff2a1a' : '#ffb347'); }, glow };
}

export function makeHouse(o = {}) {
  const { w = 10, d = 8, h = 6.5, wall = '#e8e0cf', roof = '#4a3426', trim = '#f7f3ea', lit = true, door = '#5a2e17' } = o;
  const g = new THREE.Group();
  box(w, h, d, new THREE.MeshStandardMaterial({ map: sidingTex(wall, { repeat: [w / 4, h / 4] }) }), 0, h / 2, 0, g);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.6, 0); shape.lineTo(w / 2 + 0.6, 0); shape.lineTo(0, h * 0.55); shape.closePath();
  const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 1.2, bevelEnabled: false }); rg.translate(0, h, -(d + 1.2) / 2);
  const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: woodTex(roof, { planks: 8, seed: 5 }) })); rm.castShadow = rm.receiveShadow = true; g.add(rm);
  const winMat = lit ? new THREE.MeshBasicMaterial({ color: '#ffd98a' }) : lam('#2b3550');
  const trimMat = lam(trim);
  const win = (x, y) => { box(1.9, 1.9, 0.2, trimMat, x, y, d / 2 + 0.02, g); plane(1.6, 1.6, winMat, x, y, d / 2 + 0.13, g); box(0.1, 1.6, 0.1, trimMat, x, y, d / 2 + 0.16, g); box(1.6, 0.1, 0.1, trimMat, x, y, d / 2 + 0.16, g); };
  win(-w / 4 - 0.4, h * 0.62); win(w / 4 + 0.4, h * 0.62);
  box(1.8, 3.2, 0.2, trimMat, 0, 1.6, d / 2 + 0.02, g);
  plane(1.5, 3.0, new THREE.MeshStandardMaterial({ map: woodTex(door, { planks: 3, seed: 8 }) }), 0, 1.5, d / 2 + 0.13, g);
  const lamp = box(0.35, 0.5, 0.35, new THREE.MeshBasicMaterial({ color: '#ffe7a8' }), 1.4, 2.8, d / 2 + 0.3, g); lamp.castShadow = false;
  box(3.4, 0.3, 2, lam('#7a5a40'), 0, 0.15, d / 2 + 1, g);
  box(1.2, 3.5, 1.2, new THREE.MeshStandardMaterial({ map: brickTex([1, 2], '#8e3b2e') }), w / 2 - 2, h + 2.2, -1, g);
  const shut = lam(o.shutter || '#2f4f6f'); for (const x of [-w / 4 - 0.4, w / 4 + 0.4]) { box(0.5, 1.9, 0.12, shut, x - 1.25, h * 0.62, d / 2 + 0.08, g); box(0.5, 1.9, 0.12, shut, x + 1.25, h * 0.62, d / 2 + 0.08, g); box(1.9, 0.35, 0.5, lam('#6d4c41'), x, h * 0.62 - 1.15, d / 2 + 0.3, g); const fl = makeFlowers(6, 1.6, x * 3 | 0); fl.position.set(x, h * 0.62 - 1.35, d / 2 + 0.3); fl.scale.setScalar(0.7); g.add(fl); }
  box(4.2, 0.25, 2.4, lam(roof), 0, 3.6, d / 2 + 1.2, g); for (const x of [-1.9, 1.9]) box(0.25, 3.4, 0.25, lam(trim), x, 1.85, d / 2 + 2.2, g);
  return g;
}
export function makePineTree(s = 1, color = '#24502f') {
  const g = new THREE.Group();
  box(0.6, 2, 0.6, lam('#4b3220'), 0, 1, 0, g);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.4 - i * 0.6, 2.6, 7), new THREE.MeshStandardMaterial({ color, flatShading: true })); c.position.y = 2.4 + i * 1.4; c.castShadow = true; g.add(c); }
  g.scale.setScalar(s); return g;
}
export function makeBareTree(s = 1, seed = 1) {
  const g = new THREE.Group(); const m = lam('#2e2018'); const r = rng(seed);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 6, 6), m); trunk.position.y = 3; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 2.5 + r() * 2, 5), m); const a = r() * Math.PI * 2; b.position.set(Math.cos(a) * 0.8, 4.5 + r() * 2, Math.sin(a) * 0.8); b.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); b.castShadow = true; g.add(b); }
  g.scale.setScalar(s); return g;
}
export function makeStreetLamp(withLight = true) {
  const g = new THREE.Group(); g.scale.setScalar(1.6); const m = lam('#222');
  box(0.25, 6, 0.25, m, 0, 3, 0, g); box(1.4, 0.2, 0.2, m, 0.6, 6, 0, g);
  const bulb = box(0.6, 0.35, 0.6, new THREE.MeshBasicMaterial({ color: '#fff1c4' }), 1.2, 5.8, 0, g); bulb.castShadow = false;
  if (withLight) { const l = new THREE.PointLight('#ffd98a', 30, 14, 2); l.position.set(1.2, 5.4, 0); g.add(l); }
  return g;
}

// ---------- environments ----------
export function baseScene({ night = true, fogColor = null, fogNear = 40, fogFar = 160 } = {}) {
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(night), side: THREE.BackSide, fog: false }));
  scene.add(sky);
  if (fogColor) scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  return scene;
}
export function addSun(scene, { color = '#ffffff', intensity = 2.2, pos = [30, 50, 25], target = [0, 0, 0], size = 30, hemi = ['#cfe3ff', '#5a5040', 1.2] } = {}) {
  const d = new THREE.DirectionalLight(color, intensity); d.position.set(...pos); d.target.position.set(...target);
  d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 200; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03;
  scene.add(d, d.target);
  const h = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]); scene.add(h);
  return d;
}
function dotTex() { return cached('dot', () => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })); }
export function addSnow(scene, center = [0, 0, 0], spread = 40, n = 500, size = 0.18) {
  const pos = new Float32Array(n * 3); const r = rng(17); const base = [];
  for (let i = 0; i < n; i++) base.push([center[0] + (r() - .5) * spread, r() * 20, center[2] + (r() - .5) * spread, 0.5 + r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size, map: dotTex(), alphaTest: 0.05, transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(pts);
  return t => { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(t * 0.7 + i) * 0.4; pos[i * 3 + 1] = ((b[1] - t * b[3]) % 20 + 20) % 20; pos[i * 3 + 2] = b[2]; } geo.attributes.position.needsUpdate = true; };
}

export function buildTown(scene, { night = true } = {}) {
  // real-world proportions relative to a 5.3-unit tall avatar: road 10 wide, houses ~2 storeys, doors 6+, cars ~4.4 tall / 10 long
  const ground = plane(500, 500, new THREE.MeshStandardMaterial({ map: grassTex([100, 100], night ? '#3f7330' : '#5c9a42') }), 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2;
  const road = plane(10, 500, new THREE.MeshStandardMaterial({ map: asphaltTex([1, 38]) }), 0, 0.02, 0, scene); road.rotation.x = -Math.PI / 2;
  for (const x of [-6.5, 6.5]) { const sw = plane(3, 500, new THREE.MeshStandardMaterial({ map: concreteTex([1, 165]) }), x, 0.04, 0, scene); sw.rotation.x = -Math.PI / 2; }
  for (const x of [-5.05, 5.05]) box(0.3, 0.3, 500, lam('#bdbdbd'), x, 0.15, 0, scene);
  const walls = ['#e8e0cf', '#cfd8dc', '#f1e3c6', '#c9d6c0', '#e6cfc9', '#d8d0e6'], roofs = ['#4a3426', '#38404a', '#5b2f2a', '#3b4a35'], shut = ['#2f4f6f', '#6d2e2e', '#2e5d3a', '#4a4a4a'];
  let k = 0;
  for (let z = -130; z <= 60; z += 26) for (const side of [-1, 1]) {
    const hs = makeHouse({ wall: walls[k % walls.length], roof: roofs[k % roofs.length], shutter: shut[k % 4], lit: night && k % 3 !== 1 }); k++;
    hs.scale.setScalar(2.0); hs.position.set(side * 23.5, 0, z); hs.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(hs);
    const path = plane(2.6, 7.5, new THREE.MeshStandardMaterial({ map: concreteTex([1, 2]) }), side * 11.7, 0.05, z, scene); path.rotation.x = -Math.PI / 2; path.rotation.z = Math.PI / 2;
    const tree = (k % 3 === 0 ? makePineTree(1.9) : makeRoundTree(1.55 + (k % 2) * 0.2, k)); tree.position.set(side * 17, 0, z + 13); scene.add(tree);
    for (const dz of [-6.6, 6.6]) { const fence = makeFence(9.5); fence.scale.setScalar(1.25); fence.position.set(side * 8.4, 0, z + dz); fence.rotation.y = Math.PI / 2; scene.add(fence); }
    const mb = makeMailbox(['#d32f2f', '#1565c0', '#2e7d32'][k % 3]); mb.scale.setScalar(1.6); mb.position.set(side * 8.3, 0, z + 2.2); scene.add(mb);
    for (const dz of [-4, 4]) { const bush = makeBush(1.4, k % 2 ? '#3f9a36' : '#4caf50'); bush.position.set(side * 13.2, 0, z + dz); scene.add(bush); }
    const fl = makeFlowers(16, 5, k); fl.position.set(side * 9.6, 0, z - 7); fl.rotation.y = Math.PI / 2; scene.add(fl);
    if (k % 3 !== 2 && !(side < 0 && Math.abs(z + 4) < 16)) { const car = makeCar(['#1e88e5', '#e53935', '#fdd835', '#43a047', '#f5f5f5', '#8e24aa'][k % 6]); car.position.set(side * 2.55, 0, z + 9); car.userData.car = true; car.rotation.y = side > 0 ? 0 : Math.PI; scene.add(car); }
  }
  const poles = []; for (let z = -130; z <= 60; z += 24) { const pp = makePowerPole(15); pp.position.set(-8.4, 0, z + 5); scene.add(pp); poles.push([-8.4, z + 5]); } addWires(scene, poles, 14.2);
  const hy = makeHydrant(); hy.scale.setScalar(1.6); hy.position.set(7.6, 0, 6); scene.add(hy);
  return scene;
}

export function buildRoom(scene, o = {}) {
  const { wall = '#9fb3c8', floor = '#9a6a42', w = 16, d = 14, h = 9, window: hasWin = true, night = true } = o;
  const f = plane(w, d, new THREE.MeshStandardMaterial({ map: woodTex(floor, { planks: 8, repeat: [2, 2], seed: 12, rot: true }) }), 0, 0, 0, scene); f.rotation.x = -Math.PI / 2;
  const wm = new THREE.MeshStandardMaterial({ map: wallpaperTex(wall, 'rgba(255,255,255,0.1)', [w / 2, 2]) });
  const back = plane(w, h, wm, 0, h / 2, -d / 2, scene);
  const left = plane(d, h, wm, -w / 2, h / 2, 0, scene); left.rotation.y = Math.PI / 2;
  const right = plane(d, h, wm, w / 2, h / 2, 0, scene); right.rotation.y = -Math.PI / 2;
  const front = plane(w, h, wm, 0, h / 2, d / 2, scene); front.rotation.y = Math.PI;
  const ceil = plane(w, d, lam('#e9e4da'), 0, h, 0, scene); ceil.rotation.x = Math.PI / 2;
  box(w, 0.4, 0.2, lam('#f2ede4'), 0, 0.2, -d / 2 + 0.1, scene);
  const bs = makeBookshelf(); bs.position.set(-w / 2 + 0.7, 0, -d / 2 + 2.2); bs.rotation.y = Math.PI / 2; scene.add(bs);
  const wr = makeWardrobe(); wr.position.set(w / 2 - 0.9, 0, -d / 2 + 2.5); wr.rotation.y = -Math.PI / 2; scene.add(wr);
  const p1 = makePoster(1.8, 2.5, 3); p1.position.set(o.posterX ?? -5.6, 5.6, -d / 2 + 0.03); scene.add(p1);
  const p2 = makePoster(1.6, 2.2, 7); p2.position.set(-w / 2 + 0.03, 5.4, 1.5); p2.rotation.y = Math.PI / 2; scene.add(p2);
  scene.add(makeRug(6.5, 4.5, o.rug || '#7e57c2', '#fff3e0'));
  const pl = makePlant(1.2); pl.position.set(w / 2 - 1.2, 0, 0.5); scene.add(pl);
  const toys = makeToys(); toys.position.set(3.2, 0, 2.8); scene.add(toys);
  if (o.decor !== false) {
    const z = -d / 2 + 0.05;
    const sh = makeWallShelf(2.8, 4); sh.position.set(-0.2, 6.75, -d / 2); scene.add(sh);
    [[-1.1, 5.35, 0.9, 0.7, 1, '#f5f0e6'], [0.15, 5.5, 0.7, 0.9, 2, '#5d4037'], [-0.35, 4.45, 0.8, 0.6, 3, '#212121']].forEach(([x, y, fw, fh, sd, fc]) => { const f = makeFrame(fw, fh, sd, fc); f.position.set(x, y, z); scene.add(f); });
    const cal2 = makeStickyNotes(5, 3); cal2.position.set(-1.0, 4.0, z); scene.add(cal2);
    [[-4.15, 6.75, 0.8, 0.65, 4, '#f5f0e6'], [-3.0, 7.45, 0.7, 0.55, 5, '#f5f0e6'], [-4.6, 3.55, 0.7, 0.55, 6, '#5d4037']].forEach(([x, y, fw, fh, sd, fc], i) => { const f = makeFrame(fw, fh, sd, fc); f.position.set(x, y, z); f.rotation.z = (i - 1) * 0.06; scene.add(f); });
    const clk = makeClock(); clk.position.set(6.9, 7.3, z); scene.add(clk);
    scene.add(makeFairyLights(-7.8, 7.8, 8.55, -d / 2 + 0.12, 34, 0.35));
    const pen = makeBunting(-7.5, -3.5, 8.2, -d / 2 + 0.1, 7); scene.add(pen);
  }
  const cl = makeCeilingLamp(false); cl.position.set(0, h - 0.02, 0); scene.add(cl);
  if (hasWin) { const cu = makeCurtains(5.4, 4.2, o.curtain || '#ef9a9a'); cu.position.set(3.5, 5, -d / 2 + 0.35); scene.add(cu); }
  if (hasWin) {
    const sky = new THREE.MeshBasicMaterial({ map: night ? skyTex(true) : skyTex(false) });
    const wn = plane(4, 3.2, sky, 3.5, 5, -d / 2 + 0.02, scene);
    const tm = lam('#f2ede4'); box(4.4, 0.25, 0.3, tm, 3.5, 6.7, -d / 2 + 0.15, scene); box(4.4, 0.35, 0.5, tm, 3.5, 3.3, -d / 2 + 0.2, scene);
    box(0.25, 3.4, 0.3, tm, 1.3, 5, -d / 2 + 0.15, scene); box(0.25, 3.4, 0.3, tm, 5.7, 5, -d / 2 + 0.15, scene); box(0.15, 3.2, 0.2, tm, 3.5, 5, -d / 2 + 0.15, scene);
  }
  return scene;
}
export function makeBed(color = '#3d6fb6') {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ map: woodTex('#6e4528', { planks: 3 }) });
  box(4, 1, 7, wood, 0, 0.5, 0, g); box(4, 2.6, 0.4, wood, 0, 1.3, -3.4, g);
  box(3.8, 0.6, 6.6, lam('#f3f0ea'), 0, 1.3, 0.1, g); box(3.9, 0.3, 4.6, lam(color), 0, 1.65, 1.1, g); box(2.6, 0.5, 1.2, lam('#ffffff'), 0, 1.85, -2.5, g);
  return g;
}
export function makeDesk() {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ map: woodTex('#a2703f', { planks: 3, seed: 4, rot: true }) });
  box(5, 0.3, 2.6, wood, 0, 3, 0, g); for (const x of [-2.3, 2.3]) for (const z of [-1.1, 1.1]) box(0.3, 3, 0.3, wood, x, 1.5, z, g);
  return g;
}
export function makeLamp(color = '#ffd27a', withLight = true) {
  const g = new THREE.Group(); box(0.6, 0.15, 0.6, lam('#333'), 0, 0.07, 0, g); box(0.12, 1.4, 0.12, lam('#333'), 0, 0.8, 0, g);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 0.7, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe9b8', side: THREE.DoubleSide })); sh.position.y = 1.6; g.add(sh);
  if (withLight) { const l = new THREE.PointLight(color, 25, 16, 1.6); l.position.y = 1.8; l.castShadow = false; g.add(l); }
  return g;
}

function calendarTex() {
  return cached('cal', () => canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, 120);
    g.fillStyle = '#fff'; g.font = 'bold 64px Inter'; g.textAlign = 'center'; g.fillText('NOVEMBER', w / 2, 85);
    g.fillStyle = '#333'; g.font = 'bold 26px Inter'; const days = 'MTWTFSS'; for (let i = 0; i < 7; i++) g.fillText(days[i], 40 + i * 72, 165);
    g.font = '30px Inter'; let n = 1; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { if (r === 0 && c < 5) continue; if (n > 30) break; g.fillText(String(n++), 40 + c * 72, 225 + r * 85); }
    g.strokeStyle = '#ddd'; g.lineWidth = 2; for (let r = 0; r < 6; r++) { g.beginPath(); g.moveTo(0, 185 + r * 85); g.lineTo(w, 185 + r * 85); g.stroke(); }
  }, { repeat: [1, 1] }));
}
export function makeCalendar() {
  const g = new THREE.Group(); box(2.2, 2.9, 0.05, lam('#aaa'), 0, 0, -0.03, g);
  plane(2.1, 2.7, new THREE.MeshStandardMaterial({ map: calendarTex() }), 0, 0, 0.01, g); return g;
}

function signTex(text, c1, c2, bg = '#140a24', font = 150) {
  return cached('sign' + text + c1, () => canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${font}px Inter`;
    g.shadowColor = c1; g.shadowBlur = 40; g.fillStyle = c2; g.fillText(text, w / 2, h / 2 + 8); g.shadowBlur = 15; g.fillText(text, w / 2, h / 2 + 8);
    g.lineWidth = 6; g.strokeStyle = c1; g.shadowBlur = 0; g.strokeRect(14, 14, w - 28, h - 28);
  }, { repeat: [1, 1] }));
}
export function textPlane(text, w, h, c1 = '#ff3fa4', c2 = '#ffe6f5', bg = '#140a24', font = 150) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, c1, c2, bg, font) }));
}
function screenTex(seed) {
  return cached('scr' + seed, () => canvasTex(128, 128, (g, w, h) => {
    const r = rng(seed); const hue = Math.floor(r() * 360); g.fillStyle = `hsl(${hue},70%,15%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) { g.fillStyle = `hsl(${(hue + r() * 180) | 0},90%,60%)`; g.fillRect((r() * 14 | 0) * 9, (r() * 14 | 0) * 9, 8 + (r() * 3 | 0) * 9, 8); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }, { repeat: [1, 1] }));
}
function cabinetArtTex(seed) {
  return cached('art' + seed, () => canvasTex(128, 256, (g, w, h) => {
    const r = rng(seed); const hue = r() * 360 | 0; g.fillStyle = `hsl(${hue},60%,22%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = `hsla(${(hue + 40 + r() * 120) | 0},90%,55%,0.8)`; g.beginPath(); g.moveTo(0, r() * h); g.lineTo(w, r() * h); g.lineTo(w, r() * h + 30); g.lineTo(0, r() * h + 20); g.fill(); }
  }, { repeat: [1, 1] }));
}
export function makeCabinet(seed = 1) {
  const g = new THREE.Group(); const side = new THREE.MeshStandardMaterial({ map: cabinetArtTex(seed) }); const blk = lam('#141418');
  box(2.4, 5.6, 2.2, [side, side, blk, blk, blk, blk], 0, 2.8, 0, g);
  const scr = plane(1.9, 1.6, new THREE.MeshBasicMaterial({ map: screenTex(seed) }), 0, 3.9, 1.12, g); scr.rotation.x = -0.15;
  const mq = plane(2.2, 0.7, new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL((seed * 0.17) % 1, 0.9, 0.6) }), 0, 5.25, 1.12, g);
  box(2.4, 0.25, 1.0, lam('#222'), 0, 2.75, 1.4, g);
  for (const [x, c] of [[-0.5, '#ff2d55'], [0, '#ffd60a'], [0.5, '#0a84ff']]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, 2.92, 1.5); g.add(b); }
  return g;
}
export function makeClawMachine({ broken = true } = {}) {
  const g = new THREE.Group(); const red = lam('#d6203a'); const chrome = lam('#d0d4dc');
  box(3.2, 2.6, 3.2, red, 0, 1.3, 0, g);
  box(3.2, 0.9, 3.2, red, 0, 6.95, 0, g);
  for (const x of [-1.55, 1.55]) for (const z of [-1.55, 1.55]) box(0.12, 3.9, 0.12, chrome, x, 4.55, z, g);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(3.05, 3.9, 3.05), new THREE.MeshPhongMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.18, shininess: 90, depthWrite: false }));
  glass.position.y = 4.55; g.add(glass);
  const r = rng(31); const cols = ['#ff7eb6', '#7ee0ff', '#ffe066', '#9dff8a', '#c79bff', '#ffa14a'];
  for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), lam(cols[i % 6])); s.position.set((r() - .5) * 2.4, 2.85 + r() * 0.9, (r() - .5) * 2.4); g.add(s); }
  const claw = new THREE.Group(); claw.position.set(0.4, 5.6, 0.2); g.add(claw);
  box(0.05, 0.9, 0.05, chrome, 0, 0.6, 0, claw); box(0.45, 0.3, 0.45, chrome, 0, 0.1, 0, claw);
  for (let i = 0; i < 3; i++) { const p = box(0.08, 0.6, 0.08, chrome, 0, 0, 0, claw); const a = i * 2.1; p.position.set(Math.cos(a) * 0.25, -0.25, Math.sin(a) * 0.25); p.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
  const sign = textPlane('CLAW', 2.6, 0.65, '#ffe23a', '#fff8d0', '#a0102a', 170); sign.position.set(0, 6.95, 1.61); g.add(sign);
  if (broken) { const oo = textPlane('OUT OF ORDER', 2.2, 0.55, '#222', '#222', '#fbf7e8', 110); oo.position.set(0, 1.7, 1.61); oo.rotation.z = 0.08; g.add(oo); }
  box(0.6, 0.6, 0.2, lam('#222'), 0.9, 2.2, 1.65, g);
  // back panel (where the knock happens)
  box(3.0, 5.5, 0.08, new THREE.MeshStandardMaterial({ map: woodTex('#5a4a3e', { planks: 3, seed: 6 }) }), 0, 3.6, -1.65, g);
  return { group: g, claw };
}
function glassTex() {
  return cached('glass', () => canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(170,210,255,0.10)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 26; g.beginPath(); g.moveTo(60, 512); g.lineTo(300, 0); g.stroke();
    g.lineWidth = 10; g.beginPath(); g.moveTo(170, 512); g.lineTo(400, 0); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(330, 512); g.lineTo(512, 130); g.stroke();
  }, { repeat: [1, 1] }));
}
export function makeGlassPanel(w = 7, h = 6.5) {
  const g = new THREE.Group(); const frame = lam('#2b2b2f');
  box(w + 0.6, 0.3, 0.5, frame, 0, h + 0.15, 0, g); box(w + 0.6, 0.3, 0.5, frame, 0, 0.15, 0, g); box(0.3, h, 0.5, frame, -w / 2 - 0.15, h / 2 + 0.15, 0, g); box(0.3, h, 0.5, frame, w / 2 + 0.15, h / 2 + 0.15, 0, g);
  const gl = plane(w, h, new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false }), 0, h / 2 + 0.15, 0, g);
  return g;
}
export function makeCandles(n = 400, area = [14, 10], center = [0, 0, 0], seed = 3) {
  const r = rng(seed); const cols = ['#ff8fb8', '#8fd3ff', '#fff07a', '#a8ff9a', '#d1a3ff', '#ffffff'];
  const geo = new THREE.CylinderGeometry(0.09, 0.09, 1, 8); geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff' }), n);
  const wick = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: '#111' }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const cols2 = Math.ceil(Math.sqrt(n * area[0] / area[1])); const rows = Math.ceil(n / cols2);
  for (let i = 0; i < n; i++) {
    const cx = i % cols2, cz = Math.floor(i / cols2);
    const x = center[0] - area[0] / 2 + (cx + 0.5) * area[0] / cols2 + (r() - .5) * 0.08, z = center[2] - area[1] / 2 + (cz + 0.5) * area[1] / rows + (r() - .5) * 0.08;
    const hh = 0.15 + r() * 0.3; const tilt = (r() - .5) * 0.15;
    q.setFromEuler(new THREE.Euler(tilt, 0, (r() - .5) * 0.15)); s.set(1, hh, 1); p.set(x, center[1], z); m.compose(p, q, s); mesh.setMatrixAt(i, m);
    c.set(cols[(r() * cols.length) | 0]); mesh.setColorAt(i, c);
    s.set(1, 1, 1); p.set(x, center[1] + hh + 0.03, z); m.compose(p, q, s); wick.setMatrixAt(i, m);
  }
  mesh.castShadow = true; mesh.receiveShadow = true;
  const g = new THREE.Group(); g.add(mesh, wick); return g;
}

// ================= set dressing (fuller backgrounds) =================
const S_ = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const RBX = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
function mesh(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
export function makeRoundTree(s = 1, seed = 1, color = '#4caf3c') {
  const g = new THREE.Group(); const r = rng(seed);
  mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), S_('#6d4a2e', 0.8), 0, 2, 0, g);
  const leaf = S_(color, 0.75), leaf2 = S_(new THREE.Color(color).offsetHSL(0.02, 0, -0.06).getStyle(), 0.75);
  for (let i = 0; i < 6; i++) { const a = r() * 6.28; mesh(new THREE.SphereGeometry(1.4 + r() * 0.6, 20, 14), i % 2 ? leaf : leaf2, Math.cos(a) * 1.1, 4.6 + r() * 1.4, Math.sin(a) * 1.1, g); }
  mesh(new THREE.SphereGeometry(1.8, 20, 14), leaf, 0, 6, 0, g);
  g.scale.setScalar(s); return g;
}
export function makeBush(s = 1, color = '#3f9a36') { const g = new THREE.Group(); const m = S_(color, 0.8); for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.75, 16, 12), m, -0.6 + i * 0.6, 0.55, (i % 2) * 0.2, g); g.scale.setScalar(s); return g; }
export function makeFlowers(n = 12, w = 3, seed = 2) { const g = new THREE.Group(); const r = rng(seed); const cols = ['#ff4d6d', '#ffd93d', '#ff8fab', '#ffffff', '#b388ff'];
  for (let i = 0; i < n; i++) { const x = (r() - .5) * w, z = (r() - .5) * 0.8; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), S_('#2e7d32'), x, 0.25, z, g); mesh(new THREE.SphereGeometry(0.14, 10, 8), S_(cols[i % 5], 0.5), x, 0.55, z, g); } return g; }
export function makeFence(len = 10) { const g = new THREE.Group(); const m = S_('#f5f5f0', 0.5);
  for (let x = -len / 2; x <= len / 2; x += 0.7) { mesh(RBX(0.28, 1.6, 0.12, 0.04), m, x, 0.8, 0, g); }
  mesh(RBX(len, 0.16, 0.1, 0.03), m, 0, 1.1, -0.08, g); mesh(RBX(len, 0.16, 0.1, 0.03), m, 0, 0.45, -0.08, g); return g; }
export function makeMailbox(color = '#d32f2f') { const g = new THREE.Group(); mesh(RBX(0.18, 1.4, 0.18, 0.03), S_('#5d4037'), 0, 0.7, 0, g); mesh(RBX(0.55, 0.5, 0.9, 0.2), S_(color, 0.4), 0, 1.6, 0, g); mesh(RBX(0.05, 0.35, 0.12, 0.02), S_('#ffeb3b'), 0.3, 1.8, 0.2, g); return g; }
export function makeCar(color = '#1e88e5', sc = 2) {
  const g = new THREE.Group(); g.scale.setScalar(sc); const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 }); const glass = S_('#1c2833', 0.15);
  mesh(RBX(2.4, 1.0, 5, 0.3), paint, 0, 0.95, 0, g); mesh(RBX(2.1, 0.9, 2.6, 0.3), paint, 0, 1.8, -0.3, g);
  mesh(RBX(2.15, 0.65, 2.3, 0.2), glass, 0, 1.85, -0.3, g);
  for (const x of [-1.15, 1.15]) for (const z of [-1.6, 1.6]) { const w = mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 18), S_('#1a1a1a', 0.8), x, 0.48, z, g); w.rotation.z = Math.PI / 2; const h = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.37, 12), S_('#cfd8dc', 0.3), x, 0.48, z, g); h.rotation.z = Math.PI / 2; }
  for (const x of [-0.8, 0.8]) { mesh(RBX(0.45, 0.25, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: '#fffbe0' }), x, 1.05, 2.5, g); mesh(RBX(0.45, 0.2, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: '#ff3030' }), x, 1.1, -2.5, g); }
  return g;
}
export function makePowerPole(h = 11) { const g = new THREE.Group(); const m = S_('#6b4f37', 0.9); mesh(new THREE.CylinderGeometry(0.18, 0.24, h, 8), m, 0, h / 2, 0, g); mesh(RBX(2.6, 0.18, 0.18, 0.03), m, 0, h - 0.8, 0, g); return g; }
export function addWires(scene, pts, y = 10.2, color = '#202020') { for (const dx of [-1.1, 1.1]) { const curve = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; for (let k = 0; k <= 12; k++) { const u = k / 12; curve.push(new THREE.Vector3(x0 + dx + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.6, z0 + (z1 - z0) * u)); } }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve), new THREE.LineBasicMaterial({ color }))); } }
export function makeHydrant() { const g = new THREE.Group(); const m = S_('#e53935', 0.35); mesh(new THREE.CylinderGeometry(0.28, 0.32, 1, 14), m, 0, 0.5, 0, g); mesh(new THREE.SphereGeometry(0.3, 14, 10), m, 0, 1.0, 0, g); const n = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 10), m, 0, 0.65, 0, g); n.rotation.z = Math.PI / 2; return g; }
// rooms
export function makeRug(w = 6, d = 4, c1 = '#e57373', c2 = '#fff3e0') { const t = canvasTex(256, 256, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.strokeStyle = c2; g.lineWidth = 10; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 4; g.strokeRect(40, 40, W - 80, H - 80); g.fillStyle = c2; g.beginPath(); g.arc(W / 2, H / 2, 40, 0, 7); g.fill(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; return m; }
export function makeBookshelf() { const g = new THREE.Group(); const wood = S_('#8d6e63', 0.7); mesh(RBX(3, 6, 1.2, 0.06), wood, 0, 3, 0, g); const r = rng(5); const cols = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1'];
  for (let sh = 0; sh < 4; sh++) { const y = 0.5 + sh * 1.4; mesh(RBX(2.8, 1.2, 0.2, 0.02), S_('#5d4037'), 0, y + 0.6, -0.45, g); let x = -1.3; while (x < 1.2) { const bw = 0.15 + r() * 0.15, bh = 0.7 + r() * 0.4; mesh(RBX(bw, bh, 0.8, 0.02), S_(cols[(r() * 7) | 0], 0.6), x + bw / 2, y + bh / 2 + 0.05, 0.1, g); x += bw + 0.02; } }
  return g; }
export function makePoster(w = 2, h = 2.8, seed = 1) { const t = canvasTex(256, 360, (g, W, H) => { const r = rng(seed); const hue = (r() * 360) | 0; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `hsl(${hue},80%,60%)`); gr.addColorStop(1, `hsl(${(hue + 60) % 360},80%,40%)`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H * 0.42, 70, 0, 7); g.fill(); g.fillStyle = `hsl(${hue},80%,45%)`; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; g.lineTo(W / 2 + Math.cos(a) * 55, H * 0.42 + Math.sin(a) * 55); } g.fill(); g.fillStyle = '#fff'; g.fillRect(30, H - 70, W - 60, 22); g.fillRect(60, H - 40, W - 120, 12); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); return m; }
export function makePlant(s = 1) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.8, 16), S_('#d84315', 0.6), 0, 0.4, 0, g); const leaf = S_('#2e7d32', 0.7);
  for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.35, 12, 8), leaf, Math.cos(i) * 0.35, 1.1 + (i % 3) * 0.3, Math.sin(i) * 0.35, g); l.scale.set(0.6, 1.4, 0.4); l.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i) * 0.5); } g.scale.setScalar(s); return g; }
export function makeNightstand() { const g = new THREE.Group(); mesh(RBX(1.6, 1.6, 1.4, 0.06), S_('#f5e6d3', 0.6), 0, 0.8, 0, g); for (const y of [0.45, 1.15]) { mesh(RBX(1.4, 0.55, 0.05, 0.02), S_('#e8d5c0', 0.6), 0, y, 0.71, g); mesh(new THREE.SphereGeometry(0.07, 8, 6), S_('#8d6e63'), 0, y, 0.76, g); } return g; }
export function makeWardrobe(color = '#ffffff') { const g = new THREE.Group(); mesh(RBX(3, 6.5, 1.6, 0.08), S_(color, 0.55), 0, 3.25, 0, g); mesh(RBX(0.04, 6.1, 0.05, 0.01), S_('#bdbdbd'), 0, 3.25, 0.81, g); for (const x of [-0.25, 0.25]) mesh(RBX(0.08, 0.6, 0.08, 0.03), S_('#9e9e9e', 0.3), x, 3.4, 0.86, g); return g; }
export function makeCeilingLamp(withLight = true, color = '#fff1d6') { const g = new THREE.Group(); const m = mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff7e6' }), 0, 0, 0, g); m.rotation.x = Math.PI; m.castShadow = false;
  if (withLight) { const l = new THREE.PointLight(color, 22, 18, 1.5); l.position.y = -0.8; g.add(l); } return g; }
export function makeCurtains(w = 5.2, h = 4.4, color = '#e57373') { const g = new THREE.Group(); const m = S_(color, 0.85); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CylinderGeometry(0.16, 0.18, h, 10), m, sx * (w / 2 - 0.2 - i * 0.3), 0, 0, g); } mesh(new THREE.CylinderGeometry(0.06, 0.06, w + 1, 8), S_('#8d6e63'), 0, h / 2 + 0.1, 0, g).rotation.z = Math.PI / 2; return g; }
export function makeToys() { const g = new THREE.Group(); const cols = ['#e53935', '#1e88e5', '#fdd835', '#43a047']; for (let i = 0; i < 4; i++) mesh(RBX(0.5, 0.5, 0.5, 0.06), S_(cols[i], 0.4), (i % 2) * 0.55, 0.25 + Math.floor(i / 2) * 0.5, (i % 3) * 0.1, g); mesh(new THREE.SphereGeometry(0.4, 18, 12), S_('#ff7043', 0.4), 1.4, 0.4, 0.3, g); return g; }
// arcade
export function makeGumball() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.15, 0.25, 2.2, 10), S_('#c62828', 0.35), 0, 1.1, 0, g); mesh(RBX(0.8, 0.6, 0.8, 0.15), S_('#d32f2f', 0.35), 0, 2.4, 0, g);
  mesh(new THREE.SphereGeometry(0.65, 20, 14), new THREE.MeshStandardMaterial({ color: '#e3f2fd', roughness: 0.05, transparent: true, opacity: 0.35 }), 0, 3.25, 0, g); const r = rng(3); const cols = ['#ff4081', '#ffeb3b', '#40c4ff', '#69f0ae', '#ff9100'];
  for (let i = 0; i < 26; i++) mesh(new THREE.SphereGeometry(0.11, 8, 6), S_(cols[i % 5], 0.3), (r() - .5) * 0.8, 2.95 + r() * 0.5, (r() - .5) * 0.8, g); mesh(new THREE.SphereGeometry(0.15, 10, 8), S_('#d32f2f', 0.35), 0, 3.95, 0, g); return g; }
export function makePrizeCounter() { const g = new THREE.Group(); mesh(RBX(7, 2.8, 1.8, 0.08), S_('#3949ab', 0.5), 0, 1.4, 0, g); mesh(RBX(7.2, 0.15, 2, 0.04), S_('#eceff1', 0.3), 0, 2.85, 0, g);
  const r = rng(9); const cols = ['#ff80ab', '#80d8ff', '#ffe57f', '#b9f6ca', '#ea80fc', '#ffab40'];
  for (let i = 0; i < 18; i++) { const x = -3 + (i % 9) * 0.75, y = 4.0 + Math.floor(i / 9) * 1.3; const c = cols[i % 6]; mesh(new THREE.SphereGeometry(0.32, 14, 10), S_(c, 0.8), x, y, -1.2, g); mesh(new THREE.SphereGeometry(0.22, 12, 8), S_(c, 0.8), x, y + 0.42, -1.15, g); }
  for (const y of [3.6, 4.9]) mesh(RBX(7, 0.12, 1, 0.02), S_('#5d4037'), 0, y, -1.3, g); return g; }
export function makeNeonSign(text, c1 = '#ff3fa4', w = 6, h = 1.6) { return textPlane(text, w, h, c1, '#ffffff', '#120818', 130); }
export function makeAirHockey() { const g = new THREE.Group(); mesh(RBX(3.2, 2.2, 5.4, 0.1), S_('#0d47a1', 0.4), 0, 1.1, 0, g); mesh(RBX(3, 0.08, 5.2, 0.02), S_('#e3f2fd', 0.2), 0, 2.24, 0, g); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), S_('#e53935', 0.3), 0.4, 2.32, 1, g); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 16), S_('#43a047', 0.3), -0.5, 2.38, -1.8, g); return g; }

// ---------- background detail (fills empty walls / skies) ----------
function photoTex(seed) { return cached('photo' + seed, () => canvasTex(160, 128, (g, W, H) => { const r = rng(seed * 7 + 1); const hue = (r() * 360) | 0;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `hsl(${hue},60%,72%)`); gr.addColorStop(1, `hsl(${(hue + 40) % 360},55%,55%)`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = `hsl(${(hue + 120) % 360},45%,45%)`; g.beginPath(); g.ellipse(W * 0.3, H, W * 0.5, H * 0.35, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(W * 0.85, H, W * 0.45, H * 0.25, 0, 0, 7); g.fill();
  if (r() < 0.6) { g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(W * 0.78, H * 0.25, 12, 0, 7); g.fill(); }
  const n = 1 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { const x = W * (0.3 + i * 0.2), y = H * 0.62; g.fillStyle = '#efc39d'; g.fillRect(x - 7, y - 26, 14, 14); g.fillStyle = ['#c62828', '#2e7d32', '#1565c0', '#f9a825'][(i + seed) % 4]; g.fillRect(x - 9, y - 12, 18, 20); } })); }
export function makeFrame(w = 1, h = 0.8, seed = 1, frame = '#f5f0e6') { const g = new THREE.Group(); mesh(RBX(w + 0.16, h + 0.16, 0.08, 0.02), S_(frame, 0.5), 0, 0, 0, g);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: photoTex(seed), roughness: 0.4 })); p.position.z = 0.045; g.add(p); return g; }
export function makeWallShelf(w = 3, seed = 4) { const g = new THREE.Group(); mesh(RBX(w, 0.14, 0.7, 0.03), S_('#f2ede4', 0.5), 0, 0, 0.35, g); const r = rng(seed); let x = -w / 2 + 0.15;
  const cols = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1'];
  while (x < w * 0.12) { const bw = 0.12 + r() * 0.1, bh = 0.55 + r() * 0.3; mesh(RBX(bw, bh, 0.5, 0.015), S_(cols[(r() * 7) | 0], 0.6), x + bw / 2, 0.07 + bh / 2, 0.35, g); x += bw + 0.02; }
  const tr = new THREE.Group(); tr.position.set(w * 0.28, 0.07, 0.35); g.add(tr); const gold = new THREE.MeshStandardMaterial({ color: '#f5c542', roughness: 0.25, metalness: 0.6 });
  mesh(RBX(0.36, 0.14, 0.3, 0.03), S_('#4e342e'), 0, 0.07, 0, tr); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), gold, 0, 0.27, 0, tr); mesh(new THREE.CylinderGeometry(0.2, 0.07, 0.3, 14), gold, 0, 0.53, 0, tr);
  const pl = new THREE.Group(); pl.position.set(w * 0.43, 0.07, 0.35); g.add(pl); mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 10), S_('#d84315'), 0, 0.11, 0, pl); for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.13, 8, 6), S_('#43a047', 0.7), Math.sin(i * 1.3) * 0.1, 0.3 + i * 0.05, Math.cos(i * 1.3) * 0.08, pl); l.scale.set(1, 1.5, 0.6); }
  return g; }
export function makeFairyLights(x0, x1, y, z, n = 24, sag = 0.5, colors = ['#ffcf6a', '#ff8fb1', '#8fe3ff', '#b6ff8f']) { const g = new THREE.Group(); const pts = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y - Math.abs(Math.sin(u * Math.PI * 3)) * sag, z)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.015, 4), new THREE.MeshBasicMaterial({ color: '#2a2a2a' })));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const x = x0 + (x1 - x0) * u; const yy = y - Math.abs(Math.sin(u * Math.PI * 3)) * sag - 0.08;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })); b.position.set(x, yy, z); b.scale.y = 1.4; g.add(b); }
  return g; }
export function makeClock() { const g = new THREE.Group(); const t = canvasTex(128, 128, (c, W) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(64 + Math.sin(a) * 50 - 3, 64 - Math.cos(a) * 50 - 3, 6, 6); }
  c.strokeStyle = '#222'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 28); c.moveTo(64, 64); c.lineTo(92, 74); c.stroke(); });
  const rim = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32), S_('#c62828', 0.4), 0, 0, 0, g); rim.rotation.x = Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(0.48, 32), new THREE.MeshStandardMaterial({ map: t })); f.position.z = 0.065; g.add(f); return g; }
export function makeStickyNotes(n = 5, seed = 3) { const g = new THREE.Group(); const r = rng(seed); const cols = ['#fff176', '#ffab91', '#a5d6a7', '#90caf9', '#f48fb1'];
  for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), S_(cols[i % 5], 0.8)); p.position.set((r() - 0.5) * 1.6, (r() - 0.5) * 1.0, 0.01 + i * 0.002); p.rotation.z = (r() - 0.5) * 0.4; g.add(p); } return g; }
export function makeDeskStuff() { const g = new THREE.Group(); const r = rng(9); const cols = ['#e53935', '#1e88e5', '#43a047', '#fdd835'];
  for (let i = 0; i < 3; i++) { const b = mesh(RBX(0.95 - i * 0.08, 0.16, 0.7, 0.02), S_(cols[i], 0.6), 0, 0.08 + i * 0.17, 0, g); b.rotation.y = (r() - 0.5) * 0.4; }
  const cup = new THREE.Group(); cup.position.set(-4.3, 0, 0.1); g.add(cup); mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.5, 14), S_('#5c6bc0', 0.4), 0, 0.25, 0, cup);
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), S_(cols[i], 0.5), Math.sin(i * 1.6) * 0.07, 0.6, Math.cos(i * 1.6) * 0.07, cup); p.rotation.z = (i - 1.5) * 0.12; }
  const mug = new THREE.Group(); mug.position.set(0.1, 0, 0.95); g.add(mug); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 14), S_('#fafafa', 0.3), 0, 0.18, 0, mug); const h = mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), S_('#fafafa', 0.3), 0.19, 0.19, 0, mug);
  return g; }
export function makeBalloon(color = '#e53935', h = 6, sad = 0) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.25 });
  const b = mesh(new THREE.SphereGeometry(0.55, 18, 14), m, 0, h, 0, g); b.scale.set(1, 1.2 - sad * 0.5, 1 - sad * 0.3); mesh(new THREE.ConeGeometry(0.1, 0.15, 8), m, 0, h - 0.72 + sad * 0.25, 0, g).rotation.x = Math.PI;
  const s = mesh(new THREE.CylinderGeometry(0.01, 0.01, h - 0.8, 4), S_('#ddd'), 0.05, (h - 0.8) / 2, 0, g); s.rotation.z = 0.02; return g; }
export function makeGift(w = 1, color = '#8e24aa', ribbon = '#fdd835') { const g = new THREE.Group(); mesh(RBX(w, w * 0.8, w, 0.04), S_(color, 0.5), 0, w * 0.4, 0, g);
  mesh(RBX(w * 0.18, w * 0.82, w * 1.02, 0.01), S_(ribbon, 0.4), 0, w * 0.4, 0, g); mesh(RBX(w * 1.02, w * 0.82, w * 0.18, 0.01), S_(ribbon, 0.4), 0, w * 0.4, 0, g);
  for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(w * 0.13, w * 0.04, 6, 12), S_(ribbon, 0.4), s * w * 0.12, w * 0.86, 0, g); t.rotation.y = Math.PI / 2; t.rotation.x = s * 0.5; } return g; }
export function makeBunting(x0, x1, y, z, n = 14, colors = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#ff7043', '#ab47bc'], fade = 0) { const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const x = x0 + (x1 - x0) * u, yy = y - Math.sin(u * Math.PI) * 0.6; const sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0, -0.6); sh.closePath();
    const c = new THREE.Color(colors[i % colors.length]).lerp(new THREE.Color('#8a8a8a'), fade); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(x, yy, z); f.rotation.z = Math.sin(i * 2.1) * 0.08; g.add(f); }
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.6 + 0.02, z)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.02, 4), S_('#eee')));
  return g; }
export function makeCloud(seed = 1, s = 1) { const g = new THREE.Group(); const r = rng(seed); const m = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#dfe9f5', emissiveIntensity: 0.55, roughness: 1, fog: false });
  for (let i = 0; i < 7; i++) { const rad = 3 + r() * 3; const b = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), m); b.position.set((i - 3) * 3.2 + r() * 1.5, (3 - Math.abs(i - 3)) * 0.9 + r(), r() * 2); b.scale.y = 0.75; g.add(b); }
  g.scale.setScalar(s); return g; }
export function addClouds(scene, list) { for (const [x, y, z, s, sd] of list) { const c = makeCloud(sd, s); c.position.set(x, y, z); c.lookAt(0, y, 0); scene.add(c); } }
export function makeBench() { const g = new THREE.Group(); const w = S_('#8d5a35', 0.7), m = S_('#333', 0.4); for (let i = 0; i < 3; i++) mesh(RBX(4, 0.14, 0.35, 0.03), w, 0, 1.4, -0.4 + i * 0.4, g); for (let i = 0; i < 2; i++) mesh(RBX(4, 0.14, 0.3, 0.03), w, 0, 1.9 + i * 0.4, -0.65, g).rotation.x = -0.15;
  for (const x of [-1.7, 1.7]) { mesh(RBX(0.14, 1.4, 1.1, 0.02), m, x, 0.7, -0.1, g); mesh(RBX(0.12, 1.0, 0.12, 0.02), m, x, 2.0, -0.7, g); } return g; }
export function makeTrashCan(color = '#2e7d32') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.75, 0.65, 2.3, 18), S_(color, 0.5), 0, 1.15, 0, g); mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.2, 18), S_('#37474f', 0.4), 0, 2.35, 0, g); return g; }
export function makeAwning(w = 8, c1 = '#e53935', c2 = '#ffffff') { const t = canvasTex(256, 64, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * W / 8, 0, W / 8, H); } });
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 })); p.rotation.x = -0.9; p.position.set(0, 0, 0.75); g.add(p);
  for (let i = 0; i < 8; i++) { const sc = new THREE.Mesh(new THREE.CircleGeometry(w / 16, 14, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: i % 2 ? c2 : c1, side: THREE.DoubleSide })); sc.position.set(-w / 2 + w / 16 + i * w / 8, -0.7, 1.4); g.add(sc); } return g; }
export function makeShop(w, h, d, wall, signText, signCol, awn) { const g = new THREE.Group(); box(w, h, d, lam(wall), 0, h / 2, 0, g); box(w + 0.3, 0.4, d + 0.3, lam('#eeeeee'), 0, h + 0.2, 0, g);
  const win = new THREE.MeshPhongMaterial({ color: '#9fd3ff', shininess: 90, emissive: '#2a4a66' }); plane(w * 0.34, 3.6, win, -w * 0.25, 2.6, d / 2 + 0.02, g); plane(w * 0.34, 3.6, win, w * 0.25, 2.6, d / 2 + 0.02, g);
  plane(2.2, 4.4, lam('#5d4037'), 0, 2.2, d / 2 + 0.02, g); const s = textPlane(signText, w * 0.7, 1.6, signCol, '#ffffff', '#1c1c1c', 120); s.position.set(0, h - 1.4, d / 2 + 0.05); g.add(s);
  const a = makeAwning(w * 0.9, awn, '#ffffff'); a.position.set(0, 5.4, d / 2); g.add(a); return g; }
