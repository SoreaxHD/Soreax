// Episode 10: Ouroboros, part 3 (the lost god). Times are seconds of the unsped voice (audio/sections.json); SPEED in
// main.js turns them into video time. Three worlds, each a pure function of time:
//   world3: the cave city right after part 2 (king, wings, kneeling father, LoopKid without his cap), then the sphere of
//           darkness, the serpent's voice, LoopKid's memories, halo and smile, and the golden prison around the king;
//   worldF: a thousand years ago, in sepia: two giant brothers over the kingdom, one with darkness in his hand, the
//           other pouring his light into a ring that becomes Ouroboros, then fading into the town to be reborn;
//   worldO: outside: the serpent around the kingdom opens its eye, lets go of its tail and rears up, glowing.
import { THREE, clamp, lerp, ease, v3, makeChar, rng, ALL_CHARS } from './lib.js';
import { buildCavern, buildKingdom, serpentBody, serpentSkin, serpentAt, makeSerpentHead, addCrown, addBeard, addStubble, addCape, makeScepter, makeBlockCrowd, crowdPerson } from './world.js';
import { makePortal, makeMural, makeWings, makeCracks } from './part2.js';
import { makeDarkOrb, makeHalo, makeSmile, makeRipples, makeLightCoil, makeNeck, makeStream } from './part3.js';

export const W = 1080, H = 1920;

// sentence times (unsped s) from audio/sections.json; "In this Town..." and "Master..." merged into the next sentence
const S = [[0.05, 6.73], [7.47, 8.91], [9.67, 11.43], [11.85, 14.17], [15.13, 18.65], [19.13, 21.45], [21.93, 26.89], [27.57, 29.57], [30.05, 34.93], [35.61, 36.89], [37.35, 41.59], [42.11, 43.43],
  [43.95, 47.11], [47.79, 50.67], [51.15, 54.83], [55.41, 57.17], [57.79, 60.39], [61.12, 62.11], [62.73, 63.55], [64.23, 69.27], [69.85, 71.85], [72.23, 75.99], [76.66, 79.87], [80.5, 83.17]];
export const DURATION = 85.29;
const B = (i) => (i === 0 ? 0 : S[i][0] - 0.12);
const mid = (i) => (S[i][0] + S[i][1]) / 2;

// ---------- cast ----------
const LK_BARE = { model: { hide: ['Cap', 'Goggle', 'Katana'] }, skin: '#f7b96b', hairStyle: 'none', expr: 'neutral' };
const KING = { model: 'auto', shirt: '#8e1b1b', pattern: 'buttons', accent: '#f1c232', pants: '#3e2723', jeans: false, shoes: '#2b1d14', hair: '#e8e0d0', hairStyle: 'dad', skin: '#f0c29b', expr: 'smirk', scale: 1.1 };
const DAD = { model: 'auto', shirt: '#6f6252', pattern: 'buttons', accent: '#a89a85', pants: '#4e3d30', jeans: false, shoes: '#3e2c22', hair: '#161616', hairStyle: 'spiky', skin: '#f6d2b0', expr: 'worried', scale: 1.12 };

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const bump = (a, m, b, x) => (x < m ? sstep(a, m, x) : 1 - sstep(m, b, x));
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 3000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.rotateZ(Math.sin(t * 47) * amt * 0.05); c.updateMatrixWorld(); }
function ch(o, x, y, z, ry, parent) { const c = makeChar({ ...o }); c.root.position.set(x, y, z); c.root.rotation.y = ry; parent.add(c.root); return c; }
const matsOf = (c, f) => c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) f(m); });
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const talking = (t, i) => t >= S[i][0] && t <= S[i][1] && Math.sin(t * 23) > -0.25;
const wpos = (o, x = 0, y = 0, z = 0) => o.localToWorld(v3(x, y, z));
// LoopKid without his cap: the model with a full black block haircut, a talking mouth, a smile and a halo
function bareLK(x, y, z, ry, parent, scale = 1) {
  const kb = ch({ ...LK_BARE, scale }, x, y, z, ry, parent);
  const donor = makeChar({ model: null, hair: '#17161c', hairStyle: 'short' }); ALL_CHARS.pop(); const hair = donor.head.children.find((c) => c.isGroup); hair.removeFromParent(); kb.headSlot.add(hair); hair.position.set(0, 0, 0);
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x3b1717 })); m.position.set(0, 0.3, 0.63); m.visible = false; kb.headSlot.add(m); kb.mouth = m;
  kb.smile = makeSmile(); kb.headSlot.add(kb.smile); kb.halo = makeHalo(); kb.headSlot.add(kb.halo); kb.halo.userData.set(0);
  kb.talk = (on, t) => { m.visible = on; m.scale.set(0.17, 0.05 + 0.1 * Math.abs(Math.sin(t * 14)), 1); };
  return kb;
}
// golden rings rippling out from LoopKid's head while the serpent speaks to him
function rings(g, t, k) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const f = (t * 0.55 + i / 5) % 1; g.globalAlpha = k * (1 - f) * 0.8; g.strokeStyle = '#ffcf5a'; g.lineWidth = 10 - 6 * f; g.shadowColor = '#ffb300'; g.shadowBlur = 24; g.beginPath(); g.ellipse(W * 0.5, H * 0.42, 220 + f * 620, (220 + f * 620) * 0.92, 0, 0, Math.PI * 2); g.stroke(); } g.restore(); }
// sepia and a vignette for the memories
function sepia(g, a = 1) { g.save(); g.globalAlpha = 0.22 * a; g.fillStyle = '#6b3a0c'; g.fillRect(0, 0, W, H); g.globalAlpha = a; const v = g.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,15,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore(); }

// ---------- places ----------
const LKP = v3(0, 0, -0.5), DADP = v3(-2.7, 0, -3.7), BIG = v3(0, 9.6, -34), MURAL = v3(-31, 0, -4), KEND = v3(0.15, 0, -3.6), ORB = v3(0, 48, -26);
const SMALL = [[0.5, 34], [1.25, 36], [2.05, 33], [2.75, 37], [3.95, 35], [5.3, 34], [5.95, 37]].map(([a, r]) => [Math.cos(a) * r, 0, Math.sin(a) * r, 4])
  .concat([[0.3, 68, 9], [1.0, 68, 9], [1.9, 68, 9], [2.6, 68, 9], [3.5, 68, 9], [4.2, 68, 9], [5.1, 68, 9], [5.8, 68, 9], [0.7, 90, 18], [2.3, 90, 18], [3.2, 90, 18], [4.0, 90, 18], [5.5, 90, 18]].map(([a, r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r, 5]));

// ---------- the timeline (global unsped time t) ----------
const lookDad = (t) => sstep(S[1][0], S[1][0] + 0.8, t) * (1 - sstep(S[9][0] - 0.5, S[9][0], t));
const dadTurn = (t) => sstep(S[1][0] + 0.3, S[2][1], t);
const raise = (t) => sstep(S[11][0] + 0.1, S[11][0] + 1.0, t);
const orbK = (t) => sstep(S[12][0], S[12][0] + 2.2, t) * (1 - sstep(S[23][0] + 0.3, S[23][0] + 2.2, t));
const quake = (t) => bump(S[12][0], S[12][0] + 0.6, S[12][1], t) * 0.7 + bump(S[23][0] - 0.1, S[23][0] + 0.5, S[23][0] + 2.6, t);
const ripple = (t) => bump(S[13][0], S[13][0] + 0.8, S[15][1], t);
const haloK = (t) => sstep(S[16][1] - 0.6, S[17][0] + 0.5, t);
const smileOn = (t) => t > S[17][0] + 0.15;
const kingFall = (t) => sstep(S[20][0] + 0.4, S[20][0] + 1.0, t);
const coilK = (t) => sstep(S[23][0] - 0.2, S[23][0] + 2.2, t), ringK = (t) => sstep(S[23][0] + 1.6, S[23][1] + 0.5, t);
const release = (t) => sstep(S[19][0] + 0.7, S[19][0] + 3.4, t);
const rear = (t) => sstep(S[22][0] - 0.4, S[22][0] + 1.6, t);
const prisonGlow = (t) => sstep(S[22][0], S[22][0] + 1.8, t);

// ---------- world3: the cave ----------
function world3() {
  const scene = new THREE.Scene(); const C = buildCavern(scene); C.spot.intensity = 70; C.beam.material.opacity = 0.02;
  const r = rng(5), per = [];
  for (let k = 0; k < 5; k++) { const rr = 9.5 + k * 2.6, n = Math.floor(rr * 1.7); for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * Math.PI * 2; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (z < -3 && Math.abs(x) < 4.5) continue; if (x < -20) continue; per.push(crowdPerson(r, x, z, Math.atan2(-x, -z), true)); } }
  const resTick = makeBlockCrowd(scene, per, { faces: ['worried', 'scared', 'neutral'] });
  const portals = SMALL.map(([x, y, z, R], i) => { const p = makePortal(R, i + 2); p.position.set(x, y + R + 0.3, z); p.lookAt(0, y + R + 0.3, 0); scene.add(p); return p; });
  const big = makePortal(9, 99); big.position.copy(BIG); scene.add(big);
  // the guards, already arrived
  const gper = []; const gr = rng(31); const GSK = ['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#b67b52'];
  const src = SMALL.filter((p) => p[1] === 0).map((p) => [p[0], p[2], 9]).concat([[BIG.x, BIG.z, 28]]);
  for (const [px, pz, n] of src) { const L = Math.hypot(px, pz), dx = -px / L, dz = -pz / L, bigOne = n > 20; for (let i = 0; i < n; i++) { const row = Math.floor(i / (bigOne ? 4 : 3)); const col = bigOne ? [-3.6, -2.3, 2.3, 3.6][i % 4] / 1.6 : (i % 3) - 1; const sx = -dz, sz = dx;
    const dmax = Math.max(0, L - (pz < -20 ? 27 : 26)) - row * 0.2 + 1.5; gper.push({ x: px + sx * col * 1.6 - dx * row * 1.9 + dx * dmax, y: 0, z: pz + sz * col * 1.6 - dz * row * 1.9 + dz * dmax, ry: Math.atan2(dx, dz), s: 1.02, sh: '#3d4f5c', pa: '#20262b', sk: GSK[(gr() * GSK.length) | 0], hr: '#b9c3c9', fc: 0 }); } }
  const gTick = makeBlockCrowd(scene, gper, { faces: ['angry'] });
  const NG = gper.length; const shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 6), new THREE.MeshStandardMaterial({ color: '#5d4037', roughness: 0.7 }), NG), tip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.3, metalness: 0.5 }), NG);
  scene.add(shaft, tip); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sv = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  gper.forEach((p, i) => { const cs = Math.cos(p.ry), sn = Math.sin(p.ry); const x = p.x + cs * 1.65 * 1.12, z = p.z - sn * 1.65 * 1.12; M.compose(P.set(x, 3.6, z), Q, Sv); shaft.setMatrixAt(i, M); M.compose(P.set(x, 7.4, z), Q, Sv); tip.setMatrixAt(i, M); });
  const mural = makeMural(); mural.position.copy(MURAL); mural.rotation.y = Math.PI / 2; scene.add(mural);
  const ml = new THREE.SpotLight('#ffd9a0', 70, 80, 0.55, 0.6, 1.4); ml.position.set(-12, 22, -4); ml.target.position.set(-31, 12, -4); scene.add(ml, ml.target);
  const ND = 220, grit = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshStandardMaterial({ color: '#6a6170', roughness: 0.9 }), ND); grit.frustumCulled = false; scene.add(grit);
  const gd = Array.from({ length: ND }, () => [(r() - 0.5) * 60, 30 + r() * 40, (r() - 0.5) * 60, r() * 4, 0.5 + r() * 1.5]);
  // the cast
  const kb = bareLK(LKP.x, 0, LKP.z, Math.PI, scene);
  const rip = makeRipples(); rip.position.set(0, 0.6, 0); kb.headSlot.add(rip);
  const d = ch(DAD, DADP.x, 0, DADP.z, 0, scene); addStubble(d);
  const kg = ch(KING, KEND.x, 0, KEND.z, 0, scene); addCrown(kg); addBeard(kg, '#eeeeee', 0.9); addCape(kg, '#b71c1c', '#f5f5f5'); const sc = makeScepter(); kg.armL.add(sc); sc.position.set(0, -1.7, 0.1); sc.rotation.x = Math.PI;
  const wings = makeWings(); kg.root.add(wings);
  const fc = makeCracks(1.1, 1.1); fc.position.set(0, 0.62, 0.66); (kg.headSlot || kg.head).add(fc); const tc = makeCracks(1.9, 1.9); tc.position.set(0, 3, 0.53); (kg.torsoSlot || kg.body).add(tc); const cracks = [fc, tc];
  const handOrb = makeDarkOrb(0.55); kg.armR.add(handOrb); handOrb.position.set(0, -2.5, 0.2);
  const orb = makeDarkOrb(13); orb.position.copy(ORB); scene.add(orb);
  const coil = makeLightCoil({ R: 1.9, H: 8.2, turns: 2.6 }); coil.position.copy(KEND); scene.add(coil);
  const kingAimY = 0, dadToKing = Math.atan2(KEND.x - DADP.x, -30 - DADP.z), dadToLK = Math.atan2(LKP.x - DADP.x, LKP.z - DADP.z);

  const tick = (t) => {
    C.tick(t); portals.forEach((p, i) => p.userData.tick(t, 1)); big.userData.tick(t, 1);
    const q = quake(t), ok = orbK(t);
    C.spot.intensity = 70 - 25 * ok;
    resTick(t, { cheer: Math.max(q, ok * (t < S[13][0] ? 0.6 : 0.15)) * 0.6, look: t > S[12][0] ? ORB : KEND });
    gTick(t, {});
    const gt = Math.max(0, t - S[12][0]); gd.forEach(([x, y0, z, ph, sp], i) => { const y = q > 0.02 ? y0 - ((gt * sp * 12 + ph * 10) % 70) : -50; M.compose(P.set(x, y, z), Q.setFromEuler(new THREE.Euler(t * 3 + ph, t * 2, 0)), Sv.setScalar(0.6 + ph * 0.3)); grit.setMatrixAt(i, M); }); Sv.set(1, 1, 1); grit.instanceMatrix.needsUpdate = true;
    orb.userData.tick(t, ok);
    // LoopKid
    kb.pose(); const tk = talking(t, 2) || talking(t, 18); kb.talk(tk, t); kb.smile.visible = smileOn(t) && !tk; kb.halo.userData.set(haloK(t)); rip.userData.tick(t, ripple(t));
    kb.head.rotation.y = 0.55 * lookDad(t); kb.head.rotation.x = -0.12 * haloK(t);
    // the father: on his knees, turning to his son to tell him
    d.pose(); d.root.rotation.y = lerp(dadToKing, dadToLK, dadTurn(t)); d.body.position.y = -1.75; d.legL.rotation.x = d.legR.rotation.x = 1.45; d.body.rotation.x = 0.18; d.head.rotation.x = 0.1; d.armL.rotation.x = d.armR.rotation.x = -0.3;
    d.expr = talking(t, 3) ? 'talkworried' : t > S[12][0] ? 'scared' : 'worried';
    // the king
    kg.pose(); kg.root.rotation.y = kingAimY; for (const c of cracks) c.material.opacity = 0.85 + 0.15 * Math.sin(t * 9);
    const cl = coilK(t); wings.userData.set(0.55 * (1 - 0.7 * cl), t);
    const up = raise(t) * (1 - sstep(S[19][0], S[19][0] + 1.5, t)); kg.armR.rotation.x = -2.9 * up; kg.armR.rotation.z = -0.15 * up; handOrb.userData.tick(t, sstep(S[11][0] + 0.4, S[11][0] + 1.2, t) * (1 - sstep(S[12][0] + 0.8, S[12][0] + 1.6, t)));
    kg.body.rotation.x = -0.05 * kingFall(t); kg.head.rotation.x = -0.1 * up;
    kg.expr = talking(t, 10) ? (Math.sin(t * 19) > 0 ? 'talk' : 'grin') : t > S[22][0] ? 'scared' : kingFall(t) > 0.5 ? 'shock' : t > S[9][0] ? 'grin' : 'grin';
    coil.userData.set(cl, ringK(t), t);
    return { q };
  };
  return { scene, C, tick, kb, d, kg, orb, coil };
}

// ---------- worldF: a thousand years ago ----------
const GLP = v3(-62, 0, -175), GKP = v3(62, 0, -175);
const ouro = (tf) => sstep(S[6][0] + 0.4, S[6][1] - 0.4, tf);
const fade = (tf) => sstep(S[8][0] + 0.8, S[8][1] - 0.6, tf);
const godOrb = (tf) => sstep(S[5][0] - 0.2, S[5][0] + 1.2, tf);
function worldF() {
  const scene = new THREE.Scene(); buildKingdom(scene, { crowd: false, serpent: false, fog: [500, 1700], size: 160 });
  const body = serpentBody(scene); body.moss.visible = body.tr.visible = body.tk.visible = false; const cnt = body.m.geometry.index.count; body.m.material.emissive = new THREE.Color('#ffb300');
  const head = makeSerpentHead(); scene.add(head);
  // the two brothers, giants over the world
  const L = bareLK(GLP.x, 0, GLP.z, Math.PI / 2 - 0.55, scene, 18);
  const lw = makeWings(7.5); const white = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.7, emissive: '#ffe6b0', emissiveIntensity: 0.25 }); white.userData.keep = true; lw.traverse((o) => { if (o.isMesh) o.material = white; }); L.root.add(lw); lw.userData.set(1, 0);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 63); gr.addColorStop(0, 'rgba(255,240,200,0.9)'); gr.addColorStop(0.5, 'rgba(255,200,90,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; })()), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  aura.position.set(0, 3.5, -0.6); aura.scale.setScalar(4); L.root.add(aura);
  const K = ch({ ...KING, scale: 18 }, GKP.x, 0, GKP.z, -Math.PI / 2 + 0.55, scene); addCrown(K); addBeard(K, '#eeeeee', 0.9); addCape(K, '#b71c1c', '#f5f5f5'); const kw = makeWings(7.5); K.root.add(kw); kw.userData.set(1, 0);
  const korb = makeDarkOrb(1.1); K.armR.add(korb); korb.position.set(0, -3.4, 0.2);
  const stream = makeStream(); scene.add(stream); const fall = makeStream(400); scene.add(fall);
  const lmats = []; matsOf(L, (m) => lmats.push(m)); lw.traverse((o) => { if (o.isMesh) lmats.push(o.material); });
  const ringAt = (s) => { const a = serpentAt(s * 0.98); return a.p; }, town = (s) => v3(Math.cos(s * 40) * 30 * s, 2, Math.sin(s * 40) * 30 * s);
  const tick = (tf, t, { talk = false } = {}) => {
    const g = ouro(tf), fd = fade(tf);
    body.m.geometry.setDrawRange(0, Math.floor((g * cnt) / 6) * 6); body.sp.count = Math.floor(g * body.spikes); body.m.material.emissiveIntensity = 0.5 * bump(S[6][0], S[6][0] + 1, S[6][1] + 1.5, tf) + 0.05;
    head.visible = g > 0.97; head.scale.setScalar(Math.max(0.01, sstep(0.97, 1, g))); head.userData.set({ eye: 1 });
    L.pose(); L.halo.userData.set(1); L.talk(talk && Math.sin(t * 23) > -0.25, t); L.smile.visible = false; L.armL.rotation.x = L.armR.rotation.x = -1.2 * bump(S[6][0] - 0.3, S[6][0] + 0.6, S[6][1], tf); L.armL.rotation.z = 0.5 * bump(S[6][0] - 0.3, S[6][0] + 0.6, S[6][1], tf); L.armR.rotation.z = -0.5 * bump(S[6][0] - 0.3, S[6][0] + 0.6, S[6][1], tf);
    for (const m of lmats) { m.transparent = fd > 0.001; m.opacity = 1 - fd; m.depthWrite = fd < 0.5; } aura.material.opacity = 0.45 + 0.4 * fd; aura.scale.setScalar(4 + 3 * bump(S[6][0], S[6][0] + 1, S[6][1], tf) + 8 * fd);
    stream.userData.set(t, bump(S[6][0] - 0.2, S[6][0] + 0.6, S[6][1] - 0.2, tf), wpos(L.body, 0, 3.5, 0.6), ringAt);
    fall.userData.set(t, bump(S[8][0] + 0.4, S[8][0] + 1.4, S[8][1], tf), wpos(L.body, 0, 3.5, 0.6), town);
    K.pose(); const ko = godOrb(tf); K.armR.rotation.x = -2.8 * ko; korb.userData.tick(t, ko); K.expr = ko > 0.3 ? 'grin' : 'smirk';
  };
  return { scene, tick, L, K, head };
}

// ---------- worldO: outside ----------
function worldO() {
  const scene = new THREE.Scene(); buildKingdom(scene, { crowd: false, serpent: false, fog: [300, 1100], size: 120 });
  const body = serpentBody(scene); const head = makeSerpentHead(); scene.add(head); const neck = makeNeck(serpentSkin()); scene.add(neck);
  body.m.material.emissive = new THREE.Color('#ffb300'); body.sp.material.emissive = new THREE.Color('#ffb300');
  const base = serpentAt(0).p.clone(), up = v3();
  const tick = (t) => {
    const rl = release(t), rr = rear(t), eye = sstep(S[14][0] + 0.2, S[14][0] + 1.6, t);
    const lift = 26 * rl + 22 * rr; const turn = rr;
    head.userData.set({ eye, lift, pitch: -0.45 * rl + 0.6 * rr, open: 0.95 * bump(S[19][0] + 1.6, S[19][0] + 2.8, S[19][1], t) + 0.25 * rr, yaw: -Math.PI / 2 * 0.75 * turn, breath: Math.sin(t * 1.3) });
    neck.visible = rl > 0.01; neck.userData.set(base, up.copy(base).add(v3(0, lift * 0.75, 0)), head.position.clone().add(v3(0, -1.2, 0)));
    const gl = prisonGlow(t); body.m.material.emissiveIntensity = gl * (0.35 + 0.1 * Math.sin(t * 4)); body.sp.material.emissiveIntensity = gl * 0.8;
  };
  return { scene, tick, head };
}

// ---------- shots ----------
// each: [t0, t1, () => ({ scene, cam, update(lt, t), overlay?(g, lt, t) })]
const cave = (i, f) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const Wd = world3(); const c = camera(f.fov || 45); return { scene: Wd.scene, cam: c, always: true, update(lt, t) { const st = Wd.tick(t); f.cam(c, lt, t, Wd); shake(c, (f.shake || 1) * st.q * 0.35, t); }, overlay: (g, lt, t) => { const rp = ripple(t); if (rp > 0.01 && f.rip) rings(g, t, rp); if (f.overlay) f.overlay(g, lt, t); } }; }];
const past = (i, f) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const Wd = worldF(); const c = camera(f.fov || 45); return { scene: Wd.scene, cam: c, always: true, update(lt, t) { const tf = f.tf ? f.tf(lt, t) : t; Wd.tick(tf, t, { talk: !!f.talk && t >= S[i][0] && t <= S[i][1] }); f.cam(c, lt, t, Wd, tf); }, overlay: (g, lt, t) => { sepia(g); if (f.overlay) f.overlay(g, lt, t); } }; }];
const out = (i, f) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const Wd = worldO(); const c = camera(f.fov || 45); return { scene: Wd.scene, cam: c, always: true, update(lt, t) { Wd.tick(t); f.cam(c, lt, t, Wd); if (f.shake) shake(c, f.shake(t), t); }, overlay: f.overlay }; }];
const LKH = (y = 4.4) => v3(LKP.x, y, LKP.z), KH = (y = 5.6) => v3(KEND.x, y, KEND.z);
const headOf = (c, up = 0.7) => { c.head.updateMatrixWorld(true); return wpos(c.headSlot || c.head, 0, up, 0); };
// the memory montage: quick cuts through the past, each one flashing in
const MONT = [[mid(4), (c, Wd) => camMove(c, 0.5, [0, 40, 260], [0, 55, 230], [0, 70, -120], [0, 70, -120])], [mid(5), (c, Wd) => camAt(c, v3(20, 12, -40), v3(62, 105, -175))],
  [mid(6), (c, Wd) => camAt(c, v3(0, 260, 180), v3(0, 0, -10))], [mid(7), (c, Wd) => { const h = headOf(Wd.L, 0.62); const f = v3(Math.sin(Math.PI / 2 - 0.55), 0, Math.cos(Math.PI / 2 - 0.55)); camAt(c, h.clone().addScaledVector(f, 34).add(v3(0, 2, 0)), h); }],
  [S[8][0] + 1.6, (c, Wd) => camAt(c, v3(-10, 60, -40), v3(-62, 80, -175))]];

export const SHOTS = [
  // 0: "...called LoopKid his little brother": the king's smile over LoopKid's shoulder
  cave(0, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 6.8), [2.3, 5.4, 2.4], [2.0, 5.3, 1.7], [0.15, 5.5, -3.6], [0.15, 5.4, -3.6]), overlay: (g, lt) => fill(g, '#000', 1 - lt / 0.6) }),
  // 1: LoopKid looks at his father
  cave(1, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 2.2), [-1.1, 4.9, -3.3], [-0.95, 4.8, -2.95], [0, 4.4, -0.5], [0, 4.4, -0.5]) }),
  // 2: "What is he talking about?"
  cave(2, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 2.2), [-1.15, 4.55, -2.15], [-1.0, 4.5, -1.9], [0, 4.4, -0.5], [0, 4.4, -0.5]) }),
  // 3: his father finally tells him
  cave(3, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.6), [-1.25, 4.6, -0.15], [-1.3, 4.5, -0.45], [-1.9, 3.2, -2.75], [-1.9, 3.2, -2.75]) }),
  // 4: a thousand years ago, two brothers ruled the world
  past(4, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 4.2), [0, 40, 260], [0, 55, 230], [0, 70, -120], [0, 75, -120]), overlay: (g, lt) => fill(g, '#fff', 1 - lt / 0.5) }),
  // 5: one wanted to destroy humanity
  past(5, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.0), [18, 10, -36], [22, 12, -46], [62, 100, -175], [62, 108, -175]) }),
  // 6: the other poured his divine power into a ring: Ouroboros
  past(6, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 5.6), [-20, 140, 140], [0, 250, 190], [-20, 30, -60], [0, 0, -10]) }),
  // 7: that brother was LoopKid
  past(7, { fov: 34, cam: (c, lt, t, Wd) => { const h = headOf(Wd.L, 0.62); const f = v3(Math.sin(Math.PI / 2 - 0.55), 0, Math.cos(Math.PI / 2 - 0.55)); camAt(c, h.clone().addScaledVector(f, 78 - lt * 8).add(v3(0, 6, 0)), h.clone().add(v3(0, 7, 0))); } }),
  // 8: reborn as a human, every memory erased
  past(8, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 5.4), [-30, 90, -100], [10, 60, 40], [-62, 90, -175], [0, 10, 0]), overlay: (g, lt) => fill(g, '#fff', sstep(3.9, 5.2, lt)) }),
  // 9: the king smiled
  cave(9, { fov: 34, cam: (c, lt) => camMove(c, ease(lt / 1.8), [2.9, 5.6, 1.0], [2.6, 5.5, 0.6], KH(5.4).toArray(), KH(5.4).toArray()), overlay: (g, lt) => fill(g, '#fff', 1 - lt / 0.45) }),
  // 10: "Now that you've entered the serpent, I can finally destroy its heart."
  cave(10, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 4.6), [6.5, 6.0, 1.5], [5.4, 6.2, 0.6], [0.15, 5.8, -3.6], [0.15, 6.0, -3.6]) }),
  // 11: he raises his hand
  cave(11, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 1.9), [3.8, 4.2, 1.8], [3.4, 4.0, 1.4], [0.2, 7.2, -3.6], [0.3, 8.0, -3.6]) }),
  // 12: a massive sphere of darkness above the city
  cave(12, { fov: 56, shake: 1.2, cam: (c, lt) => camMove(c, ease(lt / 3.6), [6, 14, 24], [7, 12, 27], [0, 22, -20], [0, 34, -26]) }),
  // 13: a voice inside his head
  cave(13, { rip: true, fov: 50, cam: (c, lt) => camMove(c, ease(lt / 3.4), [1.4, 4.6, -2.9], [1.0, 4.5, -2.5], [0, 4.5, -0.5], [0, 4.45, -0.5]) }),
  // 14: "Master... may I finally release my tail?"
  out(14, { fov: 34, cam: (c, lt, t, Wd) => { const u = Wd.head.userData.up; const e = wpos(u, -6.1, 5.0, 1.6); camAt(c, wpos(u, -24 + lt * 1.6, 7, 6), e); } }),
  // 15: LoopKid closes his eyes
  cave(15, { rip: true, fov: 36, cam: (c, lt) => camMove(c, ease(lt / 2.2), [1.2, 4.5, -1.8], [1.0, 4.45, -1.65], [0, 4.45, -0.5], [0, 4.45, -0.5]),
    overlay: (g, lt) => { const e = sstep(0.9, 1.9, lt); if (e <= 0) return; g.fillStyle = '#000'; g.fillRect(0, 0, W, H * 0.5 * e); g.fillRect(0, H - H * 0.5 * e, W, H * 0.5 * e); } }),
  // 16: a thousand years of memories return
  past(16, { fov: 42, tf: (lt) => MONT[Math.min(MONT.length - 1, Math.floor(lt / 0.62))][0], cam: (c, lt, t, Wd) => MONT[Math.min(MONT.length - 1, Math.floor(lt / 0.62))][1](c, Wd),
    overlay: (g, lt) => { fill(g, '#000', 1 - lt / 0.25); fill(g, '#fff8e0', Math.max(0, 1 - (lt % 0.62) / 0.22) * 0.85); fill(g, '#fff4d0', sstep(2.6, 3.2, lt)); } }),
  // 17: he smiled
  cave(17, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 1.6), [1.0, 4.55, -2.6], [1.1, 4.7, -2.9], [0, 4.55, -0.5], [0, 4.75, -0.5]), overlay: (g, lt) => fill(g, '#fff4d0', 1 - lt / 0.5) }),
  // 18: "Do it."
  cave(18, { fov: 44, cam: (c, lt) => camMove(c, ease(lt / 1.4), [0.8, 4.15, -2.6], [0.65, 4.2, -2.3], [0, 4.5, -0.5], [0, 4.5, -0.5]) }),
  // 19: outside, Ouroboros lets go of its tail
  out(19, { fov: 50, shake: (t) => bump(S[19][0] + 1.5, S[19][0] + 2.2, S[19][1], t) * 0.8, cam: (c, lt) => camMove(c, ease(lt / 5.6), [-60, 70, 20], [-48, 80, 34], [0, 18, 88], [0, 28, 88]) }),
  // 20: the king's smile disappears
  cave(20, { fov: 34, cam: (c, lt) => camMove(c, ease(lt / 2.6), [2.9, 5.6, 1.0], [2.6, 5.5, 0.5], KH(5.4).toArray(), KH(5.4).toArray()) }),
  // 21: what his brother had told him centuries ago
  past(21, { fov: 40, talk: true, tf: () => mid(5) - 1.6, cam: (c, lt, t, Wd) => { const lh = headOf(Wd.L, 0.62), kh = headOf(Wd.K, 0.62); camAt(c, kh.clone().lerp(lh, 0.18).add(v3(6, 8, 52 - lt * 3)), lh.clone().add(v3(0, -4, 0))); } }),
  // 22: "Ouroboros isn't a wall protecting humanity."
  out(22, { fov: 48, cam: (c, lt) => camMove(c, ease(lt / 4.0), [-6, 4, 23], [-8, 3.6, 16], [4, 30, 88], [5, 44, 88]) }),
  // 23: "It's a prison built specifically for you."
  cave(23, { fov: 44, cam: (c, lt) => camMove(c, ease(lt / 5.2), [4.6, 5.6, 5.0], [9.5, 9.5, 14.5], [0.15, 4.8, -3.6], [0.15, 5.4, -3.6]) }),
];
