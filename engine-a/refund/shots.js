// Episode 5: Refund (the vending machine that owed LoopKid eleven years). Times are seconds of the unsped voice
// (audio/sections.json); SPEED in main.js turns them into video time.
import { THREE, clamp, lerp, ease, easeOut, v3, makeChar, walk, idle, ALL_CHARS } from './lib.js';
import { randomPerson, makeTears } from './lib2.js';
import { VM, VW, floatText, wristBand, makeReceipt, makeAviatorCap, buildStreet, buildVault, makeGrate, buildHospital, buildKitchen, makeCake } from './refund.js';

export const W = 1080, H = 1920;
export const DURATION = 69.32;

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };
const MOM = { model: 'auto', shirt: '#a9d6e5', pattern: null, accent: '#ffffff', pants: '#a9d6e5', jeans: false, shoes: '#f8bbd0', hair: '#5a3825', hairStyle: 'long', skin: '#f0c29b', expr: 'worried', scale: 1.02 };
const VENDOR = { model: 'auto', shirt: '#ffffff', pattern: 'buttons', accent: '#e53935', pants: '#37474f', jeans: false, shoes: '#212121', hair: '#2b1a10', hairStyle: 'short', skin: '#c68a5a', expr: 'smile' };
const RIDER = { model: 'auto', shirt: '#1e88e5', pattern: 'hoodie', accent: '#bbdefb', pants: '#212121', hair: '#f2c14e', hairStyle: 'bob', skin: '#f6d2b0', expr: 'smile', scale: 0.98 };
const EATER = { model: 'auto', shirt: '#fb8c00', pattern: 'stripes', accent: '#ffffff', pants: '#2d3e66', jeans: true, hair: '#141414', hairStyle: 'curly', skin: '#8a5636', expr: 'happy' };
const MOM_LINES = [[19.3, 22.0], [54.08, 55.36], [66.08, 67.2]];
function talk(c, t, base, open, lines = MOM_LINES) { const on = lines.some(([a, b]) => t >= a && t <= b); c.expr = on && Math.sin(t * 23) > -0.25 ? open : base; }

// ---------- helpers ----------
const CX = VM.x + VW / 2 - 0.55, FZ = VM.z + 0.12; // the control column's x, the machine front
function camera(fov = 50) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1500); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function ch(o, x, y, z, ry, parent, extra = {}) { const c = makeChar({ ...o, ...extra }); place(c.root, x, y, z, ry); parent.add(c.root); return c; }
const matsOf = (c, f) => c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) f(m); });
// without the cap: hide cap and goggles, and give him a full head of black hair (the model has none on top)
function capOff(c) { matsOf(c, (m) => { if (/Cap|Goggle/.test(m.name)) m.visible = false; }); const d = makeChar({ hairStyle: 'spiky', hair: '#161616' }); ALL_CHARS.pop(); const h = d.head.children.find((x) => x.isGroup); if (h) { h.removeFromParent(); c.headSlot.add(h); h.position.set(0, 0, 0); } }
const noSwords = (c) => matsOf(c, (m) => { if (/Katana/.test(m.name)) m.visible = false; });
// LoopKid's own cap (and goggles) on its own, centred on the returned group: everything else on a second model hidden
function capOnly(parent) { const c = makeChar(LK); c.statue = true; matsOf(c, (m) => { m.visible = /Cap|Goggle/.test(m.name); }); const g = new THREE.Group(); g.add(c.root); parent.add(g);
  c.root.updateMatrixWorld(true); const p = c.headSlot.getWorldPosition(v3()); c.root.position.set(-p.x, -(p.y + 0.8), -p.z); return g; }
function street(o = {}) { const scene = new THREE.Scene(); const S = buildStreet(scene, o); if (o.extras !== false) extras(scene); return { scene, S }; }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const faceTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
const SEPIA = 'sepia(0.5) saturate(0.85) brightness(0.92)';
// the two of them in front of the machine after she steps out
const MOMP = [-1.5, -3.0], LKP = [1.9, -2.8];
function pair(scene, { capped = true } = {}) {
  const m = ch(MOM, MOMP[0], 0, MOMP[1], Math.PI / 2, scene); const k = ch(LK, LKP[0], 0, LKP[1], -Math.PI / 2, scene); if (!capped) capOff(k);
  const hat = makeAviatorCap(); hat.scale.setScalar(0.3); m.torsoSlot.add(hat); hat.position.set(0.1, 3.3, 0.85); hat.rotation.set(-0.4, 0, 0.2);
  return { m, k, hat };
}
const clutch = (m) => { m.armL.rotation.x = -1.15; m.armL.rotation.z = 0.55; m.armR.rotation.x = -1.0; m.armR.rotation.z = -0.5; };
function crowd(scene, n, seed) { return Array.from({ length: n }, (_, i) => { const dir = i % 2 ? 1 : -1; const c = ch(randomPerson(seed + i * 7), -26 + i * 9, 0, -4.4 + (i % 3) * 1.6, dir > 0 ? Math.PI / 2 : -Math.PI / 2, scene); c.dir = dir; return c; }); }
function stroll(P, lt) { P.forEach((p, i) => { if (p.x0 === undefined) p.x0 = p.root.position.x; p.root.position.x = p.x0 + p.dir * 1.5 * lt; walk(p, lt + i, 0.45, 6); }); }
// passers-by on the far pavement and a few people standing about near the alcove
function extras(scene) { const P = Array.from({ length: 8 }, (_, i) => { const dir = i % 2 ? 1 : -1; const c = ch(randomPerson(70 + i * 5), -34 + i * 9, 0, 14 + (i % 3) * 1.2, dir > 0 ? Math.PI / 2 : -Math.PI / 2, scene); c.dir = dir; return c; });
  const S = [[-8.4, -3.6, 1.2, 81], [-10.2, -3.0, -1.9, 82], [8.2, -2.6, -0.6, 83], [-18, -4.6, 0.3, 84], [19, -3.8, -0.4, 85]].map(([x, z, ry, sd]) => ch(randomPerson(sd), x, 0, z, ry, scene));
  scene.userData.extras = { P, S }; }

export const SHOTS = [
  // In this Town... you could buy anything with minutes of your life.
  [0, 4.2, () => {
    const { scene } = street(); const P = crowd(scene, 7, 11); const c = camera(64);
    const tags = [['-3 MIN', 1], ['-1 MIN', 3], ['-12 MIN', 5]].map(([t, i]) => { const s = floatText(t); scene.add(s); return [s, P[i], i * 0.55 + 0.6]; });
    return { scene, cam: c, update(lt) { stroll(P, lt); camMove(c, ease(lt / 4.2), [-3, 12.5, 16.5], [-3, 6.6, 11.5], [0, 3.5, -6], [0, 4, -5]);
      tags.forEach(([s, p, t0]) => { const u = clamp((lt - t0) / 1.4); s.visible = u > 0 && u < 1; s.position.set(p.root.position.x, 5.8 + u * 1.6, p.root.position.z); s.material.opacity = Math.sin(u * Math.PI); }); },
      overlay(g, lt) { fill(g, '#000', 1 - lt / 0.5); }, always: true };
  }],
  // A bus ride cost four minutes.
  [4.2, 6.25, () => {
    const { scene, S } = street({ bus: true }); const r = ch(RIDER, 12.4, 0, 2.2, Math.PI, scene); const band = wristBand(); r.armR.add(band); band.position.set(0, -1.6, 0);
    const tag = floatText('-4 MIN'); scene.add(tag); const c = camera(44); void S;
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.3) / 0.5)); r.armR.rotation.x = -1.3 * u; r.armR.rotation.z = -0.25 * u; r.head.rotation.x = 0.2;
      const v = clamp((lt - 0.8) / 1.1); tag.visible = v > 0; tag.position.set(12.3, 4.6 + v * 1.8, 2.6); tag.scale.set(2.2, 0.7, 1); tag.material.opacity = Math.min(1, v * 4) * (1 - Math.max(0, v - 0.7) / 0.3);
      camMove(c, ease(lt / 2.05), [16.4, 4.8, -3.4], [15.8, 4.6, -2.8], [12.6, 3.9, 2.0], [12.6, 4.0, 2.0]); } };
  }],
  // A sandwich cost seven.
  [6.25, 8.0, () => {
    const { scene } = street(); const v = ch(VENDOR, -15.5, 0, -6.5, 0, scene); const e = ch(EATER, -15.2, 0, -3.4, Math.PI, scene);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 1.1), new THREE.MeshStandardMaterial({ color: '#8d5a35' })); counter.position.set(-15.5, 1.3, -5.2); counter.castShadow = counter.receiveShadow = true; scene.add(counter);
    const sw = new THREE.Group(); [['#f3c98b', 0], ['#7cb342', 0.12], ['#e53935', 0.2], ['#f3c98b', 0.3]].forEach(([col, y]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: col })); b.position.y = y; sw.add(b); }); scene.add(sw);
    const band = wristBand('#ffd54f'); e.armL.add(band); band.position.set(0, -1.6, 0); const tag = floatText('-7 MIN', '#ffd54f'); scene.add(tag); const c = camera(44);
    return { scene, cam: c, update(lt) { v.expr = 'grin'; v.armL.rotation.x = -1.35; v.armR.rotation.x = -1.35; const u = easeOut(clamp((lt - 0.2) / 0.7)); sw.position.set(-15.3, 3.0, lerp(-4.9, -4.2, u));
      e.armL.rotation.x = -1.2 * u; e.armR.rotation.x = -1.2 * u; e.expr = 'happy';
      const w = clamp((lt - 0.7) / 1.0); tag.visible = w > 0; tag.position.set(-14.2, 5.6 + w * 1.6, -3.0); tag.scale.set(2.2, 0.7, 1); tag.material.opacity = Math.min(1, w * 4) * (1 - Math.max(0, w - 0.7) / 0.3);
      camMove(c, ease(lt / 1.75), [-11.6, 5.0, 3.0], [-12.2, 4.8, 2.0], [-15.3, 3.6, -4.8], [-15.3, 3.7, -5.0]); } };
  }],
  // LoopKid found a vending machine...
  [8.0, 9.9, () => {
    const { scene } = street(); const k = ch(LK, -7, 0, -1.2, 0, scene); const P = crowd(scene, 4, 40); P.forEach((p) => { p.root.position.z = 0.4; }); const c = camera(46);
    return { scene, cam: c, update(lt) { stroll(P, lt); const u = clamp(lt / 1.7); const x = lerp(-6.5, -0.4, u), z = lerp(-1.0, -2.6, u); k.root.position.set(x, 0, z); k.root.rotation.y = faceTo(-6.5, -1.0, -0.4, -2.6) * (1 - u) + Math.PI * u * 0.7;
      if (u < 0.95) walk(k, lt, 0.55, 7.5); camMove(c, ease(u), [-9.5, 4.4, 6.5], [-6.0, 4.6, 7.0], [-4.5, 3.4, -2.2], [-0.4, 3.8, -4.2]); } };
  }],
  // ...that owed him eleven years.
  [9.9, 11.6, () => {
    const { scene, S } = street(); const c = camera(40); S.vm.userData.setScreen('owed');
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 1.7), [CX - 0.4, 4.6, FZ + 3.4], [CX - 0.1, 4.5, FZ + 1.7], [CX, 4.45, FZ], [CX, 4.45, FZ]); } };
  }],
  // He'd never used it.
  [11.6, 13.5, () => {
    const { scene } = street(); const k = ch(LK, 0.6, 0, -2.6, Math.PI, scene); const c = camera(42);
    return { scene, cam: c, update(lt) { k.expr = 'confused'; k.head.rotation.z = 0.12; k.head.rotation.x = -0.1; k.armR.rotation.x = -2.2; k.armR.rotation.z = -0.55;
      camMove(c, ease(lt / 1.9), [3.0, 4.9, -5.2], [2.6, 4.8, -5.0], [0.6, 4.4, -2.6], [0.6, 4.5, -2.6]); } };
  }],
  // He pressed REFUND.
  [13.5, 15.4, () => {
    const { scene, S } = street(); const k = ch(LK, CX + 1.4, 0, FZ + 2.3, Math.PI, scene); const c = camera(40); const b = S.vm.userData.button;
    return { scene, cam: c, update(lt) { k.expr = 'neutral'; const u = easeOut(clamp((lt - 0.2) / 0.7)); k.armR.rotation.x = -1.5 * u; k.armR.rotation.z = 0.12 * u;
      const p = clamp((lt - 0.85) / 0.15) * (1 - clamp((lt - 1.3) / 0.3)); b.position.z = 0.1 - p * 0.06; b.material.emissiveIntensity = 0.15 + clamp((lt - 0.85) / 0.2) * 2.5;
      camMove(c, ease(lt / 1.9), [CX - 2.2, 3.9, FZ + 2.4], [CX - 1.9, 3.8, FZ + 1.9], [CX, 3.7, FZ], [CX, 3.7, FZ]); } };
  }],
  // Somewhere beneath the street, a woman gasped.
  [15.4, 16.9, () => {
    const { scene } = street(); const gr = makeGrate(); gr.position.set(-2.2, 0, -0.8); scene.add(gr); const c = camera(44);
    return { scene, cam: c, update(lt) { camMove(c, easeOut(lt / 1.5), [-2.2, 6.0, 3.5], [-2.2, 1.4, -0.2], [-2.2, 0, -0.8], [-2.2, 0, -0.85]); },
      overlay(g, lt) { fill(g, '#000', (lt - 0.9) / 0.6); }, always: true };
  }],
  [16.9, 19.0, () => {
    const scene = new THREE.Scene(); const V = buildVault(scene); const m = ch(MOM, 0, 0.5, -2, 0, scene); const c = camera(44);
    return { scene, cam: c, update(lt, t) { V.pods.forEach((p, i) => { p.rotation.y = t * 0.6 + i; }); m.expr = lt < 0.4 ? 'neutral' : 'shock'; const u = easeOut(clamp((lt - 0.35) / 0.3)); m.body.rotation.x = -0.12 * u; m.head.rotation.x = -0.2 * u; m.armL.rotation.x = -0.6 * u; m.armR.rotation.x = -0.6 * u;
      camMove(c, ease(lt / 2.1), [0.4, 11.5, 5.5], [0.4, 6.4, 6.8], [0, 3.6, -2], [0, 4.4, -2]); },
      overlay(g, lt) { fill(g, '#000', 1 - lt / 0.5); }, always: true };
  }],
  // "Oh, thank God. You kept the receipt."
  [19.0, 22.5, () => {
    const scene = new THREE.Scene(); const V = buildVault(scene); const m = ch(MOM, 0, 0.5, -2, 0, scene); const c = camera(36);
    return { scene, cam: c, update(lt, t) { V.pods.forEach((p, i) => { p.rotation.y = t * 0.6 + i; }); talk(m, t, 'happy', 'talkhappy'); m.armL.rotation.x = -1.5; m.armR.rotation.x = -1.5; m.armL.rotation.z = 0.2; m.armR.rotation.z = -0.2; m.head.rotation.x = 0.05;
      camMove(c, ease(lt / 3.5), [0.9, 5.4, 4.6], [0.5, 5.1, 3.2], [0, 4.6, -2], [0, 4.7, -2]); } };
  }],
  // A strip of paper slid out.
  [22.5, 24.6, () => {
    const { scene, S } = street(); const r = makeReceipt(); r.position.set(CX, S.vm.userData.slotY, FZ + 0.06); scene.add(r); const c = camera(40);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.15) / 1.6)); r.scale.set(1, Math.max(0.001, u), 1); r.userData.curl(u); r.userData.setReveal(0);
      camMove(c, ease(lt / 2.1), [CX + 1.6, 3.2, FZ + 3.0], [CX + 1.1, 2.9, FZ + 2.2], [CX, 2.0, FZ], [CX, 1.8, FZ]); } };
  }],
  // LoopKid recognized his mother's handwriting.
  [24.6, 27.2, () => {
    const { scene } = street(); const k = ch(LK, 0.6, 0, -3.0, 0, scene); const r = makeReceipt(); r.position.set(0.6, 4.1, -1.7); r.rotation.x = -0.5; r.scale.setScalar(0.9); r.rotation.y = Math.PI; scene.add(r); const c = camera(42);
    return { scene, cam: c, update(lt) { k.expr = lt < 0.9 ? 'neutral' : 'shock'; k.armL.rotation.x = -1.25; k.armR.rotation.x = -1.25; k.armL.rotation.z = 0.35; k.armR.rotation.z = -0.35; k.head.rotation.x = 0.35 - clamp((lt - 0.9) / 0.3) * 0.3;
      camMove(c, ease(lt / 2.6), [-1.4, 5.0, 2.4], [-0.8, 4.9, 1.2], [0.6, 4.4, -3.0], [0.6, 4.6, -3.0]); } };
  }],
  // For my son. Take whatever he needs.
  [27.2, 30.6, () => {
    const { scene } = street(); const r = makeReceipt(); r.position.set(0.6, 4.3, -1.7); r.rotation.x = -0.35; scene.add(r); const c = camera(30);
    return { scene, cam: c, update(lt) { r.userData.setReveal(clamp((lt - 0.1) / 2.7)); camMove(c, ease(lt / 3.4), [0.6, 4.1, 0.9], [0.6, 3.75, 0.5], [0.6, 3.2, -2.0], [0.6, 3.1, -2.05]); } };
  }],
  // He'd been sick as a baby.
  [30.6, 32.8, () => {
    const scene = new THREE.Scene(); const R = buildHospital(scene); const b = ch(LK, -2.2, 2.25, -3.6, 0, scene, { scale: 0.4 }); noSwords(b); { const bl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.32, 1.4), new THREE.MeshStandardMaterial({ color: '#cfe8ff', roughness: 0.9 })); bl.position.set(-1.45, 2.5, -3.6); bl.castShadow = bl.receiveShadow = true; scene.add(bl); } b.root.rotation.order = 'YXZ'; b.root.rotation.y = -Math.PI / 2; b.root.rotation.x = -Math.PI / 2;
    const m = ch(MOM, -3.6, 0, -3.0, faceTo(-3.6, -3.0, -1.0, -3.6), scene); const c = camera(42); void R;
    return { scene, cam: c, filter: SEPIA, update(lt, t) { b.expr = 'worried'; b.armL.rotation.x = Math.sin(t * 2) * 0.2; m.expr = 'worried'; m.head.rotation.x = 0.45; m.armL.rotation.x = -1.0; m.armR.rotation.x = -0.9;
      camMove(c, ease(lt / 2.2), [2.6, 7.6, 1.8], [2.0, 6.8, 0.9], [-1.4, 2.8, -3.4], [-1.2, 2.6, -3.5]); } };
  }],
  // He remembered nothing.
  [32.8, 34.5, () => {
    const scene = new THREE.Scene(); buildHospital(scene); const b = ch(LK, -2.2, 2.25, -3.6, 0, scene, { scale: 0.4 }); noSwords(b); { const bl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.32, 1.4), new THREE.MeshStandardMaterial({ color: '#cfe8ff', roughness: 0.9 })); bl.position.set(-1.45, 2.5, -3.6); bl.castShadow = bl.receiveShadow = true; scene.add(bl); } b.root.rotation.order = 'YXZ'; b.root.rotation.y = -Math.PI / 2; b.root.rotation.x = -Math.PI / 2;
    const m = ch(MOM, -3.6, 0, -3.0, faceTo(-3.6, -3.0, -1.0, -3.6), scene); const c = camera(40); const r = { scene, cam: c, filter: SEPIA,
      update(lt) { b.expr = 'neutral'; m.expr = 'worried'; m.head.rotation.x = 0.45; r.filter = SEPIA + ` blur(${(clamp((lt - 0.5) / 1.2) * 10).toFixed(1)}px)`;
        camMove(c, ease(lt / 1.7), [1.4, 5.8, -0.6], [0.6, 4.4, -2.0], [-0.8, 2.3, -3.6], [-0.8, 2.3, -3.6]); },
      overlay(g, lt) { fill(g, '#fff4e0', Math.min(0.55, (lt - 0.8) / 0.9)); }, always: true }; return r;
  }],
  // He did remember all eleven birthdays without her.
  [34.5, 38.3, () => {
    const scene = new THREE.Scene(); const K = buildKitchen(scene); K.chairs.forEach((c, i) => { c.position.set(i ? 1.4 : -1.4, 0, -4.3); c.rotation.y = 0; }); K.gift.position.set(1.4, 2.76, -2.6); const k = ch(LK, -1.4, 0, -4.2, 0, scene);
    const cakes = Array.from({ length: 11 }, (_, i) => { const ck = makeCake(i + 1); ck.position.set(-1.3, 2.76, -2.5); scene.add(ck); ck.visible = false; return ck; }); const c = camera(42); void K;
    return { scene, cam: c, update(lt) { const n = Math.min(10, Math.floor(clamp((lt - 0.15) / 3.0) * 11)); cakes.forEach((ck, i) => { ck.visible = i === n; }); const s = lerp(0.62, 1.0, n / 10); k.root.scale.setScalar(s); k.root.position.y = 2.15 - 2 * s;
      k.legL.rotation.x = k.legR.rotation.x = -Math.PI / 2; k.armL.rotation.x = k.armR.rotation.x = -0.9; k.expr = 'worried'; k.head.rotation.y = n % 2 ? 0.25 : 0.05;
      camMove(c, ease(lt / 3.8), [0.2, 5.8, 6.4], [0.0, 5.4, 5.0], [0, 3.6, -3.2], [0, 3.6, -3.2]); },
      overlay(g, lt) { const n = Math.floor(clamp((lt - 0.15) / 3.0) * 11); const f = ((lt - 0.15) / 3.0 * 11) % 1; if (lt > 0.15 && n < 11) fill(g, '#ffffff', 0.12 * (1 - f / 0.25)); g.save(); g.font = '900 150px Inter'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,0.9)'; g.shadowColor = '#ff8fb1'; g.shadowBlur = 30; g.fillText(String(Math.min(11, n + 1)), W / 2, H * 0.2); g.restore(); }, always: true };
  }],
  // The screen lit up.
  [38.3, 40.2, () => {
    const { scene, S } = street(); const k = ch(LK, CX + 1.2, 0, FZ + 2.4, Math.PI, scene); const c = camera(40); const vm = S.vm.userData; let last = '';
    return { scene, cam: c, update(lt) { k.expr = 'shock'; const st = lt < 0.4 ? 'off' : lt < 0.7 ? (Math.floor(lt * 30) % 2 ? 'off' : 'choice') : 'choice'; if (st !== last) { vm.setScreen(st); last = st; }
      camMove(c, ease(lt / 1.9), [CX - 2.2, 4.9, FZ + 4.4], [CX - 1.8, 4.8, FZ + 3.6], [CX - 0.3, 4.3, FZ], [CX - 0.2, 4.4, FZ]); } };
  }],
  // Cash, or original payment method?
  [40.2, 42.6, () => {
    const { scene, S } = street(); S.vm.userData.setScreen('choice'); const c = camera(38);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 2.4), [CX, 4.45, FZ + 2.5], [CX, 4.45, FZ + 1.9], [CX, 4.45, FZ], [CX, 4.45, FZ]); } };
  }],
  // LoopKid tapped the second button.
  [42.6, 45.0, () => {
    const { scene, S } = street(); const k = ch(LK, CX + 1.45, 0, FZ + 2.0, Math.PI, scene); const vm = S.vm.userData; vm.setScreen('choice'); let last = 'choice'; const c = camera(42);
    return { scene, cam: c, update(lt) { k.expr = 'neutral'; const u = easeOut(clamp((lt - 0.2) / 0.6)); k.armR.rotation.x = -1.75 * u; k.armR.rotation.z = 0.1 * u; const st = lt > 0.85 ? 'pick' : 'choice'; if (st !== last) { vm.setScreen(st); last = st; }
      camMove(c, ease(lt / 2.4), [CX - 1.8, 5.1, FZ + 3.6], [CX - 1.5, 5.0, FZ + 3.0], [CX + 0.2, 4.3, FZ], [CX, 4.3, FZ]); } };
  }],
  // The machine door swung open.
  [45.0, 47.3, () => {
    const { scene, S } = street(); const k = ch(LK, LKP[0], 0, LKP[1], faceTo(LKP[0], LKP[1], -0.5, -6), scene); const vm = S.vm.userData; vm.setScreen('pick'); const c = camera(44);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.3) / 1.3)); vm.setDoor(u); k.expr = lt > 0.5 ? 'shock' : 'neutral'; k.root.position.z = LKP[1] + u * 0.6; k.armL.rotation.x = -0.6 * u; k.armR.rotation.x = -0.6 * u;
      camMove(c, ease(lt / 2.3), [-2.0, 4.6, 7.5], [-1.6, 4.3, 6.0], [-0.2, 3.6, -5.5], [-0.4, 3.4, -5.5]); },
      };
  }],
  // A woman in hospital slippers stumbled out,
  [47.3, 49.3, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const m = ch(MOM, -0.6, 0, -6.4, 0, scene); const c = camera(40);
    return { scene, cam: c, update(lt) { const u = clamp(lt / 2.0); m.root.position.z = lerp(-6.6, -4.6, u); walk(m, lt, 0.5, 5); m.body.rotation.x = 0.08 + Math.sin(lt * 5) * 0.05; c.fov = 58; c.updateProjectionMatrix();
      camMove(c, ease(lt / 2.0), [1.8, 1.3, 2.8], [1.6, 1.2, 2.0], [-0.6, 0.9, -5.2], [-0.6, 0.9, -4.6]); } };
  }],
  // ...clutching a tiny green hat.
  [49.3, 51.7, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene); const c = camera(44);
    return { scene, cam: c, update(lt) { const u = clamp(lt / 1.6); m.root.position.set(lerp(-0.6, MOMP[0], u), 0, lerp(-4.6, MOMP[1], u)); if (u < 1) walk(m, lt, 0.35, 5); clutch(m); m.body.rotation.z = Math.sin(lt * 4) * 0.06 * (1 - u); m.expr = 'worried'; k.expr = 'shock';
      camMove(c, ease(lt / 2.4), [3.2, 5.0, 8.0], [2.6, 4.8, 6.6], [-0.4, 3.2, -3.2], [-0.6, 3.4, -3.0]); } };
  }],
  // She looked straight past him.
  [51.7, 53.6, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene); const c = camera(40);
    return { scene, cam: c, update(lt) { clutch(m); m.expr = 'worried'; m.head.rotation.y = Math.sin(lt * 2.2) * 0.75; m.head.rotation.x = -0.1; k.expr = 'worried';
      camMove(c, ease(lt / 1.9), [5.0, 5.7, -0.6], [4.7, 5.6, -0.9], [MOMP[0], 4.5, MOMP[1]], [MOMP[0], 4.6, MOMP[1]]); } };
  }],
  // "Where's my baby?"
  [53.6, 55.8, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene); k.root.visible = false; const c = camera(40);
    return { scene, cam: c, update(lt, t) { clutch(m); talk(m, t, 'worried', 'talkworried'); m.head.rotation.y = 0.3 + Math.sin(lt * 1.8) * 0.2;
      camMove(c, ease(lt / 2.2), [3.4, 5.0, -2.0], [3.0, 4.95, -2.2], [MOMP[0], 4.5, MOMP[1]], [MOMP[0], 4.55, MOMP[1]]); } };
  }],
  // LoopKid took off his green aviator cap.
  [55.8, 58.6, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene); const cap = capOnly(scene); cap.visible = false; let off = false; const c = camera(38);
    return { scene, cam: c, update(lt) { clutch(m); m.expr = 'confused'; k.expr = 'neutral';
      const up = easeOut(clamp((lt - 0.1) / 0.6)), down = ease(clamp((lt - 0.9) / 0.9)); const a = up * (1 - down);
      k.armL.rotation.x = -2.7 * a - 1.0 * down; k.armR.rotation.x = -2.7 * a - 1.0 * down; k.armL.rotation.z = 0.45 * a + 0.35 * down; k.armR.rotation.z = -0.45 * a - 0.35 * down;
      if (lt > 0.85 && !off) { capOff(k); cap.visible = true; off = true; }
      cap.position.set(LKP[0] - 1.25 * down, 4.85 - 1.3 * down + 0.25 * up * (1 - down), LKP[1]); cap.rotation.set(0, -Math.PI / 2, Math.PI * 0.9 * down);
      camMove(c, ease(lt / 2.8), [-1.4, 5.0, 0.8], [-1.0, 4.8, 0.2], [LKP[0], 4.4, LKP[1]], [LKP[0] - 0.3, 4.1, LKP[1]]); } };
  }],
  // Inside, stitched crookedly into the lining, was his name.
  [58.6, 62.9, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); const k = ch(LK, 0.6, 0, -4.4, 0, scene); capOff(k); const cap = makeAviatorCap({ inside: true }); cap.scale.setScalar(0.85); cap.position.set(0.6, 3.5, -2.9); cap.rotation.x = 0.25; scene.add(cap); const c = camera(36);
    return { scene, cam: c, update(lt) { k.expr = 'shy'; k.head.rotation.x = 0.45; k.armL.rotation.x = -1.1; k.armR.rotation.x = -1.1; k.armL.rotation.z = 0.25; k.armR.rotation.z = -0.25;
      camMove(c, ease(lt / 4.3), [0.6, 5.6, -1.0], [0.6, 5.0, -1.6], [0.6, 3.2, -3.0], [0.6, 3.2, -3.0]); } };
  }],
  // His mother touched the stitching.
  [62.9, 65.5, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene, { capped: false }); const cap = makeAviatorCap({ inside: true }); cap.scale.setScalar(0.85); cap.position.set(0.55, 3.55, LKP[1]); cap.rotation.set(0, Math.PI / 2, -0.35); scene.add(cap); const c = camera(40);
    return { scene, cam: c, update(lt) { k.expr = 'shy'; k.armL.rotation.x = -1.2; k.armR.rotation.x = -1.2; k.head.rotation.x = 0.3; const u = ease(clamp((lt - 0.4) / 0.9)); m.armL.rotation.x = -1.15; m.armL.rotation.z = 0.55; m.armR.rotation.x = -1.0 - 0.45 * u; m.armR.rotation.z = -0.5 + 0.5 * u;
      m.root.position.x = MOMP[0] + 0.5 * u; m.expr = lt < 1.4 ? 'shock' : 'shy'; m.head.rotation.x = 0.3;
      camMove(c, ease(lt / 2.6), [0.2, 5.6, 5.0], [0.2, 5.3, 4.0], [0.2, 3.7, LKP[1]], [0.2, 3.8, LKP[1]]); } };
  }],
  // "You grew into it."
  [65.5, 67.5, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene, { capped: false }); k.root.visible = false; m.root.position.x = MOMP[0] + 0.5; const tears = makeTears(scene, m); const c = camera(40);
    return { scene, cam: c, update(lt, t) { talk(m, t, 'smile', 'talkhappy'); tears(lt * 0.8); m.armL.rotation.x = -1.15; m.armL.rotation.z = 0.55; m.armR.rotation.x = -1.4;
      camMove(c, ease(lt / 2.0), [3.8, 5.0, -2.0], [3.4, 4.95, -2.2], [MOMP[0] + 0.5, 4.5, MOMP[1]], [MOMP[0] + 0.5, 4.55, MOMP[1]]); } };
  }],
  [67.5, DURATION, () => {
    const { scene, S } = street(); S.vm.userData.setDoor(1); S.vm.userData.setScreen('pick'); const { m, k } = pair(scene, { capped: false }); const c = camera(44); const d = DURATION - 67.5;
    return { scene, cam: c, update(lt) { const u = easeOut(clamp(lt / 0.8)); m.root.position.x = lerp(MOMP[0] + 0.5, 0.0, u); k.root.position.x = lerp(LKP[0], 1.45, u);
      m.armL.rotation.x = m.armR.rotation.x = -1.4 * u; m.armL.rotation.z = 0.9 * u; m.armR.rotation.z = -0.9 * u; k.armL.rotation.x = k.armR.rotation.x = -1.2 * u; k.armL.rotation.z = 0.7 * u; k.armR.rotation.z = -0.7 * u; m.expr = 'happy'; k.expr = 'happy'; m.head.rotation.y = 0.3;
      camMove(c, ease(lt / d), [0.7, 4.6, 5.5], [0.7, 9.5, 11.0], [0.7, 3.8, -2.8], [0.7, 4.2, -3.2]); },
      overlay(g, lt) { fill(g, '#000', (lt - (d - 0.9)) / 0.9); }, always: true };
  }],
];
// every street shot: the extras walk and idle
SHOTS.forEach((sh) => { const f = sh[2]; sh[2] = () => { const r = f(); const E = r.scene.userData.extras; if (E) { const u = r.update; r.update = (lt, t) => { stroll(E.P, lt); E.S.forEach((p, i) => { idle(p, t + i); p.head.rotation.y = Math.sin(t * 0.7 + i) * 0.4; }); u(lt, t); }; } return r; }; });
