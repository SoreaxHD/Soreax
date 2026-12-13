// Episode 4: the 7:12 loop (Return by Death). Times are seconds of the unsped voice (audio/sections.json);
// SPEED in main.js turns them into video time.
import { THREE, rng, clamp, lerp, ease, easeOut, v3, makeChar, walk, idle } from './lib.js';
import { addCap } from './lib2.js';
import { DECK, HINGE, SEC_END, BOOTH, STALL, ROOF, BED, SILL, CLOCK, makeCat, catSit, makeCupcake, makeMarble, makeBubble, makePigeon, makeRibbon, makeRibbons, makeCrumbs, makeCrumbBag, makeCoin, makeBolt, shadowOf, swapFX, makeClock,
  buildBedroom, inBed, bedPose, buildCanal, sectionPose, buildUnderwater } from './loop.js';

export const W = 1080, H = 1920;
export const DURATION = 213.96;

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'grin' };
const MILO = { model: 'auto', shirt: '#ff8f00', pattern: 'hoodie', accent: '#ffe0b2', pants: '#1e3a5f', jeans: true, shoes: '#ffffff', hair: '#6b3e1f', hairStyle: 'spiky', skin: '#e2b088', expr: 'grin', scale: 0.97 };
const RED = { model: 'auto', shirt: '#d32f2f', pattern: 'buttons', accent: '#ffcdd2', pants: '#263238', jeans: false, shoes: '#212121', hair: '#141414', hairStyle: 'long', skin: '#8a5636', expr: 'smile', scale: 0.9 };
const MARB = { model: 'auto', shirt: '#f06292', pattern: 'stripes', accent: '#ffffff', pants: '#5e35b1', jeans: false, shoes: '#ffffff', hair: '#f2c14e', hairStyle: 'bob', bow: '#ff4f9a', skin: '#f6d2b0', expr: 'happy', scale: 0.88 };
const SHB = { model: 'auto', shirt: '#43a047', pattern: 'hoodie', accent: '#c8e6c9', pants: '#212121', hair: '#141414', hairStyle: 'curly', skin: '#b67b52', expr: 'smirk', scale: 0.9 };
const KEEP = { model: 'auto', shirt: '#1a237e', pattern: 'buttons', accent: '#f5c542', pants: '#1a237e', jeans: false, shoes: '#111111', hair: '#9e9e9e', hairStyle: 'dad', skin: '#e2b088', expr: 'worried', scale: 1.08 };
const LITTLE = { model: 'auto', shirt: '#fdd835', pattern: null, pants: '#1e88e5', hair: '#7b3f1d', hairStyle: 'short', skin: '#f0c29b', expr: 'happy', kid: true, scale: 0.85 };

// Milo's lines (unsped): his mouth moves
const MILO_LINES = [[22.3, 25.98], [51.82, 53.42], [91.94, 93.46], [127.72, 130.0], [195.72, 197.56]];
const LK_LINES = [[82.04, 85.04], [200.58, 204.58]];
function talk(c, t, base = 'grin', open = 'talkhappy', lines = MILO_LINES) { const on = lines.some(([a, b]) => t >= a && t <= b); c.expr = on && Math.sin(t * 23) > -0.25 ? open : base; }

// ---------- helpers ----------
const Y = DECK + 0.11; // standing on the bridge deck
function camera(fov = 50) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1500); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); const k = c.userData.k || 1; if (k !== 1) c.position.sub(L).multiplyScalar(k).add(L); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function ch(o, x, y, z, ry, parent, extra = {}) { const c = makeChar({ ...o, ...extra }); place(c.root, x, y, z, ry); parent.add(c.root); return c; }
function inHand(c, arm, obj, x = 0, y = -2.0, z = 0) { c[arm].add(obj); obj.position.set(x, y, z); return obj; }
function sun(scene, k = 1) { const d = new THREE.DirectionalLight('#fff4e0', 2.6 * k); d.position.set(30, 50, 35); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.near = 1; sc.far = 200; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; scene.add(d); scene.add(new THREE.HemisphereLight('#d6e8ff', '#6b5d48', 1.4 * k)); return d; }
function canal(o = {}) { const scene = new THREE.Scene(); const C = buildCanal(scene, o); sun(scene, o.k ?? 1); return { scene, C }; }
function room(o = {}) { const scene = new THREE.Scene(); const R = buildBedroom(scene, o); return { scene, R }; }
function people(scene, C, spots) { return spots.map(([x, z, ry], i) => ch(C.people[i % C.people.length], x, 3, z, ry, scene)); }
function stroll(P, lt) { P.forEach((p, i) => { p.root.position.z += Math.cos(p.root.rotation.y) * 0.03; p.root.position.x += Math.sin(p.root.rotation.y) * 0.03; walk(p, lt + i, 0.45, 6); }); }
function tickScene(scene, t) { const w = scene.userData.water; if (w) w.userData.tick(t); if (scene.userData.wheel) scene.userData.wheel.update(t); }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
function redPulse(g, a) { if (a <= 0) return; const gr = g.createRadialGradient(W / 2, H / 2, H * 0.18, W / 2, H / 2, H * 0.7); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(150,0,0,${clamp(a) * 0.9})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
const beat = (lt, rate = 1.6) => Math.pow(Math.max(0, Math.sin(lt * rate * Math.PI * 2)), 6);
// LoopKid's and Milo's spots on the bridge in the first loop
const LK1 = [-5.8, -0.6], MI1 = [-5.8, 0.7], GIRL1 = 1.7; // girl: local x on the section
function bridgeKids(scene, C, { girl = true, milo = true, lk = true } = {}) {
  const k = lk ? ch(LK, LK1[0], Y, LK1[1], Math.PI / 2, scene) : null; const m = milo ? ch(MILO, MI1[0], Y, MI1[1], Math.PI / 2, scene) : null;
  const r = girl ? ch(RED, GIRL1, 0.11, 0, -Math.PI / 2 + 0.3, C.sec) : null; let rib = null; if (r) { rib = makeRibbons(3); r.headSlot.add(rib); rib.position.set(0, 1.6, 0); rib.scale.setScalar(0.8); }
  return { k, m, r, rib };
}
function sleeper(scene, u = 0) { const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4); bedPose(k, u); return k; }
function clockShot(t0, t1, text = '7:12', { flash = true, dark = false } = {}) {
  return [t0, t1, () => {
    const { scene, R } = room(); R.clock.visible = false; const clk = makeClock(text); clk.position.set(CLOCK.x, 1.6, CLOCK.z + 0.1); scene.add(clk); const k = sleeper(scene, 0); R.blanket.visible = true;
    const c = camera(34); const d = t1 - t0;
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / d), [CLOCK.x + 0.9, 2.55, CLOCK.z + 3.4], [CLOCK.x + 0.55, 2.3, CLOCK.z + 2.4], [CLOCK.x, 1.95, CLOCK.z], [CLOCK.x, 1.98, CLOCK.z]); },
      overlay(g, lt) { if (flash) fill(g, '#ffffff', 1 - lt / 0.35); if (dark) fill(g, '#000', 1 - lt / 0.5); }, vig: 0.55 };
  }];
}
function catLand(t0, t1, cam, { icing = false, look = [SILL.x, 3.6, SILL.z] } = {}) {
  return [t0, t1, () => {
    const { scene, R } = room(); const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, 0.3); scene.add(cat.root); cat.icing.visible = icing; const fx = swapFX(scene, SILL.x, SILL.y + 1.0, SILL.z + 0.1, 0.9);
    const k = sleeper(scene, 0); R.blanket.visible = true; const c = camera(40); const d = t1 - t0;
    return { scene, cam: c, update(lt, t) { const u = clamp((lt - 0.15) / 0.45); cat.root.visible = lt > 0.12; cat.root.position.y = SILL.y + (1 - easeOut(u)) * 0.9; catSit(cat, t); if (u < 1) { cat.body.rotation.x = -0.2; cat.legs.forEach((l) => (l.rotation.x = 0.3)); } fx((lt - 0.05) / 0.6);
      camMove(c, ease(lt / d), cam[0], cam[1], look, look); } };
  }];
}

// ---------- shots ----------
export const SHOTS = [
  // In this town... everyone woke up with an ability on their twelfth birthday.
  [0, 4.4, () => {
    const { scene, C } = canal({ people: 8, seed: 2 }); const P = people(scene, C, [[-12, -20, 0], [-13, 6, Math.PI], [12.5, -14, 0], [13.5, 10, Math.PI], [-11.5, 26, Math.PI], [15, 0, 1.2]]);
    const bal = []; const r = rng(4); for (let i = 0; i < 6; i++) { const b = makeBubble(0.4 + r() * 0.3); place(b, -12.5 + r() * 2, 7 + r() * 3, -20 + r() * 3); scene.add(b); bal.push(b); }
    const c = camera(52);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); stroll(P, lt); bal.forEach((b, i) => (b.position.y += 0.02 + i * 0.003));
      camMove(c, ease(lt / 4.4), [-4, 34, 46], [-2, 22, 30], [4, 4, -6], [4, 5, -4]); } };
  }],
  // LoopKid found out what his was the first time he died.
  [4.4, 8.1, () => {
    const { scene, R } = room(); const k = sleeper(scene, 0); R.blanket.visible = true; const c = camera(42);
    return { scene, cam: c, update(lt) { camMove(c, ease(lt / 3.7), [BED.x + 2.8, 8.2, BED.z + 1.6], [BED.x + 1.6, 7.0, BED.z - 0.4], [BED.x, 2.4, BED.z - 2.8], [BED.x, 2.3, BED.z - 3.0]); },
      overlay(g, lt) { redPulse(g, clamp((lt - 2.6) / 0.6) * 0.8); fill(g, '#000', (lt - 3.2) / 0.5); }, vig: 0.6 };
  }],
  // He found out the rule the first time he tried to tell his best friend.
  [8.1, 12.6, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0); bedPose(k, 1); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const c = camera(44);
    return { scene, cam: c, update(lt, t) { k.armR.rotation.x = -1.2 - Math.sin(lt * 6) * 0.15; k.head.rotation.y = 0.5; m.expr = 'smile';
      camMove(c, ease(lt / 4.5), [BED.x + 5.4, 5.2, BED.z + 6.2], [BED.x + 4.4, 4.9, BED.z + 4.8], [BED.x + 0.4, 3.6, BED.z + 0.4], [BED.x + 0.4, 3.6, BED.z + 0.4]); },
      overlay(g, lt) { if (lt > 3.0) { g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(0,0,0,${clamp((lt - 3) / 0.4)})`; g.fillRect(0, 0, W, H); g.restore(); } fill(g, '#000', (lt - 3.9) / 0.5); } };
  }],
  clockShot(12.6, 14.3),
  // Milo lands on LoopKid's bed with a birthday cupcake.
  [14.3, 17.7, () => {
    const { scene, R } = room(); const k = sleeper(scene, 0); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const cup = inHand(m, 'armR', makeCupcake(1.1), 0, -2.05, 0.15);
    const fx = swapFX(scene, BED.x - 1.55, 4.4, BED.z - 0.2, 1.3); const c = camera(46);
    return { scene, cam: c, update(lt) { const u = clamp((lt - 0.25) / 0.5); m.root.visible = lt > 0.25; m.pivot.position.y = 2.85 + (1 - easeOut(u)) * 2.2 - Math.sin(clamp((lt - 0.75) / 0.3) * Math.PI) * 0.15; fx((lt - 0.2) / 0.7);
      m.armR.rotation.x = -1.3; m.armL.rotation.z = 0.4 + Math.sin(lt * 3) * 0.05; m.expr = 'grin';
      camMove(c, ease(lt / 3.4), [BED.x + 6.5, 6.2, BED.z + 7.0], [BED.x + 5.4, 5.6, BED.z + 5.6], [BED.x + 0.7, 3.4, BED.z + 0.6], [BED.x + 0.8, 3.3, BED.z + 0.8]); } };
  }],
  // Across the room, the family cat lands on the windowsill where Milo was standing.
  [17.7, 22.26, () => {
    const { scene, R } = room(); const k = sleeper(scene, 0); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); inHand(m, 'armR', makeCupcake(1.1), 0, -2.05, 0.15);
    const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, 0.3); scene.add(cat.root); cat.icing.visible = true; const fx = swapFX(scene, SILL.x, SILL.y + 1, SILL.z + 0.1, 0.9); const c = camera(46);
    return { scene, cam: c, update(lt, t) { const u = clamp((lt - 1.6) / 0.45); cat.root.visible = lt > 1.55; cat.root.position.y = SILL.y + (1 - easeOut(u)) * 0.8; catSit(cat, t); fx((lt - 1.5) / 0.6); m.armR.rotation.x = -1.3; m.head.rotation.y = -0.6 * clamp(lt - 1.8);
      const p = ease(clamp((lt - 0.4) / 1.3)); camMove(c, p, [BED.x + 4.5, 5.6, BED.z + 6.4], [SILL.x - 0.6, 5.0, SILL.z + 6.6], [BED.x + 1, 3.4, BED.z + 1], [SILL.x, 3.8, SILL.z]); } };
  }],
  // "She let me swap. Getting her to hold the cupcake was the hard part."
  [22.26, 26.2, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4); bedPose(k, 0.25); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); inHand(m, 'armR', makeCupcake(1.1), 0, -2.05, 0.15);
    const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, -0.5); scene.add(cat.root); cat.icing.visible = true; const c = camera(40);
    return { scene, cam: c, update(lt, t) { talk(m, t); catSit(cat, t); m.armR.rotation.x = -1.3 - Math.sin(lt * 2) * 0.1; m.armL.rotation.x = -0.6 + Math.sin(lt * 5) * 0.2; m.head.rotation.y = 0.3;
      camMove(c, ease(lt / 3.9), [BED.x + 4.2, 4.6, BED.z + 4.2], [BED.x + 3.6, 4.5, BED.z + 3.6], [BED.x + 1.1, 4.2, BED.z + 1.6], [BED.x + 1.1, 4.2, BED.z + 1.6]); } };
  }],
  // On the way to the birthday fair, a girl blew bubbles that hardened into glass marbles.
  [26.2, 31.7, () => {
    const { scene, C } = canal({ people: 4, seed: 5 }); const g = ch(MARB, -15, 3, -2, 0.9, scene); const k = ch(LK, -12.5, 3, -12, 0, scene); const m = ch(MILO, -11.2, 3, -12.5, 0, scene);
    const B = []; const r = rng(9); const cols = ['#3fa9f5', '#ff5c8a', '#7cff6b', '#ffd54f', '#b388ff'];
    for (let i = 0; i < 7; i++) { const b = makeBubble(0.32); const mb = makeMarble(cols[i % 5], 0.2); scene.add(b, mb); B.push({ b, mb, t0: 0.6 + i * 0.45, dx: 0.6 + r() * 1.4, dz: (r() - 0.5) * 1.6 }); }
    const c = camera(46);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(g, lt); g.armR.rotation.x = -1.6; g.armR.rotation.z = -0.2; g.head.rotation.x = -0.1;
      k.root.position.z = -12 + lt * 2.2; m.root.position.z = -12.5 + lt * 2.2; walk(k, lt, 0.5, 6.5); walk(m, lt + 0.4, 0.5, 6.5); k.head.rotation.y = m.head.rotation.y = -0.6;
      for (const o of B) { const u = lt - o.t0; o.b.visible = u > 0 && u < 1.1; o.mb.visible = u >= 1.1; const x = -14.4 + o.dx * clamp(u / 1.1), z = -1.6 + o.dz * clamp(u / 1.1), y = 7.3 + clamp(u / 1.1) * 0.6;
        o.b.position.set(x, y, z); if (u >= 1.1) { const f = u - 1.1, yy = Math.max(3.2, y - 9 * f * f); o.mb.position.set(x + f * 0.3, yy === 3.2 ? 3.2 + Math.abs(Math.sin(f * 7)) * 0.4 * Math.exp(-f * 3) : yy, z); } }
      camMove(c, ease(lt / 5.5), [-6.5, 7.2, 4.5], [-7.0, 6.8, 6.5], [-13.8, 5.4, -4], [-13.2, 5.0, -2]); } };
  }],
  // A boy peeled his shadow off the pavement and sent it ahead to save him a place in line.
  [31.7, 36.6, () => {
    const { scene, C } = canal({ people: 0, seed: 6 }); const b = ch(SHB, -12, 3, 0, Math.PI / 2, scene); const sh = shadowOf(ch(SHB, -12, 3.02, 0, Math.PI / 2, scene));
    const queue = [[-12, 14], [-12, 16], [-12, 18]].map(([x, z], i) => ch(C.people[i], x, 3, z, 0, scene)); const c = camera(46);
    return { scene, cam: c, update(lt) { idle(b, lt); b.head.rotation.x = 0.5; b.armL.rotation.x = -0.6;
      const u = clamp((lt - 0.5) / 1.2); sh.root.rotation.set(-Math.PI / 2 * (1 - easeOut(u)), Math.PI / 2, 0); sh.root.position.set(-12 + (1 - u) * -2.6, 3.02, 0);
      const run = clamp((lt - 2.0) / 2.6); if (lt > 2.0) { sh.root.rotation.set(0, 0, 0); sh.root.position.set(-12, 3.02, 0 + run * 12.5); walk(sh, lt * 1.6, 0.8, 10); }
      camMove(c, ease(lt / 4.9), [-6.5, 9.5, -5.0], [-7.0, 9.0, -1.0], [-12, 3.4, 1.0], [-12, 3.4, 6.5]); } };
  }],
  // At the canal bridge, a kid in a red coat flicked her fingers.
  [36.6, 40.7, () => {
    const { scene, C } = canal({ people: 3, seed: 7 }); const { k, m, r, rib } = bridgeKids(scene, C); rib.visible = false; const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(k, lt); idle(m, lt + 1); idle(r, lt); k.head.rotation.y = m.head.rotation.y = 0.2;
      const f = clamp((lt - 2.6) / 0.25); r.armR.rotation.x = -1.4 * easeOut(clamp((lt - 2.0) / 0.5)); r.armR.rotation.z = -0.3 - f * 0.5; r.expr = 'smirk'; rib.visible = lt > 2.75; rib.scale.setScalar(0.8 * easeOut(clamp((lt - 2.75) / 0.5))); rib.userData.tick(t);
      camMove(c, ease(lt / 4.1), [-9.5, 6.0, 9.5], [-8.0, 5.6, 7.6], [-1.0, 4.8, 0], [0.2, 5.6, 0]); } };
  }],
  // Three silver ribbons danced over her head.
  [40.7, 43.5, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { r, rib } = bridgeKids(scene, C, { milo: false, lk: false }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(r, lt); r.expr = 'happy'; r.armR.rotation.x = -2.4 + Math.sin(lt * 4) * 0.2; r.armL.rotation.x = -2.0 + Math.cos(lt * 4) * 0.2; rib.userData.tick(t);
      camMove(c, ease(lt / 2.8), [GIRL1 + HINGE - 4.6, DECK + 3.4, 3.6], [GIRL1 + HINGE - 3.9, DECK + 3.8, 3.0], [GIRL1 + HINGE, DECK + 5.2, 0], [GIRL1 + HINGE, DECK + 5.8, 0]); } };
  }],
  // LoopKid pushed the orange goggles up on his green aviator cap.
  [43.5, 47.1, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m, r, rib } = bridgeKids(scene, C); const c = camera(36);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(m, lt); idle(r, lt); rib.userData.tick(t); r.armR.rotation.x = -2.2;
      const u = Math.sin(clamp((lt - 0.4) / 1.4) * Math.PI); k.armL.rotation.x = -2.7 * u; k.armL.rotation.z = 0.25 * u; k.head.rotation.x = -0.15; k.head.rotation.y = 0.1;
      camMove(c, ease(lt / 3.6), [LK1[0] + 3.4, Y + 4.8, LK1[1] - 3.2], [LK1[0] + 2.8, Y + 4.9, LK1[1] - 2.6], [LK1[0], Y + 4.5, LK1[1]], [LK1[0], Y + 4.6, LK1[1]]); } };
  }],
  // He opened his hand. Nothing.
  [47.1, 49.56, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m } = bridgeKids(scene, C, { girl: false }); const c = camera(34);
    return { scene, cam: c, update(lt) { idle(m, lt); k.armR.rotation.x = -1.35; k.armR.rotation.z = 0.15; k.head.rotation.x = 0.55; k.head.rotation.y = -0.2;
      scene.updateMatrixWorld(true); const h = new THREE.Vector3(0, -2.0, 0.2); k.armR.localToWorld(h); camMove(c, ease(lt / 2.46), [LK1[0] + 6.0, Y + 4.6, LK1[1] - 1.6], [LK1[0] + 5.2, Y + 4.4, LK1[1] - 1.4], [h.x - 0.4, h.y + 0.4, h.z], [h.x - 0.4, h.y + 0.4, h.z]); } };
  }],
  // Milo dropped a marble in it.
  [49.56, 51.5, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m } = bridgeKids(scene, C, { girl: false }); const mb = makeMarble('#3fa9f5', 0.17); scene.add(mb); const c = camera(34);
    return { scene, cam: c, update(lt) { k.armR.rotation.x = -1.35; k.armR.rotation.z = 0.15; k.head.rotation.x = 0.55; m.armL.rotation.x = -1.45; m.armL.rotation.z = 0.35; m.head.rotation.y = 0.5; m.head.rotation.x = 0.3; m.expr = 'smile';
      scene.updateMatrixWorld(true); const hand = new THREE.Vector3(0, -2.0, 0.25); k.armR.localToWorld(hand); const f = clamp((lt - 0.5) / 0.4); mb.position.set(hand.x, hand.y + 0.2 + (1 - f * f) * 1.2, hand.z);
      camMove(c, ease(lt / 1.94), [LK1[0] + 5.2, Y + 4.4, LK1[1] - 1.4], [LK1[0] + 4.8, Y + 4.3, LK1[1] - 1.2], [hand.x - 0.4, hand.y + 0.5, hand.z], [hand.x - 0.4, hand.y + 0.5, hand.z]); } };
  }],
  // "There. You make stuff appear."
  [51.5, 53.8, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m } = bridgeKids(scene, C, { girl: false }); const mb = inHand(k, 'armR', makeMarble('#3fa9f5', 0.17), 0, -2.15, 0.25); const c = camera(40);
    return { scene, cam: c, update(lt, t) { talk(m, t); idle(m, lt); m.head.rotation.y = 0.6; m.armL.rotation.x = -0.9 - Math.sin(lt * 6) * 0.2; k.armR.rotation.x = -1.2; k.armR.rotation.y = -0.5; k.head.rotation.y = -0.5;
      camMove(c, ease(lt / 2.3), [LK1[0] + 5.6, Y + 4.4, 0.2], [LK1[0] + 5.0, Y + 4.4, 0.1], [LK1[0], Y + 3.9, 0.05], [LK1[0], Y + 3.9, 0.05]); } };
  }],
  // Then came a sharp ping.
  [53.8, 56.0, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const c = camera(34);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp((lt - 0.7) / 0.25); C.bolt.position.z = 1.65 + u * 0.5; C.bolt.rotation.z = u * 4; C.bolt.position.y = DECK - 0.35 + u * 0.3;
      camMove(c, ease(lt / 2.2), [HINGE + 1.4, DECK - 0.4, 4.4], [HINGE + 0.9, DECK - 0.35, 3.4], [HINGE + 0.15, DECK - 0.35, 1.65], [HINGE + 0.15, DECK - 0.3, 1.8]); },
      overlay(g, lt) { fill(g, '#ffffff', (1 - Math.abs(lt - 0.75) / 0.12) * 0.6); } };
  }],
  // A bolt skipped across the bridge.
  [56.0, 58.1, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m, r, rib } = bridgeKids(scene, C); const c = camera(36);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); rib.userData.tick(t); idle(r, lt); r.armR.rotation.x = -2.2; k.head.rotation.x = m.head.rotation.x = 0.4;
      const x = HINGE - 0.3 - lt * 1.4; C.bolt.position.set(x, Y + 0.12 + Math.abs(Math.sin(lt * 7)) * 0.5 * Math.exp(-lt * 0.6), 0.3 + lt * 0.2); C.bolt.rotation.set(lt * 9, lt * 6, 0);
      camMove(c, ease(lt / 2.1), [HINGE - 0.5, Y + 0.6, 4.2], [HINGE - 2.3, Y + 0.6, 4.0], [HINGE - 0.5, Y + 0.4, 0], [HINGE - 3.0, Y + 0.5, 0]); } };
  }],
  // The walkway folded under the girl in red.
  [58.1, 60.9, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const { k, m, r, rib } = bridgeKids(scene, C); C.bolt.visible = false; const c = camera(46);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); rib.userData.tick(t); const f = easeOut(clamp((lt - 0.5) / 1.2)); sectionPose(C.sec, f, 0); r.expr = 'scared'; r.armR.rotation.x = r.armL.rotation.x = -2.5 * f; r.body.rotation.z = f * 0.3;
      k.expr = 'shock'; m.expr = 'shock'; k.armR.rotation.x = m.armL.rotation.x = -1.2 * f;
      camMove(c, ease(lt / 2.8), [-11.5, 7.4, 9.5], [-11.0, 7.0, 8.6], [0, 3.6, 0], [0.4, 3.2, 0]); } };
  }],
  // Milo swapped with her.
  [60.9, 62.55, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const k = ch(LK, LK1[0], Y, LK1[1], Math.PI / 2, scene); sectionPose(C.sec, 1, 0); C.bolt.visible = false;
    const m = ch(MILO, MI1[0], Y, MI1[1], Math.PI / 2, scene); const r = ch(RED, GIRL1, 0.11, 0, -Math.PI / 2, C.sec); const r2 = ch(RED, MI1[0] + 0.2, Y, MI1[1] + 0.2, Math.PI / 2, scene); const m2 = ch(MILO, GIRL1, 0.11, 0, -Math.PI / 2, C.sec);
    const f1 = swapFX(scene, MI1[0], Y + 2.5, MI1[1], 1.4), f2 = swapFX(scene, HINGE + GIRL1 * Math.cos(0.42), DECK - GIRL1 * Math.sin(0.42) + 2.5, 0, 1.4); const c = camera(50);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const s = lt > 0.55; m.root.visible = r.root.visible = !s; r2.root.visible = m2.root.visible = s; f1((lt - 0.4) / 0.7); f2((lt - 0.4) / 0.7);
      r.expr = 'scared'; r.armR.rotation.x = r.armL.rotation.x = -2.5; m2.expr = 'shock'; m2.armR.rotation.x = m2.armL.rotation.x = -2.6; r2.expr = 'shock'; k.expr = 'shock';
      camMove(c, ease(lt / 1.65), [-12, 6.4, 8.4], [-11.5, 6.2, 7.8], [-2, 4, 0], [-1.6, 3.9, 0]); },
      overlay(g, lt) { fill(g, '#dffcff', (1 - Math.abs(lt - 0.55) / 0.15) * 0.7); } };
  }],
  // She landed beside LoopKid.
  [62.55, 64.45, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); const k = ch(LK, LK1[0], Y, LK1[1], Math.PI / 2, scene); const r = ch(RED, MI1[0] + 0.2, Y, MI1[1] + 0.2, Math.PI / 2, scene); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const c = camera(42);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp(lt / 0.35); r.root.position.y = Y + (1 - easeOut(u)) * 1.2; r.body.rotation.x = 0.25 * (1 - u) + 0.12; r.expr = 'shock'; r.head.rotation.y = 0.4; k.head.rotation.y = -0.6; k.expr = 'shock';
      camMove(c, ease(lt / 1.9), [LK1[0] + 6.5, Y + 3.6, 4.0], [LK1[0] + 6.0, Y + 3.5, 3.4], [LK1[0], Y + 2.9, 0.2], [LK1[0], Y + 3.0, 0.2]); } };
  }],
  // Milo caught the broken railing.
  [64.45, 66.4, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const m = ch(MILO, 1.2, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42; const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp(lt / 0.3); m.root.position.y = 1.55 - 5.15 + (1 - easeOut(u)) * 1.4; m.armL.rotation.x = m.armR.rotation.x = -2.95; m.armL.rotation.z = 0.15; m.armR.rotation.z = -0.15; m.expr = 'scared'; m.legL.rotation.x = Math.sin(lt * 9) * 0.4; m.legR.rotation.x = -Math.sin(lt * 9) * 0.4; m.head.rotation.x = -0.4;
      camMove(c, ease(lt / 1.95), [HINGE + 2.6, DECK - 3.6, 9.5], [HINGE + 2.2, DECK - 3.2, 8.6], [HINGE + 1.0, DECK - 1.6, 1.8], [HINGE + 1.0, DECK - 1.5, 1.8]); } };
  }],
  // LoopKid grabbed his wrist just as the whole section rolled over.
  [66.4, 70.15, () => {
    const { scene, C } = canal({ people: 0, seed: 7 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const m = ch(MILO, 1.2, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42;
    const k = ch(LK, HINGE - 0.9, Y, 1.0, 0.25, scene); const sp = makeBubble(0); const c = camera(48);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.armL.rotation.x = -2.95; m.armR.rotation.x = -2.7 - clamp((lt - 0.8) / 0.4) * 0.25; m.armR.rotation.z = -0.15; m.expr = 'scared'; m.head.rotation.x = -0.5;
      const g = easeOut(clamp(lt / 0.8)); k.body.rotation.x = 1.15 * g; k.armR.rotation.x = -2.4 * g; k.armL.rotation.x = -1.0 * g; k.legL.rotation.x = -0.3 * g; k.head.rotation.x = 0.4 * g;
      const roll = clamp((lt - 1.4) / 2.0); sectionPose(C.sec, 1, roll * roll); if (roll > 0.15) { k.root.position.x = HINGE - 0.9 + (roll - 0.15) * 3; k.root.position.y = Y - (roll - 0.15) * (roll - 0.15) * 9; k.root.rotation.x = (roll - 0.15) * 1.8; }
      camMove(c, ease(lt / 3.75), [HINGE - 4.5, DECK + 3.6, 9.0], [HINGE - 5.5, DECK + 2.6, 10.0], [HINGE + 0.2, DECK - 0.4, 1.2], [HINGE + 0.8, DECK - 2.2, 1.6]); },
      overlay(g, lt) { fill(g, '#ffffff', (1 - Math.abs(lt - 3.55) / 0.2) * 0.5); } };
  }],
  // The iron frame pinned them both underwater.
  [70.15, 74.2, () => {
    const scene = new THREE.Scene(); const U = buildUnderwater(scene); const k = ch(LK, -1.4, -6, 0.3, 0.3, scene); const m = ch(MILO, 1.4, -6, -0.2, -0.3, scene);
    k.root.rotation.z = 0.15; m.root.rotation.z = -0.15; U.frame.position.set(0, -2.4, -0.2); U.frame.rotation.set(0.25, 0, 0.12); const c = camera(50);
    return { scene, cam: c, update(lt, t) { U.tick(t); const s = Math.sin(lt * 1.6); k.armR.rotation.x = -2.6 + s * 0.2; m.armL.rotation.x = -2.6 - s * 0.2; k.legL.rotation.x = s * 0.2; m.legR.rotation.x = -s * 0.2; m.expr = 'scared';
      camMove(c, ease(lt / 4.05), [0.8, -1.6, 10.0], [0.5, -1.9, 8.5], [0, -2.3, 0], [0, -2.5, 0]); },
      overlay(g, lt) { fill(g, '#000', (lt - 2.6) / 1.2); }, filter: 'saturate(0.8)', vig: 0.75 };
  }],
  clockShot(74.2, 75.5),
  catLand(75.5, 77.75, [[SILL.x - 2.2, 5.0, SILL.z + 5.2], [SILL.x - 1.9, 4.9, SILL.z + 4.6]], { icing: true }),
  // LoopKid sat up so fast he knocked the cupcake out of Milo's hand.
  [77.75, 81.98, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const cup = makeCupcake(1.1); scene.add(cup); const c = camera(44);
    return { scene, cam: c, update(lt, t) { const u = easeOut(clamp((lt - 0.3) / 0.35)); bedPose(k, u); k.armL.rotation.x = -2.2 * u * (1 - clamp((lt - 1.2) / 0.6)); k.armL.rotation.z = 0.3 * u;
      m.armR.rotation.x = -1.3; m.expr = lt > 0.7 ? 'shock' : 'grin'; scene.updateMatrixWorld(true);
      const hand = new THREE.Vector3(0, -2.05, 0.15); m.armR.localToWorld(hand); const f = lt - 0.62; if (f < 0) cup.position.copy(hand); else { cup.position.set(hand.x + f * 2.0, Math.max(0.05, hand.y + f * 4 - 12 * f * f), hand.z + f * 1.5); cup.rotation.set(f * 6, 0, f * 9); }
      camMove(c, ease(lt / 4.2), [BED.x + 6.4, 5.4, BED.z + 6.6], [BED.x + 5.8, 5.0, BED.z + 6.0], [BED.x + 0.8, 3.2, BED.z + 0.4], [BED.x + 1.2, 3.0, BED.z + 1.0]); } };
  }],
  // "We drowned. My ability brings me back when I—"
  [81.98, 85.08, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.3); bedPose(k, 1); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const c = camera(38);
    return { scene, cam: c, update(lt, t) { k.armR.rotation.x = -1.3 + Math.sin(lt * 7) * 0.25; k.armL.rotation.x = -0.9 - Math.sin(lt * 6) * 0.2; k.head.rotation.y = 0.35; k.head.rotation.x = Math.sin(lt * 5) * 0.05; m.expr = 'confused';
      camMove(c, ease(lt / 3.1), [BED.x + 3.0, 5.0, BED.z + 3.6], [BED.x + 2.4, 4.9, BED.z + 2.8], [BED.x + 0.1, 4.4, BED.z - 0.4], [BED.x + 0.1, 4.4, BED.z - 0.4]); } };
  }],
  // His heart stopped mid-sentence.
  [85.08, 88.5, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.3); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const c = camera(40);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.7) / 0.6)); bedPose(k, 1 - u); k.armR.rotation.x = -1.3 * (1 - u); k.armL.rotation.x = -0.8 * (1 - u) - 0.4 * u; m.expr = lt > 0.8 ? 'scared' : 'confused'; m.body.rotation.x = 0.3 * u;
      camMove(c, ease(lt / 3.4), [BED.x + 2.8, 6.6, BED.z + 3.0], [BED.x + 1.8, 7.6, BED.z + 1.2], [BED.x, 3.0, BED.z - 1.6], [BED.x, 2.5, BED.z - 2.2]); },
      overlay(g, lt) { redPulse(g, beat(lt, 1.4) * (1 - clamp((lt - 1.2) / 0.8)) + clamp((lt - 1.8) / 0.6) * 0.6); fill(g, '#000', (lt - 2.6) / 0.6); } };
  }],
  clockShot(88.5, 89.82),
  catLand(89.82, 91.8, [[SILL.x + 1.6, 4.0, SILL.z + 3.8], [SILL.x + 1.3, 4.0, SILL.z + 3.3]], { icing: true, look: [SILL.x, 3.7, SILL.z] }),
  // "She let me swap."
  [91.8, 93.65, () => {
    const { scene, R } = room(); const k = sleeper(scene, 0.2); R.blanket.visible = true; const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); inHand(m, 'armR', makeCupcake(1.1), 0, -2.05, 0.15); const c = camera(36);
    return { scene, cam: c, update(lt, t) { talk(m, t); m.armR.rotation.x = -1.3; m.armL.rotation.x = -0.7 + Math.sin(lt * 5) * 0.2; m.head.rotation.y = 0.35;
      camMove(c, ease(lt / 1.85), [BED.x + 4.2, 4.6, BED.z + 4.0], [BED.x + 3.8, 4.5, BED.z + 3.6], [BED.x + 1.3, 4.4, BED.z + 1.8], [BED.x + 1.3, 4.4, BED.z + 1.8]); } };
  }],
  // This time, LoopKid caught the cupcake.
  [93.65, 96.2, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const cup = makeCupcake(1.1); scene.add(cup); const c = camera(40);
    return { scene, cam: c, update(lt) { const u = easeOut(clamp((lt - 0.1) / 0.3)); bedPose(k, u); m.armR.rotation.x = -1.3; m.expr = lt > 0.5 ? 'shock' : 'grin'; scene.updateMatrixWorld(true);
      const hand = new THREE.Vector3(0, -2.05, 0.15); m.armR.localToWorld(hand); const f = lt - 0.35; k.armL.rotation.x = -1.25 * easeOut(clamp((lt - 0.55) / 0.2)); k.armL.rotation.z = 0.1;
      const kh = new THREE.Vector3(0, -2.1, 0.3); k.armL.localToWorld(kh);
      if (f < 0) cup.position.copy(hand); else { const fly = new THREE.Vector3(hand.x + f * 1.6, hand.y + f * 3 - 10 * f * f, hand.z + f * 1.0); if (lt > 0.78) { cup.position.copy(kh); cup.rotation.set(0, 0, 0); } else { cup.position.copy(fly); cup.rotation.set(f * 5, 0, f * 7); } }
      camMove(c, ease(lt / 2.55), [BED.x + 5.4, 4.6, BED.z + 5.4], [BED.x + 4.6, 4.4, BED.z + 4.6], [BED.x + 0.9, 3.4, BED.z + 0.8], [BED.x + 0.7, 3.5, BED.z + 0.6]); } };
  }],
  // He could remember every second. He could change what happened.
  [96.2, 100.26, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.2); bedPose(k, 1); R.blanket.visible = true; const cup = inHand(k, 'armL', makeCupcake(1.1), 0, -2.1, 0.3); const c = camera(34);
    return { scene, cam: c, update(lt) { k.armL.rotation.x = -1.25; k.head.rotation.x = 0.35; k.head.rotation.y = 0.15;
      camMove(c, ease(lt / 4.06), [BED.x + 3.8, 4.8, BED.z + 3.4], [BED.x + 2.6, 4.6, BED.z + 2.2], [BED.x + 0.2, 4.0, BED.z - 0.2], [BED.x + 0.2, 4.1, BED.z - 0.3]); },
      overlay(g, lt) { for (let i = 0; i < 3; i++) { const a = 0.18 * Math.sin(clamp((lt - i * 1.1) / 1.4) * Math.PI); if (a > 0) { g.save(); g.globalAlpha = a; g.strokeStyle = '#ffe9a8'; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, H * 0.4, 160 + (lt - i * 1.1) * 260, 0, 7); g.stroke(); g.restore(); } } } };
  }],
  // But if he tried to tell anyone about Return by Death, he died before they could hear him out.
  [100.26, 105.5, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.3); bedPose(k, 1); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); const c = camera(44);
    return { scene, cam: c, update(lt) { const u = clamp((lt - 1.0) / 1.2); k.armR.rotation.x = -1.3 * u; k.head.rotation.y = 0.35; m.expr = 'smile'; k.body.rotation.x = 0.2 * u;
      const d = easeOut(clamp((lt - 3.4) / 0.6)); if (d > 0) { bedPose(k, 1 - d); k.armR.rotation.x = -1.3 * (1 - d); }
      camMove(c, ease(lt / 5.24), [BED.x + 5.0, 6.0, BED.z + 6.0], [BED.x + 3.8, 5.4, BED.z + 4.4], [BED.x + 0.6, 3.6, BED.z + 0.4], [BED.x + 0.5, 3.4, BED.z + 0.2]); },
      overlay(g, lt) { if (lt > 1.4) { g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(0,0,0,${clamp((lt - 1.4) / 1.6)})`; g.fillRect(0, 0, W, H); g.restore(); } redPulse(g, beat(lt, 1.6) * clamp((lt - 2.0) / 0.6)); fill(g, '#000', (lt - 4.4) / 0.6); } };
  }],
  // On the third morning, he found the girl in red and bought every silver ribbon at her stall.
  [105.5, 111.16, () => {
    const { scene, C } = canal({ people: 3, seed: 9 }); const r = ch(RED, STALL[0] + 0.2, 3, STALL[1] - 1.0, 0, scene); const k = ch(LK, STALL[0] - 0.3, 3, STALL[1] + 2.0, Math.PI, scene); const m = ch(MILO, STALL[0] - 2.4, 3, STALL[1] + 1.6, Math.PI - 0.6, scene);
    const coins = [0, 1, 2, 3].map(() => { const cn = makeCoin(); scene.add(cn); return cn; }); const bundle = new THREE.Group(); for (let i = 0; i < 5; i++) { const rb = makeRibbon(1.2, 0.12); rb.position.x = (i - 2) * 0.07; bundle.add(rb); } scene.add(bundle); const c = camera(42);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(r, lt); idle(m, lt); C.stall.userData.ribbons.forEach((rb, i) => { rb.visible = lt < 2.6 + i * 0.15; rb.userData.tick(t, i); }); r.expr = 'happy';
      k.armR.rotation.x = -1.2 * Math.sin(clamp((lt - 0.6) / 1.4) * Math.PI); scene.updateMatrixWorld(true); const kh = new THREE.Vector3(0, -2.05, 0.2); k.armR.localToWorld(kh);
      coins.forEach((cn, i) => { const u = clamp((lt - 0.9 - i * 0.12) / 0.4); cn.position.set(lerp(kh.x, STALL[0] + 0.3 + i * 0.12, u), lerp(kh.y, 4.22, u) + Math.sin(u * Math.PI) * 0.4, lerp(kh.z, STALL[1] + 0.1, u)); });
      const b = clamp((lt - 3.0) / 0.8); bundle.position.set(lerp(STALL[0], kh.x, b), lerp(5.0, kh.y, b), lerp(STALL[1] - 0.4, kh.z, b)); bundle.visible = lt > 2.8; bundle.children.forEach((rb, i) => rb.userData.tick(t, i, 0.4)); if (lt > 3.0) k.armL.rotation.x = -1.0;
      camMove(c, ease(lt / 5.66), [STALL[0] + 6.0, 6.4, STALL[1] + 3.6], [STALL[0] + 5.2, 6.2, STALL[1] + 3.0], [STALL[0], 4.4, STALL[1] + 0.6], [STALL[0], 4.4, STALL[1] + 0.6]); } };
  }],
  // She was still counting his coins when the bolt snapped.
  [111.16, 114.44, () => {
    const { scene, C } = canal({ people: 0, seed: 9 }); const r = ch(RED, STALL[0] + 0.2, 3, STALL[1] - 1.0, 0, scene); C.stall.userData.ribbons.forEach((rb) => (rb.visible = false)); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(r, lt); r.head.rotation.x = 0.55; r.armR.rotation.x = -0.9 + Math.sin(lt * 6) * 0.1; r.armL.rotation.x = -0.8; r.expr = lt > 2.3 ? 'shock' : 'smile'; if (lt > 2.3) { r.head.rotation.x = 0; r.head.rotation.y = -1.0; }
      const u = clamp((lt - 2.2) / 0.3); C.bolt.position.z = 1.65 + u * 0.6; C.bolt.position.y = DECK - 0.35 + u * 0.4 - Math.max(0, lt - 2.5) * 2;
      camMove(c, ease(lt / 3.28), [STALL[0] + 1.0, 5.6, STALL[1] + 4.6], [STALL[0] + 0.8, 5.5, STALL[1] + 4.0], [STALL[0] + 0.2, 4.6, STALL[1] - 1.0], [STALL[0] - 3.0, 4.4, STALL[1] - 3.5]); },
      overlay(g, lt) { fill(g, '#ffffff', (1 - Math.abs(lt - 2.3) / 0.12) * 0.5); } };
  }],
  // The bridge keeper went to pull a little boy off the walkway.
  [114.44, 117.8, () => {
    const { scene, C } = canal({ people: 0, seed: 9 }); C.bolt.visible = false; const kp = ch(KEEP, -6.5, Y, -0.4, Math.PI / 2, scene); addCap(kp, '#1a237e', '#f5c542'); const lb = ch(LITTLE, 1.4, 0.11, 0.3, -Math.PI / 2, C.sec);
    const m = ch(MILO, -7.4, Y, 0.9, Math.PI / 2, scene); const c = camera(46);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const f = easeOut(clamp((lt - 0.2) / 1.6)) * 0.7; sectionPose(C.sec, f, 0); lb.expr = 'scared'; lb.armR.rotation.x = lb.armL.rotation.x = -2.4;
      kp.root.position.x = -6.5 + easeOut(clamp(lt / 2.4)) * 2.6; walk(kp, lt, 0.6 * (1 - clamp((lt - 2.2) / 0.4)), 9); kp.armR.rotation.x = -1.5 * clamp((lt - 1.6) / 0.6); m.expr = 'worried';
      camMove(c, ease(lt / 3.36), [-12.5, 7.6, 9.0], [-11.5, 7.0, 8.0], [-2, 4.2, 0], [-1.5, 3.8, 0]); } };
  }],
  // Milo swapped with him instead.
  [117.8, 120.0, () => {
    const { scene, C } = canal({ people: 0, seed: 9 }); C.bolt.visible = false; sectionPose(C.sec, 0.75, 0); const kp = ch(KEEP, -3.9, Y, -0.4, Math.PI / 2, scene); addCap(kp, '#1a237e', '#f5c542'); kp.armR.rotation.x = -1.5;
    const lb = ch(LITTLE, 1.4, 0.11, 0.3, -Math.PI / 2, C.sec), m = ch(MILO, -7.4, Y, 0.9, Math.PI / 2, scene), lb2 = ch(LITTLE, -7.4, Y, 0.9, Math.PI / 2, scene), m2 = ch(MILO, 1.4, 0.11, 0.3, -Math.PI / 2, C.sec);
    const f1 = swapFX(scene, -7.4, Y + 2.3, 0.9, 1.3), f2 = swapFX(scene, HINGE + 1.3, DECK - 0.4 + 2.2, 0.3, 1.3); const c = camera(48);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const s = lt > 0.6; m.root.visible = lb.root.visible = !s; lb2.root.visible = m2.root.visible = s; f1((lt - 0.45) / 0.7); f2((lt - 0.45) / 0.7); lb.expr = 'scared'; lb.armR.rotation.x = lb.armL.rotation.x = -2.4; m2.expr = 'shock'; m2.armR.rotation.x = m2.armL.rotation.x = -2.6; lb2.expr = 'shock';
      if (s) sectionPose(C.sec, 0.75 + easeOut(clamp((lt - 0.7) / 0.6)) * 0.25, 0);
      camMove(c, ease(lt / 2.2), [-12.5, 6.6, 8.6], [-12.0, 6.4, 8.0], [-3, 4, 0], [-2.6, 3.9, 0]); },
      overlay(g, lt) { fill(g, '#dffcff', (1 - Math.abs(lt - 0.6) / 0.15) * 0.7); } };
  }],
  // Different person. Same railing. LoopKid went in after his friend again.
  [120.0, 125.4, () => {
    const { scene, C } = canal({ people: 0, seed: 9 }); C.bolt.visible = false; sectionPose(C.sec, 1, 0); const m = ch(MILO, 1.2, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42;
    const k = ch(LK, -6.0, Y, 1.0, Math.PI / 2, scene); const sp = []; const c = camera(46); let splash = null;
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.armL.rotation.x = m.armR.rotation.x = -2.95; m.expr = 'scared'; m.legL.rotation.x = Math.sin(lt * 9) * 0.3; m.legR.rotation.x = -Math.sin(lt * 9) * 0.3;
      const run = clamp((lt - 1.9) / 1.0); k.root.position.x = -6.0 + run * 3.0; walk(k, lt, 0.8 * (run < 1 ? 1 : 0), 11);
      const j = clamp((lt - 2.9) / 0.9); if (j > 0) { k.root.position.set(HINGE + j * 1.6, Y + Math.sin(j * Math.PI) * 1.2 - j * j * 4.0, 1.0 + j * 1.2); k.root.rotation.z = -j * 0.6; k.armL.rotation.x = k.armR.rotation.x = -2.8; }
      const roll = clamp((lt - 3.0) / 1.8); sectionPose(C.sec, 1, roll * roll);
      camMove(c, ease(lt / 5.4), [-13.5, 6.8, 11.0], [-12.5, 6.2, 10.5], [-2.4, 2.6, 0.6], [-1.0, 1.4, 1.0]); },
      overlay(g, lt) { fill(g, '#000', (lt - 4.7) / 0.6); } };
  }],
  clockShot(125.4, 127.5),
  // This time, LoopKid let Milo finish his joke.
  [127.5, 130.86, () => {
    const { scene, R } = room(); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.3); bedPose(k, 1); R.blanket.visible = true;
    const m = ch(MILO, 0, 0, 0, 0, scene); inBed(m, scene, BED.x - 1.55, BED.z - 0.2, 0.55); m.pivot.position.y = 2.85; bedPose(m, 1); inHand(m, 'armR', makeCupcake(1.1), 0, -2.05, 0.15); const c = camera(44);
    return { scene, cam: c, update(lt, t) { talk(m, t); m.armR.rotation.x = -1.3; m.armL.rotation.x = -0.6 - Math.max(0, Math.sin(lt * 4)) * 0.6; m.head.rotation.y = 0.3; if (lt > 2.6) m.expr = 'happy';
      k.head.rotation.y = 0.35; k.head.rotation.z = Math.sin(lt * 1.2) * 0.05; k.armL.rotation.x = -0.3;
      camMove(c, ease(lt / 3.36), [BED.x + 5.2, 5.2, BED.z + 5.2], [BED.x + 4.6, 5.0, BED.z + 4.4], [BED.x + 0.6, 3.9, BED.z + 0.6], [BED.x + 0.6, 3.9, BED.z + 0.6]); } };
  }],
  // Then he picked a smear of icing off the cat's ear.
  [130.86, 134.1, () => {
    const { scene, R } = room(); const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, 0.4); scene.add(cat.root); cat.icing.visible = true; const k = ch(LK, SILL.x - 1.4, 0, SILL.z + 2.6, Math.PI - 0.5, scene); const c = camera(38);
    return { scene, cam: c, update(lt, t) { catSit(cat, t); idle(k, lt); const u = Math.sin(clamp((lt - 0.6) / 2.0) * Math.PI); k.armR.rotation.x = -1.7 * u; k.armR.rotation.y = 0.3 * u; k.head.rotation.x = 0.25; cat.icing.visible = lt < 1.7; cat.head.rotation.y = -0.3 * u;
      camMove(c, ease(lt / 3.24), [SILL.x + 2.6, 5.0, SILL.z + 4.6], [SILL.x + 2.0, 4.8, SILL.z + 3.8], [SILL.x - 0.4, 4.0, SILL.z + 0.8], [SILL.x - 0.4, 4.0, SILL.z + 0.8]); } };
  }],
  // Milo could swap perfectly well with an animal. LoopKid had watched him do it every morning.
  [134.1, 139.6, () => {
    const { scene, R } = room(); const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, 0.4); scene.add(cat.root); const k = ch(LK, 0, 0, 0, 0, scene); inBed(k, scene, BED.x, BED.z - 0.4, 0.5); bedPose(k, 1); R.blanket.visible = true; const c = camera(44);
    return { scene, cam: c, update(lt, t) { catSit(cat, t); k.head.rotation.y = 0.3; k.head.rotation.x = 0.1;
      camMove(c, ease(clamp((lt - 0.8) / 3.6)), [SILL.x + 1.5, 5.0, SILL.z + 6.5], [BED.x + 4.5, 5.6, BED.z + 8.5], [SILL.x, 3.8, SILL.z], [BED.x, 4.0, BED.z - 0.6]); } };
  }],
  // At the fair, LoopKid gave the glass-marble girl his cupcake for a bag of crumbs.
  [139.6, 145.0, () => {
    const { scene, C } = canal({ people: 6, seed: 11 }); const g = ch(MARB, 16.2, 3, 7.4, -Math.PI / 2 - 0.3, scene); const k = ch(LK, 13.4, 3, 6.6, Math.PI / 2 + 0.3, scene); const P = people(scene, C, [[20, 12, Math.PI], [22, -2, 0], [18, 18, Math.PI]]);
    const cup = makeCupcake(1.1); scene.add(cup); const bag = makeCrumbBag(); scene.add(bag); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); stroll(P, lt); idle(g, lt); g.expr = lt > 2.4 ? 'happy' : 'smile'; scene.updateMatrixWorld(true);
      const kh = new THREE.Vector3(0, -2.05, 0.2), gh = new THREE.Vector3(0, -2.0, 0.2); const swap = clamp((lt - 1.4) / 1.0); k.armR.rotation.x = -1.3 * Math.sin(swap * Math.PI * 0.999 + 0.3); g.armL.rotation.x = -1.3 * Math.sin(swap * Math.PI * 0.999 + 0.3); k.armR.localToWorld(kh); g.armL.localToWorld(gh);
      if (swap < 0.5) { cup.position.copy(kh); bag.position.copy(gh).add(v3(0, -0.4, 0)); } else { cup.position.copy(gh); bag.position.copy(kh).add(v3(0, -0.4, 0)); }
      camMove(c, ease(lt / 5.4), [14.8, 7.6, 13.6], [14.8, 7.2, 12.4], [14.8, 4.9, 7.0], [14.8, 4.9, 7.0]); } };
  }],
  // He led a pigeon onto the flat roof of the ticket booth, level with the bridge.
  [145.0, 149.8, () => {
    const { scene, C } = canal({ people: 2, seed: 11 }); const k = ch(LK, BOOTH[0] - 1.0, ROOF, BOOTH[1] + 0.9, Math.PI / 2 + 0.4, scene); const p = makePigeon(); scene.add(p.root); const cr = makeCrumbs(14, 1.4, 3); place(cr, BOOTH[0], ROOF, BOOTH[1] - 0.2); scene.add(cr); const c = camera(46);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(k, lt); k.armR.rotation.x = -0.9 + Math.sin(lt * 3) * 0.2; k.head.rotation.x = 0.5;
      const u = clamp(lt / 4.0); const hop = Math.abs(Math.sin(lt * 7)) * 0.15; p.root.position.set(lerp(BOOTH[0] + 1.6, BOOTH[0] + 0.3, u), ROOF + hop, lerp(BOOTH[1] - 1.4, BOOTH[1] - 0.2, u)); p.root.rotation.y = -2.2; p.head.rotation.x = Math.sin(lt * 9) > 0.6 ? 0.8 : 0;
      camMove(c, ease(lt / 4.8), [BOOTH[0] - 9.0, 8.4, BOOTH[1] + 7.0], [BOOTH[0] - 7.4, 8.6, BOOTH[1] + 5.4], [BOOTH[0] - 2.0, 5.6, BOOTH[1] + 1.0], [BOOTH[0] - 0.4, 6.4, BOOTH[1] + 0.2]); } };
  }],
  // The boy's shadow crept up the wall and nudged the crumbs into a little pile.
  [149.8, 154.2, () => {
    const { scene, C } = canal({ people: 0, seed: 11 }); const sh = shadowOf(ch(SHB, BOOTH[0] - 1.73, 3, BOOTH[1] + 0.3, -Math.PI / 2, scene)); const cr = makeCrumbs(26, 1.1, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr); const p = makePigeon(); place(p.root, BOOTH[0] + 1.2, ROOF, BOOTH[1] - 1.2, -2.4); scene.add(p.root); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const up = clamp(lt / 2.0); if (lt < 2.0) { sh.root.position.set(BOOTH[0] - 1.73, 3 + up * 1.2, BOOTH[1] + 0.3); sh.armL.rotation.x = sh.armR.rotation.x = -2.9 + Math.sin(lt * 8) * 0.3; sh.legL.rotation.x = Math.sin(lt * 8) * 0.4; sh.legR.rotation.x = -Math.sin(lt * 8) * 0.4; sh.root.rotation.set(0, -Math.PI / 2, 0); }
      else { const v = clamp((lt - 2.0) / 1.2); sh.root.rotation.set(0, -Math.PI / 2, 0); sh.root.position.set(BOOTH[0] - 1.5 + v * 0.6, ROOF + 0.02, BOOTH[1] + 0.6 - v * 0.6); sh.armL.rotation.x = sh.armR.rotation.x = -1.4 + Math.sin(lt * 6) * 0.3; walk(sh, lt, 0.4, 7); }
      const g = clamp((lt - 2.4) / 1.6); cr.userData.c.forEach((cc) => cc.position.copy(cc.userData.home).multiplyScalar(1 - g * 0.82));
      camMove(c, ease(lt / 4.4), [BOOTH[0] - 7.4, 7.0, BOOTH[1] + 4.6], [BOOTH[0] - 5.4, 8.8, BOOTH[1] + 3.0], [BOOTH[0] - 1.6, 5.0, BOOTH[1]], [BOOTH[0] - 0.2, 6.0, BOOTH[1] - 0.4]); } };
  }],
  // The pigeon settled in to eat.
  [154.2, 156.5, () => {
    const { scene, C } = canal({ people: 0, seed: 11 }); const cr = makeCrumbs(26, 0.22, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr); const p = makePigeon(); place(p.root, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.9, 0.2); scene.add(p.root); const c = camera(30);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); p.head.rotation.x = Math.sin(lt * 8) > 0.2 ? 1.0 : 0.1; p.body.rotation.x = 0.15;
      camMove(c, ease(lt / 2.3), [BOOTH[0] + 1.6, ROOF + 1.0, BOOTH[1] + 1.6], [BOOTH[0] + 1.3, ROOF + 0.9, BOOTH[1] + 1.2], [BOOTH[0] + 0.2, ROOF + 0.3, BOOTH[1] - 0.6], [BOOTH[0] + 0.2, ROOF + 0.3, BOOTH[1] - 0.6]); } };
  }],
  // Below them, a silver ribbon fluttered.
  [156.5, 159.48, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); const { r, rib } = bridgeKids(scene, C, { lk: false }); const m = ch(MILO, -6.4, Y, 0.8, Math.PI / 2, scene); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.6, -Math.PI / 2 - 0.4, scene); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(r, lt); idle(m, lt); r.armR.rotation.x = -2.3; rib.userData.tick(t); k.head.rotation.x = 0.4;
      camMove(c, ease(lt / 2.98), [BOOTH[0] - 0.4, ROOF + 4.6, BOOTH[1] - 1.6], [BOOTH[0] - 0.9, ROOF + 4.2, BOOTH[1] - 0.9], [-1.0, DECK + 1.6, 0.3], [-1.2, DECK + 1.8, 0.3]); } };
  }],
  // The bolt went ping.
  [159.48, 161.3, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); const c = camera(34);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp((lt - 0.45) / 0.25); C.bolt.position.z = 1.65 + u * 0.5; C.bolt.rotation.z = u * 4; C.bolt.position.y = DECK - 0.35 + u * 0.3;
      camMove(c, ease(lt / 1.82), [HINGE - 1.0, DECK + 0.3, 4.0], [HINGE - 0.6, DECK + 0.1, 3.2], [HINGE + 0.15, DECK - 0.35, 1.65], [HINGE + 0.15, DECK - 0.3, 1.8]); },
      overlay(g, lt) { fill(g, '#ffffff', (1 - Math.abs(lt - 0.5) / 0.12) * 0.6); } };
  }],
  // Milo swapped with the girl.
  [161.3, 163.0, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); C.bolt.visible = false; sectionPose(C.sec, 0.8, 0); const r = ch(RED, GIRL1, 0.11, 0, -Math.PI / 2, C.sec), m = ch(MILO, -6.4, Y, 0.8, Math.PI / 2, scene), r2 = ch(RED, -6.4, Y, 0.8, Math.PI / 2, scene), m2 = ch(MILO, GIRL1, 0.11, 0, -Math.PI / 2, C.sec);
    const f1 = swapFX(scene, -6.4, Y + 2.4, 0.8, 1.3), f2 = swapFX(scene, HINGE + GIRL1, DECK - 0.6 + 2.2, 0, 1.3); const c = camera(48);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const s = lt > 0.5; m.root.visible = r.root.visible = !s; r2.root.visible = m2.root.visible = s; f1((lt - 0.35) / 0.7); f2((lt - 0.35) / 0.7); r.expr = 'scared'; r.armR.rotation.x = r.armL.rotation.x = -2.5; m2.expr = 'shock'; m2.armR.rotation.x = m2.armL.rotation.x = -2.6; r2.expr = 'shock';
      if (s) sectionPose(C.sec, 0.8 + easeOut(clamp((lt - 0.6) / 0.6)) * 0.2, 0);
      camMove(c, ease(lt / 1.7), [-12.0, 7.0, -8.6], [-11.6, 6.8, -8.0], [-2.6, 4, 0], [-2.2, 3.9, 0]); },
      overlay(g, lt) { fill(g, '#dffcff', (1 - Math.abs(lt - 0.5) / 0.15) * 0.7); } };
  }],
  // She landed safely.
  [163.0, 164.45, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const r = ch(RED, -6.4, Y, 0.8, Math.PI / 2, scene); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp(lt / 0.3); r.root.position.y = Y + (1 - easeOut(u)) * 1.0; r.expr = lt > 0.6 ? 'worried' : 'shock'; r.body.rotation.x = 0.2 * (1 - u);
      camMove(c, ease(lt / 1.45), [-1.5, Y + 3.4, 4.6], [-1.9, Y + 3.3, 4.0], [-6.4, Y + 2.8, 0.8], [-6.4, Y + 2.8, 0.8]); } };
  }],
  // His hand closed around the railing.
  [164.45, 166.9, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const m = ch(MILO, 1.6, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42; const c = camera(36);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const u = clamp(lt / 0.35); m.root.position.y = 1.55 - 5.15 + (1 - easeOut(u)) * 1.2; m.armL.rotation.x = m.armR.rotation.x = -2.95; m.expr = 'scared'; m.head.rotation.x = -0.3;
      camMove(c, ease(lt / 2.45), [HINGE + 3.6, DECK + 0.8, 5.6], [HINGE + 3.2, DECK + 0.6, 4.8], [HINGE + 1.4, DECK - 0.2, 1.8], [HINGE + 1.4, DECK - 0.4, 1.8]); } };
  }],
  // From the roof, LoopKid whistled.
  [166.9, 169.5, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.6, -Math.PI / 2 - 0.4, scene); const p = makePigeon(); place(p.root, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.9, 0.2); scene.add(p.root); const cr = makeCrumbs(26, 0.22, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); p.head.rotation.x = Math.sin(lt * 8) > 0.2 ? 1.0 : 0.1; const u = easeOut(clamp(lt / 0.5)); k.armR.rotation.x = -2.1 * u; k.armR.rotation.z = 0.75 * u; k.head.rotation.x = 0.25;
      camMove(c, ease(lt / 2.6), [BOOTH[0] - 6.0, ROOF + 2.6, BOOTH[1] + 4.0], [BOOTH[0] - 5.0, ROOF + 2.6, BOOTH[1] + 3.2], [BOOTH[0] - 1.0, ROOF + 3.6, BOOTH[1] + 0.4], [BOOTH[0] - 1.0, ROOF + 3.6, BOOTH[1] + 0.4]); },
      overlay(g, lt, t) { if (lt > 0.4) { g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.globalAlpha = 0.85; for (let i = 0; i < 3; i++) { const r = 40 + ((lt * 260 + i * 70) % 210); g.beginPath(); g.arc(W * 0.42, H * 0.36, r, -0.6, 0.6); g.stroke(); } g.restore(); } } };
  }],
  // Milo looked up.
  [169.5, 170.95, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const m = ch(MILO, 1.6, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42; const c = camera(34);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.armL.rotation.x = m.armR.rotation.x = -2.95; const u = easeOut(clamp((lt - 0.2) / 0.4)); m.head.rotation.x = -0.3 - 0.4 * u; m.head.rotation.y = 0.6 * u; m.expr = u > 0.5 ? 'confused' : 'scared';
      camMove(c, ease(lt / 1.45), [HINGE + 4.6, DECK - 2.0, 6.4], [HINGE + 4.3, DECK - 1.9, 5.9], [HINGE + 1.8, DECK - 0.6, 1.9], [HINGE + 1.8, DECK - 0.6, 1.9]); } };
  }],
  // LoopKid pointed at the pigeon.
  [170.95, 173.37, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.6, -Math.PI / 2 - 0.4, scene); const p = makePigeon(); place(p.root, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.9, 0.2); scene.add(p.root); const cr = makeCrumbs(26, 0.22, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); p.head.rotation.x = Math.sin(lt * 8) > 0.2 ? 1.0 : 0.1; const u = easeOut(clamp((lt - 0.2) / 0.4)); k.armL.rotation.x = -1.4 * u; k.armL.rotation.z = -0.9 * u; k.head.rotation.y = -0.3;
      camMove(c, ease(lt / 2.42), [-3.0, DECK + 1.6, 3.0], [-2.4, DECK + 1.8, 2.6], [BOOTH[0] - 0.4, ROOF + 2.0, BOOTH[1]], [BOOTH[0] - 0.4, ROOF + 2.0, BOOTH[1]]); } };
  }],
  // The bird appeared on the broken railing.
  [173.37, 175.82, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); sectionPose(C.sec, 1, 0); C.bolt.visible = false; const m = ch(MILO, 1.6, 1.55 - 5.15, 1.95, 0, C.sec); m.root.rotation.z = 0.42; const p = makePigeon(); C.sec.add(p.root); place(p.root, 1.6, 1.6, 1.55, -Math.PI / 2); p.root.rotation.z = 0.42;
    const fx = swapFX(scene, HINGE + 1.6 * Math.cos(0.42), DECK - 1.6 * Math.sin(0.42) - 1.0, 1.95, 1.4); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.armL.rotation.x = m.armR.rotation.x = -2.95; m.head.rotation.x = -0.6; m.head.rotation.y = 0.5; m.expr = 'confused'; const s = lt > 0.45; m.root.visible = !s; p.root.visible = s; fx((lt - 0.3) / 0.7);
      p.head.rotation.y = Math.sin(lt * 5) * 0.5; p.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(lt * 20)) * 0.6 * clamp(1.2 - lt)));
      camMove(c, ease(lt / 2.45), [HINGE + 4.6, DECK - 0.6, 6.4], [HINGE + 4.0, DECK - 0.5, 5.6], [HINGE + 1.6, DECK - 1.2, 1.8], [HINGE + 1.6, DECK - 1.0, 1.8]); },
      overlay(g, lt) { fill(g, '#dffcff', (1 - Math.abs(lt - 0.45) / 0.15) * 0.6); } };
  }],
  // Milo landed face-first in the crumbs.
  [175.82, 178.7, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.6, -Math.PI / 2 - 0.4, scene); const cr = makeCrumbs(26, 0.22, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr);
    const m = ch(MILO, BOOTH[0] + 0.2, ROOF + 0.5, BOOTH[1] + 1.7, Math.PI, scene); const fx = swapFX(scene, BOOTH[0] + 0.2, ROOF + 1.4, BOOTH[1] - 0.4, 1.3); const puff = makeCrumbs(20, 0.6, 9); place(puff, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(puff); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.root.visible = lt > 0.1; fx(lt / 0.7); const u = clamp((lt - 0.1) / 0.3); m.root.rotation.set(Math.PI / 2 - 0.05, Math.PI, 0); m.root.position.y = ROOF + 0.45 + (1 - easeOut(u)) * 1.2; m.armL.rotation.x = m.armR.rotation.x = -2.8; m.expr = 'shock';
      puff.userData.c.forEach((cc, i) => { const f = Math.max(0, lt - 0.4); cc.position.set(cc.userData.home.x * (1 + f * 2), 0.05 + Math.max(0, Math.sin(i) * 0.8 * f - 2 * f * f), cc.userData.home.z * (1 + f * 2)); });
      k.armL.rotation.x = -0.4; k.head.rotation.y = 0.8; k.head.rotation.x = 0.5; k.expr = 'grin';
      camMove(c, ease(lt / 2.88), [BOOTH[0] - 4.2, ROOF + 3.6, BOOTH[1] + 5.0], [BOOTH[0] - 3.6, ROOF + 3.2, BOOTH[1] + 4.4], [BOOTH[0] - 0.2, ROOF + 0.8, BOOTH[1] + 0.4], [BOOTH[0] - 0.2, ROOF + 0.8, BOOTH[1] + 0.4]); } };
  }],
  // A moment later, the bridge hit the water.
  [178.7, 181.66, () => {
    const { scene, C } = canal({ people: 0, seed: 12 }); C.bolt.visible = false; const p = makePigeon(); C.sec.add(p.root); place(p.root, 1.6, 1.6, 1.55, -Math.PI / 2); const c = camera(46);
    const drops = []; const r = rng(7); for (let i = 0; i < 70; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12 + r() * 0.14, 6, 5), new THREE.MeshBasicMaterial({ color: '#e8f6ff' })); d.userData.v = [(r() - 0.5) * 7, 5 + r() * 8, (r() - 0.5) * 7]; scene.add(d); drops.push(d); }
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); const roll = clamp((lt - 0.2) / 1.3); sectionPose(C.sec, 1, roll * roll); scene.updateMatrixWorld(true);
      if (lt > 0.35) { p.root.removeFromParent(); scene.add(p.root); const f = lt - 0.35; p.root.position.set(HINGE + 1.6 + f * 3, DECK + 0.4 + f * 3.4, 1.6 - f * 1.5); p.root.rotation.set(0, 1.0, 0); p.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.sin(lt * 26) * 0.9)); }
      const s = lt - 1.45; drops.forEach((d) => { d.visible = s > 0 && s < 1.6; const [vx, vy, vz] = d.userData.v; d.position.set(1.5 + vx * s, 0.2 + vy * s - 9 * s * s, 1.2 + vz * s); });
      camMove(c, ease(lt / 2.96), [-10.5, 6.4, 13.0], [-10.0, 5.6, 12.0], [1.0, 2.0, 0], [1.0, 1.6, 0]); },
      overlay(g, lt) { fill(g, '#ffffff', (1 - Math.abs(lt - 1.5) / 0.15) * 0.35); } };
  }],
  // The pigeon flew away.
  [181.66, 183.9, () => {
    const { scene, C } = canal({ people: 0, seed: 12, section: false }); C.bolt.visible = false; const p = makePigeon(); scene.add(p.root); const c = camera(46);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); p.root.position.set(2 + lt * 4.0, 9 + lt * 2.6, -1 - lt * 2.0); p.root.rotation.set(-0.2, 2.2, 0); p.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.sin(lt * 24) * 1.0));
      camMove(c, ease(lt / 2.24), [-3, 6, 6], [-2, 7, 5], [2, 9, -1], [9, 14, -5]); } };
  }],
  // For a while, neither boy moved.
  [183.9, 187.0, () => {
    const { scene, C } = canal({ people: 0, seed: 12, section: false }); C.bolt.visible = false; const k = ch(LK, BOOTH[0] - 0.4, ROOF + 0.4, BOOTH[1] + 0.9, Math.PI / 2, scene); k.root.rotation.set(-Math.PI / 2, 0, 0); k.root.position.set(BOOTH[0] - 1.4, ROOF + 0.45, BOOTH[1] + 1.0); k.root.rotation.z = -Math.PI / 2;
    const m = ch(MILO, BOOTH[0] + 0.2, ROOF + 0.45, BOOTH[1] - 1.6, Math.PI, scene); m.root.rotation.set(Math.PI / 2 - 0.05, Math.PI, 0); const cr = makeCrumbs(26, 0.5, 5); place(cr, BOOTH[0] + 0.2, ROOF, BOOTH[1] - 0.4); scene.add(cr); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); m.expr = 'shy'; camMove(c, ease(lt / 3.1), [BOOTH[0] + 0.1, ROOF + 15.0, BOOTH[1] + 0.4], [BOOTH[0] + 0.1, ROOF + 18.0, BOOTH[1] + 0.3], [BOOTH[0] - 0.2, ROOF, BOOTH[1] - 0.2], [BOOTH[0] - 0.2, ROOF, BOOTH[1] - 0.2]); } };
  }],
  // Across the canal, the girl in red lifted one shaking hand.
  [187.0, 191.06, () => {
    const { scene, C } = canal({ people: 2, seed: 12, section: false }); C.bolt.visible = false; const r = ch(RED, -6.6, Y, 0.6, Math.PI / 2 + 0.5, scene); const c = camera(36);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(r, lt); const u = easeOut(clamp((lt - 0.8) / 1.2)); r.armR.rotation.x = -2.2 * u + Math.sin(lt * 30) * 0.04 * u; r.armR.rotation.z = -0.2 * u; r.expr = 'worried'; r.head.rotation.x = -0.25;
      camMove(c, ease(lt / 4.06), [-1.8, Y + 4.0, 4.6], [-2.6, Y + 3.8, 3.6], [-6.6, Y + 3.6, 0.6], [-6.6, Y + 3.9, 0.6]); } };
  }],
  // A silver ribbon floated up to them and curled around Milo's wrist.
  [191.06, 195.5, () => {
    const { scene, C } = canal({ people: 0, seed: 12, section: false }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.8, -Math.PI / 2 + 0.6, scene); const m = ch(MILO, BOOTH[0] - 1.0, ROOF, BOOTH[1] - 1.0, -Math.PI / 2 - 0.3, scene); const rb = makeRibbon(1.8, 0.2); scene.add(rb); const c = camera(40);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(k, lt); idle(m, lt + 1); m.armR.rotation.x = -1.1; m.head.rotation.x = 0.4; m.expr = 'smile'; scene.updateMatrixWorld(true);
      const wr = new THREE.Vector3(0, -1.7, 0); m.armR.localToWorld(wr); const u = easeOut(clamp(lt / 3.0)); rb.position.set(lerp(-4, wr.x, u), lerp(DECK + 1, wr.y, u) + Math.sin(lt * 3) * 0.2 * (1 - u), lerp(0.5, wr.z, u)); rb.rotation.set(1.2, lt * (1 + u * 4), 0.3); rb.scale.setScalar(1 - u * 0.55); rb.userData.tick(t, 0, 1 - u * 0.6);
      camMove(c, ease(lt / 4.44), [BOOTH[0] - 6.2, ROOF + 3.0, BOOTH[1] + 2.6], [BOOTH[0] - 4.6, ROOF + 3.4, BOOTH[1] + 1.4], [BOOTH[0] - 2.4, ROOF + 2.6, BOOTH[1] - 0.4], [BOOTH[0] - 1.2, ROOF + 3.0, BOOTH[1] - 0.6]); } };
  }],
  // "How'd you know I'd need a pigeon?"
  [195.5, 197.62, () => {
    const { scene, C } = canal({ people: 0, seed: 12, section: false }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.8, Math.PI, scene); const m = ch(MILO, BOOTH[0] - 1.2, ROOF, BOOTH[1] - 1.0, 0, scene); const rb = inHand(m, 'armR', makeRibbon(0.8, 0.14), 0, -1.7, 0); rb.rotation.x = 1.5; const c = camera(38);
    return { scene, cam: c, update(lt, t) { talk(m, t, 'smile'); idle(m, lt); idle(k, lt + 1); m.armL.rotation.x = -0.8; rb.userData.tick(t, 0, 0.3);
      camMove(c, ease(lt / 2.12), [BOOTH[0] - 4.8, ROOF + 4.4, BOOTH[1] + 2.6], [BOOTH[0] - 4.3, ROOF + 4.4, BOOTH[1] + 2.2], [BOOTH[0] - 1.2, ROOF + 4.2, BOOTH[1] - 0.6], [BOOTH[0] - 1.2, ROOF + 4.2, BOOTH[1] - 0.6]); } };
  }],
  // LoopKid brushed a crumb off his friend's cheek.
  [197.62, 200.3, () => {
    const { scene, C } = canal({ people: 0, seed: 12, section: false }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.8, Math.PI, scene); const m = ch(MILO, BOOTH[0] - 1.2, ROOF, BOOTH[1] - 1.0, 0, scene); const crumb = makeCrumbs(1, 0, 2); m.headSlot.add(crumb); crumb.position.set(0.5, 0.45, 0.62); crumb.scale.setScalar(1.6); const c = camera(34);
    return { scene, cam: c, update(lt, t) { idle(m, lt); m.expr = lt > 1.4 ? 'happy' : 'smile'; const u = Math.sin(clamp((lt - 0.3) / 1.6) * Math.PI); k.armR.rotation.x = -1.5 * u; k.armR.rotation.z = 0.25 * u; crumb.visible = lt < 1.2;
      camMove(c, ease(lt / 2.68), [BOOTH[0] + 2.6, ROOF + 4.4, BOOTH[1] - 0.2], [BOOTH[0] + 2.2, ROOF + 4.4, BOOTH[1] - 0.15], [BOOTH[0] - 1.2, ROOF + 4.1, BOOTH[1] - 0.1], [BOOTH[0] - 1.2, ROOF + 4.1, BOOTH[1] - 0.1]); } };
  }],
  // "You came through my window riding a cat. I figured you could use a way home."
  [200.3, 205.2, () => {
    const { scene, C } = canal({ people: 3, seed: 12, section: false, k: 0.9 }); const k = ch(LK, BOOTH[0] - 1.2, ROOF, BOOTH[1] + 0.8, Math.PI + 0.3, scene); const m = ch(MILO, BOOTH[0] - 1.2, ROOF, BOOTH[1] - 1.0, 0.3, scene); const c = camera(44);
    return { scene, cam: c, update(lt, t) { tickScene(scene, t); idle(m, lt); idle(k, lt + 1); m.expr = 'happy'; k.armL.rotation.x = -0.8 - Math.max(0, Math.sin(lt * 5)) * 0.3 * clamp(4 - lt);
      camMove(c, ease(lt / 4.9), [BOOTH[0] - 6.0, ROOF + 3.0, BOOTH[1] + 0.2], [BOOTH[0] - 9.0, ROOF + 4.6, BOOTH[1] + 0.0], [BOOTH[0] - 1.2, ROOF + 3.4, BOOTH[1] - 0.1], [BOOTH[0] - 1.2, ROOF + 3.2, BOOTH[1] - 0.1]); }, filter: 'sepia(0.15) saturate(1.1)' };
  }],
  // The next morning, LoopKid woke up at 7:13.
  [205.2, 209.16, () => {
    const { scene, R } = room({ light: 1.15 }); R.clock.visible = false; const clk = makeClock('7:13'); clk.position.set(CLOCK.x, 1.6, CLOCK.z + 0.1); scene.add(clk); const k = sleeper(scene, 0); R.blanket.visible = true; const c = camera(36);
    return { scene, cam: c, update(lt) { const p = ease(clamp((lt - 1.4) / 2.0)); camMove(c, p, [CLOCK.x + 0.6, 2.3, CLOCK.z + 2.4], [BED.x + 2.6, 5.4, BED.z + 2.2], [CLOCK.x, 1.98, CLOCK.z], [BED.x, 2.6, BED.z - 2.8]); },
      overlay(g, lt) { fill(g, '#ffffff', 1 - lt / 0.5); } };
  }],
  // He lay there for a whole minute, just because he could.
  [209.16, 213.96, () => {
    const { scene, R } = room({ light: 1.15 }); R.clock.visible = false; const clk = makeClock('7:13'); clk.position.set(CLOCK.x, 1.6, CLOCK.z + 0.1); scene.add(clk); const k = sleeper(scene, 0); R.blanket.visible = true; const c = camera(44);
    const cat = makeCat(); place(cat.root, SILL.x, SILL.y, SILL.z + 0.1, -0.6); scene.add(cat.root);
    return { scene, cam: c, update(lt, t) { catSit(cat, t); k.armL.rotation.x = -2.9; k.armR.rotation.x = -2.9; k.armL.rotation.z = 0.4; k.armR.rotation.z = -0.4;
      camMove(c, ease(lt / 4.8), [BED.x + 0.2, 9.5, BED.z - 2.0], [BED.x + 1.6, 9.0, BED.z + 3.5], [BED.x, 2.2, BED.z - 2.4], [BED.x + 1.2, 2.2, BED.z - 1.6]); },
      overlay(g, lt) { fill(g, '#000', (lt - 3.8) / 1.0); } };
  }],
];

// how much further out each shot's camera sits (portrait frames are narrow)
const K = { 47.1: 1.9, 49.56: 1.9, 8.1: 1.8, 14.3: 1.7, 17.7: 1.4, 22.26: 1.7, 36.6: 1.4, 56.0: 1.3, 62.55: 1.5, 64.45: 1.6, 66.4: 1.5, 77.75: 1.6, 81.98: 1.8, 85.08: 1.5, 91.8: 1.7, 93.65: 1.6, 96.2: 1.5, 100.26: 1.5,
  105.5: 1.3, 111.16: 1.4, 127.5: 1.6, 130.86: 1.5, 134.1: 1.3, 139.6: 1.9, 145.0: 1.5, 149.8: 1.3, 156.5: 1.2, 163.0: 1.5, 164.45: 2.4, 166.9: 1.6, 169.5: 2.4, 173.37: 1.5, 175.82: 2.0, 187.0: 1.5, 191.06: 2.0, 195.5: 2.2, 197.62: 2.2, 200.3: 1.3 };
SHOTS.forEach((s) => { const k = K[s[0]], f = s[2]; if (k) s[2] = () => { const r = f(); r.cam.userData.k = k; return r; }; });
