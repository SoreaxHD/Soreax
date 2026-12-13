// Episode 3: the sword in the stone (King Alden). Times are seconds of the unsped voice (audio/lines.json); SPEED in
// main.js turns them into video time.
import { THREE, rng, clamp, lerp, ease, easeOut, v3, makeChar, walk, idle } from './lib.js';
import { skySphere, SKY_DAY, makeSparkles } from './lib2.js';
import { HOLE, makeSword, makeStone, makeCrown, crownOn, addCape, addKnightGear, makeBag, makeRoll, makeLens, hideGear, makeBeam, makeStatue, buildSquare } from './sword.js';

export const W = 1080, H = 1920;
export const DURATION = 55.0;

// ---------- cast: LoopKid's Roblox model; Alden and the knight their own looks on the same model ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'grin' };
const ALDEN = { model: 'auto', shirt: '#6a1b9a', pattern: 'buttons', accent: '#f5c542', pants: '#4e342e', jeans: false, shoes: '#5d4037', hair: '#e0b04a', hairStyle: 'curly', skin: '#f2c9a0', expr: 'worried', kid: true };
const KNIGHT = { model: 'auto', shirt: '#aab3bd', pattern: 'buttons', accent: '#aab3bd', pants: '#8c959f', jeans: false, shoes: '#5f6670', hair: '#3b2414', hairStyle: 'dad', skin: '#e0b48a', scale: 1.12 };

// Alden's lines (unsped seconds): his mouth moves while he speaks
const ALDEN_LINES = [[7.72, 10.16], [12.43, 15.23], [23.79, 25.75], [40.32, 41.8], [45.9, 49.42]];
function talk(c, t, base, open = 'talk') { const on = ALDEN_LINES.some(([a, b]) => t >= a && t <= b); c.expr = on && Math.sin(t * 23) > -0.25 ? open : base; }

// ---------- helpers ----------
const SW_Y = 2.3;               // the sword's cross-guard when it sits in the stone
const STATUE = [-7, -7.5, 0.6]; // plinth x, z, turn
const BAG = [-1.6, 3.0];        // where the bag lands when LoopKid drops it
const A_POS = [-3.8, 1.0], K_POS = [-1.2, 4.0]; // Alden and LoopKid talking after the rescue
const RY_K = Math.atan2(A_POS[0] - K_POS[0], A_POS[1] - K_POS[1]), RY_A = Math.atan2(K_POS[0] - A_POS[0], K_POS[1] - A_POS[1]);
function camera(fov = 50) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1200); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function ch(o, x, y, z, ry, scene, extra = {}) { const c = makeChar({ ...o, ...extra }); place(c.root, x, y, z, ry); scene.add(c.root); return c; }
function inHand(c, arm, obj, x = 0, y = -2.0, z = 0) { c[arm].add(obj); obj.position.set(x, y, z); return obj; }
function lights(scene, k = 1) { const d = new THREE.DirectionalLight('#fff4e0', 2.6 * k); d.position.set(30, 50, 35); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 200; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; scene.add(d, d.target);
  const h = new THREE.HemisphereLight('#d6e8ff', '#6b5d48', 1.4 * k); scene.add(h); return { sun: d, hemi: h }; }
// the square with the stone (dx = how far it has slid), the sword (lift = how far it is pulled up), the statue
function square({ stoneX = 0, people = 3, seed = 1, sword = true, inside = false } = {}) {
  const scene = new THREE.Scene(); skySphere(scene, SKY_DAY); const L = lights(scene, inside ? 0.8 : 1);
  if (inside) L.hemi.intensity = 0.35; // down in the shaft: only the light that falls in
  const S = buildSquare(scene, { people, seed });
  scene.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 1e-3) o.castShadow = true; }); // cobbles shade the shaft
  const stone = makeStone(); stone.position.x = stoneX; scene.add(stone);
  const st = makeStatue(scene, STATUE[0], STATUE[1], STATUE[2]);
  const sw = sword ? makeSword(13) : null; if (sw) { sw.position.set(0, SW_Y, 0); scene.add(sw); }
  return { scene, S, stone, statue: st, sword: sw, L, people: S.people };
}
function stroll(P, lt) { P.forEach((p, i) => { p.root.position.x += p.dir * 0.035; walk(p, lt + i, 0.45, 6); }); }
function alden(scene, x, y, z, ry, extra = {}) { const a = ch(ALDEN, x, y, z, ry, scene, extra); const crown = makeCrown(); crownOn(a, crown); addCape(a); a.crown = crown; return a; }
function knight(scene, x, z, ry) { const k = ch(KNIGHT, x, 0, z, ry, scene); addKnightGear(k); return k; }
function hang(a, t, yh) { // Alden hanging on the blade by both hands: hands at height yh
  a.root.position.y = yh - 4.8; a.armL.rotation.x = a.armR.rotation.x = -2.95; a.armL.rotation.z = 0.12; a.armR.rotation.z = -0.12;
  a.legL.rotation.x = 0.15 + Math.sin(t * 2.1) * 0.12; a.legR.rotation.x = -0.1 - Math.sin(t * 2.1) * 0.12; a.body.rotation.z = Math.sin(t * 1.3) * 0.04; a.head.rotation.x = -0.65;
}
function prone(k) { k.body.rotation.x = Math.PI / 2; k.armL.rotation.x = k.armR.rotation.x = -Math.PI / 2 + 0.1; k.head.rotation.x = 0.35; } // lying flat, head over the edge, arms down
function shaftLight(scene, y0 = 3.5) { const sp = new THREE.SpotLight('#ffd9a0', 20, 40, 0.22, 0.6, 1.2); sp.position.set(0, y0, 0.3); sp.target.position.set(0, -6, 0); scene.add(sp, sp.target); return sp; }

// ---------- shots ----------
// every shot: [t0, t1, factory] ; factory() -> { scene, cam, update(lt, t), overlay }
export const SHOTS = [
  // LoopKid pulled the sword from the stone ... (a knight tugs at it; LoopKid walks past with a bakery bag)
  [0, 1.7, () => {
    const Q = square({ people: 4, seed: 2 }); const { scene } = Q;
    const kn = knight(scene, 0, -2.2, 0); const k = ch(LK, -4.6, 0, 4.4, Math.PI / 2, scene); const bag = inHand(k, 'armR', makeBag(), 0, -2.95, 0.1);
    const c = camera(50);
    return { scene, cam: c, update(lt) { stroll(Q.people, lt);
      const tug = Math.sin(lt * 9) * 0.5 + 0.5; kn.legR.rotation.x = -1.0; kn.legL.rotation.x = 0.15; kn.body.rotation.x = -0.12 - tug * 0.12; kn.armL.rotation.x = kn.armR.rotation.x = -0.95 + tug * 0.08; kn.armL.rotation.z = 0.32; kn.armR.rotation.z = -0.32; kn.head.rotation.x = 0.25;
      Q.sword.position.y = SW_Y + tug * 0.03; k.root.position.x = -4.6 + lt * 2.6; walk(k, lt, 0.55, 7.5); k.armR.rotation.x = 0.1; k.head.rotation.y = clamp(lt - 0.9) * 0.9;
      camMove(c, ease(lt / 1.7), [1.2, 5.6, 15.5], [0.8, 5.0, 13.5], [-0.8, 3.2, 0], [-0.4, 3.0, 0.4]); } };
  }],
  // ... with two fingers.
  [1.7, 3.5, () => {
    const Q = square({ people: 2, seed: 3 }); const { scene } = Q;
    const kn = knight(scene, 0.6, -2.4, -0.15); const k = ch(LK, -1.5, 0, 1.9, Math.PI, scene); inHand(k, 'armR', makeBag(), 0, -2.95, 0.1);
    const c = camera(40);
    return { scene, cam: c, update(lt) {
      const u = ease((lt - 0.45) / 0.9), lift = u * 0.9; Q.sword.position.y = SW_Y + lift;
      const grab = SW_Y + 0.75 + lift; k.armL.rotation.x = -Math.acos(clamp((4 - grab) / 2, -1, 1)) - 0.12 * clamp(lt / 0.4); k.armL.rotation.z = 0.05; k.head.rotation.x = 0.3 - u * 0.25;
      kn.body.rotation.x = -0.12 * u; kn.armL.rotation.x = kn.armR.rotation.x = -0.6 + u * 0.4; kn.armL.rotation.z = -0.5 * u; kn.armR.rotation.z = 0.5 * u; kn.head.rotation.x = -0.1;
      camMove(c, ease(lt / 1.8), [7.4, 4.6, 8.6], [6.6, 4.4, 7.6], [-0.9, 3.1, 0.6], [-0.9, 3.3, 0.6]); } };
  }],
  // Then something under the town pulled it back.
  [3.5, 7.0, () => {
    const Q = square({ people: 0 }); const { scene } = Q;
    const kn = knight(scene, 1.4, -2.8, -0.3); const k = ch(LK, -1.5, 0, 1.9, Math.PI, scene); inHand(k, 'armR', makeBag(), 0, -2.95, 0.1);
    const c = camera(52);
    return { scene, cam: c, update(lt) {
      const yank = clamp((lt - 1.95) / 0.16), rec = clamp((lt - 2.3) / 0.6); const lift = 0.9 - yank * 1.3;
      Q.sword.position.y = SW_Y + lift + Math.sin(lt * 40) * 0.015 * (lt > 1.2 && lt < 1.95 ? 1 : 0);
      const grab = SW_Y + 0.75 + lift; k.armL.rotation.x = -Math.acos(clamp((4 - grab) / 2, -1, 1)) - 0.12; k.armL.rotation.z = 0.05;
      k.body.rotation.x = yank * 0.32 * (1 - rec * 0.7); k.head.rotation.x = 0.35 + yank * 0.2;
      Q.stone.position.y = yank * (1 - rec) * Math.sin(lt * 60) * 0.05; kn.root.position.z = -2.8 - rec * 0.8; kn.body.rotation.x = -0.15 * yank; kn.armL.rotation.z = -0.6 * yank; kn.armR.rotation.z = 0.6 * yank;
      camMove(c, ease(lt / 3.5), [4.6, 1.6, 7.4], [4.0, 1.4, 6.6], [-0.7, 2.9, 0.6], [-0.8, 2.7, 0.6]); } };
  }],
  // The bag drops. Both hands on the hilt. The stone slides away ... "Hey! I'm still down here!"
  [7.0, 10.4, () => {
    const Q = square({ people: 0 }); const { scene } = Q;
    const k = ch(LK, 0, 0, 1.9, Math.PI, scene); const bag = makeBag(); scene.add(bag); const kn = knight(scene, 2.4, -3.8, -0.5);
    const c = camera(50);
    return { scene, cam: c, update(lt) {
      const drop = clamp(lt / 0.35); bag.position.set(lerp(-1.5, BAG[0], drop), Math.max(0, 1.05 * (1 - drop * drop)), lerp(1.9, BAG[1], drop)); bag.rotation.z = drop * 0.25;
      const both = clamp((lt - 0.15) / 0.2); Q.sword.position.y = SW_Y - 0.4 - clamp((lt - 0.6) / 0.6) * 0.5;
      const grab = Q.sword.position.y + 0.75; const ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = ax; k.armR.rotation.x = lerp(0.1, ax, both); k.armL.rotation.z = 0.5; k.armR.rotation.z = -0.5 * both;
      k.body.rotation.x = -0.12 * clamp((lt - 0.4) / 0.3); k.head.rotation.x = 0.55;
      Q.stone.position.x = ease((lt - 0.45) / 0.9) * 3.8; Q.stone.rotation.y = ease((lt - 0.45) / 0.9) * 0.2;
      kn.body.rotation.x = -0.1; kn.armL.rotation.x = kn.armR.rotation.x = -0.5;
      camMove(c, ease(lt / 3.4), [5.5, 11, 9.5], [4.6, 10, 8], [0.4, 0, 0.6], [0.2, -0.5, 0.4]); } };
  }],
  // LoopKid: "You're the one pulling?" (seen from down in the shaft)
  [10.4, 12.3, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 1.9, Math.PI, scene); const c = camera(55);
    return { scene, cam: c, update(lt) {
      const grab = Q.sword.position.y + 0.75, ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = k.armR.rotation.x = ax; k.armL.rotation.z = 0.5; k.armR.rotation.z = -0.5; k.body.rotation.x = 0.38; k.head.rotation.x = 0.75;
      camMove(c, ease(lt / 1.9), [0.25, -7.5, -0.5], [0.2, -6.6, -0.45], [0, 4, 1.0], [0, 4.2, 1.0]); } };
  }],
  // "Yeah. You're the first one who pulled back." (looking down: the blade disappears into the dark)
  [12.3, 15.6, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 2.7, Math.PI, scene); scene.fog = new THREE.Fog('#050403', 6, 15);
    const c = camera(55);
    return { scene, cam: c, update(lt) {
      const grab = Q.sword.position.y + 0.75, ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = k.armR.rotation.x = ax; k.armL.rotation.z = 0.5; k.armR.rotation.z = -0.5; k.body.rotation.x = 0.08; k.head.rotation.x = 0.6;
      camMove(c, ease(lt / 3.3), [0.45, 7.4, -0.75], [0.4, 6.4, -0.65], [0, -7, 0.15], [0, -8.5, 0.15]); } };
  }],
  // LoopKid lifts the goggles and tilts one lens toward the sun
  [15.6, 16.6, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 1.9, Math.PI, scene); const lens = inHand(k, 'armR', makeLens(), 0, -2.05, 0.15); hideGear(k); const sp = makeSparkles(scene, -1.1, 6.0, 1.2, 6, 0.6, '#fff1b0', 0.6);
    const c = camera(42);
    return { scene, cam: c, update(lt) {
      const up = ease(lt / 0.45); const grab = Q.sword.position.y + 0.75; k.armL.rotation.x = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.z = 0.5;
      k.armR.rotation.x = lerp(0.1, -2.5, up); k.armR.rotation.z = lerp(0, -0.35, up); lens.rotation.x = lerp(0, 0.9, clamp((lt - 0.45) / 0.3)); lens.userData.lens.emissiveIntensity = 0.6 + clamp((lt - 0.6) / 0.15) * 3;
      k.head.rotation.x = -0.25; sp(lt, clamp((lt - 0.6) / 0.2));
      camMove(c, ease(lt / 1.0), [0.9, 4.9, -5.6], [0.8, 4.8, -5.0], [-0.2, 4.7, 1.9], [-0.2, 4.8, 1.9]); } };
  }],
  // LoopKid knew that crooked crown. (the light runs down the blade to a boy holding on to it)
  [16.6, 18.75, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 2.7, Math.PI, scene); hideGear(k); inHand(k, 'armR', makeLens(), 0, -2.05, 0.15).userData.lens.emissiveIntensity = 0.3; scene.fog = new THREE.Fog('#050403', 6, 9);
    const a = alden(scene, 0, 0, -0.42, 0, { expr: 'worried' });
    const beam = makeBeam(14, 0.2, 0.75); beam.position.set(-0.9, 5.4, 2.2); beam.rotation.set(0.22, 0, -0.1); scene.add(beam);
    const sp = shaftLight(scene, 10); const c = camera(50);
    return { scene, cam: c, update(lt, t) {
      const grab = Q.sword.position.y + 0.75, ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = ax; k.armL.rotation.z = 0.5; k.armR.rotation.x = -2.5; k.armR.rotation.z = -0.35; k.body.rotation.x = 0.08; k.head.rotation.x = 0.6;
      const run = easeOut(lt / 1.1); sp.target.position.y = lerp(0, -8, run); scene.fog.far = lerp(9, 28, run); beam.userData.mat.opacity = 0.25 * clamp(lt / 0.2);
      hang(a, t, -6.4 + 0.0); talk(a, t, 'worried');
      camMove(c, ease(lt / 2.15), [0.45, 7.2, -0.75], [0.4, 5.6, -0.6], [0, -6.5, 0.1], [0, -7.0, 0.05]); } };
  }],
  // He'd walked past its statue every day.
  [18.75, 21.6, () => {
    const Q = square({ stoneX: 3.8, people: 3, seed: 4 }); const { scene } = Q;
    const c = camera(46);
    return { scene, cam: c, update(lt) { stroll(Q.people, lt);
      camMove(c, ease(lt / 2.85), [-3.6, 4.6, -0.6], [-3.4, 6.6, -1.4], [-7, 6.4, -7.5], [-7, 8.9, -7.5]); } };
  }],
  // LoopKid: "How long have you been down there?"
  [21.6, 23.65, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 1.9, Math.PI, scene); const c = camera(52);
    return { scene, cam: c, update(lt) {
      const grab = Q.sword.position.y + 0.75, ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = ax; k.armL.rotation.z = 0.5; k.armR.rotation.x = -0.5; k.armR.rotation.z = -0.2; k.body.rotation.x = 0.42; k.head.rotation.x = 0.8;
      camMove(c, ease(lt / 2.05), [-0.3, -4.6, -0.6], [-0.25, -3.9, -0.5], [0, 4.4, 1.3], [0, 4.6, 1.3]); } };
  }],
  // Alden: "Why? Did I miss the tournament?"
  [23.65, 26.3, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const a = alden(scene, -0.35, 0, -0.42, 0.25, { expr: 'confused' }); const sp = shaftLight(scene, 10); sp.target.position.set(0, -8, 0);
    const c = camera(56);
    return { scene, cam: c, update(lt, t) { hang(a, t, -6.4); talk(a, t, 'confused');
      camMove(c, ease(lt / 2.65), [-0.45, -5.5, 1.0], [-0.42, -5.8, 0.95], [-0.38, -7.6, -0.3], [-0.38, -7.6, -0.3]); } };
  }],
  // The knight reaches for the sword again; LoopKid guides the hilt into his hand. "Hold it steady."
  [26.3, 28.6, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0, 1.9, Math.PI, scene); const kn = knight(scene, -3.5, -2.3, 0.6);
    const c = camera(46);
    return { scene, cam: c, update(lt) {
      const step = ease(lt / 0.8); kn.root.position.x = lerp(-3.5, 0, step); kn.root.rotation.y = lerp(0.6, 0, step); if (lt < 0.8) walk(kn, lt, 0.4, 7);
      const reach = ease((lt - 0.5) / 0.5); const grab = Q.sword.position.y + 0.75; kn.armL.rotation.x = kn.armR.rotation.x = lerp(0, -1.1, reach); kn.armL.rotation.z = 0.32 * reach; kn.armR.rotation.z = -0.32 * reach;
      const let_ = ease((lt - 1.3) / 0.4); const ax = -Math.acos(clamp((4 - grab) / 2, -1, 1)); k.armL.rotation.x = lerp(ax, 0.05, let_); k.armR.rotation.x = lerp(ax, 0.05, let_); k.armL.rotation.z = 0.5 * (1 - let_); k.armR.rotation.z = -0.5 * (1 - let_);
      k.root.position.z = 1.9 + let_ * 0.4; k.head.rotation.x = 0.3; k.head.rotation.y = -0.3 * let_;
      camMove(c, ease(lt / 2.3), [9.6, 4.6, 2.4], [8.8, 4.4, 2.0], [0, 2.8, 0], [0, 2.8, 0]); } };
  }],
  // LoopKid lies flat at the edge: "When I say pull, pull slowly."
  [28.6, 31.0, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q; Q.sword.position.y = SW_Y - 0.9;
    const k = ch(LK, 0, 0.5, 5.0, Math.PI, scene); const kn = knight(scene, 0, -2.3, 0);
    const c = camera(46);
    return { scene, cam: c, update(lt) { prone(k); k.head.rotation.x = lt > 1.2 ? -0.35 : 0.35; // looks up at the knight to give the order
      kn.armL.rotation.x = kn.armR.rotation.x = -1.1; kn.armL.rotation.z = 0.32; kn.armR.rotation.z = -0.32; kn.head.rotation.x = 0.35;
      camMove(c, ease(lt / 2.4), [-6.6, 3.0, 6.0], [-6.0, 2.8, 5.4], [0, 0.9, 1.6], [0, 1.0, 1.4]); } };
  }],
  // For the first time in three hundred years, ... (the knight lifts slowly)
  [31.0, 33.6, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q;
    const k = ch(LK, 0, 0.5, 5.0, Math.PI, scene); const kn = knight(scene, 0, -2.3, 0);
    const c = camera(46);
    return { scene, cam: c, update(lt) { prone(k);
      const lift = ease(lt / 2.6) * 1.6; Q.sword.position.y = SW_Y - 0.9 + lift; const grab = Q.sword.position.y + 0.75;
      kn.armL.rotation.x = kn.armR.rotation.x = -1.1 - lift * 0.35; kn.armL.rotation.z = 0.32; kn.armR.rotation.z = -0.32; kn.body.rotation.x = -0.08 - lift * 0.05; kn.head.rotation.x = 0.3;
      camMove(c, ease(lt / 2.6), [-11.2, 5.0, 0.4], [-10.4, 4.6, 1.0], [0, 2.2, -0.6], [0, 2.0, -0.4]); } };
  }],
  // ... someone reached past the sword and took the boy's hand.
  [33.6, 37.2, () => {
    const Q = square({ stoneX: 3.8, people: 0, inside: true }); const { scene } = Q;
    const k = ch(LK, 0, 0.5, 5.0, Math.PI, scene); const a = alden(scene, 0, 0, -0.42, 0, { expr: 'worried' }); const bounce = new THREE.PointLight('#ffd9a8', 9, 7, 1.5); bounce.position.set(0.7, -2.4, 0.7); scene.add(bounce);
    const c = camera(52);
    return { scene, cam: c, update(lt, t) { prone(k);
      const lift = 1.6 + ease(lt / 2.6) * 2.8; Q.sword.position.y = SW_Y - 0.9 + lift; const yh = -6.4 + lift; hang(a, t, yh);
      const reach = ease((lt - 1.4) / 1.0), grip = clamp((lt - 2.5) / 0.15); a.armR.rotation.x = lerp(-2.95, -2.6, reach); a.armR.rotation.z = lerp(-0.12, -0.55, reach); a.head.rotation.x = -0.8;
      k.armR.rotation.z = -0.25 * reach; a.expr = grip > 0 ? 'happy' : 'worried'; a.root.position.z = -0.42 + reach * 0.25;
      camMove(c, 0, [0.55, yh - 3.1, 1.05], [0, 0, 0], [-0.05, yh + 1.1, 0.35], [0, 0, 0]); } };
  }],
  // LoopKid nods; the knight lifts; LoopKid hauls the boy over the edge; they tumble onto the cobbles
  [37.2, 39.3, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q;
    const k = ch(LK, 0, 0.5, 5.0, Math.PI, scene); const kn = knight(scene, 0, -2.3, 0); const a = alden(scene, 0, 0, -0.2, Math.PI, { expr: 'shock' });
    const loose = makeCrown(); scene.add(loose); loose.visible = false;
    const c = camera(50);
    return { scene, cam: c, update(lt, t) {
      const nod = clamp(lt / 0.35), up = ease((lt - 0.35) / 0.7), fall = ease((lt - 1.05) / 0.5);
      Q.sword.position.y = SW_Y - 0.9 + 4.4 + up * 1.2; kn.armL.rotation.x = kn.armR.rotation.x = -2.6 - up * 0.2; kn.armL.rotation.z = 0.25; kn.armR.rotation.z = -0.25; kn.body.rotation.x = -0.15;
      // LoopKid: nods, pulls, rolls back to sitting
      prone(k); k.head.rotation.x = -0.35 + Math.sin(nod * Math.PI) * 0.4; k.body.rotation.x = lerp(Math.PI / 2, 0.3, up); k.root.position.y = lerp(0.5, 0, up); k.root.position.z = 5.0 + up * 0.6;
      if (up > 0) { k.legL.rotation.x = k.legR.rotation.x = -1.45 * up; k.armL.rotation.x = k.armR.rotation.x = lerp(-1.5, -0.9, up); k.armL.rotation.z = 0.3; k.armR.rotation.z = -0.3; }
      // Alden: comes up out of the hole and lands on his back on the cobbles
      a.root.position.y = lerp(-6.8, 0.6, up) - fall * 0.35; a.root.position.z = lerp(-0.2, 2.6, up) + fall * 0.3; a.root.position.x = fall * 0.6; a.body.rotation.x = lerp(0, -Math.PI / 2 + 0.2, fall);
      a.armL.rotation.x = lerp(-2.9, -1.2, up); a.armR.rotation.x = lerp(-2.9, -2.0, up); a.legL.rotation.x = -0.5 * fall; a.legR.rotation.x = -0.9 * fall; a.expr = fall > 0.5 ? 'shock' : 'scared';
      a.crown.visible = lt < 1.2; loose.visible = lt >= 1.2; if (loose.visible) { const u = clamp((lt - 1.2) / 0.9); loose.position.set(0.6 - u * 1.6, 1.4 * Math.sin(Math.min(1, u * 1.6) * Math.PI) * 0.6 + 0.3, 3.2 + u * 0.4); loose.rotation.set(u * 9, 0, Math.PI / 2); }
      camMove(c, ease(lt / 2.1), [-9.4, 5.0, 8.4], [-8.8, 4.6, 7.8], [0, 1.4, 2.2], [0, 1.2, 2.4]); } };
  }],
  // The crooked crown rolls to a stop beside the bakery bag.
  [39.3, 40.3, () => {
    const Q = square({ stoneX: 3.8, people: 0 }); const { scene } = Q; scene.remove(Q.sword);
    const bag = makeBag(); place(bag, BAG[0], 0, BAG[1], 0.25); scene.add(bag); const crown = makeCrown(); scene.add(crown);
    const c = camera(40);
    return { scene, cam: c, update(lt) {
      const u = easeOut(lt / 0.75), x = lerp(1.6, BAG[0] + 1.05, u), wob = clamp((lt - 0.55) / 0.3);
      crown.position.set(x, lerp(0.62, 0.05, wob), BAG[1] + 0.25); crown.rotation.set(0, 0, 0); crown.rotateZ(lerp(Math.PI / 2, 0.08, wob)); crown.rotateY(-u * 7 * (1 - wob));
      camMove(c, ease(lt), [BAG[0] + 2.6, 0.9, BAG[1] + 4.6], [BAG[0] + 2.3, 0.85, BAG[1] + 4.2], [BAG[0] + 0.7, 0.45, BAG[1]], [BAG[0] + 0.7, 0.4, BAG[1]]); } };
  }],
  // He puts his crown back on. Behind him: KING ALDEN THE BRAVE. "They called me brave?"
  [40.3, 42.2, () => {
    const Q = square({ stoneX: 3.8, people: 2, seed: 5 }); const { scene } = Q; scene.remove(Q.sword);
    const a = alden(scene, A_POS[0], 0, A_POS[1], RY_A, { expr: 'confused' }); const k = ch(LK, K_POS[0], 0, K_POS[1], RY_K, scene);
    const bag = makeBag(); place(bag, BAG[0], 0, BAG[1], 0.25); scene.add(bag);
    const c = camera(50);
    return { scene, cam: c, update(lt, t) { stroll(Q.people, lt);
      const on = ease(lt / 0.5); a.armL.rotation.x = a.armR.rotation.x = lerp(-2.7, -0.1, clamp((lt - 0.45) / 0.35)); a.armL.rotation.z = 0.35; a.armR.rotation.z = -0.35;
      a.crown.position.y = lerp(1.9, 1.3, on); a.head.rotation.y = lt > 0.7 && lt < 1.3 ? -1.0 * Math.sin((lt - 0.7) / 0.6 * Math.PI) : 0; talk(a, t, 'confused', 'talkworried');
      camMove(c, ease(lt / 1.9), [-5.4, 4.2, 6.8], [-5.3, 4.1, 6.4], [-4.4, 3.0, -1.6], [-4.4, 3.0, -1.8]); } };
  }],
  // LoopKid: "You held on for three hundred years."
  [42.2, 45.7, () => {
    const Q = square({ stoneX: 3.8, people: 2, seed: 6 }); const { scene } = Q; scene.remove(Q.sword);
    const a = alden(scene, A_POS[0], 0, A_POS[1], RY_A, { expr: 'shock' }); const k = ch(LK, K_POS[0], 0, K_POS[1], RY_K, scene);
    const bag = makeBag(); place(bag, BAG[0], 0, BAG[1], 0.25); scene.add(bag);
    const c = camera(42); const back = [A_POS[0] - Math.sin(RY_A) * 1.6 - 0.9, 4.2, A_POS[1] - Math.cos(RY_A) * 1.6];
    return { scene, cam: c, update(lt) { stroll(Q.people, lt); k.armL.rotation.x = -0.2; k.head.rotation.x = 0.15;
      camMove(c, ease(lt / 3.5), back, [back[0] + 0.25, 4.15, back[2] + 0.3], [K_POS[0], 4.0, K_POS[1]], [K_POS[0], 4.0, K_POS[1]]); } };
  }],
  // Alden looks down at his shoes: "I dropped my sword and went after it. Please don't tell them."
  [45.7, 50.6, () => {
    const Q = square({ stoneX: 3.8, people: 2, seed: 7 }); const { scene } = Q; scene.remove(Q.sword);
    const a = alden(scene, A_POS[0], 0, A_POS[1], RY_A, { expr: 'shy' }); const k = ch(LK, K_POS[0], 0, K_POS[1], RY_K, scene);
    const c = camera(42); const f = [A_POS[0] + Math.sin(RY_A) * 4.6, 3.6, A_POS[1] + Math.cos(RY_A) * 4.6];
    return { scene, cam: c, update(lt, t) { stroll(Q.people, lt); a.head.rotation.x = 0.5; a.armL.rotation.x = a.armR.rotation.x = -0.35; a.armL.rotation.z = 0.5; a.armR.rotation.z = -0.5; talk(a, t, 'shy', 'talkworried');
      camMove(c, ease(lt / 4.9), f, [f[0] - Math.sin(RY_A) * 0.8, 3.3, f[2] - Math.cos(RY_A) * 0.8], [A_POS[0], 3.0, A_POS[1]], [A_POS[0], 3.1, A_POS[1]]); } };
  }],
  // LoopKid breaks the roll in half and hands him a piece: "Your statue. Your story."
  [50.6, 55.0, () => {
    const Q = square({ stoneX: 3.8, people: 3, seed: 8 }); const { scene } = Q; scene.remove(Q.sword);
    const a = alden(scene, A_POS[0], 0, A_POS[1], RY_A, { expr: 'shy' }); const k = ch(LK, K_POS[0], 0, K_POS[1], RY_K, scene);
    const bag = makeBag(); place(bag, BAG[0], 0, BAG[1], 0.25); scene.add(bag);
    const h1 = makeRoll(1), h2 = makeRoll(1); h1.visible = h2.visible = false; inHand(k, 'armR', h1, 0, -2.05, 0.2); inHand(k, 'armL', h2, 0, -2.05, 0.2); h2.rotation.y = Math.PI;
    const c = camera(46);
    return { scene, cam: c, update(lt) { stroll(Q.people, lt);
      const bend = Math.sin(clamp(lt / 0.6) * Math.PI); k.body.rotation.x = bend * 0.45; k.armR.rotation.x = -bend * 0.6;
      const broke = lt > 0.75; bag.userData.roll.visible = !broke; h1.visible = h2.visible = broke;
      const give = ease((lt - 1.0) / 0.5); k.armL.rotation.x = broke ? lerp(-0.9, -1.25, give) : 0; k.armR.rotation.x = broke ? -0.9 : k.armR.rotation.x; k.armL.rotation.z = 0.2;
      if (lt > 1.55 && h2.parent !== a.armR) { a.armR.add(h2); h2.position.set(0, -2.05, 0.2); }
      const takes = ease((lt - 1.3) / 0.4); a.armR.rotation.x = lerp(-0.2, -1.0, takes) + (lt > 1.9 ? ease((lt - 1.9) / 0.4) * 0.5 : 0); a.head.rotation.x = lerp(0.45, -0.1, takes); a.expr = lt > 2.0 ? 'happy' : 'shy';
      camMove(c, ease(lt / 4.4), [-10.0, 4.4, 9.2], [-12.5, 9.0, 12.5], [-2.5, 3.0, 2.5], [-3.5, 4.6, -1.0]); },
      always: true, overlay(g, lt) { if (lt > 3.9) { g.fillStyle = `rgba(0,0,0,${clamp((lt - 3.9) / 0.5)})`; g.fillRect(0, 0, W, H); } } };
  }],
];
