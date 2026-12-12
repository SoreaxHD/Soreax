import { makeRoundTree, makeBush, makeFlowers, makeFence, makeMailbox, makeCar, makeHydrant, makeGumball, makePrizeCounter, makeNeonSign, makeAirHockey, makePoster, makeDeskStuff, makeBalloon, makeGift, makeBunting, makeFrame, addClouds, makeBench, makeTrashCan, makeAwning, makeShop, makeFairyLights } from './lib.js';
import { THREE, rng, clamp, lerp, ease, easeOut, v3, makeChar, walk, idle, box, plane, lam, makeRadio, makeHouse, makePineTree, makeBareTree,
  makeStreetLamp, baseScene, addSun, addSnow, buildTown, buildRoom, makeBed, makeDesk, makeLamp, makeCalendar, textPlane, makeCabinet,
  makeClawMachine, makeGlassPanel, makeCandles, wallpaperTex, brickTex, concreteTex, carpetTex, woodTex, sidingTex } from './lib.js';
import * as S from './scribble.js';

export const W = 1080, H = 1920;

// ---------- cast ----------
const ME = { model: 'loopkid', shirt: '#9be020', pattern: null, accent: '#ffffff', pants: '#1c1c1c', jeans: false, shoes: '#151515', shoeAccent: '#151515', hair: '#a6e22a', hairStyle: 'aviator', faceStyle: 'av', sole: '#3a3a3a', skin: '#f7b96b' };
const BRO = { model: 'bro', shirt: '#2e7d32', pattern: 'stripes', accent: '#ffd54f', pants: '#4e342e', jeans: false, hair: '#f2c14e', hairStyle: 'spiky', kid: true, skin: '#f2c6a0' };
const DAD = { model: 'dad', shirt: '#78909c', pattern: 'sweater', accent: '#37474f', pants: '#263238', jeans: false, hair: '#5d4037', hairStyle: 'dad', skin: '#e2b088' };
const MOM = { model: 'mom', shirt: '#f9c74f', pattern: 'buttons', accent: '#b06f00', pants: '#9ec3e6', hair: '#7b3f1d', hairStyle: 'bob', bow: '#ff4f9a', skin: '#efc39d' };
const N1 = { model: 'n1', shirt: '#5e35b1', pattern: 'hoodie', accent: '#d1c4e9', pants: '#212121', hair: '#141414', hairStyle: 'curly', skin: '#8a5636' };
const N2 = { model: 'n2', shirt: '#ef6c00', pattern: 'stripes', accent: '#ffe0b2', pants: '#5d4037', jeans: false, hair: '#e0a96d', hairStyle: 'long', skin: '#d49c6c' };

// ---------- helpers ----------
function camera(fov = 55) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function proj(c, x, y, z) { const v = new THREE.Vector3(x, y, z).project(c); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function nightLights(scene, k = 1) { addSun(scene, { color: '#9fb4ff', intensity: 1.3 * k, pos: [-20, 40, 25], size: 40, hemi: ['#6d7fc4', '#1c1c2c', 1.1 * k] }); scene.add(new THREE.AmbientLight('#2a3260', 0.6 * k)); }
function dayLights(scene) { addSun(scene, { color: '#fff4e0', intensity: 2.6, pos: [25, 45, 30], size: 40, hemi: ['#d6e8ff', '#6b5d48', 1.4] }); }
function roomNight(scene, { wall = '#6f86a6', lampPos = [-4.5, 3.15, -4.5], k = 1 } = {}) {
  buildRoom(scene, { wall, night: true });
  scene.add(new THREE.AmbientLight('#4a5a8a', 0.9 * k));
  scene.add(new THREE.HemisphereLight('#8090c0', '#302418', 0.7 * k));
  const fill = new THREE.PointLight('#ffe2c0', 18 * k, 18, 1.4); fill.position.set(2.5, 6.5, 5); scene.add(fill);
  const d = new THREE.DirectionalLight('#9fb4ff', 1.0 * k); d.position.set(4, 9, 8); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; d.shadow.bias = -0.0005; scene.add(d);
}
const deskRadio = (scene, { x = 0, z = -4.5, red = false } = {}) => { const desk = makeDesk(); place(desk, x, 0, z); scene.add(desk); const r = makeRadio(); place(r.group, x + 0.6, 3.15, z - 0.1); scene.add(r.group); if (red) r.setRed(true); const ds = makeDeskStuff(); place(ds, x + 2.0, 3.15, z - 0.4); scene.add(ds); return r; };

// arcade interior with the claw machine against the back wall and the secret room behind it
function buildArcade(scene, { dim = 1, machineZ = -4.3, doorOpen = 0 } = {}) {
  const floor = plane(24, 40, new THREE.MeshStandardMaterial({ map: carpetTex([5, 8]) }), 0, 0, 12, scene); floor.rotation.x = -Math.PI / 2;
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex([3, 2], '#3b2457') });
  const back = (w, h, x, y) => plane(w, h, wallMat, x, y, -6, scene);
  back(9.65, 10, -7.175, 5); back(9.65, 10, 7.175, 5); back(4.7, 3.05, 0, 8.475); back(4.7, 0.15, 0, 0.075);
  const lw = plane(40, 10, wallMat, -12, 5, 12, scene); lw.rotation.y = Math.PI / 2;
  const rw = plane(40, 10, wallMat, 12, 5, 12, scene); rw.rotation.y = -Math.PI / 2;
  const ceil = plane(24, 40, lam('#141020'), 0, 10, 12, scene); ceil.rotation.x = Math.PI / 2;
  // front wall with entrance doors at z=32
  const fw1 = plane(9.5, 10, wallMat, -7.25, 5, 32, scene); fw1.rotation.y = Math.PI; const fw2 = plane(9.5, 10, wallMat, 7.25, 5, 32, scene); fw2.rotation.y = Math.PI;
  const fw3 = plane(5, 3, wallMat, 0, 8.5, 32, scene); fw3.rotation.y = Math.PI;
  const outside = plane(14, 12, new THREE.MeshBasicMaterial({ color: '#f2e2c4' }), 0, 6, 33.5, scene); outside.rotation.y = Math.PI;
  const doorMat = new THREE.MeshPhongMaterial({ color: '#9fd0ff', transparent: true, opacity: 0.35, shininess: 80 });
  const doors = [];
  for (const side of [-1, 1]) { const pivot = new THREE.Group(); pivot.position.set(side * 2.5, 0, 32); scene.add(pivot); const d = box(2.45, 7, 0.12, doorMat, -side * 1.225, 3.5, 0, pivot); d.castShadow = false; box(2.5, 0.2, 0.15, lam('#ccc'), -side * 1.25, 3.6, 0.1, pivot); pivot.rotation.y = side * doorOpen * 1.4; doors.push(pivot); }
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) { const c = makeCabinet(i * 2 + (side > 0 ? 1 : 0) + 1); place(c, side * 9.6, 0, 1 + i * 4.2, side > 0 ? -Math.PI / 2 : Math.PI / 2); scene.add(c); }
  for (const [x, c] of [[-11.9, '#ff3fa4'], [11.9, '#2fe6ff']]) { const s = box(0.1, 0.18, 38, new THREE.MeshBasicMaterial({ color: c }), x, 8.2, 12, scene); s.castShadow = false; }
  const cm = makeClawMachine(); cm.group.scale.set(1.45, 1, 1.2); place(cm.group, 0, 0, machineZ); scene.add(cm.group);
  for (const x of [-6.2, 6.2]) { const gb = makeGumball(); place(gb, x, 0, -4.8); scene.add(gb); }
  const pc = makePrizeCounter(); place(pc, -7.6, 0, 28, Math.PI / 2); scene.add(pc);
  const ah = makeAirHockey(); place(ah, 4.6, 0, 9, 0.2); scene.add(ah);
  const n1 = makeNeonSign('GAME ZONE', '#ff3fa4', 7, 1.8); place(n1, -11.85, 7, 9, Math.PI / 2); scene.add(n1);
  const n2 = makeNeonSign('PLAY!', '#2fe6ff', 5, 1.6); place(n2, 11.85, 7, 17, -Math.PI / 2); scene.add(n2);
  const n3 = makeNeonSign('★ HIGH SCORE ★', '#ffe23a', 7, 1.4); place(n3, -7.2, 7.6, -5.95); scene.add(n3);
  for (let z = 0; z < 32; z += 6) { const p = plane(3, 0.6, new THREE.MeshBasicMaterial({ color: '#efe6ff' }), 0, 9.95, z, scene); p.rotation.x = Math.PI / 2; }
  for (const [x, z, ry, sd] of [[-11.9, 2.5, Math.PI / 2, 2], [11.9, 6, -Math.PI / 2, 5], [11.9, 24, -Math.PI / 2, 8], [-11.9, 20, Math.PI / 2, 11]]) { const p = makePoster(2.2, 3, sd); place(p, x * 0.995, 7.2, z, ry); scene.add(p); }
  const glass = makeGlassPanel(4.4, 6.6); place(glass, 0, 0, -6.02); scene.add(glass);
  // secret room
  const sf = plane(12, 12, new THREE.MeshStandardMaterial({ map: concreteTex([3, 3], '#4a4f5a') }), 0, 0.01, -12, scene); sf.rotation.x = -Math.PI / 2;
  const sw = new THREE.MeshStandardMaterial({ map: wallpaperTex('#3d3550', 'rgba(255,255,255,0.07)', [6, 2]) }); plane(12, 8, sw, 0, 4, -18, scene); const a = plane(12, 8, sw, -6, 4, -12, scene); a.rotation.y = Math.PI / 2; const b = plane(12, 8, sw, 6, 4, -12, scene); b.rotation.y = -Math.PI / 2;
  const sc = plane(12, 12, lam('#1a1d24'), 0, 8, -12, scene); sc.rotation.x = Math.PI / 2;
  const cold = new THREE.PointLight('#a9c4ff', 40 * dim, 16, 1.6); cold.position.set(0, 7, -11); scene.add(cold);
  { const bn = textPlane('HAPPY BIRTHDAY', 8.5, 1.4, '#d98fb0', '#f5e6ee', '#2a2233', 120); bn.position.set(0, 6.2, -17.92); scene.add(bn);
    scene.add(makeBunting(-5.8, 5.8, 7.7, -17.9, 16, undefined, 0.45));
    for (const [x, z, col, h, sad] of [[-4.9, -16.9, '#c2185b', 5.2, 0], [-4.2, -17.2, '#7b1fa2', 4.4, 0.6], [4.8, -16.8, '#1976d2', 5.4, 0], [5.2, -15.6, '#f9a825', 3.2, 0.8], [-5.3, -9.0, '#388e3c', 4.8, 0.3], [5.3, -8.6, '#d32f2f', 4.0, 0.7]]) { const b = makeBalloon(col, h, sad); place(b, x, 0, z); b.userData.balloon = true; scene.add(b); }
    for (const [x, z, w, c1, c2] of [[-4.6, -15.9, 1.1, '#8e24aa', '#fdd835'], [-3.5, -16.8, 0.8, '#1e88e5', '#ffffff'], [4.3, -16.6, 1.0, '#e53935', '#ffffff'], [3.4, -17.2, 0.7, '#43a047', '#fdd835']]) { const gft = makeGift(w, c1, c2); place(gft, x, 0, z, x * 0.2); scene.add(gft); }
    for (const [x, z, ry, sd] of [[-5.96, -10.5, Math.PI / 2, 11], [-5.96, -14, Math.PI / 2, 12], [5.96, -11.5, -Math.PI / 2, 13], [5.96, -14.8, -Math.PI / 2, 14]]) { const f = makeFrame(1.0, 0.8, sd, '#3e2723'); place(f, x, 4.8 + (sd % 2) * 0.6, z, ry); scene.add(f); } }
  { const wl = makeNeonSign('WELCOME', '#ffe23a', 4.6, 1.2); place(wl, 0, 8.4, 31.9, Math.PI); scene.add(wl);
    for (const [x, sd] of [[-3.8, 21], [3.8, 22]]) { const p = makePoster(1.5, 2.2, sd); place(p, x, 4.8, 31.95, Math.PI); scene.add(p); }
    const fl = makeFairyLights(-11.5, 11.5, 9.7, 31.85, 46, 0.4); scene.add(fl);
    for (const x of [-6.7, 6.7]) { const cab = makeCabinet(x < 0 ? 17 : 18); place(cab, x, 0, 29.5, Math.PI); scene.add(cab); } }
  const candles = makeCandles(420, [10.5, 10], [0, 0.01, -12.6], 7); scene.add(candles);
  const copy = makeChar({ ...ME, expr: 'copy' }); place(copy.root, 0, 0, -9.2); scene.add(copy.root);
  // arcade lights
  scene.add(new THREE.AmbientLight('#4b3b80', 0.9 * dim)); scene.add(new THREE.HemisphereLight('#7a5cc0', '#1a1030', 0.8 * dim));
  const pl1 = new THREE.PointLight('#ff4fb0', 60 * dim, 30, 1.5); pl1.position.set(-6, 8, 6); scene.add(pl1);
  const pl2 = new THREE.PointLight('#3fd8ff', 60 * dim, 30, 1.5); pl2.position.set(6, 8, 16); scene.add(pl2);
  const warm = new THREE.PointLight('#ffd9b8', 30 * dim, 22, 1.4); warm.position.set(1.5, 6.5, 3); scene.add(warm);
  const top = new THREE.DirectionalLight('#d8d0ff', 0.9 * dim); top.position.set(3, 14, 10); top.target.position.set(0, 0, -3); top.castShadow = true; top.shadow.mapSize.set(2048, 2048);
  const tc = top.shadow.camera; tc.left = tc.bottom = -14; tc.right = tc.top = 14; top.shadow.bias = -0.0005; scene.add(top, top.target);
  return { cm, copy, doors, glass, cold, pl1, pl2 };
}
function floatNotes(scene, ox, oy, oz, n = 5, color = '#fff4d0', size = 0.35) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true }); const notes = [];
  for (let i = 0; i < n; i++) { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), mat); h.scale.set(1.25, 0.95, 0.6); g.add(h);
    const st = new THREE.Mesh(new THREE.BoxGeometry(size * 0.22, size * 3.2, size * 0.22), mat); st.position.set(size * 1.05, size * 1.6, 0); g.add(st);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(size * 1.0, size * 0.35, size * 0.22), mat); fl.position.set(size * 1.5, size * 2.9, 0); fl.rotation.z = -0.5; g.add(fl);
    scene.add(g); notes.push(g); }
  return lt => notes.forEach((g, i) => { const u = (lt * 0.42 + i / n) % 1; g.position.set(ox + Math.sin(i * 2.3 + lt * 1.6) * 0.9 + (i - n / 2) * 0.35, oy + u * 3.4, oz + Math.cos(i * 1.7) * 0.4); g.rotation.z = Math.sin(lt * 3 + i) * 0.35; g.scale.setScalar(Math.sin(u * Math.PI)); });
}
const lights = s => { const arr = []; s.traverse(o => { if (o.isLight) arr.push(o); }); return arr; };

// ---------- shots ----------
// every shot: [t0, t1, factory] ; factory() -> { scene, cam, update(lt), overlay(g, lt, t), filter }
export const SHOTS = [
  // In this town, the radio ...
  [0, 1.75, () => {
    const scene = baseScene({ night: true, fogColor: '#0a1030', fogNear: 60, fogFar: 200 }); buildTown(scene); nightLights(scene);
    for (const z of [-10, 10]) { const l = makeStreetLamp(); place(l, -8.5, 0, z); scene.add(l); }
    const c = camera(58);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 1.75), [0.2, 8.5, 26], [0, 7.8, 19], [-16, 7, -10], [-16, 7, -13]); } };
  }],
  // ... plays the one song you'll hear tomorrow.
  [1.75, 3.45, () => {
    const scene = baseScene({ night: true }); roomNight(scene); const lamp = makeLamp(); place(lamp, -1.5, 3.15, -4.6); scene.add(lamp);
    const r = deskRadio(scene); const notes = floatNotes(scene, 0.4, 4.4, -4.3, 5, '#fff0c8', 0.15); const c = camera(50); let rp;
    return { scene, cam: c, update(lt) { notes(lt); camMove(c, ease(lt / 1.7), [1.4, 4.6, 1.6], [0.9, 4.3, 0.4], [0.6, 3.9, -4.6], [0.6, 3.9, -4.6]); rp = proj(c, 0.0, 4.0, -4.1); },
      overlay(g, lt, t) { for (let i = 0; i < 5; i++) { const u = ((lt * 0.5 + i / 5) % 1); const [x, y] = [rp[0] - 260 + i * 120 + Math.sin(lt * 3 + i) * 30, rp[1] - 60 - u * 520]; S.note(g, x, y, 70, { color: '#fff', width: 9, seed: i + 1, t, alpha: Math.sin(u * Math.PI) }); } } };
  }],
  // Most people use it to figure out who they'll spend the day with.
  [3.45, 6.0, () => {
    const scene = baseScene({ night: false }); buildTown(scene, { night: false }); dayLights(scene);
    const tbl = box(2.4, 2.4, 1.6, new THREE.MeshStandardMaterial({ map: woodTex('#9b6b40', { planks: 3 }) }), -6.5, 1.2, 0, scene);
    const r = makeRadio(); place(r.group, -6.3, 2.4, 0, 0.3); r.group.scale.setScalar(0.8); scene.add(r.group);
    const a = makeChar({ ...N1, expr: 'confused' }); place(a.root, -9.3, 0, 1.2, 1.2); scene.add(a.root);
    const b = makeChar({ ...N2, expr: 'smile' }); place(b.root, -4.2, 0, 2.3, -0.6); scene.add(b.root);
    const d = makeChar({ ...DAD, model: 'dad2', shirt: '#00897b', hair: '#222', expr: 'neutral' }); place(d.root, -6.6, 0, -2.2, 0.1); scene.add(d.root);
    const c = camera(55); let pa, pb;
    return { scene, cam: c, update(lt) { idle(a, lt); idle(b, lt + 1); idle(d, lt + 2); a.head.rotation.y = Math.sin(lt * 2) * 0.2; camMove(c, ease(lt / 2.55), [-1.0, 7.5, 17], [-2.4, 7, 14.5], [-6.5, 4.4, 0], [-6.5, 4.4, 0]);
      if (lt > 1.4) { a.setExpr('smile'); b.setExpr('happy'); } pa = proj(c, -9.3, 6.6, 1.2); pb = proj(c, -4.2, 6.6, 2.3); },
      overlay(g, lt, t) { S.question(g, pa[0], pa[1] - 40, 90, { color: '#111', width: 11, seed: 2, t, progress: lt * 3 });
        if (lt > 1.4) { S.heart(g, (pa[0] + pb[0]) / 2, Math.min(pa[1], pb[1]) - 130, 80, { color: '#e0245e', width: 11, seed: 4, t, progress: (lt - 1.4) * 2.5 }); }
        else S.question(g, pb[0], pb[1] - 40, 90, { color: '#111', width: 11, seed: 3, t, progress: lt * 3 - 0.4 }); } };
  }],
  // My dad heard his wedding song
  [6.0, 7.5, () => {
    const scene = baseScene({ night: true }); roomNight(scene, { wall: '#8a7a64' }); const lamp = makeLamp(); place(lamp, -1.6, 3.15, -4.6); scene.add(lamp);
    deskRadio(scene); const notes = floatNotes(scene, 0.4, 4.6, -4.3, 4); const dad = makeChar({ ...DAD, expr: 'smile' }); place(dad.root, 2.6, 0, -2.4, -0.7); scene.add(dad.root);
    const c = camera(52); let rp, hp;
    return { scene, cam: c, update(lt) { notes(lt); idle(dad, lt); dad.head.rotation.z = Math.sin(lt * 3) * 0.12; camMove(c, ease(lt / 1.5), [5.5, 6.4, 9.5], [4.8, 6.0, 8.0], [1.2, 4.4, -3.4], [1.2, 4.2, -3.4]); rp = proj(c, 0.4, 4.3, -4.4); hp = proj(c, 2.6, 6.8, -2.4); if (lt > 0.8) dad.setExpr('happy'); },
      overlay(g, lt, t) { for (let i = 0; i < 3; i++) { const u = (lt * 0.6 + i / 3) % 1; S.note(g, rp[0] - 120 + i * 110, rp[1] - 40 - u * 380, 60, { color: '#fff', width: 9, seed: i + 7, t, alpha: Math.sin(u * Math.PI) }); }
        S.heart(g, hp[0] + 40, hp[1] - 90, 55, { color: '#ff5c8a', width: 10, seed: 9, t, progress: (lt - 0.5) * 2 }); } };
  }],
  // the night before he met my mom.
  [7.5, 9.35, () => {
    const scene = baseScene({ night: false }); buildTown(scene, { night: false }); dayLights(scene);
    const dad = makeChar({ ...DAD, expr: 'smile' }); place(dad.root, -7.6, 0, 2, Math.PI / 2 - 0.55); scene.add(dad.root);
    const mom = makeChar({ ...MOM, expr: 'smile' }); place(mom.root, -3.2, 0, 2, -Math.PI / 2 + 0.55); scene.add(mom.root);
    const c = camera(55); let p;
    return { scene, cam: c, update(lt) { const w = clamp(1 - lt / 0.9); dad.root.position.x = -7.6 + easeOut(lt / 0.9) * 1.6; mom.root.position.x = -3.2 - easeOut(lt / 0.9) * 0.6; if (w > 0) { walk(dad, lt); walk(mom, lt + 1); } else { dad.pose(); mom.pose(); idle(dad, lt); idle(mom, lt); dad.setExpr('happy'); mom.setExpr('happy'); }
      camMove(c, ease(lt / 1.85), [-4.6, 5.8, 16], [-4.9, 5.5, 14], [-4.9, 4.4, 2], [-4.9, 4, 2]); p = proj(c, -4.9, 6.8, 2); },
      overlay(g, lt, t) { if (lt > 0.85) for (let i = 0; i < 3; i++) S.heart(g, p[0] - 110 + i * 110, p[1] - 60 - i % 2 * 60 - (lt - 0.85) * 60, 46 + i * 8, { color: '#ff3d71', width: 10, seed: i + 11, t, progress: (lt - 0.85 - i * 0.12) * 3 }); } };
  }],
  // Last Friday, I turned on my radio
  [9.35, 11.45, () => {
    const scene = baseScene({ night: true }); roomNight(scene); const lamp = makeLamp(); place(lamp, -1.6, 3.15, -4.6); scene.add(lamp);
    const bed = makeBed(); place(bed, -5, 0, 0.5); scene.add(bed); const r = deskRadio(scene, { x: 1.5 }); r.glow.intensity = 0;
    const me = makeChar({ ...ME, expr: 'neutral' }); place(me.root, 2.4, 0, -1.6, Math.PI); scene.add(me.root);
    const c = camera(52); let rp;
    return { scene, cam: c, update(lt) { idle(me, lt); const reach = clamp((lt - 0.6) / 0.7); me.armR.rotation.x = -1.3 * easeOut(reach); me.armR.rotation.z = -0.25 * reach;
      if (lt > 1.4) { r.glow.intensity = 3; } camMove(c, ease(lt / 2.1), [-3.4, 6.6, 3.2], [-2.8, 6.3, 2.2], [1.6, 4.2, -3.6], [1.6, 4.0, -3.8]); rp = proj(c, 2.6, 4.3, -4.4); },
      overlay(g, lt, t) { if (lt > 1.45) S.impact(g, rp[0], rp[1], 110, { color: '#fff', width: 8, seed: 3, t, progress: (lt - 1.45) * 4, alpha: clamp(1 - (lt - 1.7) * 3) }); } };
  }],
  // and heard my little brother singing happy birthday.
  [11.45, 13.6, () => {
    const scene = baseScene({ night: true }); roomNight(scene); const lamp = makeLamp(); place(lamp, -1.5, 3.15, -4.6); scene.add(lamp); deskRadio(scene); const notes = floatNotes(scene, 0.4, 4.4, -4.3, 6, '#ffe28a', 0.15);
    const c = camera(46); let rp;
    return { scene, cam: c, update(lt) { notes(lt); camMove(c, ease(lt / 2.15), [0.9, 4.7, 1.2], [0.7, 4.4, 0.0], [0.6, 3.9, -4.6], [0.6, 3.9, -4.6]); rp = proj(c, 0.6, 4.0, -4.1); },
      overlay(g, lt, t) { S.doodleKid(g, rp[0], rp[1] - 470, 220, { color: '#fff', width: 10, seed: 5, t, progress: lt * 2 });
        for (let i = 0; i < 4; i++) { const u = (lt * 0.55 + i / 4) % 1; S.note(g, rp[0] - 330 + i * 200, rp[1] - 200 - u * 300, 60, { color: '#fff', width: 8, seed: 20 + i, t, alpha: Math.sin(u * Math.PI) }); }
        if (lt > 1.15) S.cake(g, rp[0] + 270, rp[1] - 650, 170, { color: '#fff', width: 9, seed: 6, t, progress: (lt - 1.15) * 2 }); } };
  }],
  // Singing it to me.
  [13.6, 15.25, () => {
    const scene = baseScene({ night: true }); roomNight(scene); const lamp = makeLamp(); place(lamp, -1.5, 3.15, -4.6); scene.add(lamp); deskRadio(scene);
    const me = makeChar({ ...ME, expr: 'confused' }); place(me.root, 0.4, 0, -1.2, 0); scene.add(me.root);
    const c = camera(45); let hp;
    return { scene, cam: c, update(lt) { idle(me, lt); me.head.rotation.z = 0.15 * easeOut(lt / 0.6); camMove(c, ease(lt / 1.65), [0.8, 5.6, 6.2], [0.6, 5.3, 4.6], [0.4, 4.9, -1.2], [0.4, 4.9, -1.2]); hp = proj(c, 0.4, 6.4, -1.2); },
      overlay(g, lt, t) { S.question(g, hp[0] + 250, hp[1] - 40, 150, { color: '#fff', width: 13, seed: 8, t, progress: lt * 2.5 }); S.question(g, hp[0] - 260, hp[1] + 20, 100, { color: '#fff', width: 11, seed: 9, t, progress: lt * 2.5 - 0.8 }); } };
  }],
  // My birthday was six months away.
  [15.25, 16.7, () => {
    const scene = baseScene({ night: true }); roomNight(scene, { k: 0.8 }); const cal = makeCalendar(); place(cal, -3, 5.2, -6.95); scene.add(cal);
    const lamp = makeLamp('#ffd27a', false); place(lamp, -1.5, 3.15, -4.6); scene.add(lamp); deskRadio(scene);
    const c = camera(40); let cp;
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 1.45), [-2.7, 5.4, 0.2], [-2.9, 5.3, -0.8], [-3, 5.0, -7], [-3, 5.0, -7]); cp = proj(c, -3, 5.2, -6.9); },
      overlay(g, lt, t) { S.crayon(g, S.loopPts(cp[0] + 120, cp[1] + 120, 120, 80, 1.3, 2, 0.12, 30), { color: '#e53935', width: 12, seed: 2, t, progress: lt * 2.2 });
        S.crayonText(g, '6 MONTHS?!', W / 2, H * 0.1, 100, { color: '#ffffff', seed: 3, t, rot: -0.06, progress: (lt - 0.5) * 2.5 }); } };
  }],
  // And then I heard him say,
  [16.7, 18.5, () => {
    const scene = baseScene({ night: true }); roomNight(scene, { k: 0.45 }); const r = deskRadio(scene); r.setRed(true); r.glow.intensity = 6;
    const c = camera(46); let rp;
    return { scene, cam: c, update(lt) { const sh = lt > 0.6 ? 0.03 : 0; camMove(c, ease(lt / 1.8), [0.9 + Math.sin(lt * 50) * sh, 4.6, 1.8], [0.7, 4.3, 0.2], [0.6, 3.9, -4.6], [0.6, 3.9, -4.6]); rp = proj(c, 0.6, 4.0, -4.1); r.glow.intensity = 5 + Math.sin(lt * 30) * 2; },
      overlay(g, lt, t) { const rr = rng(S.boil(t)); for (let i = 0; i < 7; i++) { const a = rr() * Math.PI * 2, d = 330 + rr() * 140; const x = rp[0] + Math.cos(a) * d, y = rp[1] + Math.sin(a) * d * 0.8;
          S.crayon(g, [[x, y], [x + 25, y - 30], [x + 50, y + 10], [x + 75, y - 25], [x + 100, y]], { color: '#fff', width: 7, seed: i + 40, t, alpha: 0.85 }); } },
      filter: 'saturate(1.2) brightness(0.9)' };
  }],
  // I know you're in there, bro. You gotta get out.
  [18.5, 21.4, () => {
    const scene = baseScene({ night: true }); roomNight(scene, { k: 0.35 }); const r = deskRadio(scene); r.setRed(true); r.glow.intensity = 8;
    const me = makeChar({ ...ME, expr: 'scared' }); place(me.root, 0.6, 0, -1.2, Math.PI * 0.95); scene.add(me.root);
    const red = new THREE.PointLight('#ff3020', 9, 10, 1.5); red.position.set(-2.5, 4.2, -2.5); scene.add(red);
    const c = camera(42); let hp;
    return { scene, cam: c, update(lt) { me.root.rotation.y = 0.05; camMove(c, ease(lt / 2.9), [0.8, 5.4, 6.4], [0.7, 5.3, 4.6], [0.6, 4.95, -1.2], [0.6, 4.95, -1.2]); hp = proj(c, 0.6, 4.7, -1.2); me.body.position.x = Math.sin(lt * 40) * 0.01; },
      overlay(g, lt, t) { S.reachingHand(g, -40, H * 0.98, hp[0] - 170, hp[1] + 230, 420, { color: '#0b0b0b', width: 18, seed: 3, t, progress: lt / 2.2 });
        S.reachingHand(g, W + 40, H * 0.95, hp[0] + 170, hp[1] + 260, 420, { color: '#0b0b0b', width: 18, seed: 5, t, progress: (lt - 0.4) / 2.2 });
        if (lt > 1.9) { S.exclaim(g, hp[0] + 290, hp[1] - 280, 160, { color: '#fff', width: 14, seed: 4, t }); } },
      filter: 'saturate(1.25) contrast(1.08)' };
  }],
  // The next morning, I followed him to the arcade.
  [21.4, 24.3, () => {
    const scene = baseScene({ night: false }); dayLights(scene);
    const npcs = []; const g = plane(300, 300, new THREE.MeshStandardMaterial({ map: concreteTex([60, 60], '#c4beb3') }), 0, 0, 0, scene); g.rotation.x = -Math.PI / 2;
    const arc = new THREE.Group(); scene.add(arc); arc.position.set(0, 0, -22);
    box(24, 14, 12, new THREE.MeshStandardMaterial({ map: brickTex([6, 4], '#5b2a86') }), 0, 7, 0, arc);
    const sign = textPlane('ARCADE', 14, 3.4); sign.position.set(0, 10.6, 6.05); arc.add(sign);
    plane(5, 6.5, new THREE.MeshPhongMaterial({ color: '#86c5ff', shininess: 90 }), 0, 3.25, 6.05, arc);
    for (const x of [-7.5, 7.5]) { plane(5, 3.5, new THREE.MeshBasicMaterial({ color: x < 0 ? '#ff4fb0' : '#3fd8ff' }), x, 4, 6.05, arc); }
    for (const [x, z] of [[-14, -8], [14, -6], [-16, 8], [15, 10]]) { const tr = makePineTree(1.3, '#2f6b3a'); place(tr, x, 0, z); scene.add(tr); }
    const tree = makePineTree(1.4, '#2f6b3a'); place(tree, -6.4, 0, 5.4); scene.add(tree);
    for (const x of [-11, 11]) { const l = makeStreetLamp(false); place(l, x, 0, -4, x > 0 ? Math.PI : 0); scene.add(l); }
    for (const [x, z, col, ry] of [[-9, -10, '#e53935', 0.1], [9.5, -11, '#1e88e5', -0.2], [13, 2, '#fdd835', 1.5]]) { const car = makeCar(col); place(car, x, 0, z, ry); scene.add(car); }
    for (const [x, z, sd] of [[-18, -2, 1], [18, -16, 2], [-20, -20, 3], [20, 4, 4]]) { const t = makeRoundTree(1.1, sd); place(t, x, 0, z); scene.add(t); }
    for (const x of [-6, -3, 3, 6]) { const b = makeBush(0.9); place(b, x, 0, -15.3); scene.add(b); const f = makeFlowers(10, 2.4, x + 9); place(f, x, 0, -14.4); scene.add(f); }
    const hy = makeHydrant(); place(hy, 4.5, 0, 2); scene.add(hy);
    { const aw = makeAwning(7, '#ff3fa4', '#ffffff'); aw.position.set(0, 7.2, 6.0); arc.add(aw);
      for (const [x, sd] of [[-7.5, 3], [7.5, 9]]) { const p = makePoster(2.4, 3.0, sd); p.position.set(x, 4, 6.1); arc.add(p); }
      const op = textPlane('OPEN', 2.6, 1.0, '#3fff8a', '#ffffff', '#101010', 110); op.position.set(-3.6, 6.3, 6.1); arc.add(op);
      arc.add(makeFairyLights(-12, 12, 13.6, 6.15, 40, 0.5)); for (const x of [-4, 4]) { const bal = makeBalloon(x < 0 ? '#ff3fa4' : '#3fd8ff', 4.6); bal.position.set(x * 0.85, 0, 6.6); arc.add(bal); const b2 = makeBalloon('#ffe23a', 5.2); b2.position.set(x * 0.85 + 0.6, 0, 6.8); arc.add(b2); }
      const bench = makeBench(); place(bench, -10.5, 0, -14.0); scene.add(bench); const tc = makeTrashCan(); place(tc, 8.6, 0, -14.6); scene.add(tc);
      const s1 = makeShop(16, 10, 10, '#f3d9b1', 'PIZZA', '#ff7043', '#e53935'); place(s1, -21, 0, -24, 0.12); scene.add(s1);
      const s2 = makeShop(16, 9, 10, '#cfe8d8', 'DONUTS', '#ff4fb0', '#2e7d32'); place(s2, 21, 0, -24, -0.12); scene.add(s2);
      addClouds(scene, [[-60, 55, -160, 2.2, 1], [10, 70, -200, 2.8, 2], [70, 50, -150, 2.0, 3], [-20, 40, -120, 1.6, 4]]);
      for (const [x, z, o, ry, ph] of [[-7.6, -11.6, N1, 0.6, 0], [11.0, -13.2, N2, -0.4, 1.3], [-4.4, -12.6, { ...DAD, model: 'dad2', shirt: '#00897b', hair: '#222', skin: '#a8724f' }, -0.5, 2]]) { const npc = makeChar({ ...o, expr: 'smile' }); place(npc.root, x, 0, z, ry); scene.add(npc.root); npcs.push([npc, ph]); } }
    const bro = makeChar({ ...BRO, expr: 'neutral' }); place(bro.root, 0.8, 0, -1, Math.PI); scene.add(bro.root);
    const me = makeChar({ ...ME, expr: 'worried' }); place(me.root, -4.6, 0, 6.8, Math.PI * 0.92); scene.add(me.root);
    const c = camera(55);
    return { scene, cam: c, update(lt) { npcs.forEach(([n, ph]) => idle(n, lt + ph)); bro.root.position.z = -1 - lt * 3.2; walk(bro, lt, 0.6, 8); me.body.rotation.z = -0.12 * easeOut(lt); me.root.position.x = -4.6 + easeOut(lt / 1.2) * 0.5;
      camMove(c, ease(lt / 2.9), [-2.6, 5.6, 16.5], [-2.8, 5.4, 15], [0.5, 4.2, -16], [0.5, 4.2, -18]); } };
  }],
  // He walked right past the games
  [24.3, 26.0, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene);
    const bro = makeChar({ ...BRO, expr: 'neutral' }); place(bro.root, 0, 0, 20, Math.PI); scene.add(bro.root);
    const c = camera(55);
    return { scene, cam: c, update(lt) { bro.root.position.z = 20 - lt * 3.6; walk(bro, lt, 0.6, 8); const z = bro.root.position.z; camMove(c, 0, [1.8, 5.8, z + 9.5], [1.8, 5.8, z + 9.5], [0, 3, z - 6], [0, 3, z - 6]); } };
  }],
  // and knocked on the back of a broken claw machine.
  [26.0, 28.45, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene);
    const bro = makeChar({ ...BRO, expr: 'neutral' }); place(bro.root, 3.55, 0, -5.0, -Math.PI / 2); scene.add(bro.root);
    const c = camera(52); let kp;
    return { scene, cam: c, update(lt) { idle(bro, lt); const k = lt > 0.5 ? Math.max(0, Math.sin((lt - 0.5) * 12)) : 0; bro.armR.rotation.x = -0.55 - k * 0.37; bro.armR.rotation.z = 0.0;
      camMove(c, ease(lt / 2.45), [7.5, 6.4, 6.5], [6.6, 6.0, 5.0], [1.2, 3.8, -4.6], [1.4, 3.8, -4.6]); bro.root.updateMatrixWorld(true); const f = bro.armR.localToWorld(v3(0, -1.9, 0)); kp = proj(c, f.x, f.y, f.z); },
      overlay(g, lt, t) { if (lt > 0.6) { const ph = ((lt - 0.5) * 12) % (2 * Math.PI); if (ph < 1.2) S.impact(g, kp[0], kp[1], 70, { color: '#fff', width: 7, seed: Math.floor(lt * 2), t }); } } };
  }],
  // Three knocks, a pause, two more.
  [28.45, 31.5, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene);
    const bro = makeChar({ ...BRO, expr: 'neutral' }); place(bro.root, 3.55, 0, -5.0, -Math.PI / 2); scene.add(bro.root);
    const knocks = [28.62, 28.95, 29.28, 30.62, 30.95];
    const c = camera(40); let kp;
    return { scene, cam: c, update(lt, t) { let k = 0; for (const kt of knocks) { const d = t - kt; if (d > -0.12 && d < 0.12) k = Math.max(k, 1 - Math.abs(d) / 0.12); } bro.armR.rotation.x = -0.55 - k * 0.37; bro.head.rotation.y = 0.2;
      camMove(c, ease((t - 28.45) / 3.05), [7.6, 4.4, 2.4], [6.9, 4.1, 1.6], [2.4, 2.6, -4.8], [2.4, 2.6, -4.8]); bro.root.updateMatrixWorld(true); bro.root.updateMatrixWorld(true); const f = bro.armR.localToWorld(v3(0, -1.9, 0)); kp = proj(c, f.x, f.y, f.z); },
      overlay(g, lt, t) { knocks.forEach((kt, i) => { const d = t - kt; if (d > 0 && d < 0.35) S.impact(g, kp[0], kp[1], 90 + d * 200, { color: '#111', width: 10, seed: i + 1, t, alpha: 1 - d / 0.35 }); });
        const n = knocks.filter(kt => t > kt).length; const label = n <= 3 ? '•'.repeat(n) : '••• ' + '•'.repeat(n - 3);
        S.crayonText(g, label, W / 2, H * 0.2, 140, { color: '#fff', seed: 1, t }); } };
  }],
  // That was our secret knock.
  [31.5, 33.55, () => {
    const scene = baseScene({ night: false }); buildRoom(scene, { wall: '#c9a66b', night: false }); dayLights(scene); scene.add(new THREE.AmbientLight('#fff0d0', 0.25));
    const door = box(3.2, 6.4, 0.3, new THREE.MeshStandardMaterial({ map: woodTex('#8b5a2b', { planks: 3 }) }), 2.2, 3.2, -6.8, scene);
    const me = makeChar({ ...ME, expr: 'happy' }); place(me.root, -1.2, 0, -2.5, 0.4); scene.add(me.root);
    const bro = makeChar({ ...BRO, expr: 'happy' }); place(bro.root, 1.6, 0, -1.8, -0.3); scene.add(bro.root);
    const c = camera(52); let p;
    return { scene, cam: c, update(lt) { idle(me, lt); idle(bro, lt + 1); bro.armR.rotation.x = -1.2 - Math.max(0, Math.sin(lt * 10)) * 0.3; me.armL.rotation.x = -1.2 - Math.max(0, Math.sin(lt * 10 + 1)) * 0.3;
      camMove(c, ease(lt / 2), [0.2, 5.4, 9], [0.2, 5.0, 7.5], [0.2, 3.8, -2], [0.2, 3.8, -2]); p = proj(c, 0.2, 6.6, -2); },
      overlay(g, lt, t) { S.heart(g, p[0], p[1] - 120, 90, { color: '#fff', width: 11, seed: 3, t, progress: lt * 2 }); S.crayon(g, S.loopPts(W / 2, H / 2, W * 0.5, H * 0.49, 1.05, 9, 0.015, 60), { color: '#fff', width: 14, seed: 8, t, progress: lt * 1.5, alpha: 0.9 }); },
      filter: 'sepia(0.6) saturate(1.1) brightness(0.88)', vig: 0.7 };
  }],
  // And something inside knocked back.
  [33.55, 35.65, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { dim: 0.75 });
    const bro = makeChar({ ...BRO, expr: 'neutral' }); place(bro.root, 3.55, 0, -5.0, -Math.PI / 2); scene.add(bro.root);
    const back = [34.65, 34.98, 35.3]; const c = camera(50); let kp, hp; const base = lights(scene).map(l => l.intensity); const L = lights(scene);
    return { scene, cam: c, update(lt, t) { let sh = 0; for (const b of back) { const d = t - b; if (d > 0 && d < 0.18) sh = 1 - d / 0.18; }
      A.cm.group.position.x = Math.sin(t * 90) * 0.12 * sh; A.cm.group.rotation.z = Math.sin(t * 70) * 0.02 * sh;
      if (t > back[0]) { bro.setExpr('shock'); bro.root.position.x = 3.55 + easeOut((t - back[0]) / 0.3) * 1.2; bro.armR.rotation.x = 0; bro.body.rotation.x = -0.15; } else { bro.armR.rotation.x = -0.2; idle(bro, lt); }
      L.forEach((l, i) => { l.intensity = base[i] * (t > back[0] && Math.sin(t * 37) > 0.3 ? 0.55 : 1); });
      camMove(c, ease(lt / 2.1), [7.4, 6.2, 7.5], [6.8, 5.9, 6.2], [1.6, 3.9, -4.6], [1.8, 3.9, -4.6]); kp = proj(c, 0.4, 4.2, -6); hp = proj(c, bro.root.position.x, 5.2, -4.3); },
      overlay(g, lt, t) { back.forEach((b, i) => { const d = t - b; if (d > 0 && d < 0.4) S.impact(g, kp[0] + (i - 1) * 70, kp[1] - i * 40, 120 + d * 250, { color: '#111', width: 13, seed: i + 30, t, alpha: 1 - d / 0.4 }); });
        if (t > back[0]) S.exclaim(g, hp[0] + 10, hp[1] - 200, 150, { color: '#fff', width: 14, seed: 6, t }); } };
  }],
  // We pulled the machine away from the wall.
  [35.65, 37.75, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene);
    const me = makeChar({ ...ME, expr: 'worried' }); scene.add(me.root); const bro = makeChar({ ...BRO, expr: 'worried' }); scene.add(bro.root);
    const c = camera(52);
    return { scene, cam: c, update(lt) { const u = ease(clamp((lt - 0.3) / 1.5)); const z = -4.3 + u * 3.6; A.cm.group.position.z = z;
      place(me.root, -2.9, 0, z + 0.9, Math.PI * 0.75); place(bro.root, 2.9, 0, z + 0.8, -Math.PI * 0.75);
      for (const ch of [me, bro]) { ch.armL.rotation.x = ch.armR.rotation.x = -1.35; ch.body.rotation.x = -0.12; if (u > 0 && u < 1) { ch.legL.rotation.x = Math.sin(lt * 9) * 0.35; ch.legR.rotation.x = -Math.sin(lt * 9) * 0.35; } }
      camMove(c, ease(lt / 2.1), [-8, 7, 8], [-7.5, 6.6, 7], [0, 3.5, -3], [0, 3.5, -3.5]); } };
  }],
  // Behind it was a glass panel.
  [37.75, 39.65, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const me = makeChar({ ...ME, expr: 'shock' }); place(me.root, -3.4, 0, 0.6, Math.PI * 0.9); scene.add(me.root); const bro = makeChar({ ...BRO, expr: 'shock' }); place(bro.root, -1.4, 0, 1.6, Math.PI * 1.05); scene.add(bro.root);
    const c = camera(52); let gp;
    return { scene, cam: c, update(lt) { idle(me, lt); idle(bro, lt); camMove(c, ease(lt / 1.9), [0.8, 7.4, 11], [0.6, 6.6, 8], [0, 3.6, -6], [0, 3.6, -6]); gp = proj(c, 0, 3.5, -6); },
      overlay(g, lt, t) { const r = rng(3); for (let i = 0; i < 6; i++) { const x = gp[0] + (r() - .5) * 520, y = gp[1] + (r() - .5) * 520; const s = 30 + r() * 30; S.crayon(g, [[x - s, y], [x + s, y]], { color: '#fff', width: 6, seed: i, t, progress: (lt - 0.3 - i * 0.1) * 3 }); S.crayon(g, [[x, y - s], [x, y + s]], { color: '#fff', width: 6, seed: i + 9, t, progress: (lt - 0.3 - i * 0.1) * 3 }); } } };
  }],
  // On the other side, I saw myself,
  [39.65, 41.55, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const c = camera(45);
    return { scene, cam: c, update(lt) { idle(A.copy, lt, 0.3); camMove(c, ease(lt / 1.9), [0.2, 5.0, -1.4], [0.1, 5.0, -3.2], [0, 4.6, -9.2], [0, 4.7, -9.2]); },
      filter: 'saturate(0.85) brightness(0.95)' };
  }],
  // wearing the same clothes I had on that morning.
  [41.55, 44.2, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const me = makeChar({ ...ME, expr: 'scared' }); place(me.root, -3.0, 0, -4.4, Math.PI - 0.5); scene.add(me.root); A.copy.root.position.set(-1.0, 0, -7.6); A.copy.root.rotation.y = -0.35;
    const c = camera(48); let a, b;
    return { scene, cam: c, update(lt) { idle(A.copy, lt, 0.3); A.copy.head.rotation.z = -0.1 * easeOut(lt); camMove(c, ease(lt / 2.65), [2.0, 5.6, 1.4], [1.6, 5.3, 0.4], [-2.0, 3.8, -6.2], [-2.0, 3.8, -6.2]); a = proj(c, -3.0, 3, -4.4); b = proj(c, -1.0, 3, -7.6); },
      overlay(g, lt, t) { S.crayon(g, S.loopPts(a[0], a[1], 170, 150, 1.15, 4, 0.1, 30), { color: '#fff', width: 11, seed: 4, t, progress: (lt - 0.5) * 2 });
        S.crayon(g, S.loopPts(b[0], b[1], 95, 85, 1.15, 5, 0.1, 30), { color: '#fff', width: 10, seed: 5, t, progress: (lt - 1.0) * 2 });
        if (lt > 1.5) S.crayonText(g, '=', (a[0] + b[0]) / 2 + 40, (a[1] + b[1]) / 2 - 140, 150, { color: '#fff', seed: 2, t }); } };
  }],
  // Used birthday candles lined up on the floor.
  [44.2, 46.65, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2;
    const c = camera(50);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 2.45), [-4.8, 2.4, -6.8], [-3.4, 2.2, -7.0], [-3.6, 0.2, -12.5], [-2.6, 0.2, -12.5]); },
      filter: 'saturate(0.9)' };
  }],
  // Hundreds of them.
  [46.65, 48.25, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2;
    scene.traverse(o => { if (o.isPointLight && o.position.z < -8) o.intensity *= 0.35; }); scene.children.filter(o => o.userData.balloon && o.position.x < 0).forEach(o => o.visible = false);
    const c = camera(55);
    return { scene, cam: c, update(lt) { A.copy.root.position.set(-0.8, 0, -12.6); A.copy.head.rotation.x = -0.45; A.copy.head.rotation.y = 0.5; camMove(c, ease(lt / 1.6), [5.2, 7.7, -6.6], [4.9, 7.6, -7.0], [-1.2, 0, -13.8], [-1.2, 0, -14.2]); },
      filter: 'saturate(0.9)' };
  }],
  // My brother grabbed my sleeve.
  [48.25, 50.15, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const me = makeChar({ ...ME, expr: 'neutral' }); place(me.root, -0.6, 0, -4.2, Math.PI); scene.add(me.root);
    const bro = makeChar({ ...BRO, expr: 'scared' }); place(bro.root, 1.5, 0, -3.6, -Math.PI * 0.6); scene.add(bro.root);
    const c = camera(50); let gp;
    return { scene, cam: c, update(lt) { const g = easeOut(clamp((lt - 0.4) / 0.35)); bro.armL.rotation.x = -1.5 * g; bro.armL.rotation.y = 0.0; bro.armR.rotation.x = -1.2 * g; me.armR.rotation.x = -0.9 + g * 0.5; if (lt > 0.6) me.setExpr('shock'); if (lt > 0.6) me.head.rotation.y = -0.5 * easeOut((lt - 0.6) / 0.3);
      camMove(c, ease(lt / 1.9), [-6.5, 6.2, 2.5], [-5.6, 5.8, 1.6], [0.4, 3.8, -4.0], [0.4, 3.8, -4.0]); bro.root.updateMatrixWorld(true); const f = bro.armL.localToWorld(v3(0, -1.9, 0)); gp = proj(c, f.x, f.y, f.z); },
      overlay(g, lt, t) { if (lt > 0.55 && lt < 1.2) S.impact(g, gp[0], gp[1], 90, { color: '#fff', width: 8, seed: 2, t, alpha: 1 - (lt - 0.55) / 0.65 }); } };
  }],
  // Don't touch the glass, he said.
  [50.15, 51.75, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7 }); A.cm.group.position.x = 5.2;
    const me = makeChar({ ...ME, expr: 'scared' }); place(me.root, 0.6, 0, -3.7, Math.PI); scene.add(me.root);
    A.copy.root.position.set(0.6, 0, -7.6);
    const c = camera(44);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp(lt / 0.9)); me.armR.rotation.x = -1.45 * u; A.copy.armL.rotation.x = -1.45 * easeOut(clamp((lt - 0.2) / 0.9)); A.copy.setExpr(lt > 0.9 ? 'grin' : 'copy');
      camMove(c, ease(lt / 1.6), [-5.2, 6.4, 4.0], [-4.7, 6.2, 3.0], [-0.2, 4.0, -5.8], [-0.2, 4.0, -5.8]); } };
  }],
  // That's how the first one got behind us.
  [51.75, 54.7, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7, dim: 0.55 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4; A.copy.setExpr('grin');
    const me = makeChar({ ...ME, expr: 'scared' }); place(me.root, -1.3, 0, -3.4, Math.PI); scene.add(me.root);
    const bro = makeChar({ ...BRO, expr: 'scared' }); place(bro.root, 1.0, 0, -3.2, Math.PI); scene.add(bro.root);
    const c = camera(55);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 2.95), [0.3, 6.6, 9], [0.3, 6.2, 7.2], [0, 3.8, -6], [0, 3.8, -6]); },
      overlay(g, lt, t) { S.monster(g, W * 0.24, H * 0.55, 800, { color: '#050505', width: 16, seed: 7, t, progress: lt / 2.6 }); },
      filter: 'saturate(0.85) contrast(1.1) brightness(0.9)', vig: 0.7 };
  }],
  // The arcade door opened.
  [54.7, 56.55, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { dim: 0.6 });
    const spot = new THREE.SpotLight('#fff3d6', 0, 40, 0.5, 0.6, 1); spot.position.set(0, 7, 36); spot.target.position.set(0, 0, 18); scene.add(spot, spot.target);
    const c = camera(55);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.65) / 0.8)); A.doors.forEach((d, i) => d.rotation.y = (i ? 1 : -1) * u * 1.4); spot.intensity = 400 * u;
      camMove(c, ease(lt / 1.85), [0, 4.8, 15], [0, 4.6, 17.5], [0, 3.6, 32], [0, 3.6, 32]); } };
  }],
  // My brother looked toward the entrance and whispered,
  [56.55, 59.0, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7, dim: 0.6 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const bro = makeChar({ ...BRO, expr: 'scared' }); place(bro.root, 1.0, 0, -3.2, Math.PI); scene.add(bro.root);
    const sl = new THREE.PointLight('#fff0d0', 30, 20, 1.5); sl.position.set(2, 5, 6); scene.add(sl);
    const c = camera(42); let hp;
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.2) / 0.5)); bro.root.rotation.y = Math.PI - u * Math.PI * 0.85; if (lt > 1.5) bro.setExpr('whisper');
      camMove(c, ease(lt / 2.45), [-1.6, 4.7, 1.8], [-1.0, 4.5, 0.6], [1.0, 4.3, -3.2], [1.0, 4.3, -3.2]); hp = proj(c, 1.0, 5, -3.2); },
      overlay(g, lt, t) { if (lt > 0.6) S.exclaim(g, hp[0] + 230, hp[1] - 260, 140, { color: '#fff', width: 13, seed: 3, t }); } };
  }],
  // that's you from yesterday.
  [59.0, 61.05, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { dim: 0.45, doorOpen: 1 });
    const fig = makeChar({ ...ME, expr: 'copy' }); place(fig.root, 0, 0, 30.5, Math.PI); scene.add(fig.root);
    const back = new THREE.PointLight('#fff2d6', 45, 25, 1.4); back.position.set(0, 6, 34); scene.add(back);
    const front = new THREE.PointLight('#ffb080', 7, 14, 1.5); front.position.set(0, 4, 26); scene.add(front);
    const c = camera(45);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 2.05), [0, 4.2, 16], [0, 4.4, 20.5], [0, 3.8, 31], [0, 4.0, 31]); } , filter: 'contrast(1.12)', vig: 0.65 };
  }],
  // Hide.
  [61.05, 63.0, () => {
    const scene = baseScene({ night: true }); const A = buildArcade(scene, { machineZ: -0.7, dim: 0.45 }); A.cm.group.position.x = 5.2; A.cm.group.rotation.y = -0.4;
    const me = makeChar({ ...ME, expr: 'scared' }); place(me.root, 1.9, 0, -2.6, -0.3); scene.add(me.root);
    const bro = makeChar({ ...BRO, expr: 'scared' }); place(bro.root, 3.3, 0, -2.9, -0.5); scene.add(bro.root);
    const c = camera(48);
    return { scene, cam: c, update(lt) { me.body.position.y = -0.6; me.legL.rotation.x = me.legR.rotation.x = -0.35; bro.armR.rotation.x = -2.6; bro.armR.rotation.z = 0.6;
      const u = easeOut(clamp(lt / 0.45)); camMove(c, u, [-1.5, 5, 6], [0.9, 4.7, 1.2], [2, 4, -2.6], [1.9, 4.3, -2.6]); },
      always: true, overlay(g, lt) { if (lt > 1.15) { g.fillStyle = `rgba(0,0,0,${clamp((lt - 1.15) / 0.25)})`; g.fillRect(0, 0, W, H); } }, vig: 0.6 };
  }],
];

export const DURATION = 63.0;
