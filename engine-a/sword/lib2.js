// Episode assets: lake, boat, railway bridge, dam, sunken church, dogs, fair, angels, VFX
import { THREE, rng, box, plane, lam, makeChar, concreteTex, woodTex, grassTex } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const RBX = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
const S_ = (c, r = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
function ctex(w, h, draw, repeat = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t; }

// ---------- sky ----------
export function skySphere(scene, stops, stars = 0) {
  const t = ctex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(5); for (let i = 0; i < stars; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.05 ? 2.5 : 1.3; g.fillRect(r() * w, r() * h * 0.45, s, s); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); scene.add(m); return m;
}
export const SKY_DAY = [[0, '#2f86e8'], [0.42, '#8cc8ff'], [0.5, '#dff0ff'], [1, '#a9c9e8']];
export const SKY_NIGHT = [[0, '#02031a'], [0.35, '#081045'], [0.5, '#1a2a70'], [1, '#05081c']];
export const SKY_DAWN = [[0, '#3a4fa0'], [0.3, '#f39aa0'], [0.47, '#ffd08a'], [0.5, '#fff0c8'], [1, '#c9a890']];
export const SKY_GOLD = [[0, '#4b7fd8'], [0.35, '#f7b98a'], [0.49, '#ffe0a0'], [0.5, '#fff4d6'], [1, '#d6b48c']];

// ---------- textures ----------
export function waterTex(base = '#2e8fd0', repeat = [8, 8]) { return ctex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; g.lineWidth = 2 + r() * 2; const x = r() * w, y = r() * h, l = 14 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,40,80,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 20, 4 + r() * 6, 0, 0, 7); g.fill(); } }, repeat); }
export function mudTex(repeat = [10, 10]) { return ctex(256, 256, (g, w, h) => { g.fillStyle = '#6b5236'; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,28,16' : '150,120,80'},${0.08 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,150,170,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 14 + r() * 20, 6 + r() * 8, r(), 0, 7); g.fill(); } }, repeat); }
export function stoneTex(base = '#9e9688', repeat = [3, 3]) { return ctex(256, 256, (g, w, h) => { g.fillStyle = '#6f685e'; g.fillRect(0, 0, w, h); const r = rng(11); const rows = 8;
  for (let y = 0; y < rows; y++) { let x = -(y % 2) * 20; while (x < w) { const bw = 36 + r() * 28; const l = 0.85 + r() * 0.3; const c = new THREE.Color(base).multiplyScalar(l); g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 2, y * h / rows + 2, bw - 4, h / rows - 4); x += bw; } } }, repeat); }
export function sandTex(repeat = [8, 8]) { return ctex(256, 256, (g, w, h) => { g.fillStyle = '#7d8a6a'; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,60,40' : '170,180,140'},${0.1 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); } }, repeat); }
function starTex() { return ctex(64, 64, (g) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 8 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); }); }
function softTex() { return ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
let _star, _soft; const STAR = () => _star || (_star = starTex()); const SOFT = () => _soft || (_soft = softTex());

// ---------- water ----------
export function makeWater(w = 400, d = 400, { color = '#2f93d6', y = 0, x = 0, z = 0, repeat } = {}) {
  const t = waterTex(color, repeat || [w / 12, d / 12]); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, metalness: 0.25, color: '#ffffff' }); m.userData.keep = true;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true;
  p.userData.tick = (t2) => { t.offset.set(t2 * 0.01, t2 * 0.025); }; return p;
}
export function ripples(scene, x, y, z, n = 4, color = '#ffffff', maxR = 4) {
  const rs = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.03, z); scene.add(m); rs.push(m); }
  return (t) => rs.forEach((m, i) => { const u = ((t * 0.6 + i / n) % 1); m.scale.setScalar(0.2 + u * maxR); m.material.opacity = (1 - u) * 0.8; });
}

// ---------- VFX ----------
export function makePoof(scene, x, y, z, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const r = rng(Math.floor(x * 7 + z * 3) + 9); const balls = [];
  const m = new THREE.MeshStandardMaterial({ color: '#f4f1ec', emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 1, transparent: true }); m.userData.keep = true;
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5 + r() * 0.4, 14, 10), m); const a = r() * Math.PI * 2, e = (r() - 0.3) * 1.2; b.userData.dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) + 0.3, Math.sin(a) * Math.cos(e)); g.add(b); balls.push(b); }
  g.visible = false;
  return (u) => { if (u < 0 || u > 1) { g.visible = false; return; } g.visible = true; const k = 1 - Math.pow(1 - u, 3); balls.forEach(b => { b.position.copy(b.userData.dir).multiplyScalar(k * 1.8 * s); b.scale.setScalar(s * (0.4 + k * 1.1)); }); m.opacity = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45; };
}
export function makeSparkles(scene, x, y, z, n = 10, spread = 2, color = '#ffe45c', size = 0.5) { const sp = []; const r = rng(n * 13 + Math.floor(x * 5));
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR(), color, transparent: true, depthWrite: false })); s.position.set(x + (r() - 0.5) * spread * 2, y + (r() - 0.5) * spread * 1.6, z + (r() - 0.5) * spread); s.userData.ph = r() * 6; s.userData.sz = size * (0.6 + r() * 0.8); scene.add(s); sp.push(s); }
  return (t, on = 1) => sp.forEach(s => { const k = Math.max(0, Math.sin(t * 6 + s.userData.ph)) * on; s.scale.setScalar(s.userData.sz * k + 0.0001); s.material.rotation = t * 2 + s.userData.ph; });
}
export function makeSplash(scene, x, y, z, n = 40, s = 1, color = '#e8f6ff') { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const r = rng(n + Math.floor(x));
  const m = new THREE.MeshStandardMaterial({ color, emissive: '#7fc4ee', emissiveIntensity: 0.1, roughness: 0.3, transparent: true }); m.userData.keep = true; const d = [];
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry((0.15 + r() * 0.35) * s, 10, 8), m); const a = r() * Math.PI * 2, sp = (1 + r() * 3) * s; b.userData.v = new THREE.Vector3(Math.cos(a) * sp * 0.6, (5 + r() * 6) * s, Math.sin(a) * sp * 0.6); g.add(b); d.push(b); }
  const cm = m.clone(); cm.userData.keep = true; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 1.3 * s, 1, 16, 1, true), cm); g.add(col);
  g.visible = false;
  return (u) => { if (u < 0 || u > 1.6) { g.visible = false; return; } g.visible = true; d.forEach(b => { b.position.set(b.userData.v.x * u, b.userData.v.y * u - 9.8 * s * u * u, b.userData.v.z * u); if (b.position.y < 0) b.position.y = 0; });
    const h = Math.max(0.01, Math.sin(Math.min(u, 1) * Math.PI) * 5 * s); col.scale.set(1 + u, h, 1 + u); col.position.y = h / 2; m.opacity = u < 1 ? 0.95 : 0.95 * (1.6 - u) / 0.6; cm.opacity = m.opacity * 0.45; };
}
export function makeTears(scene, ch, color = '#5ab8ff') { const m = S_(color, 0.2); m.userData.keep = true; const t = []; for (const sx of [-1, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m); d.scale.y = 1.4; ch.head.add(d); d.position.set(sx * 0.3, 0.5, 0.66); t.push(d); }
  return (u) => t.forEach((d, i) => { const k = (u * 1.4 + i * 0.5) % 1; d.position.y = 0.55 - k * 0.6; d.visible = k < 0.9; }); }

// ---------- characters ----------
export function addLifeJacket(ch) { const m = S_('#ff7a1a', 0.5); const g = new THREE.Group(); (ch.torsoSlot || ch.body).add(g);
  mesh(RBX(2.12, 1.75, 1.16, 0.12), m, 0, 3.08, 0, g); for (const x of [-0.45, 0.45]) mesh(RBX(0.18, 1.6, 1.2, 0.04), S_('#202020', 0.4), x, 3.1, 0, g); mesh(RBX(2.16, 0.16, 1.2, 0.04), S_('#202020', 0.4), 0, 2.6, 0, g);
  for (const x of [-0.75, 0.75]) mesh(RBX(0.5, 0.25, 1.18, 0.05), m, x, 4.0, 0, g); return g; }
export function addSash(ch, color = '#d32f2f') { const s = mesh(RBX(0.36, 2.6, 1.12, 0.04), S_(color, 0.45), 0, 3, 0, (ch.torsoSlot || ch.body)); s.rotation.z = 0.75; const m = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16), S_('#f5c542', 0.3, { metalness: 0.5 }), -0.35, 3.25, 0.6, (ch.torsoSlot || ch.body)); m.rotation.x = Math.PI / 2; return s; }
export function addCap(ch, color = '#1a237e', badge = '#f5c542') { const g = new THREE.Group(); (ch.headSlot || ch.head).add(g); mesh(RBX(1.46, 0.45, 1.4, 0.15), S_(color, 0.5), 0, 1.33, 0, g); mesh(RBX(1.3, 0.08, 0.6, 0.03), S_('#111', 0.4), 0, 1.13, 0.8, g); mesh(RBX(0.3, 0.3, 0.06, 0.05), S_(badge, 0.3), 0, 1.33, 0.71, g); return g; }
export function addHelmet(ch, color = '#f5c542') { const g = new THREE.Group(); (ch.headSlot || ch.head).add(g); const d = mesh(new THREE.SphereGeometry(0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), S_(color, 0.3), 0, 1.15, 0, g); d.scale.set(1.0, 0.7, 1.05); const b = mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 24), S_(color, 0.3), 0, 1.15, -0.1, g); b.scale.z = 1.15; return g; }
export function makeAngel(o = {}) { const ch = makeChar({ model: 'auto', skin: '#fff1dc', shirt: '#ffffff', accent: '#ffe9a8', pants: '#f4f4f4', jeans: false, shoes: '#ffffff', shoeAccent: '#ffe9a8', hair: '#fff0b8', hairStyle: o.hairStyle || 'short', expr: 'smile', ...o });
  const mats = new Set(); ch.root.traverse(m => { if (m.material) for (const x of [].concat(m.material)) if (x.isMeshStandardMaterial) mats.add(x); });
  const wm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4d6', emissiveIntensity: 0.5, side: THREE.DoubleSide, transparent: true, roughness: 0.6 }); mats.add(wm);
  for (const sx of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(sx * 0.4, 3.7, -0.55); (ch.torsoSlot || ch.body).add(wg); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(1.2, 1.6, 2.6, 1.6, 3.0, 0.6); sh.bezierCurveTo(2.4, 0.2, 2.6, -0.4, 2.0, -0.8); sh.bezierCurveTo(1.4, -0.6, 1.4, -1.6, 0.6, -1.9); sh.lineTo(0, 0);
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), wm); w.scale.x = sx; w.rotation.y = sx * 0.5; wg.add(w); wg.userData.sx = sx; (ch.wings ||= []).push(wg); }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 10, 32), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true })); halo.rotation.x = Math.PI / 2; halo.position.set(0, 1.95, 0); (ch.headSlot || ch.head).add(halo); mats.add(halo.material);
  mats.forEach(m => { m.transparent = true; m.userData.keep = true; if (m.isMeshStandardMaterial) { m.emissive = new THREE.Color('#fff3d0'); m.emissiveIntensity = 0.3; } });
  ch.faceMat.transparent = true; mats.add(ch.faceMat);
  ch.setOpacity = (o2) => { mats.forEach(m => { m.opacity = o2; m.depthWrite = o2 > 0.95; }); ch.root.visible = o2 > 0.01; };
  ch.flap = (t) => ch.wings.forEach(wg => { wg.rotation.y = wg.userData.sx * (0.2 + Math.sin(t * 5) * 0.25); });
  ch.setOpacity(1); return ch; }
export function randomPerson(seed) { const r = rng(seed); const pick = a => a[(r() * a.length) | 0]; // model: 'auto' = on the LoopKid model with these colours
  return { model: 'auto', shirt: pick(['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1', '#f06292', '#ffffff', '#6d4c41']), pattern: pick([null, null, 'stripes', 'hoodie', 'buttons']), accent: pick(['#ffffff', '#ffd54f', '#212121']),
    pants: pick(['#2d3e66', '#212121', '#5d4037', '#9ec3e6', '#455a64']), jeans: r() < 0.5, hair: pick(['#3b2414', '#141414', '#e0a96d', '#7b3f1d', '#f2c14e', '#5d4037']), hairStyle: pick(['short', 'curly', 'spiky', 'long', 'bob', 'dad']),
    skin: pick(['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#f6d2b0', '#b67b52']), kid: r() < 0.3, expr: pick(['smile', 'happy', 'neutral', 'smile']) }; }

export function prismRoof(W2, D2, R, mat, alongZ) { const geo = new THREE.BufferGeometry(); const v = alongZ ? [-W2, 0, -D2, W2, 0, -D2, W2, 0, D2, -W2, 0, D2, 0, R, -D2, 0, R, D2] : [-W2, 0, -D2, W2, 0, -D2, W2, 0, D2, -W2, 0, D2, -W2, R, 0, W2, R, 0];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(alongZ ? [0, 4, 1, 3, 2, 5, 0, 3, 5, 0, 5, 4, 1, 4, 5, 1, 5, 2] : [0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2]); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); mat.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; return m; }
// ---------- props ----------
export function makeBoat(color = '#e53935') { const g = new THREE.Group(); const hull = S_(color, 0.45), wood = S_('#c89058', 0.7), inside = S_('#f5efe6', 0.6);
  mesh(RBX(2.6, 0.5, 6, 0.2), hull, 0, 0.25, 0, g); for (const sx of [-1, 1]) { const s = mesh(RBX(0.25, 1.0, 6, 0.1), hull, sx * 1.3, 0.7, 0, g); s.rotation.z = sx * -0.18; }
  mesh(RBX(2.6, 1.0, 0.25, 0.1), hull, 0, 0.7, -3.0, g); const bow = mesh(new THREE.ConeGeometry(1.35, 2.2, 4, 1), hull, 0, 0.7, 3.6, g); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.55);
  mesh(RBX(2.3, 0.1, 5.6, 0.05), inside, 0, 0.55, 0, g); for (const z of [-1.6, 1.0]) mesh(RBX(2.5, 0.18, 0.8, 0.05), wood, 0, 1.05, z, g);
  for (const sx of [-1, 1]) { const o = new THREE.Group(); o.position.set(sx * 1.4, 1.1, -0.2); g.add(o); const sh = mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), wood, 0, 0, 0, o); sh.rotation.z = sx * 1.25; mesh(RBX(0.1, 0.9, 0.35, 0.04), wood, sx * 1.75, -0.6, 0, o).rotation.z = sx * 1.25; }
  mesh(RBX(1.4, 0.06, 0.8, 0.03), S_('#e0e0e0'), 1.4, 1.2, -2.4, g); // white stripe trim plate
  const inner = new THREE.Group(); inner.scale.setScalar(1.5); [...g.children].forEach(c => inner.add(c)); g.add(inner); return g; }
export function makeDock(len = 14, w = 4) { const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ map: woodTex('#a8784a', { planks: 6, seed: 3 }) });
  box(w, 0.3, len, wood, 0, 1.2, 0, g); for (let z = -len / 2 + 0.5; z <= len / 2; z += 3) for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) box(0.35, 3.2, 0.35, S_('#6d4c2e'), x, -0.2, z, g);
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) box(0.2, 0.2, len, S_('#7a5434'), x, 1.45, 0, g); return g; }
export function makeRailBridge(len = 80, h = 9) { const g = new THREE.Group(); const stone = new THREE.MeshStandardMaterial({ map: stoneTex('#a39a8c', [1, 3]) }); const steel = S_('#7a3b2a', 0.55); const spans = [];
  const piers = [-len / 2, -12, 12, len / 2];
  for (const x of piers) { const p = box(4, h + 8, 5, stone, x, (h - 8) / 2, 0, g); box(4.8, 0.6, 5.8, stone, x, h + 0.3, 0, g); }
  for (let i = 0; i < piers.length - 1; i++) { const a = piers[i], b = piers[i + 1]; const sg = new THREE.Group(); sg.position.set((a + b) / 2, h, 0); g.add(sg); const L = b - a - 4;
    box(L, 0.6, 4.6, steel, 0, 0.5, 0, sg); for (const z of [-2.2, 2.2]) { box(L, 0.4, 0.4, steel, 0, 4.2, z, sg); const n = Math.round(L / 3); for (let k = 0; k <= n; k++) { const x = -L / 2 + k * L / n; box(0.3, 3.8, 0.3, steel, x, 2.4, z, sg); if (k < n) { const d = box(Math.hypot(L / n, 3.6), 0.25, 0.25, steel, x + L / n / 2, 2.4, z, sg); d.rotation.z = (k % 2 ? 1 : -1) * Math.atan2(3.6, L / n); } } }
    for (let k = 0; k < L; k += 1.2) box(0.3, 0.15, 3.2, S_('#4e342e'), -L / 2 + k, 0.88, 0, sg); for (const z of [-0.8, 0.8]) box(L, 0.15, 0.15, S_('#9e9e9e', 0.3, { metalness: 0.4 }), 0, 1.0, z, sg);
    spans.push(sg); }
  return { group: g, spans }; }
export function makeDam(w = 120, h = 24) { const g = new THREE.Group(); const conc = new THREE.MeshStandardMaterial({ map: concreteTex([w / 8, h / 8], '#b9b4aa', true) });
  box(w, h, 7, conc, 0, h / 2 - 6, 0, g); box(w, 1.2, 9, conc, 0, h - 6 + 0.6, 0, g); for (let x = -w / 2 + 6; x < w / 2; x += 12) box(3, h, 4, conc, x, h / 2 - 6, 4.5, g);
  for (const z of [-4.2, 4.2]) { box(w, 0.15, 0.15, S_('#e0e0e0', 0.3), 0, h - 6 + 2.4, z, g); for (let x = -w / 2; x <= w / 2; x += 2.5) box(0.12, 1.2, 0.12, S_('#e0e0e0', 0.3), x, h - 6 + 1.8, z, g); }
  for (let x = -w / 2 + 10; x < w / 2; x += 20) { box(0.3, 5, 0.3, S_('#424242'), x, h - 6 + 3.5, -4.2, g); const l = mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c4' }), x, h - 6 + 6.1, -4.2, g); l.castShadow = false; }
  return g; }
export function makeCrack(parent, x, y, z, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const m = new THREE.MeshBasicMaterial({ color: '#1a1410' }); const r = rng(7); let px = 0, py = 3 * s;
  for (let i = 0; i < 9; i++) { const nx = px + (r() - 0.5) * 1.2 * s, ny = py - 0.75 * s; const L = Math.hypot(nx - px, ny - py); const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * s, L), m); seg.position.set((px + nx) / 2, (py + ny) / 2, 0.02); seg.rotation.z = Math.atan2(nx - px, -(ny - py)) * -1; g.add(seg);
    if (i % 3 === 1) { const bx = nx + (r() - 0.5) * 1.6 * s, by = ny - 0.5 * s; const b = new THREE.Mesh(new THREE.PlaneGeometry(0.08 * s, Math.hypot(bx - nx, by - ny)), m); b.position.set((nx + bx) / 2, (ny + by) / 2, 0.02); b.rotation.z = -Math.atan2(bx - nx, -(by - ny)); g.add(b); } px = nx; py = ny; }
  return g; }
export function makeJet(scene, x, y, z, dir = [0, 0, 1], n = 60, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const r = rng(5); const ds = [];
  const m = new THREE.MeshStandardMaterial({ color: '#dff3ff', emissive: '#9fd8ff', emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.9 }); m.userData.keep = true;
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry((0.12 + r() * 0.2) * s, 8, 6), m); b.userData.ph = r(); b.userData.sp = new THREE.Vector3(dir[0] * (6 + r() * 3) + (r() - 0.5) * 1.5, dir[1] * 6 + (r() - 0.2) * 2, dir[2] * (6 + r() * 3) + (r() - 0.5) * 1.5).multiplyScalar(s); g.add(b); ds.push(b); }
  return (t, k = 1) => ds.forEach(b => { const u = (t * 1.2 + b.userData.ph) % 1; const tt = u * 0.9; b.position.set(b.userData.sp.x * tt, b.userData.sp.y * tt - 9.8 * s * tt * tt, b.userData.sp.z * tt); b.scale.setScalar(k * (0.6 + u)); b.visible = k > 0.02; }); }
export function makeChurch() { const g = new THREE.Group(); const stone = new THREE.MeshStandardMaterial({ map: stoneTex('#b0a796', [2, 2]) }); const roof = S_('#5b4a42', 0.7); const dark = S_('#1d1a18', 0.9);
  box(9, 8, 14, stone, 0, 4, 0, g); const rf = prismRoof(5.2, 7.6, 4.6, roof, true); rf.position.y = 8; g.add(rf);
  for (const z of [-4, 0, 4]) for (const sx of [-1, 1]) { const w = plane(1.4, 3, dark, sx * 4.52, 4.4, z, g); w.rotation.y = sx * Math.PI / 2; const a = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16, 0, Math.PI), dark); a.position.set(sx * 4.53, 5.9, z); a.rotation.y = sx * Math.PI / 2; g.add(a); }
  const tw = new THREE.Group(); tw.position.set(0, 0, 8.5); g.add(tw); box(4.4, 13, 4.4, stone, 0, 6.5, 0, tw); plane(1.8, 3.6, dark, 0, 1.8, 2.21, tw);
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) box(0.6, 4, 0.6, stone, x, 15, z, tw); box(4.8, 0.6, 4.8, stone, 0, 17.3, 0, tw); box(4.8, 0.5, 4.8, stone, 0, 13.2, 0, tw);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(3.2, 7, 4), roof); sp.rotation.y = Math.PI / 4; sp.position.set(0, 21.1, 0); sp.castShadow = true; tw.add(sp);
  const cross = S_('#8a7a60', 0.5); box(0.25, 1.6, 0.25, cross, 0, 25.3, 0, tw); box(0.9, 0.25, 0.25, cross, 0, 25.5, 0, tw);
  const bellPivot = new THREE.Group(); bellPivot.position.set(0, 16.6, 0); tw.add(bellPivot); const bronze = new THREE.MeshStandardMaterial({ color: '#b08433', roughness: 0.35, metalness: 0.6 }); bronze.userData.keep = true;
  const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(0.35 + Math.pow(u, 2.2) * 1.0 + (u > 0.9 ? (u - 0.9) * 2 : 0), -u * 2.0)); } const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), bronze); bell.material.side = THREE.DoubleSide; bellPivot.add(bell); bell.castShadow = true;
  mesh(new THREE.SphereGeometry(0.22, 10, 8), S_('#3e2f1c'), 0, -1.9, 0, bellPivot); box(3.8, 0.3, 0.3, S_('#4e342e'), 0, 0.15, 0, bellPivot);
  return { group: g, bell: bellPivot, tower: tw }; }
export function makeDog(color = '#c68642', spot = '#5d4037') { const g = new THREE.Group(); const m = S_(color, 0.6), d = S_(spot, 0.6); const body = new THREE.Group(); g.add(body);
  mesh(RBX(1.1, 1.0, 2.0, 0.2), m, 0, 1.25, 0, body); const head = new THREE.Group(); head.position.set(0, 1.9, 1.05); body.add(head); mesh(RBX(1.0, 0.9, 0.9, 0.22), m, 0, 0, 0, head); mesh(RBX(0.6, 0.35, 0.5, 0.1), m, 0, -0.08, 0.6, head);
  mesh(RBX(0.22, 0.16, 0.12, 0.05), S_('#111', 0.3), 0, 0.06, 0.86, head); const jaw = mesh(RBX(0.55, 0.12, 0.45, 0.05), S_('#b23b3b', 0.5), 0, -0.3, 0.55, head);
  for (const sx of [-1, 1]) { mesh(RBX(0.28, 0.5, 0.15, 0.06), d, sx * 0.45, 0.4, -0.1, head).rotation.z = sx * 0.3; mesh(new THREE.SphereGeometry(0.08, 8, 6), S_('#111', 0.2), sx * 0.22, 0.15, 0.46, head); }
  const legs = []; for (const [x, z] of [[-0.35, 0.7], [0.35, 0.7], [-0.35, -0.7], [0.35, -0.7]]) { const l = mesh(RBX(0.3, 0.8, 0.3, 0.08), m, x, 0.4, z, body); legs.push(l); }
  const tail = mesh(RBX(0.15, 0.15, 0.7, 0.05), m, 0, 1.6, -1.2, body); tail.rotation.x = 0.7; mesh(RBX(0.6, 0.5, 0.05, 0.1), d, 0.2, 1.45, 0.4, body).position.x = 0.56;
  return { group: g, head, jaw, tail, bark(t, ph = 0) { const b = Math.max(0, Math.sin(t * 11 + ph)); jaw.position.y = -0.3 - b * 0.18; jaw.rotation.x = b * 0.5; head.rotation.x = -b * 0.25; body.position.y = b * 0.08; tail.rotation.y = Math.sin(t * 18 + ph) * 0.5; } }; }
export function makeFerrisWheel(r = 14) { const g = new THREE.Group(); const steel = S_('#f5f5f5', 0.4); const wheel = new THREE.Group(); wheel.position.y = r + 3; g.add(wheel);
  for (const z of [-0.8, 0.8]) { const t = mesh(new THREE.TorusGeometry(r, 0.18, 8, 64), steel, 0, 0, z, wheel); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const s = mesh(new THREE.CylinderGeometry(0.07, 0.07, r, 6), steel, Math.cos(a) * r / 2, Math.sin(a) * r / 2, z, wheel); s.rotation.z = a - Math.PI / 2; } }
  const cols = ['#ff4fb0', '#ffe23a', '#3fd8ff', '#7cff6b', '#ff7a3a']; const bulbs = [];
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % 5] })); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 1.0); wheel.add(b); bulbs.push(b); }
  const gondolas = []; for (let i = 0; i < 12; i++) { const gd = new THREE.Group(); wheel.add(gd); const a = i / 12 * Math.PI * 2; gd.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); mesh(RBX(1.8, 1.4, 1.6, 0.2), S_(cols[i % 5], 0.4), 0, -1.2, 0, gd); mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), steel, 0, -0.4, 0, gd); gondolas.push(gd); }
  for (const sx of [-1, 1]) for (const z of [-1.6, 1.6]) { const l = mesh(new THREE.CylinderGeometry(0.3, 0.4, Math.hypot(r * 0.55, r + 3), 8), steel, sx * r * 0.28, (r + 3) / 2, z, g); l.rotation.z = -sx * Math.atan2(r * 0.55, r + 3); }
  return { group: g, update(t) { wheel.rotation.z = t * 0.12; gondolas.forEach(gd => gd.rotation.z = -wheel.rotation.z); } }; }
export function makeTent(c1 = '#e53935', c2 = '#ffffff', r = 3.5, h = 5) { const t = ctex(256, 64, (g, W, H) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * W / 12, 0, W / 12, H); } });
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ map: t }); mesh(new THREE.CylinderGeometry(r, r, h * 0.55, 12, 1, true), mat, 0, h * 0.275, 0, g).material.side = THREE.DoubleSide; mesh(new THREE.ConeGeometry(r * 1.15, h * 0.55, 12), mat, 0, h * 0.55 + h * 0.27, 0, g);
  mesh(new THREE.SphereGeometry(0.2, 8, 6), S_('#ffe23a'), 0, h * 1.12, 0, g); return g; }
export function makeLantern(color = '#ffcf6a') { const g = new THREE.Group(); box(0.15, 4, 0.15, S_('#333'), 0, 2, 0, g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({ color })); b.position.y = 4.2; g.add(b); return g; }
export function makeStringBulbs(pts, color = ['#ffcf6a', '#ff8fb1', '#8fe3ff'], sag = 0.8, per = 10) { const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; for (let k = 0; k < per; k++) { const u = (k + 0.5) / per; const bb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: color[(i * per + k) % color.length] })); bb.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u); g.add(bb); } }
  return g; }
export function makeFootprints(path, spacing = 1.3, color = '#3a2a1a') { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 1 }); m.userData.keep = true; const geo = new RoundedBoxGeometry(0.46, 0.06, 0.78, 2, 0.08);
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))); const L = curve.getLength(); const n = Math.floor(L / spacing);
  for (let i = 0; i < n; i++) { const u = i / n; const p = curve.getPointAt(u), tg = curve.getTangentAt(u); const side = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(i % 2 ? 0.42 : -0.42); const f = new THREE.Mesh(geo, m); f.position.copy(p).add(side); f.position.y = p.y + 0.02; f.rotation.y = Math.atan2(tg.x, tg.z); f.receiveShadow = true; g.add(f); }
  return g; }
export function makeCable(pts, color = '#555b60') { const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.28, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.7 })); m.material.userData.keep = true; m.castShadow = true; return m; }
export function makeSeaweed(h = 3, color = '#2e7d4f') { const g = new THREE.Group(); const m = S_(color, 0.8); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.ConeGeometry(0.18, h * (0.6 + i * 0.15), 5), m, (i - 1.5) * 0.25, h * (0.3 + i * 0.07), (i % 2) * 0.2, g); b.rotation.z = (i - 1.5) * 0.12; } return g; }
export function makeFish(color = '#ffa726') { const g = new THREE.Group(); const m = S_(color, 0.4); mesh(RBX(0.3, 0.5, 0.9, 0.12), m, 0, 0, 0, g); const t = mesh(new THREE.ConeGeometry(0.28, 0.4, 4), m, 0, 0, -0.6, g); t.rotation.x = -Math.PI / 2; return g; }
export function makeLightRays(scene, n = 8, area = 20, y = 14, color = '#bff3ff') { const rays = []; const r = rng(2); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + r() * 2, 30), new THREE.MeshBasicMaterial({ color, map: SOFT(), transparent: true, opacity: 0.1 + r() * 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set((r() - 0.5) * area, y - 12, (r() - 0.5) * area); m.rotation.set(0.25, r() * 3, 0.2); scene.add(m); rays.push(m); } return (t) => rays.forEach((m, i) => m.material.opacity = 0.08 + Math.sin(t * 0.8 + i) * 0.05 + 0.06); }
export function makeBlanket(ch, color = '#90caf9') { const b = mesh(RBX(2.5, 2.6, 1.4, 0.3), S_(color, 0.9), 0, 3.0, -0.05, ch.body); return b; }
export function makeFireTruck() { const g = new THREE.Group(); const red = S_('#d32f2f', 0.4); mesh(RBX(4, 3.6, 12, 0.3), red, 0, 2.6, 0, g); mesh(RBX(3.9, 2.0, 3.2, 0.3), S_('#90caf9', 0.2), 0, 4.0, 4.6, g); mesh(RBX(4.05, 0.5, 12, 0.1), S_('#ffffff', 0.4), 0, 2.2, 0, g);
  for (const z of [-3.8, 3.8]) for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.6, 18), S_('#222'), sx * 2, 0.9, z, g); w.rotation.z = Math.PI / 2; }
  const lad = new THREE.Group(); lad.position.set(0, 4.7, -1); g.add(lad); for (const x of [-0.6, 0.6]) box(0.15, 0.15, 9, S_('#e0e0e0', 0.3), x, 0, 0, lad); for (let z = -4; z <= 4; z += 0.8) box(1.2, 0.1, 0.1, S_('#e0e0e0', 0.3), 0, 0, z, lad);
  for (const [x, c] of [[-1, '#ff1744'], [1, '#2979ff']]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, 5.2, 4.9); g.add(l); }
  return g; }
export function makeTudor(o = {}) { const { wall = '#f3ead8', beam = '#4e342e', roof = '#6d4c41', stoneBase = true } = o; const g = new THREE.Group(); const w = 12, d = 9, h1 = 4.5, h2 = 4.2;
  const st = new THREE.MeshStandardMaterial({ map: stoneTex('#b8ad9c', [2, 1]) }); box(w, h1, d, stoneBase ? st : lam(wall), 0, h1 / 2, 0, g); box(w + 0.6, h2, d + 0.6, lam(wall), 0, h1 + h2 / 2, 0, g);
  const bm = S_(beam, 0.7); for (const z of [d / 2 + 0.32, -d / 2 - 0.32]) { for (let x = -w / 2 - 0.2; x <= w / 2 + 0.3; x += 2.0) box(0.3, h2, 0.1, bm, x, h1 + h2 / 2, z, g); box(w + 0.7, 0.3, 0.12, bm, 0, h1 + 0.1, z, g); box(w + 0.7, 0.3, 0.12, bm, 0, h1 + h2 - 0.1, z, g);
    for (let x = -w / 2 + 0.8; x < w / 2; x += 4) { const dd = box(0.25, Math.hypot(2, h2) * 0.95, 0.1, bm, x + 1, h1 + h2 / 2, z, g); dd.rotation.z = 0.45; } }
  const roofM = prismRoof(w / 2 + 0.8, d / 2 + 1.0, 4.8, S_(roof, 0.75), false); roofM.position.y = h1 + h2; g.add(roofM);
  const win = S_('#bfe3ff', 0.15); const frame = S_('#ffffff', 0.4); for (const x of [-3.5, 3.5]) for (const y of [h1 * 0.55, h1 + h2 * 0.5]) { box(2.1, 1.9, 0.12, frame, x, y, d / 2 + (y > h1 ? 0.36 : 0.06), g); box(1.7, 1.5, 0.14, win, x, y, d / 2 + (y > h1 ? 0.37 : 0.07), g); }
  box(1.8, 3.2, 0.15, S_('#7b3f1d', 0.6), 0, 1.6, d / 2 + 0.06, g); box(1.2, 4, 1.2, st, w / 2 - 2, h1 + h2 + 2.6, -1.5, g);
  return g; }
