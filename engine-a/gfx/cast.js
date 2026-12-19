// gfx: a varied side cast on the LoopKid model, and poses that look natural (elbows, knees, weight shift, gestures).
// person({...}) = makeChar with a model style plus: own drawn face (faces.js, optional beard), height and build, hats,
// headphones, backpack, extra hairstyles (ponytail, bun, afro), a print on the shirt, a skirt, and props in the hands.
import { THREE, makeChar } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GEAR = ['Cap', 'Goggle', 'Katana', 'Hair'];
const mat = (color, rough = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const RB = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, r);
const put = (geo, m, parent, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// clothes split by body part: top = torso, sleeve = upper arms, fore = forearms ('SKIN' = short sleeves),
// inner = the model's shirt material (collar AND sleeve cuffs: keep it close to the top colour)
function outfit({ top, sleeve = top, fore = 'SKIN', inner = top, legs, shoes }) {
  return { hide: GEAR, face: true, colors: { LK_Suit_Black: top, LK_Shirt_White: inner, LK_Shoe_White: shoes }, parts: { torso: top, upperArms: sleeve, forearms: fore, hands: 'SKIN', legs, feet: shoes } };
}

// ---------- prints on the shirt front (chestSlot, follows the upper torso) ----------
// print: 'stripes' | 'star' | 'heart' | 'bolt' | 'smile' | 'plaid' | 'hoodie' | 'number:7' | 'text:TOWN'
function printTex(kind, accent, base) {
  return tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = accent; g.strokeStyle = accent; g.lineJoin = g.lineCap = 'round';
    const [k, arg] = kind.split(':');
    if (k === 'stripes') for (let y = 18; y < h; y += 52) g.fillRect(0, y, w, 22);
    if (k === 'plaid') { g.globalAlpha = 0.45; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 22, h); for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 22); g.globalAlpha = 0.7; g.fillStyle = '#1a1a1a'; for (let x = 30; x < w; x += 64) g.fillRect(x, 0, 4, h); for (let y = 30; y < h; y += 64) g.fillRect(0, y, w, 4); }
    if (k === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 30 : 72; g.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r); } g.closePath(); g.fill(); }
    if (k === 'heart') { g.beginPath(); g.moveTo(128, 186); g.bezierCurveTo(30, 120, 70, 40, 128, 88); g.bezierCurveTo(186, 40, 226, 120, 128, 186); g.fill(); }
    if (k === 'bolt') { g.beginPath(); [[142, 40], [84, 136], [124, 136], [106, 214], [176, 104], [134, 104], [160, 40]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); }
    if (k === 'smile') { g.beginPath(); g.arc(128, 124, 70, 0, 7); g.fill(); g.fillStyle = base; for (const x of [104, 152]) { g.beginPath(); g.ellipse(x, 106, 9, 15, 0, 0, 7); g.fill(); } g.strokeStyle = base; g.lineWidth = 11; g.beginPath(); g.arc(128, 128, 40, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    if (k === 'number' || k === 'text') { g.font = `900 ${k === 'number' ? 150 : 74}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(arg, 128, 128); }
    if (k === 'hoodie') { g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.roundRect(46, 150, 164, 80, 18); g.fill(); g.fillStyle = accent; g.fillRect(126, 0, 4, 150); for (const x of [98, 158]) { g.fillRect(x, 0, 6, 70); g.beginPath(); g.arc(x + 3, 74, 6, 0, 7); g.fill(); } }
  });
}
function addPrint(ch, kind, accent, base) {
  const [sx, sy] = ch.chestSlot.userData.size || [1, 1]; const full = /^(stripes|plaid|hoodie)/.test(kind);
  const m = new THREE.MeshStandardMaterial({ map: printTex(kind, accent, base), transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(sx * (full ? 0.9 : 0.62), sy * (full ? 0.86 : 0.62)), m); p.position.set(0, full ? 0 : sy * 0.06, 0.03); p.renderOrder = 1; ch.chestSlot.add(p); return p;
}

// ---------- props for the hands (hand slot: at rest the arm hangs down, the hand points -y) ----------
export const PROPS = {
  phone: () => { const g = new THREE.Group(); put(RB(0.34, 0.66, 0.06, 0.04), mat('#1c1c1c', 0.3), g, 0, -0.42, 0.12); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.58), new THREE.MeshBasicMaterial({ color: '#9fd0ff', toneMapped: false })); s.position.set(0, -0.42, 0.155); g.add(s); g.rotation.y = 0; return g; },
  cup: () => { const g = new THREE.Group(), c = new THREE.Group(); c.rotation.x = Math.PI / 2 * 0.9; c.position.set(0, -0.4, 0.1); g.add(c); put(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 18), mat('#f4efe6', 0.6), c, 0, 0, 0); put(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 18), mat('#8d5a35', 0.8), c, 0, 0.02, 0); put(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 18), mat('#ffffff', 0.5), c, 0, 0.28, 0); return g; },
  bag: () => { const g = new THREE.Group(); put(RB(0.9, 0.9, 0.4, 0.06), mat('#d7b98e', 0.85), g, 0, -0.95, 0); const h = put(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), mat('#a88a5e', 0.8), g, 0, -0.5, 0); h.rotation.z = Math.PI; return g; },
  paper: () => { const g = new THREE.Group(), p = new THREE.Group(); p.position.set(-0.3, -0.55, 0.32); g.add(p); const t = tex(128, 160, (x, w, h) => { x.fillStyle = '#efeae0'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.fillRect(10, 10, w - 20, 20); x.fillStyle = '#888'; for (let y = 40; y < h - 10; y += 9) x.fillRect(10 + (y % 3) * 2, y, w - 24 - (y % 5) * 6, 4); x.fillStyle = '#666'; x.fillRect(70, 44, 48, 40); });
    const pm = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }); const a = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), pm); a.rotation.x = -Math.PI / 2; a.castShadow = true; p.add(a); return g; },
};
export function hold(ch, hand, kind) { const p = PROPS[kind](); (hand === 'L' ? ch.handL : ch.handR).add(p); return p; }

export function person(o) {
  const ch = makeChar({ ...o, hairStyle: ['ponytail', 'bun'].includes(o.hairStyle) ? 'short' : o.hairStyle === 'afro' ? 'curly' : o.hairStyle, model: outfit(o.clothes), expr: o.expr || 'neutral', scale: o.h || 1 });
  ch.FS = '#p' + (o.face ?? 1) + (o.beard ? `-b${o.beard}-${(o.beardColor || o.hair || '#3b2414').slice(1)}` : '');
  if (o.wide) ch.root.scale.x *= o.wide; // build: broader or slimmer
  const donor = ch.headSlot.children[0] || null; // the block hair makeChar put on the head
  const hm = mat(o.hair || '#3b2414', 0.62), hg = new THREE.Group(); ch.headSlot.add(hg);
  if (o.hairStyle === 'ponytail') { const p = put(new THREE.CapsuleGeometry(0.22, 0.7, 6, 12), hm, hg, 0, 0.75, -0.86); p.rotation.x = 0.45; put(new THREE.TorusGeometry(0.17, 0.06, 6, 14), mat(o.tie || '#e53935', 0.5), hg, 0, 1.12, -0.74).rotation.x = Math.PI / 2 + 0.45; }
  if (o.hairStyle === 'bun') { put(new THREE.SphereGeometry(0.36, 18, 14), hm, hg, 0, 1.45, -0.32); }
  if (o.hairStyle === 'afro') { hideHair(donor, -1); const a = put(new THREE.SphereGeometry(0.86, 24, 18), hm, hg, 0, 1.3, -0.26); a.scale.set(1.08, 0.8, 0.96); }
  if (o.hat === 'beanie') { const m = mat(o.hatColor || '#c62828', 0.9); const g = new THREE.Group(); ch.headSlot.add(g); put(RB(1.48, 0.66, 1.42, 0.28), m, g, 0, 1.2, -0.02); put(RB(1.52, 0.22, 1.46, 0.09), mat('#f2f2f2', 0.9), g, 0, 0.92, -0.02); const pom = put(new THREE.SphereGeometry(0.2, 14, 10), mat('#f2f2f2', 0.95), g, 0, 1.58, -0.05); pom.scale.y = 0.9; hideHair(donor, 0.85); }
  if (o.hat === 'cap') { const m = mat(o.hatColor || '#1565c0', 0.6); const g = new THREE.Group(); ch.headSlot.add(g); put(RB(1.46, 0.48, 1.42, 0.22), m, g, 0, 1.2, -0.02); const brim = put(RB(1.1, 0.07, 0.7, 0.03), m, g, 0, 0.98, o.backwards ? -0.9 : 0.86); brim.rotation.x = o.backwards ? -0.12 : 0.12; hideHair(donor, 0.85); }
  if (o.headphones) { const m = mat('#222', 0.4), g = new THREE.Group(); ch.headSlot.add(g); const band = put(new THREE.TorusGeometry(0.86, 0.08, 8, 28, Math.PI), m, g, 0, 0.74, 0); band.scale.y = 0.98; for (const x of [-0.84, 0.84]) put(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 18), mat(o.phonesColor || '#e53935', 0.5), g, x, 0.66, 0).rotation.z = Math.PI / 2; }
  if (o.backpack) { const m = mat(o.backpack, 0.8), g = new THREE.Group(); ch.torsoSlot.add(g); put(RB(1.5, 1.7, 0.6, 0.18), m, g, 0, 3.0, -0.8); put(RB(1.1, 0.6, 0.25, 0.1), mat('#3a3a3a', 0.8), g, 0, 2.55, -1.12); for (const x of [-0.6, 0.6]) put(RB(0.18, 1.8, 0.1, 0.04), mat('#2b2b2b', 0.8), g, x, 3.1, 0.52); }
  if (o.skirt) { const s = put(new THREE.CylinderGeometry(1.08, 1.5, 1.35, 28, 1, true), new THREE.MeshStandardMaterial({ color: o.skirt, roughness: 0.75, side: THREE.DoubleSide }), ch.torsoSlot, 0, 1.45, 0); s.scale.z = 0.62; }
  if (o.print) addPrint(ch, o.print, o.printColor || '#ffffff', o.clothes.top);
  if (o.holdR) hold(ch, 'R', o.holdR); if (o.holdL) hold(ch, 'L', o.holdL);
  ch.look = o;
  return ch;
}
// hide the block hair above y (in head space) under hats; y = -1 hides all of it
function hideHair(donor, y) { if (donor) donor.traverse((m) => { if (m.isMesh && m.position.y > y) m.visible = false; }); }

// ---------- poses (call after ch.pose(), before life) ----------
const S = Math.sin;
// standing: weight on one leg, soft elbows, a slow sway; k = seed phase
export function stand(ch, t, k = 0, style = 'relaxed') {
  const sw = S(t * 0.9 + k) * 0.5 + 0.5;
  ch.body.rotation.z = (k % 2 ? 1 : -1) * 0.035 + S(t * 0.9 + k) * 0.01;
  ch.legL.rotation.z = -0.04; ch.legR.rotation.z = 0.04; ch.legL.rotation.x = (k % 2 ? 0.08 : -0.02); ch.shinL.rotation.x = k % 2 ? 0.16 : 0;
  ch.foreL.rotation.x = ch.foreR.rotation.x = -0.18 - sw * 0.04;
  if (style === 'phone') { ch.armR.rotation.set(-0.3, 0, 0.1); ch.foreR.rotation.set(-1.45, 0.25, 0); ch.head.rotation.x = 0.38; }
  if (style === 'cup') { ch.armR.rotation.set(-0.25 - sw * 0.05, 0, 0.12); ch.foreR.rotation.set(-1.25, 0.2, 0); }
  if (style === 'paper') { for (const [a, f, s] of [[ch.armL, ch.foreL, -1], [ch.armR, ch.foreR, 1]]) { a.rotation.set(-0.35, 0, s * 0.25); f.rotation.set(-1.15, s * -0.35, 0); } ch.head.rotation.x = 0.3; }
  if (style === 'pockets') { ch.armL.rotation.set(0.12, 0, -0.08); ch.armR.rotation.set(0.12, 0, 0.08); ch.foreL.rotation.x = ch.foreR.rotation.x = -0.35; }
}
// talking: both hands move with the words (open palms, forearms turning), head nods, a little shoulder
export function talk(ch, t, k = 0, amt = 1) {
  const a = S(t * 3.1 + k), b = S(t * 2.3 + k * 2), c = S(t * 4.7 + k);
  ch.armR.rotation.x = -0.35 - (a * 0.5 + 0.5) * 0.3 * amt; ch.armR.rotation.z = 0.12 + (b * 0.5 + 0.5) * 0.08 * amt; ch.foreR.rotation.x = -0.95 - b * 0.22 * amt; ch.foreR.rotation.y = -0.4 * amt + c * 0.15 * amt;
  ch.armL.rotation.x = -0.2 - (b * 0.5 + 0.5) * 0.22 * amt; ch.armL.rotation.z = -0.1; ch.foreL.rotation.x = -0.55 - a * 0.15 * amt; ch.foreL.rotation.y = 0.3 * amt;
  ch.head.rotation.x += S(t * 4.2 + k) * 0.05 * amt; ch.head.rotation.z += b * 0.04 * amt; ch.chest.rotation.y = a * 0.06 * amt;
}
export function wave(ch, t, amt = 1) { ch.armR.rotation.set(-2.5 * amt, 0, 0.35 * amt); ch.foreR.rotation.set(-0.5 * amt, 0, S(t * 9) * 0.45 * amt); }
export function shrug(ch, u = 1) { for (const [a, f, s] of [[ch.armL, ch.foreL, -1], [ch.armR, ch.foreR, 1]]) { a.rotation.set(-0.2 * u, 0, s * 0.35 * u); f.rotation.set(-1.1 * u, s * -0.6 * u, 0); } ch.head.rotation.z += 0.12 * u; ch.body.position.y += 0.06 * u; }
// walking with knees and elbows; speed in cycles of the sine, amp = stride
export function walk2(ch, t, amp = 0.55, speed = 7.5, ph = 0, carry = false) {
  const s = S(t * speed + ph), c = Math.cos(t * speed + ph);
  ch.legL.rotation.x = s * amp; ch.legR.rotation.x = -s * amp;
  ch.shinL.rotation.x = Math.max(0, -c) * amp * 1.4 + 0.05; ch.shinR.rotation.x = Math.max(0, c) * amp * 1.4 + 0.05;
  ch.armL.rotation.x = -s * amp * 0.7; ch.armR.rotation.x = carry ? s * amp * 0.25 : s * amp * 0.7; ch.armL.rotation.z = -0.07; ch.armR.rotation.z = 0.07;
  ch.foreL.rotation.x = -0.35 - Math.max(0, -s) * 0.4; ch.foreR.rotation.x = carry ? -0.1 : -0.35 - Math.max(0, s) * 0.4;
  ch.body.position.y = (1 - Math.abs(c)) * 0.1; ch.body.rotation.z = c * 0.025; ch.chest.rotation.y = -s * 0.08; ch.head.rotation.y = s * 0.04;
}
// turn the head (and a bit of the chest) towards a world point
export function lookAt(ch, p, amt = 1) {
  const r = ch.root, dx = p.x - r.position.x, dz = p.z - r.position.z;
  let a = Math.atan2(dx, dz) - r.rotation.y; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  a = Math.max(-1.3, Math.min(1.3, a)) * amt; ch.head.rotation.y = a * 0.65; ch.chest.rotation.y += a * 0.3;
  const dy = p.y - (r.position.y + 4.6 * r.scale.y), d = Math.hypot(dx, dz); ch.head.rotation.x = -Math.atan2(dy, d) * 0.6 * amt;
}
