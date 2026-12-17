// Episode 14: the moon's health bar. Times are seconds of the unsped voice (audio/sections.json). Three worlds: the
// town at night under the moon (missiles, lasers, the shattering, the creature), the abandoned observatory inside,
// and space (the Earth and the creature). Everything is a pure function of time.
import { THREE, clamp, lerp, ease, v3, makeChar, walk, rng, buildTown, addSun } from './lib.js';
import { skySphere, SKY_NIGHT, randomPerson } from './lib2.js';
import { LKO } from './ninja.js';
import { MOON, MR, makeMoon, makeBar, makeAttack, makeHand, makeCreature, makeEarth, makeObservatory, makeObsInterior, makeRecorder, drawLog, glow, std, add, RB } from './moonlab.js';

export const W = 1080, H = 1920;

const S = [[0.05, 1.41], [1.49, 4.16], [5.17, 6.93], [7.63, 8.99], [9.72, 11.69], [12.72, 14.49], [15.61, 18.69], [19.13, 21.81], [22.49, 25.37], [26.09, 28.18],
  [28.95, 35.04], [35.51, 37.21], [38.01, 39.35], [39.39, 40.99], [41.67, 43.28], [43.65, 44.78], [45.04, 46.26], [46.73, 47.78], [48.04, 49.45], [50.05, 51.27],
  [51.81, 54.09], [54.96, 56.36], [57.33, 58.89], [59.89, 63.01], [63.53, 66.58], [67.35, 69.21], [70.03, 71.99], [72.69, 74.16], [74.53, 76.89], [77.89, 80.38],
  [81.05, 81.85], [81.93, 83.61]];
export const DURATION = 84.9;
const B = (i) => (i === 0 ? 0 : S[i][0] - 0.12);

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 4000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = Math.min(60, c.position.distanceTo(L)); c.updateMatrixWorld(); }
function camAt(c, pos, look, focus) { c.position.copy(pos); c.lookAt(look); c.userData.focus = focus ?? Math.min(60, pos.distanceTo(look)); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.updateMatrixWorld(); }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const vign = (g, a, col = '0,0,0') => { const v = g.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.62); v.addColorStop(0, `rgba(${col},0)`); v.addColorStop(1, `rgba(${col},${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
const wpos = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
function rest(ch) { for (const p of [ch.armL, ch.armR, ch.legL, ch.legR, ch.head, ch.body]) p.rotation.set(0, 0, 0); ch.body.position.set(0, 0, 0); }

// ---------- the story's clock ----------
const T_BAR = S[1][0] + 1.6, T_THROW = S[4][0] + 0.7, T_ROCK = S[5][0] + 0.3;
const T_A = S[15][0] - 0.1, T_B = S[17][0] - 0.1, T_C = S[19][0] - 0.1, T_F = S[21][0], T_LAUNCH = S[20][0] + 0.75;
const T_NUKE = S[7][0] + 1.55, T_EBAR = S[29][0] + 1.0;
const MAXHP = 1e9;
function hp(t) {
  if (t < T_ROCK) return MAXHP; if (t < S[6][0]) return MAXHP - 1;
  if (t < T_A) { const u = clamp((t - S[6][0]) / (S[14][1] - S[6][0])); return Math.max(4, Math.floor((MAXHP - 1) * Math.pow(4 / MAXHP, Math.pow(u, 0.75)))); }
  return t < T_B ? 3 : t < T_C ? 2 : t < T_F ? 1 : 0; }
function dmgAt(t) { for (const [tt, d] of [[T_ROCK, '-1'], [T_A, '-1'], [T_B, '-1'], [T_C, '-1'], [T_F, '-1']]) if (t >= tt && t < tt + 1.3) return [d, 1 - (t - tt) / 1.3];
  if (t > S[6][0] && t < T_A - 1) return ['-' + Math.round(hp(t) * 0.031 + 7).toLocaleString('en-US'), 0.8]; return [null, 0]; }

// the attack plan
const ATTACK = (() => { const r = rng(21), out = [];
  const tgt = () => { const d = v3(r() - 0.5, (r() - 0.5) * 0.9, 0.55 + r() * 0.5).normalize(); return MOON.clone().addScaledVector(d, MR); };
  for (let i = 0; i < 70; i++) { const t0 = S[6][0] - 0.8 + Math.pow(r(), 0.8) * (S[14][0] - 3 - S[6][0]); out.push({ t0, dur: 2.4 + r() * 1.2, from: v3((r() - 0.5) * 360, 0, -40 - r() * 140), to: tgt() }); }
  out.push({ t0: T_NUKE - 3.0, dur: 3.0, from: v3(-120, 0, -90), to: tgt(), big: true });
  for (const [tt, x] of [[T_A, 140], [T_B, -150], [T_C, 90]]) out.push({ t0: tt - 3.0, dur: 3.0, from: v3(x, 0, -110), to: tgt() });
  out.push({ t0: T_LAUNCH, dur: T_F - T_LAUNCH, from: v3(4, 2, -45), to: MOON.clone().add(v3(0, -8, MR - 4)), big: true });
  return out; })();
const LASERS = [[-110, 0, -60, '#ff3b3b'], [130, 0, -80, '#3bff7a'], [-40, 0, -130, '#4aa8ff'], [70, 0, -150, '#ff3b3b'], [-160, 0, -120, '#3bff7a']].map(([x, y, z, color], i) => ({ from: v3(x, y, z), to: MOON.clone().add(v3((i - 2) * 9, (i % 2 ? 1 : -1) * 10, MR - 6)), color, t0: S[7][0] + 0.55 + i * 0.15, t1: S[8][1] - 0.5 + i * 0.2, w: 1.1 }));

// ---------- LoopKid ----------
const holdPose = (ch, k = 1) => { ch.armL.rotation.set(-1.15 * k, 0, 0.42 * k); ch.armR.rotation.set(-1.15 * k, 0, -0.42 * k); };
function placeRec(rec, ch) { const a = wpos(ch.armL, 0, -1.8, 0.35), b = wpos(ch.armR, 0, -1.8, 0.35); rec.position.copy(a.lerp(b, 0.5)).add(v3(0, 0.45, 0)); rec.rotation.set(0, 0, 0); rec.rotation.y = ch.root.rotation.y + Math.PI; rec.rotateX(0.35); }
function lkPose(lk, t, o) {
  rest(lk); lk.root.position.set(...o.p); lk.root.rotation.y = o.ry ?? 0; lk.expr = o.expr || 'worried';
  if (o.mode === 'walk') walk(lk, t, 0.55, 7.5);
  if (o.mode === 'run') { walk(lk, t, 1.0, 12.5); lk.armL.rotation.z = -0.3; lk.armR.rotation.z = 0.3; }
  if (o.mode === 'yell') { const w = Math.sin(t * 9); lk.armL.rotation.set(-2.5 + w * 0.35, 0, -0.35); lk.armR.rotation.set(-2.5 - w * 0.35, 0, 0.35); lk.head.rotation.x = -0.15; lk.body.position.y = Math.abs(Math.sin(t * 9)) * 0.08; }
  if (o.mode === 'hold') holdPose(lk);
  if (o.mode === 'kneel') { const k = o.k ?? 1; lk.body.position.y = -1.55 * k; lk.legL.rotation.x = lk.legR.rotation.x = 1.5 * k; holdPose(lk, o.lift ?? 0.4); if ((o.lift ?? 0.4) < 1) { lk.armL.rotation.x = lerp(-0.25, -1.15, o.lift ?? 0.4); lk.armR.rotation.x = lerp(-0.25, -1.15, o.lift ?? 0.4); } lk.head.rotation.x = o.look ?? -0.35; }
  if (o.head != null) lk.head.rotation.x = o.head;
}

// ---------- the town at night ----------
const LAUNCH = v3(4, 0, -45);
function makeLauncher() { const g = new THREE.Group(), olive = std('#4e5a3a', 0.7), dark = std('#22261c', 0.8); add(RB(4.2, 2.2, 9, 0.2), olive, g, 0, 1.8, 0); add(RB(3.6, 2, 2.6, 0.2), olive, g, 0, 3.6, 3.6);
  for (const x of [-1.7, 1.7]) for (const z of [-3, 0, 3]) add(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 14), dark, g, x, 0.7, z).rotation.z = Math.PI / 2;
  const rack = new THREE.Group(); rack.position.set(0, 3.2, -1.5); rack.rotation.x = -0.9; g.add(rack); for (const x of [-0.8, 0.8]) for (const y of [0, 1.1]) add(new THREE.CylinderGeometry(0.5, 0.5, 6, 12), dark, rack, x, 3, y);
  return g; }
function fireworks(scene, n = 10) { const r = rng(77); const bursts = []; for (let i = 0; i < n; i++) { const p = v3((r() - 0.5) * 90, 30 + r() * 35, -20 - r() * 60), col = ['#ff5a5a', '#ffd23a', '#5aff8a', '#5ab8ff', '#ff7ae0'][i % 5]; const sp = []; for (let k = 0; k < 18; k++) { const s = glow(col, 1); scene.add(s); sp.push(s); } bursts.push({ p, sp, t0: r() * 1.6 }); }
  return (t, t0) => bursts.forEach((b) => { const u = ((t - t0 - b.t0) % 1.8 + 1.8) % 1.8; const on = t > t0 + b.t0; b.sp.forEach((s, k) => { s.visible = on; const a = k / 18 * Math.PI * 2; s.position.copy(b.p).add(v3(Math.cos(a) * u * 14, Math.sin(a) * u * 14 - u * u * 4, 0)); s.scale.setScalar(3.2); s.material.opacity = Math.max(0, 1 - u / 1.5); }); }); }
function town({ people = [], lk = null, kid = false, launcher = false, party = false, rec = false } = {}) {
  const scene = new THREE.Scene(); const sky = skySphere(scene, SKY_NIGHT, 1200); sky.scale.setScalar(2.4); scene.fog = new THREE.Fog('#0b1030', 70, 300);
  buildTown(scene, { night: true }); addSun(scene, { color: '#a9bcff', intensity: 1.5, pos: [10, 90, -140], target: [0, 0, 10], size: 70, hemi: ['#5a6cb8', '#22222c', 1.15] });
  scene.traverse((o) => { if (o.userData.car) o.visible = false; });
  const fillL = new THREE.PointLight('#ffd9a8', 0, 14, 1); scene.add(fillL);
  const moon = makeMoon(scene); const bar = makeBar('THE MOON', 120); bar.position.copy(MOON).add(v3(0, MR + 22, 0)); scene.add(bar);
  const ebar = makeBar('EARTH', 112); ebar.position.set(0, 52, -170); scene.add(ebar);
  const attack = makeAttack(scene, ATTACK, { lasers: LASERS });
  const obs = makeObservatory(); obs.position.set(0, 0, 92); scene.add(obs);
  const hands = [-1, 1].map((s) => { const h = makeHand(s); h.scale.set(-s * 1.25, 1.25, 1.25); h.visible = false; scene.add(h); return h; });
  const cre = makeCreature(); cre.scale.setScalar(1.4); cre.visible = false; scene.add(cre);
  const purple = new THREE.HemisphereLight('#a050ff', '#200a30', 0); scene.add(purple);
  const folk = people.map((o, i) => { const c = makeChar({ ...randomPerson(o.seed || i + 3), model: 'auto' }); scene.add(c.root); return { ...o, c }; });
  const L = lk ? makeChar({ ...LKO }) : null; if (L) scene.add(L.root);
  const R = rec ? makeRecorder() : null; if (R) scene.add(R);
  const K = kid ? makeChar({ ...randomPerson(5), model: 'auto', kid: true, shirt: '#e53935' }) : null; if (K) scene.add(K.root);
  const rock = kid ? add(new THREE.DodecahedronGeometry(0.28, 0), std('#6b665e', 0.9), scene) : null;
  if (launcher) { const l = makeLauncher(); l.position.copy(LAUNCH); l.rotation.y = Math.PI; scene.add(l); }
  const fw = party ? fireworks(scene) : null;
  const tick = (t) => {
    const h = hp(t), [dmg, dmgK] = dmgAt(t);
    moon.userData.tick(t, { crack: t > S[6][0] ? clamp(1 - Math.log10(h + 1) / 9) * 1.1 : 0, shatter: t >= T_F ? T_F : null });
    bar.userData.draw(h, MAXHP, { dmg, dmgK, pop: sstep(T_BAR, T_BAR + 0.35, t) * (1 - sstep(T_F + 0.6, T_F + 1.3, t)) });
    ebar.userData.draw(100, 100, { pop: sstep(T_EBAR, T_EBAR + 0.4, t), fill: 1 });
    attack(t);
    const kh = sstep(S[23][0] + 0.1, S[23][1] - 0.2, t); hands.forEach((hd, i) => { const s = i ? 1 : -1; hd.visible = kh > 0; hd.position.copy(MOON).add(v3(s * (40 + 62 * kh), -40 + 60 * kh, 20)); hd.rotation.set(-0.2, 0, -s * (0.5 - 0.3 * kh)); hd.userData.curl(0.9 - 0.5 * kh); });
    const kc = sstep(S[24][0] - 0.2, S[24][1], t); cre.visible = kc > 0; cre.position.copy(MOON).add(v3(0, lerp(-260, 50, kc), -150)); cre.userData.head.rotation.x = 0.15;
    purple.intensity = 0.9 * sstep(S[23][0], S[23][0] + 1.5, t) + 0.5 * kc;
    for (const f of folk) { const c = f.c; rest(c); c.root.position.set(f.x, 0, f.z); c.root.rotation.y = f.ry ?? Math.PI; c.expr = typeof f.expr === 'function' ? f.expr(t) : f.expr || 'neutral';
      const m = typeof f.mode === 'function' ? f.mode(t) : f.mode; if (m === 'up') c.head.rotation.x = -0.5 - Math.sin(t + f.x) * 0.05;
      if (m === 'cheer') { const j = Math.abs(Math.sin(t * 7 + f.x)); c.body.position.y = j * 0.6; c.armL.rotation.set(-2.8 - j * 0.2, 0, -0.3); c.armR.rotation.set(-2.8 - j * 0.2, 0, 0.3); c.head.rotation.x = -0.3; }
      if (m === 'phone') { c.armR.rotation.set(-2.2, 0, 0.2); c.head.rotation.x = -0.45; }
      if (m === 'point') { c.armR.rotation.set(-2.5, 0, 0); c.head.rotation.x = -0.5; } }
    if (R) { drawLog(R.userData.ctx, t, { on: 1, talk: ((t > S[27][0] && t < S[27][1]) || (t > S[28][0] && t < S[28][1])) && Math.sin(t * 17) > -0.4 }); R.userData.tex.needsUpdate = true; R.userData.light.intensity = 3; }
    if (L) { lkPose(L, t, lk(t)); if (R) placeRec(R, L); fillL.position.copy(L.root.position).add(v3(2.5, 6, 4)); fillL.intensity = 4; }
    if (K) { rest(K); K.root.position.set(0.6, 0, 14); fillL.position.set(2.5, 5, 18); fillL.intensity = 4; K.root.rotation.y = Math.PI; K.expr = t > T_ROCK - 0.3 ? 'happy' : 'smirk'; const w = sstep(T_THROW - 0.6, T_THROW - 0.1, t), th = sstep(T_THROW - 0.1, T_THROW + 0.1, t); K.armR.rotation.x = lerp(lerp(0, 1.2, w), -2.7, th); K.head.rotation.x = -0.35;
      const hand = wpos(K.armR, 0, -1.7, 0.3); const u = clamp((t - T_THROW) / 2.4); rock.position.copy(t < T_THROW ? hand : hand.lerp(MOON.clone().add(v3(0, MR + 22, 0)), 1 - Math.pow(1 - u, 2.2))); rock.visible = u < 0.98; rock.rotation.set(t * 7, t * 5, 0); }
    if (fw) fw(t, S[22][0] - 0.4);
  };
  return { scene, tick, lk: L, rec: R, moon, bar, ebar };
}

// ---------- the observatory inside ----------
const DOOR = v3(-1.5, 0, -11.5), SPOT = v3(4.55, 0, 2.76), SPOT_RY = 0.84;
function inside() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05060a'); const O = makeObsInterior(scene);
  const L = makeChar({ ...LKO }); scene.add(L.root); const R = makeRecorder(); scene.add(R);
  const torch = new THREE.SpotLight('#fff3d6', 90, 40, 0.42, 0.5, 1.4); scene.add(torch, torch.target);
  const PICK = S[10][0] + 4.3, PLAY = S[10][1] - 0.8;
  const tick = (t) => { O.tick(t);
    const w1 = S[10][0] + 2.7, u = clamp((t - (S[10][0] - 0.3)) / (w1 - S[10][0] + 0.3));
    if (t < w1) { lkPose(L, t, { p: DOOR.clone().lerp(SPOT, u).toArray(), ry: Math.atan2(SPOT.x - DOOR.x, SPOT.z - DOOR.z), mode: 'walk', expr: 'worried' }); }
    else { lkPose(L, t, { p: SPOT.toArray(), ry: lerp(Math.atan2(SPOT.x - DOOR.x, SPOT.z - DOOR.z), SPOT_RY, sstep(w1, w1 + 0.4, t)), mode: t > PICK ? 'hold' : 'stand', expr: t > PLAY + 0.5 ? 'worried' : 'shock', head: t > PICK ? 0.25 : 0.2 });
      if (t < PICK) { L.armR.rotation.set(-0.9 * sstep(PICK - 1.0, PICK - 0.3, t) - 0.5, 0, -0.2); } }
    // the flashlight in his right hand, the recorder on the desk then in his hands
    const hand = wpos(L.armR, 0, -1.8, 0.35); torch.position.copy(hand); const fwd = v3(Math.sin(L.root.rotation.y), -0.35, Math.cos(L.root.rotation.y));
    torch.target.position.copy(hand).addScaledVector(fwd, 6).add(v3(Math.sin(t * 1.3) * 1.5, 0, 0)); torch.intensity = t > PLAY + 0.4 ? 0 : 90;
    if (t < PICK) { O.desk.updateMatrixWorld(true); R.position.copy(O.desk.localToWorld(v3(0.6, 3.45, 0.2))); R.rotation.set(0, O.desk.rotation.y + Math.PI, 0); R.rotateX(-0.25); } else placeRec(R, L);
    const on = sstep(PLAY, PLAY + 0.25, t); drawLog(R.userData.ctx, t, { on, talk: (t > S[12][0] && t < S[13][1]) && Math.sin(t * 17) > -0.4 }); R.userData.tex.needsUpdate = true; R.userData.light.intensity = 3 * on;
  };
  return { scene, tick, lk: L, rec: R, desk: O.desk };
}

// ---------- space ----------
function space() {
  const scene = new THREE.Scene(); const sky = skySphere(scene, [[0, '#000006'], [0.5, '#03041a'], [1, '#000006']], 1600); sky.scale.setScalar(2.4);
  const earth = makeEarth(12); earth.position.set(0, -4, 0); scene.add(earth);
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(60, 30, 40); scene.add(sun); scene.add(new THREE.AmbientLight('#556', 0.35));
  const cre = makeCreature(); cre.scale.setScalar(1.7); cre.position.set(0, 20, -620); scene.add(cre);
  const hands = [-1, 1].map((s) => { const h = makeHand(s); h.scale.set(-s * 1.6, 1.6, 1.6); h.position.set(s * 230, -60, -540); h.rotation.set(-0.3, 0, -s * 0.5); scene.add(h); return h; });
  const r = rng(12), rocks = []; for (let i = 0; i < 40; i++) { const m = add(new THREE.IcosahedronGeometry(2 + r() * 6, 0), std('#8c8980', 1, { fog: false }), scene, (r() - 0.5) * 300, (r() - 0.5) * 200 + 20, -200 - r() * 120); m.userData.s = v3(r(), r(), r()); rocks.push(m); }
  const glowE = glow('#b45cff', 0.4); glowE.scale.setScalar(500); glowE.position.set(0, 30, -660); glowE.scale.setScalar(800); scene.add(glowE);
  const tick = (t) => { earth.rotation.y = t * 0.05; const k = sstep(S[24][0] - 0.4, S[24][0] + 1.6, t); cre.position.y = lerp(-200, 60, k); hands.forEach((h, i) => { h.position.y = lerp(-140, -20, k); h.userData.curl(0.3); }); rocks.forEach((m, i) => m.rotation.set(t * m.userData.s.x, t * m.userData.s.y, 0)); };
  return { scene, tick };
}

// ---------- the shots ----------
const shot = (t0, t1, f) => [t0, t1, () => { const Wd = f.inside ? inside() : f.space ? space() : town(f.town || {}); const c = camera(f.fov || 45);
  return { scene: Wd.scene, cam: c, always: true, filter: f.filter, update(lt, t) { Wd.tick(t); f.cam(c, lt, t, Wd); if (f.shake) shake(c, f.shake(lt, t), t); }, overlay: f.overlay }; }];
const at = (i, f) => shot(B(i), i + 1 < S.length ? B(i + 1) : DURATION, f);
const BARC = MOON.clone().add(v3(0, MR + 22, 0));
const barShot = (i, extra = {}) => at(i, { fov: 66, ...extra, cam: (c, lt) => camAt(c, BARC.clone().add(v3(0, -48, 172 - lt * 3)), BARC.clone().add(v3(0, -26, 0)), 300) });
const recCam = (d0, d1, dur) => (c, lt, t, Wd) => { const R = Wd.rec; if (Wd.lk) Wd.lk.root.visible = false; R.updateMatrixWorld(true); const u = ease(lt / dur); camAt(c, R.localToWorld(v3(0, 0.05, lerp(d0, d1, u))), R.localToWorld(v3(0, 0.02, 0))); };
const STREET = (n, z0 = 18, seed = 50, extra = {}) => Array.from({ length: n }, (_, i) => ({ seed: seed + i, x: ((i * 7) % 9 - 4) * 1.6 + (i % 2) * 0.5, z: z0 + Math.floor(i / 3) * 2.6 + (i % 3) * 0.7, ry: Math.PI + ((i * 5) % 7 - 3) * 0.08, ...extra }));
const LKT = (o) => (t) => o; // a fixed LoopKid placement

export const SHOTS = [
  // 0: In this Town...
  at(0, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 1.5), [0, 3.2, 44], [0, 3.6, 41], [0, 50, -200], [0, 62, -220]) }),
  // 1: a giant health bar suddenly appeared above the moon
  at(1, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.6), [0, 3.6, 41], [0, 3.8, 38], [0, 62, -220], [0, 105, -250]) }),
  // 2: One billion HP.
  barShot(2),
  // 3: nobody knew what it meant
  at(3, { fov: 44, town: { people: STREET(9, 18, 60, { mode: 'up', expr: 'confused' }) }, cam: (c, lt) => camMove(c, ease(lt / 1.6), [1.5, 2.4, 9], [1.2, 2.5, 10], [0, 5.2, 24], [0, 5.4, 24]) }),
  // 4: until a kid threw a rock into the sky
  at(4, { fov: 50, town: { kid: true }, cam: (c, lt) => camMove(c, ease(lt / 2.2), [2.2, 2.2, 20], [2.0, 2.4, 19.5], [0.2, 7, -10], [0, 40, -120]) }),
  // 5: the health bar dropped by one
  barShot(5),
  // 6: within hours, every country on Earth started attacking the moon
  at(6, { fov: 56, cam: (c, lt) => camMove(c, ease(lt / 3.3), [0, 16, 76], [0, 18, 70], [0, 46, -150], [0, 56, -170]) }),
  // 7: missiles, lasers, even nuclear weapons
  at(7, { fov: 34, shake: (lt, t) => (t > T_NUKE && t < T_NUKE + 0.8 ? 0.4 * (1 - (t - T_NUKE) / 0.8) : 0.04), cam: (c, lt) => camAt(c, v3(0, 4, 24 - lt), MOON.clone().add(v3(0, 4, 0)), 300), overlay: (g, lt, t) => fill(g, '#fff', t > T_NUKE ? 0.75 * (1 - (t - T_NUKE) / 0.5) : 0) }),
  // 8: everyone wanted to know what would happen when it reached zero
  at(8, { fov: 50, town: { people: STREET(12, 18, 70, { mode: (t) => 'up', expr: 'shock' }).map((p, i) => ({ ...p, mode: i % 4 === 1 ? 'phone' : 'up' })) }, cam: (c, lt) => camMove(c, ease(lt / 3.0), [3.0, 3.2, 42], [2.6, 3.4, 40], [0, 40, -150], [0, 46, -170]) }),
  // 9: everyone except LoopKid
  at(9, { fov: 46, town: { people: STREET(12, 14, 80, { mode: 'up', expr: 'shock' }), lk: (t) => ({ p: [0.3, 0, 28 + (t - S[9][0]) * 2.2], ry: 0, mode: 'walk', expr: 'worried' }) },
    cam: (c, lt) => camMove(c, ease(lt / 2.2), [1.8, 4.0, 47], [1.5, 4.2, 44], [0, 7, 18], [0, 9, 18]) }),
  // 10: while searching through an abandoned observatory, he discovered a recording made by the last astronaut...
  at(10, { fov: 48, inside: true, cam: (c, lt) => camMove(c, ease(lt / 6.0), [11, 6.5, -9], [8.2, 5.4, 1.2], [0, 3, -6], [4.6, 3.8, 2.9]), overlay: (g) => vign(g, 0.5) }),
  // 11: the astronaut was crying
  at(11, { fov: 40, inside: true, cam: recCam(3.4, 3.0, 1.8), overlay: (g) => vign(g, 0.5) }),
  // 12: "If you're watching this..."
  at(12, { fov: 34, inside: true, cam: (c, lt) => { const f = v3(Math.sin(SPOT_RY + 0.95), 0, Math.cos(SPOT_RY + 0.95)); camAt(c, SPOT.clone().addScaledVector(f, 3.4 - lt * 0.15).add(v3(0, 4.7, 0)), SPOT.clone().add(v3(0, 4.3, 0))); }, overlay: (g) => vign(g, 0.55) }),
  // 13: "please stop attacking it."
  at(13, { fov: 40, inside: true, cam: recCam(2.9, 2.5, 1.7), overlay: (g) => vign(g, 0.55) }),
  // 14: LoopKid rushed outside
  at(14, { fov: 46, town: { lk: (t) => ({ p: [0.4, 0, 83.5 - Math.max(0, t - S[14][0] + 0.1) * 8.5], ry: Math.PI, mode: 'run', expr: 'scared' }), rec: true },
    cam: (c, lt) => camMove(c, ease(lt / 1.7), [4.5, 3.8, 64], [4.2, 3.6, 66], [0, 4.5, 82], [0, 4.2, 76]) }),
  // 15: Three HP.
  barShot(15),
  // 16: "STOP SHOOTING!"
  at(16, { fov: 40, town: { lk: LKT({ p: [0, 0, 30], ry: Math.PI, mode: 'yell', expr: 'angry' }), people: STREET(5, 38, 90, { ry: Math.PI, mode: 'up', expr: 'happy' }) }, shake: () => 0.03,
    cam: (c, lt) => camMove(c, ease(lt / 1.4), [-1.4, 3.0, 24.2], [-1.2, 3.1, 24.8], [0, 4.7, 30], [0, 4.7, 30]) }),
  // 17: Two HP.
  barShot(17),
  // 18: "YOU'RE MAKING A MISTAKE!"
  at(18, { fov: 48, town: { lk: LKT({ p: [0, 0, 30], ry: Math.PI + 0.2, mode: 'yell', expr: 'angry' }), people: STREET(6, 14, 100, { mode: 'up', expr: 'happy' }) }, shake: () => 0.03,
    cam: (c, lt) => camMove(c, ease(lt / 1.5), [4.2, 3.2, 37], [3.8, 3.3, 36], [0, 30, -130], [0, 34, -140]) }),
  // 19: One HP.
  barShot(19),
  // 20: someone fired the final missile
  at(20, { fov: 46, town: { launcher: true }, shake: (lt, t) => (t > T_LAUNCH && t < T_LAUNCH + 1 ? 0.18 * (1 - (t - T_LAUNCH)) : 0),
    cam: (c, lt, t) => camMove(c, sstep(T_LAUNCH - 0.2, T_LAUNCH + 1.6, t), [-7, 2.4, -26], [-6.5, 2.2, -27], [4, 5, -45], [3, 60, -170]) }),
  // 21: the moon shattered
  at(21, { fov: 38, shake: (lt, t) => (t > T_F ? 0.3 * Math.max(0, 1 - (t - T_F) / 1.2) : 0), cam: (c, lt) => camAt(c, v3(0, 4, 24 + lt * 3), MOON.clone().add(v3(0, 4, 0)), 300), overlay: (g, lt, t) => fill(g, '#fff', t > T_F ? 0.85 * (1 - (t - T_F) / 0.45) : 0) }),
  // 22: millions celebrated
  at(22, { fov: 46, town: { party: true, people: STREET(12, 20, 110, { ry: Math.PI, mode: 'cheer', expr: 'happy' }) }, cam: (c, lt) => camMove(c, ease(lt / 1.7), [2.0, 3.6, 41], [1.8, 3.8, 39.5], [0, 12, 10], [0, 14, 10]) }),
  // 23: until two enormous hands emerged from inside it
  at(23, { fov: 46, town: { people: STREET(6, 22, 120, { mode: 'up', expr: 'shock' }) }, shake: () => 0.06, cam: (c, lt) => camMove(c, ease(lt / 3.2), [0, 3.0, 36], [0, 3.2, 33], [0, 70, -250], [0, 90, -250]) }),
  // 24: followed by a creature larger than Earth itself
  at(24, { fov: 54, space: true, cam: (c, lt) => camMove(c, ease(lt / 3.2), [-38, 26, 118], [-34, 24, 110], [30, 60, -400], [30, 70, -400]) }),
  // 25: LoopKid dropped to his knees
  at(25, { fov: 50, town: { rec: true, lk: (t) => ({ p: [0, 0, 30], ry: Math.PI, mode: 'kneel', k: sstep(S[25][0] + 0.4, S[25][0] + 1.0, t), lift: 0.2, look: -0.4, expr: 'scared' }) },
    cam: (c, lt) => camMove(c, ease(lt / 2.0), [1.0, 3.0, 38.5], [0.9, 2.9, 37.5], [0, 44, -170], [0, 52, -180]) }),
  // 26: the astronaut's recording continued
  at(26, { fov: 44, town: { rec: true, lk: (t) => ({ p: [0, 0, 30], ry: Math.PI, mode: 'kneel', k: 1, lift: sstep(S[26][0], S[26][0] + 0.8, t) * 0.8 + 0.2, look: 0.35, expr: 'scared' }) },
    cam: (c, lt) => camMove(c, ease(lt / 2.0), [-2.4, 2.9, 25.2], [-2.1, 2.8, 25.8], [0, 2.6, 30], [0, 2.6, 30]) }),
  // 27-28: "That wasn't its health bar." "That was the durability of its prison."
  shot(B(27), B(29), { fov: 40, town: { rec: true, lk: () => ({ p: [0, 0, 30], ry: Math.PI, mode: 'kneel', k: 1, lift: 1, look: 0.35, expr: 'scared' }) }, cam: recCam(3.2, 2.3, 4.2), overlay: (g) => vign(g, 0.55) }),
  // 29: a second health bar appeared across the sky
  at(29, { fov: 66, town: { rec: true, lk: () => ({ p: [0, 0, 30], ry: Math.PI, mode: 'kneel', k: 1, lift: 0.3, look: -0.5, expr: 'shock' }) },
    cam: (c, lt) => camMove(c, ease(lt / 2.6), [2.8, 1.4, 44], [2.6, 1.6, 42.5], [0, 52, -170], [0, 58, -170]) }),
  // 30-31: EARTH... one hundred HP.
  shot(B(30), DURATION, { fov: 64, cam: (c, lt) => camAt(c, v3(0, 3, 52 - lt * 1.2), v3(0, 62, -170), 300), overlay: (g, lt) => vign(g, 0.45) }),
];
