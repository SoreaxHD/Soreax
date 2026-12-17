// Episode 13 pieces: heaven (a cloud floor, marble pillars, God's desk with the laptop), God, and what comes back from
// the DELETED CHARACTERS folder (a T-rex, a dragon, a giant), pigeons that talk, speech bubbles, fire.
import { THREE, clamp, lerp, rng, v3, makeChar } from './lib.js';
import { skySphere, SKY_GOLD } from './lib2.js';
import { addBeard } from './world.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const std = (color, rough = 0.6, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...o }); m.userData.keep = true; return m; };
export const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
export const RB = (w, h, d, r = 0.08, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const SOFT = () => ctex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// ---------- heaven ----------
export function buildHeaven(scene) {
  skySphere(scene, SKY_GOLD); scene.fog = new THREE.Fog('#f3ead9', 70, 260);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 64), std('#f1ebe0', 1, { emissive: '#fff3dd', emissiveIntensity: 0.06 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // cloud puffs on the floor and around the edge
  const r = rng(3), puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), std('#f4f1ec', 1, { emissive: '#fff4e2', emissiveIntensity: 0.08 }), 260); puff.receiveShadow = true; scene.add(puff);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, rr = 14 + Math.pow(r(), 0.7) * 120; const s = 1.5 + r() * 3 + rr * 0.03; M.compose(P.set(Math.sin(a) * rr, -s * 0.35, Math.cos(a) * rr), Q, S.set(s * 1.4, s * 0.8, s * 1.2)); puff.setMatrixAt(i, M); }
  // marble pillars in a ring, gold tops
  const marble = std('#f6f2ea', 0.35), gold = std('#e0b54a', 0.3, { metalness: 0.6 });
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * Math.PI * 2; if (Math.cos(a) > 0.75) continue; const x = Math.sin(a) * 19, z = Math.cos(a) * 19 - 2;
    add(new THREE.CylinderGeometry(0.9, 1.0, 16, 20), marble, scene, x, 8, z); add(RB(2.6, 0.7, 2.6, 0.1), gold, scene, x, 16.3, z); add(RB(2.4, 0.6, 2.4, 0.1), marble, scene, x, 0.3, z); }
  // the golden gate far behind the desk
  const gate = new THREE.Group(); gate.position.set(0, 0, -46); scene.add(gate);
  for (const s of [-1, 1]) { add(RB(3, 22, 3, 0.2), marble, gate, s * 9, 11, 0); add(RB(3.6, 1, 3.6, 0.2), gold, gate, s * 9, 22.4, 0); }
  const arch = add(new THREE.TorusGeometry(9, 0.9, 12, 40, Math.PI), gold, gate, 0, 22, 0);
  for (let k = -7; k <= 7; k += 1.4) add(new THREE.CylinderGeometry(0.12, 0.12, 20, 8), gold, gate, k, 10, 0);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT(), color: '#fff0c0', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.set(40, 40, 1); glow.position.set(0, 14, -48); scene.add(glow);
  const hemi = new THREE.HemisphereLight('#f4f8ff', '#d9d2c6', 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fffaf0', 1.7); sun.position.set(18, 40, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 120 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  return { sun, hemi };
}

// God's desk: white marble with gold trim, the laptop on it. The screen is a canvas the shots draw into every frame.
export const SCR_W = 1280, SCR_H = 800;
export function makeDesk() {
  const g = new THREE.Group(); const marble = std('#f8f4ec', 0.3), gold = std('#e0b54a', 0.3, { metalness: 0.6 });
  add(RB(7, 0.35, 3.4, 0.1), marble, g, 0, 2.85, 0); add(RB(7.1, 0.1, 3.5, 0.04), gold, g, 0, 2.66, 0);
  for (const s of [-1, 1]) add(RB(1.8, 2.6, 3.0, 0.1), marble, g, s * 2.4, 1.3, 0);
  // laptop: base, keyboard, lid on a hinge at the back
  const lap = new THREE.Group(); lap.position.set(0, 3.03, 0.1); g.add(lap);
  const alu = std('#c9ccd2', 0.3, { metalness: 0.7 });
  add(RB(2.9, 0.12, 1.9, 0.05), alu, lap, 0, 0.06, 0);
  const keys = ctex(256, 128, (c, w, h) => { c.fillStyle = '#2b2d33'; c.fillRect(0, 0, w, h); c.fillStyle = '#3c3f47'; for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) c.fillRect(6 + x * 19, 8 + y * 17, 15, 13); c.fillRect(60, 95, 136, 13); });
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.0), new THREE.MeshStandardMaterial({ map: keys, roughness: 0.6 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.125, -0.3); lap.add(kb);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), std('#b9bcc2', 0.4, { metalness: 0.5 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.125, 0.55); lap.add(pad);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.12, -0.95); lap.add(hinge); hinge.rotation.x = -0.28;
  add(RB(2.9, 1.85, 0.08, 0.04), alu, hinge, 0, 0.92, -0.02);
  const canvas = document.createElement('canvas'); canvas.width = SCR_W; canvas.height = SCR_H; const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.7), new THREE.MeshBasicMaterial({ map: tex, color: '#d2d2d2', toneMapped: false })); scr.position.set(0, 0.92, 0.025); hinge.add(scr);
  const light = new THREE.PointLight('#9fd0ff', 3.5, 6, 2); light.position.set(0, 0.9, 0.8); hinge.add(light);
  return { group: g, lap, hinge, screen: scr, ctx, tex, light };
}

// ---------- God: an old man in a white robe, long white hair and beard, a gold sash and a halo ----------
export const GOD = { model: 'auto', shirt: '#f7f4ee', pattern: 'sweater', accent: '#f7f4ee', pants: '#f7f4ee', jeans: false, shoes: '#d9b763', hair: '#f5f5f5', hairStyle: 'long', skin: '#f0cfae', expr: 'neutral', scale: 1.4 };
export function makeGod(parent) {
  const c = makeChar({ ...GOD }); parent.add(c.root);
  const white = std('#f7f4ee', 0.7), beardM = std('#f2f2f2', 0.8), gold = std('#e0b54a', 0.3, { metalness: 0.5 });
  const beard = addBeard(c, '#f4f4f4', 1.1); beard.position.z = 0.2; const bwrap = new THREE.Group(); c.headSlot.add(bwrap); bwrap.add(beard); c.beard = beard;
  for (const sx of [-1, 1]) { const b = add(RB(0.34, 0.09, 0.06, 0.03), beardM, c.headSlot, sx * 0.19, 0.86, 0.665); b.rotation.z = sx * -0.15; c['brow' + sx] = b; }
  c.root.updateMatrixWorld(true); const wsT = new THREE.Vector3(), wsA = new THREE.Vector3(); c.torsoSlot.getWorldScale(wsT);
  for (const arm of [c.armL, c.armR]) { arm.getWorldScale(wsA); const f = wsT.x / wsA.x; c.sleeveF = f; arm.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.map = null; o.material.color && o.material.color.set('#f3f0ea'); o.material.needsUpdate = true; } }); }
  const sash = add(RB(0.34, 2.6, 0.06, 0.03), gold, c.torsoSlot, 0, 3.0, 0.53); sash.rotation.z = 0.6;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 40), new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.position.set(0, 1.85, -0.05); c.headSlot.add(halo); c.halo = halo;
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT(), color: '#fff2c4', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); aura.scale.set(9, 11, 1); aura.position.set(0, 4.2, -0.8); c.root.add(aura); c.aura = aura;
  c.talk = (on, t) => { beard.position.y = on ? -0.07 * Math.abs(Math.sin(t * 15)) : 0; };
  return c;
}

// ---------- the T-rex ----------
export function makeTRex() {
  const g = new THREE.Group(), skin = std('#4f7d3a', 0.7), belly = std('#a8b86a', 0.7), dark = std('#2e4a22', 0.7), tooth = std('#f4f1e6', 0.4);
  const hip = new THREE.Group(); hip.position.y = 7; g.add(hip);
  add(RB(4.2, 4.4, 7.5, 0.8, 3), skin, hip, 0, 1.2, 0.6).rotation.x = -0.25; add(RB(3.2, 2.6, 5, 0.6), belly, hip, 0, 0.2, 1.4).rotation.x = -0.3;
  const tail = []; let par = hip, tz = -3.2; for (let k = 0; k < 5; k++) { const seg = new THREE.Group(); seg.position.set(0, k === 0 ? 1.2 : 0, k === 0 ? tz : -2.4); par.add(seg); add(RB(3.4 - k * 0.6, 2.8 - k * 0.45, 2.8, 0.4), skin, seg, 0, 0, -1.2); tail.push(seg); par = seg; }
  const neck = new THREE.Group(); neck.position.set(0, 3.4, 3.8); hip.add(neck); add(RB(2.4, 3.2, 2.4, 0.5), skin, neck, 0, 1.2, 0.4).rotation.x = 0.35;
  const head = new THREE.Group(); head.position.set(0, 2.8, 1.0); neck.add(head);
  add(RB(2.8, 2.1, 4.6, 0.5, 3), skin, head, 0, 0.6, 1.6); add(RB(2.4, 0.5, 3.8, 0.2), dark, head, 0, 1.75, 1.4);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.2, -0.2); head.add(jaw); add(RB(2.5, 0.8, 4.2, 0.3), skin, jaw, 0, -0.35, 1.9); add(RB(2.2, 0.3, 3.8, 0.1), std('#9c3b3b', 0.6), jaw, 0, 0.1, 1.9);
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const tt = add(new THREE.ConeGeometry(0.14, 0.45, 6), tooth, head, s * 1.1, -0.35, 0.7 + k * 0.6); tt.rotation.x = Math.PI; add(new THREE.ConeGeometry(0.12, 0.35, 6), tooth, jaw, s * 1.0, 0.3, 0.8 + k * 0.6); }
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.28, 12, 10), std('#f2d33b', 0.3), head, s * 1.3, 1.1, 2.3); add(new THREE.SphereGeometry(0.13, 10, 8), std('#111', 0.3), head, s * 1.42, 1.12, 2.4); }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 1.8, 1.4, 3.6); hip.add(a); add(RB(0.6, 1.6, 0.6, 0.2), skin, a, 0, -0.7, 0.2); a.rotation.x = -0.6; return a; });
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 2.0, 0, 0.6); hip.add(l); add(RB(1.9, 4.2, 2.6, 0.5), skin, l, 0, -1.8, 0); const sh = new THREE.Group(); sh.position.set(0, -3.6, 0.4); l.add(sh); add(RB(1.2, 3.4, 1.3, 0.3), skin, sh, 0, -1.6, -0.4); add(RB(1.8, 0.6, 2.6, 0.2), dark, sh, 0, -3.3, 0.3); return { l, sh }; });
  g.userData.walk = (t, k = 1) => { const w = Math.sin(t * 4.2); legs[0].l.rotation.x = w * 0.45 * k; legs[1].l.rotation.x = -w * 0.45 * k; legs[0].sh.rotation.x = Math.max(0, -w) * 0.5 * k; legs[1].sh.rotation.x = Math.max(0, w) * 0.5 * k; hip.position.y = 7 + Math.abs(Math.cos(t * 4.2)) * 0.4 * k; hip.rotation.z = w * 0.05 * k; tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 3 - i * 0.6) * 0.12; s.rotation.x = 0.05; }); };
  g.userData.roar = (k) => { jaw.rotation.x = 0.7 * k; head.rotation.x = -0.25 * k; neck.rotation.x = -0.15 * k; };
  g.userData.head = head; return g;
}

// ---------- the dragon ----------
export function makeDragon() {
  const g = new THREE.Group(), red = std('#b3261e', 0.55), belly = std('#e8a35a', 0.6), horn = std('#f1e6c8', 0.4), wingM = std('#8a1c16', 0.7, { side: THREE.DoubleSide });
  add(RB(3.4, 3.0, 8, 1.0, 3), red, g, 0, 0, 0); add(RB(2.6, 1.2, 6.4, 0.5), belly, g, 0, -1.2, 0.3);
  const neck = []; let par = g; for (let k = 0; k < 4; k++) { const s = new THREE.Group(); s.position.set(0, k === 0 ? 0.8 : 0.3, k === 0 ? 3.8 : 1.5); par.add(s); add(RB(1.8 - k * 0.15, 1.8 - k * 0.15, 1.9, 0.4), red, s, 0, 0, 0.6); neck.push(s); par = s; }
  const head = new THREE.Group(); head.position.set(0, 0.3, 1.8); par.add(head);
  add(RB(2.0, 1.6, 3.2, 0.4), red, head, 0, 0, 1.0); const jaw = new THREE.Group(); jaw.position.set(0, -0.5, 0); head.add(jaw); add(RB(1.7, 0.5, 2.8, 0.2), red, jaw, 0, -0.2, 1.2);
  for (const s of [-1, 1]) { const h = add(new THREE.ConeGeometry(0.25, 1.6, 8), horn, head, s * 0.6, 1.1, -0.3); h.rotation.x = -0.9; add(new THREE.SphereGeometry(0.2, 10, 8), std('#ffd23a', 0.2, { emissive: '#ffb000', emissiveIntensity: 0.6 }), head, s * 0.8, 0.45, 1.1); }
  const tail = []; par = g; for (let k = 0; k < 6; k++) { const s = new THREE.Group(); s.position.set(0, 0, k === 0 ? -4 : -1.9); par.add(s); add(RB(1.6 - k * 0.2, 1.4 - k * 0.18, 2.0, 0.3), red, s, 0, 0, -0.9); tail.push(s); par = s; }
  add(new THREE.ConeGeometry(0.6, 1.4, 4), horn, par, 0, 0, -2.2).rotation.x = -Math.PI / 2;
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 1.6, 1.2, 1.0); g.add(w); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(11, 2.5); sh.lineTo(12, -1); sh.lineTo(8.5, -2.6); sh.lineTo(6, -1.8); sh.lineTo(3.5, -3.2); sh.lineTo(0, -2.2); sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), wingM); m.rotation.x = -Math.PI / 2; m.scale.x = s; m.castShadow = true; w.add(m); add(new THREE.CylinderGeometry(0.18, 0.25, 11.5, 8), red, w, s * 5.6, 0.05, -1.2).rotation.z = Math.PI / 2; return { w, s }; });
  // fire: additive puffs streaming from the mouth
  const N = 60, fmat = new THREE.SpriteMaterial({ map: SOFT(), color: '#ff8a1e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const fire = []; for (let i = 0; i < N; i++) { const sp = new THREE.Sprite(fmat.clone()); sp.visible = false; g.add(sp); fire.push(sp); }
  const r = rng(5), seeds = fire.map(() => [r(), r(), r()]);
  g.userData.flap = (t, k = 1) => { wings.forEach(({ w, s }) => { w.rotation.z = s * Math.sin(t * 5) * 0.55 * k; }); tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 2 - i * 0.5) * 0.12; }); neck.forEach((s, i) => { s.rotation.x = 0.05 * Math.sin(t * 2 + i); }); };
  g.userData.breathe = (t, k, scene) => { jaw.rotation.x = 0.5 * k; head.updateMatrixWorld(true); const mouth = head.localToWorld(v3(0, -0.3, 2.8)); const dir = head.localToWorld(v3(0, -0.3, 6)).sub(mouth).normalize();
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    fire.forEach((sp, i) => { const [a, b, c] = seeds[i]; const u = ((t * 1.6 + a) % 1); sp.visible = k > 0.05; if (!sp.visible) return; const d = u * 22; const p = mouth.clone().addScaledVector(dir, d).add(v3((b - 0.5) * u * 5, (c - 0.5) * u * 4, (a - 0.5) * u * 5)); sp.position.copy(p.applyMatrix4(inv)); const s = (1 + u * 6) / g.scale.x; sp.scale.set(s, s, 1); sp.material.color.set(u < 0.25 ? '#fff2b0' : u < 0.6 ? '#ff9a2a' : '#c83a10'); sp.material.opacity = k * (1 - u) * 0.9; }); };
  g.userData.head = head; return g;
}

// ---------- a pigeon ----------
export function makePigeon(seed = 1) {
  const g = new THREE.Group(), r = rng(seed), grey = std(['#8e939c', '#9aa0a8', '#7f858e'][seed % 3], 0.7), dark = std('#4a4f57', 0.7), neck = std('#4f8f6a', 0.35, { metalness: 0.3, emissive: '#3a1f5a', emissiveIntensity: 0.2 }), orange = std('#e8743b', 0.5);
  const body = add(new THREE.SphereGeometry(0.5, 16, 12), grey, g, 0, 0.75, 0); body.scale.set(0.9, 0.85, 1.35);
  add(new THREE.SphereGeometry(0.34, 14, 10), neck, g, 0, 1.15, 0.38).scale.set(1, 1, 0.9);
  const head = new THREE.Group(); head.position.set(0, 1.45, 0.5); g.add(head); add(new THREE.SphereGeometry(0.27, 14, 10), dark, head, 0, 0, 0);
  add(new THREE.ConeGeometry(0.07, 0.25, 8), std('#3a3a3a', 0.5), head, 0, -0.03, 0.32).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.07, 8, 6), std('#ff7a1a', 0.3), head, s * 0.18, 0.07, 0.15); add(new THREE.SphereGeometry(0.035, 6, 5), std('#111', 0.3), head, s * 0.22, 0.08, 0.18); }
  for (const s of [-1, 1]) { const w = add(new THREE.SphereGeometry(0.42, 12, 8), dark, g, s * 0.36, 0.82, -0.1); w.scale.set(0.3, 0.6, 1.2); add(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), orange, g, s * 0.15, 0.2, 0.05); }
  const tail = add(RB(0.5, 0.1, 0.6, 0.04), dark, g, 0, 0.7, -0.75); tail.rotation.x = 0.35;
  g.userData.head = head; g.userData.bob = (t) => { head.position.z = 0.5 + 0.08 * Math.sin(t * 6 + seed); head.rotation.x = 0.15 * Math.sin(t * 3 + seed); };
  return g;
}

// a speech bubble sprite with a line of text
export function makeBubble(text, w = 6) {
  const fs = 44, pad = 28; const tmp = document.createElement('canvas').getContext('2d'); tmp.font = `bold ${fs}px Inter, sans-serif`; const tw = Math.min(900, tmp.measureText(text).width);
  const W = Math.ceil(tw + pad * 2), H = fs + pad * 2 + 30;
  const tex = ctex(W, H, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; const r = 30, h = H - 30;
    g.beginPath(); g.moveTo(r, 3); g.lineTo(W - r, 3); g.quadraticCurveTo(W - 3, 3, W - 3, r); g.lineTo(W - 3, h - r); g.quadraticCurveTo(W - 3, h, W - r, h); g.lineTo(W * 0.32, h); g.lineTo(W * 0.2, H - 3); g.lineTo(W * 0.22, h); g.lineTo(r, h); g.quadraticCurveTo(3, h, 3, h - r); g.lineTo(3, r); g.quadraticCurveTo(3, 3, r, 3); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1b1b1b'; g.font = `bold ${fs}px Inter, sans-serif`; g.textBaseline = 'middle'; g.fillText(text, pad, (H - 30) / 2 + 2); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#d4d4d4', transparent: true, depthWrite: false, toneMapped: false, fog: false })); sp.scale.set(w, w * H / W, 1); sp.center.set(0.2, 0); return sp;
}

// a book with a cover (for the giant)
export function makeBook(title = 'QUANTUM PHYSICS') { const g = new THREE.Group(); const cover = ctex(256, 340, (c, w, h) => { c.fillStyle = '#1d3b6e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0b54a'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#e0b54a'; c.font = 'bold 40px Inter, sans-serif'; c.textAlign = 'center'; title.split(' ').forEach((l, i) => c.fillText(l, w / 2, 130 + i * 52)); c.font = '28px Inter'; c.fillText('vol. 9', w / 2, 280); });
  add(RB(1.6, 2.1, 0.35, 0.04), std('#1d3b6e', 0.6), g, 0, 0, 0); add(RB(1.5, 2.0, 0.3, 0.02), std('#f3ecd8', 0.8), g, 0.04, 0, 0); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.05), new THREE.MeshStandardMaterial({ map: cover, roughness: 0.6 })); f.position.z = 0.18; g.add(f); return g; }
