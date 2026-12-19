// Episode 12 pieces: the forest clearing, Naruto and Kakashi on the model cast, an instanced army of block clones
// (Naruto clones and LoopKid copies) with per-person poses, instanced smoke poofs, chakra glows, memory bubbles, a phone.
import { THREE, clamp, lerp, rng, v3, makeChar, faceTex, grassTex } from './lib.js';
import { skySphere, SKY_DAY } from './lib2.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, rough = 0.6, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...o }); m.userData.keep = true; return m; };
const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
const RB = (w, h, d, r = 0.06, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- the forest ----------
export const CLEAR_R = 56;
export const TREE = v3(30, 0, 78); // the tree LoopKid hides in
export const PERCH = v3(TREE.x - 2.6, 6.45, TREE.z + 1.2); // where he sits on the branch
export function buildForest(scene, { dark = 0 } = {}) {
  skySphere(scene, SKY_DAY);
  scene.fog = new THREE.Fog('#bcd9ee', 90, 230);
  const g = new THREE.Mesh(new THREE.CircleGeometry(400, 64), std('#ffffff', 0.95, { map: grassTex([90, 90], '#5d9a3c') })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  // the clearing is a little lighter and worn
  const cl = new THREE.Mesh(new THREE.CircleGeometry(CLEAR_R, 64), std('#ffffff', 1, { map: grassTex([40, 40], '#79ad4c'), transparent: true, opacity: 0.55, depthWrite: false })); cl.rotation.x = -Math.PI / 2; cl.position.y = 0.02; cl.receiveShadow = true; scene.add(cl);
  // instanced trees: round broadleaves and pines
  const r = rng(12), round = [], pine = [];
  for (let k = 0; k < 2600 && round.length + pine.length < 1500; k++) { const a = r() * Math.PI * 2, rr = CLEAR_R + 3 + Math.pow(r(), 0.8) * 110; const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (Math.hypot(x - TREE.x, z - TREE.z) < 9) continue; (r() < 0.62 ? round : pine).push([x, z, 1.4 + r() * 1.1, r()]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color(), E = new THREE.Euler();
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const trunkR = inst(new THREE.CylinderGeometry(0.32, 0.45, 1, 7), std('#6d4a2e', 0.9), round.length);
  const leaf = std('#ffffff', 0.85, { flatShading: true }); const top1 = inst(new THREE.IcosahedronGeometry(1, 1), leaf, round.length), top2 = inst(new THREE.IcosahedronGeometry(1, 1), leaf, round.length);
  round.forEach(([x, z, s, q], i) => { M.compose(P.set(x, 1.6 * s, z), Q.identity(), S.set(s, 3.2 * s, s)); trunkR.setMatrixAt(i, M);
    Q.setFromEuler(E.set(0, q * 6, 0)); M.compose(P.set(x, 4.4 * s, z), Q, S.set(2.4 * s, 2.2 * s, 2.4 * s)); top1.setMatrixAt(i, M); M.compose(P.set(x + 0.6 * s, 5.9 * s, z - 0.3 * s), Q, S.set(1.7 * s, 1.6 * s, 1.7 * s)); top2.setMatrixAt(i, M);
    const col = c.set(['#3f8a34', '#4c9a3a', '#5aa53f', '#3a7d33'][(q * 4) | 0]); top1.setColorAt(i, col); top2.setColorAt(i, col.offsetHSL(0, 0, 0.04)); });
  const trunkP = inst(new THREE.CylinderGeometry(0.28, 0.4, 1, 7), std('#5b3d25', 0.9), pine.length);
  const cones = [0, 1, 2].map(() => inst(new THREE.ConeGeometry(1, 1, 8), std('#ffffff', 0.85, { flatShading: true }), pine.length));
  pine.forEach(([x, z, s, q], i) => { M.compose(P.set(x, 1.2 * s, z), Q.identity(), S.set(s, 2.4 * s, s)); trunkP.setMatrixAt(i, M);
    cones.forEach((cn, k) => { M.compose(P.set(x, (2.6 + k * 1.7) * s, z), Q.identity(), S.set((2.5 - k * 0.6) * s, 3.0 * s, (2.5 - k * 0.6) * s)); cn.setMatrixAt(i, M); cn.setColorAt(i, c.set(['#2c6b37', '#2f7a3c', '#255e30'][(q * 3) | 0])); }); });
  // LoopKid's tree: a big old broadleaf with a thick branch
  const big = new THREE.Group(); big.position.copy(TREE); scene.add(big); const bark = std('#6a4529', 0.95), lf = std('#3f8f36', 0.85, { flatShading: true });
  add(new THREE.CylinderGeometry(1.0, 1.5, 13, 10), bark, big, 0, 6.5, 0);
  const br = add(new THREE.CylinderGeometry(0.42, 0.6, 6.5, 8), bark, big, -2.4, 8.0, 0.9); br.rotation.z = Math.PI / 2 - 0.12; br.rotation.y = -0.35;
  const br2 = add(new THREE.CylinderGeometry(0.35, 0.5, 6, 8), bark, big, 2.2, 10.5, -0.6); br2.rotation.z = -Math.PI / 2 + 0.5;
  const rb = rng(31); for (let k = 0; k < 14; k++) { const a = rb() * Math.PI * 2, rr = 2 + rb() * 4.5; const m = add(new THREE.IcosahedronGeometry(2.2 + rb() * 1.6, 1), lf, big, Math.sin(a) * rr, 15.5 + rb() * 4, Math.cos(a) * rr - 0.5); m.material = lf; }
  for (let k = 0; k < 5; k++) { const m = add(new THREE.IcosahedronGeometry(1.3 + rb() * 0.6, 1), lf, big, -4.5 + rb() * 3, 12.8 + rb() * 1.2, -1.8 - rb() * 1.5); }
  // light
  const hemi = new THREE.HemisphereLight('#dff0ff', '#4a6b35', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.position.set(40, 70, 30); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 220 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  // dark: 0 bright day .. 1 the sun gone behind clouds, cold
  const setDark = (k) => { sun.intensity = lerp(2.4, 0.55, k); hemi.intensity = lerp(1.1, 0.55, k); sun.color.set('#fff4e0').lerp(new THREE.Color('#9fb4ff'), k); hemi.color.set('#dff0ff').lerp(new THREE.Color('#7d8bb3'), k); scene.fog.color.set('#bcd9ee').lerp(new THREE.Color('#4d5a75'), k); };
  setDark(dark);
  return { sun, hemi, setDark };
}

// ---------- Naruto and Kakashi on the model cast ----------
export const NARUTO = { model: 'auto', shirt: '#f7821e', pattern: 'hoodie', accent: '#1b1b22', pants: '#f7821e', jeans: false, shoes: '#22408f', hair: '#ffd23a', hairStyle: 'spiky', skin: '#f6c792', expr: 'grin', scale: 1.05 };
export const KAKASHI = { model: 'auto', shirt: '#2c3552', pattern: 'sweater', accent: '#2c3552', pants: '#2c3552', jeans: false, shoes: '#2c3552', hair: '#dfe3ea', hairStyle: 'spiky', skin: '#f1d2b4', expr: 'neutral', scale: 1.15 };
export const LKO = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };

const leafTex = () => ctex(128, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9edf2'); gr.addColorStop(1, '#a9b1bb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4b525c'; g.lineWidth = 4; g.beginPath(); for (let a = 0; a < 5.2; a += 0.1) { const r = 3 + a * 2.6; g.lineTo(w / 2 + Math.cos(a + 1.6) * r, h / 2 + 2 + Math.sin(a + 1.6) * r * 0.9); } g.stroke();
  g.beginPath(); g.moveTo(w / 2 + 14, h / 2 + 15); g.lineTo(w / 2 + 26, h / 2 - 18); g.stroke(); for (const x of [10, w - 10]) { g.fillStyle = '#6b737d'; g.beginPath(); g.arc(x, h / 2, 4, 0, 7); g.fill(); } });
function headband(parent, y, band = '#23357a') { const g = new THREE.Group(); g.position.y = y; parent.add(g);
  add(RB(1.42, 0.26, 1.34, 0.08), std(band, 0.7), g, 0, 0, -0.02);
  const pl = add(RB(0.66, 0.3, 0.05, 0.03), std('#c9ced6', 0.3, { metalness: 0.6 }), g, 0, 0, 0.66); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.27), std('#ffffff', 0.3, { map: leafTex(), metalness: 0.4 })); face.position.z = 0.03; pl.add(face);
  for (const s of [-1, 1]) { const tail = add(RB(0.12, 0.5, 0.05, 0.02), std(band, 0.7), g, s * 0.12, -0.25, -0.7); tail.rotation.z = s * 0.25; }
  return g; }

export function makeNaruto(parent, o = {}) {
  const c = makeChar({ ...NARUTO, ...o }); parent.add(c.root);
  const hg = c.headSlot.children.find((x) => x.isGroup); if (hg) hg.position.y = 0.05;
  c.band = headband(c.headSlot, 0.98);
  const blk = std('#1b1b22', 0.6), wh = std('#f4f4f4', 0.6);
  add(RB(2.06, 0.62, 1.06, 0.08), blk, c.torsoSlot, 0, 3.72, 0); add(RB(1.15, 0.22, 1.08, 0.06), wh, c.torsoSlot, 0, 4.0, 0.0);
  add(RB(0.12, 1.5, 0.04, 0.02), std('#d0d0d0', 0.4, { metalness: 0.5 }), c.torsoSlot, 0, 2.95, 0.52);
  for (const arm of [c.armL, c.armR]) add(RB(1.02, 0.5, 1.02, 0.08), blk, arm, 0, -0.15, 0);
  const wm = new THREE.MeshBasicMaterial({ color: '#3b2a20' }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const w = add(new THREE.PlaneGeometry(0.17, 0.022), wm, c.headSlot, s * 0.36, 0.6 - k * 0.055, 0.662); w.rotation.z = s * (0.12 - k * 0.12); w.castShadow = false; }
  return c;
}
export function makeKakashi(parent) {
  const c = makeChar({ ...KAKASHI }); parent.add(c.root);
  const hg = c.headSlot.children.find((x) => x.isGroup); if (hg) { hg.position.set(0.12, 0.1, 0); hg.rotation.z = -0.22; }
  const navy = std('#2c3552', 0.75), vest = std('#5f7a3d', 0.7);
  c.mask = add(RB(1.4, 0.5, 1.32, 0.12), navy, c.headSlot, 0, 0.42, 0.0);
  const band = new THREE.Group(); band.position.set(0, 0.86, 0); band.rotation.z = -0.42; c.headSlot.add(band); headband(band, 0, '#20264a'); c.bandG = band;
  add(RB(2.1, 1.95, 1.12, 0.1), vest, c.torsoSlot, 0, 2.98, 0); add(RB(1.4, 0.42, 1.2, 0.12), vest, c.torsoSlot, 0, 4.05, 0);
  for (const s of [-1, 1]) for (const y of [2.55, 3.15]) add(RB(0.5, 0.5, 0.08, 0.04), std('#56703a', 0.7), c.torsoSlot, s * 0.55, y, 0.58);
  // the Sharingan under the headband (left eye) and the scar through it
  const eye = new THREE.Group(); c.headSlot.add(eye); eye.position.set(0.155, 0.735, 0.664);
  const red = new THREE.Mesh(new THREE.CircleGeometry(0.062, 28), new THREE.MeshBasicMaterial({ color: '#e0141b', toneMapped: false })); red.scale.y = 1.25; eye.add(red);
  const pup = new THREE.Mesh(new THREE.CircleGeometry(0.02, 14), new THREE.MeshBasicMaterial({ color: '#111' })); pup.position.z = 0.002; eye.add(pup);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; const tm = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), new THREE.MeshBasicMaterial({ color: '#111' })); tm.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.055, 0.002); eye.add(tm); }
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.position.z = 0.004; eye.add(glow);
  const scar = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.36), new THREE.MeshBasicMaterial({ color: '#8a4a3a' })); scar.position.set(0.155, 0.73, 0.663); c.headSlot.add(scar);
  eye.visible = false; scar.visible = false; c.sharingan = eye; c.sglow = glow; c.scar = scar;
  // lift 0 = band over the left eye, 1 = pushed up, eye open
  c.lift = (k) => { band.rotation.z = lerp(-0.42, -0.05, k); band.position.y = lerp(0.86, 1.02, k); band.position.x = lerp(0, -0.02, k); eye.visible = scar.visible = k > 0.55; };
  c.skinMats = []; c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name && /Head|Hand/.test(m.name)) c.skinMats.push(m); });
  c.pale = (k) => { for (const m of c.skinMats) m.color.set(KAKASHI.skin).lerp(new THREE.Color('#dfe6ea'), k); };
  return c;
}
// a scar on a LoopKid's cheek: the same on every copy
export function addScar(c) { const g = new THREE.Group(); g.position.set(-0.36, 0.52, 0.668); c.headSlot.add(g); const m = new THREE.MeshBasicMaterial({ color: '#b34a4a' });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.22), m); a.rotation.z = 0.5; g.add(a); for (const y of [-0.05, 0.02, 0.08]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.018), m); b.position.set(-y * 0.5, y, 0.001); b.rotation.z = 0.5 - Math.PI / 2; g.add(b); } return g; }

// a phone in a hand; the screen shows the call
export function makePhone(caller = 'LoopKid') {
  const g = new THREE.Group();
  add(RB(0.42, 0.84, 0.07, 0.05), std('#16161a', 0.3, { metalness: 0.3 }), g, 0, 0, 0);
  const tex = ctex(200, 400, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#203a5c'); gr.addColorStop(1, '#0d1626'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9ad62a'; c.beginPath(); c.arc(w / 2, 120, 46, 0, 7); c.fill(); c.fillStyle = '#ffa21a'; for (const x of [-16, 16]) { c.beginPath(); c.arc(w / 2 + x, 104, 12, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.font = 'bold 34px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(caller, w / 2, 214); c.font = '20px Inter, sans-serif'; c.fillStyle = '#cfe0ff'; c.fillText('incoming call', w / 2, 246);
    c.fillStyle = '#e53935'; c.beginPath(); c.arc(w / 2 - 50, 330, 26, 0, 7); c.fill(); c.fillStyle = '#43a047'; c.beginPath(); c.arc(w / 2 + 50, 330, 26, 0, 7); c.fill(); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.74), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.037; g.add(scr);
  g.userData.screen = scr; return g;
}

// ---------- the instanced army ----------
// kinds: 'naruto' (orange clones) and 'lk' (LoopKid copies). per = [{x, z, ry, s}]; pose(i, t) -> state or null (hidden)
const KINDS = {
  naruto: { torso: '#f7821e', legs: '#f7821e', arms: '#f7821e', hand: '#f6c792', head: '#f6c792', shoe: '#22408f', face: 'grin' },
  lk: { torso: '#18181c', legs: '#18181c', arms: '#18181c', hand: '#f3ece4', head: '#f3ece4', shoe: '#f4f4f4', face: 'neutral#av' },
};
export function makeArmy(scene, per, kind, { faces = null } = {}) {
  const N = per.length, K = KINDS[kind];
  const mk = (geo, mat, n = N) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const parts = []; // [mesh, frame, local matrix]
  const L = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(sx, sy, sz));
  const part = (geo, color, frame, lm, rough = 0.6, extra = {}) => { const m = mk(geo, std(color, rough, extra)); parts.push([m, frame, lm]); return m; };
  // body (frame 'b' = the person; 'h' = head pivot at the neck; 'aL'/'aR' = shoulder pivots; 'lL'/'lR' = hip pivots)
  part(RB(2, 2, 1, 0.08), K.torso, 'b', L(0, 3, 0));
  for (const s of ['L', 'R']) { part(RB(0.97, 1.44, 0.97, 0.07), K.arms, 'a' + s, L(0, -0.7, 0)); part(RB(0.95, 0.6, 0.95, 0.1), K.hand, 'a' + s, L(0, -1.7, 0));
    part(RB(0.97, 2, 0.97, 0.07), K.legs, 'l' + s, L(0, -1, 0)); part(RB(0.99, 0.34, 1.08, 0.08), K.shoe, 'l' + s, L(0, -1.84, 0.05)); }
  part(RB(1.32, 1.22, 1.22, 0.44, 4), K.head, 'h', L(0, 0.66, 0), 0.55);
  if (kind === 'naruto') {
    part(RB(2.06, 0.62, 1.06, 0.08), '#1b1b22', 'b', L(0, 3.72, 0)); part(RB(1.15, 0.22, 1.08, 0.06), '#f4f4f4', 'b', L(0, 4.0, 0));
    for (const s of ['L', 'R']) part(RB(1.02, 0.5, 1.02, 0.08), '#1b1b22', 'a' + s, L(0, -0.15, 0));
    part(RB(1.44, 0.5, 1.4, 0.22), '#ffd23a', 'h', L(0, 1.2, -0.04), 0.6);
    const r = rng(4); for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.3, e = 0.5 + r() * 0.4; part(new THREE.ConeGeometry(0.26, 0.72, 8), '#ffd23a', 'h', L(Math.sin(a) * 0.5, 1.35 + Math.cos(e) * 0.15, Math.cos(a) * 0.45 - 0.08, Math.cos(a) * 0.8, 0, -Math.sin(a) * 0.8), 0.6); }
    part(RB(1.42, 0.26, 1.34, 0.08), '#23357a', 'h', L(0, 0.98, -0.02), 0.7); part(RB(0.66, 0.3, 0.06, 0.03), '#c9ced6', 'h', L(0, 0.98, 0.66), 0.3, { metalness: 0.6 });
  } else {
    part(new THREE.PlaneGeometry(0.62, 1.4), '#f4f4f4', 'b', L(0, 3.25, 0.505)); part(new THREE.PlaneGeometry(0.16, 1.1), '#18181c', 'b', L(0, 3.25, 0.51));
    part(RB(1.42, 0.42, 1.36, 0.18), '#151515', 'h', L(0, 1.1, -0.03), 0.6); part(RB(1.42, 0.9, 0.4, 0.16), '#151515', 'h', L(0, 0.75, -0.48), 0.6);
    part(new THREE.SphereGeometry(0.84, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#9ad62a', 'h', L(0, 1.12, -0.02, 0, 0, 0, 1, 0.88, 0.96), 0.55);
    part(RB(1.66, 0.2, 1.56, 0.09), '#9ad62a', 'h', L(0, 1.13, -0.02), 0.55);
    for (const s of [-1, 1]) { part(RB(0.26, 0.95, 0.72, 0.12), '#2f6e25', 'h', L(s * 0.8, 0.66, 0.02), 0.8);
      part(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 18), '#ffa21a', 'h', L(s * 0.31, 1.42, 0.7, -0.5 + Math.PI / 2, s * 0.3, 0), 0.25, { emissive: '#7a3d00', emissiveIntensity: 0.25 }); }
  }
  // faces: one instanced plane per expression in use; f(i, t) picks
  const FACES = faces || [K.face]; const faceM = FACES.map((f) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: faceTex(f), transparent: true, depthWrite: false, toneMapped: false }), N); m.frustumCulled = false; scene.add(m); return m; });
  const B = new THREE.Matrix4(), F = { b: new THREE.Matrix4(), h: new THREE.Matrix4(), aL: new THREE.Matrix4(), aR: new THREE.Matrix4(), lL: new THREE.Matrix4(), lR: new THREE.Matrix4() };
  const T = new THREE.Matrix4(), R = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sv = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const frame = (dst, px, py, pz, rx, ry, rz) => dst.copy(B).multiply(T.makeTranslation(px, py, pz)).multiply(R.makeRotationFromEuler(E.set(rx, ry, rz)));
  const faceL = L(0, 0.62, 0.635);
  // st: { x, y, z, ry, lean, head: [rx, ry], aL: [rx, rz], aR: [rx, rz], lL, lR, face, base? (Matrix4 instead of x/y/z/ry) }
  const update = (t, pose) => {
    for (let i = 0; i < N; i++) {
      const st = pose(i, t, per[i]);
      if (!st) { for (const [m] of parts) m.setMatrixAt(i, Z); for (const fm of faceM) fm.setMatrixAt(i, Z); continue; }
      const s = (per[i].s || 1) * (st.s || 1);
      if (st.base) B.copy(st.base).multiply(T.makeScale(s, s, s)); else { Q.setFromEuler(E.set(0, st.ry, 0)); B.compose(P.set(st.x, st.y || 0, st.z), Q, Sv.setScalar(s)); }
      if (st.lean) B.multiply(T.makeTranslation(0, 2, 0)).multiply(R.makeRotationX(st.lean)).multiply(T.makeTranslation(0, -2, 0));
      F.b.copy(B); const h = st.head || [0, 0]; frame(F.h, 0, 4, 0, h[0], h[1], 0);
      const aL = st.aL || [0, 0], aR = st.aR || [0, 0]; frame(F.aL, 1.5, 4, 0, aL[0], 0, aL[1]); frame(F.aR, -1.5, 4, 0, aR[0], 0, -aR[1]);
      frame(F.lL, 0.5, 2, 0, st.lL || 0, 0, 0); frame(F.lR, -0.5, 2, 0, st.lR || 0, 0, 0);
      for (const [m, f, lm] of parts) m.setMatrixAt(i, M.copy(F[f]).multiply(lm));
      const fi = st.face || 0; faceM.forEach((fm, k) => fm.setMatrixAt(i, k === fi ? M.copy(F.h).multiply(faceL) : Z));
    }
    for (const [m] of parts) m.instanceMatrix.needsUpdate = true; for (const fm of faceM) fm.instanceMatrix.needsUpdate = true;
  };
  return { update, N };
}
// arms in front of the chest, hands together: the hand sign (aL/aR = [rx, inward rz])
export const SIGN = { aL: [-1.3, -0.72], aR: [-1.3, -0.72] };

// ---------- instanced smoke poofs: n slots; set(i, pos, u) with u in [0, 1] the poof's life ----------
export function makePuffs(scene, n, size = 1) {
  const PER = 5, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), std('#f6f3ee', 1, { emissive: '#ffffff', emissiveIntensity: 0.18 }), n * PER); m.frustumCulled = false; m.castShadow = false; scene.add(m);
  const r = rng(77), dirs = []; for (let k = 0; k < n * PER; k++) { const a = r() * Math.PI * 2, e = (r() - 0.25) * 1.3; dirs.push([Math.cos(a) * Math.cos(e), Math.sin(e) + 0.4, Math.sin(a) * Math.cos(e), 0.6 + r() * 0.5]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const clear = () => { for (let k = 0; k < n * PER; k++) m.setMatrixAt(k, M.makeScale(0, 0, 0)); };
  const set = (i, pos, u, s = 1) => { for (let k = 0; k < PER; k++) { const j = i * PER + k; if (u <= 0 || u >= 1) { m.setMatrixAt(j, M.makeScale(0, 0, 0)); continue; } const d = dirs[j], g = 1 - Math.pow(1 - Math.min(1, u / 0.35), 3), sh = u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55;
    const R = size * s; m.setMatrixAt(j, M.compose(P.set(pos.x + d[0] * g * 1.5 * R, pos.y + d[1] * g * 1.3 * R + u * 0.8 * R, pos.z + d[2] * g * 1.5 * R), Q, S.setScalar(R * d[3] * (0.5 + g * 0.9) * Math.max(0, sh)))); } };
  clear(); return { set, clear, done: () => { m.instanceMatrix.needsUpdate = true; } };
}

// blue chakra glows (instanced, additive) and memory bubbles (planes turned to the camera)
export function makeGlows(scene, n) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#4fc3ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), n); m.frustumCulled = false; scene.add(m);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return { mesh: m, set: (i, p, s) => m.setMatrixAt(i, M.compose(P.copy(p), Q, S.set(s, s * 1.5, s))), done: () => { m.instanceMatrix.needsUpdate = true; } }; }
const bubbleTex = () => ctex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#222'; g.lineWidth = 6;
  g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; g.arc(w / 2 + Math.cos(a) * 70, 105 + Math.sin(a) * 55, 38, a - 1.4, a + 1.4); } g.closePath(); g.fill(); g.stroke();
  for (const [x, y, r] of [[96, 200, 14], [78, 232, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#6a4529'; g.fillRect(122, 100, 14, 52); g.fillStyle = '#3f8f36'; for (const [x, y, r] of [[128, 82, 34], [104, 96, 24], [154, 96, 24]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#9ad62a'; g.beginPath(); g.arc(112, 108, 11, Math.PI, 0); g.fill(); g.fillStyle = '#f3ece4'; g.beginPath(); g.arc(112, 112, 9, 0, Math.PI); g.fill(); });
export function makeBubbles(scene, n) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: bubbleTex(), color: '#c8c8c8', transparent: true, depthWrite: false }), n); m.frustumCulled = false; scene.add(m);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3();
  return { set: (i, p, s, q) => m.setMatrixAt(i, M.compose(P.copy(p), q, S.set(s, s, s))), done: () => { m.instanceMatrix.needsUpdate = true; } }; }
