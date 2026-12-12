import { THREE, rng, clamp, lerp, ease, easeOut, v3, makeChar, walk, idle, box, plane, lam, makeHouse, makePineTree, makeRoundTree, makeBush, makeFlowers, makeFence, makeMailbox, makeCar,
  makeStreetLamp, addSun, buildTown, buildRoom, makeBed, makeLamp, grassTex, concreteTex, woodTex, makeFairyLights, makeHydrant, makeBench, makeTrashCan } from './lib.js';
import * as L2 from './lib2.js';
const { skySphere, SKY_DAY, SKY_NIGHT, SKY_DAWN, SKY_GOLD, makeWater, ripples, makePoof, makeSparkles, makeSplash, addLifeJacket, addSash, addCap, addHelmet, makeAngel, randomPerson,
  makeBoat, makeDock, makeRailBridge, makeDam, makeCrack, makeJet, makeChurch, makeDog, makeFerrisWheel, makeTent, makeLantern, makeStringBulbs, makeFootprints, makeCable,
  makeSeaweed, makeFish, makeLightRays, makeBlanket, makeFireTruck, makeTudor, mudTex, sandTex } = L2;

export const W = 1080, H = 1920;

// ---------- cast: LoopKid's Roblox model, every side character its own look (STYLES in model.js) ----------
const KID = { model: 'loopkid', shirt: '#9be020', pattern: null, accent: '#ffffff', pants: '#1c1c1c', jeans: false, shoes: '#151515', shoeAccent: '#151515', hair: '#a6e22a', hairStyle: 'aviator', faceStyle: 'av', sole: '#3a3a3a', expr: 'grin', skin: '#f7b96b', kid: true };
const DAD = { model: 'dad', shirt: '#3d5a80', pattern: 'buttons', accent: '#dfe7f0', pants: '#5d4037', jeans: false, hair: '#5d4037', hairStyle: 'dad', skin: '#f0c29b' };
const MOM = { model: 'mom', shirt: '#f06292', pattern: 'buttons', accent: '#ffe0ec', pants: '#9ec3e6', hair: '#7b3f1d', hairStyle: 'bob', skin: '#efc39d' };
const MAN = { model: 'man', shirt: '#fb8c00', pattern: 'hoodie', accent: '#ffe0b2', pants: '#2d3e66', hair: '#141414', hairStyle: 'curly', skin: '#8a5636' };
const OFFICER = { model: 'officer', shirt: '#1a237e', pattern: 'buttons', accent: '#f5c542', pants: '#1a237e', jeans: false, hair: '#3b2414', hairStyle: 'short', skin: '#d49c6c' };
const MAYOR = { model: 'mayor', shirt: '#161616', pattern: 'buttons', accent: '#ffffff', pants: '#161616', jeans: false, hair: '#9e9e9e', hairStyle: 'short', skin: '#e2b088' };
const GIRL = { model: 'girl', shirt: '#ffd54f', pattern: 'stripes', accent: '#ff7043', pants: '#5e35b1', hair: '#e0a96d', hairStyle: 'long', skin: '#f6d2b0', kid: true };

// ---------- helpers ----------
function camera(fov = 55) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1200); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function ch(o, x, y, z, ry, scene, extra = {}) { const c = makeChar({ ...o, ...extra }); place(c.root, x, y, z, ry); scene.add(c.root); return c; }
function sceneDay() { const s = new THREE.Scene(); skySphere(s, SKY_DAY); return s; }
function dayLights(scene, k = 1) { addSun(scene, { color: '#fff4e0', intensity: 2.6 * k, pos: [30, 50, 35], size: 45, hemi: ['#d6e8ff', '#6b5d48', 1.4 * k] }); }
function goldLights(scene) { addSun(scene, { color: '#ffcf8a', intensity: 2.8, pos: [-40, 18, 30], size: 45, hemi: ['#ffd9b0', '#5a4636', 1.2] }); }
function nightLights(scene, k = 1) { addSun(scene, { color: '#9fb4ff', intensity: 1.4 * k, pos: [-20, 40, 25], size: 50, hemi: ['#6d7fc4', '#1c1c2c', 1.1 * k] }); scene.add(new THREE.AmbientLight('#2a3260', 0.6 * k)); }
function sitPose(c) { c.legL.rotation.x = c.legR.rotation.x = -1.45; }
const ticks = []; // per-shot water tickers
function waterIn(scene, o) { const w = makeWater(o?.w || 600, o?.d || 600, o); scene.add(w); return w; }
function grassLand(scene, x, z, w, d, y = 0.6, color = '#5c9a42') { const g = box(w, 4, d, new THREE.MeshStandardMaterial({ map: grassTex([w / 5, d / 5], color) }), x, y - 2, z, scene); return g; }
function shoreTown(scene, { z0 = 30, night = false } = {}) { // lakeside town on the south shore, rising up a hill
  grassLand(scene, 0, z0 + 120, 600, 240);
  const beach = box(600, 1, 6, new THREE.MeshStandardMaterial({ map: concreteTex([60, 1], '#d8c9a4', false) }), 0, 0.1, z0 + 2, scene);
  const r = rng(4); const walls = ['#f3ead8', '#e8d6c0', '#f1e3c6', '#e6cfc9', '#d8e0e6'], roofs = ['#6d4c41', '#5b2f2a', '#38404a', '#4a3426'];
  for (let row = 0; row < 4; row++) for (let i = -4; i <= 4; i++) { const x = i * 32 + (row % 2) * 16, z = z0 + 20 + row * 28, y = 0.6 + row * 6;
    if (row > 0) box(32, row * 6, 28, new THREE.MeshStandardMaterial({ map: grassTex([4, 4], '#5c9a42') }), x, row * 3 + 0.6 - 0.01, z, scene);
    const hs = (i + row) % 2 ? makeTudor({ wall: walls[(i + 5 + row) % 5], roof: roofs[(i + 9) % 4] }) : makeHouse({ wall: walls[(i + 7) % 5], roof: roofs[(i + row) % 4], lit: night }); hs.scale.setScalar((i + row) % 2 ? 1.35 : 2.2); hs.position.set(x, y, z); hs.rotation.y = Math.PI; scene.add(hs);
    const t = (i + row) % 3 ? makeRoundTree(1.5, i + row * 3) : makePineTree(1.8); t.position.set(x + 16, y, z - 11); scene.add(t); }
}
function bridgeAt(scene, z = -40) { const B = makeRailBridge(90, 9); B.group.position.set(0, 0, z); B.group.scale.setScalar(1.8); scene.add(B.group); return B; }
function farShore(scene, z = -140) { grassLand(scene, 0, z - 60, 600, 120, 0.6, '#4f8a3a'); const r = rng(9); for (let i = 0; i < 40; i++) { const t = r() < 0.5 ? makePineTree(1.6 + r()) : makeRoundTree(1.4 + r() * 0.6, i); t.position.set(-200 + i * 10 + r() * 4, 0.6, z - 4 - r() * 30); scene.add(t); } }
function underwater(scene, { color = '#0f5566', density = 0.045, night = false } = {}) { scene.background = new THREE.Color(color); scene.fog = new THREE.FogExp2(color, density);
  const fl = plane(300, 300, new THREE.MeshStandardMaterial({ map: sandTex([30, 30]) }), 0, 0, 0, scene); fl.rotation.x = -Math.PI / 2;
  const a = new THREE.HemisphereLight(night ? '#4b6aa8' : '#9feaf2', '#0b2a33', night ? 1.0 : 1.6); scene.add(a); const d = new THREE.DirectionalLight(night ? '#7f9cff' : '#c8fbff', night ? 0.8 : 1.6); d.position.set(5, 40, 10); d.castShadow = true; scene.add(d);
  const r = rng(6); for (let i = 0; i < 40; i++) { const s = makeSeaweed(2 + r() * 3, r() < 0.5 ? '#2e7d4f' : '#4a8f3a'); s.position.set((r() - 0.5) * 60, 0, (r() - 0.5) * 60); scene.add(s); }
  const fish = []; for (let i = 0; i < 12; i++) { const f = makeFish(['#ffa726', '#ffd54f', '#4fc3f7'][i % 3]); f.userData.p = [(r() - 0.5) * 30, 3 + r() * 10, (r() - 0.5) * 30, r() * 6]; scene.add(f); fish.push(f); }
  const rays = makeLightRays(scene, 10, 40, 30, night ? '#7f9cff' : '#c8fbff');
  const bub = []; const bm = new THREE.MeshStandardMaterial({ color: '#dff7ff', transparent: true, opacity: 0.6, roughness: 0.1 }); bm.userData.keep = true; for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + r() * 0.12, 8, 6), bm); b.userData.p = [(r() - 0.5) * 20, r() * 20, (r() - 0.5) * 20, r()]; scene.add(b); bub.push(b); }
  return (t) => { rays(t); fish.forEach((f, i) => { const [x, y, z, ph] = f.userData.p; const a = t * 0.3 + ph; f.position.set(x + Math.cos(a) * 6, y + Math.sin(t + ph) * 0.4, z + Math.sin(a) * 6); f.rotation.y = -a; }); bub.forEach(b => { const [x, y, z, ph] = b.userData.p; b.position.set(x + Math.sin(t * 2 + ph * 9) * 0.2, (y + t * 2.5) % 22, z); }); };
}
function sunkenHouses(scene) { const r = rng(3); for (let i = 0; i < 6; i++) { const h = makeHouse({ wall: '#7d8c86', roof: '#3d4a47', lit: false }); h.scale.setScalar(2); h.position.set(-60 + i * 24 + r() * 3, 0, -14 - (i % 2) * 26); h.rotation.y = r() * 0.6 - 0.3; scene.add(h); } }
function fairground(scene, { cx = 0, cz = 0, crowd = 40, seed = 1, avoid = [] } = {}) { const F = { chars: [], avoid: avoid.concat([[-30, 2], [-10, 6], [10, 0], [30, 4], [-30, 16], [18, 14]].map(([x, z]) => [cx + x, cz + z, 2.8])) };
  const lot = plane(160, 120, new THREE.MeshStandardMaterial({ map: grassTex([30, 24], '#4f8a3a') }), cx, 0.02, cz, scene); lot.rotation.x = -Math.PI / 2;
  const fw = makeFerrisWheel(19); place(fw.group, cx + 24, 0, cz - 22, 0.2); scene.add(fw.group); F.wheel = fw;
  [['#e53935', '#ffffff', -28, -16], ['#1e88e5', '#ffffff', -6, -30], ['#8e24aa', '#ffe23a', 6, -10], ['#43a047', '#ffffff', -48, 12], ['#fb8c00', '#ffffff', 44, 10]].forEach(([a, b, x, z]) => { const t = makeTent(a, b, 7, 13); t.position.set(cx + x, 0, cz + z); scene.add(t); F.tents = (F.tents || []).concat([[cx + x, cz + z]]); });
  scene.add(makeStringBulbs([[cx - 30, 7, cz - 2], [cx - 10, 7, cz + 4], [cx + 10, 7, cz - 2], [cx + 30, 7, cz + 4]], undefined, 1.2, 14));
  scene.add(makeStringBulbs([[cx - 30, 7, cz + 16], [cx - 6, 7, cz + 20], [cx + 18, 7, cz + 14]], undefined, 1.2, 14));
  for (const [x, z] of [[-30, 2], [-10, 6], [10, 0], [30, 4], [-30, 16], [18, 14]]) { const l = makeLantern(); place(l, cx + x, 0, cz + z); l.scale.setScalar(1.7); scene.add(l); }
  const r = rng(seed); const placed = []; const free = (x, z) => F.tents.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 11) && Math.hypot(x - cx - 24, z - cz + 22) > 8 && placed.every(([px, pz]) => Math.hypot(x - px, z - pz) > 4.2) && (F.avoid || []).every(([px, pz, rr]) => Math.hypot(x - px, z - pz) > rr); for (let i = 0; i < crowd; i++) { const c = makeChar(randomPerson(seed * 100 + i)); let x, z, tries = 0; do { x = cx + (r() - 0.5) * 50; z = cz + (r() - 0.3) * 30; } while (!free(x, z) && ++tries < 200); if (!free(x, z)) continue; placed.push([x, z]); place(c.root, x, 0, z, Math.PI + (r() - 0.5) * 1.2); scene.add(c.root); F.chars.push(c); }
  return F; }

const CH_Z = -48, CH_S = 2;
function bigChurch(scene, x, z, ry, s = CH_S) { const C = makeChurch(); place(C.group, x, 0, z, ry); C.group.scale.setScalar(s); scene.add(C.group); C.group.updateMatrixWorld(true); C.bp = new THREE.Vector3(); C.bell.getWorldPosition(C.bp); return C; }
function cablePts(C) { const b = C.bp; return [[b.x, b.y - 3.6, b.z], [b.x + 0.6, b.y - 5.2, b.z + 5], [1.2, 16, -21.8], [1.8, 4, -15.5], [2.1, 0.4, -10], [2.3, 0.3, -4], [2.6, 0.3, 4], [3.1, 1.0, 18], [3.5, 3.6, 21.7]]; }
// ---------- shots ----------
// every shot: [t0, t1, factory] ; factory() -> { scene, cam, update(lt, t), filter, overlay }
export const SHOTS = [
  // In this town, everyone has a guardian angel.
  [0, 3.15, () => {
    const scene = sceneDay(); buildTown(scene, { night: false }); dayLights(scene); scene.children.filter(o => o.userData.car && o.position.z > -34 && o.position.z < 22).forEach(o => scene.remove(o));
    const ppl = [[MOM, -6.0, 6], [MAN, 6.0, -2], [GIRL, -6.0, -6], [randomPerson(5), 6.0, 10], [randomPerson(8), -6.0, -16]]; const P = [];
    for (const [o, x, z] of ppl) { const c = ch(o, x, 0, z, Math.PI, scene); const a = makeAngel(); a.root.scale.setScalar(1.05); place(a.root, x - Math.sign(x) * 0.2, 1.2, z + 2.6, Math.PI); scene.add(a.root); a.setOpacity(0.5); P.push([c, a, z]); }
    const sp = P.map(([c, a, z]) => makeSparkles(scene, a.root.position.x, 6, z + 2.6, 6, 1.4, '#fff3b0', 0.45));
    const c = camera(55);
    return { scene, cam: c, update(lt) { P.forEach(([p, a, z], i) => { p.root.position.z = z - lt * 2.2; a.root.position.z = z + 2.6 - lt * 2.2; walk(p, lt + i, 0.5, 7); a.flap(lt + i); a.root.position.y = 1.2 + Math.sin(lt * 2 + i) * 0.2; }); sp.forEach(f => f(lt));
      camMove(c, ease(lt / 3.15), [0, 15, 30], [0, 12, 24], [0, 4, -4], [0, 4, -8]); } };
  }],
  // You can't see them. You can't hear them.
  [3.15, 5.9, () => {
    const scene = sceneDay(); buildTown(scene, { night: false }); dayLights(scene);
    const k = ch(KID, -6.2, 0, 2, 0.4, scene, { expr: 'confused' }); const a = makeAngel(); place(a.root, -7.6, 1.0, -0.6, 0.4); scene.add(a.root);
    const m = ch(MOM, -4.9, 0, -4.8, 0.6, scene, { expr: 'smile' }); const p1 = makePoof(scene, -7.6, 5, -0.6, 0.8);
    const c = camera(48);
    return { scene, cam: c, update(lt) { const o = clamp(1 - (lt - 0.25) / 0.5); a.setOpacity(0.55 * o); a.flap(lt); p1((lt - 0.25) / 0.7); idle(m, lt);
      k.head.rotation.y = lt < 1.4 ? -0.7 * easeOut(lt / 0.6) : 0.6 * easeOut((lt - 1.4) / 0.4); if (lt > 1.45) { k.armR.rotation.x = -1.7; k.armR.rotation.z = 0.25; }
      camMove(c, ease(lt / 2.75), [-1.0, 5.8, 10.5], [-1.8, 5.5, 9.0], [-6.8, 4.2, 1.2], [-6.8, 4.2, 1.2]); } };
  }],
  // But the second you're about to die...
  [5.9, 7.6, () => {
    const scene = sceneDay(); buildTown(scene, { night: false }); dayLights(scene);
    const m = ch(MAN, -6.0, 0, 2, Math.PI / 2, scene, { expr: 'neutral' }); const phone = box(0.5, 0.9, 0.1, lam('#222'), 0, -1.6, 0.6, m.armR); const car = makeCar('#e53935'); place(car, 1.6, 0, -60, 0); scene.add(car);
    const c = camera(50);
    return { scene, cam: c, update(lt) { m.root.position.x = -6.0 + lt * 1.6; walk(m, lt, 0.5, 6); m.armR.rotation.x = -1.3; m.head.rotation.x = 0.35; car.position.z = -60 + lt * 32; if (lt > 1.2) m.setExpr('shock');
      camMove(c, ease(lt / 1.7), [-1.2, 4.2, 13], [-1.6, 4.0, 11.5], [-4.2, 3.4, 0], [-3.4, 3.4, -2]); } };
  }],
  // Then they save you.
  [7.6, 9.0, () => {
    const scene = sceneDay(); buildTown(scene, { night: false }); dayLights(scene);
    const m = ch(MAN, -0.6, 0, 2, Math.PI / 2, scene, { expr: 'shock' }); const a = makeAngel(); place(a.root, -4.0, 0.4, 2.2, Math.PI / 2); scene.add(a.root);
    const car = makeCar('#e53935'); place(car, 2.2, 0, -16, 0); scene.add(car); const poof = makePoof(scene, -5.8, 4.5, 2.2, 1.2); const sp = makeSparkles(scene, -5.2, 5, 2.2, 14, 2.2);
    const c = camera(52);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.15) / 0.35)); m.root.position.x = -0.6 - u * 3.6; m.body.rotation.x = 0.25 * u; a.root.position.x = -4.0 - u * 3.0; a.armL.rotation.x = a.armR.rotation.x = -1.4; a.flap(lt * 2); a.setOpacity(clamp(lt / 0.12)); poof(lt / 0.8); sp(lt, clamp((lt - 0.3) * 3));
      car.position.z = -16 + lt * 34; camMove(c, ease(lt / 1.4), [-1.0, 4.6, 14], [-1.6, 4.4, 12.5], [-4.2, 3.6, 2], [-4.4, 3.6, 2]); } };
  }],
  // Last summer, I was out on the lake
  [9.0, 11.3, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); shoreTown(scene, { z0: 60 }); bridgeAt(scene, -50); farShore(scene, -160);
    const boat = makeBoat('#e53935'); scene.add(boat); const k = ch(KID, 0, 0, 0, 0, scene, { expr: 'happy' }); addLifeJacket(k); boat.add(k.root); place(k.root, 0, 0.12, -2.4, 0); sitPose(k);
    const rp = ripples(scene, 0, 0, 0, 3, '#ffffff', 8); const c = camera(50);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); rp(lt); boat.position.set(0, Math.sin(lt * 2) * 0.08, -lt * 0.6); boat.rotation.z = Math.sin(lt * 1.6) * 0.04; k.armL.rotation.x = k.armR.rotation.x = -1.2 + Math.sin(lt * 4) * 0.4;
      camMove(c, ease(lt / 2.3), [17, 10, 19], [15, 9, 16], [0, 2, -1], [0, 2, -2]); } };
  }],
  // when something grabbed my life jacket
  [11.3, 12.6, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); bridgeAt(scene, -50); farShore(scene, -160);
    const boat = makeBoat('#e53935'); scene.add(boat); const k = ch(KID, 0, 0, 0, 0, scene, { expr: 'grin' }); addLifeJacket(k); boat.add(k.root); place(k.root, 0, 0.12, -2.4, 0); sitPose(k);
    const c = camera(46);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); const g = easeOut(clamp((lt - 0.35) / 0.25)); k.body.rotation.x = -0.45 * g; k.body.position.z = -0.5 * g; k.armL.rotation.x = k.armR.rotation.x = -2.4 * g; if (lt > 0.35) k.setExpr('shock');
      boat.rotation.z = Math.sin(lt * 20) * 0.04 * g; camMove(c, ease(lt / 1.3), [1.2, 5.4, 6.2], [1.0, 5.2, 5.2], [0, 3.6, -2.4], [0, 3.8, -2.7]); } };
  }],
  // and threw me into the water.
  [12.6, 14.2, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); bridgeAt(scene, -50); farShore(scene, -160);
    const boat = makeBoat('#e53935'); scene.add(boat); const k = ch(KID, 0, 0, 0, Math.PI / 2, scene, { expr: 'shock' }); addLifeJacket(k); const spl = makeSplash(scene, -7, 0, 0, 50, 1.2);
    const c = camera(52);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); const u = clamp(lt / 0.65); k.root.position.set(-u * 7, 1.8 + Math.sin(u * Math.PI) * 2.4 - (u >= 1 ? (lt - 0.65) * 12 : 0), 0); k.root.rotation.z = u * 1.2; k.armL.rotation.x = -2.6; k.armR.rotation.x = -2.2; k.legL.rotation.x = 0.4; k.legR.rotation.x = -0.4;
      k.root.visible = lt < 0.85; spl((lt - 0.62) * 1.3); boat.rotation.z = Math.sin(lt * 9) * 0.1 * clamp(1 - lt); camMove(c, 0.3 + lt * 0.2, [5, 4, 16], [4, 4, 15], [-3.5, 2.5, 0], [-4, 2.5, 0]); } };
  }],
  // I came up gasping.
  [14.2, 16.1, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); bridgeAt(scene, -50); farShore(scene, -160);
    const k = ch(KID, 0, -2.95, 0, 0.2, scene, { expr: 'angry' }); addLifeJacket(k); const rp = ripples(scene, 0, 0, 0, 4, '#ffffff', 5); const spl = makeSplash(scene, 0, 0, -3.5, 16, 0.35);
    const c = camera(44);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); rp(lt); spl(lt * 2.2 - 0.1); const u = easeOut(clamp(lt / 0.4)); k.root.position.y = -5.2 + u * 2.25 + Math.sin(lt * 3) * 0.08; k.armL.rotation.x = k.armR.rotation.x = -2.2 + Math.sin(lt * 6) * 0.5; k.armL.rotation.z = -0.5; k.armR.rotation.z = 0.5;
      camMove(c, ease(lt / 1.9), [0.6, 2.4, 6.4], [0.4, 2.2, 5.2], [0, 1.2, 0], [0, 1.2, 0]); } };
  }],
  // Then I watched my empty boat drift
  [16.1, 18.3, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); bridgeAt(scene, -40); farShore(scene, -160);
    const k = ch(KID, 1.6, -2.95, 6, Math.PI, scene, { expr: 'worried' }); addLifeJacket(k); const boat = makeBoat('#e53935'); place(boat, -1.5, 0, -14, 0.3); scene.add(boat); const rp = ripples(scene, 1.6, 0, 6, 3, '#ffffff', 4);
    const c = camera(50);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); rp(lt); boat.position.z = -14 - lt * 2.2; boat.rotation.y = 0.3 + lt * 0.08; boat.position.y = Math.sin(lt * 2) * 0.06; k.root.position.y = -2.95 + Math.sin(lt * 2.5) * 0.08;
      camMove(c, ease(lt / 2.2), [4.2, 3.4, 13.5], [3.8, 3.2, 12.5], [0, 2, -14], [0, 2.4, -18]); } };
  }],
  // under the old railway bridge.
  [18.3, 20.4, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); const B = bridgeAt(scene, -40); farShore(scene, -160);
    const boat = makeBoat('#e53935'); place(boat, -1.5, 0, -32, 0.4); scene.add(boat);
    const c = camera(50);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); boat.position.z = -32 - lt * 1.8; boat.rotation.y = 0.4 + lt * 0.05; camMove(c, ease(lt / 2.1), [22, 6, 2], [20, 7, -3], [-1, 9, -38], [-1, 10, -39]); } };
  }],
  // The bridge collapsed right on top of it.
  [20.4, 22.7, () => {
    const scene = sceneDay(); const w = waterIn(scene); dayLights(scene); const B = bridgeAt(scene, -40); farShore(scene, -160);
    const boat = makeBoat('#e53935'); place(boat, -1.5, 0, -36, 0.5); scene.add(boat); const mid = B.spans[1]; const spl = makeSplash(scene, 0, 0, -40, 80, 3.6); const spl2 = makeSplash(scene, -12, 0, -40, 50, 2.4);
    const dust = makePoof(scene, 0, 15, -40, 2.4); const c = camera(52);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); const u = clamp((lt - 0.25) / 0.8); mid.position.y = 9 - u * u * 14; mid.rotation.z = u * 0.35; mid.rotation.x = u * 0.12; boat.visible = u < 0.75;
      spl((lt - 0.8) * 1.1); spl2((lt - 0.9) * 1.2); dust((lt - 0.2) / 1.4); const sh = lt > 0.8 && lt < 1.4 ? 0.25 : 0;
      camMove(c, ease(lt / 2.3), [28 + Math.sin(lt * 60) * sh, 9 + Math.cos(lt * 47) * sh, -2], [27, 9, -4], [0, 9, -40], [0, 7, -40]); } };
  }],
  // My angel had saved me.
  [22.7, 24.7, () => {
    const scene = sceneDay(); const w = waterIn(scene); goldLights(scene); bridgeAt(scene, -40).spans[1].visible = false; farShore(scene, -160);
    const k = ch(KID, 0, -2.95, 0, 0.3, scene, { expr: 'shock' }); addLifeJacket(k); const a = makeAngel(); place(a.root, -3.2, -0.2, -5.0, 0.4); scene.add(a.root); const sp = makeSparkles(scene, -3, 4, -4.5, 16, 2.6);
    const rp = ripples(scene, 0, 0, 0, 3, '#ffffff', 4); const c = camera(46);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); rp(lt); const o = lt < 1.2 ? 0.55 * clamp(lt / 0.3) : 0.55 * clamp(1 - (lt - 1.2) / 0.6); a.setOpacity(o); a.flap(lt); a.armR.rotation.x = -1.2; sp(lt, o > 0.1 ? 1 : 0);
      k.root.position.y = -2.95 + Math.sin(lt * 2.5) * 0.08; if (lt > 0.9) k.setExpr('happy'); k.head.rotation.y = -0.6 * easeOut(lt / 0.5);
      camMove(c, ease(lt / 2), [3.2, 3.4, 8.6], [2.8, 3.3, 7.4], [-1.4, 2.8, -2.0], [-1.4, 2.8, -2.0]); } };
  }],
  // I thought that was the end of it.
  [24.7, 26.3, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_GOLD); const w = waterIn(scene); goldLights(scene); shoreTown(scene, { z0: 20 }); const dk = makeDock(16, 4.5); place(dk, 0, 0, 10); scene.add(dk);
    const k = ch(KID, 0, 1.35, 3.4, Math.PI * 0.92, scene, { expr: 'grin' }); addLifeJacket(k);
    const c = camera(48);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); idle(k, lt); k.armL.rotation.x = k.armR.rotation.x = -0.4; camMove(c, ease(lt / 1.6), [-4.8, 6.4, -4.4], [-4.2, 6.0, -3.4], [0, 4.0, 3.4], [0, 4.0, 3.4]); } };
  }],
  // Then the church bell rang beneath my feet.
  [26.3, 29.3, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_GOLD); const w = waterIn(scene); goldLights(scene); shoreTown(scene, { z0: 20 }); const dk = makeDock(16, 4.5); place(dk, 0, 0, 10); scene.add(dk);
    const k = ch(KID, 0, 1.35, 4.5, Math.PI, scene, { expr: 'grin' }); addLifeJacket(k); const rp = ripples(scene, 0.5, 0, 0, 5, '#ffffff', 10); const rp2 = ripples(scene, -3, 0, -3, 4, '#ffffff', 7);
    const c = camera(50); const T0 = 27.7;
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); const on = t > T0 ? 1 : 0; rp(on ? (t - T0) : -5); rp2(on ? (t - T0) * 0.9 + 0.3 : -5); if (t > T0) { k.setExpr('shock'); k.head.rotation.x = 0.45 * easeOut((t - T0) / 0.3); k.body.position.y = Math.sin((t - T0) * 50) * 0.03 * clamp(1 - (t - T0)); }
      const sh = t > T0 && t < T0 + 0.6 ? 0.06 : 0; camMove(c, ease(lt / 3), [-6 + Math.sin(lt * 70) * sh, 6.8, -4.5], [-5.4, 6.4, -3.6], [-0.4, 2.0, 2.4], [-0.4, 2.2, 2.8]); } };
  }],
  // My dad used to say there was a town
  [29.3, 31.2, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_GOLD); const w = waterIn(scene); goldLights(scene); shoreTown(scene, { z0: 20 }); const dk = makeDock(16, 4.5); place(dk, 0, 0, 10); scene.add(dk); farShore(scene, -170);
    const d = ch(DAD, -1.3, 1.35, 5.2, Math.PI * 1.05, scene, { expr: 'smile' }); const k = ch(KID, 1.7, 1.35, 5.4, Math.PI * 0.92, scene, { expr: 'grin' }); addLifeJacket(k);
    const c = camera(48);
    return { scene, cam: c, update(lt, t) { w.userData.tick(t); idle(d, lt); d.armR.rotation.x = -1.6 * easeOut(clamp(lt / 0.5)); d.armR.rotation.z = 0.25; k.head.rotation.y = 0.35; d.head.rotation.y = -0.2;
      camMove(c, ease(lt / 1.9), [6.5, 6.0, -6.5], [5.8, 5.8, -5.5], [-1.4, 4.2, 5.3], [-1.4, 4.2, 5.3]); } };
  }],
  // at the bottom of the lake.
  [31.2, 32.7, () => {
    const scene = new THREE.Scene(); const uw = underwater(scene); sunkenHouses(scene);
    const c = camera(55);
    return { scene, cam: c, update(lt) { uw(lt); camMove(c, ease(lt / 1.5), [0, 16, 22], [0, 13, 17], [0, 4, -18], [0, 3, -20]); } };
  }],
  // When they built the dam, everyone moved uphill.
  [32.7, 35.5, () => {
    const scene = sceneDay(); dayLights(scene); grassLand(scene, 0, 0, 600, 600, 0.6, '#6aa84a'); const dam = makeDam(120, 40); place(dam, 0, 0, -90); scene.add(dam);
    for (let i = 0; i < 6; i++) { const h = makeHouse({ wall: '#e8e0cf', roof: '#5b2f2a' }); h.scale.setScalar(1.6); h.position.set(-55 + i * 22, 0.6, -42 - (i % 2) * 8); h.rotation.y = 0.2; scene.add(h); }
    for (let row = 0; row < 3; row++) for (let i = -3; i <= 3; i++) { const y = 0.6 + (row + 1) * 6; box(16, (row + 1) * 6, 20, new THREE.MeshStandardMaterial({ map: grassTex([3, 4], '#5c9a42') }), i * 16, y / 2, 20 + row * 20, scene); const h = i % 2 ? makeTudor() : makeHouse({ wall: '#f1e3c6', roof: '#4a3426' }); if (!(i % 2)) h.scale.setScalar(2); h.position.set(i * 16, y, 20 + row * 20); h.rotation.y = Math.PI; h.scale.multiplyScalar(0.7); scene.add(h); }
    const fam = []; for (let i = 0; i < 6; i++) { const c = ch(randomPerson(30 + i), -10 + i * 3, 0.6, -14 + i * 2.4, 0.1, scene); const bx = box(1.6, 1.2, 1.2, lam('#c8a26b'), 0, 3.4, 1.0, c.body); fam.push(c); }
    const c = camera(55);
    return { scene, cam: c, update(lt) { fam.forEach((f, i) => { f.root.position.z = -14 + i * 2.4 + lt * 3.2; walk(f, lt + i, 0.5, 7); f.armL.rotation.x = f.armR.rotation.x = -1.3; });
      camMove(c, ease(lt / 2.8), [72, 30, 4], [68, 32, 0], [0, 6, -22], [0, 6, -26]); }, filter: 'sepia(0.55) saturate(1.05) brightness(0.92)' };
  }],
  // The old church was still down there.
  [35.5, 37.6, () => {
    const scene = new THREE.Scene(); const uw = underwater(scene, { density: 0.017 }); const C = bigChurch(scene, 0, -10, 0.35); sunkenHouses(scene);
    const c = camera(52);
    return { scene, cam: c, update(lt) { uw(lt); C.bell.rotation.x = Math.sin(lt * 1.2) * 0.05; camMove(c, ease(lt / 2.1), [34, 14, 46], [28, 20, 36], [4, 22, 0], [4, 25, -2]); } };
  }],
  // That night,
  [37.6, 38.6, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); buildRoom(scene, { wall: '#5f6f98', night: true, rug: '#76d42a' }); scene.add(new THREE.AmbientLight('#4a5a8a', 0.8)); scene.add(new THREE.HemisphereLight('#8090c0', '#302418', 0.6));
    const moon = new THREE.DirectionalLight('#9fb4ff', 1.4); moon.position.set(4, 7, -10); moon.castShadow = true; scene.add(moon);
    const bed = makeBed('#76d42a'); place(bed, -2.5, 0, -3.2, 0); scene.add(bed); const k = ch(KID, -2.5, 0.35, -4.9, 0, scene, { expr: 'shock' });
    const c = camera(46);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp(lt / 0.35)); sitPose(k); k.body.rotation.x = -0.3 * (1 - u); camMove(c, ease(lt / 1), [1.6, 5.8, 2.4], [1.3, 5.6, 1.6], [-2.5, 3.4, -4.8], [-2.5, 3.5, -4.8]); } };
  }],
  // the bell rang again.
  [38.6, 40.1, () => {
    const scene = new THREE.Scene(); const uw = underwater(scene, { color: '#06202e', density: 0.022, night: true }); const C = bigChurch(scene, 0, -10, 0.35); const b = C.bp;
    const rp = ripples(scene, b.x, b.y + 5, b.z, 4, '#9fd8ff', 9); const c = camera(48);
    return { scene, cam: c, update(lt) { uw(lt); C.bell.rotation.x = Math.sin(lt * 7) * 0.55; camMove(c, ease(lt / 1.5), [b.x + 19, b.y + 3, b.z + 24], [b.x + 16, b.y + 2, b.z + 20], [b.x, b.y - 2, b.z], [b.x, b.y - 2, b.z]); } };
  }],
  // This time, every dog in town started barking.
  [40.1, 43.3, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); buildTown(scene, { night: true }); nightLights(scene); for (const z of [-6, 14]) { const l = makeStreetLamp(); place(l, 8.5, 0, z, Math.PI); scene.add(l); }
    const dogs = [[-10.2, -3.6, '#c68642', '#5d4037', 0.6], [9.6, -8, '#f5f5f5', '#212121', -1.2], [-9.5, -20, '#3e2723', '#d7a86e', 1.4], [9.7, 8, '#d7a86e', '#ffffff', -1.6]].map(([x, z, a, b, ry]) => { const d = makeDog(a, b); d.group.scale.setScalar(1.4); place(d.group, x, 0, z, ry); scene.add(d.group); return d; });
    const c = camera(52); const winL = []; scene.traverse(o => { if (o.isPointLight) winL.push(o); });
    return { scene, cam: c, update(lt) { dogs.forEach((d, i) => d.bark(lt, i * 1.3)); camMove(c, ease(lt / 3.2), [-3, 4.2, 9], [-3.4, 4.6, 6], [-9, 2.4, 0], [-8, 2.4, -10]); }, filter: 'saturate(1.1)' };
  }],
  // I ran up to the dam
  [43.3, 44.7, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene); const dam = makeDam(160, 40); place(dam, 0, 0, 0); scene.add(dam); waterIn(scene, { y: 31, z: -200, d: 390, color: '#1c4a7a' }); grassLand(scene, 0, 160, 600, 300, 0.6, '#2f5a2a');
    const k = ch(KID, 0, 35.2, 0, -Math.PI / 2, scene, { expr: 'worried' }); const c = camera(52);
    return { scene, cam: c, update(lt) { k.root.position.x = 6 - lt * 9; walk(k, lt, 0.9, 13); camMove(c, 0, [k.root.position.x - 4, 38.6, 9], [k.root.position.x - 4, 38.6, 9], [k.root.position.x - 1, 37.9, 0], [0, 0, 0]); } };
  }],
  // and saw water pouring through a crack.
  [44.7, 46.8, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene); const dam = makeDam(160, 40); place(dam, 0, 0, 0); scene.add(dam); grassLand(scene, 0, 160, 600, 300, 0.6, '#2f5a2a');
    const cr = makeCrack(dam, 3, 6, 3.52, 1.6); const jet = makeJet(scene, 3.4, 7.8, 3.6, [0.1, 0.2, 1], 80, 1); const jet2 = makeJet(scene, 2.4, 4.2, 3.6, [-0.1, 0.1, 1], 50, 0.7);
    const fl = new THREE.PointLight('#bfe0ff', 25, 18, 1.5); fl.position.set(3, 8, 9); scene.add(fl);
    const k = ch(KID, -6, 35.2, -1.5, Math.PI * 0.75, scene, { expr: 'shock' }); const c = camera(50);
    return { scene, cam: c, update(lt) { jet(lt, clamp(lt / 0.4)); jet2(lt + 0.3, clamp((lt - 0.5) / 0.4)); k.head.rotation.x = 0.5; k.body.rotation.x = 0.2;
      camMove(c, ease(lt / 2.1), [8, 5, 18], [7, 5.6, 15], [3, 6, 3.5], [3, 6.4, 3.5]); } };
  }],
  // Downhill, the lake fair was still going.
  [46.8, 49.4, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene, 0.8); grassLand(scene, 0, 0, 600, 600, 0.0, '#2f5a2a'); const F = fairground(scene, { cx: 0, cz: 0, crowd: 46, seed: 2 });
    const dam = makeDam(200, 40); place(dam, 0, 0, -95); scene.add(dam); const wl = new THREE.PointLight('#ffcf8a', 80, 70, 1.4); wl.position.set(0, 14, 0); scene.add(wl);
    const c = camera(45);
    return { scene, cam: c, update(lt) { F.wheel.update(lt); F.chars.forEach((p, i) => idle(p, lt + i)); camMove(c, ease(lt / 2.6), [-8, 40, -74], [-6, 36, -68], [4, 4, 0], [4, 4, 2]); } };
  }],
  // Hundreds of people were waiting for the fireworks.
  [49.4, 52.0, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene, 0.8); grassLand(scene, 0, 0, 600, 600, 0.0, '#2f5a2a'); const F = fairground(scene, { cx: 0, cz: 52, crowd: 40, seed: 3 });
    const fr = []; for (let i = 0; i < 14; i++) { const p = randomPerson(200 + i); const c2 = ch(p, -9 + (i % 7) * 3, 0, 4 + Math.floor(i / 7) * 3 + (i % 2) * 0.6, Math.PI + (i % 3 - 1) * 0.2, scene, { expr: 'happy' }); fr.push(c2); }
    const wl = new THREE.PointLight('#ffcf8a', 120, 40, 1.4); wl.position.set(0, 9, -2); scene.add(wl); const c = camera(52);
    return { scene, cam: c, update(lt) { F.wheel.update(lt + 3); [...F.chars, ...fr].forEach((p, i) => { idle(p, lt + i); p.head.rotation.x = -0.45; }); camMove(c, ease(lt / 2.6), [0, 3.0, -8], [0, 3.2, -6.5], [0, 7, 8], [0, 7.5, 8]); } };
  }],
  // I called for help.
  [52.0, 53.3, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene, 0.8); grassLand(scene, 0, 0, 600, 600, 0.0, '#2f5a2a'); const F = fairground(scene, { cx: 0, cz: 50, crowd: 30, seed: 4 });
    const k = ch(KID, 0, 0, 6, Math.PI, scene, { expr: 'shock' }); const wl = new THREE.PointLight('#ffcf8a', 50, 30, 1.4); wl.position.set(2, 8, 2); scene.add(wl); const c = camera(48);
    return { scene, cam: c, update(lt) { F.wheel.update(lt + 6); k.root.position.z = 6 - lt * 2.5; walk(k, lt, 0.8, 12); k.armL.rotation.x = k.armR.rotation.x = -2.8 + Math.sin(lt * 14) * 0.4; k.armL.rotation.z = -0.4; k.armR.rotation.z = 0.4;
      camMove(c, 0, [0, 4.2, -4.5 - lt * 2.5], [0, 4.2, -4.5], [0, 3.6, 6 - lt * 2.5], [0, 0, 0]); } };
  }],
  // They asked how I knew the dam was breaking.
  [53.3, 55.5, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene, 0.8); grassLand(scene, 0, 0, 600, 600, 0.0, '#2f5a2a'); const F = fairground(scene, { cx: 0, cz: -24, crowd: 20, seed: 5, avoid: [[-2.3, -1, 5], [2.5, -1.4, 5]] });
    const o = ch(OFFICER, -2.3, 0, -1, 0.15, scene, { expr: 'confused' }); addCap(o); const m = ch(MAYOR, 2.5, 0, -1.4, -0.15, scene, { expr: 'neutral' }); addSash(m);
    const wl = new THREE.PointLight('#ffcf8a', 50, 30, 1.4); wl.position.set(0, 8, 6); scene.add(wl); const c = camera(50);
    return { scene, cam: c, update(lt) { F.wheel.update(lt + 9); idle(o, lt); idle(m, lt + 1); o.head.rotation.z = 0.15; o.head.rotation.x = 0.3; m.head.rotation.x = 0.3; m.armL.rotation.x = -0.35; m.armR.rotation.x = -0.35; m.armL.rotation.z = -0.18; m.armR.rotation.z = 0.18;
      if (lt > 1.0) m.setExpr('confused'); camMove(c, ease(lt / 2.2), [0, 2.4, 10.5], [0, 2.2, 9.2], [0, 4.6, -1], [0, 4.8, -1]); } };
  }],
  // I said, someone rang the bell.
  [55.5, 57.7, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_NIGHT, 600); nightLights(scene, 0.8); grassLand(scene, 0, 0, 600, 600, 0.0, '#2f5a2a'); const F = fairground(scene, { cx: 0, cz: -26, crowd: 20, seed: 6, avoid: [[0, 0, 5]] });
    const k = ch(KID, 0, 0, 0, 0, scene, { expr: 'worried' }); const wl = new THREE.PointLight('#ffcf8a', 40, 20, 1.4); wl.position.set(1, 6, 5); scene.add(wl); const c = camera(44);
    return { scene, cam: c, update(lt) { F.wheel.update(lt + 12); if (lt > 0.8) k.setExpr('grin'); camMove(c, ease(lt / 2.2), [0, 3.7, 7.5], [0, 3.7, 5.2], [0, 3.6, 0], [0, 3.7, 0]); } };
  }],
  // By morning, everyone was safe.
  [57.7, 60.0, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_DAWN); goldLights(scene); grassLand(scene, 0, 30, 600, 60, 12.6, '#5c9a42'); grassLand(scene, 0, -150, 600, 300, 0.0, '#4f6b3a'); waterIn(scene, { y: 2.2, z: -150, d: 300, color: '#5b7f8f' });
    const fw = makeFerrisWheel(19); place(fw.group, 24, 0, -64, 0.2); scene.add(fw.group); for (const [x, z] of [[-16, -42], [-4, -54], [-36, -58]]) { const t = makeTent('#e53935', '#ffffff', 8, 15); t.position.set(x, 0, z); scene.add(t); }
    const ft = makeFireTruck(); ft.scale.setScalar(1.5); place(ft, 16, 12.6, 14, -0.4); scene.add(ft); const P = []; for (let i = 0; i < 12; i++) { const p = ch(randomPerson(60 + i), -14 + (i % 6) * 4.2, 12.6, 6 + Math.floor(i / 6) * 4, Math.PI + (i % 3 - 1) * 0.3, scene, { expr: 'smile' }); L2.makeBlanket(p, ['#90caf9', '#ef9a9a', '#a5d6a7', '#fff59d'][i % 4]); P.push(p); }
    const k = ch(KID, 2, 12.6, 3, Math.PI, scene, { expr: 'grin' }); const d = ch(DAD, 5.4, 12.6, 3.4, Math.PI, scene, { expr: 'smile' }); d.armL.rotation.z = 0.0; const c = camera(55);
    return { scene, cam: c, update(lt) { fw.update(0); [...P, k, d].forEach((p, i) => idle(p, lt + i)); d.armL.rotation.x = -0.3; camMove(c, ease(lt / 2.3), [6, 20, 28], [5, 19, 24], [-2, 12, -14], [-2, 11, -18]); } };
  }],
  // When the water went down, we found the old church again.
  [60.0, 63.0, () => {
    const scene = sceneDay(); dayLights(scene); const mud = plane(400, 400, new THREE.MeshStandardMaterial({ map: mudTex([40, 40]) }), 0, 0, -60, scene); mud.rotation.x = -Math.PI / 2; grassLand(scene, 0, 60, 600, 80, 1.2, '#5c9a42');
    waterIn(scene, { y: 0.15, z: -220, d: 200, color: '#5b7f8f' }); const C = bigChurch(scene, 0, CH_Z, 0.25); sunkenHouses(scene); scene.children.filter(o => o.isGroup && o.position.z < -10 && o !== C.group).forEach(o => o.position.z -= 30);
    const k = ch(KID, -2, 1.2, 22.5, Math.PI, scene, { expr: 'shock' }); const d = ch(DAD, 1.2, 1.2, 23, Math.PI, scene, { expr: 'shock' }); const c = camera(52);
    return { scene, cam: c, update(lt) { idle(k, lt); idle(d, lt + 1); C.bell.rotation.x = 0; camMove(c, ease(lt / 3), [-3, 6.5, 33], [-2.6, 6.8, 30.5], [0, 12, -20], [0, 14, -30]); } };
  }],
  // A steel cable ran from the bell all the way up to the shore.
  [63.0, 66.5, () => {
    const scene = sceneDay(); dayLights(scene); const mud = plane(400, 400, new THREE.MeshStandardMaterial({ map: mudTex([40, 40]) }), 0, 0, -60, scene); mud.rotation.x = -Math.PI / 2; grassLand(scene, 0, 60, 600, 80, 1.2, '#5c9a42');
    const C = bigChurch(scene, 0, CH_Z, 0); const post = box(0.6, 3, 0.6, lam('#6d4c2e'), 3.5, 2.7, 22, scene);
    const cab = makeCable(cablePts(C)); scene.add(cab);
    const c = camera(50);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 3.5), [22, 30, -10], [18, 13, 38], [0, 22, -31], [2, 3, 10]); } };
  }],
  // In the mud beside it were hundreds of footprints.
  [66.5, 69.4, () => {
    const scene = sceneDay(); dayLights(scene); const mud = plane(400, 400, new THREE.MeshStandardMaterial({ map: mudTex([40, 40]) }), 0, 0, -60, scene); mud.rotation.x = -Math.PI / 2; grassLand(scene, 0, 60, 600, 80, 1.2, '#5c9a42');
    const C = bigChurch(scene, 0, CH_Z, 0); const cab = makeCable(cablePts(C)); scene.add(cab);
    const r = rng(12); for (let i = 0; i < 24; i++) { const x0 = -11 + i * 0.95 + (r() - 0.5) * 0.5; const fp = makeFootprints([[x0, 0, -18 - r() * 3], [x0 + (r() - 0.5) * 1.5, 0, -6], [x0 * 0.8 + (r() - 0.5) * 1.5, 0, 6], [x0 * 0.55 + 1.5, 0, 19.5]], 1.05 + r() * 0.15); scene.add(fp); }
    const c = camera(48);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 2.9), [-5, 5.5, 4], [-5.5, 4.6, 8], [1, 0, -4], [1, 0, 0]); } };
  }],
  // Every single one led out of the lake.
  [69.4, 73.0, () => {
    const scene = new THREE.Scene(); skySphere(scene, SKY_GOLD); goldLights(scene); const mud = plane(400, 400, new THREE.MeshStandardMaterial({ map: mudTex([40, 40]) }), 0, 0, -60, scene); mud.rotation.x = -Math.PI / 2; grassLand(scene, 0, 60, 600, 80, 1.2, '#5c9a42');
    const C = bigChurch(scene, 0, CH_Z, 0); 
    const r = rng(12); for (let i = 0; i < 24; i++) { const x0 = -11 + i * 0.95 + (r() - 0.5) * 0.5; const fp = makeFootprints([[x0, 0, -18 - r() * 3], [x0 + (r() - 0.5) * 1.5, 0, -6], [x0 * 0.8 + (r() - 0.5) * 1.5, 0, 6], [x0 * 0.55 + 1.5, 0, 19.5]], 1.05 + r() * 0.15); scene.add(fp); }
    const angels = []; [[-4.3, 23], [4.3, 23], [-8.7, 28], [0, 28], [8.7, 28], [-4.4, 33], [4.4, 33]].forEach(([x, z], i) => { const a = makeAngel({ hairStyle: ['short', 'long', 'curly'][i % 3] }); a.root.scale.setScalar(1.35); a.root.traverse(m => { if (m.material) for (const x of [].concat(m.material)) if (x.isMeshStandardMaterial) x.emissiveIntensity = 0.08; }); place(a.root, x, 1.2, z, Math.PI); scene.add(a.root); angels.push(a); });
    const sp = makeSparkles(scene, 0, 6.2, 27, 30, 9); const k = ch(KID, 5.2, 1.2, 19.5, Math.PI * 1.2, scene, { expr: 'grin' });
    const c = camera(62);
    return { scene, cam: c, update(lt) { angels.forEach((a, i) => { a.setOpacity(0.82 * clamp((lt - 0.6 - i * 0.08) / 0.8)); a.flap(lt + i); a.root.rotation.y = Math.PI + Math.sin(i) * 0.2; }); sp(lt, clamp((lt - 0.8) * 2)); if (lt > 1.8) k.setExpr('happy');
      camMove(c, ease(lt / 3.6), [-2, 18, -6], [-2.5, 7.4, 4], [0, 0, 16], [0, 4, 27]); },
      always: true, overlay(g, lt) { if (lt > 3.05) { g.fillStyle = `rgba(0,0,0,${clamp((lt - 3.05) / 0.5)})`; g.fillRect(0, 0, W, H); } } };
  }],
];

export const DURATION = 73.0;
