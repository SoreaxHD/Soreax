// Episode 11: nobody can touch Gojo. Times are seconds of the unsped voice (audio/sections.json); SPEED in main.js turns
// them into video time. One world (the plaza, city.js) as a pure function of time, plus a rainy variant for the raindrop.
// Gojo stands at the origin facing +z inside Infinity (a shell around him); the crowd stands in rings around him;
// LoopKid starts in the front row at +z; Geto appears on the roof of the tall block GB in front of Gojo.
import { THREE, clamp, lerp, ease, v3, makeChar, rng, ALL_CHARS, walk } from './lib.js';
import { makeClock } from './lib.js';
import { makePoof, randomPerson } from './lib2.js';
import { makeBlockCrowd, crowdPerson } from './world.js';
import { makeSmile } from './part3.js';
import { buildCity, makeBanner, makeInfinity, makeShards, makeRain, makeTrail, roofPoint, GB_RY, GBD } from './city.js';

export const W = 1080, H = 1920;

// sentence times (unsped s) from audio/sections.json; "In this Town..." merged into the next sentence
const S = [[0.05, 4.77], [5.15, 8.91], [9.39, 13.39], [14.07, 16.79], [17.16, 20.69], [21.27, 22.91], [23.55, 25.31], [25.99, 28.15], [28.93, 31.65], [32.33, 34.25],
  [35.45, 36.41], [36.74, 38.53], [39.05, 40.29], [40.83, 41.65], [42.28, 44.87], [45.7, 49.17], [49.85, 51.77], [52.47, 54.35], [55.09, 57.35], [58.03, 60.67],
  [61.14, 62.67], [63.25, 65.57], [66.08, 67.56], [68.13, 70.01], [70.65, 73.77], [74.35, 76.76], [77.43, 79.11], [79.69, 81.37]];
export const DURATION = 83.49;
const START = { 10: S[9][1] + 0.1 }; // Gojo's laugh comes before "Gojo laughed"
const B = (i) => (i === 0 ? 0 : START[i] ?? S[i][0] - 0.12);

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };
const GOJO = { model: 'auto', shirt: '#1d1b26', pattern: 'buttons', accent: '#2c2938', pants: '#18171f', jeans: false, shoes: '#0d0d10', hair: '#f4f4f8', hairStyle: 'spiky', skin: '#f3cfb3', expr: 'smirk', scale: 1.15 };
const GETO = { model: 'auto', shirt: '#2b2d4d', pattern: 'sweater', accent: '#2b2d4d', pants: '#25273f', jeans: false, shoes: '#f3f3f3', hair: '#141418', hairStyle: 'long', skin: '#f0cfae', expr: 'smirk', scale: 1.15 };
const RUNNER = { model: 'auto', shirt: '#e53935', pattern: 'stripes', accent: '#ffffff', pants: '#1e3a8a', jeans: false, shoes: '#fdd835', hair: '#d9a54a', hairStyle: 'short', skin: '#8a5636', expr: 'angry' };
const TELE = { model: 'auto', shirt: '#5e35b1', pattern: 'buttons', accent: '#fdd835', pants: '#311b92', jeans: false, shoes: '#212121', hair: '#bdbdbd', hairStyle: 'long', skin: '#f0c29b', expr: 'grin' };
const TIMEM = { model: 'auto', shirt: '#455a64', pattern: 'buttons', accent: '#cfd8dc', pants: '#263238', jeans: false, shoes: '#111111', hair: '#151515', hairStyle: 'dad', skin: '#e2b088', expr: 'grin' };

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const bump = (a, m, b, x) => (x < m ? sstep(a, m, x) : 1 - sstep(m, b, x));
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 3000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.updateMatrixWorld(); }
function ch(o, x, y, z, ry, parent) { const c = makeChar({ ...o }); c.root.position.set(x, y, z); c.root.rotation.y = ry; parent.add(c.root); return c; }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const talking = (t, i) => t >= S[i][0] && t <= S[i][1] && Math.sin(t * 23) > -0.25;
const wpos = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
const headOf = (c, up = 0.7) => wpos(c.headSlot || c.head, 0, up, 0);
const std = (color, rough = 0.6, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...o }); m.userData.keep = true; return m; };
const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
const RB = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

// LoopKid with a talking mouth and a smile on his painted face
function makeLK(parent) {
  const k = ch(LK, 0, 0, 0, 0, parent);
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x3b1717 })); m.position.set(0, 0.3, 0.63); m.visible = false; k.headSlot.add(m);
  k.smile = makeSmile(); k.headSlot.add(k.smile);
  k.talk = (on, t) => { m.visible = on; m.scale.set(0.17, 0.05 + 0.1 * Math.abs(Math.sin(t * 14)), 1); };
  return k;
}
// Gojo: white spiky hair, the black blindfold, a high collar; blue eyes under the blindfold
function makeGojo(parent) {
  const g = ch(GOJO, 0, 0, 0, 0, parent); const hg = g.headSlot.children.find((c) => c.isGroup); if (hg) hg.position.y = 0.06;
  const hair = std('#f4f4f8', 0.55), r = rng(21);
  const fold = new THREE.Group(); g.headSlot.add(fold);
  const band = add(new RoundedBox(1.42, 0.34, 1.34), std('#0b0b0e', 0.5), fold, 0, 0.74, -0.01);
  add(RB(0.5, 0.08, 0.02), std('#2a2a30', 0.4), fold, 0.12, 0.8, 0.675);
  const collar = add(new RoundedBox(1.15, 0.34, 1.0), std('#1d1b26', 0.7), g.torsoSlot, 0, 3.98, 0.02);
  const eyes = new THREE.Group(); g.headSlot.add(eyes); eyes.visible = false;
  for (const x of [-0.155, 0.155]) { const ir = add(new THREE.CircleGeometry(0.04, 20), new THREE.MeshBasicMaterial({ color: '#53d2ff', toneMapped: false }), eyes, x, 0.735, 0.655); ir.scale.y = 1.5; add(new THREE.CircleGeometry(0.012, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), eyes, x + 0.012, 0.76, 0.657); }
  g.fold = fold; g.eyes = eyes; g.collar = collar; return g;
}
function RoundedBox(w, h, d) { return new THREE.BoxGeometry(w, h, d, 1, 1, 1); }
// Geto: long black hair with a bun, a dark robe with wide sleeves and wide trousers, the green and gold kesa
function makeGeto(parent) {
  const g = ch(GETO, 0, 0, 0, 0, parent);
  const robe = std('#2b2d4d', 0.75), gold = std('#c9a33a', 0.45, { metalness: 0.3 }), green = std('#2f4f2f', 0.7);
  add(new THREE.SphereGeometry(0.34, 16, 12), std('#141418', 0.6), g.headSlot, 0, 1.5, -0.32);
  for (const arm of [g.armL, g.armR]) add(RB(1.25, 1.9, 1.3), robe, arm, 0, -1.05, 0);
  add(RB(2.35, 1.9, 1.3), robe, g.body, 0, 1.05, 0);
  add(RB(1.36, 1.62, 0.04), gold, g.torsoSlot, 0.25, 2.8, 0.52); add(RB(1.22, 1.48, 0.04), green, g.torsoSlot, 0.25, 2.8, 0.545);
  for (const y of [2.45, 3.1]) add(RB(1.22, 0.06, 0.03), gold, g.torsoSlot, 0.25, y, 0.57);
  const strap = add(RB(0.24, 1.9, 0.06), gold, g.torsoSlot, -0.3, 3.0, 0.55); strap.rotation.z = -0.55;
  add(RB(2.1, 0.16, 1.1), gold, g.torsoSlot, 0, 2.08, 0);
  return g;
}

// ---------- places ----------
const SHELL = v3(0, 3.35, 0), SR = [2.3, 3.6, 2.3];
const LK0 = v3(0, 0, 8.6), LK1 = v3(0, 0, 6.6), WP = v3(-1.5, 0, 2.85), TP = v3(-1.2, 0, 2.25);
const ROOF = roofPoint(0, GBD / 2 - 1.0);
const REACH = [[2.2, 1], [3.6, 2], [5.1, 3]].map(([a, sd]) => ({ a, sd, p: v3(Math.sin(a) * 3.25, 0, Math.cos(a) * 3.25) }));
const BALL0 = v3(16, 7, 12);
const RUN0 = v3(-42, 0, 1.0), RUN1 = v3(-3.25, 0, 1.0), TELEP = v3(1.2, 0, -3.35), TIME0 = v3(4.5, 0, 11), TIME1 = v3(1.5, 0, 3.0);

// ---------- the timeline (global unsped time t) ----------
const shatterT = S[16][0] + 0.5;
const shellK = (t, rain) => (t < shatterT ? (rain ? 0.55 : 0.3) : 0);
const lkPos = (t) => { const p = LK0.clone(); p.lerp(LK1, sstep(S[9][0] + 0.2, S[9][0] + 1.5, t)); p.lerp(WP, sstep(S[14][0], S[14][0] + 1.8, t)); p.lerp(TP, sstep(S[17][0] - 0.1, S[17][0] + 0.5, t)); return p; };
const lkWalking = (t) => (t > S[9][0] + 0.2 && t < S[9][0] + 1.5) || (t > S[14][0] && t < S[14][0] + 1.8) || (t > S[17][0] - 0.1 && t < S[17][0] + 0.5);
const point = (t) => sstep(S[21][0] + 0.3, S[21][0] + 1.0, t);
const tap = (t) => bump(S[17][0] + 0.3, S[17][0] + 0.9, S[18][0] + 1.0, t);
const whisper = (t) => bump(S[14][0] + 1.6, S[14][0] + 2.1, S[15][0] + 0.4, t);
const foldUp = (t) => sstep(S[19][0] + 0.4, S[19][0] + 1.9, t);
const lookUp = (t) => sstep(S[23][0] + 0.1, S[23][0] + 0.9, t);
const crowdSilent = (t) => t > S[15][0];
const runU = (t) => sstep(S[6][0] - 0.1, S[6][0] + 0.7, t);
const ballU = (t) => clamp((t - S[1][0] - 0.2) / 0.8);
// hits on the shell: [time, world point]
const HITS = [[0.7, 0], [1.9, 1], [3.1, 2], [4.3, 0]].map(([tt, k]) => [tt, () => v3(Math.sin(REACH[k].a) * 2.3, 4.0, Math.cos(REACH[k].a) * 2.3)])
  .concat([[S[1][0] + 1.0, () => BALL0.clone().lerp(SHELL, 0.0)], [S[6][0] + 0.7, () => v3(-2.3, 4.1, 1.0)], [S[7][0] + 1.0, () => v3(0.8, 4.4, -2.2)], [S[8][0] + 1.9, () => v3(1.0, 4.3, 2.1)]]);

// ---------- the world ----------
function world({ rain = false, faces = null, frozen = false } = {}) {
  const scene = new THREE.Scene(); buildCity(scene, { rain });
  const go = makeGojo(scene);
  const shell = makeInfinity(SR); shell.position.copy(SHELL); scene.add(shell);
  const shards = makeShards(SR); shards.position.copy(SHELL); scene.add(shards);
  const drops = rain ? makeRain(SHELL, SR) : null; if (drops) scene.add(drops);
  if (rain) return { scene, go, shell, tick: (t) => { go.pose(); go.expr = 'grin'; shell.userData.set(shellK(t, true), t); drops.userData.tick(t, 1); go.head.rotation.x = -0.05; } };
  const banner = makeBanner(); banner.position.set(0, 0, -9.5); scene.add(banner);
  // the crowd
  const r = rng(7), per = [];
  for (let rr = 7.4; rr < 37; rr += 2.25) { const n = Math.floor(2 * Math.PI * rr / 2.25); for (let i = 0; i < n; i++) { const a = (i + r() * 0.4) / n * Math.PI * 2; const x = Math.sin(a) * (rr + r() * 0.6), z = Math.cos(a) * (rr + r() * 0.6);
    if (z < -4.5 && Math.abs(x) < 9) continue; if (x < -5 && Math.abs(z - 1) < 2.2) continue; if (Math.hypot(x - LK0.x, z - LK0.z) < 1.8) continue; if (Math.hypot(x - TIME0.x, z - TIME0.z) < 1.8) continue;
    per.push(crowdPerson(r, x, z, Math.atan2(-x, -z))); } }
  const crowd = makeBlockCrowd(scene, per, { faces: faces || ['smile', 'happy', 'neutral', 'smile'] });
  // the cast
  const lk = makeLK(scene);
  const reach = REACH.map(({ a, sd, p }) => { const c = ch({ ...randomPerson(sd), kid: false, expr: 'angry' }, p.x, 0, p.z, a + Math.PI, scene); return c; });
  const ball = add(new THREE.SphereGeometry(0.4, 20, 14), std('#ff7a1a', 0.5), scene); const seam = add(new THREE.TorusGeometry(0.4, 0.025, 6, 24), std('#3b2410', 0.6), ball);
  const run = ch(RUNNER, RUN0.x, 0, RUN0.z, Math.PI / 2, scene); const trail = makeTrail(); run.root.add(trail); trail.rotation.y = -Math.PI / 2;
  const tele = ch(TELE, TELEP.x, 0, TELEP.z, faceTo(TELEP, v3(0, 0, 0)), scene); const hat = new THREE.Group(); tele.headSlot.add(hat); add(new THREE.ConeGeometry(0.7, 1.7, 16), std('#4527a0', 0.6), hat, 0, 2.0, 0); add(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 24), std('#4527a0', 0.6), hat, 0, 1.2, 0);
  const poof = makePoof(scene, TELEP.x, 2.5, TELEP.z, 1.2);
  const tm = ch(TIMEM, TIME0.x, 0, TIME0.z, faceTo(TIME0, TIME1), scene); const clk = makeClock(); clk.position.set(0, 3.05, 0.58); clk.scale.setScalar(0.9); tm.torsoSlot.add(clk);
  const geto = makeGeto(scene); geto.root.position.copy(ROOF); geto.root.rotation.y = GB_RY;

  const tick = (t) => {
    const tc = frozen ? S[8][0] + 0.4 : t; // the crowd stops when time stops
    const silent = crowdSilent(t), lu = lookUp(t);
    crowd(tc, { cheer: !silent && t > S[3][0] && t < S[9][0] ? 0.55 : 0, look: lu > 0.5 ? ROOF : null });
    // Infinity and what it stops
    let hit = null, age = 99; for (const [ht, f] of HITS) if (t >= ht && t - ht < 99) { hit = f(); age = t - ht; }
    const shK = shellK(t, false) + (t < shatterT ? 0.6 * bump(shatterT - 1.2, shatterT - 0.2, shatterT, t) : 0);
    shell.userData.set(shK, t, hit, t < shatterT ? age : 99); shards.userData.set(t - shatterT);
    // opening: people pushing against nothing
    reach.forEach((c) => { c.root.visible = t < S[1][0] - 0.1; c.pose(); c.armL.rotation.x = c.armR.rotation.x = -1.45 + 0.08 * Math.sin(t * 9 + c.seed); c.body.rotation.x = 0.16; });
    // the ball
    const bu = ballU(t); ball.visible = t > S[1][0] && t < S[2][0]; const bstop = shell.userData.surface(BALL0).add(v3(0.4, 0.2, 0.3)); ball.position.copy(BALL0).lerp(bstop, bu); ball.position.y += Math.sin(bu * Math.PI) * 1.5; ball.rotation.set(t * (bu < 1 ? 8 : 0.6), t * 0.4, 0);
    // the fastest man alive
    const ru = runU(t); run.root.visible = t > S[6][0] - 0.2 && t < S[7][0] + 0.2; run.pose(); run.root.position.copy(RUN0).lerp(RUN1, ru); if (ru < 1) walk(run, t, 1.1, 22); else { run.armR.rotation.x = run.armL.rotation.x = -1.5; run.body.rotation.x = 0.25; run.legL.rotation.x = 0.5; run.legR.rotation.x = -0.4; } trail.userData.set(ru < 1 ? 0.9 : Math.max(0, 1 - (t - S[6][0] - 0.7) * 3));
    // the sorcerer who teleports
    const tv = t > S[7][0] + 0.25 && t < S[8][0]; tele.root.visible = tv; poof(t > S[7][0] + 0.1 ? (t - S[7][0] - 0.1) / 1.0 : -1); tele.pose(); tele.armR.rotation.x = -1.6 * sstep(S[7][0] + 0.5, S[7][0] + 1.0, t); tele.armL.rotation.x = -0.4; tele.body.rotation.x = 0.12;
    // the one who stops time
    tm.root.visible = t > S[8][0] - 0.1 && t < S[9][0]; const tu = sstep(S[8][0] + 0.1, S[8][0] + 1.9, t); tm.pose(); tm.root.position.copy(TIME0).lerp(TIME1, tu); if (tu > 0.02 && tu < 0.98) walk(tm, t, 0.5, 6); tm.armR.rotation.x = -1.55 * sstep(S[8][0] + 1.3, S[8][0] + 1.9, t);
    // LoopKid
    const lp = lkPos(t); lk.pose(); lk.root.position.copy(lp); const toG = faceTo(lp, v3(0, 0, 0)), toR = faceTo(lp, ROOF); const pu = point(t);
    lk.root.rotation.y = lerp(toG, toR, pu); if (lkWalking(t)) walk(lk, t, 0.55, 7);
    const ws = whisper(t); lk.body.rotation.x = 0.16 * ws; lk.armL.rotation.x = -2.3 * ws; lk.armL.rotation.z = 0.5 * ws; lk.head.rotation.x = 0.1 * ws;
    const tp = tap(t); lk.armR.rotation.x = -1.55 * tp; lk.armR.rotation.z = 0.35 * tp; if (pu > 0) { lk.armR.rotation.x = -2.35 * pu; lk.armR.rotation.z = 0.12 * pu; }
    lk.talk(talking(t, 13) || talking(t, 22), t); lk.smile.visible = t > S[12][0] + 0.2 && !talking(t, 13) && !talking(t, 22) && t < S[14][0] + 1.0;
    // Gojo
    go.pose(); go.armL.rotation.x = -0.15; go.armL.rotation.z = 0.12;
    const ann = bump(S[3][0] + 0.2, S[3][0] + 0.9, S[5][0] - 0.2, t); go.armR.rotation.x = -2.75 * ann; go.armR.rotation.z = -0.25 * ann;
    const laugh = bump(S[9][1], S[9][1] + 0.3, S[10][1] + 0.2, t); go.head.rotation.x = -0.22 * laugh + 0.05 * laugh * Math.sin(t * 22); go.body.rotation.x = -0.05 * laugh;
    go.head.rotation.y = -0.45 * whisper(t) - 0.55 * bump(S[17][0] + 0.4, S[17][0] + 1.0, S[18][0], t) - 0.3 * bump(S[21][0] - 0.3, S[21][0] + 0.3, S[23][0], t);
    go.head.rotation.y += 0.57 * lu; go.head.rotation.x += -0.5 * lu; go.head.rotation.x += 0.18 * bump(S[17][0] + 0.4, S[17][0] + 1.0, S[18][0], t);
    const fu = foldUp(t), hand = bump(S[19][0] + 0.1, S[19][0] + 0.7, S[19][0] + 2.4, t); go.armR.rotation.x += -2.7 * hand; go.armR.rotation.z += 0.45 * hand;
    go.fold.position.y = 0.42 * fu; go.fold.rotation.x = -0.25 * fu; go.fold.scale.setScalar(1 + 0.04 * fu); go.eyes.visible = fu > 0.6;
    const talk = Math.sin(t * 19) > -0.1;
    go.expr = talking(t, 4) ? (talk ? 'talk' : 'grin') : laugh > 0.3 ? (Math.sin(t * 16) > 0 ? 'talkhappy' : 'happy') : talking(t, 11) ? (talk ? 'talk' : 'grin')
      : talking(t, 20) ? (talk ? 'talk' : 'neutral') : t > S[23][0] + 0.4 ? 'shock' : t > S[15][0] + 1.2 ? 'neutral' : 'grin';
    // Geto on the roof
    geto.root.visible = t > S[23][1] - 0.2; geto.pose(); const wave = bump(S[26][0] + 0.2, S[26][0] + 0.7, S[27][0] + 0.6, t); geto.armR.rotation.x = -2.6 * wave; geto.armR.rotation.z = (-0.35 + 0.35 * Math.sin(t * 9)) * wave;
    geto.head.rotation.x = 0.22; geto.expr = talking(t, 27) ? (talk ? 'talk' : 'smirk') : t > S[26][0] ? 'grin' : 'smirk';
  };
  return { scene, tick, go, lk, geto, shell, crowd };
}

// ---------- shots ----------
// each: [t0, t1, () => ({ scene, cam, update(lt, t), overlay?(g, lt, t), filter? })]
const shot = (i, f) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const Wd = world(f.world || {}); const c = camera(f.fov || 45); return { scene: Wd.scene, cam: c, always: true, filter: f.filter, update(lt, t) { Wd.tick(t); f.cam(c, lt, t, Wd); if (f.shake) shake(c, f.shake(lt, t), t); }, overlay: f.overlay }; }];
const GH = (y = 5.15) => v3(0, y, 0);
const SILENT = { faces: ['shock', 'scared', 'worried'] };

export const SHOTS = [
  // 0: nobody had ever managed to touch Satoru Gojo
  shot(0, { fov: 46, cam: (c, lt) => { const u = ease(lt / 5.0); camMove(c, u, [0, 52, 62], [1.5, 7.2, 13], [0, 0, 0], [0, 4.6, 0]); }, overlay: (g, lt) => fill(g, '#000', 1 - lt / 0.6) }),
  // 1: Infinity stops anything from reaching him
  shot(1, { fov: 60, cam: (c, lt) => camMove(c, ease(lt / 3.8), [-1.3, 7.8, 5.4], [-1.0, 7.4, 5.0], [1.0, 4.3, 0.8], [1.0, 4.3, 0.8]) }),
  // 2: even a single raindrop would freeze inches from his skin
  shot(2, { fov: 40, world: { rain: true }, cam: (c, lt) => camMove(c, ease(lt / 4.0), [1.5, 5.5, 4.4], [1.05, 5.4, 3.6], [0, 5.7, 0], [0, 5.6, 0]) }),
  // 3: one morning, Gojo announced a challenge
  shot(3, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 2.8), [0, 7.5, 27], [0, 6.8, 21], [0, 7.0, -4], [0, 6.6, -4]) }),
  // 4: "Anyone who manages to touch me gets ten million dollars."
  shot(4, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 3.6), [2.2, 5.0, 6.6], [1.8, 5.1, 5.8], [0.3, 5.6, 0], [0.3, 5.7, 0]) }),
  // 5: thousands of people gathered
  shot(5, { fov: 55, cam: (c, lt) => camMove(c, ease(lt / 1.8), [-34, 46, 54], [-24, 56, 40], [0, 0, 0], [0, 0, 0]) }),
  // 6: the fastest man alive tried
  shot(6, { fov: 60, shake: (lt) => bump(0.7, 0.85, 1.4, lt) * 0.25, cam: (c, lt) => camMove(c, ease(lt / 1.9), [-0.2, 4.3, 7.1], [-0.4, 4.3, 6.8], [-1.9, 4.0, 0.8], [-1.6, 4.0, 0.8]) }),
  // 7: a sorcerer who could teleport tried
  shot(7, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 2.3), [7.0, 5.4, 4.5], [6.2, 5.4, 3.8], [0.4, 4.6, -1.4], [0.4, 4.6, -1.4]) }),
  // 8: even someone who could stop time failed
  shot(8, { fov: 44, world: { frozen: true }, filter: 'grayscale(1) contrast(1.1)', cam: (c, lt) => camMove(c, ease(lt / 2.8), [5.9, 5.6, 2.6], [5.4, 5.5, 2.2], [0.6, 4.2, 1.3], [0.6, 4.2, 1.3]) }),
  // 9: then LoopKid stepped forward
  shot(9, { fov: 42, cam: (c, lt) => camMove(c, ease(lt / 2.0), [1.9, 6.6, -3.4], [1.7, 6.4, -3.0], [0, 4.0, 7.5], [0, 4.0, 7.0]) }),
  // 10: Gojo laughed
  shot(10, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.3), [1.5, 5.4, 4.3], [1.2, 5.4, 3.7], GH().toArray(), GH(5.3).toArray()) }),
  // 11: "You don't even have cursed energy."
  shot(11, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 1.9), [0.5, 4.6, 5.2], [0.4, 4.7, 4.7], GH(5.2).toArray(), GH(5.2).toArray()) }),
  // 12: LoopKid smiled
  shot(12, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 1.4), [0.7, 4.7, 3.9], [0.5, 4.6, 4.3], [0, 4.4, 6.6], [0, 4.4, 6.6]) }),
  // 13: "I know."
  shot(13, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 1.4), [-0.8, 4.5, 4.4], [-0.7, 4.5, 4.7], [0, 4.45, 6.6], [0, 4.45, 6.6]) }),
  // 14: he walked toward Gojo and whispered something
  shot(14, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 3.4), [-6.0, 5.2, -1.4], [-5.6, 5.2, -1.1], [-0.4, 4.6, 1.8], [-0.5, 4.8, 1.2]) }),
  // 15: for the first time in years, Gojo's smile disappeared
  shot(15, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 3.6), [0.9, 5.2, 3.6], [0.6, 5.2, 3.0], GH().toArray(), GH().toArray()) }),
  // 16: his Infinity deactivated
  shot(16, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 2.0), [5.0, 5.0, 4.4], [4.6, 5.0, 4.0], [0, 3.8, 0], [0, 3.8, 0]), overlay: (g, lt) => fill(g, '#cfefff', bump(0.45, 0.62, 1.1, lt) * 0.55) }),
  // 17: LoopKid gently tapped his shoulder
  shot(17, { fov: 44, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 2.0), [-5.6, 5.5, -0.9], [-5.2, 5.5, -0.7], [-0.8, 4.6, 1.1], [-0.8, 4.6, 1.1]) }),
  // 18: the entire crowd went silent
  shot(18, { fov: 44, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 2.4), [-2.0, 4.6, 1.6], [-2.6, 4.8, 2.4], [-10, 4.2, 12], [-11, 4.2, 13]) }),
  // 19: Gojo slowly removed his blindfold
  shot(19, { fov: 34, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 2.7), [0.6, 5.3, 4.0], [0.35, 5.25, 3.2], GH(5.2).toArray(), GH(5.3).toArray()) }),
  // 20: "Who told you that name?"
  shot(20, { fov: 30, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 1.6), [0.25, 5.25, 2.8], [0.2, 5.25, 2.5], GH(5.2).toArray(), GH(5.2).toArray()) }),
  // 21: LoopKid pointed toward an empty rooftop
  shot(21, { fov: 40, world: SILENT, cam: (c, lt) => { const d = ROOF.clone().sub(TP).setY(0).normalize(), q = v3(-d.z, 0, d.x); const p = TP.clone().addScaledVector(q, 2.4).addScaledVector(d, -1.3).add(v3(0, 3.0 + lt * 0.1, 0)); camAt(c, p, ROOF.clone().add(v3(0, 2, 0)).lerp(TP.clone().add(v3(0, 4.5, 0)), 0.12)); } }),
  // 22: "That guy with the long black hair."
  shot(22, { fov: 38, world: SILENT, cam: (c, lt) => { const d = ROOF.clone().sub(TP).setY(0).normalize(); const h = TP.clone().add(v3(0, 4.4, 0)); camAt(c, h.clone().addScaledVector(d, 3.4 - lt * 0.2).add(v3(0.3, 0.3, 0)), h); } }),
  // 23: Gojo immediately looked up
  shot(23, { fov: 42, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 1.9), [3.4, 4.2, 3.3], [3.1, 4.3, 3.0], [0, 5.3, 0], [0, 5.4, 0]) }),
  // 24: standing there was his best friend, Suguru Geto
  shot(24, { fov: 34, world: SILENT, cam: (c, lt) => { const p0 = v3(-0.9, 7.0, -2.6); const L = ROOF.clone().add(v3(0, 3, 0)); camAt(c, p0.clone().lerp(L, 0.55 * ease(lt / 3.1)), L); } }),
  // 25: a man Gojo had killed years ago
  shot(25, { fov: 30, world: SILENT, cam: (c, lt) => camMove(c, ease(lt / 2.4), [1.45, 6.55, 2.3], [1.2, 6.35, 1.9], GH(5.2).toArray(), GH(5.2).toArray()), overlay: (g) => { const v = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,0.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H); } }),
  // 26: Geto smiled and waved
  shot(26, { fov: 40, world: SILENT, cam: (c, lt) => { const d = v3(Math.sin(GB_RY), 0, Math.cos(GB_RY)); const h = ROOF.clone().add(v3(0, 3.9, 0)); camAt(c, h.clone().addScaledVector(d, 12 - lt * 0.8).add(v3(0, 0.6, 0)), h.clone().add(v3(0, 0.5, 0))); } }),
  // 27: "Long time no see, Satoru."
  shot(27, { fov: 32, world: SILENT, cam: (c, lt) => { const d = v3(Math.sin(GB_RY), 0, Math.cos(GB_RY)); const h = ROOF.clone().add(v3(0, 5.1, 0)); camAt(c, h.clone().addScaledVector(d, 5.6 - lt * 0.35).add(v3(0, 0.1, 0)), h); } }),
];
