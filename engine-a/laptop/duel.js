// Episode 6 (Singing Swords): props, effects and the arena.
// Arena: sand floor (radius R) at y = 0, a stone wall ring with pilasters, banners, shields, braziers and two gates
// (-x under the royal box, +x behind the champion), stepped wooden stands with a block crowd (faces, hair, flags), an
// arched rim wall with a striped awning (open towards +x where two towers with glass windows stand), bunting across
// the arena, a town and clouds beyond. LoopKid stands at x < 0 facing +x, the champion at x > 0.
import { THREE, rng, box, plane, makeRoundTree, woodTex } from './lib.js';
import { mesh, stoneTex, skySphere, SKY_DAY } from './lib2.js';
import { canvasTex } from './refund.js';

const std = (color, rough = 0.6, metal = 0, keep = false, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }); if (keep) m.userData.keep = true; return m; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const memo = (() => { const c = {}; return (k, f) => c[k] || (c[k] = f()); })();
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
export const R = 22;
const GAP = 0.5; // the rim wall and awning are open for +-GAP radians around +x (the towers)

// ---------- small textures ----------
const SOFT = () => memo('soft', () => canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
const FLAME = () => memo('flame', () => canvasTex(64, 128, (c) => { const g = c.createRadialGradient(32, 92, 2, 32, 80, 60); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.25, 'rgba(255,190,60,0.95)'); g.addColorStop(0.6, 'rgba(255,90,20,0.5)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(32, 4); c.bezierCurveTo(60, 50, 62, 110, 32, 124); c.bezierCurveTo(2, 110, 4, 50, 32, 4); c.fill(); }));
const FACE = () => memo('face', () => canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1b1b1b'; c.fillRect(17, 22, 8, 11); c.fillRect(39, 22, 8, 11); c.strokeStyle = '#1b1b1b'; c.lineWidth = 4; c.beginPath(); c.arc(32, 36, 12, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }));

// ---------- swords: blade along +y from the grip at the origin ----------
function handPrints(len, w, dz = 0.07) { // two small hands pressed against the steel from inside, glowing pink
  const t = memo('hands', () => canvasTex(128, 256, (c, W, H) => { c.clearRect(0, 0, W, H);
    const hand = (x, y, s, rot) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.shadowColor = '#ff6f8f'; c.shadowBlur = 14; c.fillStyle = '#ffd3d8';
      c.beginPath(); c.ellipse(0, 10, 12.5, 14, 0, 0, Math.PI * 2); c.fill(); [[-9.5, -12, 0.22], [-3.2, -16, 0.07], [3.2, -16, -0.05], [9.5, -12.5, -0.2]].forEach(([fx, fy, r]) => { c.save(); c.translate(fx, fy); c.rotate(r); c.beginPath(); c.ellipse(0, 0, 2.6, 10.5, 0, 0, Math.PI * 2); c.fill(); c.restore(); });
      c.save(); c.translate(-17, 8); c.rotate(0.9); c.beginPath(); c.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.restore(); };
    hand(44, 110, 1.1, -0.15); hand(84, 150, 1.05, 0.2); }));
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const g = new THREE.Group(); for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, w * 2.2), m); p.position.set(0, len * 0.5, sd * dz); g.add(p); }
  g.userData.mat = m; return g;
}
export function makeKatana() {
  const g = new THREE.Group(); const len = 3.0, w = 0.32;
  const steel = new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.14, metalness: 0.85, emissive: '#7fd8ff', emissiveIntensity: 0 }); steel.userData.keep = true;
  mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.0, 10), std('#1b1b1b', 0.6, 0, true), 0, -0.45, 0, g);
  for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12), std('#c62828', 0.5, 0, true), 0, -0.85 + i * 0.18, 0, g); r.rotation.x = Math.PI / 2; }
  mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 18), std('#c9a227', 0.3, 0.7, true), 0, 0.08, 0, g);
  const blade = new THREE.Shape(); blade.moveTo(-w / 2, 0); blade.lineTo(w / 2, 0); blade.quadraticCurveTo(w / 2 + 0.06, len * 0.7, w * 0.05, len); blade.lineTo(-w / 2, len * 0.92); blade.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(blade, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); geo.translate(0, 0.12, -0.03);
  const b = new THREE.Mesh(geo, steel); b.castShadow = true; g.add(b);
  const tips = handPrints(len, w * 1.5); g.add(tips);
  g.userData = { steel, tips, len };
  return g;
}
export function makeBroadsword() {
  const g = new THREE.Group(); const len = 3.8, w = 0.62;
  const steel = new THREE.MeshStandardMaterial({ color: '#e3e9ee', roughness: 0.18, metalness: 0.8, emissive: '#ff3b2f', emissiveIntensity: 0 }); steel.userData.keep = true;
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 10), std('#4e342e', 0.7, 0, true), 0, -0.5, 0, g); mesh(new THREE.SphereGeometry(0.2, 12, 8), std('#ffca28', 0.3, 0.7, true), 0, -1.05, 0, g);
  mesh(new THREE.BoxGeometry(1.5, 0.18, 0.24), std('#ffca28', 0.3, 0.7, true), 0, 0.05, 0, g);
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, len - 0.5); s.lineTo(0, len); s.lineTo(-w / 2, len - 0.5); s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); geo.translate(0, 0.14, -0.04);
  const b = new THREE.Mesh(geo, steel); b.castShadow = true; g.add(b); mesh(new THREE.BoxGeometry(0.08, len - 0.7, 0.13), std('#9fb0b8', 0.25, 0.8, true), 0, len / 2, 0, g);
  const tips = handPrints(len, w * 0.9, 0.1); g.add(tips);
  g.userData = { steel, tips, len };
  return g;
}

// ---------- effects ----------
// sound rings coming off a blade
export function makeCry(color = '#ff5a4a', n = 4, size = 1) {
  const g = new THREE.Group(); const rings = Array.from({ length: n }, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(r); return r; });
  g.userData.tick = (t, on = 1) => { rings.forEach((r, i) => { const k = ((t * 1.4 + i / n) % 1); r.scale.setScalar(size * (0.3 + k * 2.4)); r.material.opacity = on * (1 - k) * 0.8; }); };
  return g;
}
export function makeNote(text = '♪', color = '#ffe08a', s = 1) {
  const t = memo('note' + text + color, () => canvasTex(128, 128, (c, w, h) => { c.font = '900 100px "Segoe UI Symbol", Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = color; c.shadowBlur = 20; c.fillStyle = '#ffffff'; c.fillText(text, w / 2, h / 2); c.shadowBlur = 0; c.strokeStyle = color; c.lineWidth = 3; c.strokeText(text, w / 2, h / 2); }));
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); sp.scale.set(0.9 * s, 0.9 * s, 1); return sp;
}
// a stream of notes rising from a point; tick(t, on)
export function noteStream(scene, x, y, z, { color = '#ffe08a', n = 7, s = 1, seed = 1, rise = 4.5, spread = 2.4 } = {}) {
  const r = rng(seed); const ns = Array.from({ length: n }, (_, i) => { const sp = makeNote(i % 3 ? '♪' : '♫', color, s * (0.7 + r() * 0.5)); scene.add(sp); return { sp, ph: r(), dx: (r() - 0.5) * spread, dz: (r() - 0.5) * spread * 0.66 }; });
  return (t, on = 1) => ns.forEach((q) => { const k = (t * 0.35 + q.ph) % 1; q.sp.position.set(x + q.dx * k + Math.sin(t * 2 + q.ph * 6) * 0.25, y + k * rise, z + q.dz * k); q.sp.material.opacity = on * Math.sin(k * Math.PI); q.sp.visible = on > 0.01; });
}
const sprite = (color, add = true, map = SOFT()) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !add }));
// sparks flying out with gravity; tick(dt) with dt the seconds since the burst
export function makeBurst(scene, x, y, z, { color = '#ffd36b', n = 40, speed = 7, size = 0.28, gravity = 10, life = 0.9, seed = 1, add = true } = {}) {
  const r = rng(seed); const ps = Array.from({ length: n }, () => { const s = sprite(color, add); scene.add(s); const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1); const v = speed * (0.4 + r() * 0.6); return { s, d: new THREE.Vector3(Math.sin(ph) * Math.cos(th) * v, Math.abs(Math.cos(ph)) * v * 0.8 + 1.5, Math.sin(ph) * Math.sin(th) * v), sz: size * (0.5 + r()), l: life * (0.6 + r() * 0.6) }; });
  return (dt) => ps.forEach((p) => { const k = dt / p.l; p.s.visible = dt >= 0 && k < 1; if (!p.s.visible) return; p.s.position.set(x + p.d.x * dt, Math.max(0.05, y + p.d.y * dt - 0.5 * gravity * dt * dt), z + p.d.z * dt); p.s.scale.setScalar(p.sz * (1 - k * 0.6)); p.s.material.opacity = 1 - k; });
}
// a sand cloud puffing out along the ground; tick(dt)
export function makeDust(scene, x, z, { n = 12, s = 1, color = '#e2c99b', life = 1.4, seed = 2, y = 0.3 } = {}) {
  const r = rng(seed); const ps = Array.from({ length: n }, () => { const sp = sprite(color, false); scene.add(sp); const a = r() * Math.PI * 2; return { sp, a, v: 1.6 + r() * 1.6, up: 0.3 + r() * 0.8, sz: 0.8 + r() * 0.8 }; });
  return (dt) => ps.forEach((p) => { const k = dt / life; p.sp.visible = dt >= 0 && k < 1; if (!p.sp.visible) return; const e = 1 - Math.pow(1 - k, 2); p.sp.position.set(x + Math.cos(p.a) * p.v * e * s, y + p.up * e * s, z + Math.sin(p.a) * p.v * e * s); p.sp.scale.setScalar(s * p.sz * (0.6 + e * 1.6)); p.sp.material.opacity = 0.75 * (1 - k); });
}
// a flat shockwave ring on the sand; tick(dt)
export function makeShock(scene, x, z, { color = '#fff1d0', size = 10, life = 0.8 } = {}) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scene.add(m);
  return (dt) => { const k = dt / life; m.visible = dt >= 0 && k < 1; if (!m.visible) return; m.scale.setScalar(0.5 + k * size); m.material.opacity = 0.6 * (1 - k); };
}
// a bright flash at a point; tick(dt)
export function makeFlash(scene, x, y, z, { color = '#fff4d6', size = 5, life = 0.35 } = {}) {
  const s = sprite(color); s.position.set(x, y, z); scene.add(s);
  return (dt) => { const k = dt / life; s.visible = dt >= 0 && k < 1; if (!s.visible) return; s.scale.setScalar(size * (0.4 + k)); s.material.opacity = 1 - k; };
}
// confetti falling over the arena; tick(t, start)
export function makeConfetti(scene, { n = 420, area = 20, y0 = 20, seed = 5 } = {}) {
  const r = rng(seed); const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), n); im.castShadow = false; im.frustumCulled = false; scene.add(im);
  const cols = ['#ff4f6d', '#ffd23f', '#3fc1ff', '#66e08a', '#b388ff', '#ffffff', '#ff9f43']; const c = new THREE.Color();
  const ps = Array.from({ length: n }, (_, i) => { im.setColorAt(i, c.set(cols[(r() * cols.length) | 0])); return { x: (r() - 0.5) * area * 2, z: (r() - 0.5) * area * 2, h: r() * 10, v: 2.2 + r() * 1.6, sp: 3 + r() * 5, ph: r() * 6 }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return (t, start, cam) => { const dt = t - start; ps.forEach((p, i) => { const y = y0 + p.h - Math.max(0, dt) * p.v; const on = dt >= 0 ? 1 : 0; const land = y <= 0.03;
    P.set(p.x + Math.sin(t * 1.3 + p.ph) * 0.6, land ? 0.03 : y, p.z + Math.cos(t * 1.1 + p.ph) * 0.6); E.set(land ? -Math.PI / 2 : t * p.sp + p.ph, land ? p.ph : t * p.sp * 0.7, 0); Q.setFromEuler(E); S.setScalar(cam && P.distanceTo(cam.position) < 2.2 ? 0 : on);
    M.compose(P, Q, S); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; };
}

// ---------- the arena ----------
function sandTex() { return memo('sand', () => rep(canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#cfae78'; c.fillRect(0, 0, w, h); const r = rng(6);
  for (let i = 0; i < 60; i++) { const g = c.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 60 + r() * 140); g.addColorStop(0, `rgba(${r() < 0.5 ? '190,150,95' : '245,222,176'},0.35)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '150,110,65' : '255,244,214'},${0.12 + r() * 0.25})`; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  c.lineWidth = 2; for (let y = 0; y < h; y += 14) { c.strokeStyle = `rgba(160,120,70,${0.06 + r() * 0.05})`; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 90 + y) * 4); c.stroke(); } }), 5, 5)); }
function sandOverlay() { return memo('sandov', () => canvasTex(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5); g.addColorStop(0, 'rgba(120,85,45,0)'); g.addColorStop(1, 'rgba(120,85,45,0.45)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(12); for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(110,78,40,${0.04 + r() * 0.06})`; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 26, 3 + r() * 9, r() * 3, 0, Math.PI * 2); c.fill(); }
  for (let k = 0; k < 6; k++) { let x = w * (0.2 + r() * 0.6), y = h * (0.2 + r() * 0.6); const a = r() * 6; for (let s = 0; s < 14; s++) { x += Math.cos(a) * 16; y += Math.sin(a) * 16; c.fillStyle = 'rgba(110,78,40,0.13)'; c.beginPath(); c.ellipse(x + (s % 2 ? 5 : -5), y, 5, 8, a, 0, Math.PI * 2); c.fill(); } } })); }
function emblemTex() { return memo('emblem', () => canvasTex(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2; c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,244,220,0.45)'; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, 470, 0, 7); c.stroke(); c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 430, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(196,60,45,0.55)'; c.lineWidth = 22; c.beginPath(); c.arc(cx, cy, 395, 0, 7); c.stroke();
  c.fillStyle = 'rgba(255,244,220,0.35)'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.save(); c.translate(cx, cy); c.rotate(a); c.beginPath(); c.moveTo(-22, -170); c.lineTo(0, -330); c.lineTo(22, -170); c.fill(); c.restore(); }
  c.beginPath(); c.arc(cx, cy, 150, 0, 7); c.fill(); c.fillStyle = 'rgba(196,60,45,0.55)'; for (const s of [-1, 1]) { c.save(); c.translate(cx, cy); c.rotate(s * 0.7); c.fillRect(-12, -130, 24, 230); c.fillRect(-45, 70, 90, 16); c.restore(); } })); }
function archTex() { return memo('arch', () => rep(canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#d8c9ad'; c.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 20) for (let x = (y / 20) % 2 ? -20 : 0; x < w; x += 40) { c.fillStyle = `rgba(${r() < 0.5 ? '170,150,120' : '240,228,206'},0.35)`; c.fillRect(x + 1, y + 1, 38, 18); }
  for (let i = 0; i < 4; i++) { const x = i * 128 + 24, top = 60; const g = c.createLinearGradient(0, top, 0, h); g.addColorStop(0, '#4a3c30'); g.addColorStop(1, '#2c241d'); c.fillStyle = g; c.beginPath(); c.moveTo(x, h - 16); c.lineTo(x, top + 40); c.arc(x + 40, top + 40, 40, Math.PI, 0); c.lineTo(x + 80, h - 16); c.fill(); c.strokeStyle = '#efe2c8'; c.lineWidth = 8; c.beginPath(); c.arc(x + 40, top + 40, 44, Math.PI, 0); c.stroke(); }
  c.fillStyle = '#efe2c8'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 16, w, 16); }), 26, 1)); }
function stripeTex() { return memo('stripe', () => rep(canvasTex(128, 16, (c, w, h) => { c.fillStyle = '#d93a32'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3e0'; c.fillRect(w / 2, 0, w / 2, h); }), 70, 1)); }
function strawTex() { return memo('straw', () => canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#e0b850'; c.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 260; i++) { c.strokeStyle = r() < 0.5 ? 'rgba(160,120,30,0.5)' : 'rgba(255,236,150,0.6)'; c.lineWidth = 1.5; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 14, y + (r() - 0.5) * 4); c.stroke(); } c.fillStyle = 'rgba(120,80,20,0.6)'; c.fillRect(30, 0, 4, h); c.fillRect(94, 0, 4, h); })); }
function crestTex(col, seed) { return memo('crest' + col + (seed % 3), () => canvasTex(128, 192, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.85)'; const k = seed % 3;
  if (k === 0) { c.beginPath(); c.moveTo(64, 40); c.lineTo(100, 70); c.lineTo(100, 110); c.quadraticCurveTo(100, 150, 64, 165); c.quadraticCurveTo(28, 150, 28, 110); c.lineTo(28, 70); c.fill(); } else if (k === 1) { c.beginPath(); c.arc(64, 96, 34, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(64, 96, 18, 0, 7); c.fill(); } else { c.fillRect(56, 40, 16, 120); c.fillRect(32, 70, 64, 14); }
  c.fillStyle = '#f5c542'; c.fillRect(0, 0, w, 12); c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(i * 32, h - 26); c.lineTo(i * 32 + 16, h); c.lineTo(i * 32 + 32, h - 26); } c.fill(); })); }
function crackTex() { return memo('crack', () => canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; const r = rng(8); const cx = w * 0.45, cy = h * 0.4; for (let i = 0; i < 11; i++) { c.beginPath(); c.moveTo(cx, cy); let x = cx, y = cy; const a = i / 11 * Math.PI * 2 + r() * 0.4; for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5) * 0.8) * 32; y += Math.sin(a + (r() - 0.5) * 0.8) * 32; c.lineTo(x, y); } c.stroke(); } for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(cx, cy, k * 28, 0, 7); c.stroke(); } })); }
function cloudTex() { return memo('cloud', () => canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const r = rng(14); for (let i = 0; i < 14; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, s = 20 + r() * 34; const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } })); }

const atRing = (o, a, r, y = 0) => { o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.lookAt(0, y, 0); return o; };
function makeTower(h = 36) {
  const g = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ map: stoneTex('#d3c6ad', [3, 8]) });
  mesh(new THREE.CylinderGeometry(5, 5.5, h, 24), sm, 0, h / 2, 0, g); mesh(new THREE.ConeGeometry(6.0, 8, 24), std('#a3402f'), 0, h + 4.6, 0, g);
  mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.8, 24), std('#e8dcc4'), 0, h + 0.4, 0, g);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), std('#5d4037'), 0, h + 10, 0, g); const flag = plane(3.2, 1.8, std('#e53935', 0.6, 0, true, { side: THREE.DoubleSide }), 1.6, h + 11.4, 0, g);
  const wins = []; const ct = crackTex();
  for (const y of [h - 14, h - 9, h - 4]) { const w = new THREE.Group(); w.position.set(0, y, 5.25); g.add(w); box(3.0, 4.2, 0.4, std('#5d4037'), 0, 0, -0.1, w); const gm = new THREE.MeshPhongMaterial({ color: '#a8dcff', shininess: 90, emissive: '#2a4a66' }); gm.userData.keep = true; plane(2.4, 3.6, gm, 0, 0, 0.12, w);
    box(0.12, 3.6, 0.1, std('#5d4037'), 0, 0, 0.16, w); box(2.4, 0.12, 0.1, std('#5d4037'), 0, 0.3, 0.16, w);
    wins.push(plane(2.4, 3.6, new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0.2, w)); }
  g.userData = { wins, crack(v) { wins.forEach((w) => { w.material.opacity = v; }); }, flag };
  return g;
}
function makeGate() {
  const g = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ map: stoneTex('#cbbd9f', [1, 3]) });
  for (const s of [-1, 1]) box(1.3, 5.0, 1.6, sm, s * 3.2, 2.5, 0, g); box(7.8, 1.3, 1.6, sm, 0, 5.4, 0, g);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex('#7a5233', { planks: 5, seed: 4 }) });
  for (const s of [-1, 1]) { box(2.55, 4.4, 0.25, wood, s * 1.3, 2.2, 0.2, g); for (const y of [0.9, 3.4]) box(2.5, 0.22, 0.08, std('#2e2a27', 0.4, 0.6, true), s * 1.3, y, 0.36, g); mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 16), std('#2e2a27', 0.4, 0.6, true), s * 0.45, 2.2, 0.4, g); }
  return g;
}
function makeBarrel() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.4, 16), new THREE.MeshStandardMaterial({ map: woodTex('#8d5a32', { planks: 8, seed: 7 }) }), 0, 0.7, 0, g); for (const y of [0.25, 1.15]) { const b = mesh(new THREE.TorusGeometry(0.63, 0.04, 4, 20), std('#3a3330'), 0, y, 0, g); b.rotation.x = Math.PI / 2; } return g; }
function makeCrate() { const g = new THREE.Group(); box(1.3, 1.3, 1.3, new THREE.MeshStandardMaterial({ map: woodTex('#b58552', { planks: 4, seed: 3 }) }), 0, 0.65, 0, g); for (const s of [-1, 1]) box(1.34, 0.14, 0.14, std('#7a5233'), 0, 0.65 + s * 0.5, 0.62, g); return g; }
function makeHay() { const g = new THREE.Group(); box(2.0, 1.0, 1.1, new THREE.MeshStandardMaterial({ map: strawTex() }), 0, 0.5, 0, g); return g; }
function makeRack() { const g = new THREE.Group(); const w = std('#6d4c33'); for (const s of [-1, 1]) box(0.18, 2.4, 0.18, w, s * 1.3, 1.2, 0, g); box(2.8, 0.16, 0.2, w, 0, 2.1, 0, g); box(2.8, 0.16, 0.2, w, 0, 0.5, 0, g);
  for (let i = 0; i < 4; i++) { const sp = new THREE.Group(); sp.position.set(-0.9 + i * 0.6, 0.1, 0.18); sp.rotation.z = 0.08 * (i - 1.5); g.add(sp); mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 6), std('#8a6a4a'), 0, 1.5, 0, sp); mesh(new THREE.ConeGeometry(0.12, 0.45, 8), std('#cfd8dc', 0.3, 0.6, true), 0, 3.2, 0, sp); }
  return g; }
function makeDummy() { const g = new THREE.Group(); box(0.2, 3.2, 0.2, std('#6d4c33'), 0, 1.6, 0, g); mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.4, 12), new THREE.MeshStandardMaterial({ map: strawTex() }), 0, 2.2, 0, g); mesh(new THREE.SphereGeometry(0.42, 12, 10), std('#d9c08a'), 0, 3.25, 0, g); box(2.0, 0.14, 0.14, std('#6d4c33'), 0, 2.6, 0, g); return g; }
function makeBrazier() { const g = new THREE.Group(); box(0.25, 1.0, 0.25, std('#3a3330', 0.4, 0.5, true), 0, 0.5, 0, g); mesh(new THREE.CylinderGeometry(0.6, 0.3, 0.45, 12), std('#3a3330', 0.4, 0.5, true), 0, 1.2, 0, g);
  const fl = [0, 1].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.position.set(0, 1.9 + i * 0.15, 0); g.add(s); return s; }); g.userData.fl = fl; return g; }

const SHIRTS = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1', '#f06292', '#ffffff', '#6d4c41', '#3949ab', '#26a69a'];
const SKINS = ['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#f6d2b0', '#b67b52', '#5d3a24'];
const HAIRS = ['#2b1d14', '#4a2f1d', '#8a5a2b', '#d9a54a', '#151515', '#b33a2a', '#e8e0d0', '#1e88e5', '#e53935', '#fdd835'];
const FLAGC = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#ff7043', '#ab47bc'];
function makeCrowd(scene, rows = 6, r0 = R + 3.2) { // block spectators on the steps; tick(t, cheer 0..1)
  const per = []; const r = rng(21);
  for (let row = 0; row < rows; row++) { const rr = r0 + row * 2.6, n = Math.floor(rr * 2.35); for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.1) continue;
    const kid = r() < 0.16; per.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, y: 4.2 + row * 1.7, a, s: kid ? 0.72 : 0.9 + r() * 0.2, ph: r() * 6, sp: 5 + r() * 3, lag: r() * 0.35, sh: SHIRTS[(r() * SHIRTS.length) | 0], sk: SKINS[(r() * SKINS.length) | 0], hr: HAIRS[(r() * HAIRS.length) | 0], flag: r() < 0.08 ? FLAGC[(r() * FLAGC.length) | 0] : null }); } }
  const N = per.length; const mk = (geo, mat, n = N) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const body = mk(new THREE.BoxGeometry(1.2, 1.6, 0.8), std('#fff')); const plain = std('#fff'), face = std('#fff', 0.6, 0, false, { map: FACE() });
  const head = mk(new THREE.BoxGeometry(0.9, 0.9, 0.9), [plain, plain, plain, plain, face, plain]); const hair = mk(new THREE.BoxGeometry(0.98, 0.3, 0.98), std('#fff'));
  const arm = mk(new THREE.BoxGeometry(0.36, 1.2, 0.36), std('#fff'), N * 2);
  const c = new THREE.Color(); per.forEach((p, i) => { body.setColorAt(i, c.set(p.sh)); head.setColorAt(i, c.set(p.sk)); hair.setColorAt(i, c.set(p.hr)); arm.setColorAt(i * 2, c.set(p.sh)); arm.setColorAt(i * 2 + 1, c.set(p.sh)); });
  per.filter((p) => p.flag).forEach((p, k) => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), std('#6d4c33'), 0, 1.1, 0, g); plane(1.3, 0.8, std(p.flag, 0.7, 0, false, { side: THREE.DoubleSide }), 0.65, 1.8, 0, g); p.fg = g; p.k = k; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  const tick = (t, cheer = 0.2, ears = 0) => { per.forEach((p, i) => { const ch = Math.max(0, Math.min(1, (cheer - p.lag * 0.5) / 0.6)); const j = Math.max(0, Math.sin(t * p.sp + p.ph)) * (0.08 + 0.5 * ch); const ry = -p.a - Math.PI / 2; const s = p.s;
    Q.setFromEuler(E.set(0, ry, 0)); S.setScalar(s); const cs = Math.cos(ry), sn = Math.sin(ry); const at = (lx, ly) => P.set(p.x + lx * cs * s, p.y + j + ly * s, p.z - lx * sn * s);
    M.compose(at(0, 0.8), Q, S); body.setMatrixAt(i, M); M.compose(at(0, 2.05), Q, S); head.setMatrixAt(i, M); M.compose(at(0, 2.58), Q, S); hair.setMatrixAt(i, M);
    for (const sd of [-1, 1]) { let th = ch > 0.05 ? ch * (Math.PI - 0.5 + Math.sin(t * p.sp * 0.8 + p.ph + sd) * 0.35) : 0.08; const ea = clamp01((ears - p.lag) / 0.4); if (ea > 0) th = th * (1 - ea) + ea * (2.35 + Math.sin(t * 9 + p.ph) * 0.08); if (p.flag && sd > 0) th = Math.PI - 0.25; const ang = sd * th;
      const lx = sd * 0.78 + 0.6 * Math.sin(ang), ly = 1.55 - 0.6 * Math.cos(ang); Q.setFromEuler(E.set(0, ry, ang)); M.compose(at(lx, ly), Q, S); arm.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), M);
      if (p.flag && sd > 0) { p.fg.position.copy(at(sd * 0.78 + 1.2 * Math.sin(ang), 1.55 - 1.2 * Math.cos(ang))); p.fg.rotation.set(0, ry + Math.PI / 2 + Math.sin(t * 3 + p.ph) * 0.5 * (0.3 + ch), Math.sin(t * 2 + p.k) * 0.12); } } });
    body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = hair.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = true; };
  tick(0, 0.2); return tick;
}
function bunting(scene, a0, a1, y0, sag, n, seed) { const R2 = 39.5; const p0 = new THREE.Vector3(Math.cos(a0) * R2, y0, Math.sin(a0) * R2), p1 = new THREE.Vector3(Math.cos(a1) * R2, y0, Math.sin(a1) * R2);
  const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const p = p0.clone().lerp(p1, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#3a3330' })));
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.45, 0, 0, 0.45, 0, 0, 0, -0.9, 0], 3)); tri.computeVertexNormals();
  const mats = FLAGC.map((c) => std(c, 0.7, 0, false, { side: THREE.DoubleSide })); const d = p1.clone().sub(p0); const ry = -Math.atan2(d.z, d.x); const r = rng(seed);
  for (let i = 1; i < n; i++) { const u = i / n; const p = p0.clone().lerp(p1, u); p.y -= sag * 4 * u * (1 - u); const m = new THREE.Mesh(tri, mats[(i + (r() * 2 | 0)) % mats.length]); m.position.copy(p); m.rotation.y = ry; m.castShadow = true; scene.add(m); } }

export function buildArena(scene) {
  skySphere(scene, SKY_DAY); scene.fog = new THREE.Fog('#efdcc0', 90, 330); scene.userData.env = 0.12;
  for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(), transparent: true, depthWrite: false, fog: false, opacity: 0.92 })); const a = i / 12 * Math.PI * 2 + 0.2; s.position.set(Math.cos(a) * 300, 70 + (i * 37) % 80, Math.sin(a) * 300); s.scale.set(110 + (i * 13) % 50, 45, 1); scene.add(s); }
  const sand = new THREE.Mesh(new THREE.CircleGeometry(R + 0.5, 72), new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; scene.add(sand);
  const ov = new THREE.Mesh(new THREE.CircleGeometry(R + 0.5, 72), std('#fff', 1, 0, false, { map: sandOverlay(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); ov.rotation.x = -Math.PI / 2; ov.position.y = 0.01; ov.receiveShadow = true; scene.add(ov);
  const em = new THREE.Mesh(new THREE.CircleGeometry(8, 64), std('#fff', 1, 0, false, { map: emblemTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); em.rotation.x = -Math.PI / 2; em.position.y = 0.02; em.receiveShadow = true; scene.add(em);
  { const r = rng(31); const n = 260; const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.12, 0), std('#fff', 0.9), n); const M = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R - 0.8); const s = 0.5 + r() * 1.4; M.makeScale(s, s * 0.6, s); M.setPosition(Math.cos(a) * d, 0.04, Math.sin(a) * d); im.setMatrixAt(i, M); im.setColorAt(i, c.set(r() < 0.5 ? '#b9a27a' : '#9a8a72')); } im.receiveShadow = true; scene.add(im); }
  const outer = plane(800, 800, std('#8fae6a', 1), 0, -0.05, 0, scene); outer.rotation.x = -Math.PI / 2;
  // the wall: stone ring, coping, pilasters with shields, banners, braziers, gates
  const sm = new THREE.MeshStandardMaterial({ map: stoneTex('#cdbfa5', [26, 1]) });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 3.6, 72, 1, true), sm); wall.material.side = THREE.DoubleSide; wall.position.y = 1.8; wall.receiveShadow = true; scene.add(wall);
  const cop = new THREE.Mesh(new THREE.TorusGeometry(R + 0.6, 0.38, 6, 72), std('#efe4d0')); cop.rotation.x = Math.PI / 2; cop.position.y = 3.6; scene.add(cop);
  const pm = new THREE.MeshStandardMaterial({ map: stoneTex('#ddd0b6', [1, 3]) }); const shieldCols = ['#c62828', '#1565c0', '#2e7d32', '#f9a825'];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + Math.PI / 18; if (Math.abs(Math.cos(a)) > 0.985) continue; const p = atRing(new THREE.Group(), a, R + 0.25); scene.add(p); box(1.1, 4.1, 0.7, pm, 0, 2.05, 0, p);
    const sh = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 20), std(shieldCols[i % 4], 0.5), 0, 2.3, 0.45, p); sh.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.2, 10, 8), std('#f5c542', 0.3, 0.6, true), 0, 2.3, 0.55, p); mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 24), std('#d8d8d8', 0.3, 0.6, true), 0, 2.3, 0.52, p); }
  const bcol = ['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#6a1b9a'];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.05) continue; const b = atRing(new THREE.Group(), a, R + 0.2, 0); scene.add(b); plane(1.5, 2.5, std('#fff', 0.7, 0, false, { map: crestTex(bcol[i % 5], i), side: THREE.DoubleSide }), 0, 2.1, 0.05, b); box(1.8, 0.1, 0.1, std('#5d4037'), 0, 3.4, 0.1, b); }
  const braziers = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.17; const z = atRing(makeBrazier(), a, R + 0.6, 3.9); scene.add(z); braziers.push(z); }
  for (const a of [Math.PI, 0]) scene.add(atRing(makeGate(), a, R + 0.45));
  // props along the wall
  const props = [[makeBarrel, 2.35, 0], [makeBarrel, 2.42, 1], [makeBarrel, 2.38, 2], [makeCrate, 2.55, 0], [makeCrate, 2.6, 1], [makeHay, 1.95, 0], [makeRack, 2.85, 0], [makeDummy, 1.55, 0],
    [makeBarrel, -2.3, 0], [makeCrate, -2.42, 0], [makeHay, -1.85, 0], [makeHay, -1.92, 1], [makeRack, -2.85, 0], [makeDummy, -1.2, 0], [makeBarrel, 0.62, 0], [makeCrate, 0.7, 0], [makeRack, -0.62, 0], [makeHay, 1.2, 0], [makeBarrel, -0.95, 0], [makeCrate, 1.0, 1]];
  props.forEach(([f, a, k]) => { const o = atRing(f(), a + (k ? (k % 2 ? 0.035 : -0.03) : 0), R - 1.4 - (k === 2 ? 0.9 : 0)); if (k === 1 && f === makeCrate) o.position.y = 1.3; o.rotateY((k * 0.7) % 1); scene.add(o); });
  // stepped stands with wooden benches
  const rm = new THREE.MeshStandardMaterial({ map: stoneTex('#c9bca4', [40, 1]) }); rm.side = THREE.DoubleSide; const bench = std('#b07d52', 0.8), bench2 = std('#c89a6a', 0.8);
  for (let row = 0; row < 7; row++) { const rr = R + 1.8 + row * 2.6; const st = new THREE.Mesh(new THREE.CylinderGeometry(rr - 1.3, rr - 1.3, 1.7, 72, 1, true), rm); st.position.y = 4.2 + row * 1.7 - 0.85; st.receiveShadow = true; scene.add(st);
    const top = new THREE.Mesh(new THREE.RingGeometry(rr - 1.3, rr + 1.3, 72), row % 2 ? bench : bench2); top.rotation.x = -Math.PI / 2; top.position.y = 4.2 + row * 1.7; top.receiveShadow = true; scene.add(top); }
  const crowd = makeCrowd(scene, 6);
  // the arched rim wall and the striped awning, open towards the towers
  const t0 = Math.PI / 2 + GAP, tl = Math.PI * 2 - 2 * GAP;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(41.5, 41.5, 8, 120, 1, true, t0, tl), new THREE.MeshStandardMaterial({ map: archTex(), side: THREE.DoubleSide })); rim.position.y = 18.4; rim.receiveShadow = true; scene.add(rim);
  const aw = new THREE.Mesh(new THREE.CylinderGeometry(42, 36.5, 1.8, 120, 1, true, t0, tl), new THREE.MeshStandardMaterial({ map: stripeTex(), side: THREE.DoubleSide, roughness: 0.8 })); aw.position.y = 22.0; scene.add(aw);
  const pennants = []; const pen = new THREE.BufferGeometry(); pen.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.4, 0, 0, -0.4, 0, 2.6, 0, 0], 3)); pen.computeVertexNormals();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < GAP) continue; const g = new THREE.Group(); g.position.set(Math.cos(a) * 42.2, 22.9, Math.sin(a) * 42.2); scene.add(g); mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 6), std('#5d4037'), 0, 1.7, 0, g); const f = new THREE.Mesh(pen, std(FLAGC[i % FLAGC.length], 0.7, 0, false, { side: THREE.DoubleSide })); f.position.y = 3.0; g.add(f); pennants.push(f); }
  bunting(scene, 2.2, -0.9, 21, 4.5, 46, 1); bunting(scene, -2.2, 0.9, 21, 4.5, 46, 2); bunting(scene, Math.PI * 0.5, -Math.PI * 0.5, 22, 5.5, 52, 3);
  // two towers behind the champion's side, the royal box opposite
  const towers = [[54, -20], [54, 20]].map(([x, z]) => { const t = makeTower(36); t.position.set(x, 0, z); t.lookAt(0, 0, 0); scene.add(t); return t; });
  const roy = new THREE.Group(); roy.position.set(-R - 7, 9.5, 0); scene.add(roy); box(5, 0.5, 11, std('#7b1fa2'), 0, 4.6, 0, roy); for (const z of [-5, 5]) box(0.45, 4.6, 0.45, std('#ffca28', 0.35, 0.5), 2.2, 2.3, z, roy); box(0.3, 1.4, 10.4, std('#7b1fa2'), 2.4, 0.7, 0, roy);
  // the town and trees beyond
  { const r = rng(44); const walls = ['#efe3cf', '#e8d2b0', '#f3efe6', '#e6c9a8']; const roofs = ['#a3402f', '#8e3b2e', '#b5653a', '#6d4c41']; for (let i = 0; i < 42; i++) { const a = r() * Math.PI * 2, d = 58 + r() * 50; const w = 6 + r() * 5, h = 5 + r() * 6; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.rotation.y = r() * 3; scene.add(g); box(w, h, w * 0.8, std(walls[i % 4], 0.8), 0, h / 2, 0, g); const rf = mesh(new THREE.ConeGeometry(w * 0.78, 3.5, 4), std(roofs[i % 4], 0.8), 0, h + 1.75, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.8; }
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 50 + r() * 60; const t = makeRoundTree(1.4 + r(), i * 7); t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(t); } }
  // golden dust in the air
  const NM = 380; const mp = new Float32Array(NM * 3); const r = rng(50); const seeds = Array.from({ length: NM }, () => [r() * 6.283, Math.sqrt(r()) * 19, r() * 13 + 0.4, r()]);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: SOFT(), color: '#ffe2a8', size: 0.16, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); motes.frustumCulled = false; scene.add(motes);
  // light: warm afternoon sun, lower for longer shadows
  const d = new THREE.DirectionalLight('#fff0d8', 1.75); d.position.set(30, 34, 24); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -46; sc.right = sc.top = 46; sc.near = 1; sc.far = 200; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; scene.add(d);
  scene.add(new THREE.HemisphereLight('#d2e6ff', '#9a7a50', 0.62));
  const tick = (t, cheer = 0.2, ears = 0) => { crowd(t, cheer, ears);
    braziers.forEach((b, i) => b.userData.fl.forEach((s, k) => { const f = 1 + Math.sin(t * 13 + i * 2 + k * 3) * 0.12 + Math.sin(t * 29 + i) * 0.08; s.scale.set(0.9 * f, 1.5 * f * (k ? 0.75 : 1), 1); }));
    pennants.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.6 + i) * 0.35; });
    towers.forEach((tw, i) => { tw.userData.flag.rotation.y = Math.sin(t * 2.2 + i) * 0.25; });
    seeds.forEach(([a, rr, y, ph], i) => { mp[i * 3] = Math.cos(a + t * 0.02) * rr + Math.sin(t * 0.4 + ph * 9) * 0.6; mp[i * 3 + 1] = (y + t * 0.18 + ph * 2) % 13.5 + 0.3; mp[i * 3 + 2] = Math.sin(a + t * 0.02) * rr + Math.cos(t * 0.3 + ph * 7) * 0.6; }); mg.attributes.position.needsUpdate = true; };
  tick(0, 0.2);
  return { crowd: tick, towers };
}
