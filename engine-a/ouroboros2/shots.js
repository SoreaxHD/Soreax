// Episode 8: Ouroboros, part 2 (the king's secret). Times are seconds of the unsped voice (audio/sections.json);
// SPEED in main.js turns them into video time. One continuous cave world (world2) whose events all run on the global
// time t, so every shot sees the same state: the cap ripped off, the golden eye, the portals, the marching guards, the
// quake, the king stepping out, cracking and growing six wings, the father on his knees.
import { THREE, clamp, lerp, ease, easeOut, v3, makeChar, walk, rng, ALL_CHARS } from './lib.js';
import { randomPerson, addHelmet } from './lib2.js';
import { buildCavern, addCrown, addBeard, addStubble, addCape, makeSpear, makeScepter, makeBlockCrowd, crowdPerson } from './world.js';
import { makeCapProp, makePortal, makeMural, makeWings, makeCracks } from './part2.js';

export const W = 1080, H = 1920;

// ---------- sentence times [start, end] (unsped). Replaced by the real ones from audio/sections.json ----------
// sentence times from audio/sections.json (unsped s); "In this Town" and "Ten years." merged into the shot that follows
const S = [[0.05,5.73],[6.07,9.87],[10.29,12.49],[13.25,16.61],[17.19,18.31],[18.78,20.31],[21.24,24.43],[25.13,27.41],[27.99,29.75],[30.24,32.19],[32.67,35.59],[36.13,40.37],[40.9,43.25],[43.89,45.57],[46.21,48.54],[49.1,53.15],[53.69,55.89],[56.43,59.23],[59.91,63.07],[63.71,65.9],[66.22,68.46],[68.92,72.1],[72.56,75.45],[76.43,77.95]];
export const DURATION = 80.07;
const B = (i) => (i === 0 ? 0 : S[i][0] - 0.12); // shot boundaries: just before each sentence

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };
const LK_BARE = { model: { hide: ['Cap', 'Goggle', 'Katana'] }, skin: '#f7b96b', hairStyle: 'none', expr: 'neutral' };
const KING = { model: 'auto', shirt: '#8e1b1b', pattern: 'buttons', accent: '#f1c232', pants: '#3e2723', jeans: false, shoes: '#2b1d14', hair: '#e8e0d0', hairStyle: 'dad', skin: '#f0c29b', expr: 'smirk', scale: 1.1 };
const DAD = { model: 'auto', shirt: '#6f6252', pattern: 'buttons', accent: '#a89a85', pants: '#4e3d30', jeans: false, shoes: '#3e2c22', hair: '#161616', hairStyle: 'spiky', skin: '#f6d2b0', expr: 'worried', scale: 1.12 };
const OLDC = ['#8d6e63', '#6d4c41', '#a1887f', '#7b8a5a', '#5d6d7e', '#9e7b55', '#b0a087', '#6b5b95', '#8a3b3b', '#4e6e5d'];

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const bump = (a, m, b, x) => (x < m ? sstep(a, m, x) : 1 - sstep(m, b, x));
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 2000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.rotateZ(Math.sin(t * 47) * amt * 0.05); c.updateMatrixWorld(); }
function ch(o, x, y, z, ry, parent) { const c = makeChar({ ...o }); c.root.position.set(x, y, z); c.root.rotation.y = ry; parent.add(c.root); return c; }
const matsOf = (c, f) => c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) f(m); });
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
function goggles(k, v) { matsOf(k, (m) => { if (/Goggle/.test(m.name) && m.emissive) { m.emissive.set('#ff2a1a'); m.emissiveIntensity = v; } }); }
const talking = (t, i) => t >= S[i][0] && t <= S[i][1] && Math.sin(t * 23) > -0.25;

// ---------- places ----------
const LKP = v3(0, 0, -0.5), DADP = v3(-1.7, 0, -3.1), BIG = v3(0, 9.6, -34), MURAL = v3(-31, 0, -4);
const KING0 = v3(0.3, 0, -35), KSTOP = v3(0.35, 0, -19), KEND = v3(0.15, 0, -2.7);
const SMALL = [[0.5, 34], [1.25, 36], [2.05, 33], [2.75, 37], [3.95, 35], [5.3, 34], [5.95, 37]].map(([a, r]) => [Math.cos(a) * r, 0, Math.sin(a) * r, 4])
  .concat([[0.3, 68, 9], [1.0, 68, 9], [1.9, 68, 9], [2.6, 68, 9], [3.5, 68, 9], [4.2, 68, 9], [5.1, 68, 9], [5.8, 68, 9], [0.7, 90, 18], [2.3, 90, 18], [3.2, 90, 18], [4.0, 90, 18], [5.5, 90, 18]].map(([a, r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r, 5]));

// ---------- the timeline (all on the global unsped time t) ----------
const RIP = () => S[2][0] + 0.9;                                             // the cap leaves LoopKid's head
const capOpen = (t) => sstep(S[3][0] + 0.9, S[3][0] + 1.9, t);               // the left lens swings up
const capBlink = (t) => bump(S[4][0], S[4][0] + 0.12, S[4][0] + 0.32, t);     // it blinks
const portalK = (t, i) => sstep(S[6][0] + 0.4 + i * 0.16, S[6][0] + 1.4 + i * 0.16, t);
const bigK = (t) => Math.max(sstep(S[6][0] + 2.4, S[6][0] + 3.6, t) * 0.75, sstep(S[14][0], S[14][1], t));
const marchT0 = () => S[7][0] - 0.3;
const quake = (t) => sstep(S[13][0], S[13][0] + 0.5, t) * (1 - sstep(S[16][0] + 0.6, S[16][1], t) * 0.7) * (1 - sstep(S[19][0], S[19][1], t) * 0.6);
const kingWalk = (t) => sstep(S[16][0] + 0.2, S[16][1] + 0.2, t);
const kingPast = (t) => sstep(S[20][0] - 0.3, S[21][0] + 1.0, t);
const crackK = (t) => sstep(S[17][0] + 0.2, S[17][1] + 0.6, t);
const wingK = (t) => sstep(S[18][0] + 0.15, S[18][1] + 0.3, t);
const kneel = (t) => sstep(S[19][0] + 0.2, S[19][0] + 1.0, t);
const dadFacesKing = (t) => sstep(S[13][0] + 0.2, S[14][0] + 0.6, t);

// ---------- the world ----------
function world2({ lk: withLK = true, dadOn = true, kingOn = true, guardsOn = true } = {}) {
  const scene = new THREE.Scene(); const C = buildCavern(scene); C.spot.intensity = 70; C.beam.material.opacity = 0.02;
  // the residents around LoopKid
  const r = rng(5), per = [];
  for (let k = 0; k < 5; k++) { const rr = 9.5 + k * 2.6, n = Math.floor(rr * 1.7); for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * Math.PI * 2; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (z < -3 && Math.abs(x) < 4.5) continue; if (x < -20) continue; per.push(crowdPerson(r, x, z, Math.atan2(-x, -z), true)); } }
  const resTick = makeBlockCrowd(scene, per, { faces: ['worried', 'scared', 'neutral'] });
  // the portals
  const portals = SMALL.map(([x, y, z, R], i) => { const p = makePortal(R, i + 2); p.position.set(x, y + R + 0.3, z); p.lookAt(0, y + R + 0.3, 0); scene.add(p); return p; });
  const big = makePortal(9, 99); big.position.copy(BIG); scene.add(big);
  // the guards: out of the ground-level portals and the big one, marching towards the plaza
  const gper = []; const gr = rng(31); const GSK = ['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#b67b52'];
  const src = SMALL.filter((p) => p[1] === 0).map((p) => [p[0], p[2], 9]).concat([[BIG.x, BIG.z, 28]]);
  for (const [px, pz, n] of src) { const L = Math.hypot(px, pz), dx = -px / L, dz = -pz / L, bigOne = n > 20; for (let i = 0; i < n; i++) { const row = Math.floor(i / (bigOne ? 4 : 3)); let col = bigOne ? [-3.6, -2.3, 2.3, 3.6][i % 4] / 1.6 : (i % 3) - 1; const sx = -dz, sz = dx;
    gper.push({ x: px + sx * col * 1.6 - dx * row * 1.9, y: 0, z: pz + sz * col * 1.6 - dz * row * 1.9, ry: Math.atan2(dx, dz), s: 1.02, sh: '#3d4f5c', pa: '#20262b', sk: GSK[(gr() * GSK.length) | 0], hr: '#b9c3c9', fc: 0, ph: gr() * 6, sp: 3, lag: row * 0.12, dx, dz, dmax: Math.max(0, L - (pz < -20 ? 27 : 26)) - row * 0.2 + 1.5 }); } }
  const gTick = guardsOn ? makeBlockCrowd(scene, gper, { faces: ['angry'] }) : null;
  // spears on the guards (one instanced shaft + tip)
  const NG = gper.length; const shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 6), new THREE.MeshStandardMaterial({ color: '#5d4037', roughness: 0.7 }), NG), tip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.3, metalness: 0.5 }), NG);
  if (guardsOn) scene.add(shaft, tip); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sv = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  // the mural
  const mural = makeMural(); mural.position.copy(MURAL); mural.rotation.y = Math.PI / 2; scene.add(mural);
  const ml = new THREE.SpotLight('#ffd9a0', 70, 80, 0.55, 0.6, 1.4); ml.position.set(-12, 22, -4); ml.target.position.set(-31, 12, -4); scene.add(ml, ml.target);
  // falling grit when the ground shakes
  const ND = 220, grit = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshStandardMaterial({ color: '#6a6170', roughness: 0.9 }), ND); grit.frustumCulled = false; scene.add(grit);
  const gd = Array.from({ length: ND }, () => [(r() - 0.5) * 60, 30 + r() * 40, (r() - 0.5) * 60, r() * 4, 0.5 + r() * 1.5]);
  // the cast
  const k = withLK ? ch(LK, LKP.x, 0, LKP.z, Math.PI, scene) : null; if (k) matsOf(k, (m) => { if (/Katana/.test(m.name)) m.visible = false; });
  const kb = withLK ? ch(LK_BARE, LKP.x, 0, LKP.z, Math.PI, scene) : null;
  // without the cap the model's hair leaves the top of the head bare: a full black block haircut over it
  if (kb) { const donor = makeChar({ model: null, hair: '#17161c', hairStyle: 'short' }); ALL_CHARS.pop(); const hair = donor.head.children.find((c) => c.isGroup); hair.removeFromParent(); kb.headSlot.add(hair); hair.position.set(0, 0, 0); }
  // the LoopKid model's face is painted on and cannot talk: a dark mouth that opens and closes on his two lines
  const addMouth = (c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x3b1717 })); m.position.set(0, 0.3, 0.63); m.visible = false; c.headSlot.add(m); c.mouth = m; }; if (k) { addMouth(k); addMouth(kb); }
  const d = dadOn ? ch(DAD, DADP.x, 0, DADP.z, Math.atan2(LKP.x - DADP.x, LKP.z - DADP.z), scene) : null; if (d) addStubble(d);
  const cap = makeCapProp(); if (d) { d.armR.add(cap); cap.position.set(0.0, -2.3, 0.2); cap.rotation.set(-Math.PI / 2, 0, Math.PI); cap.scale.setScalar(0.9); }
  let kg = null, wings = null, cracks = [];
  if (kingOn) { kg = ch(KING, KING0.x, 0, KING0.z, 0, scene); addCrown(kg); addBeard(kg, '#eeeeee', 0.9); addCape(kg, '#b71c1c', '#f5f5f5'); const sc = makeScepter(); kg.armL.add(sc); sc.position.set(0, -1.7, 0.1); sc.rotation.x = Math.PI; kg.scepter = sc;
    wings = makeWings(); kg.root.add(wings);
    const fc = makeCracks(1.1, 1.1); fc.position.set(0, 0.62, 0.66); (kg.headSlot || kg.head).add(fc); const tc = makeCracks(1.9, 1.9); tc.position.set(0, 3, 0.53); (kg.torsoSlot || kg.body).add(tc); cracks = [fc, tc]; }
  const red = new THREE.PointLight('#ff3020', 0, 6, 2); scene.add(red);

  const tick = (t) => {
    C.tick(t); portals.forEach((p, i) => p.userData.tick(t, portalK(t, i))); big.userData.tick(t, bigK(t));
    const q = quake(t);
    resTick(t, { cheer: q * 0.55, look: t > S[14][0] - 0.3 ? BIG : null });
    if (gTick) { const T0 = marchT0(); gTick(t, { off: (p, tt) => { const dd = clamp((tt - T0 - p.lag) * 3.2, 0, p.dmax); return [p.dx * dd, p.dz * dd]; } });
      gper.forEach((p, i) => { const dd = clamp((t - T0 - p.lag) * 3.2, 0, p.dmax); const cs = Math.cos(p.ry), sn = Math.sin(p.ry); const x = p.x + p.dx * dd + cs * 1.65 * 1.12, z = p.z + p.dz * dd - sn * 1.65 * 1.12;
        Q.identity(); M.compose(P.set(x, 3.6, z), Q, Sv); shaft.setMatrixAt(i, M); M.compose(P.set(x, 7.4, z), Q, Sv); tip.setMatrixAt(i, M); }); shaft.instanceMatrix.needsUpdate = tip.instanceMatrix.needsUpdate = true; }
    const gt = Math.max(0, t - S[13][0]); gd.forEach(([x, y0, z, ph, sp], i) => { const y = q > 0.01 ? y0 - ((gt * sp * 12 + ph * 10) % 70) : -50; M.compose(P.set(x, y, z), Q.setFromEuler(new THREE.Euler(t * 3 + ph, t * 2, 0)), Sv.setScalar(0.6 + ph * 0.3)); grit.setMatrixAt(i, M); }); Sv.set(1, 1, 1); grit.instanceMatrix.needsUpdate = true;
    // LoopKid: the cap comes off at RIP
    if (k) { const off = t >= RIP(); k.root.visible = !off; kb.root.visible = off; for (const c of [k, kb]) { c.pose(); { const tk = talking(t, 9) || talking(t, 23); c.mouth.visible = tk; c.mouth.scale.set(0.17, 0.05 + 0.1 * Math.abs(Math.sin(t * 14)), 1); } c.expr = talking(t, 9) || talking(t, 23) ? 'talk' : t > S[21][0] ? 'shock' : t > S[13][0] ? 'scared' : t > S[6][0] ? 'worried' : t > S[2][0] ? 'shock' : 'neutral'; c.head.rotation.y = t > S[23][0] - 0.3 ? -0.85 * sstep(S[23][0] - 0.3, S[23][0] + 0.2, t) : t > S[16][0] && t < S[21][0] ? 0.25 * Math.sin(t * 0.7) : 0; } goggles(k, 0.3 + 1.6 * sstep(S[1][0] + 1.5, S[1][1], t)); red.intensity = 0; }
    if (d) { d.pose(); const face = dadFacesKing(t); d.root.rotation.y = lerp(Math.atan2(LKP.x - DADP.x, LKP.z - DADP.z), Math.atan2(KING0.x - DADP.x, KING0.z - DADP.z), face);
      // reach, rip, look at the cap
      const reach = bump(S[2][0] - 0.2, S[2][0] + 0.7, RIP() + 0.5, t), holdUp = sstep(RIP() + 0.2, S[3][0] + 0.4, t) * (1 - sstep(S[4][1], S[5][0] + 0.2, t));
      d.armR.rotation.x = -2.5 * reach - 1.55 * holdUp; d.armR.rotation.z = -0.25 * reach - 0.45 * holdUp; d.head.rotation.x = 0.2 * holdUp;
      cap.visible = t >= RIP(); cap.userData.set({ open: capOpen(t), blink: capBlink(t), look: Math.sin(t * 1.7) * 0.6, glow: 1 });
      // point at the mural
      const pt = bump(S[10][0] - 0.1, S[10][0] + 0.8, S[12][0] + 0.6, t); const aim = Math.atan2(MURAL.x - DADP.x, MURAL.z - DADP.z);
      if (pt > 0) { d.root.rotation.y = lerp(d.root.rotation.y, aim + 0.5, pt); d.armL.rotation.x = -1.5 * pt; d.armL.rotation.z = 0.25 * pt; }
      // knees
      const kn = kneel(t); d.body.position.y = -1.75 * kn; d.legL.rotation.x = d.legR.rotation.x = 1.45 * kn; d.body.rotation.x = 0.18 * kn; d.head.rotation.x += 0.25 * kn; d.armL.rotation.x += -0.3 * kn; d.armR.rotation.x += -0.3 * kn;
      d.expr = t > S[13][0] ? (talking(t, 0) ? 'talkworried' : 'scared') : (talking(t, 5) || talking(t, 12)) ? 'talkworried' : 'worried'; }
    if (kg) { kg.pose(); const w1 = kingWalk(t), w2 = kingPast(t); const p = KING0.clone().lerp(KSTOP, w1).lerp(KEND, w2); kg.root.position.copy(p); kg.root.rotation.y = 0;
      if ((w1 > 0 && w1 < 1) || (w2 > 0 && w2 < 1)) walk(kg, t, 0.5, 5);
      const inside = t < S[16][0] + 0.2; kg.root.visible = t > S[14][0];
      kg.scepter.userData.glow && kg.scepter.userData.glow(0.4 + 0.6 * crackK(t));
      for (const c of cracks) c.material.opacity = crackK(t) * (0.85 + 0.15 * Math.sin(t * 9));
      wings.userData.set(wingK(t) * (1 - 0.45 * kingPast(t)), t);
      const lean = sstep(S[21][0] + 0.6, S[21][1], t); kg.body.rotation.x = 0.06 * lean; kg.head.rotation.x = 0.12 * lean;
      kg.expr = t > S[22][0] && t < S[22][1] ? (Math.sin(t * 20) > 0 ? 'whisper' : 'smirk') : t > S[21][0] + 0.8 ? 'grin' : t > S[15][0] ? 'smirk' : 'neutral'; if (inside) kg.expr = 'smirk'; }
    return { k, kb, d, kg, q, cap };
  };
  return { scene, C, tick, k, kb, d, kg, cap, big };
}
const lkBare = (W2, t) => (t >= RIP() ? W2.kb : W2.k);

// ---------- shots ----------
// each: [t0, t1, () => ({ scene, cam, update(lt, t), overlay?(g, lt, t) })]
const shot = (i, f, opts) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const W2 = world2(opts); const c = camera(f.fov || 45); return { scene: W2.scene, cam: c, update(lt, t) { const st = W2.tick(t); f.cam(c, lt, t, W2, st); shake(c, (f.shake || 1) * quake(t) * 0.35, t); }, overlay: f.overlay ? (g, lt, t) => f.overlay(g, lt, t) : undefined }; }];
const LKH = (y = 5.4) => v3(LKP.x, y, LKP.z), DH = (y = 6.4) => v3(DADP.x, y, DADP.z);

export const SHOTS = [
  // 0: the city of the swallowed, LoopKid among them
  shot(0, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 5.2), [16, 26, 30], [6, 9, 15], [0, 3, -2], [0, 5, -1.5]), overlay: (g, lt) => fill(g, '#000', 1 - lt / 0.6) }),
  // 1: the cap, goggles glowing red
  shot(1, { fov: 34, cam: (c, lt) => camMove(c, ease(lt / 4.6), [1.4, 6.2, -6.4], [0.8, 5.9, -4.6], [0, 5.1, -0.5], [0, 5.0, -0.5]) }),
  // 2: the father rips the cap off
  shot(2, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.2), [4.6, 6.0, -7.8], [4.0, 5.9, -7.0], [-0.8, 5.6, -1.8], [-0.8, 5.6, -1.8]) }),
  // 3: close on the cap in his hand: the lens swings up, the golden eye
  shot(3, { fov: 30, cam: (c, lt, t, W2) => { const cp = W2.cap; camAt(c, cp.localToWorld(v3(0.9 - lt * 0.15, 1.9, 4.6 - lt * 0.4)), cp.localToWorld(v3(-0.1, 1.15, 0.3))); } }),
  // 4: it blinks (extreme close)
  shot(4, { fov: 30, cam: (c, lt, t, W2) => { const cp = W2.cap; camAt(c, cp.localToWorld(v3(-0.2, 2.7, 3.3)), cp.localToWorld(v3(-0.25, 1.3, 0.6))); } }),
  // 5: "He's watching us."
  shot(5, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 1.8), [1.2, 5.6, 0.6], [1.0, 5.6, 0.2], [-1.7, 5.2, -3.1], [-1.7, 5.2, -3.1]) }),
  // 6: golden portals all over the city
  shot(6, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 4.3), [6, 12, 18], [10, 26, 30], [0, 8, -10], [0, 12, -20]) }),
  // 7: hundreds of guards marching out
  shot(7, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.3), [1.4, 2.6, -8], [1.2, 3.0, -10], [0, 6.5, -30], [0, 6.5, -28]) }),
  // 8: LoopKid stares at his father
  shot(8, { fov: 34, cam: (c, lt) => camMove(c, ease(lt / 2.6), [2.8, 5.3, -6.8], [2.4, 5.2, -6.2], [0, 4.8, -0.5], [0, 4.8, -0.5]) }),
  // 9: "Why is the king trying to kill us?"
  shot(9, { fov: 30, cam: (c, lt) => camMove(c, ease(lt / 2.7), [-1.0, 5.2, -4.6], [-0.8, 5.2, -4.2], [0, 4.8, -0.5], [0, 4.8, -0.5]) }),
  // 10: he points at the mural
  shot(10, { fov: 48, cam: (c, lt) => camMove(c, ease(lt / 3.5), [4.6, 6.0, -2.6], [3.4, 6.8, -2.9], [-1.7, 5.0, -3.1], [-31, 11, -4]) }),
  // 11: the mural, panning from the serpent to the crowned creature
  shot(11, { fov: 44, cam: (c, lt) => camMove(c, ease(lt / 3.9), [-4, 13, 4], [-4, 13, -12], [-31, 13.5, 2], [-31, 13.5, -10]) }),
  // 12: "The serpent was never our enemy."
  shot(12, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 2.7), [2.0, 5.6, -0.4], [1.7, 5.6, -0.9], [-1.7, 5.2, -3.1], [-1.7, 5.2, -3.1]) }),
  // 13: the ground shakes
  shot(13, { fov: 52, shake: 1.6, cam: (c, lt) => camMove(c, ease(lt / 2.2), [12, 8, 12], [11, 8.5, 11], [0, 4, -4], [0, 4, -4]) }),
  // 14: a familiar voice: the big portal flares, everyone turns
  shot(14, { fov: 48, cam: (c, lt) => camMove(c, ease(lt / 3.0), [3, 5.2, 8], [3, 6.0, 5], [0, 8, -34], [0, 9, -34]) }),
  // 15: "Ten years..." his shape inside the light
  shot(15, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 4.0), [0.6, 8.5, -10], [0.4, 9.0, -14], [0, 8, -34], [0, 8.5, -34]) }),
  // 16: the king steps through
  shot(16, { fov: 42, cam: (c, lt, t, W2) => { const p = W2.kg.root.position; camAt(c, v3(p.x + 0.6, 7.6, p.z + 7.5 - lt * 0.5), v3(p.x, 5.0, p.z)); } }),
  // 17: his skin cracks
  shot(17, { fov: 34, cam: (c, lt, t, W2) => { const p = W2.kg.root.position; camAt(c, v3(p.x + 0.9, 5.8, p.z + 5.0 - lt * 0.6), v3(p.x, 5.3, p.z)); } }),
  // 18: six black wings
  shot(18, { fov: 50, cam: (c, lt, t, W2) => { const p = W2.kg.root.position; camAt(c, v3(p.x + 5 - lt, 1.6, p.z + 15 + lt * 0.8), v3(p.x, 8.5, p.z)); } }),
  // 19: the father falls to his knees
  shot(19, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 2.8), [-2.8, 3.6, -9.0], [-2.6, 3.2, -8.4], [-1.7, 3.6, -3.1], [-1.7, 2.8, -3.1]) }),
  // 20: the king walks straight past him
  shot(20, { fov: 44, cam: (c, lt, t, W2) => { const p = W2.kg.root.position; camAt(c, v3(-6.5, 5.0, p.z + 4), v3(p.x - 0.8, 4.8, p.z)); } }),
  // 21: he stops in front of LoopKid and smiles
  shot(21, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.6), [2.3, 5.4, 2.4], [2.0, 5.3, 1.7], [0.15, 5.5, -2.7], [0.15, 5.4, -2.7]) }),
  // 22: "I've finally found you, little brother."
  shot(22, { fov: 30, cam: (c, lt) => camMove(c, ease(lt / 3.2), [8.5, 5.4, -1.5], [7.6, 5.3, -1.5], [0.07, 5.4, -1.6], [0.07, 5.3, -1.6]) }),
  // 23: LoopKid: "To be continued..."
  shot(23, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.4), [1.8, 4.5, -1.9], [1.4, 4.45, -1.7], [0, 4.35, -0.5], [0, 4.35, -0.5]) }),
];
