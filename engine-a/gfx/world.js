// Episode 7 (Ouroboros, part 1): the kingdom ringed by the sleeping serpent, the serpent itself, the sacrifice altar,
// a block crowd, costume pieces, and the underground city of the swallowed.
// Kingdom: ground at y = 0, castle at the origin, town wall (radius 56, gate towards +z), the serpent's body a ring of
// radius RS around everything. Its head lies at +z (pivot PIV at the neck, snout towards -x) biting the tail; the altar
// stands inside the ring in front of the head, the road runs from the gate (0, 0, 56) to the altar.
import { THREE, rng, clamp, lerp, faceTex } from './lib.js';
import { mesh, stoneTex, skySphere, SKY_GOLD, prismRoof } from './lib2.js';
import { canvasTex } from './refund.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, rough = 0.6, metal = 0, keep = false, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }); if (keep) m.userData.keep = true; return m; };
const memo = (() => { const c = {}; return (k, f) => c[k] || (c[k] = f()); })();
const rep = (t, x, y) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.needsUpdate = true; return t; };
const RBX = (w, h, d, r = 0.3, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export const RS = 92, RB = 6.5;
const TH0 = Math.PI / 2 - 0.06, SPAN = 2 * Math.PI - 0.06 - 0.175; // the body runs from the neck (TH0) the long way round to the tail tip
export const PIV = new THREE.Vector3(RS * Math.cos(TH0), 4.6, RS * Math.sin(TH0));
export const YAW0 = -Math.PI / 2;            // head yaw at rest: snout towards -x
export const STRIKE = -0.93;                 // extra yaw when it turns to the altar
export const ALTAR = new THREE.Vector3(-5.2, 1.6, 77.6); // top centre of the altar
export const GATE = new THREE.Vector3(0, 0, 56);

// ---------- textures ----------
const SCALES = () => memo('scales', () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, w, h);
  const R = 18; for (let row = -1; row < h / (R * 0.9) + 1; row++) for (let i = -1; i < w / (R * 2) + 1; i++) { const x = i * R * 2 + (row % 2 ? R : 0), y = row * R * 0.9;
    const g = c.createRadialGradient(x, y - R * 0.3, 2, x, y, R * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#d2d2d2'); g.addColorStop(1, '#707070'); c.fillStyle = g;
    c.beginPath(); c.arc(x, y, R, 0, Math.PI); c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,40,40,0.55)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, 0, Math.PI); c.stroke(); } }));
const FLAME = () => memo('flame', () => canvasTex(64, 128, (c) => { const g = c.createRadialGradient(32, 92, 2, 32, 80, 60); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.25, 'rgba(255,190,60,0.95)'); g.addColorStop(0.6, 'rgba(255,90,20,0.5)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(32, 4); c.bezierCurveTo(60, 50, 62, 110, 32, 124); c.bezierCurveTo(2, 110, 4, 50, 32, 4); c.fill(); }));
export const SOFT = () => memo('soft', () => canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
const FACE = () => memo('face', () => canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1b1b1b'; c.fillRect(17, 22, 8, 11); c.fillRect(39, 22, 8, 11); c.strokeStyle = '#1b1b1b'; c.lineWidth = 4; c.beginPath(); c.moveTo(22, 46); c.lineTo(42, 46); c.stroke(); }));
const CLOUD = () => memo('cloud', () => canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const r = rng(14); for (let i = 0; i < 14; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, s = 20 + r() * 34; const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }));
// a house front: door and windows; lit = warm glowing windows (for the cave)
const FRONT = (lit) => memo('front' + lit, () => canvasTex(128, 128, (c, w, h) => { c.fillStyle = lit ? '#000' : '#fff'; c.fillRect(0, 0, w, h);
  const win = (x, y) => { c.fillStyle = lit ? '#ffc76a' : '#3b4a66'; c.fillRect(x, y, 22, 24); if (!lit) { c.fillStyle = '#6d4c41'; c.fillRect(x - 3, y - 3, 28, 3); c.fillRect(x - 3, y + 24, 28, 4); } c.fillStyle = lit ? '#7a4a1a' : '#e9e2d2'; c.fillRect(x + 10, y, 2, 24); c.fillRect(x, y + 11, 22, 2); };
  win(14, 24); win(92, 24); win(14, 70); c.fillStyle = lit ? '#ff9b3a' : '#6d4c41'; c.fillRect(70, 72, 30, 56); if (!lit) { c.fillStyle = '#ffd54f'; c.fillRect(92, 100, 4, 4); } }));
const GRASS = () => memo('grass', () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7da653'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,110,40,0.35)' : 'rgba(170,200,110,0.3)'; c.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } }));
const DIRT = () => memo('dirt', () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9a571'; c.fillRect(0, 0, w, h); const r = rng(6); for (let i = 0; i < 1600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,85,50,0.3)' : 'rgba(240,220,170,0.35)'; const s = 1 + r() * 4; c.fillRect(r() * w, r() * h, s, s); } }));
const RUNES = () => memo('runes', () => canvasTex(512, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.strokeStyle = 'rgba(255,170,70,1)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 230, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 190, 0, 7); c.stroke();
  const r = rng(9); for (let i = 0; i < 22; i++) { c.save(); c.rotate(i / 22 * Math.PI * 2); c.translate(0, -210); c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 3; k++) { c.moveTo((r() - 0.5) * 22, (r() - 0.5) * 20); c.lineTo((r() - 0.5) * 22, (r() - 0.5) * 20); } c.stroke(); c.restore(); }
  c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 110, 0.35, Math.PI * 2 - 0.35); c.stroke(); c.beginPath(); c.arc(110 * Math.cos(0.35) + 6, 0, 22, 0, 7); c.stroke(); })); // the serpent biting its tail, carved in the stone

// ---------- the serpent ----------
const bodyR = (s) => RB * (1 - 0.8 * sstep(0.62, 1, s));
const bodyY = (s) => lerp(bodyR(s) * 0.55, 4.4, sstep(0.93, 1, s));
export function serpentAt(s) { const th = TH0 - s * SPAN; return { p: new THREE.Vector3(RS * Math.cos(th), bodyY(s), RS * Math.sin(th)), r: bodyR(s), n: new THREE.Vector3(Math.cos(th), 0, Math.sin(th)), t: new THREE.Vector3(Math.sin(th), 0, -Math.cos(th)) }; }
export function serpentBody(scene) {
  const NS = 900, NP = 30, pos = [], nor = [], uv = [], col = [], idx = [];
  const cTop = new THREE.Color('#2a6a47'), cSide = new THREE.Color('#47a062'), cBelly = new THREE.Color('#ecdfae'), c = new THREE.Color(); let len = 0, prev = null;
  for (let i = 0; i <= NS; i++) { const s = i / NS, { p, r, n } = serpentAt(s); if (prev) len += p.distanceTo(prev); prev = p;
    for (let j = 0; j <= NP; j++) { const ph = j / NP * Math.PI * 2 - Math.PI / 2, cp = Math.cos(ph), sp = Math.sin(ph);
      pos.push(p.x + r * cp * n.x, p.y + r * sp, p.z + r * cp * n.z); nor.push(cp * n.x, sp, cp * n.z); uv.push(len / 3.2, j / NP * 13);
      c.copy(cSide); if (sp > 0.3) c.lerp(cTop, clamp((sp - 0.3) / 0.55)); if (sp < -0.15) c.lerp(cBelly, clamp((-sp - 0.15) / 0.35)); if (Math.abs(sp - 0.98) < 0.03) c.lerp(new THREE.Color('#1d4a33'), 0.6); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, b = a + NP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, std('#ffffff', 0.45, 0, true, { map: SCALES(), vertexColors: true })); m.castShadow = m.receiveShadow = true; scene.add(m);
  // spine spikes, and a thousand years of moss, grass and small trees growing on its back
  const r = rng(12); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const spikes = []; for (let s = 0.004; s < 0.96; s += 0.0068) spikes.push(s);
  const sp = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3, 6), std('#1f4d3a', 0.5), spikes.length); sp.castShadow = true;
  spikes.forEach((s, i) => { const a = serpentAt(s); const k = a.r / RB; Q.setFromUnitVectors(up, d.copy(up).addScaledVector(a.t, 0.7).normalize()); S.set(k * 1.1, k * 1.1, k * 1.1); M.compose(a.p.clone().add(new THREE.Vector3(0, a.r * 0.96 + k * 1.1, 0)), Q, S); sp.setMatrixAt(i, M); }); scene.add(sp);
  const NM = 340, moss = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), std('#6f9b45', 0.95), NM), cc = new THREE.Color(); moss.receiveShadow = true;
  for (let i = 0; i < NM; i++) { const s = r() * 0.9, a = serpentAt(s), ph = Math.PI / 2 + (r() - 0.5) * 1.6; const o = a.n.clone().multiplyScalar(Math.cos(ph) * a.r * 0.97).add(new THREE.Vector3(0, Math.sin(ph) * a.r * 0.97, 0));
    Q.setFromUnitVectors(up, o.clone().normalize()); S.set(1.2 + r() * 2.4, 0.25, 1.2 + r() * 2.4); M.compose(a.p.clone().add(o), Q, S); moss.setMatrixAt(i, M); moss.setColorAt(i, cc.set(r() < 0.5 ? '#6f9b45' : '#84ad55')); } scene.add(moss);
  const NT = 90, tr = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3.2, 7), std('#2f6b35', 0.8), NT), tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 1, 5), std('#5d4037', 0.9), NT); tr.castShadow = true;
  for (let i = 0; i < NT; i++) { const s = 0.03 + r() * 0.85, a = serpentAt(s), ph = Math.PI / 2 + (r() - 0.5) * 0.9; const o = a.n.clone().multiplyScalar(Math.cos(ph) * a.r).add(new THREE.Vector3(0, Math.sin(ph) * a.r, 0)); const h = 0.5 + r() * 0.8;
    const base = a.p.clone().add(o); M.compose(base.clone().add(new THREE.Vector3(0, 0.5 * h, 0)), Q.identity(), S.set(h, h, h)); tk.setMatrixAt(i, M); M.compose(base.clone().add(new THREE.Vector3(0, (1 + 1.6) * h, 0)), Q, S.set(h, h, h)); tr.setMatrixAt(i, M); tr.setColorAt(i, cc.set(r() < 0.5 ? '#2f6b35' : '#3d7f3a')); }
  scene.add(tr, tk);
  return { m, sp, moss, tr, tk, spikes: spikes.length };
}
export const serpentSkin = () => std('#47a062', 0.45, 0, true, { map: rep(SCALES(), 3, 3) });
export function makeSerpentHead() {
  const head = new THREE.Group(); const sc = std('#47a062', 0.45, 0, true, { map: rep(SCALES(), 3, 3) }), dk = std('#2a6a47', 0.5, 0, true, { map: rep(SCALES(), 2, 2) });
  const cream = std('#ecdfae', 0.6, 0, true), flesh = std('#c2414f', 0.75, 0, true, { side: THREE.DoubleSide }), tongue = std('#e0566a', 0.5, 0, true), tooth = std('#fff8e7', 0.3, 0, true), horn = std('#dccfb2', 0.5, 0, true);
  mesh(new THREE.SphereGeometry(RB * 1.02, 30, 20), sc, 0, -1.0, -0.5, head); // the neck, hides the joint with the body
  const up = new THREE.Group(), jaw = new THREE.Group(); up.position.set(0, 0, 6); jaw.position.set(0, 0, 6); head.add(up, jaw);
  // upper head: skull, snout, heavy brows, horns, nostrils, teeth, the roof of the mouth
  mesh(RBX(13, 8.6, 12.5, 2.8), sc, 0, 3.5, -1.2, up); mesh(RBX(10.6, 5.2, 13.4, 2.0), sc, 0, 2.3, 9.4, up); mesh(RBX(6, 1.2, 14, 0.5), dk, 0, 7.4, 1, up);
  for (const sx of [-1, 1]) { const b = mesh(RBX(4.2, 1.7, 6.4, 0.7), dk, sx * 4.4, 7.3, 1.6, up); b.rotation.z = -sx * 0.28; b.rotation.x = 0.08;
    const h = mesh(new THREE.ConeGeometry(1.3, 7.5, 12), horn, sx * 4.0, 8.0, -5.8, up); h.rotation.set(-1.15, 0, -sx * 0.3);
    mesh(RBX(1.3, 0.7, 0.6, 0.25), std('#14301f', 0.8, 0, true), sx * 1.9, 4.5, 16.0, up);
    for (let k = 0; k < 5; k++) { const t = mesh(new THREE.ConeGeometry(0.42, 1.5, 8), tooth, sx * 4.5, -0.55, 4.6 + k * 2.3, up); t.rotation.x = Math.PI; }
    const f = mesh(new THREE.ConeGeometry(0.62, 3.4, 10), tooth, sx * 5.05, -1.55, 13.0, up); f.rotation.x = Math.PI; }
  for (const x of [-2.6, -0.9, 0.9, 2.6]) { const t = mesh(new THREE.ConeGeometry(0.4, 1.4, 8), tooth, x, -0.5, 15.7, up); t.rotation.x = Math.PI; }
  const pal = mesh(new THREE.PlaneGeometry(9.4, 14), flesh, 0, -0.33, 8.8, up); pal.rotation.x = Math.PI / 2;
  // eyes: yellow with a slit, under lids that roll open
  const eyeMat = std('#ffd23a', 0.2, 0, true, { emissive: '#ff9d00', emissiveIntensity: 0.15 }); const lids = [];
  for (const sx of [-1, 1]) { const eg = new THREE.Group(); eg.position.set(sx * 6.1, 5.0, 1.6); up.add(eg); mesh(new THREE.SphereGeometry(1.95, 24, 16), eyeMat, 0, 0, 0, eg);
    mesh(new THREE.BoxGeometry(0.4, 2.7, 0.7), std('#0c0c0c', 0.3, 0, true), sx * 1.82, 0, 0.25, eg);
    const lid = new THREE.Group(); eg.add(lid); mesh(new THREE.SphereGeometry(2.12, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), dk, 0, 0, 0, lid); lids.push([lid, sx]); }
  // lower jaw: underside cream, tongue, teeth, the back of the throat
  mesh(RBX(10.2, 3.3, 14.6, 1.3), sc, 0, -1.75, 8.3, jaw); mesh(RBX(8.6, 0.7, 13, 0.3), cream, 0, -3.3, 8.6, jaw); mesh(RBX(12.4, 5.4, 7.5, 2.2), sc, 0, -2.0, -1.2, jaw);
  const fl = mesh(new THREE.PlaneGeometry(8.6, 14), flesh, 0, -0.06, 8.6, jaw); fl.rotation.x = -Math.PI / 2; mesh(RBX(2.8, 0.7, 9.5, 0.34), tongue, 0, 0.15, 7.4, jaw);
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(0.4, 1.3, 8), tooth, sx * 4.15, 0.45, 4.2 + k * 2.4, jaw);
  const throat = mesh(new THREE.CircleGeometry(4.2, 24), std('#1a0306', 1, 0, true), 0, 1.0, 1.4, head); throat.castShadow = false;
  const set = ({ yaw = 0, pitch = 0, lift = 0, open = 0, eye = 0, breath = 0, reach = 0 } = {}) => {
    head.rotation.set(pitch, YAW0 + yaw, 0, 'YXZ'); head.position.set(PIV.x + Math.sin(YAW0 + yaw) * reach, PIV.y + lift + breath * 0.18, PIV.z + Math.cos(YAW0 + yaw) * reach);
    up.rotation.x = -open * 0.62; jaw.rotation.x = open * 0.36; for (const [lid, sx] of lids) lid.rotation.z = -sx * (Math.PI / 2 - eye * 2.25);
    eyeMat.emissiveIntensity = 0.12 + eye * 0.45; };
  set(); head.userData = { set, up, jaw }; return head;
}

// ---------- block crowd (instanced): per = [{x, y, z, ry, s, sh, sk, hr}]; tick(t, {cheer, bow, off(p, t) -> [dx, dz]}) ----------
const SHIRTS = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1', '#f06292', '#ffffff', '#6d4c41', '#3949ab', '#26a69a'];
const OLD = ['#8d6e63', '#6d4c41', '#a1887f', '#7b8a5a', '#5d6d7e', '#9e7b55', '#b0a087', '#6b5b95', '#8a3b3b', '#4e6e5d'];
const SKINS = ['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#f6d2b0', '#b67b52', '#5d3a24'];
const HAIRS = ['#2b1d14', '#4a2f1d', '#8a5a2b', '#d9a54a', '#151515', '#b33a2a', '#e8e0d0', '#9e9e9e'];
const PANTS = ['#2d3e66', '#212121', '#5d4037', '#455a64', '#3e3a36', '#4e342e'];
export function crowdPerson(r, x, z, ry, old = false) { const pal = old ? OLD : SHIRTS; return { x, y: 0, z, ry, s: r() < 0.18 ? 0.8 : 0.95 + r() * 0.1, sh: pal[(r() * pal.length) | 0], pa: PANTS[(r() * PANTS.length) | 0], sk: SKINS[(r() * SKINS.length) | 0], hr: HAIRS[(r() * HAIRS.length) | 0], fc: r(), ph: r() * 6, sp: 3 + r() * 3, lag: r() }; }
// the crowd is built like the cast (same proportions as makeChar: legs 0-2, torso 2-4, rounded head with the drawn face, hair cap), instanced
export function makeBlockCrowd(scene, per, { scale = 1.8, faces = ['neutral', 'worried', 'smile'] } = {}) {
  const N = per.length, K = scale / 1.8 * 1.1; const mk = (geo, mat, n = N) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const RB = (w, h, d, r, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);
  const legs = mk(RB(1.96, 2, 0.97, 0.08), std('#fff', 0.6)), torso = mk(RB(2, 2, 1, 0.08), std('#fff', 0.55)), sleeve = mk(RB(0.97, 1.44, 0.97, 0.07), std('#fff', 0.55), N * 2), hand = mk(RB(0.95, 0.6, 0.95, 0.1), std('#fff', 0.55), N * 2);
  const head = mk(RB(1.32, 1.22, 1.22, 0.44, 4), std('#fff', 0.55)), cap = mk(RB(1.44, 0.62, 1.4, 0.3), std('#fff', 0.62)), back = mk(RB(1.44, 0.9, 0.46, 0.2), std('#fff', 0.62));
  const group = per.map((p) => Math.min(faces.length - 1, Math.floor(p.fc * faces.length)));
  const faceM = faces.map((f, k) => { const n = group.filter((g) => g === k).length; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: faceTex(f), transparent: true, depthWrite: false, toneMapped: false }), Math.max(1, n)); m.frustumCulled = false; m.count = n; scene.add(m); return m; });
  const slot = []; const cnt = faces.map(() => 0); group.forEach((g, i) => { slot[i] = cnt[g]++; });
  const c = new THREE.Color(); per.forEach((p, i) => { legs.setColorAt(i, c.set(p.pa || '#3e3e46')); torso.setColorAt(i, c.set(p.sh)); head.setColorAt(i, c.set(p.sk)); cap.setColorAt(i, c.set(p.hr)); back.setColorAt(i, c.set(p.hr));
    for (const k of [0, 1]) { sleeve.setColorAt(i * 2 + k, c.set(p.sh)); hand.setColorAt(i * 2 + k, c.set(p.sk)); } });
  const B = new THREE.Matrix4(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  // part matrix: body base * pivot * rotation * offset from the pivot
  const part = (px, py, rx, rz, ox, oy, oz = 0) => M.copy(B).multiply(L.makeTranslation(px, py, 0)).multiply(R.makeRotationFromEuler(E.set(rx, 0, rz))).multiply(L.makeTranslation(ox, oy, oz));
  const tick = (t, { cheer = 0, bow = 0, off = null, look = null, sign = null } = {}) => { per.forEach((p, i) => { const sk = sign ? sign(p, i, t) : 0; const s = p.s * K; const [dx, dz] = off ? off(p, t) : [0, 0]; const x = p.x + dx, z = p.z + dz;
    const ch = clamp((cheer - p.lag * 0.4) / 0.6); const j = Math.max(0, Math.sin(t * p.sp * 2 + p.ph)) * 0.45 * ch; let ry = p.ry; if (look) ry = Math.atan2(look.x - x, look.z - z);
    const sw = Math.sin(t * p.sp * 0.4 + p.ph) * 0.03; Q.setFromEuler(E.set(0, ry, sw)); B.compose(P.set(x, p.y + j * s, z), Q, S.setScalar(s));
    legs.setMatrixAt(i, part(0, 0, 0, 0, 0, 1)); torso.setMatrixAt(i, part(0, 0, 0, 0, 0, 3));
    const hb = bow * (0.7 + 0.3 * Math.sin(p.ph)); head.setMatrixAt(i, part(0, 4, hb, 0, 0, 0.66)); cap.setMatrixAt(i, part(0, 4, hb, 0, 0, 1.17, -0.04)); back.setMatrixAt(i, part(0, 4, hb, 0, 0, 0.8, -0.47));
    faceM[group[i]].setMatrixAt(slot[i], part(0, 4, hb, 0, 0, 0.62, 0.635));
    for (const sd of [-1, 1]) { let th = ch > 0.05 ? ch * (Math.PI - 0.5 + Math.sin(t * p.sp + p.ph + sd) * 0.3) : 0.05 + 0.03 * Math.sin(t * 2 + p.ph); th = th * (1 - sk) - 0.5 * sk; const rx = -1.25 * sk; const k = i * 2 + (sd > 0 ? 1 : 0);
      sleeve.setMatrixAt(k, part(sd * 1.5, 4, rx, sd * th, 0, -0.7)); hand.setMatrixAt(k, part(sd * 1.5, 4, rx, sd * th, 0, -1.7)); } });
    for (const m of [legs, torso, sleeve, hand, head, cap, back, ...faceM]) m.instanceMatrix.needsUpdate = true; };
  tick(0); return tick;
}

// ---------- houses (instanced): list = [{x, z, ry, w, h, d, wall, roof}] ----------
function houses(scene, list, { lit = false } = {}) {
  const N = list.length; const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#fff', 0.8), N); walls.castShadow = walls.receiveShadow = true;
  const roofGeo = prismRoof(0.5, 0.5, 0.55, std('#fff'), true).geometry; const roofs = new THREE.InstancedMesh(roofGeo, std('#fff', 0.7, 0, false, { side: THREE.DoubleSide }), N); roofs.castShadow = roofs.receiveShadow = true;
  const fm = lit ? std('#fff', 0.8, 0, true, { map: FRONT(false), emissive: '#ffffff', emissiveMap: FRONT(true), emissiveIntensity: 1.6 }) : std('#fff', 0.8, 0, false, { map: FRONT(false) });
  const fronts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), fm, N); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color(), E = new THREE.Euler();
  list.forEach((h, i) => { Q.setFromEuler(E.set(0, h.ry, 0)); const y0 = h.y || 0; M.compose(P.set(h.x, y0 + h.h / 2, h.z), Q, S.set(h.w, h.h, h.d)); walls.setMatrixAt(i, M); walls.setColorAt(i, c.set(h.wall));
    M.compose(P.set(h.x, y0 + h.h, h.z), Q, S.set(h.w * 1.12, h.w * 0.9, h.d * 1.1)); roofs.setMatrixAt(i, M); roofs.setColorAt(i, c.set(h.roof));
    const fx = Math.sin(h.ry) * (h.d / 2 + 0.03), fz = Math.cos(h.ry) * (h.d / 2 + 0.03); M.compose(P.set(h.x + fx, y0 + h.h * 0.5, h.z + fz), Q, S.set(h.w * 0.92, h.h * 0.92, 1)); fronts.setMatrixAt(i, M); fronts.setColorAt(i, c.set(h.wall)); });
  scene.add(walls, roofs, fronts); return { walls, roofs, fronts };
}
function trees(scene, pts, { color = '#4f9a3c' } = {}) { const N = pts.length; const top = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std('#fff', 0.85, 0, false, { flatShading: true }), N), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 1, 6), std('#6b4a30', 0.9), N);
  top.castShadow = trunk.castShadow = true; top.receiveShadow = true; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color(); const r = rng(pts.length);
  pts.forEach(([x, z, s], i) => { M.compose(P.set(x, 1.2 * s, z), Q, S.set(s, 2.4 * s, s)); trunk.setMatrixAt(i, M); M.compose(P.set(x, 3.6 * s, z), Q, S.set(2.2 * s, 2.5 * s, 2.2 * s)); top.setMatrixAt(i, M); top.setColorAt(i, c.set(color).offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.12)); });
  scene.add(top, trunk); }
export function flame(parent, x, y, z, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const sp = [0, 1].map((i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.y = 0.5 * s + i * 0.15 * s; m.scale.set(1.2 * s, 2.2 * s, 1); g.add(m); return m; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT(), color: '#ff9a3a', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(5 * s); glow.position.y = 0.6 * s; g.add(glow);
  g.userData.tick = (t) => sp.forEach((m, i) => { const k = 1 + Math.sin(t * (11 + i * 4) + x) * 0.12; m.scale.set(1.2 * s * k, 2.2 * s * (2 - k), 1); m.material.rotation = Math.sin(t * 7 + i) * 0.1; }); return g; }
export function makeTorch(parent, x, z, h = 6) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); mesh(new THREE.CylinderGeometry(0.22, 0.3, h, 8), std('#4e342e', 0.8), 0, h / 2, 0, g); mesh(new THREE.CylinderGeometry(0.7, 0.4, 0.8, 10), std('#3a3a3a', 0.4, 0.6), 0, h + 0.2, 0, g); const f = flame(g, 0, h + 0.4, 0, 1.3); g.userData.tick = f.userData.tick; return g; }

// ---------- the kingdom ----------
export function makeAltar(parent) { const g = new THREE.Group(); g.position.set(ALTAR.x, 0, ALTAR.z); parent.add(g); const st = std('#fff', 0.85, 0, false, { map: rep(stoneTex('#b7ab98'), 2, 1) });
  mesh(new THREE.CylinderGeometry(7.6, 8.2, 0.8, 40), st, 0, 0.4, 0, g); mesh(new THREE.CylinderGeometry(6.0, 6.4, 0.8, 40), st, 0, 1.2, 0, g);
  const ru = mesh(new THREE.CircleGeometry(5.6, 48), std('#fff', 1, 0, true, { map: RUNES(), transparent: true, emissive: '#ff8a2a', emissiveMap: RUNES(), emissiveIntensity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 1.61, 0, g); ru.rotation.x = -Math.PI / 2; ru.castShadow = false;
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(5, 0.4, 1.2), st, 0, 0.2 + k * 0.4, -8.6 + k * 1.1, g); // steps from the road
  const torches = [[-7.2, -3], [7.2, -3], [-5.5, 5], [5.5, 5]].map(([x, z]) => makeTorch(g, x, z, 5.5));
  for (const [x, z] of [[-3.5, -7.2], [3.5, -7.2]]) { mesh(RBX(1.2, 3.2, 1.2, 0.2), st, x, 1.6, z, g); }
  g.userData.tick = (t) => torches.forEach((tc) => tc.userData.tick(t)); g.userData.runes = ru.material; return g; }
function castle(parent) { const g = new THREE.Group(); parent.add(g); const st = std('#fff', 0.85, 0, false, { map: rep(stoneTex('#cfc4b2'), 3, 3) }), roof = std('#3d5a99', 0.55), gold = std('#e0b23a', 0.35, 0.6, true);
  mesh(new THREE.BoxGeometry(26, 20, 22), st, 0, 10, -2, g); mesh(new THREE.BoxGeometry(16, 12, 14), st, 0, 26, -4, g);
  for (let i = 0; i < 14; i++) for (const [x0, z0, ax] of [[-13, 9, 0], [-13, -13, 0], [-13, -13, 1], [13, -13, 1]]) mesh(new THREE.BoxGeometry(1.2, 1.4, 1.2), st, ax ? x0 : x0 + i * 2, 20.7, ax ? z0 + i * 1.7 : z0, g);
  for (const [x, z, h, r] of [[-13, 9, 30, 4], [13, 9, 30, 4], [-13, -13, 30, 4], [13, -13, 30, 4], [0, -4, 46, 5]]) { mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 20), st, x, h / 2, z, g); mesh(new THREE.ConeGeometry(r * 1.35, r * 2.6, 20), roof, x, h + r * 1.3, z, g);
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 6), std('#555'), x, h + r * 2.6 + 2, z, g); const f = mesh(new THREE.PlaneGeometry(3, 1.8), std('#c62828', 0.7, 0, false, { side: THREE.DoubleSide }), x + 1.5, h + r * 2.6 + 3.6, z, g); f.userData.flag = true; }
  mesh(new THREE.BoxGeometry(10, 0.8, 5), st, 0, 15.6, 11.2, g); for (let i = 0; i < 9; i++) mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 8), st, -4.4 + i * 1.1, 16.8, 13.4, g); mesh(new THREE.BoxGeometry(10, 0.4, 0.6), st, 0, 17.7, 13.4, g);
  mesh(new THREE.BoxGeometry(5.5, 8, 0.4), std('#2b1d14'), 0, 4, 9.2, g); const ban = std('#b71c1c', 0.7); for (const x of [-8.5, 8.5]) { mesh(new THREE.BoxGeometry(3.6, 9, 0.2), ban, x, 13, 9.15, g); mesh(new THREE.TorusGeometry(1.1, 0.22, 8, 20), gold, x, 13.5, 9.3, g); }
  return g; }
export function buildKingdom(scene, { sun = [0, 0, 60], size = 70, crowd = true, serpent = true, fog = [160, 760], clear = [] } = {}) {
  skySphere(scene, SKY_GOLD); scene.fog = new THREE.Fog('#f1d2ae', fog[0], fog[1]); scene.userData.env = 0.08;
  for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUD(), transparent: true, depthWrite: false, fog: false, opacity: 0.85, color: '#ffe9d2' })); const a = i / 14 * Math.PI * 2 + 0.3; s.position.set(Math.cos(a) * 330, 70 + (i * 37) % 90, Math.sin(a) * 330); s.scale.set(140 + (i * 13) % 60, 55, 1); scene.add(s); }
  const sl = new THREE.DirectionalLight('#fff0d8', 1.9); const T = new THREE.Vector3(...sun); sl.position.copy(T).add(new THREE.Vector3(-90, 110, 140)); sl.target.position.copy(T); sl.castShadow = true; sl.shadow.mapSize.set(4096, 4096);
  const sc = sl.shadow.camera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 1; sc.far = 500; sl.shadow.bias = -0.0004; sl.shadow.normalBias = 0.05; scene.add(sl, sl.target); scene.add(new THREE.HemisphereLight('#cfe3ff', '#6a5a40', 0.75));
  const gr = new THREE.Mesh(new THREE.CircleGeometry(900, 64), std('#fff', 1, 0, false, { map: rep(GRASS(), 120, 120) })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const town = new THREE.Mesh(new THREE.CircleGeometry(56, 64), std('#fff', 0.95, 0, false, { map: rep(stoneTex('#c9bfae'), 18, 18) })); town.rotation.x = -Math.PI / 2; town.position.y = 0.02; town.receiveShadow = true; scene.add(town);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 24), std('#fff', 1, 0, false, { map: rep(DIRT(), 2, 6) })); road.rotation.x = -Math.PI / 2; road.position.set(-2.6, 0.03, 66); road.rotation.z = 0.2; road.receiveShadow = true; scene.add(road);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(16, 48), std('#fff', 1, 0, false, { map: rep(DIRT(), 5, 5) })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(ALTAR.x, 0.025, ALTAR.z - 2); plaza.receiveShadow = true; scene.add(plaza);
  // town wall with towers and the gate towards +z
  const st = std('#fff', 0.85, 0, false, { map: rep(stoneTex('#bfb3a0'), 2, 1) }), roof = std('#3d5a99', 0.55), wg = new THREE.Group(); scene.add(wg);
  for (let i = 0; i < 96; i++) { const a = (i + 0.5) / 96 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.075) continue; const w = mesh(new THREE.BoxGeometry(3.75, 7, 2.2), st, Math.cos(a) * 56, 3.5, Math.sin(a) * 56, wg); w.rotation.y = -a + Math.PI / 2;
    const cr = mesh(new THREE.BoxGeometry(1.4, 1.2, 2.3), st, Math.cos(a) * 56, 7.6, Math.sin(a) * 56, wg); cr.rotation.y = w.rotation.y; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + Math.PI / 2; for (const da of i === 0 ? [-0.13, 0.13] : [0]) { const x = Math.cos(a + da) * 56, z = Math.sin(a + da) * 56; mesh(new THREE.CylinderGeometry(3.4, 3.6, 12, 16), st, x, 6, z, wg); mesh(new THREE.ConeGeometry(4.4, 6.5, 16), roof, x, 15.2, z, wg); } }
  mesh(new THREE.BoxGeometry(9, 3.2, 2.6), st, 0, 8.6, 56, wg);
  castle(scene);
  // houses in rings around the castle, facing inwards, leaving the main road to the gate free
  const r = rng(7), hl = [], walls = ['#f3ead8', '#efd9b4', '#e8c9a0', '#f5e6c8', '#dcc6aa', '#f0dcc8'], roofs = ['#b5472f', '#8d3b2a', '#5b6f8a', '#7a4a32', '#c2683f', '#a0522d'];
  for (let ring = 0; ring < 5; ring++) { const rr = 21 + ring * 7.2, n = Math.floor(rr * 0.62); for (let i = 0; i < n; i++) { const a = (i + (ring % 2) * 0.5) / n * Math.PI * 2; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.abs(x) < 6 && z > 0) continue; if (z > 8 && Math.abs(x) < 15 && ring < 1) continue;
    const w = 4.5 + r() * 2.5; hl.push({ x, z, ry: Math.atan2(-x, -z), w, h: 4 + r() * 3.5, d: 4.5 + r() * 1.5, wall: walls[(r() * walls.length) | 0], roof: roofs[(r() * roofs.length) | 0] }); } }
  houses(scene, hl);
  const tp = []; for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 18 + r() * 34; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 6 && z > 0) continue; tp.push([x, z, 0.5 + r() * 0.4]); }
  for (let i = 0; i < 420; i++) { const a = r() * Math.PI * 2, d = 112 + r() * 200; tp.push([Math.cos(a) * d, Math.sin(a) * d, 0.9 + r() * 1.1]); }
  for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 62 + r() * 20; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 50 && Math.abs(x) < 30) continue; tp.push([x, z, 0.7 + r() * 0.5]); }
  trees(scene, tp);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + r() * 0.2, d = 300 + r() * 60, h = 60 + r() * 90; const m = mesh(new THREE.ConeGeometry(h * 0.8, h, 7), std('#8a8fa8', 0.9, 0, false, { flatShading: true }), Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d, scene); m.castShadow = false;
    const cap = mesh(new THREE.ConeGeometry(h * 0.8 * 0.28, h * 0.28, 7), std('#f5f5f5', 0.8, 0, false, { flatShading: true }), Math.cos(a) * d, h - 4 - h * 0.14 + 0.5, Math.sin(a) * d, scene); cap.castShadow = false; }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + 0.4, d = 200 + (i * 31) % 60; const h = mesh(new THREE.SphereGeometry(40 + (i * 7) % 20, 16, 10), std('#86a95a', 1), Math.cos(a) * d, -22, Math.sin(a) * d, scene); h.scale.y = 0.55; h.castShadow = false; }
  const altar = makeAltar(scene); let head = null; if (serpent) { serpentBody(scene); head = makeSerpentHead(); scene.add(head); }
  // the crowd: both sides of the road from the gate to the altar, and a wide half ring around the plaza
  let crowdTick = () => {}; const per = [];
  if (crowd) { const cr = rng(41); const A = new THREE.Vector3(0, 0, 58), B = new THREE.Vector3(ALTAR.x, 0, ALTAR.z - 9); const dir = B.clone().sub(A), L = dir.length(); dir.normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let k = 0; k < 6; k++) for (let i = 0; i < 18; i++) for (const sd of [-1, 1]) { const u = (i + cr() * 0.4) / 18; const p = A.clone().addScaledVector(dir, u * L).addScaledVector(side, sd * (5.6 + k * 2.1 + cr() * 0.6)); per.push(crowdPerson(cr, p.x, p.z, Math.atan2(-side.x * sd, -side.z * sd))); }
    for (let k = 0; k < 7; k++) { const rr = 19 + k * 2.2, n = Math.floor(rr * 2.2); for (let i = 0; i < n; i++) { const a = Math.PI * 1.08 + (i / n) * Math.PI * 0.84; const x = ALTAR.x + Math.cos(a) * rr, z = ALTAR.z - 2 + Math.sin(a) * rr * 0.75; if (Math.abs(x + 1.5) < 5 && z < ALTAR.z - 6) continue; if (z < 59) continue; per.push(crowdPerson(cr, x, z, Math.atan2(ALTAR.x - x, ALTAR.z - z))); } }
    for (let i = 0; i < 900; i++) { const a = Math.PI / 2 + (cr() - 0.5) * 1.3, d = 60 + cr() * 22; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - ALTAR.x, z - ALTAR.z) < 34) continue; if (Math.abs(x - lerp(0, ALTAR.x, (z - 58) / 20)) < 5.4 && z < 72) continue; if (per.some((p) => Math.abs(p.x - x) < 1.9 && Math.abs(p.z - z) < 1.9)) continue; per.push(crowdPerson(cr, x, z, Math.atan2(ALTAR.x - x, ALTAR.z - z))); }
    const keep = per.filter((p) => !clear.some(([x, z, rr]) => Math.hypot(p.x - x, p.z - z) < rr)); per.length = 0; per.push(...keep); crowdTick = makeBlockCrowd(scene, per, { faces: ['neutral', 'worried', 'neutral'] }); }
  const flags = []; scene.traverse((o) => { if (o.userData.flag) flags.push(o); });
  return { head, altar, crowd: crowdTick, per, tick(t) { altar.userData.tick(t); flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.5 + i) * 0.35; }); } };
}

// ---------- costume pieces ----------
export function addCrown(c) { const g = new THREE.Group(); c.headSlot.add(g); const gold = std('#f1c232', 0.3, 0.7, true); mesh(new THREE.CylinderGeometry(0.66, 0.62, 0.36, 24, 1, true), gold, 0, 1.42, 0, g).material.side = THREE.DoubleSide;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(new THREE.ConeGeometry(0.12, 0.38, 6), gold, Math.sin(a) * 0.62, 1.76, Math.cos(a) * 0.62, g); }
  mesh(new THREE.OctahedronGeometry(0.13), std('#d32f2f', 0.2, 0.2, true, { emissive: '#7f0000', emissiveIntensity: 0.6 }), 0, 1.44, 0.66, g); return g; }
export function addBeard(c, color = '#eeeeee', long = 0.9) { const m = std(color, 0.8, 0, true); const g = new THREE.Group(); c.headSlot.add(g);
  mesh(RBX(0.92, 0.3 + long, 0.3, 0.13), m, 0, 0.12 - long / 2, 0.5, g); mesh(RBX(1.2, 0.26, 0.5, 0.12), m, 0, 0.16, 0.36, g); for (const sx of [-1, 1]) { const mu = mesh(RBX(0.36, 0.12, 0.12, 0.05), m, sx * 0.2, 0.3, 0.64, g); mu.rotation.z = sx * 0.25; } return g; }
export function addStubble(c, color = '#2a1d14') { const m = std(color, 0.9, 0, true, { transparent: true, opacity: 0.55 }); const g = new THREE.Group(); c.headSlot.add(g); mesh(RBX(1.16, 0.34, 0.22, 0.1), m, 0, 0.2, 0.55, g); return g; }
export function addCape(c, color = '#b71c1c', trim = null, len = 3.4) { const m = std(color, 0.75, 0, true); const cape = mesh(new THREE.BoxGeometry(2.2, len, 0.1), m, 0, 4.0 - len / 2, -0.62, c.torsoSlot); cape.rotation.x = 0.1;
  if (trim) { mesh(new THREE.BoxGeometry(2.3, 0.32, 1.15), std(trim, 0.9, 0, true), 0, 3.95, 0, c.torsoSlot); } c.cape = cape; return cape; }
export function addHood(c, color = '#4a2a6a') { const m = std(color, 0.85, 0, true), g = new THREE.Group(); c.headSlot.add(g);
  mesh(RBX(1.62, 0.36, 1.55, 0.16), m, 0, 1.4, -0.04, g); for (const sx of [-1, 1]) { const s = mesh(RBX(0.2, 1.4, 1.42, 0.08), m, sx * 0.78, 0.72, -0.06, g); s.rotation.z = sx * 0.04; } mesh(RBX(1.62, 1.5, 0.22, 0.08), m, 0, 0.7, -0.72, g);
  const tip = mesh(new THREE.ConeGeometry(0.42, 0.9, 4), m, 0, 1.4, -0.9, g); tip.rotation.x = -1.9; mesh(new THREE.BoxGeometry(1.62, 0.12, 0.08), std('#c9a227', 0.4, 0.5, true), 0, 1.22, 0.74, g);
  addCape(c, color, null, 3.0); mesh(new THREE.BoxGeometry(2.4, 0.4, 1.25), m, 0, 3.98, 0, c.torsoSlot); g.userData.mat = m; return g; }
export function makeSpear() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.09, 0.09, 8, 8), std('#6d4c33', 0.8), 0, 2.6, 0, g); const tip = mesh(new THREE.ConeGeometry(0.28, 1.2, 4), std('#cfd8dc', 0.25, 0.85, true), 0, 7.2, 0, g); mesh(new THREE.BoxGeometry(0.7, 0.12, 0.12), std('#c9a227', 0.4, 0.6, true), 0, 6.55, 0, g); return g; }
export function makeScepter() { const g = new THREE.Group(); const gold = std('#f1c232', 0.3, 0.7, true); mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10), gold, 0, 0.6, 0, g);
  const orbMat = std('#43a047', 0.15, 0.1, true, { emissive: '#00e676', emissiveIntensity: 0.15, transparent: true, opacity: 0.95 }); mesh(new THREE.SphereGeometry(0.3, 20, 14), orbMat, 0, 2.35, 0, g);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT(), color: '#5dff8f', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.position.y = 2.45; glow.scale.setScalar(3); g.add(glow);
  g.userData.glow = (k) => { orbMat.emissiveIntensity = 0.15 + k * 2.5; glow.material.opacity = k * 0.9; glow.scale.setScalar(2 + k * 3); }; return g; }

// ---------- the underground city ----------
export function buildCavern(scene) {
  scene.background = new THREE.Color('#141a2c'); scene.fog = new THREE.Fog('#1d2438', 50, 260); scene.userData.env = 0.05;
  const r = rng(77); const rock = std('#4b4452', 0.95, 0, true, { flatShading: true });
  const dome = new THREE.SphereGeometry(210, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2); const P = dome.attributes.position; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i); const n = 1 + 0.06 * Math.sin(v.x * 0.05 + v.y * 0.07) * Math.cos(v.z * 0.06) + (r() - 0.5) * 0.035; v.multiplyScalar(n); P.setXYZ(i, v.x, v.y * 0.8, v.z); } dome.computeVertexNormals();
  const dm = new THREE.Mesh(dome, std('#4b4452', 0.95, 0, true, { flatShading: true, side: THREE.BackSide })); dm.receiveShadow = true; scene.add(dm);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(240, 64), std('#fff', 0.95, 0, false, { map: rep(stoneTex('#6c6470'), 40, 40) })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const pz = new THREE.Mesh(new THREE.CircleGeometry(26, 64), std('#fff', 0.9, 0, false, { map: rep(stoneTex('#9a8f84'), 8, 8) })); pz.rotation.x = -Math.PI / 2; pz.position.y = 0.02; pz.receiveShadow = true; scene.add(pz);
  // stalactites from the roof, stalagmites on the far floor
  const NS = 170, sta = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), rock, NS); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), c = new THREE.Color(); const down = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0));
  for (let i = 0; i < NS; i++) { const a = r() * Math.PI * 2, d = 20 + r() * 170; const y = Math.sqrt(Math.max(0, 210 * 210 - d * d)) * 0.8; const h = 12 + r() * 40; M.compose(V.set(Math.cos(a) * d, y - h / 2 + 4, Math.sin(a) * d), down, S.set(2 + r() * 6, h, 2 + r() * 6)); sta.setMatrixAt(i, M); } scene.add(sta);
  const NG = 70, stg = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), rock, NG); stg.castShadow = true; for (let i = 0; i < NG; i++) { const a = r() * Math.PI * 2, d = 120 + r() * 80; const h = 10 + r() * 30; M.compose(V.set(Math.cos(a) * d, h / 2, Math.sin(a) * d), Q.identity(), S.set(3 + r() * 6, h, 3 + r() * 6)); stg.setMatrixAt(i, M); } scene.add(stg);
  // terraces of houses climbing towards the cave walls, every window lit
  const tw = std('#fff', 0.9, 0, false, { map: rep(stoneTex('#857a70'), 6, 1) }); const hl = []; const wallC = ['#a89886', '#b8a48c', '#9c8f84', '#c2b09a', '#8f8478'], roofC = ['#5a3a2a', '#3f4a5a', '#6a4a3a', '#4a3f52', '#7a4a32'];
  for (let k = 0; k < 5; k++) { const rr = 46 + k * 22, y = k * 9; if (k > 0) { const ter = new THREE.Mesh(new THREE.CylinderGeometry(rr + 12, rr + 12, y, 64, 1, true), tw); ter.position.y = y / 2; ter.material.side = THREE.DoubleSide; scene.add(ter); const top = new THREE.Mesh(new THREE.RingGeometry(rr - 10, rr + 12, 64), std('#5e5762', 0.95)); top.rotation.x = -Math.PI / 2; top.position.y = y + 0.02; top.receiveShadow = true; scene.add(top); }
    const n = Math.floor(rr * 0.5); for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * Math.PI * 2; const d = rr + (r() - 0.5) * 8; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (k === 0 && z > 10 && Math.abs(x) < 26) continue;
      hl.push({ x, z, y: y, ry: Math.atan2(-x, -z), w: 5 + r() * 3, h: 5 + r() * 6, d: 5 + r() * 2, wall: wallC[(r() * wallC.length) | 0], roof: roofC[(r() * roofC.length) | 0] }); if (r() < 0.35) hl.push({ x: x * 0.985, z: z * 0.985, y: y + 6 + r() * 2, ry: Math.atan2(-x, -z), w: 4 + r() * 2, h: 4 + r() * 2, d: 4, wall: wallC[(r() * wallC.length) | 0], roof: roofC[(r() * roofC.length) | 0] }); } }
  houses(scene, hl, { lit: true });
  // glowing crystals
  const NC = 180, cry = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.2, toneMapped: false }), NC); cry.material.userData.keep = true;
  for (let i = 0; i < NC; i++) { const a = r() * Math.PI * 2, d = 30 + r() * 170, y = r() < 0.5 ? r() * 4 : Math.sqrt(Math.max(0, 210 * 210 - d * d)) * 0.8 * r(); const s = 0.8 + r() * 2.6; Q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8)); M.compose(V.set(Math.cos(a) * d, y, Math.sin(a) * d), Q, S.set(s * 0.6, s * 1.9, s * 0.6)); cry.setMatrixAt(i, M); cry.setColorAt(i, c.set(r() < 0.6 ? '#3fd9ff' : '#b57bff')); } scene.add(cry);
  // giant pale ribs arching over the city, far behind
  const bone = std('#e6dac2', 0.7); for (let k = 0; k < 6; k++) { const z = -70 - k * 24, w = 150 - k * 8, h = 120 - k * 6; const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40 * Math.PI; pts.push(new THREE.Vector3(Math.cos(u) * w, Math.sin(u) * h, z + Math.sin(u) * 8)); }
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 4.2 - k * 0.3, 10), bone); scene.add(rib); }
  // the crack of light he fell through, high above the plaza
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 11, 200, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0.04, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); beam.position.set(0, 100, 0); scene.add(beam);
  const spot = new THREE.SpotLight('#ffe9c2', 260, 260, 0.1, 0.6, 1.2); spot.position.set(0, 200, 0); spot.target.position.set(0, 0, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); scene.add(spot, spot.target);
  scene.add(new THREE.HemisphereLight('#9fb6ff', '#4a3528', 1.0));
  const key = new THREE.DirectionalLight('#ffd6a0', 1.1); key.position.set(40, 70, 60); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const kc = key.shadow.camera; kc.left = kc.bottom = -40; kc.right = kc.top = 40; kc.far = 300; key.shadow.normalBias = 0.05; scene.add(key, key.target);
  for (const [x, z, col] of [[-18, -10, '#ffa040'], [18, -12, '#ffa040'], [0, 22, '#ffb060'], [-30, 18, '#5fd8ff'], [30, 20, '#b57bff']]) { const p = new THREE.PointLight(col, 380, 70, 1.6); p.position.set(x, 9, z); scene.add(p); }
  // lantern posts around the plaza and strings of bulbs from them
  const posts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, x = Math.cos(a) * 24, z = Math.sin(a) * 24; posts.push([x, 7.5, z]); mesh(new THREE.CylinderGeometry(0.2, 0.25, 8, 8), std('#3e2c22'), x, 4, z, scene); flame(scene, x, 8, z, 0.9); }
  for (let i = 0; i < posts.length; i++) { const g = new THREE.Group(); scene.add(g); const a = posts[i], b = posts[(i + 1) % posts.length]; for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9; const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ffcf6a', '#ff9f5a', '#8fe3ff'][k % 3], toneMapped: false })); m.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 1.4, lerp(a[2], b[2], u)); g.add(m); } }
  // a waterfall down the back wall
  const wt = canvasTex(64, 256, (c2, w, h) => { c2.fillStyle = 'rgba(200,235,255,0.5)'; c2.fillRect(0, 0, w, h); const q = rng(4); for (let i = 0; i < 60; i++) { c2.fillStyle = `rgba(255,255,255,${0.3 + q() * 0.6})`; c2.fillRect(q() * w, q() * h, 1 + q() * 3, 20 + q() * 60); } }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 2);
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(26, 120), new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); wf.position.set(-70, 60, -150); wf.lookAt(0, 60, 0); scene.add(wf);
  // drifting glowing spores
  const NP = 260, spm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: 0.85, toneMapped: false }), NP); const sp = []; for (let i = 0; i < NP; i++) sp.push([(r() - 0.5) * 120, r() * 40, (r() - 0.5) * 120, r() * 6, 0.3 + r() * 0.8]); scene.add(spm);
  const tick = (t) => { wt.offset.y = -t * 1.4; sp.forEach(([x, y, z, ph, s], i) => { M.compose(V.set(x + Math.sin(t * 0.4 + ph) * 2, (y + t * s) % 40, z + Math.cos(t * 0.3 + ph) * 2), Q.identity(), S.setScalar(0.6 + 0.4 * Math.sin(t * 3 + ph))); spm.setMatrixAt(i, M); }); spm.instanceMatrix.needsUpdate = true;
    scene.traverse((o) => { if (o.userData.tick && o !== scene) o.userData.tick(t); }); };
  return { tick, beam, spot };
}
