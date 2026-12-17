// Episode 7: Ouroboros, part 1 (the forbidden gate). Times are seconds of the unsped voice (audio/sections.json);
// SPEED in main.js turns them into video time.
import { THREE, clamp, lerp, ease, easeOut, v3, makeChar, walk, ALL_CHARS, rng } from './lib.js';
import { randomPerson, addHelmet, makeSparkles } from './lib2.js';
import * as DUST from './duel.js';
import { buildKingdom, buildCavern, ALTAR, PIV, YAW0, STRIKE, addCrown, addBeard, addStubble, addCape, addHood, makeSpear, makeScepter, makeBlockCrowd, crowdPerson, SOFT } from './world.js';

export const W = 1080, H = 1920;
export const DURATION = 73.79;

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };
const KING = { model: 'auto', shirt: '#8e1b1b', pattern: 'buttons', accent: '#f1c232', pants: '#3e2723', jeans: false, shoes: '#2b1d14', hair: '#e8e0d0', hairStyle: 'dad', skin: '#f0c29b', expr: 'smirk', scale: 1.1 };
const GUARD = (sk) => ({ model: 'auto', shirt: '#455a64', pattern: 'buttons', accent: '#c9a227', pants: '#263238', jeans: false, shoes: '#212121', hair: '#3b2414', hairStyle: 'short', skin: sk, expr: 'angry', scale: 1.1 });
const GIRL = { model: 'auto', shirt: '#4a2a6a', pattern: null, accent: '#c9a227', pants: '#2e1d3e', jeans: false, shoes: '#1b1b1b', hair: '#dcdcf0', hairStyle: 'long', skin: '#f6d2b0', expr: 'angry', scale: 0.95 };
const DAD = { model: 'auto', shirt: '#6f6252', pattern: 'buttons', accent: '#a89a85', pants: '#4e3d30', jeans: false, shoes: '#3e2c22', hair: '#161616', hairStyle: 'spiky', skin: '#f6d2b0', expr: 'worried', scale: 1.12 };
const OLDC = ['#8d6e63', '#6d4c41', '#a1887f', '#7b8a5a', '#5d6d7e', '#9e7b55', '#b0a087', '#6b5b95', '#8a3b3b', '#4e6e5d'];
const oldPerson = (seed) => { const p = randomPerson(seed); const r = rng(seed * 3 + 1); p.shirt = OLDC[(r() * OLDC.length) | 0]; p.pants = ['#4e342e', '#3e3a36', '#5d4037', '#37474f'][(r() * 4) | 0]; p.jeans = false; p.expr = ['neutral', 'worried', 'confused', 'neutral'][(r() * 4) | 0]; return p; };
const SIS_LINE = [[25.47, 26.95]], DAD_LINES = [[56.41, 59.45], [66.65, 69.37]], LK_LINES = [[53.09, 53.97], [63.55, 64.43]];
const speaking = (t, lines) => lines.some(([a, b]) => t >= a && t <= b);
function talk(c, t, base, open, lines) { c.expr = speaking(t, lines) && Math.sin(t * 23) > -0.25 ? open : base; }

// ---------- animation helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
function K(lt, ks) { if (lt <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (lt <= ks[i][0]) { const [a, x] = ks[i - 1], [b, y] = ks[i]; return x + (y - x) * sstep(a, b, lt); } return ks[ks.length - 1][1]; }
const trem = (t, a) => Math.sin(t * 47) * a + Math.sin(t * 31) * a * 0.6;
const backOut = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

// ---------- helpers ----------
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 2000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.rotateZ(Math.sin(t * 47) * amt * 0.05); c.updateMatrixWorld(); }
function ch(o, x, y, z, ry, parent, extra = {}) { const c = makeChar({ ...o, ...extra }); c.root.position.set(x, y, z); c.root.rotation.y = ry; parent.add(c.root); return c; }
const matsOf = (c, f) => c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) f(m); });
const noSwords = (c) => matsOf(c, (m) => { if (/Katana/.test(m.name)) m.visible = false; });
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
function lids(g, u) { if (u >= 1) return; const h = H / 2 * (1 - easeOut(u)); for (const top of [true, false]) { const y0 = top ? 0 : H - h; g.fillStyle = '#000'; g.fillRect(0, y0, W, h); const gr = g.createLinearGradient(0, top ? h : H - h, 0, top ? h + 160 : H - h - 160); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, top ? h : H - h - 160, W, 160); } }
const worldOf = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
function hold(c, obj, arm = 'armR', up = true) { c[arm].add(obj); obj.position.set(0, -2.0, 0.1); obj.rotation.set(up ? 0 : Math.PI / 2, 0, 0); return obj; }
function lk(scene, x, z, ry) { const k = ch(LK, x, 0, z, ry, scene); noSwords(k); return k; }
function goggles(k, v) { matsOf(k, (m) => { if (/Goggle/.test(m.name) && m.emissive) { m.emissive.set('#ff2a1a'); m.emissiveIntensity = v; } }); }
function king(scene, x, y, z, ry) { const c = ch(KING, x, y, z, ry, scene); addCrown(c); addBeard(c, '#eeeeee', 0.9); addCape(c, '#b71c1c', '#f5f5f5'); const s = hold(c, makeScepter(), 'armL'); s.rotation.x = Math.PI; s.position.y = -1.7; return { c, s }; }
function guard(scene, x, z, ry, sk = '#e2b088') { const c = ch(GUARD(sk), x, 0, z, ry, scene); addHelmet(c, '#b0bec5'); addCape(c, '#1a3a6a', null, 2.6); hold(c, makeSpear(), 'armR'); return c; }
function girl(scene, x, z, ry) { const c = ch(GIRL, x, 0, z, ry, scene); const hood = addHood(c, '#4a2a6a'); c.hood = hood; return c; }
function dad(scene, x, z, ry) { const c = ch(DAD, x, 0, z, ry, scene); addStubble(c); return c; }
const kingdom = (o) => { const scene = new THREE.Scene(); const K2 = buildKingdom(scene, o); return { scene, K: K2 }; };
const cave = () => { const scene = new THREE.Scene(); const C = buildCavern(scene); return { scene, C }; };
// the road from the gate to the altar steps
const ROAD0 = v3(0, 0, 58), ROAD1 = v3(ALTAR.x, 0, ALTAR.z - 9); const RDIR = ROAD1.clone().sub(ROAD0).normalize(), RSIDE = v3(-RDIR.z, 0, RDIR.x), RY = Math.atan2(RDIR.x, RDIR.z);
const onRoad = (u, side = 0) => ROAD0.clone().lerp(ROAD1, u).addScaledVector(RSIDE, side);
const sleep = (K2, t) => K2.head.userData.set({ breath: Math.sin(t * 0.9) });
// people in the cave, in rings around LoopKid at the origin (facing him)
function caveCrowd(scene, { r0 = 11, rows = 7, gap = 2.6, seed = 5, skipFront = 0 } = {}) { const r = rng(seed), per = [];
  for (let k = 0; k < rows; k++) { const rr = r0 + k * gap, n = Math.floor(rr * 1.7); for (let i = 0; i < n; i++) { const a = (i + r() * 0.5) / n * Math.PI * 2; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (skipFront && z > 0 && Math.abs(x) < skipFront) continue; per.push(crowdPerson(r, x, z, Math.atan2(-x, -z), true)); } }
  return { tick: makeBlockCrowd(scene, per, { faces: ['neutral', 'worried', 'confused'] }), per }; }
// the inner ring of real people (the ones the camera passes)
const FACES = [...Array.from({ length: 9 }, (_, i) => { const a = -2.75 + i * 0.29; return [Math.cos(a) * 7.2, Math.sin(a) * 7.2]; }), [-7.4, 1.6], [7.4, 1.8], [-4.6, 5.8], [4.8, 5.6]];
function innerRing(scene, seed = 40) { return FACES.map(([x, z], i) => { const o = oldPerson(seed + i); const c = ch(o, x, 0, z, Math.atan2(-x, -z), scene);
  if (i === 1) addBeard(c, '#f0f0f0', 1.3); if (i === 4) addHelmet(c, '#9e9e9e'); if (i === 2) addStubble(c, '#5d4037'); return c; }); }

export const SHOTS = [
  // In this Town... a gigantic serpent named Ouroboros had surrounded the entire kingdom
  [0, 3.9, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 0, 0], size: 130, fog: [300, 900] }); const c = camera(46);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t);
      camMove(c, ease(lt / 3.9), [-40, 300, 175], [-30, 225, 165], [0, 0, 8], [0, 0, 16]); },
      overlay(g, lt) { fill(g, '#000', 1 - lt / 0.6); }, always: true };
  }],
  // ...for over a thousand years. (moss and trees on its back; the head asleep, biting its tail)
  [3.9, 8.0, () => {
    const { scene, K: Kd } = kingdom({ sun: [10, 0, 80], size: 70, clear: [[-26, 70, 7]] }); const c = camera(44);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t);
      camMove(c, ease(lt / 4.1), [40, 22, 54], [-24, 14, 72], [30, 6, 86], [-8, 7.5, 90]); } };
  }],
  // Every year, the king sacrificed one person
  [8.0, 10.3, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 10, 30], size: 60 }); const { c: k } = king(scene, 0, 16, 12.2, 0); const c = camera(36);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); k.expr = 'neutral';
      k.armL.rotation.x = -0.5; k.armR.rotation.x = -0.5 * sstep(0.6, 1.5, lt); k.armR.rotation.z = 1.15 * sstep(0.6, 1.5, lt); k.head.rotation.x = -0.08; k.head.rotation.y = 0.15 * Math.sin(lt * 0.9);
      if (k.cape) k.cape.rotation.x = 0.12 + Math.sin(t * 2.2) * 0.05;
      camMove(c, ease(lt / 2.3), [3.4, 20.2, 21.0], [2.2, 20.6, 18.8], [0, 20.6, 12.2], [0, 20.8, 12.2]); } };
  }],
  // ...to keep it asleep.
  [10.3, 12.5, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 0, 50], size: 80 }); const { c: k } = king(scene, 0, 16, 12.2, 0); const c = camera(40);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t); k.armR.rotation.x = -0.5; k.armR.rotation.z = 1.15; k.armL.rotation.x = -0.5; if (k.cape) k.cape.rotation.x = 0.12 + Math.sin(t * 2.2) * 0.05;
      camMove(c, ease(lt / 2.2), [2.6, 25.6, 3.6], [2.0, 25.0, 4.8], [-2, 6, 80], [-3, 6, 84]); } };
  }],
  // This year, he chose
  [12.5, 13.6, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 10, 30], size: 60 }); const { c: k } = king(scene, 0, 16, 12.2, 0); const c = camera(36);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); k.expr = lt > 0.35 ? 'smirk' : 'neutral';
      k.armR.rotation.x = -1.65 * backOut(clamp((lt - 0.1) / 0.45)); k.armR.rotation.z = 0.15; k.body.rotation.y = 0.12 * sstep(0.1, 0.5, lt); k.head.rotation.x = 0.08; k.armL.rotation.x = -0.5;
      camMove(c, ease(lt / 1.1), [-2.6, 18.6, 18.5], [-2.2, 18.8, 17.6], [0, 21.4, 12.2], [0, 21.5, 12.2]); } };
  }],
  // ...LoopKid.
  [13.6, 15.4, () => {
    const P = onRoad(0.25); const { scene, K: Kd } = kingdom({ sun: [1, 0, 62], size: 40, clear: [[P.x, P.z, 3.4]] }); const k = lk(scene, P.x, P.z, Math.PI); const c = camera(40);
    const near = [[-2.2, -0.8], [2.1, -0.6], [-1.4, 1.8], [1.8, 1.9]].map(([dx, dz], i) => ({ c: ch(randomPerson(60 + i), P.x + dx, 0, P.z + dz, Math.PI, scene), dx, dz }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); beam.position.set(P.x, 30, P.z); scene.add(beam);
    const sp = new THREE.SpotLight('#fff1c8', 0, 90, 0.08, 0.5, 1); sp.position.set(P.x, 70, P.z); sp.target.position.copy(P); scene.add(sp, sp.target);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); const u = sstep(0.15, 0.9, lt);
      Kd.crowd(t, { look: P, off: (p) => { const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); if (d > 14) return [0, 0]; const k2 = u * 3 * (1 - d / 14); return [dx / d * k2, dz / d * k2]; } });
      near.forEach(({ c: n, dx, dz }, i) => { const d = Math.hypot(dx, dz); n.root.position.set(P.x + dx * (1 + u * 1.3), 0, P.z + dz * (1 + u * 1.3)); n.root.rotation.y = Math.atan2(-dx, -dz); n.expr = u > 0.3 ? 'shock' : 'neutral'; if (u < 0.95 && u > 0.05) walk(n, lt + i, 0.4, 7); n.body.rotation.x = -0.12 * u; });
      beam.material.opacity = 0.03 * u; sp.intensity = 160 * u; k.expr = lt > 0.5 ? 'shock' : 'neutral'; k.head.rotation.y = K(lt, [[0.4, 0], [0.8, 0.5], [1.2, -0.5], [1.6, 0]]); k.body.rotation.x = -0.1 * u; k.armL.rotation.z = -0.25 * u; k.armR.rotation.z = 0.25 * u;
      camMove(c, ease(lt / 1.8), [P.x + 1.4, 6.0, P.z - 10.5], [P.x + 0.9, 6.0, P.z - 8.2], [P.x, 5.0, P.z], [P.x, 5.3, P.z]); } };
  }],
  // Thousands gathered as the guards dragged him
  [15.4, 17.5, () => {
    const { scene, K: Kd } = kingdom({ sun: [-3, 0, 68], size: 50 }); const k = lk(scene, 0, 0, RY); const g1 = guard(scene, 0, 0, RY), g2 = guard(scene, 0, 0, RY, '#8a5636'); const c = camera(44);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); const u = 0.18 + lt * 0.05; const P = onRoad(u); Kd.crowd(t, { look: P });
      k.root.position.copy(P); g1.root.position.copy(onRoad(u + 0.04, -2.0)); g2.root.position.copy(onRoad(u + 0.04, 2.0)); [k, g1, g2].forEach((x, i) => walk(x, t + i, i ? 0.6 : 0.3, 7)); k.body.rotation.x = -0.28; k.expr = 'scared';
      camMove(c, ease(lt / 2.1), [24, 72, 26], [20, 64, 32], [-4, 0, 70], [-4, 0, 72]); } };
  }],
  // ...toward the serpent's mouth.
  [17.5, 19.9, () => {
    const CA = onRoad(0.05, -7.5); const { scene, K: Kd } = kingdom({ sun: [-3, 0, 72], size: 45, clear: [0.2, 0.24, 0.28, 0.32, 0.36, 0.4, 0.44].map((u) => { const p = onRoad(u, -5.5); return [p.x, p.z, 3.2]; }) }); const k = lk(scene, 0, 0, RY); const g1 = guard(scene, 0, 0, RY), g2 = guard(scene, 0, 0, RY, '#8a5636'); const c = camera(54);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); const u = 0.28 + lt * 0.07; const P = onRoad(u); Kd.crowd(t, { look: P });
      k.root.position.copy(P); g1.root.position.copy(onRoad(u - 0.04, -2.4)); g2.root.position.copy(onRoad(u - 0.04, 2.4)); g1.root.rotation.y = g2.root.rotation.y = RY;
      walk(g1, t, 0.6, 7); walk(g2, t + 0.5, 0.6, 7); walk(k, t, 0.25, 5); // heels dragging, leaning back, shaking his head
      k.body.rotation.x = -0.32; k.head.rotation.y = Math.sin(t * 7) * 0.35; k.expr = 'scared'; k.armL.rotation.x = k.armR.rotation.x = -0.8; k.armL.rotation.z = -0.65; k.armR.rotation.z = 0.65;
      for (const [gd, sd] of [[g1, 1], [g2, -1]]) { const a = sd > 0 ? gd.armL : gd.armR; a.rotation.x = 0.55; a.rotation.z = sd * 0.35; gd.body.rotation.x = 0.12; }
      const cp = onRoad(u + 0.8, 1.2), lp = onRoad(u - 0.05, 0); camAt(c, v3(cp.x, 7.4, cp.z), v3(lp.x, 3.6, lp.z)); } };
  }],
  // Nobody protested.
  [19.9, 21.9, () => {
    const P0 = onRoad(0.55, 6.6); const { scene, K: Kd } = kingdom({ sun: [8, 0, 68], size: 30, clear: [[P0.x, P0.z, 5.2], [P0.x + RDIR.x * 4, P0.z + RDIR.z * 4, 4]] });
    const row = [-3.4, -1.1, 1.2, 3.5, 5.8].map((o, i) => { const p = P0.clone().addScaledVector(RDIR, o); const n = ch(randomPerson(70 + i), p.x, 0, p.z, RY + Math.PI / 2, scene); return n; }); const kid = ch({ ...randomPerson(91), kid: true }, 0, 0, 0, RY + Math.PI / 2, scene); { const p = P0.clone().addScaledVector(RDIR, 2.35).addScaledVector(RSIDE, -1.2); kid.root.position.copy(p); }
    const c = camera(48);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t, { bow: 0.6 }); row.forEach((n, i) => { n.expr = i === 2 ? 'worried' : 'neutral'; n.head.rotation.x = 0.35 + 0.05 * Math.sin(t + i); n.armL.rotation.z = 0.1; n.armR.rotation.z = -0.1; });
      const mom = row[2]; mom.armL.rotation.x = -1.4; mom.armL.rotation.z = 0.55; kid.expr = 'worried'; // a mother covers her child's eyes
      const a = P0.clone().addScaledVector(RSIDE, -8.2).addScaledVector(RDIR, -1.5), b = P0.clone().addScaledVector(RSIDE, -8.2).addScaledVector(RDIR, 3.5);
      const u = ease(lt / 2.0); camAt(c, a.clone().lerp(b, u).add(v3(0, 5.2, 0)), P0.clone().addScaledVector(RDIR, lerp(0, 3, u)).add(v3(0, 4.8, 0))); } };
  }],
  // Except for a mysterious girl who suddenly shouted...
  [21.9, 25.35, () => {
    const P0 = onRoad(0.6, -9.5); const lane = [-1, 1, 3, 5, 7, 9].map((k) => { const p = P0.clone().addScaledVector(RSIDE, k); return [p.x, p.z, 2.6]; }); const { scene, K: Kd } = kingdom({ sun: [-8, 0, 68], size: 30, clear: lane }); const gl = girl(scene, P0.x, P0.z, RY - Math.PI / 2);
    const ppl = [[-1.6, 1.3], [1.6, 1.4], [-0.8, 3.0], [1.3, -1.4], [-1.5, -1.6]].map(([a, b], i) => { const p = P0.clone().addScaledVector(RDIR, a).addScaledVector(RSIDE, b); return { c: ch(randomPerson(80 + i), p.x, 0, p.z, RY - Math.PI / 2, scene), a, b }; }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t, { bow: 0.4 }); const u = sstep(0.3, 2.6, lt); const gp = P0.clone().addScaledVector(RSIDE, lerp(-2.2, 2.4, u)); gl.root.position.copy(gp); if (u > 0 && u < 1) walk(gl, lt, 0.7, 9);
      ppl.forEach(({ c: n, a, b }, i) => { const near = Math.abs(lerp(-2.2, 2.4, u) - b) < 1.6 && Math.abs(a) < 2 ? 1 : 0; n.body.rotation.z = (a > 0 ? -0.25 : 0.25) * near; n.head.rotation.y = (a > 0 ? 0.5 : -0.5) * sstep(0.5, 2.0, lt); n.expr = near ? 'shock' : 'neutral'; });
      gl.armL.rotation.x += -0.8 * u * (1 - u) * 4; gl.armL.rotation.z = -0.4 * u; gl.expr = 'angry'; if (gl.cape) gl.cape.rotation.x = 0.15 + Math.sin(t * 6) * 0.08 + 0.2 * u;
      const e = P0.clone().addScaledVector(RSIDE, 2.4); camMove(c, ease(lt / 3.4), [e.x + RSIDE.x * 7 + RDIR.x * 1.5, 5.8, e.z + RSIDE.z * 7 + RDIR.z * 1.5], [e.x + RSIDE.x * 4.8 + RDIR.x, 5.6, e.z + RSIDE.z * 4.8 + RDIR.z], [gp.x, 5.0, gp.z], [gp.x, 5.3, gp.z]); } };
  }],
  // "DON'T LET IT SWALLOW HIM!"
  [25.35, 27.6, () => {
    const P0 = onRoad(0.6, -7.3); const lane = [-2, 0, 2, 4, 6, 8].map((k) => { const p = P0.clone().addScaledVector(RSIDE, k); return [p.x, p.z, 3.2]; }); const { scene, K: Kd } = kingdom({ sun: [-8, 0, 68], size: 30, clear: lane }); const gl = girl(scene, P0.x, P0.z, RY - Math.PI / 2 - 0.25); const c = camera(34);
    const bg = [[-1.6, -1.2], [1.8, -1.4], [-2.6, 1.0], [2.4, 1.4]].map(([a, b], i) => { const p = P0.clone().addScaledVector(RDIR, a).addScaledVector(RSIDE, b - 1); return ch(randomPerson(84 + i), p.x, 0, p.z, RY - Math.PI / 2, scene); });
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); Kd.crowd(t, { look: P0 }); talk(gl, t, 'angry', 'shock', SIS_LINE);
      const r = backOut(clamp(lt / 0.35)); gl.armL.rotation.x = -1.75 * r + trem(t, 0.03); gl.armL.rotation.z = -0.15; gl.body.rotation.x = 0.12 * r; gl.head.rotation.x = -0.12 * r; gl.root.position.copy(P0.clone().addScaledVector(RSIDE, 0.6 * easeOut(clamp(lt / 0.4))));
      const hb = sstep(0.4, 1.0, lt); gl.hood.rotation.x = -1.25 * hb; gl.hood.position.z = -0.4 * hb; gl.hood.position.y = -0.2 * hb; if (gl.cape) gl.cape.rotation.x = 0.25 + Math.sin(t * 9) * 0.12; // the hood blows back
      bg.forEach((n, i) => { const tu = sstep(0.3 + i * 0.12, 0.8 + i * 0.12, lt); n.root.rotation.y = RY - Math.PI / 2 + Math.PI * 0.9 * tu * (i % 2 ? 1 : -1) * 0.5; n.expr = tu > 0.5 ? 'shock' : 'neutral'; });
      const f = worldOf(gl.head, 0, 0.7, 0); camAt(c, f.clone().addScaledVector(RSIDE, 5.2).addScaledVector(RDIR, lerp(-1.5, -1.0, lt / 2.2)).add(v3(0, 0.25, 0)), f); shake(c, speaking(t, SIS_LINE) ? 0.05 : 0, t); } };
  }],
  // It was too late.
  [27.6, 28.7, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 0, 84], size: 30 }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { Kd.tick(t); Kd.crowd(t, { look: ALTAR }); const e = backOut(clamp((lt - 0.15) / 0.3)); Kd.head.userData.set({ eye: e, breath: 0 });
      const eye = worldOf(Kd.head.userData.up, -6.1, 5.0, 1.6); camAt(c, eye.clone().add(v3(-lerp(8, 6.5, lt), 1.2, -lerp(15, 12.5, lt))), eye.clone().add(v3(0, -0.5, 0))); shake(c, lt > 0.15 ? 0.08 * (1 - lt) : 0, t); } };
  }],
  [28.7, 29.8, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 0, 80], size: 35, clear: [[-14.8, 64.8, 5], [-11, 70, 4]] }); const k = lk(scene, ALTAR.x, ALTAR.z, Math.atan2(PIV.x - ALTAR.x, PIV.z - ALTAR.z)); k.root.position.y = ALTAR.y; const c = camera(52);
    return { scene, cam: c, update(lt, t) { Kd.tick(t); Kd.crowd(t, { look: ALTAR }); const u = ease(clamp(lt / 1.0)); Kd.head.userData.set({ eye: 1, yaw: STRIKE * u, lift: 7 * u, pitch: -0.4 * u, open: easeOut(clamp(lt / 0.8)) });
      k.expr = 'scared'; k.body.rotation.x = -0.3; k.head.rotation.x = -0.5; k.armL.rotation.x = k.armR.rotation.x = -1.3; k.armL.rotation.z = 0.3; k.armR.rotation.z = -0.3; k.root.position.y = ALTAR.y;
      camMove(c, ease(lt / 1.1), [-15.4, 5.4, 64.2], [-14.6, 5.0, 65.2], [-2, 8, 82], [-2, 10, 83]); shake(c, 0.06, t); } };
  }],
  // Everything went dark.
  [29.8, 32.8, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 0, 80], size: 35 }); const k = lk(scene, ALTAR.x, ALTAR.z, Math.atan2(PIV.x - ALTAR.x, PIV.z - ALTAR.z)); const c = camera(44);
    const { makeDust } = DUST; const du = makeDust(scene, ALTAR.x + 1, ALTAR.z + 1, { s: 1.6, n: 18, y: 1.8 });
    return { scene, cam: c, update(lt, t) { Kd.tick(t); const u = ease(clamp(lt / 0.55)); const cl = sstep(0.4, 0.62, lt); Kd.crowd(t, { look: ALTAR, cheer: 0 });
      Kd.head.userData.set({ eye: 1, yaw: STRIKE, lift: lerp(7, 1.0, u), pitch: lerp(-0.4, 0.12, u), reach: lerp(0, 5.0, u), open: 1 - cl });
      k.root.position.y = ALTAR.y; k.expr = 'scared'; k.body.rotation.x = -0.3; k.armL.rotation.x = k.armR.rotation.x = -2.4; k.root.visible = lt < 0.5; du(lt - 0.6);
      camMove(c, ease(lt / 3), [ALTAR.x - 21, 7, ALTAR.z - 4], [ALTAR.x - 19.5, 6.5, ALTAR.z - 3.5], [ALTAR.x + 3, 6, ALTAR.z + 4], [ALTAR.x + 3, 5.5, ALTAR.z + 4]); shake(c, lt > 0.6 ? 0.25 * Math.max(0, 1 - (lt - 0.6) * 2) : 0, t); },
      overlay(g, lt) { fill(g, '#000', (lt - 1.05) / 0.35); }, always: true };
  }],
  // But when LoopKid opened his eyes,
  [32.8, 35.3, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, 0, Math.PI); const c = camera(36);
    return { scene, cam: c, update(lt, t) { C.tick(t); const o = lt > 1.0; k.expr = o ? (lt > 1.5 ? 'shock' : 'neutral') : 'neutral|blink'; k.head.rotation.y = K(lt, [[1.4, 0], [1.8, 0.45], [2.2, -0.4], [2.5, 0]]); k.head.rotation.x = K(lt, [[0, 0.3], [1.0, 0.15], [1.4, -0.1]]);
      camMove(c, ease(lt / 2.5), [0.6, 5.6, -6.5], [0.4, 5.5, -5.4], [0, 5.3, 0], [0, 5.4, 0]); },
      overlay(g, lt) { lids(g, (lt - 0.15) / 1.1); }, always: true };
  }],
  // ...he was standing inside an enormous underground city.
  [35.3, 38.6, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, 0, Math.PI); const c = camera(50);
    return { scene, cam: c, update(lt, t) { C.tick(t); k.expr = 'shock'; k.head.rotation.x = -0.25; k.head.rotation.y = Math.sin(lt * 1.2) * 0.4; k.armL.rotation.z = -0.2; k.armR.rotation.z = 0.2;
      camMove(c, ease(lt / 3.3), [1.4, 5.6, 6.5], [5, 34, 46], [0, 5, -6], [0, 30, -120]); } };
  }],
  // Hundreds of people surrounded him.
  [38.6, 41.0, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, 0, Math.PI); const cr = caveCrowd(scene, { r0: 12, rows: 9, gap: 2.4 }); const inner = innerRing(scene); const c = camera(46);
    return { scene, cam: c, update(lt, t) { C.tick(t); const u = 1 - ease(clamp(lt / 2.0)); cr.tick(t, { look: v3(0, 0, 0), off: (p) => { const d = Math.hypot(p.x, p.z); return [p.x / d * u * 6, p.z / d * u * 6]; } });
      inner.forEach((n, i) => { const [x, z] = FACES[i]; const s = 1 + u * 0.7; n.root.position.set(x * s, 0, z * s); if (u > 0.02) walk(n, t + i, 0.5, 7); });
      k.expr = 'worried'; k.head.rotation.y = Math.sin(t * 1.5) * 0.5; camMove(c, ease(lt / 2.4), [8, 30, 16], [5, 22, 12], [0, 1, -1], [0, 2, -1]); } };
  }],
  // Every single person who had ever been sacrificed was still alive.
  [41.0, 46.0, () => {
    const { scene, C } = cave(); lk(scene, 0, 0, Math.PI); const cr = caveCrowd(scene, { r0: 12, rows: 8, gap: 2.4 }); const inner = innerRing(scene); const c = camera(42);
    return { scene, cam: c, update(lt, t) { C.tick(t); cr.tick(t, { look: v3(0, 0, 0), cheer: 0.25 });
      inner.forEach((n, i) => { if (i % 3 === 0) { n.armL.rotation.x = -2.6 + Math.sin(t * 6 + i) * 0.25; n.armL.rotation.z = 0.2; } else if (i % 3 === 1) { n.head.rotation.z = Math.sin(t * 2 + i) * 0.12; } else { n.armR.rotation.x = -0.9; n.armR.rotation.z = -0.3; } });
      const a = lerp(-2.6, -0.55, ease(lt / 5.0)); camAt(c, v3(Math.cos(a) * 2.4, 5.6, Math.sin(a) * 2.4), v3(Math.cos(a) * 7.2, 5.3, Math.sin(a) * 7.2)); } };
  }],
  // Suddenly, someone pushed through the crowd.
  [46.0, 48.9, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, 0, Math.PI); const cr = caveCrowd(scene, { r0: 12, rows: 8, gap: 2.4 }); const inner = innerRing(scene); const d = dad(scene, 0, -16, 0); const c = camera(40);
    return { scene, cam: c, update(lt, t) { C.tick(t); const u = clamp(lt / 2.6); const z = lerp(-16, -6.0, u); d.root.position.set(Math.sin(lt * 5) * 0.4 * (1 - u), 0, z); walk(d, t, 0.9, 11); d.body.rotation.x = 0.2; d.expr = 'worried';
      cr.tick(t, { look: v3(0, 0, 0), off: (p) => { const dx = p.x - d.root.position.x, dz = p.z - z, dd = Math.hypot(dx, dz); if (dd > 4.5) return [0, 0]; const k2 = (1 - dd / 4.5) * 2.4; return [dx / dd * k2, 0]; } });
      inner.forEach((n, i) => { const [x, zz] = FACES[i]; const dx = x - d.root.position.x, dz = zz - z, dd = Math.hypot(dx, dz); const push = dd < 3.6 ? (1 - dd / 3.6) : 0; n.root.position.set(x + Math.sign(dx || 1) * push * 2.0, 0, zz); n.body.rotation.z = -Math.sign(dx || 1) * push * 0.5; if (push > 0.1) n.expr = 'shock'; });
      k.expr = 'confused'; camMove(c, ease(lt / 2.9), [2.4, 6.4, 6.2], [1.8, 6.1, 4.8], [-0.4, 5.0, -8], [-0.2, 5.6, -7]); } };
  }],
  // It was his father, who had been sacrificed ten years ago.
  [48.9, 52.8, () => {
    const { scene, C } = cave(); lk(scene, 0, 0, Math.PI); const cr = caveCrowd(scene, { r0: 12, rows: 8, gap: 2.4 }); const inner = innerRing(scene); const d = dad(scene, 0, -6.0, 0); const c = camera(34);
    return { scene, cam: c, update(lt, t) { C.tick(t); cr.tick(t, { look: v3(0, 0, -3) }); d.expr = 'worried'; d.body.position.y = Math.sin(t * 5) * 0.05; d.body.rotation.x = 0.08 + Math.sin(t * 5) * 0.03; d.head.rotation.x = 0.05 * Math.sin(t * 5); // out of breath
      inner.forEach((n) => { n.expr = 'neutral'; }); camMove(c, ease(lt / 3.9), [2.4, 6.2, 2.6], [1.2, 6.2, -0.6], [0, 5.6, -6], [0, 6.0, -6]); } };
  }],
  // "Dad?!"
  [52.8, 54.2, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, 0, Math.PI); dad(scene, 0, -6.0, 0); const c = camera(34);
    return { scene, cam: c, update(lt, t) { C.tick(t); talk(k, t, lt > 0.3 ? 'shock' : 'neutral', 'talk', LK_LINES); const u = backOut(clamp((lt - 0.2) / 0.4)); k.root.position.z = -0.5 * u; k.armL.rotation.x = k.armR.rotation.x = -0.5 * u; k.head.rotation.x = -0.1;
      camMove(c, ease(lt / 1.4), [0.9, 5.6, -5.2], [0.7, 5.5, -4.4], [0, 5.2, 0], [0, 5.3, -0.4]); } };
  }],
  // His father looked terrified.
  [54.2, 56.2, () => {
    const { scene, C } = cave(); lk(scene, 0, -0.5, Math.PI); const d = dad(scene, 0, -6.0, 0); const c = camera(32);
    return { scene, cam: c, update(lt, t) { C.tick(t); d.expr = 'scared'; d.head.rotation.x = -0.18 + trem(t, 0.01); d.body.rotation.x = -0.08 * sstep(0, 0.6, lt); d.armL.rotation.x = d.armR.rotation.x = -0.3 + trem(t, 0.03); d.root.position.z = -6.0 - 0.2 * sstep(0, 0.6, lt);
      camMove(c, ease(lt / 2.0), [-1.0, 6.0, -1.4], [-0.7, 6.0, -2.2], [0, 5.7, -6], [0, 5.7, -6]); } };
  }],
  // "Please tell me you weren't wearing that hat when it swallowed you."
  [56.2, 59.85, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, -0.5, Math.PI); const d = dad(scene, 0, -6.0, 0); const c = camera(44);
    return { scene, cam: c, update(lt, t) { C.tick(t); const u = ease(clamp(lt / 0.7)); d.root.position.z = lerp(-6.0, -3.4, u); if (u < 1) walk(d, t, 0.6, 10); talk(d, t, 'scared', 'talkworried', DAD_LINES);
      d.armL.rotation.x = d.armR.rotation.x = -1.35 * u + trem(t, 0.02); d.armL.rotation.z = 0.35 * u; d.armR.rotation.z = -0.35 * u; d.body.rotation.x = 0.12 * u; d.head.rotation.x = 0.1 + Math.sin(t * 3) * 0.04;
      k.expr = 'worried'; k.head.rotation.x = -0.15; k.body.position.y = -0.06 * u;
      camMove(c, ease(lt / 3.65), [8.4, 6.0, -1.6], [7.4, 5.9, -1.9], [0, 5.2, -2.0], [0, 5.3, -2.0]); } };
  }],
  // LoopKid slowly touched his green aviator cap.
  [59.85, 63.3, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, -0.5, Math.PI); const d = dad(scene, 0, -3.4, 0); const c = camera(42);
    return { scene, cam: c, update(lt, t) { C.tick(t); const u = ease(clamp((lt - 0.4) / 2.2)); k.armL.rotation.x = -2.85 * u; k.armL.rotation.z = 0.7 * u; k.head.rotation.x = -0.12 * u; k.expr = lt > 1.6 ? 'confused' : 'worried';
      d.expr = 'scared'; d.armL.rotation.x = d.armR.rotation.x = -1.2; d.armL.rotation.z = 0.35; d.armR.rotation.z = -0.35;
      camMove(c, ease(lt / 3.45), [-3.2, 5.2, -6.4], [-2.4, 5.6, -5.2], [-0.4, 5.3, -0.5], [-0.4, 5.7, -0.5]); } };
  }],
  // "Why?"
  [63.3, 64.75, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, -0.5, Math.PI); dad(scene, 0, -6.4, 0); const c = camera(40);
    return { scene, cam: c, update(lt, t) { C.tick(t); talk(k, t, 'confused', 'talk', LK_LINES); k.head.rotation.z = 0.15 * sstep(0, 0.4, lt); k.armR.rotation.x = -0.5 * sstep(0.2, 0.6, lt); k.armR.rotation.z = 0.3 * sstep(0.2, 0.6, lt);
      camMove(c, ease(lt / 1.45), [1.2, 5.4, -5.0], [1.0, 5.4, -4.5], [0, 5.1, -0.5], [0, 5.1, -0.5]); } };
  }],
  // His father stepped back.
  [64.75, 66.45, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, -0.5, Math.PI); const d = dad(scene, 0, -3.4, 0); const cr = caveCrowd(scene, { r0: 11, rows: 8, gap: 2.4, skipFront: 0 }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { C.tick(t); const u = ease(clamp(lt / 0.9)); d.root.position.z = lerp(-3.4, -6.2, u); if (u > 0.02 && u < 0.98) { walk(d, t, 0.5, 9); } d.expr = 'scared'; d.armL.rotation.x = d.armR.rotation.x = -0.9; d.body.rotation.x = -0.15;
      cr.tick(t, { look: v3(0, 0, 0), off: (p) => { const dd = Math.hypot(p.x, p.z); const v = ease(clamp((lt - 0.2 - p.lag * 0.3) / 0.8)) * 3; return [p.x / dd * v, p.z / dd * v]; } });
      k.expr = 'confused'; camMove(c, ease(lt / 1.7), [3.6, 7.6, 5.6], [3.2, 8.0, 6.6], [0, 4.4, -3.5], [0, 4.4, -3.5]); } };
  }],
  // "Because that's how the king found us
  [66.45, 68.2, () => {
    const { scene, C } = cave(); const k = lk(scene, 0, -0.5, Math.PI); const d = dad(scene, 0, -6.2, 0); const c = camera(34); const red = new THREE.PointLight('#ff2a1a', 0, 14, 1.6); scene.add(red);
    const dust = makeSparkles(scene, 0, 10, -2, 16, 6, '#d8c8b0', 0.25);
    return { scene, cam: c, update(lt, t) { C.tick(t); talk(d, t, 'scared', 'talkworried', DAD_LINES); d.armR.rotation.x = -1.1; d.armR.rotation.z = -0.2; d.armL.rotation.x = -0.3;
      const g = (0.5 + 0.5 * Math.sin(t * 9)) * sstep(0.3, 0.9, lt); goggles(k, 0.6 + g * 5.0); red.position.copy(worldOf(k.head, 0, 1.4, 1.4)); red.intensity = 160 * g; k.expr = 'worried'; k.head.rotation.x = -0.2; dust(t, sstep(0.5, 1.2, lt));
      camMove(c, ease(lt / 1.75), [1.9, 6.9, -8.8], [1.5, 6.6, -7.8], [0, 5.4, -0.5], [0, 5.5, -0.5]); shake(c, sstep(0.6, 1.4, lt) * 0.03, t); } };
  }],
  // ...last time."
  [68.2, 70.2, () => {
    const { scene, K: Kd } = kingdom({ sun: [0, 10, 30], size: 60 }); const { c: k, s } = king(scene, 0, 16, 12.2, 0); const c = camera(34);
    return { scene, cam: c, update(lt, t) { sleep(Kd, t); Kd.tick(t); const g = sstep(0.2, 0.6, lt) * (0.75 + 0.25 * Math.sin(t * 9)); s.userData.glow(g); k.expr = lt > 0.7 ? 'smirk' : 'neutral';
      k.armL.rotation.x = -0.75; k.armL.rotation.z = 0.35; k.head.rotation.x = 0.25 * sstep(0.5, 1.1, lt); k.head.rotation.y = -0.15 * sstep(0.5, 1.1, lt); if (k.cape) k.cape.rotation.x = 0.12 + Math.sin(t * 2.2) * 0.05;
      camMove(c, ease(lt / 2.0), [-2.6, 19.4, 20.4], [-1.9, 19.8, 18.6], [0, 19.6, 12.2], [0, 20.0, 12.2]); },
      overlay(g, lt) { fill(g, '#000', (lt - 1.65) / 0.25); }, always: true };
  }],
  // To be continued...
  [70.2, DURATION, () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#000'); const c = camera(40); c.position.set(0, 0, 10);
    return { scene, cam: c, vig: 0, update() {}, overlay(g, lt) { fill(g, '#000', 1); const a = clamp((lt - 0.35) / 0.5) * clamp((DURATION - 70.2 - lt) / 0.6);
      g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = 1 + lt * 0.015; g.translate(W / 2, H * 0.42); g.scale(s, s);
      g.font = '900 96px Inter'; g.letterSpacing = '10px'; g.shadowColor = '#3fff7a'; g.shadowBlur = 40; g.fillStyle = '#ffffff'; g.fillText('TO BE', 0, -70); g.fillText('CONTINUED...', 0, 50);
      g.shadowBlur = 0; g.font = '700 40px Inter'; g.letterSpacing = '14px'; g.fillStyle = 'rgba(160,255,190,0.85)'; g.fillText('OUROBOROS · PART 1', 0, 160); g.restore(); }, always: true };
  }],
];
