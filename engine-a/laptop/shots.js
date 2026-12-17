// Episode 13: God's laptop. Times are seconds of the unsped voice (audio/sections.json). Two worlds: heaven (God's
// desk with the laptop; the screen is drawn every frame by screen.js) and the town (floating cars, talking pigeons,
// and what came back from DELETED CHARACTERS). Everything is a pure function of time.
import { THREE, clamp, lerp, ease, v3, makeChar, walk, buildTown, makeCar, addSun } from './lib.js';
import { skySphere, SKY_DAY, randomPerson } from './lib2.js';
import { flame } from './world.js';
import { LKO } from './ninja.js';
import { buildHeaven, makeDesk, makeGod, makeTRex, makeDragon, makePigeon, makeBubble, makeBook, add, std, RB } from './godlab.js';
import { drawUI } from './screen.js';

export const W = 1080, H = 1920;

// sentence times (unsped s) from audio/sections.json
const S = [[0.05, 1.49], [1.57, 3.93], [4.61, 6.09], [6.85, 9.52], [9.99, 11.91], [12.59, 15.23], [15.71, 16.51], [16.55, 17.79], [18.5, 20.25], [20.93, 22.37],
  [22.45, 23.33], [23.71, 26.99], [27.77, 31.45], [31.92, 32.81], [32.97, 33.61], [33.73, 34.49], [35.07, 36.91], [37.6, 40.27], [40.97, 44.09], [44.89, 48.09],
  [48.67, 49.79], [50.26, 51.31], [51.39, 52.59], [53.05, 53.93], [54.01, 55.13], [55.55, 56.47], [56.55, 57.75], [58.53, 60.13], [60.57, 62.21], [62.99, 63.87],
  [64.07, 66.27], [67.15, 69.55], [70.02, 71.07], [71.15, 73.31], [73.39, 75.07], [75.82, 78.07]];
export const DURATION = 79.4;
const B = (i) => (i === 0 ? 0 : S[i][0] - 0.12);

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 3000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.updateMatrixWorld(); }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const vign = (g, a, col = '0,0,0') => { const v = g.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.62); v.addColorStop(0, `rgba(${col},0)`); v.addColorStop(1, `rgba(${col},${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
const wpos = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
const ang = (x, z) => Math.atan2(x, z);
function rest(ch) { for (const p of [ch.armL, ch.armR, ch.legL, ch.legR, ch.head, ch.body]) p.rotation.set(0, 0, 0); ch.body.position.set(0, 0, 0); }
// point an arm (its -y axis) at a world point
function aimArm(ch, arm, target) { ch.root.updateMatrixWorld(true); const p = arm.parent.worldToLocal(target.clone()).sub(arm.position).normalize(); const g = Math.asin(clamp(p.x, -1, 1)), cg = Math.max(0.05, Math.cos(g)); arm.rotation.set(Math.atan2(-p.z / cg, -p.y / cg), 0, g); }

// ---------- the laptop screen in world space ----------
const LID = 0.28, SC = v3(0, 4.041, -1.08), SN = v3(0, Math.sin(LID), Math.cos(LID)), SV = v3(0, Math.cos(LID), -Math.sin(LID)), SU = v3(1, 0, 0);
const scr = (px, py) => SC.clone().addScaledVector(SU, (px / 1280 - 0.5) * 2.72).addScaledVector(SV, (0.5 - py / 800) * 1.7);
// a camera square to the screen, d units out, aimed at canvas pixel (px, py)
function insert(c, px, py, d, ox = 0, oy = 0) { const tg = scr(px, py); camAt(c, tg.clone().addScaledVector(SN, d).add(v3(ox, oy, 0)), tg); }

// ---------- heaven ----------
const LKP = v3(0.6, 0, 2.35), GODP = v3(2.8, 0, 4.5), LK_FROM = v3(9, 0, 8);
const LK_IN0 = S[2][0] - 0.55, LK_IN1 = S[2][0] + 1.15;
const TURN0 = S[33][0] + 0.1, TURN1 = S[33][1] - 0.2, RY_END = ang(GODP.x - LKP.x, GODP.z - LKP.z);
const GOD_PATH = [v3(0, 0, 3.0), v3(-5, 0, 1.2), v3(-8, 0, -24)], GOD_GO = S[1][0] + 0.55, GOD_SPEED = 4.6;
const HAND0 = S[31][0] + 0.55, HAND1 = S[31][0] + 1.5;
function lkExpr(t) {
  if (t < S[3][0]) return t < LK_IN1 ? 'smile' : 'happy'; if (t < S[8][0]) return 'happy'; if (t < S[12][0]) return 'grin'; if (t < S[16][0]) return 'smirk'; if (t < S[17][0]) return 'grin';
  if (t < S[19][0]) return 'scared'; if (t < S[29][0]) return 'worried'; if (t < S[33][0]) return 'shock'; if (t < S[35][0] + 0.8) return 'scared'; return 'shy'; }
function godPlace(t) {
  if (t < S[3][0]) { const d = Math.max(0, t - GOD_GO) * GOD_SPEED; const l1 = GOD_PATH[0].distanceTo(GOD_PATH[1]); const a = d < l1 ? GOD_PATH[0] : GOD_PATH[1], b = d < l1 ? GOD_PATH[1] : GOD_PATH[2];
    const u = d < l1 ? d / l1 : Math.min(1, (d - l1) / GOD_PATH[1].distanceTo(GOD_PATH[2])); const ry = t < GOD_GO - 0.3 ? Math.PI : lerp(Math.PI, ang(b.x - a.x, b.z - a.z), sstep(GOD_GO - 0.3, GOD_GO + 0.25, t));
    return { p: a.clone().lerp(b, u), ry, walking: t > GOD_GO, mode: t < GOD_GO ? 'type' : 'walk' }; }
  if (t < S[31][0]) return null;
  return { p: GODP.clone(), ry: ang(LKP.x - GODP.x, LKP.z - GODP.z), mode: t < S[33][0] + 0.6 ? 'hand' : t < S[35][0] - 0.1 ? 'cross' : 'talk' };
}
function heaven({ lk: showLK = true } = {}) {
  const scene = new THREE.Scene(); const Hv = buildHeaven(scene);
  const D = makeDesk(); scene.add(D.group);
  const lk = makeChar({ ...LKO }); scene.add(lk.root);
  const god = makeGod(scene);
  const tick = (t) => {
    drawUI(D.ctx, t, S); D.tex.needsUpdate = true;
    // LoopKid
    rest(lk); lk.root.visible = showLK && t > LK_IN0 - 0.05; lk.expr = (lkExpr(t));
    if (t < LK_IN1) { const u = clamp((t - LK_IN0) / (LK_IN1 - LK_IN0)); lk.root.position.copy(LK_FROM).lerp(LKP, u); lk.root.rotation.y = ang(LKP.x - LK_FROM.x, LKP.z - LK_FROM.z); walk(lk, t, 0.6, 8); }
    else {
      lk.root.position.copy(LKP); const k = sstep(LK_IN1, LK_IN1 + 0.4, t); lk.root.rotation.y = lerp(ang(LKP.x - LK_FROM.x, LKP.z - LK_FROM.z), Math.PI, k);
      const turn = sstep(TURN0 + 0.35, TURN1, t); if (turn > 0) lk.root.rotation.y = lerp(Math.PI, RY_END, turn);
      lk.head.rotation.y = -0.9 * sstep(TURN0, TURN0 + 0.7, t) * (1 - sstep(TURN0 + 0.7, TURN1, t)); if (t > TURN1 - 0.3) lk.head.rotation.x = -0.4 * sstep(TURN1 - 0.3, TURN1 + 0.6, t);
      // hands on the keyboard until he freezes; frantic typing while he panics
      const onKeys = k * (1 - sstep(S[31][0] + 0.6, S[31][0] + 1.1, t)); const fr = t > S[18][0] - 0.2 && t < S[19][0] ? 1 : 0.25;
      lk.armL.rotation.x = -1.15 * onKeys + Math.sin(t * 26) * 0.07 * fr * onKeys; lk.armR.rotation.x = -1.15 * onKeys + Math.sin(t * 26 + 1.7) * 0.07 * fr * onKeys;
      lk.armL.rotation.z = 0.28 * onKeys; lk.armR.rotation.z = -0.28 * onKeys;
      if (t > S[18][0] && t < S[19][0]) lk.body.position.y = Math.abs(Math.sin(t * 13)) * 0.06;
      if (t > S[31][0] + 0.6 && t < TURN0) { lk.body.position.y = -0.05; lk.head.rotation.x = 0.05; }
    }
    // God
    rest(god); const gp = godPlace(t); god.root.visible = !!gp;
    if (gp) { god.root.position.copy(gp.p); god.root.rotation.y = gp.ry;
      if (gp.mode === 'walk') walk(god, t, 0.5, 6.5);
      if (gp.mode === 'type') { god.armL.rotation.x = god.armR.rotation.x = -0.9; god.armL.rotation.z = 0.2; god.armR.rotation.z = -0.2; god.head.rotation.x = 0.25; }
      god.expr = (gp.mode === 'walk' || gp.mode === 'type' ? 'smile' : gp.mode === 'talk' ? 'angry' : 'neutral');
      if (gp.mode === 'hand') { const sh = wpos(lk.armL, 0, 0.35, 0); const k = sstep(HAND0, HAND1, t); const rest0 = god.root.localToWorld(v3(2.2, 1.5, 0.3)); aimArm(god, god.armL, rest0.lerp(sh, k)); god.head.rotation.x = 0.3; }
      if (gp.mode === 'cross') { const k = sstep(S[33][0] + 0.6, S[33][0] + 1.4, t); god.armL.rotation.set(-0.95 * k, 0, 0.85 * k); god.armR.rotation.set(-0.85 * k, 0, -0.85 * k); god.head.rotation.x = 0.32; }
      if (gp.mode === 'talk') { god.armL.rotation.set(-0.95, 0, 0.85); const g = sstep(S[35][0], S[35][0] + 0.5, t); god.armR.rotation.set(-0.85 - g * (0.45 + Math.sin(t * 5) * 0.15), 0, -0.85 + g * 0.6); god.head.rotation.x = 0.3; god.head.rotation.z = Math.sin(t * 3) * 0.05; }
      god.talk(gp.mode === 'talk' && t < S[35][1] && Math.sin(t * 23) > -0.3, t); god.halo.rotation.z = t * 0.6; }
  };
  return { scene, D, lk, god, tick };
}

// ---------- the town ----------
const FLOAT0 = S[8][0] + 0.3, RESTORED = S[16][0] + 1.9;
const PIGEONS = [[5.8, 13.5, 0.1], [7.2, 14.2, -0.2], [8.6, 14.9, 0.3], [6.3, 16.6, 1.2], [9.5, 12.5, -1.4], [8.3, 17.4, 2.2]];
const SAYS = [['Lovely weather, isn\'t it?', 0.25], ['Gravity is a social construct.', 1.1], ['I demand bread. Organic.', 1.95]];
function makeGiant() {
  const c = makeChar({ ...randomPerson(41), model: 'auto', shirt: '#6d8b74', pattern: 'buttons', hair: '#5d4037', hairStyle: 'short', skin: '#d49c6c', expr: 'neutral', scale: 5 });
  const frame = std('#1b1b1b', 0.4); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), frame); r.position.set(s * 0.2, 0.74, 0.69); c.headSlot.add(r); }
  add(RB(0.12, 0.04, 0.04, 0.01), frame, c.headSlot, 0, 0.76, 0.69); return c; }
function town({ people = [], pigeons = false, trex = null, dragon = null, giant = null, crushed = null, fires = [] } = {}) {
  const scene = new THREE.Scene(); skySphere(scene, SKY_DAY); scene.fog = new THREE.Fog('#d6eaff', 70, 260);
  buildTown(scene, { night: false }); addSun(scene, { pos: [40, 70, 30], size: 70, intensity: 2.4 });
  for (const [x, z, col] of [[-2.55, 22, '#ff7043'], [-2.55, -2, '#26a69a'], [2.55, 21, '#7e57c2']]) { const c = makeCar(col); c.position.set(x, 0, z); c.rotation.y = x > 0 ? 0 : Math.PI; c.userData.car = true; scene.add(c); }
  const cars = []; scene.traverse((o) => { if (o.userData.car) cars.push(o); });
  if (crushed) { const c = makeCar('#e53935'); c.position.set(...crushed); c.scale.y = 0.7; c.rotation.set(0.05, 0.4, 0.08); scene.add(c); }
  const folk = people.map((o, i) => { const c = makeChar({ ...randomPerson(o.seed || i + 3), model: 'auto' }); scene.add(c.root); return { ...o, c }; });
  const birds = pigeons ? PIGEONS.map(([x, z, ry], i) => { const b = makePigeon(i + 1); b.scale.setScalar(1.7); b.position.set(x, 0, z); b.rotation.y = -0.45 + ry; scene.add(b); return b; }) : [];
  const bubbles = pigeons ? SAYS.map(([txt, dt], i) => { const s = makeBubble(txt, 4.2); s.userData.t0 = S[11][0] + dt; scene.add(s); return s; }) : [];
  const T = trex ? makeTRex() : null; if (T) scene.add(T);
  const Dg = dragon ? makeDragon() : null; if (Dg) { Dg.scale.setScalar(1.6); scene.add(Dg); }
  const G = giant ? makeGiant() : null; if (G) scene.add(G.root);
  const book = giant ? makeBook() : null; if (book) { book.scale.setScalar(3.2); scene.add(book); }
  const fl = fires.map(([x, y, z, s]) => flame(scene, x, y, z, s));
  const tick = (t) => {
    cars.forEach((car, k) => { const u = sstep(FLOAT0 + (k % 5) * 0.14, FLOAT0 + 2.4 + (k % 5) * 0.14, t); car.position.y = u * (2.5 + (k % 4) * 2.0 + Math.sin(t * 1.3 + k) * 0.5); car.rotation.x = u * 0.22 * Math.sin(t * 0.7 + k); car.rotation.z = u * 0.3 * Math.sin(t * 0.5 + k * 2); });
    for (const f of folk) { const c = f.c; rest(c); c.expr = (f.expr || 'shock');
      if (f.mode === 'run') { const d = Math.max(0, t - (f.t0 || 0)) * (f.speed || 8); c.root.position.set(f.x, 0, f.z + d); c.root.rotation.y = f.ry ?? 0; walk(c, t + f.x, 1.0, 13); c.armL.rotation.z = -0.5; c.armR.rotation.z = 0.5; c.head.rotation.x = -0.1; }
      else { c.root.position.set(f.x, 0, f.z); c.root.rotation.y = f.ry ?? 0; if (f.mode === 'up') c.head.rotation.x = -0.45; if (f.mode === 'point') { c.armR.rotation.x = -2.4; c.head.rotation.x = -0.4; } } }
    birds.forEach((b, i) => { b.userData.bob(t); b.position.y = i > 2 ? Math.abs(Math.sin(t * 3 + i)) * 0.1 : 0; });
    bubbles.forEach((s, i) => { const b = birds[i]; const k = sstep(s.userData.t0, s.userData.t0 + 0.18, t); s.visible = k > 0.01; s.position.copy(b.position).add(v3(-1.3, 3.2 + i * 1.25, 0)); s.material.opacity = k; s.scale.set(4.2 * (0.7 + 0.3 * k), 4.2 * (0.7 + 0.3 * k) * s.material.map.image.height / s.material.map.image.width, 1);
      if (t > s.userData.t0) { b.userData.head.rotation.x = -0.25 + Math.sin(t * 18) * 0.12; } });
    if (T) { const o = trex(t); T.position.set(...o.p); T.rotation.y = o.ry || 0; T.userData.walk(t, o.walk ?? 1); T.userData.roar(o.roar || 0); }
    if (Dg) { const o = dragon(t); Dg.position.set(...o.p); Dg.rotation.set(o.pitch || 0, o.ry || 0, o.roll || 0, 'YXZ'); Dg.userData.flap(t, 1); Dg.userData.breathe(t, o.fire || 0, scene); }
    if (G) { const o = giant(t); rest(G); G.root.position.set(...o.p); G.root.rotation.y = o.ry || 0; G.expr = (o.expr || 'neutral');
      if (o.mode === 'walk') { walk(G, t, 0.4, 3.2); book.visible = false; }
      else { G.armL.rotation.set(-1.25, 0, 0.42); G.armR.rotation.set(-1.25, 0, -0.42); G.head.rotation.x = 0.28; if (o.push) G.armR.rotation.set(-2.45 * o.push - 1.25 * (1 - o.push), 0, -0.42 * (1 - o.push) - 0.25 * o.push);
        const a = wpos(G.armL, 0, -1.9, 0.3), bb = wpos(G.armR, 0, -1.9, 0.3); book.visible = true; book.position.copy(o.push ? a.clone().add(v3(0.6, 0, 0)) : a.lerp(bb, 0.5)).add(v3(0, 1.4, 0)); book.rotation.set(-0.45, G.root.rotation.y, 0, 'YXZ'); } }
    fl.forEach((f) => f.userData.tick(t));
  };
  return { scene, tick, T, Dg, G, cars };
}

// ---------- the shots ----------
const shot = (t0, t1, f) => [t0, t1, () => { const Wd = f.town ? town(f.town) : heaven(f.heaven || {}); const c = camera(f.fov || 45);
  return { scene: Wd.scene, cam: c, always: true, filter: f.filter, update(lt, t) { Wd.tick(t); f.cam(c, lt, t, Wd); if (globalThis.DBG) { const P = (o, x = 0, y = 0, z = 0) => wpos(o, x, y, z).toArray().map((v) => v.toFixed(2)).join(','); if (Wd.god) console.warn('DBG', t.toFixed(2), 'lkSh', P(Wd.lk.armL, 0, 0.35, 0), 'godHand', P(Wd.god.armL, 0, -1.9, 0), 'godHead', P(Wd.god.headSlot, 0, 0.7, 0), 'lkHead', P(Wd.lk.headSlot, 0, 0.7, 0)); }
    if (Wd.cars) for (const car of Wd.cars) car.visible = car.position.distanceTo(c.position) > (f.clear || 14); if (f.shake) shake(c, f.shake(lt, t), t); }, overlay: f.overlay }; }];
const at = (i, f) => shot(B(i), i + 1 < S.length ? B(i + 1) : DURATION, f);
const span = (i, j, f) => shot(B(i), j + 1 < S.length ? B(j + 1) : DURATION, f);
const INS = { heaven: { lk: false }, fov: 50 };
const LKF = () => v3(LKP.x, 4.4, LKP.z); // LoopKid's face
const behindLid = (c, lt, dur, from = [-0.6, 5.75, -3.3], to = [-0.4, 5.6, -2.6]) => camMove(c, ease(lt / dur), from, to, LKF().toArray(), LKF().toArray());
const stomp = (t) => Math.pow(Math.max(0, Math.sin(t * 4.2)), 12) * 0.25;

export const SHOTS = [
  // 0: In this Town...  (heaven from above)
  at(0, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 1.6), [8, 30, 48], [5, 15, 28], [0, 5, -6], [0, 4, -2]) }),
  // 1: God accidentally left his laptop open
  at(1, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.0), [6.5, 5.6, 11], [5.6, 5.3, 9.8], [-1.6, 4.8, 1.0], [-3.2, 4.6, -1.0]) }),
  // 2: And LoopKid found it
  at(2, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.2), [-5.8, 4.4, 9.0], [-4.8, 4.5, 7.6], [2.5, 3.8, 3.5], [0.6, 4.0, 1.5]) }),
  // 3: there was only one application on the desktop
  at(3, { ...INS, cam: (c, lt) => insert(c, 640, 400, lerp(5.6, 4.9, ease(lt / 3.2))) }),
  // 4: EARTH.EXE
  at(4, { ...INS, cam: (c, lt) => insert(c, 640, lerp(330, 380, ease(lt / 1.9)), lerp(3.7, 3.3, ease(lt / 2.4))) }),
  // 5: out of curiosity, he opened the settings (over his shoulder)
  at(5, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 3.2), [-2.8, 5.7, 5.4], [-2.3, 5.5, 4.6], [0.1, 4.1, -0.9], [0.2, 4.1, -1.0]) }),
  // 6: Gravity?
  at(6, { ...INS, cam: (c, lt) => insert(c, 640, 380, lerp(5.2, 4.9, ease(lt / 1.2))) }),
  // 7: Fifty percent.
  at(7, { ...INS, cam: (c, lt) => insert(c, 820, 280, lerp(3.2, 2.9, ease(lt / 1.6))) }),
  // 8: suddenly, cars started floating
  at(8, { fov: 46, town: { people: [{ seed: 11, x: 7.4, z: 26, ry: -1.9, mode: 'up' }, { seed: 12, x: 8.6, z: 24.4, ry: -1.6, mode: 'point' }] },
    cam: (c, lt) => camMove(c, ease(lt / 2.6), [0, 3.2, 31], [0, 3.6, 29.5], [1.0, 5.0, 4], [1.0, 9.0, 4]) }),
  // 9: NPC intelligence?
  at(9, { ...INS, cam: (c, lt) => insert(c, 640, 400, lerp(5.2, 4.9, ease(lt / 1.6))) }),
  // 10: Maximum.
  at(10, { ...INS, shake: (lt) => (lt > 0.55 && lt < 0.9 ? 0.04 : 0), cam: (c, lt) => insert(c, 820, 400, lerp(3.2, 2.8, ease(lt / 1.0))) }),
  // 11: every pigeon in town immediately started speaking English
  at(11, { fov: 44, town: { pigeons: true, people: [{ seed: 21, x: 11.8, z: 15.4, ry: -1.86, mode: 'stand', expr: 'shock' }] },
    cam: (c, lt) => camMove(c, ease(lt / 3.6), [0.6, 4.2, 29.5], [1.2, 4.2, 28.0], [7.4, 4.4, 14.2], [7.5, 4.6, 14.4]) }),
  // 12: then LoopKid discovered a folder called DELETED CHARACTERS
  at(12, { ...INS, cam: (c, lt) => { const u = ease(lt / 3.6); insert(c, lerp(640, 620, u), lerp(400, 470, u), lerp(5.3, 4.2, u)); } }),
  // 13-15: Dinosaurs. Dragons. Giants.
  span(13, 15, { ...INS, cam: (c, lt, t) => { const x = t < S[14][0] - 0.1 ? 260 : t < S[15][0] - 0.1 ? 640 : 1020; const k = t < S[14][0] - 0.1 ? sstep(S[13][0] - 0.4, S[13][0], t) : t < S[15][0] - 0.1 ? sstep(S[14][0] - 0.25, S[14][0] + 0.15, t) : sstep(S[15][0] - 0.25, S[15][0] + 0.15, t);
    const prev = t < S[14][0] - 0.1 ? 260 : t < S[15][0] - 0.1 ? 260 : 640; insert(c, lerp(prev, x, k), 380, 3.0); } }),
  // 16a: he clicked Restore All (his grin)
  shot(B(16), S[16][0] + 1.0, { fov: 32, cam: (c, lt) => behindLid(c, lt, 1.2) }),
  // 16b: the click and the progress bar
  shot(S[16][0] + 1.0, B(17), { ...INS, cam: (c, lt) => insert(c, 640, 600, lerp(3.4, 3.0, ease(lt / 1.4))) }),
  // 17: within seconds, humanity was fighting for survival
  at(17, { fov: 50, town: { trex: (t) => ({ p: [0.5, 0, -22 + (t - S[17][0]) * 5], ry: 0, walk: 1, roar: sstep(S[17][0] + 1.2, S[17][0] + 1.6, t) * (1 - sstep(S[17][0] + 2.4, S[17][0] + 2.8, t)) }),
      dragon: (t) => ({ p: [-40 + (t - S[17][0]) * 18, 26, -12], ry: Math.PI / 2, pitch: 0.25, roll: -0.15, fire: sstep(S[17][0] + 0.6, S[17][0] + 0.9, t) }),
      giant: (t) => ({ p: [-40, 0, -44 + (t - S[17][0]) * 3], ry: 0.2, mode: 'walk', expr: 'neutral' }),
      people: [-3, -1, 1.5, 3.5, -6.5, 6.5, 0, -4.5].map((x, i) => ({ seed: 30 + i, x, z: -8 - i * 2.2, ry: 0, mode: 'run', speed: 8 + (i % 3), t0: S[17][0] - 0.6, expr: i % 2 ? 'scared' : 'shock' })), fires: [[-8, 0, -18, 1.6], [9, 0, -30, 2]] },
    clear: 26, shake: (lt, t) => 0.05 + stomp(t), cam: (c, lt) => camMove(c, ease(lt / 2.8), [2.0, 15, 36], [1.5, 13.5, 31], [0, 6, -18], [0, 7, -18]), overlay: (g, lt) => fill(g, '#fff', 0.7 * (1 - lt / 0.4)) }),
  // 18: panicking, LoopKid searched for an undo button
  at(18, { fov: 38, shake: () => 0.025, cam: (c, lt) => camMove(c, ease(lt / 3.2), [-6.0, 6.0, 7.0], [-5.3, 5.8, 6.2], [0.3, 4.2, 0.9], [0.3, 4.2, 0.9]) }),
  // 19: instead, he found a document called REASONS FOR DELETION
  at(19, { ...INS, cam: (c, lt) => { const u = ease(lt / 3.3); insert(c, 640, lerp(330, 380, u), lerp(5.2, 4.4, u)); } }),
  // 20: he opened it
  at(20, { fov: 30, cam: (c, lt) => behindLid(c, lt, 1.6, [-0.5, 5.7, -3.0], [-0.4, 5.6, -2.5]) }),
  // 21: Dinosaurs...
  at(21, { ...INS, cam: (c, lt) => insert(c, lerp(520, 540, ease(lt / 1.2)), 330, 3.9) }),
  // 22: too destructive
  at(22, { fov: 48, town: { trex: (t) => ({ p: [0, 0, -9], ry: 0.25, walk: 0.15, roar: sstep(S[22][0], S[22][0] + 0.25, t) }), crushed: [3.2, 0, -4.5], people: [{ seed: 51, x: -5.5, z: 12, ry: 0.3, mode: 'run', speed: 9, t0: S[22][0] - 0.6, expr: 'scared' }] },
    clear: 24, shake: (lt, t) => (t > S[22][0] ? 0.12 * (1 - clamp((t - S[22][0]) / 1.0)) : 0), cam: (c, lt) => camMove(c, ease(lt / 1.4), [10, 3.0, 25], [9.2, 3.2, 23], [0, 9, -4], [0, 10, -4]) }),
  // 23: Dragons...
  at(23, { ...INS, cam: (c, lt) => insert(c, lerp(520, 540, ease(lt / 1.2)), 450, 3.9) }),
  // 24: too powerful
  at(24, { fov: 48, clear: 22, town: { dragon: (t) => ({ p: [1, 24, -22], ry: 0.1, pitch: 0.7, roll: Math.sin(t * 2) * 0.05, fire: sstep(S[24][0] - 0.15, S[24][0] + 0.1, t) }), fires: [[1.2, 0, 2, 2.6], [-2.5, 0, 6, 2], [4, 0, -1, 2.2]] },
    cam: (c, lt) => camMove(c, ease(lt / 1.6), [-7, 2.4, 22], [-6.4, 2.6, 20], [0, 13, -8], [0, 14, -8]) }),
  // 25: Giants...
  at(25, { ...INS, cam: (c, lt) => insert(c, lerp(520, 540, ease(lt / 1.0)), 570, 3.9) }),
  // 26: too intelligent
  at(26, { fov: 46, clear: 26, town: { giant: (t) => ({ p: [-12.5, 0, -6], ry: 1.2, mode: 'read', expr: 'smirk', push: sstep(S[26][0] + 0.45, S[26][0] + 0.65, t) * (1 - sstep(S[26][0] + 0.85, S[26][0] + 1.05, t)) }) },
    cam: (c, lt) => camMove(c, ease(lt / 1.5), [5, 5, 44], [4.5, 5.2, 42], [-11, 16, -5], [-11, 17, -5]) }),
  // 27: then he scrolled down
  at(27, { ...INS, cam: (c, lt) => insert(c, 640, 400, lerp(5.2, 4.9, ease(lt / 1.9))) }),
  // 28: there was one more name
  at(28, { ...INS, cam: (c, lt) => insert(c, 540, 470, lerp(4.0, 3.6, ease(lt / 1.8))) }),
  // 29-30a: LoopKid... attempted to overthrow God.
  shot(B(29), S[30][0] + 1.75, { ...INS, cam: (c, lt) => { const u = ease((lt - 1.0) / 1.8); insert(c, lerp(430, 645, u), 470, lerp(3.4, 4.3, u) - lt * 0.05); }, overlay: (g, lt) => vign(g, 0.35 * clamp(lt / 1.5)) }),
  // 30b: his face
  shot(S[30][0] + 1.75, B(31), { fov: 28, cam: (c, lt) => behindLid(c, lt, 1.0, [-0.45, 5.6, -2.8], [-0.4, 5.55, -2.4]), overlay: (g) => vign(g, 0.4) }),
  // 31: suddenly, a hand rested on his shoulder
  at(31, { fov: 30, cam: (c, lt) => camMove(c, ease(lt / 2.6), [2.3, 5.0, -2.6], [2.1, 4.95, -2.2], [1.2, 4.2, 2.35], [1.3, 4.15, 2.35]), overlay: (g) => vign(g, 0.45) }),
  // 32: "Seriously?"
  at(32, { fov: 30, cam: (c, lt) => camMove(c, ease(lt / 1.2), [4.4, 4.6, 0.4], [4.1, 4.6, 0.6], [1.4, 4.3, 2.4], [1.4, 4.3, 2.4]), overlay: (g) => vign(g, 0.45) }),
  // 33: LoopKid slowly turned around
  at(33, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 2.3), [-0.6, 5.0, -2.6], [-0.4, 5.0, -2.0], [0.8, 4.6, 2.6], [0.9, 4.8, 2.8]), overlay: (g) => vign(g, 0.4) }),
  // 34: God was standing behind him
  at(34, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.0), [GODP.x - 6.4, 4.0, GODP.z - 4.6], [GODP.x - 5.8, 4.3, GODP.z - 4.2], [GODP.x, 5.6, GODP.z], [GODP.x, 5.8, GODP.z]), overlay: (g) => vign(g, 0.3) }),
  // 35: "How the hell do you keep restoring yourself?"
  at(35, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 3.4), [GODP.x - 5.0, 5.6, GODP.z - 3.4], [GODP.x - 4.3, 5.8, GODP.z - 2.8], [GODP.x, 5.9, GODP.z], [GODP.x, 6.0, GODP.z]), overlay: (g) => vign(g, 0.3) }),
];
