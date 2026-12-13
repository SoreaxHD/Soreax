// Episode 3 props: the town square with the sword in the stone, the shaft under it, the crooked crown, the knight's
// helmet, the bakery bag, the statue of King Alden with its gold letters
import { THREE, rng, box, plane, lam, makeChar, makeStreetLamp, makeBench, makeRoundTree, makeBush, makeFlowers, makeShop } from './lib.js';
import { mesh, makeTudor, randomPerson } from './lib2.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const RBX = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
const S_ = (c, r = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const KEEP = (m) => { m.userData.keep = true; return m; }; // main.js leaves these materials alone (metal stays metal)
function ctex(w, h, draw, repeat = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t; }

export const HOLE = 2.4; // the shaft under the stone, centred on the origin
export const SHAFT = 40;

// ---------- textures ----------
export function cobbleTex(repeat = [10, 10]) {
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#5e574d'; g.fillRect(0, 0, w, h); const r = rng(17); const rows = 14, cs = w / rows;
    for (let y = 0; y < rows; y++) for (let x = -1; x < rows + 1; x++) {
      const cx = (x + (y % 2) * 0.5 + 0.5) * cs + (r() - 0.5) * 5, cy = (y + 0.5) * cs + (r() - 0.5) * 5, v = 128 + r() * 34 | 0, warm = r() * 14 | 0;
      g.fillStyle = `rgb(${v + warm},${v + warm / 2 | 0},${v - 8})`; g.beginPath();
      const n = 7, rot = r() * 6; for (let k = 0; k < n; k++) { const a = rot + k / n * Math.PI * 2, rr = cs * (0.4 + r() * 0.06); const px = cx + Math.cos(a) * rr * 1.08, py = cy + Math.sin(a) * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.ellipse(cx - cs * 0.08, cy - cs * 0.1, cs * 0.18, cs * 0.1, 0, 0, 7); g.fill();
    }
  }, repeat);
}
function shaftTex() { // rough stone blocks, darker with depth
  return ctex(256, 2048, (g, w, h) => {
    g.fillStyle = '#4a433b'; g.fillRect(0, 0, w, h); const r = rng(23); const bh = 64;
    for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * 64; x < w; x += 128) { const v = 95 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(x + 3, y + 3, 122, bh - 6); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.08, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0.97)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function lettersTex() {
  return ctex(1024, 512, (g, w, h) => {
    g.fillStyle = '#8f887d'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 3 + r() * 8, 3 + r() * 8); }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h - 60);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px Inter';
    const gold = g.createLinearGradient(0, 120, 0, 400); gold.addColorStop(0, '#fff2a8'); gold.addColorStop(0.5, '#f2b632'); gold.addColorStop(1, '#a8701a');
    for (const [t, y] of [['KING ALDEN', 190], ['THE BRAVE', 350]]) { g.fillStyle = 'rgba(40,25,0,0.6)'; g.fillText(t, w / 2 + 5, y + 6); g.fillStyle = gold; g.fillText(t, w / 2, y); }
  });
}

// ---------- props ----------
export function makeSword(blade = 13) { // origin at the cross-guard: grip and pommel above, blade below
  const g = new THREE.Group(); const steel = KEEP(S_('#dfe6ee', 0.18, { metalness: 0.85 })), gold = KEEP(S_('#f2b632', 0.3, { metalness: 0.7 })), grip = S_('#5a3416', 0.8);
  mesh(RBX(0.34, blade, 0.1, 0.03), steel, 0, -blade / 2, 0, g); const tip = mesh(new THREE.ConeGeometry(0.24, 0.6, 4), steel, 0, -blade - 0.25, 0, g); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.3; tip.rotation.x = Math.PI;
  mesh(RBX(1.5, 0.2, 0.26, 0.06), gold, 0, 0.05, 0, g); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 12), grip, 0, 0.62, 0, g); mesh(new THREE.SphereGeometry(0.2, 16, 12), gold, 0, 1.18, 0, g);
  return g;
}
export function makeStone() { // a big grey boulder with a slot for the blade
  const g = new THREE.Group(); const m = S_('#8d877d', 0.9);
  const b = mesh(new THREE.DodecahedronGeometry(1.7, 1), m, 0, 0.55, 0, g); b.scale.set(1.25, 0.62, 1.05);
  const c = mesh(new THREE.DodecahedronGeometry(1.0, 1), m, 0.6, 0.95, -0.3, g); c.scale.set(1, 0.7, 0.9);
  const moss = S_('#5f8a3c', 0.9); for (const [x, z] of [[-1.4, 0.8], [1.5, 0.6], [-0.4, -1.3]]) { const s = mesh(new THREE.SphereGeometry(0.4, 10, 8), moss, x, 0.3, z, g); s.scale.y = 0.4; }
  return g;
}
export function makeCrown(color = '#f2b632', stone = false) { // block-head space: sits on top of a 1.32-wide head
  const g = new THREE.Group(); const m = stone ? S_(color, 0.85) : KEEP(S_(color, 0.3, { metalness: 0.75 }));
  mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.3, 24, 1, true), m, 0, 0.15, 0, g).material.side = THREE.DoubleSide;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const p = mesh(new THREE.ConeGeometry(0.13, 0.32, 4), m, Math.sin(a) * 0.6, 0.45, Math.cos(a) * 0.6, g); p.rotation.y = a; }
  if (!stone) { const gem = KEEP(S_('#d81b60', 0.2, { metalness: 0.2, emissive: '#5a0020', emissiveIntensity: 0.4 })); for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.9; mesh(new THREE.SphereGeometry(0.08, 10, 8), gem, Math.sin(a) * 0.61, 0.15, Math.cos(a) * 0.61, g); } }
  return g;
}
export function crownOn(ch, crown, tilt = 0.32) { (ch.headSlot || ch.head).add(crown); crown.position.set(0.12, 1.3, 0); crown.rotation.set(0.05, 0, -tilt); return crown; }
export function addCape(ch, color = '#b71c1c') { const m = mesh(RBX(1.9, 2.5, 0.08, 0.04), S_(color, 0.7), 0, 2.75, -0.58, ch.torsoSlot || ch.body); m.rotation.x = 0.06; return m; }
export function addKnightGear(ch) { // closed helmet with a visor slit and a red plume, and a red tabard with a gold cross
  const steel = KEEP(S_('#b8c0c8', 0.28, { metalness: 0.8 })); const g = new THREE.Group(); (ch.headSlot || ch.head).add(g);
  mesh(new RoundedBoxGeometry(1.6, 1.5, 1.55, 5, 0.5), steel, 0, 0.7, 0, g); mesh(RBX(1.1, 0.12, 0.1, 0.03), S_('#111', 0.5), 0, 0.82, 0.78, g); mesh(RBX(0.1, 0.5, 0.1, 0.03), steel, 0, 0.45, 0.8, g);
  const plume = S_('#d32f2f', 0.8); for (let i = 0; i < 4; i++) { const p = mesh(new THREE.SphereGeometry(0.24, 12, 8), plume, 0, 1.55 + i * 0.05, 0.25 - i * 0.28, g); p.scale.set(0.7, 1, 1.3); }
  const t = mesh(RBX(1.5, 2.2, 0.06, 0.02), S_('#c62828', 0.7), 0, 2.85, 0.56, ch.torsoSlot || ch.body);
  const gold = S_('#f2b632', 0.4); mesh(RBX(0.24, 1.2, 0.04, 0.01), gold, 0, 0.1, 0.04, t); mesh(RBX(0.8, 0.24, 0.04, 0.01), gold, 0, 0.25, 0.04, t);
  return g;
}
export function makeBag() { // bakery paper bag with a bread roll and a baguette sticking out
  const g = new THREE.Group(); const paper = S_('#c8a06a', 0.85);
  mesh(RBX(0.8, 1.0, 0.5, 0.05), paper, 0, 0.5, 0, g); const top = mesh(RBX(0.82, 0.18, 0.52, 0.06), S_('#b78f5c', 0.9), 0, 1.0, 0, g); top.rotation.z = 0.06;
  const bread = S_('#d9953e', 0.7); const b = mesh(new THREE.CylinderGeometry(0.12, 0.13, 1.0, 12), bread, -0.18, 1.25, 0.05, g); b.rotation.z = 0.25;
  const roll = makeRoll(); roll.position.set(0.17, 1.05, 0); g.add(roll); g.userData.roll = roll;
  return g;
}
export function makeRoll(half = 0) { const g = new THREE.Group(); const crust = S_('#d08a35', 0.65), crumb = S_('#f6e2b8', 0.9);
  const s = mesh(new THREE.SphereGeometry(0.26, 16, 12, 0, half ? Math.PI : Math.PI * 2), crust, 0, 0, 0, g); s.scale.set(1.2, 0.8, 1);
  if (half) { const c = mesh(new THREE.CircleGeometry(0.26, 16), crumb, 0, 0, 0, g); c.rotation.y = -Math.PI / 2; c.scale.set(1, 0.8, 1.2); c.material.side = THREE.DoubleSide; }
  return g; }
export function makeLens() { // LoopKid's goggles, lifted off his cap: two orange lenses on a brown strap
  const g = new THREE.Group(); const strap = S_('#7a4a22', 0.7), lens = KEEP(S_('#ffa21a', 0.15, { emissive: '#ff8a00', emissiveIntensity: 0.6 }));
  for (const sx of [-1, 1]) { mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 24), strap, sx * 0.3, 0, 0, g); const l = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), lens, sx * 0.3, 0, 0, g); l.rotation.x = Math.PI / 2; }
  mesh(RBX(0.2, 0.08, 0.06, 0.02), strap, 0, 0, 0, g); const band = mesh(new THREE.TorusGeometry(0.5, 0.035, 6, 32, Math.PI), strap, 0, 0, -0.02, g); band.rotation.z = Math.PI;
  g.userData.lens = lens; return g; }
export function hideGear(ch, name = 'Goggle', hide = true) { ch.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name && m.name.includes(name)) m.visible = !hide; }); }
export function makeBeam(len = 30, r0 = 0.25, r1 = 0.9, color = '#ffd27a') { // a visible shaft of light along -y from its origin
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 24, 1, true), m); c.position.y = -len / 2; const g = new THREE.Group(); g.add(c); g.userData.mat = m; return g;
}

// stone statue of the young king: on the LoopKid model, all one stone colour, crooked stone crown, holding a sword up
export function makeStatue(scene, x, z, ry = 0, s = 1.4) {
  const stone = '#a19a8f';
  const st = makeChar({ model: 'auto', shirt: stone, pattern: 'buttons', accent: stone, pants: stone, shoes: stone, skin: stone, hair: '#8f897f', hairStyle: 'curly', expr: 'grin', kid: true, scale: s });
  const plinth = new THREE.Group(); scene.add(plinth); plinth.position.set(x, 0, z); plinth.rotation.y = ry;
  const pm = S_('#8f887d', 0.9); mesh(RBX(4.2, 0.6, 4.2, 0.06), pm, 0, 0.3, 0, plinth); mesh(RBX(3.6, 3.0, 3.6, 0.06), pm, 0, 2.1, 0, plinth); mesh(RBX(4.0, 0.4, 4.0, 0.06), pm, 0, 3.8, 0, plinth);
  const lt = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.65), new THREE.MeshStandardMaterial({ map: lettersTex(), roughness: 0.8 })); lt.position.set(0, 2.15, 1.81); plinth.add(lt); lt.material.userData.keep = true;
  st.root.position.set(0, 4.0, 0); plinth.add(st.root); crownOn(st, makeCrown(stone, true), 0.36); addCape(st, '#968f84');
  const sw = makeSword(3.2); sw.traverse((o) => { if (o.material) { o.material = S_(stone, 0.85); } }); sw.position.set(0, -2.25, 0.15); st.armL.add(sw);
  const pose = () => { st.armL.rotation.x = -2.9; st.armL.rotation.z = -0.15; st.armR.rotation.x = -0.25; st.armR.rotation.z = 0.25; st.legL.rotation.x = 0.12; st.legR.rotation.x = -0.12; st.head.rotation.x = -0.12; };
  st.seed = 0; st.statue = true; st.pose = pose; pose();
  return { group: plinth, ch: st };
}

// the town square: cobbles with the shaft hole in the middle, half-timbered houses, the bakery, trees, lamps
export function buildSquare(scene, { people = 3, seed = 1 } = {}) {
  const cob = new THREE.MeshStandardMaterial({ map: cobbleTex([14, 14]) }), size = 140, h2 = HOLE / 2;
  const tiles = [[0, -(size / 4 + h2 / 2), size, size / 2 - h2], [0, size / 4 + h2 / 2, size, size / 2 - h2], [-(size / 4 + h2 / 2), 0, size / 2 - h2, HOLE], [size / 4 + h2 / 2, 0, size / 2 - h2, HOLE]];
  for (const [x, z, w, d] of tiles) { const m = cob.clone(); m.map = cob.map.clone(); m.map.repeat.set(w / 7, d / 7); m.map.offset.set((x - w / 2) / 7, (z - d / 2) / 7); m.map.needsUpdate = true; const p = plane(w, d, m, x, 0, z, scene); p.rotation.x = -Math.PI / 2; }
  // the shaft: four walls facing in, darker with depth
  const wt = shaftTex(); for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.95 }); const w = plane(HOLE, SHAFT, m, 0, -SHAFT / 2, 0, scene); const a = i * Math.PI / 2; w.position.set(Math.sin(a) * -h2, -SHAFT / 2, Math.cos(a) * -h2); w.rotation.y = a; }
  const rim = S_('#7a7268', 0.9); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const r = mesh(RBX(HOLE + 0.4, 0.14, 0.2, 0.04), rim, Math.sin(a) * (h2 + 0.1), 0.05, Math.cos(a) * (h2 + 0.1), scene); r.rotation.y = a; }
  // houses around the square
  const walls = ['#f3ead8', '#e8d6c0', '#f1e3c6', '#e6cfc9', '#d8e0e6'], roofs = ['#6d4c41', '#5b2f2a', '#38404a', '#4a3426'];
  const ring = [[-30, -34, 0], [-14, -36, 0], [16, -36, 0], [32, -34, 0], [-40, -12, Math.PI / 2], [-40, 12, Math.PI / 2], [40, -12, -Math.PI / 2], [40, 12, -Math.PI / 2], [-32, 36, Math.PI], [0, 40, Math.PI], [32, 36, Math.PI]];
  ring.forEach(([x, z, ry], i) => { const hs = makeTudor({ wall: walls[i % 5], roof: roofs[(i * 3) % 4] }); hs.scale.setScalar(1.35); hs.position.set(x, 0, z); hs.rotation.y = ry; scene.add(hs); });
  const shop = makeShop(12, 7.5, 8, '#f6e7c8', 'BAKERY', '#ffb74d', '#e53935'); shop.position.set(1, 0, -34); scene.add(shop);
  for (const [x, z] of [[-22, -20], [22, -20], [-24, 20], [24, 20]]) { const t = makeRoundTree(1.4, x + z); t.position.set(x, 0, z); scene.add(t); const b = makeBush(1.1); b.position.set(x + 3, 0, z + 2); scene.add(b); }
  for (const [x, z] of [[-12, -14], [12, -14], [-12, 14], [12, 14]]) { const l = makeStreetLamp(false); l.position.set(x, 0, z); scene.add(l); }
  const bench = makeBench(); bench.position.set(14, 0, -6); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  const fl = makeFlowers(14, 4, 3); fl.position.set(-6, 0, -18); scene.add(fl);
  // a few people far off
  const P = []; const r = rng(seed); for (let i = 0; i < people; i++) { const c = makeChar(randomPerson(seed * 31 + i)); const z = -22 + r() * 6, x = -26 + r() * 52; c.root.position.set(x, 0, z); c.root.rotation.y = r() < 0.5 ? Math.PI / 2 : -Math.PI / 2; scene.add(c.root); c.dir = c.root.rotation.y > 0 ? 1 : -1; P.push(c); }
  return { people: P };
}
