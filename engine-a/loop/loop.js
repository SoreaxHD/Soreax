// Episode 4 (Return by Death / the 7:12 loop): props and sets.
// Canal set: the canal runs along z, water at y=0, quay walls at x=±8 with the streets on top (y=3).
// The footbridge spans x -8..8 at z=0; its middle SECTION (x -3..5) is the part that folds and rolls into the water.
// The fair is on the east bank (x>8): ribbon stall south of the bridge end, ticket booth north of it (flat roof at y≈5.9).
import { THREE, rng, box, plane, lam, woodTex, concreteTex, wallpaperTex, buildRoom, makeBed, makeNightstand, makeCurtains, makeRoundTree, makeStreetLamp, makeBench, makeFlowers, makeBalloon, makeAwning } from './lib.js';
import { mesh, makeWater, stoneTex, makeTent, makeFerrisWheel, makeStringBulbs, makeTudor, randomPerson, skySphere, SKY_DAY } from './lib2.js';
import { cobbleTex } from './sword.js';

const std = (color, rough = 0.6, metal = 0, keep = false) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); if (keep) m.userData.keep = true; return m; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const DECK = 3.6, HINGE = -3, SEC_END = 5, BOOTH = [12.2, -5.2], STALL = [11.6, 5.4], ROOF = 6.0;

// ---------- small props ----------
export function makeCat(color = '#f0a04b', stripe = '#c76a1e') { // tabby; parts for posing: body, head, tail, legs
  const g = new THREE.Group(); const m = std(color, 0.75), s = std(stripe, 0.75), w = std('#fff3e0', 0.75), dark = std('#1b1b1b', 0.3);
  const body = new THREE.Group(); body.position.y = 0.62; g.add(body);
  mesh(new THREE.BoxGeometry(0.62, 0.55, 1.15), m, 0, 0, 0, body);
  for (const z of [-0.3, 0, 0.3]) mesh(new THREE.BoxGeometry(0.64, 0.08, 0.1), s, 0, 0.26, z, body);
  const head = new THREE.Group(); head.position.set(0, 0.32, 0.62); body.add(head);
  mesh(new THREE.BoxGeometry(0.62, 0.52, 0.5), m, 0, 0, 0, head); mesh(new THREE.BoxGeometry(0.32, 0.18, 0.12), w, 0, -0.12, 0.27, head);
  mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), std('#e57373'), 0, -0.05, 0.34, head);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.13, 0.26, 4), m, sx * 0.19, 0.36, -0.02, head); ear.rotation.y = Math.PI / 4; mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), dark, sx * 0.14, 0.05, 0.26, head); mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), std('#ffffff'), sx * 0.12, 0.08, 0.28, head); }
  const tail = new THREE.Group(); tail.position.set(0, 0.15, -0.55); body.add(tail); const tm = mesh(new THREE.BoxGeometry(0.13, 0.13, 0.75), m, 0, 0, -0.35, tail); tail.rotation.x = -0.9;
  const legs = []; for (const [x, z] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]]) { const l = new THREE.Group(); l.position.set(x, -0.22, z); body.add(l); mesh(new THREE.BoxGeometry(0.15, 0.45, 0.15), m, 0, -0.2, 0, l); mesh(new THREE.BoxGeometry(0.16, 0.08, 0.18), w, 0, -0.41, 0.01, l); legs.push(l); }
  const icing = mesh(new THREE.SphereGeometry(0.09, 10, 8), std('#ff8fc8', 0.35), 0.2, 0.43, 0.02, head); icing.scale.set(1.3, 0.6, 1); icing.visible = false;
  return { root: g, body, head, tail, legs, icing, tm };
}
export function catSit(c, t = 0) { c.body.rotation.x = -0.55; c.body.position.y = 0.72; c.head.rotation.x = 0.55; c.legs[0].rotation.x = c.legs[1].rotation.x = 0.55; c.legs[2].rotation.x = c.legs[3].rotation.x = -1.0; c.legs[2].position.y = c.legs[3].position.y = -0.05; c.tail.rotation.x = -0.2 + Math.sin(t * 2) * 0.1; c.tail.rotation.y = Math.sin(t * 1.3) * 0.4; }
export function makeCupcake(s = 1) {
  const g = new THREE.Group(); const cup = mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.36, 12), std('#5ec8ff', 0.6), 0, 0.18, 0, g);
  const f1 = mesh(new THREE.SphereGeometry(0.36, 14, 10), std('#ff8fc8', 0.35), 0, 0.42, 0, g); f1.scale.y = 0.6; const f2 = mesh(new THREE.SphereGeometry(0.24, 12, 8), std('#ffa6d4', 0.35), 0, 0.58, 0, g); f2.scale.y = 0.75;
  mesh(new THREE.SphereGeometry(0.09, 10, 8), std('#e53935', 0.2), 0, 0.76, 0, g); const r = rng(5); for (let i = 0; i < 10; i++) { const a = r() * 6.28; mesh(new THREE.BoxGeometry(0.03, 0.03, 0.08), std(['#ffeb3b', '#4caf50', '#2196f3', '#fff'][i % 4]), Math.cos(a) * 0.22, 0.52 + r() * 0.1, Math.sin(a) * 0.22, g).rotation.y = a; }
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), std('#fff7d6'), 0.05, 0.9, 0, g); const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd166' })); flame.position.set(0.05, 1.08, 0); flame.scale.y = 1.6; g.add(flame);
  g.scale.setScalar(s); return g;
}
export function makeMarble(color = '#3fa9f5', s = 0.16) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.88 }); m.userData.keep = true; const g = new THREE.Group(); mesh(new THREE.SphereGeometry(s, 18, 14), m, 0, 0, 0, g); const swirl = new THREE.Mesh(new THREE.TorusGeometry(s * 0.55, s * 0.12, 6, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })); swirl.rotation.x = 1.1; g.add(swirl); return g; }
export function makeBubble(s = 0.35) { const m = new THREE.MeshStandardMaterial({ color: '#d8f4ff', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.3, emissive: '#7fd4ff', emissiveIntensity: 0.15, depthWrite: false }); m.userData.keep = true; return mesh(new THREE.SphereGeometry(s, 16, 12), m); }
export function makePigeon() {
  const g = new THREE.Group(); const grey = std('#8d939e', 0.8), dark = std('#5c626c', 0.8), neck = std('#5aa889', 0.5, 0.3);
  const body = new THREE.Group(); body.position.y = 0.32; g.add(body);
  const b = mesh(new THREE.SphereGeometry(0.26, 14, 10), grey, 0, 0, 0, body); b.scale.set(0.85, 0.8, 1.25);
  const head = new THREE.Group(); head.position.set(0, 0.24, 0.24); body.add(head); mesh(new THREE.SphereGeometry(0.13, 12, 10), dark, 0, 0, 0, head); const n = mesh(new THREE.SphereGeometry(0.15, 12, 8), neck, 0, -0.12, -0.04, head); n.scale.set(1, 0.7, 1);
  const beak = mesh(new THREE.ConeGeometry(0.035, 0.12, 6), std('#e8c07a'), 0, -0.01, 0.16, head); beak.rotation.x = Math.PI / 2; for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.025, 6, 6), std('#ff7043', 0.3), sx * 0.08, 0.04, 0.08, head);
  const wings = []; for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 0.2, 0.05, 0); body.add(w); const wm = mesh(new THREE.BoxGeometry(0.06, 0.2, 0.5), dark, sx * 0.03, 0, -0.05, w); wm.rotation.x = 0.15; wings.push(w); }
  mesh(new THREE.BoxGeometry(0.2, 0.04, 0.3), dark, 0, 0.0, -0.38, body).rotation.x = 0.3;
  for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 5), std('#e57373'), sx * 0.08, 0.1, 0.02, g);
  return { root: g, body, head, wings };
}
export function makeRibbon(len = 3.2, w = 0.26, color = '#f4f8ff') {
  const geo = new THREE.PlaneGeometry(w, len, 1, 48); const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.85, side: THREE.DoubleSide, emissive: '#b8c4d2', emissiveIntensity: 0.55 }); m.userData.keep = true;
  const r = new THREE.Mesh(geo, m); r.castShadow = true;
  r.userData.tick = (t, ph = 0, amp = 1) => { const p = geo.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const y = base[i + 1]; const k = (y / len + 0.5); p[i] = base[i] + Math.sin(y * 2.2 + t * 5 + ph) * 0.35 * amp * k; p[i + 2] = Math.cos(y * 1.7 + t * 4 + ph) * 0.3 * amp * k; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  return r;
}
export function makeRibbons(n = 3) { // ribbons dancing in a loop above someone's head
  const g = new THREE.Group(); const rs = []; for (let i = 0; i < n; i++) { const r = makeRibbon(2.6 + i * 0.3); g.add(r); rs.push(r); }
  g.userData.tick = (t) => rs.forEach((r, i) => { const a = t * 1.8 + i * Math.PI * 2 / n; r.position.set(Math.cos(a) * 0.9, 0.9 + Math.sin(t * 3 + i) * 0.25, Math.sin(a) * 0.9); r.rotation.set(0.9, -a, 0.5); r.userData.tick(t, i * 2); });
  return g;
}
export function makeCrumbs(n = 30, spread = 0.8, seed = 4) { const g = new THREE.Group(); const r = rng(seed); const m = std('#d9a95f', 0.9), m2 = std('#b07d3a', 0.9); g.userData.c = []; for (let i = 0; i < n; i++) { const c = mesh(new THREE.BoxGeometry(0.07 + r() * 0.07, 0.05, 0.07 + r() * 0.06), i % 3 ? m : m2, (r() - 0.5) * spread * 2, 0.03, (r() - 0.5) * spread * 2, g); c.rotation.y = r() * 3; c.userData.home = c.position.clone(); g.userData.c.push(c); } return g; }
export function makeCrumbBag() { const g = new THREE.Group(); const p = std('#c8a374', 0.9); mesh(new THREE.BoxGeometry(0.5, 0.6, 0.32), p, 0, 0.3, 0, g); const top = mesh(new THREE.BoxGeometry(0.52, 0.12, 0.34), std('#b08a5c', 0.9), 0, 0.64, 0, g); top.rotation.x = 0.2; return g; }
export function makeCoin() { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), std('#f5c542', 0.25, 0.8, true)); c.castShadow = true; return c; }
export function makeBolt() { const g = new THREE.Group(); const m = std('#9aa2ab', 0.35, 0.8, true); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 6), m, 0, 0, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), m, 0, 0, -0.32, g).rotation.x = Math.PI / 2; return g; }
// a flat black cut-out of a character: the boy's shadow
export function shadowOf(ch, opacity = 0.88) { ch.root.traverse((o) => { if (o.isMesh) { const m = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity }); m.userData.keep = true; o.material = m; o.castShadow = false; } }); ch.root.scale.z *= 0.06; return ch; }
// the swap: a cyan flash and rings where someone vanishes / appears (u = 0..1 from the moment of the swap)
export function swapFX(scene, x, y, z, s = 1, color = '#7ff6ff') {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(sph);
  const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.set(Math.PI / 2 + i * 0.6, i * 0.9, 0); g.add(r); return r; });
  const sparks = []; const rr = rng(Math.floor(x * 10 + z * 3 + 50)); for (let i = 0; i < 18; i++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : color, transparent: true, depthWrite: false })); sp.userData.v = new THREE.Vector3(rr() - 0.5, rr() - 0.3, rr() - 0.5).normalize().multiplyScalar(1.5 + rr() * 1.8); g.add(sp); sparks.push(sp); }
  return (u) => { const on = u >= 0 && u <= 1; g.visible = on; if (!on) return; const k = Math.sin(Math.min(1, u * 2.2) * Math.PI); sph.scale.setScalar(s * (0.6 + u * 1.6)); sph.material.opacity = 0.75 * (1 - u) * (u < 0.15 ? u / 0.15 : 1);
    rings.forEach((r, i) => { const v = Math.min(1, u * 1.6 + i * 0.1); r.scale.setScalar(s * (0.3 + v * 2.2)); r.material.opacity = (1 - v) * 0.9; });
    sparks.forEach((sp) => { sp.position.copy(sp.userData.v).multiplyScalar(s * u * 1.4); sp.material.opacity = 1 - u; sp.rotation.y = u * 8; }); void k; };
}
export function makeClock(text = '7:12') { // bedside alarm clock with red digits
  const g = new THREE.Group(); mesh(new THREE.BoxGeometry(1.5, 0.75, 0.6), std('#2b2b30', 0.4), 0, 0.375, 0, g);
  const tex = canvasTex(512, 220, (c, W, H) => { c.fillStyle = '#120404'; c.fillRect(0, 0, W, H); c.font = 'bold 170px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff3030'; c.shadowBlur = 26; c.fillStyle = '#ff4a3a'; c.fillText(text, W / 2, H / 2 + 8); });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.56), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, 0.39, 0.305); g.add(face);
  const glow = new THREE.PointLight('#ff3a2a', 1.2, 3, 2); glow.position.set(0, 0.4, 0.6); g.add(glow); return g;
}

// ---------- bedroom (morning): bed against the back wall, window with a deep sill on its right ----------
export const BED = { x: -3.6, z: -3.0 }, SILL = { x: 3.6, y: 3.15, z: -6.35 }, CLOCK = { x: -0.6, z: -5.9 };
export function buildBedroom(scene, { light = 1 } = {}) {
  skySphere(scene, SKY_DAY);
  buildRoom(scene, { wall: '#9ec7a8', floor: '#a0703f', night: false, rug: '#ffb74d', curtain: '#ffcc80', posterX: -6.2 });
  const bed = makeBed('#4f8fd6'); bed.position.set(BED.x, 0, BED.z); scene.add(bed);
  const ns = makeNightstand(); ns.position.set(CLOCK.x, 0, CLOCK.z); scene.add(ns); const clk = makeClock('7:12'); clk.position.set(CLOCK.x, 1.6, CLOCK.z + 0.1); scene.add(clk);
  // window: cut-out sky, frame, sill
  const sky = plane(4.0, 3.6, new THREE.MeshBasicMaterial({ color: '#bfe4ff' }), SILL.x, 5.1, -6.99, scene); sky.receiveShadow = false;
  const fr = std('#f5f1e8', 0.5); for (const [w, h, x, y] of [[4.3, 0.18, 0, 6.95], [4.3, 0.18, 0, 3.3], [0.18, 3.8, -2.06, 5.12], [0.18, 3.8, 2.06, 5.12], [0.1, 3.6, 0, 5.12]]) box(w, h, 0.18, fr, SILL.x + x, y, -6.9, scene);
  box(4.6, 0.22, 1.3, std('#f5f1e8', 0.5), SILL.x, SILL.y - 0.11, -6.4, scene);
  const tree = makeRoundTree(1.6, 3); tree.position.set(SILL.x + 3, -4, -14); scene.add(tree);
  const d = new THREE.DirectionalLight('#fff1d6', 2.4 * light); d.position.set(SILL.x + 3, 9, -14); d.target.position.set(BED.x, 1, BED.z + 2); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 40; d.shadow.bias = -0.0005; scene.add(d, d.target);
  scene.add(new THREE.HemisphereLight('#fff4e0', '#8a6a4a', 1.5 * light)); scene.add(new THREE.AmbientLight('#fff0d8', 0.35 * light));
  const fill = new THREE.PointLight('#ffe8c8', 14 * light, 20, 1.5); fill.position.set(0, 7, 4); scene.add(fill);
  const blanket = box(3.9, 0.5, 4.9, lam('#4f8fd6'), BED.x, 2.5, BED.z + 0.95, scene); blanket.visible = false;
  return { bed, clock: clk, blanket };
}
// a character in bed: a pivot at the hip; u = 0 lying on his back (head to the headboard), 1 sitting up
export function inBed(ch, scene, x, z, ry = 0) { const pv = new THREE.Group(); pv.position.set(x, 2.15, z); pv.rotation.y = ry; scene.add(pv); ch.root.removeFromParent(); pv.add(ch.root); ch.root.position.set(0, -2.35, 0); ch.root.rotation.set(0, 0, 0); ch.pivot = pv; return pv; }
export function bedPose(ch, u) { ch.pivot.rotation.x = -Math.PI / 2 * (1 - u); ch.legL.rotation.x = ch.legR.rotation.x = -Math.PI / 2 * u; }

// ---------- the canal with the footbridge, the town and the fair ----------
export function buildCanal(scene, { people = 6, seed = 3, fair = true, section = true } = {}) {
  skySphere(scene, SKY_DAY);
  const water = makeWater(16, 400, { color: '#2f86c4', y: 0.2 }); scene.add(water); scene.userData.water = water;
  const bed = plane(16, 400, std('#3a5a52', 1), 0, -6, 0, scene); bed.rotation.x = -Math.PI / 2;
  const qm = new THREE.MeshStandardMaterial({ map: stoneTex('#b9ad98', [30, 1]) });
  for (const sx of [-1, 1]) { const q = box(1, 9.2, 400, qm, sx * 8.5, -1.6, 0, scene); q.receiveShadow = true; box(1.4, 0.35, 400, std('#cfc4b0', 0.8), sx * 8.6, 3.15, 0, scene); }
  const cm = new THREE.MeshStandardMaterial({ map: cobbleTex([40, 50]) });
  for (const sx of [-1, 1]) { const s = plane(60, 400, cm, sx * 39, 3.0, 0, scene); s.rotation.x = -Math.PI / 2; }
  // houses on the west bank, houses behind the fair on the east bank
  const walls = ['#f3ead8', '#e8d9c4', '#f6e7d0', '#e3e8ef'], roofs = ['#6d4c41', '#5b3a2e', '#7a5446', '#4e342e'];
  for (let i = 0; i < 9; i++) { const h = makeTudor({ wall: walls[i % 4], roof: roofs[i % 4] }); h.position.set(-21, 3, -84 + i * 18); h.rotation.y = Math.PI / 2; scene.add(h); }
  for (let i = 0; i < 5; i++) { const h = makeTudor({ wall: walls[(i + 2) % 4], roof: roofs[(i + 1) % 4] }); h.position.set(48, 3, -60 + i * 26); h.rotation.y = -Math.PI / 2; scene.add(h); }
  for (let z = -70; z <= 70; z += 14) for (const x of [-11, 10.6]) { if (Math.abs(z + 7) < 16) continue; const l = makeStreetLamp(); l.scale.setScalar(0.85); l.position.set(x, 3, z + 7); scene.add(l); }
  for (let z = -60; z <= 60; z += 20) { const t = makeRoundTree(1.5, z); t.position.set(-14, 3, z + 3); scene.add(t); }
  // the footbridge
  const iron = std('#3b4148', 0.45, 0.6, true), deckM = new THREE.MeshStandardMaterial({ map: woodTex('#8a6240', { planks: 10, seed: 6, rot: true }) });
  const part = (x0, x1, parent, ox = 0, oy = 0) => { const L = x1 - x0, cx = (x0 + x1) / 2 - ox, g = parent; box(L, 0.22, 3.0, deckM, cx, DECK - oy, 0, g);
    for (const z of [-1.55, 1.55]) { box(L, 0.4, 0.14, iron, cx, DECK - 0.35 - oy, z, g); box(L, 0.1, 0.1, iron, cx, DECK + 1.55 - oy, z, g); box(L, 0.06, 0.06, iron, cx, DECK + 0.8 - oy, z, g); for (let x = x0; x <= x1 + 0.01; x += 1.0) box(0.08, 1.6, 0.08, iron, x - ox, DECK + 0.78 - oy, z, g); }
    for (let x = x0 + 0.5; x < x1; x += 2) { const b = box(0.08, 0.08, 3.1, iron, x - ox, DECK - 0.55 - oy, 0, g); b.rotation.x = 0.0; } return g; };
  const fixed = new THREE.Group(); scene.add(fixed); part(-8.2, HINGE, fixed); part(SEC_END, 8.2, fixed);
  box(1.2, 0.6, 3.4, std('#cfc4b0', 0.8), -8.4, 3.2, 0, fixed); box(1.2, 0.6, 3.4, std('#cfc4b0', 0.8), 8.4, 3.2, 0, fixed);
  for (const x of [HINGE, SEC_END]) { box(0.5, DECK + 6, 0.5, qm, x, (DECK - 6) / 2 - 0.4, -1.4, fixed); box(0.5, DECK + 6, 0.5, qm, x, (DECK - 6) / 2 - 0.4, 1.4, fixed); }
  const sec = new THREE.Group(); sec.position.set(HINGE, DECK, 0); scene.add(sec); part(HINGE, SEC_END, sec, HINGE, DECK); sec.visible = section;
  const bolt = makeBolt(); bolt.position.set(HINGE + 0.15, DECK - 0.35, 1.65); scene.add(bolt);
  let booth = null, stall = null; const P = [];
  if (fair) {
    // ticket booth: flat roof at ROOF, window towards the bridge
    booth = new THREE.Group(); booth.position.set(BOOTH[0], 3, BOOTH[1]); scene.add(booth);
    box(3.4, 2.9, 3.0, std('#e53935', 0.6), 0, 1.45, 0, booth); box(3.8, 0.1, 3.4, std('#8d7f70', 0.9), 0, ROOF - 3 - 0.05, 0, booth);
    box(1.6, 1.0, 0.05, new THREE.MeshBasicMaterial({ color: '#cfefff' }), -0.1, 1.6, 1.53, booth); const awn = makeAwning(3.6, '#e53935', '#e6d6bd'); awn.position.set(0, 2.5, 1.6); booth.add(awn);
    const sign = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#ffd54f'; c.fillRect(0, 0, W, H); c.fillStyle = '#7a1c1c'; c.font = 'bold 44px Inter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TICKETS', W / 2, H / 2 + 2); });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: sign })); sp.position.set(0, 2.9 - 0.15, 1.62); booth.add(sp);
    box(0.06, 2.9, 0.06, std('#8b5a2b'), -1.7, 1.45, -1.5, booth); // a drainpipe for the shadow to climb
    // ribbon stall
    stall = new THREE.Group(); stall.position.set(STALL[0], 3, STALL[1]); scene.add(stall);
    box(3.0, 1.2, 1.2, std('#c62828', 0.7), 0, 0.6, 0, stall); box(0.12, 2.8, 0.12, std('#6d4c41'), -1.4, 1.4, -0.4, stall); box(0.12, 2.8, 0.12, std('#6d4c41'), 1.4, 1.4, -0.4, stall); box(3.0, 0.12, 0.12, std('#6d4c41'), 0, 2.8, -0.4, stall);
    const rr = rng(8); stall.userData.ribbons = []; for (let i = 0; i < 7; i++) { const r = makeRibbon(1.6 + rr() * 0.5, 0.18); r.position.set(-1.2 + i * 0.4, 2.0, -0.4); stall.add(r); stall.userData.ribbons.push(r); }
    const s2 = canvasTex(256, 64, (c, W, H) => { c.fillStyle = '#fff8e1'; c.fillRect(0, 0, W, H); c.fillStyle = '#b71c1c'; c.font = 'bold 40px Inter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RIBBONS', W / 2, H / 2 + 2); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: s2 })); sg.position.set(0, 0.75, 0.62); stall.add(sg);
    const tents = [['#e53935', '#ffffff', 18, -16], ['#1e88e5', '#ffeb3b', 24, 2], ['#43a047', '#ffffff', 20, 16], ['#8e24aa', '#ffd54f', 30, -6], ['#fb8c00', '#ffffff', 28, 22]];
    for (const [a, b, x, z] of tents) { const t = makeTent(a, b, 3.4, 6); t.position.set(x, 3, z); scene.add(t); }
    const fw = makeFerrisWheel(13); fw.group.position.set(38, 3, -22); fw.group.rotation.y = -0.5; scene.add(fw.group); scene.userData.wheel = fw;
    const sb = makeStringBulbs([[10.6, 8.5, -12], [16, 9, -2], [10.6, 8.5, 12], [20, 9.5, 20]], undefined, 0.9, 12); scene.add(sb);
    const bal = makeBalloon('#ff4081', 5); bal.position.set(22, 3, 14); scene.add(bal);
  }
  for (let i = 0; i < people; i++) { const o = randomPerson(seed * 31 + i); P.push(o); }
  return { water, sec, bolt, booth, stall, fixed, people: P };
}
// the bridge section: fold = tilts down around the hinge (0..1), roll = turns over and drops into the canal (0..1)
export function sectionPose(sec, fold, roll) { sec.rotation.set(-roll * 2.4, 0, -fold * 0.42 - roll * 0.5); sec.position.set(HINGE + roll * 1.5, DECK - roll * roll * 6.5, roll * 1.2); }
export function buildUnderwater(scene) {
  scene.background = new THREE.Color('#0b3550'); scene.fog = new THREE.Fog('#0b3550', 2, 22);
  const floor = plane(80, 80, std('#2a4a44', 1), 0, -6, 0, scene); floor.rotation.x = -Math.PI / 2;
  const surf = plane(80, 80, new THREE.MeshBasicMaterial({ color: '#5fb8e8', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 0.2, 0, scene); surf.rotation.x = Math.PI / 2;
  scene.add(new THREE.HemisphereLight('#7fd0ff', '#0a2030', 1.4)); const d = new THREE.DirectionalLight('#9fe0ff', 1.6); d.position.set(3, 12, 4); scene.add(d);
  for (const sx of [-1, 1]) { const q = box(1, 12, 80, new THREE.MeshStandardMaterial({ map: stoneTex('#6d7f7a', [6, 1]) }), sx * 8.5, 0, 0, scene); q.receiveShadow = true; }
  const iron = std('#2e3338', 0.5, 0.6, true); const frame = new THREE.Group(); scene.add(frame);
  for (const z of [-1.55, 1.55]) { box(8, 0.12, 0.12, iron, 0, 1.55, z, frame); box(8, 0.4, 0.14, iron, 0, -0.35, z, frame); for (let x = -4; x <= 4; x += 1) box(0.08, 1.6, 0.08, iron, x, 0.78, z, frame); }
  box(8, 0.22, 3.0, new THREE.MeshStandardMaterial({ map: woodTex('#4a3a2c', { planks: 10, seed: 6, rot: true }) }), 0, 0, 0, frame);
  const bubbles = []; const r = rng(3); for (let i = 0; i < 40; i++) { const b = makeBubble(0.05 + r() * 0.12); b.userData.b = [r() * 6 - 3, r() * 6, r() * 3 - 1.5, 0.6 + r()]; scene.add(b); bubbles.push(b); }
  return { frame, tick: (t) => bubbles.forEach((b) => { const [x, y, z, v] = b.userData.b; b.position.set(x + Math.sin(t * 2 + y) * 0.2, -5.5 + ((y + t * v) % 6), z); }) };
}
export { std, canvasTex };
