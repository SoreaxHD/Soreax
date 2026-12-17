// Episode 14 pieces: the moon with a boss health bar, the attack (missiles with smoke trails, lasers, impact flashes),
// the moon breaking apart, the creature inside (hands, head, glowing eyes), the Earth for the space shot, the
// abandoned observatory, and the old recorder whose screen shows the last astronaut.
import { THREE, clamp, lerp, rng, v3 } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const std = (color, rough = 0.6, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...o }); m.userData.keep = true; return m; };
export const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
export const RB = (w, h, d, r = 0.08, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
let _soft; export const SOFT = () => (_soft ||= ctex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
export const glow = (color, op = 1) => new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
const F = (w, s) => `${w} ${s}px Inter, sans-serif`;
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

// the moon sits far down the street (-z), high in the sky
export const MOON = v3(0, 105, -250), MR = 38;

// ---------- the moon ----------
const moonTex = () => ctex(1024, 512, (g, w, h) => { g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h); const r = rng(17);
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 120; g.fillStyle = `rgba(90,88,84,${0.12 + r() * 0.18})`; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 140; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 22; g.fillStyle = 'rgba(70,68,64,0.35)'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,238,230,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x - 1, y - 1, s, 3.5, 5.8); g.stroke(); } });
export function makeMoon(scene) {
  const g = new THREE.Group(); g.position.copy(MOON); scene.add(g); const tex = moonTex();
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.55, fog: false }); mat.userData.keep = true;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(MR, 48, 32), mat); g.add(ball);
  const halo = glow('#bcd0ff', 0.35); halo.scale.setScalar(MR * 4.2); g.add(halo); halo.renderOrder = -1;
  // cracks (thin glowing lines) that grow as HP falls
  const crackM = new THREE.MeshBasicMaterial({ color: '#d7a6ff', toneMapped: false, fog: false, transparent: true, opacity: 0 }); const cracks = []; const r = rng(4);
  for (let i = 0; i < 26; i++) { const len = 10 + r() * 22; const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, len, 0.8), crackM); const a = (r() - 0.5) * 2.2, e = (r() - 0.5) * 1.6; const dir = v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    c.position.copy(dir).multiplyScalar(MR + 0.2); c.lookAt(dir.clone().multiplyScalar(MR * 3)); c.rotateZ(r() * 3); c.userData.k = r(); g.add(c); cracks.push(c); }
  // chunks for when it breaks
  const chunkM = std('#c4c0b6', 1, { fog: false, emissive: '#3a3a3a', emissiveIntensity: 0.8 }); const chunks = [];
  for (let i = 0; i < 80; i++) { const s = 2.5 + r() * 5; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), chunkM); const dir = v3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); c.userData = { dir, home: dir.clone().multiplyScalar(MR * (0.55 + r() * 0.4)), sp: 10 + r() * 26, rot: v3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2) }; c.visible = false; g.add(c); chunks.push(c); }
  const core = glow('#b45cff', 0); core.scale.setScalar(MR * 3); g.add(core);
  const flash = glow('#ffffff', 0); flash.scale.setScalar(MR * 6); g.add(flash);
  g.userData.tick = (t, { crack = 0, shatter = null } = {}) => {
    cracks.forEach((c) => { c.visible = c.userData.k < crack && (shatter == null || t < shatter); }); crackM.opacity = crack > 0 ? 0.9 : 0;
    const k = shatter == null ? -1 : t - shatter; ball.visible = k < 0; halo.visible = k < 0.4;
    chunks.forEach((c) => { c.visible = k >= 0; if (k < 0) return; const d = c.userData; c.position.copy(d.home).addScaledVector(d.dir, d.sp * Math.pow(k, 0.7) * 2.2); c.rotation.set(d.rot.x * k, d.rot.y * k, d.rot.z * k); });
    flash.material.opacity = k >= 0 ? Math.max(0, 1 - k / 1.2) : 0; flash.scale.setScalar(MR * (3 + Math.max(0, k) * 5));
    core.material.opacity = k >= 0 ? clamp(k / 2) * 0.8 : 0; };
  return g;
}

// ---------- the health bar (a sprite with a canvas) ----------
export function makeBar(label, w = 120) {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 300; const ctx = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#d8d8d8', transparent: true, depthWrite: false, toneMapped: false, fog: false })); sp.scale.set(w, w * 300 / 1400, 1); sp.renderOrder = 5;
  sp.userData.draw = (hp, max, { dmg = null, dmgK = 0, pop = 1, fill = null } = {}) => { ctx.clearRect(0, 0, 1400, 300); if (pop <= 0) { tex.needsUpdate = true; return; }
    ctx.save(); ctx.globalAlpha = clamp(pop * 1.5); ctx.translate(700, 160); ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop); ctx.translate(-700, -160);
    const f = fill ?? (hp <= 0 ? 0 : Math.max(0.012, Math.log10(hp + 1) / Math.log10(max + 1)));
    ctx.fillStyle = 'rgba(10,10,18,0.72)'; ctx.beginPath(); ctx.roundRect(40, 120, 1320, 110, 20); ctx.fill();
    const col = f > 0.5 ? '#3ddc5a' : f > 0.2 ? '#ffd23a' : '#ff3b3b'; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(52, 132, 1296 * f, 86, 14); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(56, 136, 1288 * f, 20);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(40, 120, 1320, 110, 20); ctx.stroke();
    ctx.font = F('900', 78); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 10; ctx.strokeText(label, 48, 96); ctx.fillText(label, 48, 96);
    const txt = `${fmt(hp)} / ${fmt(max)} HP`; ctx.font = F('900', 64); ctx.textAlign = 'center'; ctx.lineWidth = 9; ctx.strokeText(txt, 700, 198); ctx.fillText(txt, 700, 198); ctx.textAlign = 'left';
    if (dmg != null && dmgK > 0) { ctx.globalAlpha = clamp(dmgK); ctx.font = F('900', 90); ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#000'; ctx.textAlign = 'right'; const y = 96 - (1 - dmgK) * 40; ctx.strokeText(dmg, 1350, y); ctx.fillText(dmg, 1350, y); ctx.textAlign = 'left'; }
    ctx.restore(); tex.needsUpdate = true; };
  return sp;
}

// ---------- the attack: missiles with smoke trails, impact flashes, lasers, a nuke flash ----------
const TRAIL = 12;
export function makeAttack(scene, list, { lasers = [] } = {}) {
  // list: [{ t0, dur, from: v3, to: v3 }]
  const N = list.length; const heads = list.map(() => { const s = glow('#ffb25a', 1); s.scale.setScalar(5); scene.add(s); return s; });
  const flashes = list.map(() => { const s = glow('#ffd9a0', 1); scene.add(s); return s; });
  const puffM = new THREE.MeshBasicMaterial({ color: '#8d8f99', transparent: true, opacity: 0.38, depthWrite: false, fog: false }); puffM.userData.keep = true;
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), puffM, N * TRAIL); puffs.frustumCulled = false; scene.add(puffs);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Vector3();
  const at = (m, u) => { C.copy(m.from).lerp(m.to, 0.5); C.y += m.from.distanceTo(m.to) * 0.18; const a = 1 - u; return P.set(a * a * m.from.x + 2 * a * u * C.x + u * u * m.to.x, a * a * m.from.y + 2 * a * u * C.y + u * u * m.to.y, a * a * m.from.z + 2 * a * u * C.z + u * u * m.to.z); };
  const beams = lasers.map((L) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: L.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    const d = L.to.clone().sub(L.from); m.position.copy(L.from).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()); m.scale.set(L.w || 0.9, d.length(), L.w || 0.9); scene.add(m);
    const hit = glow(L.color, 1); hit.position.copy(L.to); scene.add(hit); return { m, hit, L }; });
  return (t) => {
    let k = 0;
    list.forEach((m, i) => { const u = (t - m.t0) / m.dur; const h = heads[i]; h.visible = u > 0 && u < 1; if (h.visible) { h.position.copy(at(m, u)); h.scale.setScalar(m.big ? 9 : 5); }
      for (let j = 0; j < TRAIL; j++) { const uu = (t - j * 0.09 - m.t0) / m.dur; const alive = u > 0 && uu > 0 && uu < 1 && t - m.t0 - m.dur < 1.2; if (alive) { at(m, uu); const s = (m.big ? 2.2 : 1.3) + j * 0.35; M.compose(P, Q, S.set(s, s, s)); } else M.makeScale(0, 0, 0); puffs.setMatrixAt(k++, M); }
      const f = t - m.t0 - m.dur; const fl = flashes[i]; fl.visible = f > 0 && f < 0.7; if (fl.visible) { fl.position.copy(m.to); fl.scale.setScalar((m.big ? 70 : 16) * (0.5 + f * 1.5)); fl.material.opacity = 1 - f / 0.7; } });
    puffs.instanceMatrix.needsUpdate = true;
    beams.forEach(({ m, hit, L }) => { const on = t > L.t0 && t < L.t1; m.visible = hit.visible = on; if (on) { const p = 0.7 + 0.3 * Math.sin(t * 40 + L.t0 * 7); m.material.opacity = p; hit.scale.setScalar(14 * p); } });
  };
}

// ---------- the creature ----------
export function makeHand(side = 1) {
  const g = new THREE.Group(), m = std('#241a2e', 0.8, { fog: false, emissive: '#3b1460', emissiveIntensity: 0.35 }), nail = std('#120c18', 0.5, { fog: false });
  add(RB(50, 46, 16, 5), m, g, 0, 0, 0);
  const fingers = [-18, -6, 6, 18].map((x, i) => { const f = new THREE.Group(); f.position.set(x, 22, 0); g.add(f); add(RB(10, 24, 11, 3), m, f, 0, 11, 0); const f2 = new THREE.Group(); f2.position.set(0, 23, 0); f.add(f2); add(RB(9, 20, 10, 3), m, f2, 0, 9, 0); add(new THREE.ConeGeometry(4, 9, 6), nail, f2, 0, 22, 1); return { f, f2 }; });
  const th = new THREE.Group(); th.position.set(-27 * side, -4, 2); g.add(th); add(RB(11, 26, 11, 3), m, th, 0, 12, 0); th.rotation.z = 0.7 * side;
  g.userData.curl = (k) => fingers.forEach(({ f, f2 }, i) => { f.rotation.x = 0.5 * k + i * 0.03; f2.rotation.x = 0.9 * k; });
  return g;
}
export function makeCreature() {
  const g = new THREE.Group(), m = std('#1b1422', 0.85, { fog: false, emissive: '#2b0f44', emissiveIntensity: 0.4 }), eyeM = new THREE.MeshBasicMaterial({ color: '#e070ff', toneMapped: false, fog: false });
  const head = new THREE.Group(); g.add(head); add(RB(180, 150, 120, 22, 3), m, head, 0, 0, 0);
  for (const s of [-1, 1]) { const h = add(new THREE.ConeGeometry(16, 90, 6), m, head, s * 66, 100, -10); h.rotation.z = -s * 0.45; add(RB(52, 18, 6, 4), eyeM, head, s * 42, 14, 61); const e = glow('#d060ff', 0.9); e.scale.set(110, 60, 1); e.position.set(s * 42, 14, 70); head.add(e); }
  const mouth = add(RB(110, 8, 6, 3), eyeM, head, 0, -40, 61); for (let i = -4; i <= 4; i++) add(new THREE.ConeGeometry(4, 14, 4), std('#e9e4f2', 0.4, { fog: false }), head, i * 12, -33, 62).rotation.x = Math.PI;
  add(RB(420, 200, 160, 30, 3), m, g, 0, -170, -30);
  g.userData.head = head; g.userData.mouth = mouth; return g;
}

// ---------- the Earth (space shot) ----------
export function makeEarth(r = 12) {
  const tex = ctex(1024, 512, (g, w, h) => { g.fillStyle = '#1c5fb8'; g.fillRect(0, 0, w, h); const rr = rng(8); g.fillStyle = '#3f9a45';
    for (let i = 0; i < 18; i++) { const x = rr() * w, y = h * (0.2 + rr() * 0.6); g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, s = 40 + rr() * 90; g.lineTo(x + Math.cos(a) * s * 1.4, y + Math.sin(a) * s * 0.8); } g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rr() * w, rr() * h, 40 + rr() * 80, 8 + rr() * 12, rr() * 0.4, 0, 7); g.fill(); }
    g.fillStyle = '#f2f6ff'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); });
  const e = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), std('#ffffff', 0.8, { map: tex, fog: false })); const atm = glow('#6fb6ff', 0.5); atm.scale.setScalar(r * 2.7); e.add(atm); return e;
}

// ---------- the observatory ----------
export function makeObservatory() { // outside: a round white building with a dome and a door facing -z
  const g = new THREE.Group(), wall = std('#d9dce2', 0.7), dome = std('#b9c0cb', 0.35, { metalness: 0.4 }), dark = std('#1b1f27', 0.8);
  add(new THREE.CylinderGeometry(9, 9.4, 7, 40), wall, g, 0, 3.5, 0); const d = add(new THREE.SphereGeometry(9.1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), dome, g, 0, 7, 0);
  add(RB(2.2, 10, 0.4, 0.1), dark, g, 0, 11, -8.2).rotation.x = -0.45; add(RB(3.4, 5.4, 1, 0.1), std('#5b4636', 0.7), g, 0, 2.7, -9.0); add(RB(4.4, 0.5, 1.6, 0.1), wall, g, 0, 5.6, -9.2);
  for (const s of [-1, 1]) { const win = add(RB(1.6, 1.6, 0.4, 0.1), new THREE.MeshBasicMaterial({ color: '#2a3342' }), g, s * 5.2, 4.4, -7.6); win.rotation.y = s * 0.6; }
  return g;
}
export function makeObsInterior(scene) { // inside: dark, dusty, a big old telescope under the dome slit, a desk with the recorder
  const R = 13, wall = std('#5a6070', 0.9, { side: THREE.BackSide }), floor = std('#4b4038', 0.95);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(R, 48), floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  add(new THREE.CylinderGeometry(R, R, 8, 48, 1, true), wall, scene, 0, 4, 0); add(new THREE.SphereGeometry(R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), std('#3f4552', 0.8, { side: THREE.BackSide }), scene, 0, 8, 0);
  const tel = new THREE.Group(); tel.position.set(-1, 0, -2); scene.add(tel); const metal = std('#6b7a8c', 0.4, { metalness: 0.6 }), white = std('#c9ccd2', 0.5);
  add(new THREE.CylinderGeometry(1.4, 2.2, 4, 16), metal, tel, 0, 2, 0); const tube = new THREE.Group(); tube.position.y = 4.6; tube.rotation.x = -0.75; tel.add(tube);
  add(new THREE.CylinderGeometry(1.5, 1.5, 11, 24), white, tube, 0, 2.5, 0).rotation.set(0, 0, 0); add(new THREE.CylinderGeometry(1.7, 1.7, 1.2, 24), metal, tube, 0, 8.2, 0);
  const desk = new THREE.Group(); desk.position.set(6.5, 0, 4.5); desk.rotation.y = -2.3; scene.add(desk); const wood = std('#5d4334', 0.8);
  add(RB(5, 0.3, 2.4, 0.05), wood, desk, 0, 2.6, 0); for (const x of [-2.2, 2.2]) for (const z of [-1, 1]) add(RB(0.25, 2.5, 0.25, 0.04), wood, desk, x, 1.25, z);
  add(RB(1.2, 1.6, 0.3, 0.05), std('#c9b48a', 0.9), desk, -1.6, 2.85, -0.4).rotation.set(-1.45, 0, 0.3); // papers
  const r = rng(3); for (let i = 0; i < 6; i++) { const a = r() * 6.28, rr = 9 + r() * 2.5; add(RB(2 + r() * 1.5, 1.5 + r() * 1.5, 2 + r(), 0.08), std('#6d5a45', 0.9), scene, Math.sin(a) * rr, 1, Math.cos(a) * rr).rotation.y = r() * 3; }
  // dust in the moonbeam
  const dust = []; for (let i = 0; i < 40; i++) { const s = glow('#c9d6ff', 0.4); s.scale.setScalar(0.12 + r() * 0.12); s.userData.p = v3((r() - 0.5) * 6, 1 + r() * 9, (r() - 0.5) * 6); scene.add(s); dust.push(s); }
  const beam = new THREE.SpotLight('#9fb4ff', 6, 40, 0.38, 0.6, 0); beam.position.set(-2, 16, -6); beam.target.position.set(1, 0, 2); scene.add(beam, beam.target);
  scene.add(new THREE.HemisphereLight('#7686c0', '#2e2924', 1.7));
  return { desk, tick: (t) => dust.forEach((s, i) => s.position.copy(s.userData.p).add(v3(Math.sin(t * 0.3 + i) * 0.5, Math.sin(t * 0.2 + i * 2) * 0.3, Math.cos(t * 0.25 + i) * 0.5))) };
}

// ---------- the recorder and what it shows ----------
export function makeRecorder() {
  const g = new THREE.Group(), body = std('#3a3d44', 0.6), trim = std('#1e2025', 0.5);
  add(RB(1.9, 1.35, 0.6, 0.1), body, g, 0, 0, 0); add(RB(1.95, 0.25, 0.65, 0.06), trim, g, 0, -0.62, 0);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 16), trim, g, 0.62, 0.47, -0.35).rotation.x = Math.PI / 2;
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const ctx = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.12), new THREE.MeshBasicMaterial({ map: tex, color: '#cfcfcf', toneMapped: false })); scr.position.set(0, 0.02, 0.31); g.add(scr);
  const red = add(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), g, 0.82, 0.55, 0.31);
  const light = new THREE.PointLight('#9fc0ff', 0, 6, 1); light.position.set(0, 0, 1.2); g.add(light);
  g.userData = { ctx, tex, red, light, scr }; return g;
}
// the astronaut's log: a blocky astronaut in a helmet, crying, with tape noise
export function drawLog(g, t, { on = 1, talk = false, cry = 1 } = {}) {
  const W = 640, H = 480; g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); if (on <= 0) return;
  g.save(); g.globalAlpha = on;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a3140'); bg.addColorStop(1, '#151a24'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3c4556'; for (let i = 0; i < 6; i++) g.fillRect(30 + i * 100, 40, 60, 26); g.fillStyle = '#7fe08a'; for (let i = 0; i < 6; i++) if (Math.sin(t * 3 + i * 2) > 0) g.fillRect(40 + i * 100, 48, 10, 10);
  const sway = Math.sin(t * 1.3) * 4; g.translate(sway, 0);
  // suit and helmet
  g.fillStyle = '#e8e8ea'; g.fillRect(150, 330, 340, 160); g.fillStyle = '#c8303a'; g.fillRect(200, 370, 60, 36); g.fillStyle = '#2e5aa8'; g.fillRect(380, 370, 60, 36);
  g.fillStyle = '#f2f2f4'; g.beginPath(); g.roundRect(170, 70, 300, 290, 70); g.fill(); g.strokeStyle = '#a9adb5'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#e8b98f'; g.beginPath(); g.roundRect(215, 125, 210, 190, 30); g.fill(); // face
  g.fillStyle = 'rgba(210,170,60,0.35)'; g.beginPath(); g.roundRect(205, 95, 230, 70, 30); g.fill(); // visor up
  // eyes (sad), brows, tears, mouth
  g.fillStyle = '#1a1a1a'; for (const x of [275, 365]) { g.beginPath(); g.ellipse(x, 205, 13, 17, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(250, 178); g.lineTo(292, 168); g.moveTo(390, 178); g.lineTo(348, 168); g.stroke();
  g.fillStyle = 'rgba(120,190,255,0.9)'; for (const x of [272, 368]) for (let k = 0; k < 3; k++) { const y = 225 + ((t * 70 + k * 30 + x) % 90); g.beginPath(); g.ellipse(x, y, 6, 9, 0, 0, 7); g.fill(); }
  const mo = talk ? 6 + Math.abs(Math.sin(t * 15)) * 14 : 4; g.fillStyle = '#3a1616'; g.beginPath(); g.ellipse(320, 275, 26, mo, 0, 0, Math.PI, cry > 0 ? true : false); g.fill();
  g.restore();
  // tape noise, scanlines, REC
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
  const band = (t * 120) % (H + 80) - 40; g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, band, W, 30);
  const r = rng(Math.floor(t * 24)); g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 80; i++) g.fillRect(r() * W, r() * H, 2, 2);
  g.fillStyle = '#ff3b3b'; if (Math.sin(t * 5) > 0) { g.beginPath(); g.arc(40, 438, 11, 0, 7); g.fill(); } g.font = F('bold', 30); g.fillText('PLAY', 60, 449);
  g.fillStyle = '#ffffff'; g.font = F('bold', 28); g.fillText('LUNAR LOG 07 — FINAL', 330, 449);
}
