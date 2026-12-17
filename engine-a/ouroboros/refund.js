// Episode 5 (Refund): props and sets.
// Street set: the street runs along x; shops stand in a row along z = -8 facing +z, the pavement is z -6..2, the road z 2..12.
// The old vending machine stands in an alcove between two shops at VM, facing +z. Characters are ~5.3 tall (feet at y = 0).
import { THREE, rng, box, plane, lam, concreteTex, asphaltTex, brickTex, makeCar, makePoster, makePlant, makeShop, makeStreetLamp, makeRoundTree, makeBench, makeTrashCan, makeBed, buildRoom, makeBunting, makeGift, makeFlowers } from './lib.js';
import { mesh, makeTudor, skySphere, SKY_DAY } from './lib2.js';

const std = (color, rough = 0.6, metal = 0, keep = false) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); if (keep) m.userData.keep = true; return m; };
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, draw }; return t; };
export const VM = { x: 0, z: -6.2 }; // vending machine front-centre on the ground
export const VW = 3.4, VH = 6.6, VD = 2.4; // its width, height, depth
const DOOR_W = 2.3; // the glass door on the left, hinged at its left edge; the control column is on the right

// ---------- floating price text ("-4 MIN") ----------
export function floatText(text, color = '#7ff6ff', s = 1) {
  const t = canvasTex(512, 160, (g, w, h) => { g.font = '900 104px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 28; g.fillStyle = '#ffffff'; g.fillText(text, w / 2, h / 2); g.shadowBlur = 0; g.lineWidth = 5; g.strokeStyle = color; g.strokeText(text, w / 2, h / 2); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); sp.scale.set(3.2 * s, 1.0 * s, 1); sp.renderOrder = 10; return sp;
}
// a glowing band on a wrist (the "wallet" of this town)
export function wristBand(color = '#7ff6ff') { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(1.02, 0.28, 1.02), std('#222831', 0.4), 0, 0, 0, g); mesh(new THREE.BoxGeometry(0.5, 0.2, 0.05), basic(color), 0, 0, 0.52, g); return g; }

// ---------- vending machine ----------
function screenDraw(state) {
  return (g, w, h) => {
    g.fillStyle = state === 'off' ? '#06090c' : '#04151d'; g.fillRect(0, 0, w, h); if (state === 'off') { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(20, 20, w * 0.4, 8); return; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const glow = (c) => { g.shadowColor = c; g.shadowBlur = 18; };
    if (state === 'owed') { glow('#7ff6ff'); g.fillStyle = '#bff9ff'; g.font = '800 46px Inter'; g.fillText('BALANCE OWED', w / 2, h * 0.24); g.font = '900 120px Inter'; g.fillStyle = '#ffffff'; g.fillText('11 YRS', w / 2, h * 0.58); g.font = '700 34px Inter'; g.fillStyle = '#7ff6ff'; g.fillText('UNUSED', w / 2, h * 0.86); }
    if (state === 'choice' || state === 'pick') {
      glow('#7ff6ff'); g.fillStyle = '#bff9ff'; g.font = '800 40px Inter'; g.fillText('REFUND TO:', w / 2, h * 0.14);
      const btn = (y, t1, t2, on) => { g.shadowBlur = 0; g.fillStyle = on ? '#2be38a' : '#0f3a4a'; g.strokeStyle = on ? '#bfffe0' : '#7ff6ff'; g.lineWidth = 5; g.beginPath(); g.roundRect(30, y, w - 60, h * 0.3, 18); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; glow(on ? '#2be38a' : '#7ff6ff');
        if (t2) { g.font = '900 46px Inter'; g.fillText(t1, w / 2, y + h * 0.1); g.fillText(t2, w / 2, y + h * 0.2); } else { g.font = '900 64px Inter'; g.fillText(t1, w / 2, y + h * 0.15); } };
      btn(h * 0.26, 'CASH', null, false); btn(h * 0.62, 'ORIGINAL', 'PAYMENT METHOD', state === 'pick');
    }
  };
}
// handwriting on the receipt: printed header, then the mother's note in a loose hand
function receiptDraw(reveal = 1) {
  return (g, w, h) => {
    g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,100,70,0.08)'; for (let y = 0; y < h; y += 9) g.fillRect(0, y, w, 2);
    g.fillStyle = '#5a5a5a'; g.textAlign = 'center'; g.font = '700 30px "Courier New", monospace'; g.fillText('*** RECEIPT ***', w / 2, 60); g.fillText('DEPOSIT: 11 YEARS', w / 2, 104); g.fillText('- - - - - - - - - -', w / 2, 140);
    g.save(); g.beginPath(); g.rect(0, 160, w, (h - 160) * reveal); g.clip();
    g.fillStyle = '#1f3c88'; g.font = 'italic 600 62px "Segoe Script", "Brush Script MT", cursive'; g.textAlign = 'center';
    const lines = ['For my son.', 'Take whatever', 'he needs.', '♡'];
    lines.forEach((l, i) => { g.save(); g.translate(w / 2 + (i % 2 ? 8 : -6), 250 + i * 96); g.rotate(i % 2 ? 0.03 : -0.04); g.fillText(l, 0, 0); g.restore(); });
    g.restore();
  };
}
export function makeReceipt() { // a paper strip 0.62 wide, 2.2 long, hanging down from its top edge
  const tex = canvasTex(400, 640, receiptDraw(1)); const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.62, 2.2, 1, 12); geo.translate(0, -1.1, 0);
  const p = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide })); p.userData.keep = true; g.add(p);
  g.userData = { tex, setReveal(u) { const c = tex.userData.c; receiptDraw(u)(c.getContext('2d'), c.width, c.height); tex.needsUpdate = true; },
    curl(k) { const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setZ(i, k * 0.25 * (y / 2.2) * (y / 2.2) * 4); } pos.needsUpdate = true; } };
  return g;
}
export function makeVendingMachine() {
  const g = new THREE.Group(); const body = std('#2f6f73', 0.5, 0.2), trim = std('#d9d4c7', 0.5), dark = std('#1b1f22', 0.5);
  box(VW, VH, VD, body, 0, VH / 2, -VD / 2, g); box(VW + 0.12, 0.35, VD + 0.1, trim, 0, VH - 0.1, -VD / 2, g); box(VW + 0.1, 0.3, VD + 0.06, dark, 0, 0.15, -VD / 2, g);
  // dust / rust stains on the body
  const dust = canvasTex(256, 512, (c, w, h) => { const r = rng(4); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${150 + r() * 60},${130 + r() * 40},${100 + r() * 30},${0.05 + r() * 0.12})`; c.beginPath(); c.arc(r() * w, r() * h, 6 + r() * 30, 0, 7); c.fill(); } });
  const dm = new THREE.MeshStandardMaterial({ map: dust, transparent: true, depthWrite: false, roughness: 1 }); dm.userData.keep = true; plane(VW, VH, dm, 0, VH / 2, 0.012, g);
  // top sign
  const sign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#151a1d'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 58px Inter'; c.shadowColor = '#ffcf6a'; c.shadowBlur = 16; c.fillStyle = '#ffe9b0'; c.fillText('TIME  BANK', w / 2, h / 2 + 3); });
  plane(VW - 0.3, 0.55, basic('#ffffff', { map: sign }), 0, VH - 0.62, 0.02, g);
  // the glass door (left), hinged at x = -VW/2
  const door = new THREE.Group(); door.position.set(-VW / 2 + 0.08, 0, 0.06); g.add(door);
  box(DOOR_W, VH - 1.6, 0.14, std('#2a5e62', 0.5, 0.2), DOOR_W / 2, (VH - 1.6) / 2 + 0.35, 0, door);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#a9d8e0', transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0, emissive: '#1b4046', emissiveIntensity: 0.4 }); glass.userData.keep = true;
  plane(DOOR_W - 0.35, VH - 2.2, glass, DOOR_W / 2, (VH - 1.6) / 2 + 0.35, 0.08, door);
  // shelves of goods behind the glass: little hourglasses
  const inner = new THREE.Group(); g.add(inner); const r = rng(9); const sand = ['#ffcf6a', '#7ff6ff', '#ff8fb1', '#b6ff8f'];
  for (let row = 0; row < 4; row++) { box(DOOR_W - 0.4, 0.06, 1.2, trim, -VW / 2 + 0.08 + DOOR_W / 2, 1.3 + row * 1.15, -0.7, inner);
    for (let i = 0; i < 4; i++) { const hg = new THREE.Group(); hg.position.set(-VW / 2 + 0.5 + i * 0.5, 1.36 + row * 1.15, -0.6); inner.add(hg); const cm = sand[(r() * 4) | 0];
      mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), std('#8d6e63'), 0, 0.02, 0, hg); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), std('#8d6e63'), 0, 0.62, 0, hg);
      mesh(new THREE.ConeGeometry(0.15, 0.28, 12), std(cm, 0.3), 0, 0.18, 0, hg); const top = mesh(new THREE.ConeGeometry(0.15, 0.28, 12), std(cm, 0.3), 0, 0.46, 0, hg); top.rotation.x = Math.PI; } }
  // the inside light (seen when the door opens)
  const glow = plane(DOOR_W - 0.2, VH - 1.8, basic('#fff6dd', { transparent: true, opacity: 0 }), -VW / 2 + 0.08 + DOOR_W / 2, (VH - 1.6) / 2 + 0.35, -VD + 0.15, g); glow.renderOrder = 1;
  const light = new THREE.PointLight('#fff1d0', 0, 16, 1.6); light.position.set(-VW / 2 + DOOR_W / 2, 3.2, 0.4); g.add(light);
  // control column (right): screen, REFUND button, coin slot, receipt slot
  const cx = VW / 2 - 0.55;
  box(0.95, VH - 1.6, 0.1, std('#244f52', 0.5), cx, (VH - 1.6) / 2 + 0.35, 0.05, g);
  const scrTex = canvasTex(320, 420, screenDraw('owed')); const scr = plane(0.82, 1.08, basic('#ffffff', { map: scrTex }), cx, 4.45, 0.12, g);
  const scrLight = new THREE.PointLight('#7ff6ff', 2.2, 4, 2); scrLight.position.set(cx, 4.4, 0.8); g.add(scrLight);
  const btnLbl = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#1b1f22'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 40px Inter'; c.fillStyle = '#ffffff'; c.fillText('REFUND', w / 2, h / 2 + 2); });
  plane(0.78, 0.2, basic('#ffffff', { map: btnLbl }), cx, 3.35, 0.11, g);
  const button = new THREE.Group(); button.position.set(cx, 3.72, 0.1); g.add(button);
  mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 24), dark, 0, 0, 0, button).rotation.x = Math.PI / 2;
  const cap = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 24), new THREE.MeshStandardMaterial({ color: '#e53935', roughness: 0.3, emissive: '#ff2a2a', emissiveIntensity: 0.15 }), 0, 0, 0.1, button); cap.rotation.x = Math.PI / 2; cap.material.userData.keep = true;
  box(0.5, 0.06, 0.06, dark, cx, 2.95, 0.12, g); // coin slot
  box(0.72, 0.1, 0.08, std('#0d0f10'), cx, 2.55, 0.12, g); // receipt slot
  box(VW - 0.5, 0.6, 0.1, dark, 0, 0.75, 0.08, g); // the pick-up flap
  g.userData = { door, glow, light, button: cap, scrTex, scr, cx, slotY: 2.5,
    setScreen(state) { const c = scrTex.userData.c; screenDraw(state)(c.getContext('2d'), c.width, c.height); scrTex.needsUpdate = true; scrLight.intensity = state === 'off' ? 0 : 2.2; },
    setDoor(u) { door.rotation.y = -1.9 * u; glow.material.opacity = Math.min(0.5, u * 1.2); light.intensity = 4 * u; inner.visible = u < 0.05; } };
  return g;
}

// ---------- the street ----------
function makeBus() {
  const g = new THREE.Group(); const L = 16, Hh = 5.2, Wd = 4.4;
  box(L, Hh - 0.8, Wd, std('#f2b632', 0.45), 0, 0.8 + (Hh - 0.8) / 2, 0, g); box(L + 0.1, 0.5, Wd + 0.1, std('#2b6cb0', 0.45), 0, 1.6, 0, g); box(L - 0.2, 0.25, Wd - 0.2, std('#f5f5f5'), 0, Hh + 0.1, 0, g);
  const win = new THREE.MeshPhongMaterial({ color: '#9fd3ff', shininess: 90, emissive: '#2a4a66' });
  for (let i = 0; i < 6; i++) plane(2.1, 1.7, win, -L / 2 + 1.9 + i * 2.45, 3.6, Wd / 2 + 0.02, g);
  plane(1.6, 3.4, std('#22313a', 0.3), L / 2 - 1.6, 2.6, Wd / 2 + 0.03, g); // door
  const front = plane(Wd - 0.6, 2.2, win, L / 2 + 0.01, 3.4, 0, g); front.rotation.y = Math.PI / 2;
  for (const x of [-L / 2 + 2.8, L / 2 - 3]) for (const z of [-Wd / 2, Wd / 2]) { const w = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.6, 20), std('#1b1b1b', 0.8), x, 0.85, z, g); w.rotation.x = Math.PI / 2; }
  const sign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.font = '900 60px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffb02e'; c.fillText('12  DOWNTOWN', w / 2, h / 2 + 3); });
  const s = plane(3.2, 0.6, basic('#fff', { map: sign }), L / 2 + 0.02, 4.75, 0, g); s.rotation.y = Math.PI / 2;
  return g;
}
export function priceBoard(lines, w = 3.2, h = 2.4, accent = '#7ff6ff') {
  const t = canvasTex(512, 384, (c, W, H) => { c.fillStyle = '#1d2a2f'; c.fillRect(0, 0, W, H); c.strokeStyle = accent; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.textBaseline = 'middle';
    lines.forEach(([a, b], i) => { const y = 70 + i * 90; c.font = '800 52px Inter'; c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.fillText(a, 34, y); c.textAlign = 'right'; c.shadowColor = accent; c.shadowBlur = 14; c.fillStyle = accent; c.fillText(b, W - 34, y); c.shadowBlur = 0; }); });
  const g = new THREE.Group(); box(w + 0.2, h + 0.2, 0.15, std('#3e2c22'), 0, 0, -0.08, g); plane(w, h, basic('#ffffff', { map: t }), 0, 0, 0.01, g); return g;
}
export function buildStreet(scene, { bus = false } = {}) {
  skySphere(scene, SKY_DAY);
  const gr = plane(400, 400, std('#6a9a4a', 1), 0, -0.05, 0, scene); gr.rotation.x = -Math.PI / 2;
  const pv = plane(200, 8, new THREE.MeshStandardMaterial({ map: concreteTex([50, 2], '#a39d92') }), 0, 0, -2, scene); pv.rotation.x = -Math.PI / 2;
  const road = plane(200, 10, new THREE.MeshStandardMaterial({ map: asphaltTex([20, 1]) }), 0, 0.01, 7, scene); road.rotation.x = -Math.PI / 2;
  box(200, 0.3, 0.3, std('#bdbdbd'), 0, 0.15, 2, scene);
  const pv2 = plane(200, 6, new THREE.MeshStandardMaterial({ map: concreteTex([50, 2]) }), 0, 0, 15, scene); pv2.rotation.x = -Math.PI / 2;
  // shop row
  const shops = [[-30, 'BAKERY', '#ff8a65', '#e53935', '#f3e0c8'], [-15.5, 'SANDWICHES', '#ffd54f', '#43a047', '#e8dcc0'], [15.5, 'GROCER', '#81c784', '#1e88e5', '#d8e4ee'], [30, 'CAFE', '#ff8fb1', '#8e24aa', '#f1e3c6']];
  for (const [x, txt, col, awn, wall] of shops) { const s = makeShop(12, 8, 6, wall, txt, col, awn); s.position.set(x, 0, -11); scene.add(s); }
  for (const x of [-46, 46]) { const t = makeTudor({}); t.position.set(x, 0, -14); scene.add(t); } for (const [x, sc] of [[0, 1.25], [-11, 1.1], [11, 1.15]]) { const t = makeTudor({ wall: ['#f3ead8', '#e8d5c4', '#dfe6d8'][Math.abs(x) % 3] }); t.scale.setScalar(sc); t.position.set(x, 0, -20); scene.add(t); }
  // the alcove with the machine: brick walls left, right and behind
  const bm = new THREE.MeshStandardMaterial({ map: brickTex([3, 3], '#9a4a3a') });
  box(9.4, 8.5, 0.6, bm, 0, 4.25, -9.2, scene); box(0.6, 8.5, 5, bm, -4.6, 4.25, -6.6, scene); box(0.6, 8.5, 5, bm, 4.6, 4.25, -6.6, scene); box(10, 0.5, 5.6, std('#5d4037'), 0, 8.6, -6.8, scene);
  const vm = makeVendingMachine(); vm.position.set(VM.x, 0, VM.z); scene.add(vm);
  // street furniture
  for (const x of [-22, 8, 38]) { const l = makeStreetLamp(false); l.position.set(x, 0, 1.2); scene.add(l); }
  for (const x of [-38, -8.5, 22]) { const t = makeRoundTree(1.4, x | 0); t.position.set(x, 0, 0.6); scene.add(t); }
  const bench = makeBench(); bench.position.set(-6.4, 0, -4.8); scene.add(bench);
  const tc = makeTrashCan('#2e7d32'); tc.position.set(6.2, 0, -5.6); scene.add(tc);
  // bus stop with its price board (east of the machine)
  const stop = new THREE.Group(); stop.position.set(11, 0, 0.6); scene.add(stop); box(0.2, 7, 0.2, std('#455a64'), 0, 3.5, 0, stop);
  const ss = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#1565c0'; c.beginPath(); c.arc(w / 2, h / 2, 120, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '900 92px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS', w / 2, h / 2 + 4); });
  plane(1.5, 1.5, basic('#fff', { map: ss, side: THREE.DoubleSide }), 0, 7.2, 0, stop);
  const pb = priceBoard([['RIDE', '4 MIN'], ['DAY PASS', '1 HR'], ['KIDS', '2 MIN']], 2.6, 2.0); pb.position.set(0, 4.8, 0.14); stop.add(pb);
  const reader = new THREE.Group(); reader.position.set(1.4, 0, 0.6); stop.add(reader); box(0.3, 3.4, 0.3, std('#455a64'), 0, 1.7, 0, reader); box(0.8, 0.9, 0.3, std('#263238'), 0, 3.6, 0, reader); plane(0.6, 0.6, basic('#7ff6ff'), 0, 3.6, 0.16, reader);
  // the sandwich shop's board
  const sb = priceBoard([['SANDWICH', '7 MIN'], ['SOUP', '5 MIN'], ['COFFEE', '3 MIN']], 3.4, 2.6, '#ffd54f'); sb.position.set(-11.6, 3.0, -7.8); scene.add(sb);
  // bunting over the shops
  const bt = makeBunting(-36, 36, 8.6, -7.8, 40); scene.add(bt);
  let busG = null; if (bus) { busG = makeBus(); busG.position.set(16, 0, 5.2); busG.rotation.y = Math.PI; scene.add(busG); }
  // light
  const d = new THREE.DirectionalLight('#fff4e0', 2.2); d.position.set(25, 45, 40); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.near = 1; sc.far = 200; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; scene.add(d);
  scene.add(new THREE.HemisphereLight('#d6e8ff', '#6b5d48', 0.95));
  // across the road: another row of shops and houses facing the street
  const op = [[-36, 'FLOWERS', '#f06292', '#43a047', '#f3e0c8'], [-21, 'BOOKS', '#7986cb', '#e53935', '#e8dcc0'], [-6, 'TOYS', '#ffb74d', '#1e88e5', '#d8e4ee'], [9, 'PHARMACY', '#4db6ac', '#2e7d32', '#eef3ee'], [24, 'DINER', '#e57373', '#fdd835', '#f1e3c6'], [39, 'BARBER', '#90a4ae', '#d32f2f', '#e6cfc9']];
  for (const [x, txt, col, awn, wall] of op) { const s = makeShop(13, 8 + (x % 3 === 0 ? 2 : 0), 6, wall, txt, col, awn); s.position.set(x, 0, 21); s.rotation.y = Math.PI; scene.add(s); }
  for (const x of [-52, 54]) { const t = makeTudor({}); t.position.set(x, 0, 25); t.rotation.y = Math.PI; scene.add(t); }
  for (const [x, col] of [[-26, '#e53935'], [-13, '#fdd835'], [31, '#43a047'], [43, '#f5f5f5']]) { const car = makeCar(col); car.position.set(x, 0, 10.6); car.rotation.y = Math.PI / 2; scene.add(car); }
  for (const x of [-30, -8, 16, 36]) { const t = makeRoundTree(1.3, (x + 60) | 0); t.position.set(x, 0, 13.4); scene.add(t); }
  // posters on the alcove walls, plants by the shops
  for (const [x, z, ry, sd] of [[-4.28, -6.0, Math.PI / 2, 3], [-4.28, -8.0, Math.PI / 2, 5], [4.28, -7.0, -Math.PI / 2, 8]]) { const p = makePoster(1.6, 2.2, sd); p.position.set(x, 4.2, z); p.rotation.y = ry; scene.add(p); }
  for (const x of [-9.8, -5.6, 5.6, 9.8, -21, 21]) { const p = makePlant(1.3); p.position.set(x, 0, -6.0); scene.add(p); }
  const bike = new THREE.Group(); bike.position.set(-7.6, 0, -6.6); scene.add(bike); for (const dx of [-0.9, 0.9]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 24), std('#222')); w.position.set(dx, 0.75, 0); bike.add(w); } box(1.9, 0.1, 0.1, std('#d32f2f'), 0, 1.3, 0, bike);
  return { vm, bus: busG, reader, stop };
}

// ---------- beneath the street: the time vault ----------
export function buildVault(scene) {
  scene.background = new THREE.Color('#04090d'); scene.fog = new THREE.Fog('#04090d', 10, 46);
  const fl = plane(80, 80, std('#11181c', 0.9), 0, 0, -10, scene); fl.rotation.x = -Math.PI / 2;
  const pods = []; const r = rng(3);
  for (let row = 0; row < 4; row++) for (let i = -3; i <= 3; i++) {
    const g = new THREE.Group(); g.position.set(i * 5, 0, -row * 6 - 2); scene.add(g);
    mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.5, 24), std('#1d262b', 0.5, 0.3), 0, 0.25, 0, g); mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 24), std('#1d262b', 0.5, 0.3), 0, 7.0, 0, g);
    const ring = mesh(new THREE.TorusGeometry(1.62, 0.06, 6, 40), basic('#7ff6ff'), 0, 0.52, 0, g); ring.rotation.x = Math.PI / 2;
    const gl = new THREE.MeshPhysicalMaterial({ color: '#7ff6ff', transparent: true, opacity: 0.08, roughness: 0.05, emissive: '#0d3a44', emissiveIntensity: 0.3, side: THREE.DoubleSide, depthWrite: false }); gl.userData.keep = true;
    mesh(new THREE.CylinderGeometry(1.5, 1.5, 6.3, 28, 1, true), gl, 0, 3.65, 0, g);
    if (!(row === 0 && i === 0)) { const hg = new THREE.Group(); hg.position.y = 2.6; g.add(hg); const sm = basic(['#ffcf6a', '#7ff6ff', '#ff8fb1'][(r() * 3) | 0]); mesh(new THREE.ConeGeometry(0.5, 0.9, 16), sm, 0, 0.45, 0, hg); const t = mesh(new THREE.ConeGeometry(0.5, 0.9, 16), sm, 0, 1.35, 0, hg); t.rotation.x = Math.PI; pods.push(hg); }
  }
  for (let i = -4; i <= 4; i++) { const p = new THREE.PointLight('#7ff6ff', 5, 12, 1.6); p.position.set(i * 5, 6, -4); scene.add(p); }
  const top = new THREE.PointLight('#ffffff', 9, 14, 1.4); top.position.set(0, 9, 1.5); scene.add(top);
  // the grate in the ceiling with daylight falling through
  const rays = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); rays.position.set(0, 6, 0); rays.material.opacity = 0.06; scene.add(rays);
  scene.add(new THREE.AmbientLight('#335566', 0.35)); const key = new THREE.SpotLight('#cfefff', 40, 20, 0.5, 0.6, 1.2); key.position.set(2, 9, 5); key.target.position.set(0, 4, -2); scene.add(key, key.target);
  return { pods };
}
export function makeGrate() { const g = new THREE.Group(); box(3.2, 0.12, 2.2, std('#2b2b2b', 0.5, 0.6, true), 0, 0.06, 0, g); for (let i = 0; i < 9; i++) box(0.12, 0.16, 2.0, std('#555', 0.4, 0.7, true), -1.4 + i * 0.35, 0.1, 0, g); return g; }

// ---------- the aviator cap, built (tiny hat and the inside of LoopKid's cap) ----------
const CAP_GREEN = '#3c9a3a';
export function makeAviatorCap({ inside = false, name = 'LoopKid' } = {}) {
  const g = new THREE.Group(); const gm = std(CAP_GREEN, 0.55, 0, true);
  if (!inside) { // the dome up, flaps down, little goggles on the brow
    mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), gm, 0, 0, 0, g);
    for (const sx of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.22, 0.9, 0.7), gm, sx * 0.92, -0.35, 0, g); f.rotation.z = sx * 0.15; }
    const gs = std('#5d4037', 0.5, 0, true), lens = std('#ff7a1a', 0.2, 0, true);
    for (const sx of [-0.33, 0.33]) { const rim = mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 20), gs, sx, 0.55, 0.78, g); rim.rotation.x = -0.6; const l = mesh(new THREE.CircleGeometry(0.2, 20), lens, sx, 0.55, 0.8, g); l.rotation.x = -0.6; }
    return g;
  }
  // upside down, open to the camera: green outside, quilted lining inside, the name stitched in red
  mesh(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gm, 0, 0, 0, g);
  const lt = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#efe2c4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,120,80,0.35)'; c.lineWidth = 3; for (let i = -w; i < w * 2; i += 46) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.stroke(); } });
  const lm = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.9, side: THREE.BackSide }); lm.userData.keep = true;
  mesh(new THREE.SphereGeometry(0.985, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lm, 0, 0, 0, g);
  const rim = mesh(new THREE.TorusGeometry(1.0, 0.06, 8, 48), std('#2f7a2d', 0.6, 0, true), 0, 0, 0, g); rim.rotation.x = Math.PI / 2;
  // the stitched name: dashed red strokes along the letters, a bit crooked, on a patch that follows the bowl
  const nt = canvasTex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.rotate(-0.07); c.font = '900 120px "Comic Sans MS", Inter'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 9; c.setLineDash([16, 9]); c.strokeStyle = '#c62828'; c.strokeText(name, 0, 0); c.setLineDash([]); c.lineWidth = 2; c.strokeStyle = 'rgba(120,0,0,0.5)'; c.strokeText(name, 3, 3); });
  const pg = new THREE.PlaneGeometry(1.5, 0.75, 24, 12); pg.rotateX(-Math.PI / 2); const pos = pg.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, -Math.sqrt(Math.max(0, 0.97 * 0.97 - x * x - z * z))); }
  pg.computeVertexNormals(); const nm = new THREE.MeshStandardMaterial({ map: nt, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }); nm.userData.keep = true;
  const patch = new THREE.Mesh(pg, nm); g.add(patch); g.userData.patch = patch;
  return g;
}

// ---------- flashback rooms ----------
export function makeCrib() { const g = new THREE.Group(); const w = std('#f5f1e8', 0.5);
  box(3.4, 0.25, 2.0, w, 0, 1.6, 0, g); box(3.2, 0.3, 1.8, std('#cfe8ff'), 0, 1.85, 0, g);
  for (const z of [-0.95, 0.95]) { box(3.5, 0.12, 0.12, w, 0, 3.3, z, g); for (let i = 0; i < 12; i++) box(0.08, 1.6, 0.08, w, -1.65 + i * 0.3, 2.5, z, g); }
  for (const x of [-1.72, 1.72]) { box(0.14, 3.4, 2.1, w, x, 1.7, 0, g); }
  return g; }
export function buildHospital(scene) {
  skySphere(scene, SKY_DAY);
  buildRoom(scene, { wall: '#d9e7ea', floor: '#c9b79a', night: false, rug: '#b3d6e0', curtain: '#9fd0d8', posterX: 6.2 });
  const crib = makeCrib(); crib.position.set(-1.0, 0, -3.6); scene.add(crib);
  const chair = new THREE.Group(); chair.position.set(2.6, 0, -3.2); scene.add(chair); box(1.8, 0.3, 1.8, std('#8fb3c0'), 0, 2.0, 0, chair); box(1.8, 2.2, 0.3, std('#8fb3c0'), 0, 3.1, -0.8, chair); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) box(0.15, 2, 0.15, std('#b0bec5'), x, 1, z, chair);
  // a drip stand and a monitor
  box(0.1, 7, 0.1, std('#b0bec5', 0.3, 0.6), 4.4, 3.5, -4.6, scene); box(0.7, 1.0, 0.3, std('#cfe8ff', 0.3), 4.4, 6.6, -4.6, scene);
  const mon = new THREE.Group(); mon.position.set(-4.6, 0, -5.2); scene.add(mon); box(0.2, 4.2, 0.2, std('#9e9e9e'), 0, 2.1, 0, mon); box(1.6, 1.1, 0.5, std('#37474f'), 0, 4.6, 0, mon); plane(1.3, 0.8, basic('#0b2a1a'), 0, 4.6, 0.26, mon);
  const d = new THREE.DirectionalLight('#fff1d6', 2.0); d.position.set(4, 9, 6); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 40; scene.add(d);
  scene.add(new THREE.HemisphereLight('#fff4e0', '#8a6a4a', 1.05)); const p = new THREE.PointLight('#ffe8c8', 6, 20, 1.5); p.position.set(0, 7, 3); scene.add(p);
  return { crib, chair };
}
export function makeCake(n) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.7, 28), std('#fff3e0', 0.5), 0, 0.35, 0, g); mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.12, 28), std('#ff8fb1', 0.5), 0, 0.72, 0, g);
  mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 28), std('#eeeeee', 0.4), 0, 0.02, 0, g);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = n === 1 ? 0 : 0.58; const c = new THREE.Group(); c.position.set(Math.cos(a) * rr, 0.78, Math.sin(a) * rr); g.add(c);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8), std(['#64b5f6', '#ffd54f', '#81c784', '#ff8a65'][i % 4]), 0, 0.2, 0, c); const f = mesh(new THREE.SphereGeometry(0.06, 8, 6), basic('#ffcf6a'), 0, 0.46, 0, c); f.scale.y = 1.6; }
  const fl = new THREE.PointLight('#ffb85a', 2 + n * 0.4, 6, 2); fl.position.set(0, 1.6, 0); g.add(fl); return g; }
export function buildKitchen(scene) {
  skySphere(scene, SKY_DAY);
  buildRoom(scene, { wall: '#f3dfb6', floor: '#a0703f', night: false, rug: '#e57373', curtain: '#ffcc80', posterX: -6.2 });
  const table = new THREE.Group(); scene.add(table); box(6, 0.3, 3.4, std('#8d5a35'), 0, 2.6, -2, table); for (const x of [-2.7, 2.7]) for (const z of [-3.4, -0.6]) box(0.25, 2.6, 0.25, std('#6d4426'), x, 1.3, z, table);
  const tc = plane(6.2, 3.6, std('#f2b8c0', 0.8), 0, 2.76, -2, scene); tc.rotation.x = -Math.PI / 2;
  const chairs = []; for (const x of [-4.0, 4.0]) { const c = new THREE.Group(); c.position.set(x, 0, -2); c.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(c); box(1.8, 0.25, 1.8, std('#b5835a'), 0, 1.9, 0, c); box(1.8, 2.6, 0.25, std('#b5835a'), 0, 3.2, -0.8, c); for (const a of [-0.75, 0.75]) for (const b of [-0.75, 0.75]) box(0.15, 1.9, 0.15, std('#6d4426'), a, 0.95, b, c); chairs.push(c); }
  const bt = makeBunting(-7, 7, 7.6, -6.8, 18); scene.add(bt);
  const gift = makeGift(0.9, '#8e24aa', '#fdd835'); gift.position.set(2.2, 2.76, -2.3); scene.add(gift);
  const d = new THREE.DirectionalLight('#fff1d6', 2.0); d.position.set(5, 10, 7); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc = d.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 40; scene.add(d);
  scene.add(new THREE.HemisphereLight('#fff4e0', '#8a6a4a', 1.0)); const p = new THREE.PointLight('#ffe8c8', 6, 20, 1.5); p.position.set(0, 7, 3); scene.add(p);
  return { chairs, gift };
}
void makeBed; void makeFlowers;
