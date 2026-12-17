// Episode 6: Singing Swords (every sword screams when drawn; LoopKid's yawns). Times are seconds of the unsped voice
// (audio/sections.json); SPEED in main.js turns them into video time.
import { THREE, clamp, lerp, ease, easeOut, v3, makeChar, walk, ALL_CHARS } from './lib.js';
import { randomPerson, addHelmet, makeSparkles, makePoof } from './lib2.js';
import { makeAviatorCap, floatText } from './refund.js';
import { makeKatana, makeBroadsword, makeCry, noteStream, buildArena, makeBurst, makeDust, makeShock, makeFlash, makeConfetti } from './duel.js';

export const W = 1080, H = 1920;
export const DURATION = 72.26;

// ---------- cast ----------
const LK = { model: 'loopkid', skin: '#f7b96b', hairStyle: 'aviator', expr: 'neutral' };
const CHAMP = { model: 'auto', shirt: '#b0bec5', pattern: 'buttons', accent: '#ffd54f', pants: '#4e342e', jeans: false, shoes: '#3e2723', hair: '#212121', hairStyle: 'dad', skin: '#d49c6c', expr: 'smirk', scale: 1.2 };
const SIS = { model: 'auto', shirt: '#f8bbd0', pattern: 'buttons', accent: '#ffffff', pants: '#f8bbd0', jeans: false, shoes: '#f0c29b', hair: '#3b2414', hairStyle: 'bob', bow: '#ff4f9a', skin: '#f0c29b', expr: 'happy', kid: true, scale: 0.9 };
const BRO = { model: 'auto', shirt: '#90caf9', pattern: 'stripes', accent: '#e3f2fd', pants: '#90caf9', jeans: false, shoes: '#e2b088', hair: '#3b2414', hairStyle: 'short', skin: '#e2b088', expr: 'happy', kid: true, scale: 0.78 };
const SWORD_LINES = [[6.54, 7.74], [19.06, 20.18], [24.0, 25.6]]; // the sister, speaking from LoopKid's sword
const SIS_LINES = [[65.8, 67.12]], BRO_LINES = [[67.66, 70.14]];
const CONFETTI_AT = 64.6;
const BAR = 3 * 60 / 132 * 1.29; // one waltz bar of the lullaby, in unsped seconds
function talk(c, t, base, open, lines) { const on = lines.some(([a, b]) => t >= a && t <= b); c.expr = on && Math.sin(t * 23) > -0.25 ? open : base; }
const speaking = (t, lines) => lines.some(([a, b]) => t >= a && t <= b);

// ---------- animation helpers ----------
const backOut = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
function K(lt, ks) { if (lt <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (lt <= ks[i][0]) { const [a, x] = ks[i - 1], [b, y] = ks[i]; return x + (y - x) * sstep(a, b, lt); } return ks[ks.length - 1][1]; }
const trem = (t, a) => Math.sin(t * 47) * a + Math.sin(t * 31) * a * 0.6;
const hop = (lt, t0, d, h) => { const u = (lt - t0) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) * h : 0; };
function clap(c, t, k = 1) { const s = Math.abs(Math.sin(t * 7)); c.armL.rotation.x = c.armR.rotation.x = -1.25 * k; c.armL.rotation.z = (0.25 + 0.45 * s) * k; c.armR.rotation.z = -(0.25 + 0.45 * s) * k; }
function sway(c, t, period, amp) { const s = Math.sin(2 * Math.PI * t / period); c.body.rotation.z += s * amp; c.head.rotation.z -= s * amp * 0.8; c.root.position.y = 0; }

// ---------- helpers ----------
const LKP = [-4.2, 0], CHP = [4.6, 0];
function camera(fov = 50) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1500); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.rotateZ(Math.sin(t * 47) * amt * 0.05); c.updateMatrixWorld(); }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function ch(o, x, y, z, ry, parent, extra = {}) { const c = makeChar({ ...o, ...extra }); place(c.root, x, y, z, ry); parent.add(c.root); return c; }
const matsOf = (c, f) => c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) f(m); });
const noSwords = (c) => matsOf(c, (m) => { if (/Katana/.test(m.name)) m.visible = false; });
function capOff(c) { matsOf(c, (m) => { if (/Cap|Goggle/.test(m.name)) m.visible = false; }); const d = makeChar({ hairStyle: 'spiky', hair: '#161616' }); ALL_CHARS.pop(); const h = d.head.children.find((x) => x.isGroup); if (h) { h.removeFromParent(); c.headSlot.add(h); h.position.set(0, 0, 0); } }
function capOnly(parent) { const c = makeChar(LK); c.statue = true; matsOf(c, (m) => { m.visible = /Cap|Goggle/.test(m.name); }); const g = new THREE.Group(); g.add(c.root); parent.add(g); c.root.updateMatrixWorld(true); const p = c.headSlot.getWorldPosition(v3()); c.root.position.set(-p.x, -(p.y + 0.8), -p.z); return g; }
// a sword in the right hand (the model's armL), blade forward when the arm hangs
function hold(c, sword, arm = 'armL') { c[arm].add(sword); sword.position.set(0, -2.0, 0.05); sword.rotation.set(Math.PI / 2, 0, 0); return sword; }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
function arena() { const scene = new THREE.Scene(); const A = buildArena(scene); return { scene, A }; }
function lk(scene, { sword = true, capped = true, x = LKP[0], z = LKP[1], ry = Math.PI / 2 } = {}) { const k = ch(LK, x, 0, z, ry, scene); noSwords(k); if (!capped) capOff(k); const s = sword ? hold(k, makeKatana()) : null; return { k, s }; }
function champ(scene, { sword = true, x = CHP[0], z = CHP[1], ry = -Math.PI / 2 } = {}) { const c = ch(CHAMP, x, 0, z, ry, scene); addHelmet(c, '#b0bec5');
  const cape = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.08), new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.7 })); cape.position.set(0, 2.5, -0.62); cape.rotation.x = 0.12; c.torsoSlot.add(cape); c.cape = cape;
  const s = sword ? hold(c, makeBroadsword()) : null; return { c, s }; }
const capeFlap = (c, t, k = 1) => { if (c.cape) c.cape.rotation.x = 0.12 + (0.1 + Math.sin(t * 3.1) * 0.06 + Math.sin(t * 7.3) * 0.03) * k; };
function cap(scene) { const c = makeAviatorCap({ inside: true }); c.scale.setScalar(1.15); c.position.set(-1.0, 1.1, 0.4); scene.add(c); c.userData.patch.visible = false; return c; }
const yawnGlow = (s, k) => { s.userData.steel.emissive.set('#7fd8ff'); s.userData.steel.emissiveIntensity = k; };
const screamGlow = (s, k) => { s.userData.steel.emissive.set('#ff3b2f'); s.userData.steel.emissiveIntensity = k; };
const worldOf = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
const sing = (c, t) => { c.expr = Math.sin(t * 5.5) > -0.2 ? 'talk' : 'neutral'; };
// LoopKid holds the katana up next to his ear, listening to it
function listen(k, u, t) { k.armL.rotation.x = lerp(-1.3, -2.35, u); k.armL.rotation.z = lerp(0.1, 0.75, u); k.head.rotation.z = -0.22 * u; k.head.rotation.x = 0.08 * u + Math.sin(t * 2.2) * 0.03 * u; k.body.rotation.z = -0.05 * u; }
// background fighters warming up along the wall
function warmups(scene) { return [[-14, -14, 0.8, 5], [-17, 9, 2.2, 9], [14, 15, -2.4, 13], [-8, -18, 0.3, 17]].map(([x, z, ry, sd], i) => ({ c: ch(randomPerson(sd), x, 0, z, ry, scene), i, x, z })); }
function warmTick(ws, t) { ws.forEach(({ c, i, x }) => { if (i === 0) { c.armL.rotation.x = Math.sin(t * 5) * 2.6; c.armR.rotation.x = Math.sin(t * 5 + Math.PI) * 2.6; } else if (i === 1) { c.root.position.y = Math.abs(Math.sin(t * 6)) * 0.5; c.armL.rotation.z = 0.2 + Math.abs(Math.sin(t * 6)) * 1.8; c.armR.rotation.z = -c.armL.rotation.z; }
  else if (i === 2) { c.root.position.x = x - (t % 6) * 1.2; walk(c, t, 0.6, 8); } else { c.body.rotation.x = 0.5 + Math.sin(t * 3) * 0.4; c.armL.rotation.x = c.armR.rotation.x = -0.8 - Math.sin(t * 3) * 0.5; } }); }

export const SHOTS = [
  // In this Town... every sword screamed the first time someone drew it.
  [0, 2.4, () => {
    const { scene, A } = arena(); const ws = warmups(scene); const { c: m } = champ(scene, { sword: false }); const c = camera(56);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.45); warmTick(ws, t); const u = clamp(lt / 2.2); m.root.position.x = lerp(CHP[0] + 7, CHP[0], easeOut(u)); if (u < 0.9) walk(m, lt, 0.6, 8); m.armR.rotation.x = -2.8 * sstep(1.6, 2.2, lt); capeFlap(m, t);
      camMove(c, ease(lt / 2.4), [-18, 30, 26], [-10, 11, 22], [0, 1, 0], [0, 4, 0]); },
      overlay(g, lt) { fill(g, '#000', 1 - lt / 0.5); }, always: true };
  }],
  [2.4, 4.6, () => {
    const { scene, A } = arena(); const f = ch(randomPerson(31), 2, 0, -4, 0.4, scene); const s = hold(f, makeKatana()); s.visible = false; const cry = makeCry('#ff5a4a', 4, 1.0); scene.add(cry);
    const sh = makeShock(scene, 2, -4, { color: '#ffb3a8', size: 8 }), du = makeDust(scene, 2, -4, { s: 0.8 }); const c = camera(44);
    return { scene, cam: c, update(lt, t) { const on = clamp((lt - 0.5) / 0.2); A.crowd(t, 0.4, on * 0.9); s.visible = lt > 0.3;
      f.armL.rotation.x = K(lt, [[0, -0.1], [0.28, 0.5], [0.55, -1.75], [0.7, -1.55]]); f.body.rotation.y = K(lt, [[0, 0], [0.28, -0.35], [0.55, 0.15], [0.8, 0]]); f.body.position.y = -0.12 * sstep(0, 0.28, lt) * (1 - sstep(0.3, 0.6, lt));
      f.expr = lt > 0.6 ? 'shock' : 'grin'; screamGlow(s, on * (1.2 + Math.sin(t * 40) * 0.4)); const p = worldOf(s, 0, 2.0, 0); cry.position.copy(p); cry.lookAt(c.position); cry.userData.tick(t, on);
      f.body.rotation.x = -0.25 * on; f.head.rotation.x = -0.25 * on; f.root.position.x = 2 - 0.5 * easeOut(clamp((lt - 0.55) / 0.5)); f.armR.rotation.x = -2.6 * on; f.armR.rotation.z = -0.7 * on; f.armL.rotation.x += trem(t, 0.06) * on; sh(lt - 0.5); du(lt - 0.5);
      camMove(c, ease(lt / 2.2), [6.5, 5.0, 6.0], [5.6, 5.2, 4.6], [2, 4.6, -4], [2, 5.2, -4]); shake(c, on * 0.05, t); } };
  }],
  // LoopKid's yawned.
  [4.6, 6.4, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); s.visible = false; const cry = makeCry('#7fd8ff', 3, 0.7); scene.add(cry); const z = floatText('Zz', '#7fd8ff', 0.8); scene.add(z); const c = camera(42);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.3); s.visible = lt > 0.32;
      k.armL.rotation.x = K(lt, [[0, -0.1], [0.3, 0.4], [0.6, -1.5], [0.75, -1.3]]); k.armL.rotation.z = K(lt, [[0, 0], [0.6, 0.2], [0.8, 0.1]]); k.body.rotation.y = K(lt, [[0, 0], [0.3, -0.3], [0.6, 0.1], [0.9, 0]]);
      const on = clamp((lt - 0.7) / 0.3); yawnGlow(s, on * (0.5 + Math.sin(t * 3) * 0.3)); const p = worldOf(s, 0, 2.2, 0); cry.position.copy(p); cry.lookAt(c.position); cry.userData.tick(t * 0.35, on * 0.7);
      k.head.rotation.x = 0.3 * sstep(0.8, 1.3, lt); k.head.rotation.z = 0.25 * sstep(0.9, 1.4, lt); k.body.position.y = -0.06 * sstep(0.8, 1.2, lt); // looks down at it, puzzled
      const v = clamp((lt - 0.9) / 0.9); z.visible = v > 0; z.position.set(p.x + 0.4, p.y + 0.6 + v * 1.4, p.z); z.material.opacity = Math.sin(v * Math.PI);
      camMove(c, ease(lt / 1.8), [LKP[0] + 3.4, 5.0, 6.4], [LKP[0] + 3.0, 4.9, 5.4], [LKP[0] + 0.8, 4.4, 0], [LKP[0] + 1.2, 4.8, 0]); } };
  }],
  // "Five more minutes."
  [6.4, 8.4, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); const z = floatText('Zz', '#7fd8ff', 0.6); scene.add(z); const c = camera(34);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.2); const nudge = sstep(1.35, 1.45, lt) * (1 - sstep(1.85, 1.95, lt)); k.armL.rotation.x = -1.3 + Math.sin(lt * 28) * 0.07 * nudge; k.armL.rotation.z = 0.1; k.head.rotation.x = 0.3; k.head.rotation.z = 0.25 + 0.1 * sstep(1.3, 1.6, lt);
      yawnGlow(s, speaking(t, SWORD_LINES) ? 0.5 + Math.abs(Math.sin(t * 14)) * 0.9 : 0.35);
      const p = worldOf(s, 0, 2.0, 0); const v = (lt * 0.6) % 1; z.position.set(p.x + 0.3, p.y + 0.4 + v * 1.2, p.z + 0.2); z.material.opacity = Math.sin(v * Math.PI);
      camMove(c, ease(lt / 2.0), [p.x + 2.2, p.y + 0.6, p.z + 3.6], [p.x + 1.7, p.y + 0.4, p.z + 3.0], [p.x, p.y, p.z], [p.x, p.y, p.z]); } };
  }],
  // Across the arena, the champion drew a blade that screamed so loudly...
  [8.4, 11.6, () => {
    const { scene, A } = arena(); const { c: m, s } = champ(scene); s.visible = false; const cry = makeCry('#ff5a4a', 5, 1.8); scene.add(cry);
    const sh = makeShock(scene, CHP[0], 0, { color: '#ffb3a8', size: 16, life: 1.0 }), du = makeDust(scene, CHP[0], 0, { s: 1.4, n: 16 }); const c = camera(44);
    return { scene, cam: c, update(lt, t) { const on = clamp((lt - 1.5) / 0.2); A.crowd(t, 0.3 + on * 0.3, on * 0.8); s.visible = lt > 0.75; capeFlap(m, t, 1 + on * 2);
      // crouch and wind up, rip the blade up over his head, roar
      m.body.position.y = -0.25 * sstep(0.2, 0.7, lt) * (1 - sstep(0.75, 1.0, lt)); m.body.rotation.x = 0.25 * sstep(0.2, 0.7, lt) * (1 - sstep(0.75, 1.0, lt)) - 0.2 * on;
      m.armL.rotation.x = K(lt, [[0, -0.1], [0.7, 0.6], [1.0, -2.6], [1.3, -3.0], [1.6, -2.85]]); m.armL.rotation.z = K(lt, [[0, 0], [1.0, 0.2], [1.4, 0.1]]); m.armR.rotation.x = -1.4 * on; m.armR.rotation.z = -0.9 * on;
      m.head.rotation.x = -0.35 * on; m.expr = lt > 0.7 ? 'grin' : 'smirk'; m.armL.rotation.x += trem(t, 0.05) * on;
      screamGlow(s, on * (1.6 + Math.sin(t * 45) * 0.6)); const p = worldOf(s, 0, 2.4, 0); cry.position.copy(p); cry.lookAt(c.position); cry.userData.tick(t * 1.4, on); sh(lt - 1.5); du(lt - 1.5);
      camMove(c, ease(lt / 3.2), [CHP[0] - 6.5, 2.6, 7.5], [CHP[0] - 5.0, 3.0, 6.0], [CHP[0], 5.0, 0], [CHP[0], 6.0, 0]); shake(c, on * 0.07, t); },
      overlay(g, lt) { const on = clamp((lt - 1.5) / 0.2); fill(g, '#ff3b2f', on * 0.08 * (0.5 + Math.sin(lt * 40) * 0.5)); }, always: true };
  }],
  // ...the windows cracked.
  [11.6, 13.9, () => {
    const { scene, A } = arena(); const T = A.towers[0]; const c = camera(42);
    const wg = T.userData.wins[1].parent; const w = worldOf(wg); const d = v3(-w.x, 0, -w.z).normalize(); const side = v3(-d.z, 0, d.x);
    const glass = makeBurst(scene, w.x + d.x * 0.8, w.y, w.z + d.z * 0.8, { color: '#d8f2ff', n: 34, speed: 4.5, size: 0.22, gravity: 9, life: 1.4, seed: 4 });
    const glass2 = makeBurst(scene, w.x + d.x * 0.8, w.y + 5, w.z + d.z * 0.8, { color: '#d8f2ff', n: 22, speed: 4, size: 0.2, gravity: 9, life: 1.3, seed: 6 });
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.6, 0.8); T.userData.crack(clamp((lt - 0.65) / 0.08)); A.towers[1].userData.crack(clamp((lt - 0.85) / 0.08)); glass(lt - 0.65); glass2(lt - 0.9);
      const u = ease(lt / 2.3); const pos = w.clone().addScaledVector(d, lerp(15, 11.5, u)).addScaledVector(side, lerp(4, 2.5, u)); pos.y -= lerp(6, 4, u); camAt(c, pos, w.clone().add(v3(0, 1.5, 0))); shake(c, lt > 0.65 && lt < 1.4 ? 0.12 * (1.4 - lt) : 0, t); } };
  }],
  // Everyone cheered.
  [13.9, 16.2, () => {
    const { scene, A } = arena(); const { c: m, s } = champ(scene); const conf = makeConfetti(scene, { n: 360, y0: 18 }); const c = camera(48);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 1.0); conf(t, 13.6, c); const pump = Math.abs(Math.sin(t * 6)); m.armL.rotation.x = -2.5 - 0.5 * pump; m.armR.rotation.x = -2.3 - 0.4 * pump; m.armR.rotation.z = -0.5; m.expr = 'grin'; screamGlow(s, 0.4);
      m.root.rotation.y = -Math.PI / 2 + 0.9 * ease(lt / 2.3); m.root.position.y = hop(lt, 0.3, 0.45, 0.5) + hop(lt, 1.1, 0.45, 0.5); m.head.rotation.x = -0.25; capeFlap(m, t, 2);
      camMove(c, ease(lt / 2.3), [-6, 3.0, 16], [-3, 3.4, 14], [4, 7, -14], [7, 8, -16]); } };
  }],
  // LoopKid's sword went quiet.
  [16.2, 18.9, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); const { c: m, s: ms } = champ(scene); const conf = makeConfetti(scene, { n: 300, y0: 16 }); const c = camera(42);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.8); conf(t, 13.6, c); const dim = clamp(lt / 1.2); k.armL.rotation.x = -1.3 + 0.35 * ease(dim); k.head.rotation.x = 0.1 + 0.3 * ease(dim); k.head.rotation.y = -0.2 * ease(dim); yawnGlow(s, 0.6 * (1 - dim));
      m.armL.rotation.x = -2.6 - 0.4 * Math.abs(Math.sin(t * 6)); m.expr = 'grin'; screamGlow(ms, 0.3); m.root.position.y = Math.abs(Math.sin(t * 6)) * 0.15; capeFlap(m, t, 1.5);
      camMove(c, ease(lt / 2.7), [LKP[0] - 4.0, 5.7, 2.8], [LKP[0] - 3.4, 5.5, 2.3], [3.5, 4.6, -0.6], [3.5, 4.8, -0.6]); } };
  }],
  // "That's my little brother."
  [18.9, 20.6, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); const { c: m } = champ(scene); const cry = makeCry('#7fd8ff', 3, 0.45); scene.add(cry); const c = camera(32);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.4); k.armL.rotation.x = -0.95 - 0.3 * sstep(0.1, 0.4, lt); k.head.rotation.x = 0.4 * (1 - sstep(0.1, 0.35, lt)) + 0.15; k.body.rotation.x = -0.08 * sstep(0.1, 0.35, lt); // jolts at the words
      const sp = speaking(t, SWORD_LINES); yawnGlow(s, sp ? 0.4 + Math.abs(Math.sin(t * 14)) * 0.8 : 0.2); m.armL.rotation.x = -2.0; capeFlap(m, t);
      const p = worldOf(s, 0, 1.6, 0); cry.position.copy(worldOf(s, 0, 2.4, 0)); cry.lookAt(c.position); cry.userData.tick(t * 0.6, sp ? 0.6 : 0);
      camMove(c, ease(lt / 1.7), [p.x - 3.4, p.y + 0.8, p.z + 3.0], [p.x - 3.0, p.y + 0.7, p.z + 2.6], [p.x + 0.5, p.y, p.z], [p.x + 0.5, p.y, p.z]); } };
  }],
  // LoopKid lowered his blade. "You sure?"
  [20.6, 23.9, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); const c = camera(40);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.3); const low = ease(clamp(lt / 1.1)); const up = ease(clamp((lt - 1.7) / 0.8));
      k.armL.rotation.x = lerp(-1.3, -0.35, low); if (up > 0) listen(k, up, t); else { k.head.rotation.x = 0.15 + low * 0.3; } k.body.position.y = -0.05 * low * (1 - up); yawnGlow(s, 0.2 + up * 0.2);
      camMove(c, ease(lt / 3.3), [LKP[0] + 6.6, 4.6, -6.2], [LKP[0] + 5.2, 4.8, -4.9], [LKP[0], 3.9, 0], [LKP[0], 4.4, 0]); } };
  }],
  // "I'd know that cry anywhere."
  [23.9, 26.3, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene); const cry = makeCry('#7fd8ff', 3, 0.45); scene.add(cry); const c = camera(36);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.3); listen(k, 1, t); const sp = speaking(t, SWORD_LINES); yawnGlow(s, sp ? 0.4 + Math.abs(Math.sin(t * 14)) * 0.8 : 0.2); k.head.rotation.x += 0.12 * sstep(1.9, 2.1, lt) * (1 - sstep(2.15, 2.35, lt)); // a slow nod
      cry.position.copy(worldOf(s, 0, 2.6, 0)); cry.lookAt(c.position); cry.userData.tick(t * 0.6, sp ? 0.6 : 0);
      camMove(c, ease(lt / 2.4), [LKP[0] + 4.0, 5.3, -3.6], [LKP[0] + 3.6, 5.4, -3.1], [LKP[0] + 0.3, 5.0, -0.1], [LKP[0] + 0.3, 5.1, -0.1]); } };
  }],
  // The champion swung.
  [26.3, 28.3, () => {
    const { scene, A } = arena(); const { k } = lk(scene, { x: -1.8 }); const { c: m, s } = champ(scene); const x0 = CHP[0] + 4, x1 = 2.4;
    const steps = [0.15, 0.4, 0.65, 0.9, 1.15].map((st, i) => [st, makeDust(scene, lerp(x0, x1, st / 1.2), 0.3 * (i % 2 ? 1 : -1), { n: 6, s: 0.5, seed: i + 3, life: 1.0 })]); const c = camera(46);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.85); const run = clamp(lt / 1.2); m.root.position.x = lerp(x0, x1, run); if (run < 1) walk(m, lt, 0.9, 12); m.expr = 'grin'; steps.forEach(([st, f]) => f(lt - st)); capeFlap(m, t, 3);
      m.body.rotation.x = 0.3 * (1 - sstep(1.0, 1.3, lt)) + 0.2 * sstep(1.3, 1.5, lt);
      m.armL.rotation.x = K(lt, [[0, -2.6], [0.9, -3.2], [1.15, -3.5], [1.45, -0.9]]); m.body.rotation.y = K(lt, [[0, 0], [1.1, 0.4], [1.45, -0.3]]);
      screamGlow(s, 0.8 + Math.sin(t * 40) * 0.3); k.armL.rotation.x = K(lt, [[0, -1.3], [0.9, -1.3], [1.3, -1.9]]); k.armL.rotation.z = 0.2 * sstep(0.9, 1.3, lt); k.body.position.y = -0.1 * sstep(0.9, 1.3, lt); k.body.rotation.x = 0.1 * sstep(0.9, 1.3, lt);
      camMove(c, ease(lt / 2.0), [1.6, 2.4, 10.5], [0.6, 3.2, 8.8], [4.0, 3.4, 0], [1.0, 4.4, 0]); } };
  }],
  // LoopKid caught the blow.
  [28.3, 30.1, () => {
    const { scene, A } = arena(); const { k, s: ks } = lk(scene, { x: -1.8 }); const { c: m, s } = champ(scene, { x: 2.4 }); const P = [0.2, 6.1, 0.1];
    const sp = makeBurst(scene, ...P, { n: 46, speed: 8, seed: 3 }), fl = makeFlash(scene, ...P, { size: 7 }), sp2 = makeSparkles(scene, P[0], P[1], P[2], 12, 1.6, '#ffe45c', 0.4); const du = makeDust(scene, -1.8, 0, { s: 0.7, n: 10 }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 1.0); const hit = Math.max(0, 1 - lt / 0.35);
      k.root.position.x = -1.8 - 0.35 * easeOut(clamp(lt / 0.25)); k.body.position.y = -0.18 * easeOut(clamp(lt / 0.2)) + 0.08 * sstep(0.4, 1.2, lt); k.body.rotation.x = 0.15 + trem(t, 0.02);
      m.armL.rotation.x = -0.9 + trem(t, 0.04); m.body.rotation.x = 0.2; k.armL.rotation.x = -1.9 + trem(t, 0.04); k.armL.rotation.z = 0.2; k.armR.rotation.x = -1.6; k.armR.rotation.z = -0.5; m.expr = lt > 0.5 ? 'shock' : 'grin'; capeFlap(m, t, 2);
      screamGlow(s, 0.8); yawnGlow(ks, 0.5); sp(lt); fl(lt); du(lt); sp2(t, 1 - clamp(lt / 1.0));
      camMove(c, ease(lt / 1.8), [0.6, 6.0, 6.4], [0.4, 6.0, 5.2], [0.2, 5.6, 0], [0.2, 5.8, 0]); shake(c, 0.16 * hit * 2, t); } };
  }],
  // Both swords cried out.
  [30.1, 32.2, () => {
    const { scene, A } = arena(); const { k, s: ks } = lk(scene, { x: -2.15 }); const { c: m, s } = champ(scene, { x: 2.4 }); const c1 = makeCry('#ff5a4a', 4, 1.2), c2 = makeCry('#7fd8ff', 4, 1.0); scene.add(c1, c2); const c = camera(44);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.6, 0.7); const fl = easeOut(clamp(lt / 0.3)); m.armL.rotation.x = -0.9 + trem(t, 0.05); k.armL.rotation.x = -1.9 + trem(t, 0.05); k.armL.rotation.z = 0.2; m.expr = 'shock';
      m.head.rotation.x = -0.3 * fl; k.head.rotation.x = -0.25 * fl; m.body.rotation.x = -0.15 * fl; k.body.rotation.x = -0.12 * fl; m.armR.rotation.x = -2.4 * fl; m.armR.rotation.z = -0.7 * fl; capeFlap(m, t, 2);
      screamGlow(s, 1.4 + Math.sin(t * 40) * 0.4); yawnGlow(ks, 1.2 + Math.sin(t * 30) * 0.4);
      c1.position.copy(worldOf(s, 0, 2.6, 0)); c2.position.copy(worldOf(ks, 0, 2.2, 0)); c1.lookAt(c.position); c2.lookAt(c.position); c1.userData.tick(t * 1.3, 1); c2.userData.tick(t * 1.3 + 0.3, 1);
      camMove(c, ease(lt / 2.1), [0.3, 5.0, 9.0], [0.3, 5.4, 7.6], [0.3, 5.4, 0], [0.3, 5.6, 0]); shake(c, 0.04, t); } };
  }],
  // Up close, he could see small fingers pressed against the steel from the inside.
  [32.2, 37.3, () => {
    const { scene, A } = arena(); const { k, s: ks } = lk(scene, { x: -1.8 }); const { c: m, s } = champ(scene, { x: 2.4 }); const c = camera(30);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); m.armL.rotation.x = -0.9; k.armL.rotation.x = -1.9; k.armL.rotation.z = 0.2; screamGlow(s, 0.25); yawnGlow(ks, 0.25);
      const press = (o) => 0.85 + Math.max(0, Math.sin(t * 2.2 + o)) * 0.15; ks.userData.tips.userData.mat.opacity = clamp((lt - 0.8) / 1.0) * press(0); s.userData.tips.userData.mat.opacity = clamp((lt - 2.8) / 1.0) * press(1);
      const a = worldOf(ks, 0, 1.5, 0), b = worldOf(s, 0, 1.9, 0); const z = lerp(1.0, 0.7, ease(lt / 5.1));
      const face = (sw, y, P, kk = 2.3) => { const n = worldOf(sw, 0, y, 1).sub(P).normalize(); if (n.z < 0) n.negate(); return P.clone().addScaledVector(n, kk * z).add(v3(0, 0.3, 0)); };
      if (lt < 2.6) camAt(c, face(ks, 1.5, a), a); else camAt(c, face(s, 1.9, b, 3.1), b); } };
  }],
  // LoopKid dropped his sword and pulled off his green aviator cap.
  [37.3, 41.4, () => {
    const { scene, A } = arena(); const { k, s } = lk(scene, { x: -2.6 }); const capG = capOnly(scene); capG.visible = false; let off = false; const c = camera(40);
    const drop = new THREE.Group(); scene.add(drop); const s2 = makeKatana(); drop.add(s2); drop.visible = false; const du = makeDust(scene, -0.7, 0.6, { s: 0.55, n: 8 });
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.1); const d = clamp((lt - 0.2) / 0.5); du(lt - 0.7);
      if (lt < 0.25) { k.armL.rotation.x = -1.2; } else { s.visible = false; drop.visible = true; drop.position.set(-0.7, lerp(4.0, 0.12, d * d), 0.6) ; drop.rotation.set(0, 0.4, lerp(0.4, Math.PI / 2, d)); if (d >= 1) drop.position.y = 0.12 + hop(lt, 0.7, 0.18, 0.15); s2.userData.tips.userData.mat.opacity = 0.6; yawnGlow(s2, 0.3); }
      const up = easeOut(clamp((lt - 1.0) / 0.7)), dn = ease(clamp((lt - 2.1) / 1.0)); const a = up * (1 - dn);
      if (lt > 0.25) { k.armL.rotation.x = -2.7 * a - 1.0 * dn; k.armR.rotation.x = -2.7 * a - 1.0 * dn; k.armL.rotation.z = 0.45 * a + 0.35 * dn; k.armR.rotation.z = -0.45 * a - 0.35 * dn; }
      k.head.rotation.x = 0.35 * sstep(0.2, 0.6, lt) * (1 - sstep(0.9, 1.2, lt)) + 0.2 * dn; k.body.rotation.x = 0.12 * dn; // watches it fall, then looks at the cap in his hands
      if (lt > 1.9 && !off) { capOff(k); capG.visible = true; off = true; }
      capG.position.set(-2.6 + 1.25 * dn, 4.85 - 1.3 * dn + 0.25 * up * (1 - dn), 0); capG.rotation.set(0, Math.PI / 2, Math.PI * 0.9 * dn);
      camMove(c, ease(lt / 4.1), [2.6, 5.4, 8.4], [2.0, 5.2, 7.2], [-2.0, 3.8, 0], [-2.0, 4.0, 0]); } };
  }],
  // He laid the blade inside it, like a kid tucked into bed.
  [41.4, 45.2, () => {
    const { scene, A } = arena(); const { k } = lk(scene, { x: -3.6, sword: false, capped: false }); cap(scene); const sp = makeSparkles(scene, -1.0, 1.6, 0.4, 10, 1.0, '#bfefff', 0.3);
    const s = makeKatana(); scene.add(s); s.userData.tips.userData.mat.opacity = 0.5; const c = camera(36);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); const u = ease(clamp((lt - 0.2) / 1.8)); const pat = sstep(2.2, 2.5, lt) * (1 - sstep(3.2, 3.5, lt));
      k.body.rotation.x = 0.35 + 0.08 * Math.sin(lt * 1.4); k.armL.rotation.x = k.armR.rotation.x = -1.1 - 0.15 * pat * Math.abs(Math.sin(lt * 9)); k.head.rotation.x = 0.6; k.head.rotation.z = 0.15 * sstep(2.0, 2.6, lt); sp(t, clamp((lt - 1.6) / 0.6));
      s.scale.setScalar(lerp(1, 0.48, u)); s.position.set(lerp(-1.8, -1.55, u), lerp(3.6, 0.82, u), lerp(1.6, 0.4, u)); s.rotation.set(lerp(-0.5, -Math.PI / 2, u), 0, lerp(0.2, -Math.PI / 2, u)); yawnGlow(s, 0.25 + u * 0.25 + Math.sin(t * 1.5) * 0.1 * u);
      camMove(c, ease(lt / 3.8), [0.8, 4.6, 4.2], [0.4, 4.0, 3.2], [-1.0, 1.0, 0.4], [-1.0, 0.9, 0.4]); } };
  }],
  // "Sing him something he knows."
  [45.2, 47.5, () => {
    const { scene, A } = arena(); const { k } = lk(scene, { x: -3.6, sword: false, capped: false }); cap(scene); const { c: m } = champ(scene, { x: 3.2, sword: false });
    const s = makeKatana(); s.scale.setScalar(0.48); s.position.set(-1.55, 0.82, 0.4); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); scene.add(s); const c = camera(40);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); const g = sstep(0.1, 0.6, lt) * (1 - sstep(1.8, 2.2, lt)); k.head.rotation.x = 0.1; k.head.rotation.y = 0.15 * g; k.armR.rotation.x = -0.9 * g; k.armR.rotation.z = 0.5 * g; // an open hand towards the champion
      yawnGlow(s, 0.4 + Math.sin(t * 2) * 0.15); m.expr = 'confused'; m.head.rotation.z = 0.2 * sstep(0.8, 1.4, lt); capeFlap(m, t);
      camMove(c, ease(lt / 2.3), [0.9, 2.6, 6.0], [0.5, 2.9, 5.2], [-2.8, 3.4, 0.2], [-2.9, 3.7, 0.2]); } };
  }],
  // A shaky lullaby filled the arena.
  [47.5, 51.6, () => {
    const { scene, A } = arena(); const { k } = lk(scene, { x: -3.6, sword: false, capped: false }); const { c: m, s } = champ(scene, { x: 3.2 }); cap(scene);
    const notes = noteStream(scene, 2.9, 6.0, 0.2, { color: '#ffe08a', n: 9, s: 1.2, seed: 3, rise: 6, spread: 4 }); const c = camera(46);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); notes(t, clamp(lt / 0.6)); sing(m, t); m.armL.rotation.x = -0.4; m.armR.rotation.x = -1.3; m.armR.rotation.z = -0.55; m.head.rotation.x = -0.15; sway(m, t, BAR * 2, 0.07); capeFlap(m, t); yawnGlow(s, 0);
      k.head.rotation.x = 0.05; sway(k, t + 0.3, BAR * 2, 0.04);
      camMove(c, ease(lt / 4.1), [-1.0, 3.0, 12], [-0.6, 7.0, 16], [-0.2, 3.4, 0], [0, 4.4, 0]); } };
  }],
  // Halfway through, a smaller voice joined in.
  [51.6, 55.3, () => {
    const { scene, A } = arena(); const { c: m, s } = champ(scene, { x: 3.2 }); const c = camera(36); let ns = null;
    const gold = noteStream(scene, 2.9, 6.0, 0.2, { color: '#ffe08a', n: 6, s: 1.0, seed: 3, rise: 5, spread: 3 });
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); const look = ease(clamp((lt - 1.2) / 1.2)); m.armL.rotation.x = -1.1 - 0.5 * look; m.head.rotation.x = 0.35 + 0.1 * look; m.body.rotation.x = 0.12 * look; m.armR.rotation.x = -1.3 * (1 - look); m.armR.rotation.z = -0.55 * (1 - look);
      if (lt < 1.2) { sing(m, t); sway(m, t, BAR * 2, 0.07); } else m.expr = 'shock'; capeFlap(m, t); yawnGlow(s, clamp((lt - 0.8) / 0.8) * (0.6 + Math.sin(t * 3) * 0.3));
      const p = worldOf(s, 0, 2.0, 0); s.userData.tips.userData.mat.opacity = 0.5 * clamp((lt - 0.8) / 0.8); gold(t, lt < 1.4 ? 1 : 0.5);
      camMove(c, ease(lt / 3.7), [-2.4, 5.4, 6.4], [-1.6, 5.2, 5.4], [2.6, 4.6, 0.2], [2.6, 4.8, 0.2]);
      if (!ns) ns = noteStream(scene, p.x, p.y, p.z, { color: '#9fe6ff', n: 6, s: 0.6, seed: 8, rise: 3 }); ns(t, clamp((lt - 1.0) / 0.6)); } };
  }],
  // The champion's sword slipped from his hand.
  [55.3, 58.1, () => {
    const { scene, A } = arena(); const { c: m } = champ(scene, { x: 3.2, sword: false }); const s = makeBroadsword(); scene.add(s); const du = makeDust(scene, 1.9, 0.8, { s: 0.7, n: 10 }); const c = camera(40);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); const d = clamp((lt - 0.3) / 1.4); du(lt - 1.7); const st = easeOut(clamp((lt - 0.3) / 0.6));
      m.armL.rotation.x = -1.6 + 1.3 * st; m.expr = 'shock'; m.head.rotation.x = 0.5 * d; m.body.rotation.x = -0.15 * st; m.root.position.x = 3.2 + 0.4 * st; m.armR.rotation.x = -2.2 * st; m.armR.rotation.z = -0.3 * st; capeFlap(m, t);
      s.position.set(lerp(2.3, 1.9, d), lerp(4.6, 0.25, d * d), lerp(0.6, 0.8, d)); s.rotation.set(lerp(0.3, Math.PI / 2, d), 0, lerp(0.1, 1.2, d)); yawnGlow(s, 0.6 + d * 1.5); s.userData.tips.userData.mat.opacity = 0.5 + d * 0.5;
      camMove(c, ease(lt / 2.8), [-2.0, 5.6, 8.4], [-1.6, 4.6, 7.4], [2.8, 4.0, 0.4], [2.2, 2.0, 0.6]); },
      overlay(g, lt) { fill(g, '#ffffff', 1 - Math.abs(lt - 2.5) / 0.3); }, always: true };
  }],
  // A boy in pajamas landed barefoot in the sand.
  [58.1, 61.4, () => {
    const { scene, A } = arena(); const b = ch(BRO, 1.9, 0, 0.8, -Math.PI / 2 + 0.4, scene); const poof = makePoof(scene, 1.9, 0.3, -0.6, 0.32); champ(scene, { x: 4.6, sword: false });
    const du = makeDust(scene, 1.9, 0.8, { s: 0.6, n: 10 }), st = makeSparkles(scene, 1.9, 1.8, 0.8, 12, 1.4, '#bfefff', 0.35); const c = camera(44);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0); const d = clamp(lt / 0.6); const sq = Math.exp(-Math.max(0, lt - 0.6) * 8) * (lt > 0.6 ? 1 : 0);
      b.root.position.y = lerp(3.0, 0, d * d) + hop(lt, 0.62, 0.28, 0.25); b.root.scale.set(0.8 * 0.78 * (1 + 0.15 * sq), 0.8 * 0.78 * (1 - 0.18 * sq), 0.8 * 0.78 * (1 + 0.15 * sq));
      const fl = 1 - d; b.armL.rotation.z = 0.9 * fl + Math.sin(lt * 20) * 0.4 * fl; b.armR.rotation.z = -0.9 * fl - Math.sin(lt * 20 + 1) * 0.4 * fl; b.armL.rotation.x = b.armR.rotation.x = -1.6 * fl; b.legL.rotation.x = 0.4 * fl; b.legR.rotation.x = -0.3 * fl;
      b.expr = lt > 0.9 ? 'confused' : 'shock'; b.head.rotation.y = K(lt, [[1.0, 0], [1.5, 0.7], [2.2, -0.7], [2.8, 0]]); b.head.rotation.x = 0.4 * sstep(2.6, 3.0, lt); b.armL.rotation.x += -0.9 * sstep(2.6, 3.0, lt); b.armR.rotation.x += -0.9 * sstep(2.6, 3.0, lt); // looks around, then at his hands
      poof(clamp(lt / 0.7)); du(lt - 0.6); st(t, 1 - clamp((lt - 0.4) / 1.4)); camMove(c, ease(lt / 3.3), [-0.8, 1.6, 7.4], [-1.2, 3.0, 8.6], [1.9, 1.0, 0.8], [1.9, 2.4, 0.8]); } };
  }],
  // His sister tumbled out of LoopKid's cap.
  [61.4, 64.4, () => {
    const { scene, A } = arena(); const { k } = lk(scene, { x: -3.6, sword: false, capped: false }); cap(scene); const poof = makePoof(scene, -1.0, 1.4, 0.4, 0.5);
    const g = ch(SIS, -1.0, 0, 0.4, Math.PI / 2, scene); const b = ch(BRO, 1.9, 0, 0.8, -Math.PI / 2, scene); const sp = makeBurst(scene, -1.0, 1.6, 0.4, { color: '#ffc4dc', n: 30, speed: 4, size: 0.25, gravity: 3, life: 1.2, seed: 9 }); const c = camera(44);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.3); const d = clamp((lt - 0.3) / 1.0); g.root.position.set(lerp(-1.0, 0.0, d), (1.2 + Math.sin(d * Math.PI) * 2.2 - d * 1.2) * (d < 1 ? 1 : 0) + hop(lt, 1.32, 0.3, 0.3), lerp(0.4, 0.6, d)); g.root.rotation.z = -easeOut(d) * Math.PI * 2; g.root.visible = lt > 0.3;
      g.armL.rotation.z = 1.2 * (1 - d); g.armR.rotation.z = -1.2 * (1 - d); poof(clamp((lt - 0.25) / 0.7)); sp(lt - 0.3); g.expr = d < 1 ? 'shock' : 'happy';
      g.head.rotation.y = K(lt, [[1.4, 0], [1.8, -0.5], [2.2, 0]]); const seen = sstep(1.9, 2.3, lt); g.armL.rotation.x = g.armR.rotation.x = -2.6 * seen * (0.85 + 0.15 * Math.sin(t * 12)); // spots him, arms up
      b.expr = lt > 1.9 ? 'happy' : 'confused'; b.root.rotation.y = -Math.PI / 2 - 0.4 * (1 - sstep(1.4, 1.9, lt)); b.root.position.y = hop(lt, 2.1, 0.35, 0.35) + hop(lt, 2.5, 0.35, 0.3); k.head.rotation.x = 0.3; k.expr = 'happy';
      camMove(c, ease(lt / 3.0), [0.2, 4.0, 9.0], [0.2, 3.8, 7.6], [0.0, 2.2, 0.4], [0.2, 2.6, 0.4]); } };
  }],
  // She hugged him.
  [64.4, 65.7, () => {
    const { scene, A } = arena(); const piv = new THREE.Group(); piv.position.set(1.15, 0, 0.6); scene.add(piv);
    const g = ch(SIS, -0.75, 0, 0, Math.PI / 2, piv); const b = ch(BRO, 0.45, 0, 0, -Math.PI / 2, piv); const conf = makeConfetti(scene); const c = camera(40);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 1.0); conf(t, CONFETTI_AT, c); const u = easeOut(clamp(lt / 0.4)); g.root.position.x = lerp(-1.4, -0.4, u); if (lt < 0.35) walk(g, lt, 0.8, 14);
      g.armL.rotation.x = g.armR.rotation.x = -1.4 * u; g.armL.rotation.z = 0.8 * u; g.armR.rotation.z = -0.8 * u; b.armL.rotation.x = b.armR.rotation.x = -1.2 * u; b.armL.rotation.z = 0.7 * u; b.armR.rotation.z = -0.7 * u; g.expr = 'happy'; b.expr = 'happy';
      const sp = ease(clamp((lt - 0.4) / 0.9)); piv.rotation.y = sp * Math.PI * 1.0; b.root.position.y = 0.35 * Math.sin(Math.PI * sp); // she lifts him and spins him around
      camMove(c, ease(lt / 1.3), [1.0, 3.0, 5.6], [1.0, 3.0, 5.0], [1.1, 2.4, 0.6], [1.1, 2.4, 0.6]); } };
  }],
  // "You forgot the last verse."
  [65.7, 67.5, () => {
    const { scene, A } = arena(); const g = ch(SIS, 0.75, 0, 0.6, Math.PI / 2, scene); const b = ch(BRO, 1.6, 0, 0.0, -Math.PI / 2, scene); const conf = makeConfetti(scene); const c = camera(36);
    return { scene, cam: c, update(lt, t) { A.crowd(t, 0.3); conf(t, CONFETTI_AT, c); talk(g, t, 'smile', 'talkhappy', SIS_LINES); const tk = speaking(t, SIS_LINES) ? 1 : 0;
      g.head.rotation.z = 0.12 * Math.sin(t * 4) * tk; g.armR.rotation.x = -0.7 - 0.2 * Math.sin(t * 5) * tk; g.armR.rotation.z = -0.2; g.body.rotation.y = 0.1 * Math.sin(t * 2.5); // teasing, a little hand wag
      b.expr = 'shy'; b.head.rotation.x = 0.25; b.armL.rotation.x = -2.6; b.armL.rotation.z = 0.7 + Math.sin(t * 9) * 0.1; // rubs the back of his head
      camMove(c, ease(lt / 1.8), [3.6, 3.2, 6.6], [3.2, 3.1, 6.0], [1.0, 2.6, 0.4], [1.0, 2.6, 0.4]); } };
  }],
  // "You always fell asleep before that part."
  [67.5, DURATION, () => {
    const { scene, A } = arena(); const g = ch(SIS, 0.75, 0, 0.6, Math.PI / 2, scene); const b = ch(BRO, 1.6, 0, 0.0, -Math.PI / 2, scene); const { k } = lk(scene, { x: -2.4, z: 2.2, ry: Math.PI / 2 + 0.5, sword: false, capped: false }); const { c: m } = champ(scene, { x: 5.4, z: -0.6, sword: false, ry: -Math.PI / 2 - 0.3 });
    const conf = makeConfetti(scene); const c = camera(40); const d = DURATION - 67.5;
    return { scene, cam: c, update(lt, t) { const cheer = lt > 2.6; A.crowd(t, cheer ? 1 : 0.25); conf(t, CONFETTI_AT, c); talk(b, t, 'happy', 'talkhappy', BRO_LINES); const tk = speaking(t, BRO_LINES) ? 1 : 0;
      b.armR.rotation.x = -0.6 - 0.3 * Math.abs(Math.sin(t * 4)) * tk; b.head.rotation.z = 0.1 * Math.sin(t * 3) * tk; g.expr = 'happy'; g.body.position.y = 0.05 * Math.abs(Math.sin(t * 9)) * sstep(2.0, 2.4, lt); // she giggles
      m.expr = 'smile'; k.expr = 'happy'; k.head.rotation.x = 0.2; m.head.rotation.x = 0.2; capeFlap(m, t);
      if (cheer) { clap(k, t); clap(m, t + 0.4); g.armL.rotation.x = g.armR.rotation.x = -1.2; g.armL.rotation.z = 0.7; g.armR.rotation.z = -0.7; b.armL.rotation.x = b.armR.rotation.x = -1.0; b.armL.rotation.z = 0.6; b.armR.rotation.z = -0.6; }
      camMove(c, ease(lt / d), [3.8, 3.3, 6.8], [1.2, 13, 19], [1.1, 2.5, 0.4], [1.0, 3.0, 0.6]); },
      overlay(g2, lt) { fill(g2, '#000', (lt - (d - 0.9)) / 0.9); }, always: true };
  }],
];
