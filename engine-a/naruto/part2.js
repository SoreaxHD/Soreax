// Episode 8 (Ouroboros, part 2): the props of the king's secret. LoopKid's aviator cap as a prop with a golden eye under
// its left goggle lens, golden portals, the stone mural of the serpent and the crowned creature, six black wings, and
// glowing cracks for the king's skin. Cave layout as in world.js: plaza r 26 at the origin, the gap in the houses at +z.
import { THREE, rng, clamp } from './lib.js';
import { canvasTex } from './refund.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, rough = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
const keep = (m) => { m.userData.keep = true; return m; };
const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

// ---------- the aviator cap as a prop (block-head units: 1.32 wide, origin at the neck), with the golden eye ----------
export function makeCapProp() {
  const g = new THREE.Group(), lime = std('#7cc520', 0.7), flapM = std('#2f6e25', 0.8), strap = std('#7a4a22', 0.7);
  const lensM = keep(std('#ffa21a', 0.25, { emissive: '#7a3d00', emissiveIntensity: 0.25 }));
  const dome = add(new THREE.SphereGeometry(0.84, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lime, g, 0, 1.12, -0.02); dome.scale.set(1, 0.88, 0.96);
  const inner = add(new THREE.SphereGeometry(0.8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#1c3a12', 0.9, { side: THREE.BackSide }), g, 0, 1.12, -0.02); inner.scale.set(1, 0.86, 0.94);
  add(new RoundedBoxGeometry(1.66, 0.2, 1.56, 3, 0.09), lime, g, 0, 1.13, -0.02);
  for (const sx of [-1, 1]) add(new RoundedBoxGeometry(0.26, 0.95, 0.72, 4, 0.12), flapM, g, sx * 0.8, 0.66, 0.02);
  const band = add(new THREE.TorusGeometry(0.8, 0.055, 8, 48), strap, g, 0, 1.34, -0.02); band.rotation.x = Math.PI / 2; band.scale.set(1, 0.95, 1);
  // the goggles; the left one (x < 0) hides the eye: its lens swings up on a hinge at its top
  const eyeG = new THREE.Group(); let hinge = null;
  for (const sx of [-1, 1]) { const gg = new THREE.Group(); gg.position.set(sx * 0.31, 1.42, 0.7); gg.rotation.set(-0.5, sx * 0.3, 0); g.add(gg);
    add(new THREE.TorusGeometry(0.23, 0.065, 10, 24), strap, gg);
    const h = new THREE.Group(); h.position.set(0, 0.23, 0.02); gg.add(h); const l = add(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 24), lensM, h, 0, -0.23, 0); l.rotation.x = Math.PI / 2;
    if (sx < 0) { hinge = h; gg.add(eyeG); } }
  // the golden eye: a gold ball with a slit pupil and two lids
  const gold = keep(std('#ffcc33', 0.25, { metalness: 0.3, emissive: '#ffb000', emissiveIntensity: 0.6 }));
  const ball = add(new THREE.SphereGeometry(0.2, 24, 16), gold, eyeG, 0, 0, -0.04);
  const pupil = add(new THREE.SphereGeometry(0.2, 16, 12), keep(std('#0d0a05', 0.3)), eyeG, 0, 0, 0.02); pupil.scale.set(0.18, 0.8, 0.72);
  const lidM = std('#5a3a1a', 0.6), lids = [];
  for (const up of [1, -1]) { const lid = add(new THREE.SphereGeometry(0.215, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, eyeG, 0, 0, -0.04); lid.rotation.x = up > 0 ? 0 : Math.PI; lids.push(lid); }
  const glowL = new THREE.PointLight('#ffc040', 0, 6, 2); glowL.position.set(-0.31, 1.42, 1.2); g.add(glowL);
  // open: 0 lens closed .. 1 lens up; blink: 0 eye open .. 1 shut; look: pupil x offset
  g.userData.set = ({ open = 0, blink = 0, look = 0, glow = 1 } = {}) => {
    hinge.rotation.x = -open * 2.2; eyeG.visible = open > 0.02;
    // lids are hemispheres: open = tucked behind the ball (cap towards -z), shut = covering the front halves
    const o = 1 - clamp(blink); lids[0].rotation.x = -(Math.PI / 2) * o; lids[1].rotation.x = Math.PI + (Math.PI / 2) * o;
    pupil.position.x = look * 0.06; gold.emissiveIntensity = 0.15 + 0.3 * glow * open; glowL.intensity = 0.5 * glow * open; };
  g.userData.set();
  return g;
}

// ---------- a golden portal: ring, swirling disc, light. tick(t, k) with k 0 closed .. 1 open ----------
function swirlTex() { return canvasTex(512, 512, (c, w, h) => { const cx = w / 2, cy = h / 2; const gr = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.35, 'rgba(255,200,80,0.9)'); gr.addColorStop(0.8, 'rgba(200,110,20,0.55)'); gr.addColorStop(1, 'rgba(120,50,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; for (let k = 0; k < 7; k++) { c.strokeStyle = `rgba(255,${235 - k * 10},${150 - k * 12},0.75)`; c.lineWidth = 10 - k; c.beginPath(); for (let i = 0; i < 160; i++) { const u = i / 160, a = u * 9 + k * Math.PI * 2 / 7, r = u * w * 0.48; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.stroke(); } }); }
let SWIRL = null;
export function makePortal(R = 4, seed = 1) {
  const g = new THREE.Group(), r = rng(seed); SWIRL = SWIRL || swirlTex();
  const ringM = keep(std('#ffcf4a', 0.3, { metalness: 0.4, emissive: '#ffb020', emissiveIntensity: 0.9 }));
  const ring = add(new THREE.TorusGeometry(R, R * 0.07, 12, 72), ringM, g); ring.castShadow = false;
  const runes = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const m = add(new THREE.OctahedronGeometry(R * 0.06, 0), ringM, g, Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12, 0); m.castShadow = false; runes.push(m); }
  const discM = new THREE.MeshBasicMaterial({ map: SWIRL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.98, 64), discM); g.add(disc); const disc2 = new THREE.Mesh(new THREE.CircleGeometry(R * 0.98, 64), discM.clone()); disc2.position.z = 0.05; g.add(disc2);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(R * 1.9, 48), new THREE.MeshBasicMaterial({ map: SWIRL, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.z = -0.1; g.add(halo);
  const light = new THREE.PointLight('#ffb84a', 0, R * 9, 1.6); light.position.z = R * 0.6; g.add(light);
  const ph = r() * 6, bright = R > 6 ? 0.45 : 1;
  g.userData.tick = (t, k = 1) => { const s = Math.max(0.001, k < 1 ? 1 - Math.pow(1 - k, 3) : 1 + 0.02 * Math.sin(t * 3 + ph)); g.scale.setScalar(s); disc.rotation.z = -t * 1.6 - ph; disc2.rotation.z = t * 1.1 + ph; halo.rotation.z = t * 0.4;
    discM.opacity = 0.42 * bright * clamp(k * 1.4); disc2.material.opacity = clamp(k) * 0.18 * bright; halo.material.opacity = 0.07 * bright * clamp(k); light.intensity = 45 * clamp(k) * (R / 4) * bright; ringM.emissiveIntensity = 0.8 + 0.25 * Math.sin(t * 5 + ph);
    runes.forEach((m, i) => { m.rotation.y = t * 2 + i; }); g.visible = k > 0.001; };
  g.userData.tick(0, 0);
  return g;
}

// ---------- the stone mural: a relief of Ouroboros ringed around the little people, facing a crowned winged creature ----------
function muralTex(bump) { return canvasTex(2048, 1216, (c, w, h) => {
  const r = rng(5); c.fillStyle = bump ? '#808080' : '#9b9184'; c.fillRect(0, 0, w, h);
  if (!bump) for (let i = 0; i < 4000; i++) { const v = 120 + r() * 60; c.fillStyle = `rgba(${v},${v - 8},${v - 20},0.25)`; c.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 8); }
  // carve: draw a shape twice, shadow down-right and light up-left, then the face
  const carve = (draw, face) => { c.save(); c.translate(6, 6); c.fillStyle = c.strokeStyle = bump ? '#3a3a3a' : 'rgba(40,32,26,0.75)'; draw(); c.restore(); c.save(); c.translate(-4, -4); c.fillStyle = c.strokeStyle = bump ? '#d0d0d0' : 'rgba(235,225,205,0.7)'; draw(); c.restore(); c.fillStyle = c.strokeStyle = bump ? '#a8a8a8' : face; draw(); };
  // frame
  c.lineWidth = 26; carve(() => c.strokeRect(40, 40, w - 80, h - 80), '#b3a896');
  // Ouroboros ring on the left, eating its tail, around a crowd of little people
  const cx = 720, cy = 640, R = 400;
  carve(() => { c.lineWidth = 92; c.beginPath(); c.arc(cx, cy, R, 0.35, Math.PI * 2 - 0.05); c.stroke(); }, '#7f9a6a');
  carve(() => { c.beginPath(); c.moveTo(cx + R * Math.cos(-0.05) - 40, cy + R * Math.sin(-0.05) - 90); c.lineTo(cx + R + 150, cy - 20); c.lineTo(cx + R * Math.cos(0.35) + 30, cy + R * Math.sin(0.35) + 40); c.closePath(); c.fill(); }, '#7f9a6a');
  if (!bump) { c.fillStyle = '#e8c24a'; c.beginPath(); c.arc(cx + R + 60, cy - 30, 16, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1a1a1a'; c.fillRect(cx + R + 57, cy - 44, 6, 28); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 270, x = cx + Math.cos(a) * d, y = cy + 40 + Math.sin(a) * d * 0.8; carve(() => { c.beginPath(); c.arc(x, y - 46, 20, 0, Math.PI * 2); c.fill(); c.fillRect(x - 18, y - 24, 36, 46); c.fillRect(x - 16, y + 22, 13, 34); c.fillRect(x + 3, y + 22, 13, 34); }, '#c8b9a0'); }
  // the crowned creature on the right: tall body, six wings, a crown, reaching claws
  const kx = 1560, ky = 700;
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) carve(() => { c.beginPath(); c.moveTo(kx + sd * 40, ky - 180 + i * 70); for (let f = 0; f <= 6; f++) { const a = (-0.9 + i * 0.55) + f * 0.12; c.lineTo(kx + sd * (60 + Math.cos(a) * (300 - i * 50)), ky - 180 + i * 70 + Math.sin(a) * (300 - i * 50) * 0.7 - 120 + f * 6); } c.lineTo(kx + sd * 40, ky - 120 + i * 70); c.closePath(); c.fill(); }, '#4a4248');
  carve(() => { c.beginPath(); c.moveTo(kx - 70, ky + 380); c.lineTo(kx - 55, ky - 160); c.lineTo(kx + 55, ky - 160); c.lineTo(kx + 70, ky + 380); c.closePath(); c.fill(); c.beginPath(); c.arc(kx, ky - 230, 66, 0, Math.PI * 2); c.fill(); }, '#5e5560');
  carve(() => { c.beginPath(); c.moveTo(kx - 70, ky - 280); for (let i = 0; i <= 5; i++) { c.lineTo(kx - 70 + i * 28, ky - 280 - (i % 2 ? 0 : 70)); } c.lineTo(kx + 70, ky - 280); c.closePath(); c.fill(); }, '#d4a83a');
  carve(() => { c.lineWidth = 22; c.beginPath(); c.moveTo(kx - 55, ky - 100); c.lineTo(kx - 220, ky + 10); c.lineTo(kx - 260, ky - 20); c.stroke(); }, '#5e5560');
  if (!bump) { c.fillStyle = '#ff5a2a'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(kx + sx * 24, ky - 236, 10, 0, Math.PI * 2); c.fill(); } }
  // little people bowing at its feet (the ones it rules)
  for (let i = 0; i < 6; i++) { const x = kx - 260 + i * 104, y = ky + 400; carve(() => { c.beginPath(); c.arc(x + 20, y - 18, 16, 0, Math.PI * 2); c.fill(); c.fillRect(x - 24, y - 14, 44, 26); }, '#b8a990'); }
  // cracks and wear
  c.strokeStyle = bump ? '#4a4a4a' : 'rgba(50,40,32,0.6)'; c.lineWidth = 3; for (let k = 0; k < 14; k++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 80; y += r() * 50; c.lineTo(x, y); } c.stroke(); }
}); }
export function makeMural(w = 36, h = 21.4) {
  const g = new THREE.Group(); const stone = std('#8a8072', 0.95);
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', 0.92, { map: muralTex(false), bumpMap: muralTex(true), bumpScale: 6 })); slab.position.set(0, h / 2 + 2.2, 0.62); slab.receiveShadow = true; g.add(slab);
  add(new RoundedBoxGeometry(w + 2.4, h + 2.6, 1.2, 3, 0.3), stone, g, 0, h / 2 + 2.2, 0);
  add(new RoundedBoxGeometry(w + 6, 2.2, 4, 3, 0.3), stone, g, 0, 1.1, 0.8);
  for (const sx of [-1, 1]) { add(new THREE.CylinderGeometry(1.1, 1.3, h + 4, 12), stone, g, sx * (w / 2 + 2.4), (h + 4) / 2, 0.6); }
  return g;
}

// ---------- six black wings on the king's back. set(k): 0 folded away .. 1 spread ----------
export function makeWings(span = 7.5) {
  const g = new THREE.Group(); const fm = keep(std('#060508', 0.95, { metalness: 0, emissive: '#10051c', emissiveIntensity: 0.25, envMapIntensity: 0.15 })), bm = keep(std('#09080b', 0.95, { envMapIntensity: 0.15 }));
  const wings = [];
  for (const [lvl, up, len] of [[0, 0.75, 1], [1, 0.12, 1.12], [2, -0.45, 0.85]]) for (const sd of [-1, 1]) {
    const root = new THREE.Group(); root.position.set(sd * 0.45, 4.0 - lvl * 0.45, -0.75); g.add(root);
    const arm = new THREE.Group(); root.add(arm);
    const L = span * len; add(new RoundedBoxGeometry(L, 0.32, 0.3, 2, 0.12), bm, arm, sd * L / 2, 0, 0);
    for (let f = 0; f < 9; f++) { const u = f / 8, fl = L * (0.45 + 0.55 * (1 - Math.abs(u - 0.75))) ; const fe = new THREE.Group(); fe.position.set(sd * (0.3 + u * L), 0, 0); arm.add(fe);
      const m = add(new RoundedBoxGeometry(0.62, fl, 0.12, 2, 0.06), fm, fe, 0, -fl / 2, 0); m.castShadow = true; fe.rotation.z = sd * (0.15 + u * 0.75); }
    wings.push({ root, arm, sd, up, lvl }); }
  g.userData.set = (k, t = 0) => { k = clamp(k); g.visible = k > 0.01; for (const w of wings) { const kk = clamp(k * 1.25 - w.lvl * 0.12); w.root.scale.setScalar(Math.max(0.01, kk));
    w.arm.rotation.set(0, w.sd * (1.3 * (1 - kk) + 0.35) , w.sd * w.up * kk + w.sd * (1 - kk) * -1.2); w.arm.rotation.z += Math.sin(t * 2.2 + w.lvl) * 0.05 * kk * w.sd; } };
  g.userData.set(0);
  return g;
}

// ---------- glowing cracks (transparent canvas): put on the face and the chest of the king ----------
let CRACK = null;
export function crackTex() { return CRACK || (CRACK = canvasTex(512, 512, (c, w, h) => { const r = rng(12); c.clearRect(0, 0, w, h);
  let r2 = r; const branch = (x, y, a, len, wd) => { const r = r2; if (wd < 1 || len < 8) return; c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); let px = x, py = y; for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; c.lineTo(px, py); } c.stroke(); if (r() < 0.8) branch(px, py, a + (r() - 0.5) * 1.6, len * 0.62, wd * 0.62); if (r() < 0.6) branch(px, py, a - (r() - 0.5) * 1.6, len * 0.55, wd * 0.55); };
  for (const [glow, col] of [[18, 'rgba(255,140,30,0.35)'], [7, 'rgba(255,200,80,0.95)'], [2.5, 'rgba(255,250,220,1)']]) { c.strokeStyle = col; c.lineCap = 'round'; r2 = rng(12); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3; branch(w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30, a, 190, glow); } }
})); }
export function makeCracks(w, h) { const m = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6 }); m.userData.keep = true; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
