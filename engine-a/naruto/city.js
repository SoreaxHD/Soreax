// Episode 11 (Gojo): the plaza, the crowd, Infinity and its effects.
// The plaza is a tiled disc (radius PR) around the origin, where Gojo stands facing +z. A banner stands behind him (-z),
// the crowd fills rings around him, a ring of city blocks stands beyond. One taller block (GB, in front of Gojo, behind
// the crowd) has a flat roof: Geto appears on it at the end.
import { THREE, rng, plane, concreteTex, asphaltTex, makeStreetLamp, addClouds } from './lib.js';
import { mesh, skySphere, SKY_DAY } from './lib2.js';
import { canvasTex } from './refund.js';

const std = (color, rough = 0.6, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const keep = (m) => { m.userData.keep = true; return m; };
export const PR = 44;
export const GB = new THREE.Vector3(26, 0, 40), GBH = 24, GBW = 15, GBD = 12; // Geto's block: position, height, width, depth
export const GB_RY = Math.atan2(-GB.x, -GB.z); // its local +z faces the plaza
// a point on Geto's roof, in world space (local: x across the front, z from the centre towards the plaza)
export const roofPoint = (x = 0, z = GBD / 2 - 1.0) => new THREE.Vector3(x, GBH, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), GB_RY).add(GB);

const WIN = (wall, glass, lit) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 6, w, 6);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const X = 14 + x * 64, Y = 14 + y * 64; g.fillStyle = '#e9e4da'; g.fillRect(X - 3, Y - 3, 42, 46); g.fillStyle = glass; g.fillRect(X, Y, 36, 40); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X + 3, Y + 3, 10, 34); if (lit && (x + y) % 2) { g.fillStyle = 'rgba(255,220,150,0.5)'; g.fillRect(X, Y, 36, 40); } }
});
function building(parent, { w, h, d, wall, glass = '#5d7fa3', roof = '#7d7a75', x, z, ry, tank = false }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const t = WIN(wall, glass, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.round(w / 6), Math.round(h / 6));
  const side = std('#fff', 0.85, 0, { map: t }), top = std(roof, 0.9);
  mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side], 0, h / 2, 0, g);
  const pm = std(wall, 0.8); pm.color.multiplyScalar(0.85);
  for (const [px, pz, pw, pd] of [[0, d / 2 - 0.2, w, 0.4], [0, -d / 2 + 0.2, w, 0.4], [w / 2 - 0.2, 0, 0.4, d], [-w / 2 + 0.2, 0, 0.4, d]]) mesh(new THREE.BoxGeometry(pw, 0.9, pd), pm, px, h + 0.45, pz, g);
  if (tank) { const tm = std('#8d6e63', 0.8); for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 6), std('#424242', 0.6), -3.5 + lx, h + 1.2, -2.5 + lz, g);
    mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.6, 16), tm, -3.5, h + 3.7, -2.5, g); mesh(new THREE.ConeGeometry(1.75, 1.0, 16), std('#5d4037', 0.8), -3.5, h + 5.5, -2.5, g);
    mesh(new THREE.BoxGeometry(2.2, 1.6, 1.8), std('#9e9e9e', 0.7), 3.8, h + 0.8, -3.0, g); }
  return g;
}

// ---------- the city ----------
export function buildCity(scene, { rain = false } = {}) {
  if (rain) { scene.background = new THREE.Color('#58616b'); scene.fog = new THREE.Fog('#58616b', 20, 120); }
  else { skySphere(scene, SKY_DAY); scene.fog = new THREE.Fog('#cfe3f5', 140, 420); }
  const outer = plane(900, 900, std('#fff', 0.95, 0, { map: asphaltTex([60, 60]) }), 0, -0.04, 0, scene); outer.rotation.x = -Math.PI / 2;
  const tiles = concreteTex([22, 22], rain ? '#6e6c69' : '#c9c1b3'); const plaza = mesh(new THREE.CircleGeometry(PR + 4, 72), std('#fff', rain ? 0.25 : 0.85, 0, { map: tiles }), 0, 0, 0, scene); plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const ring = mesh(new THREE.RingGeometry(3.4, 4.0, 48), std(rain ? '#4e4b48' : '#a89c88', 0.8), 0, 0.01, 0, scene); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
  // the ring of blocks
  const r = rng(11); const pal = ['#e8d9c4', '#d7c4a8', '#c9d3dc', '#e3c9b8', '#d9d2c3', '#bfc9b4', '#e6dcc8', '#cdb79e'];
  for (let a = 0; a < Math.PI * 2; a += 0.21 + r() * 0.06) {
    const ga = Math.atan2(GB.x, GB.z); let da = Math.abs(((a - ga + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da < 0.22) continue;
    const rr = 58 + r() * 10, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    building(scene, { w: 11 + r() * 6, h: 12 + r() * 20, d: 10 + r() * 4, wall: pal[(r() * pal.length) | 0], x, z, ry: Math.atan2(-x, -z) });
    if (r() < 0.7) { const x2 = Math.sin(a + 0.1) * (rr + 18), z2 = Math.cos(a + 0.1) * (rr + 18); building(scene, { w: 12 + r() * 6, h: 26 + r() * 26, d: 12, wall: pal[(r() * pal.length) | 0], glass: '#4f6f8f', x: x2, z: z2, ry: Math.atan2(-x2, -z2) }); }
  }
  building(scene, { w: GBW, h: GBH, d: GBD, wall: '#cfc3b0', glass: '#4d6a87', roof: '#6f6b66', x: GB.x, z: GB.z, ry: GB_RY, tank: true });
  // lamps around the plaza
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.31; const l = makeStreetLamp(false); l.position.set(Math.sin(a) * (PR + 2), 0, Math.cos(a) * (PR + 2)); l.rotation.y = a + Math.PI; scene.add(l); }
  if (!rain) addClouds(scene, [[-120, 110, -260, 3.2, 1], [80, 130, -300, 3.6, 2], [220, 120, -120, 3, 3], [-240, 120, 60, 3.4, 4], [60, 140, 300, 3.8, 5], [-90, 125, 260, 3, 6]]);
  // light
  const d = new THREE.DirectionalLight(rain ? '#c9d6e6' : '#fff1dc', rain ? 1.0 : 2.3); d.position.set(30, 60, 45); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
  const sc = d.shadow.camera; sc.left = sc.bottom = -48; sc.right = sc.top = 48; sc.near = 1; sc.far = 220; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; scene.add(d, d.target);
  scene.add(new THREE.HemisphereLight(rain ? '#aab6c4' : '#d6e8ff', rain ? '#3a3a3a' : '#6b5d48', rain ? 1.1 : 0.95));
  return { sun: d };
}

// ---------- the banner behind Gojo ----------
export function makeBanner() {
  const g = new THREE.Group();
  const t = canvasTex(1024, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#152a6b'); gr.addColorStop(1, '#0b1640'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#7fd8ff'; c.lineWidth = 14; c.strokeRect(18, 18, w - 36, h - 36); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffffff'; c.font = '900 120px Inter'; c.fillText('TOUCH ME', w / 2, 150); c.fillStyle = '#ffd54f'; c.font = '900 150px Inter'; c.fillText('$10,000,000', w / 2, 330); c.fillStyle = '#9fe3ff'; c.font = '700 44px Inter'; c.fillText('ANYONE. ANY POWER. ONE TRY.', w / 2, 446); });
  const cloth = mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }), 0, 10.5, 0, g);
  for (const x of [-7.3, 7.3]) mesh(new THREE.CylinderGeometry(0.22, 0.26, 14.6, 10), std('#37474f', 0.4, 0.6), x, 7.3, 0, g);
  return g;
}

// ---------- Infinity: a faint blue shell around Gojo that ripples where something is stopped ----------
export function makeInfinity(R = [2.7, 3.9, 2.7]) {
  const mat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uK: { value: 0 }, uTime: { value: 0 }, uHit: { value: new THREE.Vector3(0, 0, 1) }, uAge: { value: 99 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main(){ vL = normalize(position); vec4 w = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: `uniform float uK; uniform float uTime; uniform vec3 uHit; uniform float uAge; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.6);
        float d = acos(clamp(dot(vL, normalize(uHit)), -1.0, 1.0));
        float rr = uAge * 1.6; float ring = exp(-pow((d - rr) / 0.09, 2.0)) * exp(-uAge * 1.8);
        float spot = exp(-pow(d / 0.22, 2.0)) * (0.15 + 0.1 * sin(uTime * 9.0)) * step(uAge, 50.0);
        float lines = 0.5 + 0.5 * sin((vL.y * 18.0 + uTime * 1.5));
        float a = uK * (0.04 + 0.42 * f * (0.75 + 0.25 * lines)) + ring * 1.4 + spot * uK;
        gl_FragColor = vec4(vec3(0.42, 0.84, 1.0) * a, a); }`,
  }));
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); s.scale.set(...R); s.renderOrder = 5;
  const g = new THREE.Group(); g.add(s); g.userData.R = R;
  // the point on the shell in the direction of a world point (for stopping hands, balls, rain)
  g.userData.surface = (from) => { const c = g.getWorldPosition(new THREE.Vector3()); const v = from.clone().sub(c); const k = 1 / Math.sqrt((v.x / R[0]) ** 2 + (v.y / R[1]) ** 2 + (v.z / R[2]) ** 2); return c.add(v.multiplyScalar(k)); };
  g.userData.set = (k, t, hitWorld = null, age = 99) => { g.visible = k > 0.005 || age < 3; mat.uniforms.uK.value = k; mat.uniforms.uTime.value = t; mat.uniforms.uAge.value = age;
    if (hitWorld) { const c = g.getWorldPosition(new THREE.Vector3()); const v = hitWorld.clone().sub(c); mat.uniforms.uHit.value.set(v.x / R[0], v.y / R[1], v.z / R[2]).normalize(); } };
  return g;
}

// ---------- the shell shattering into blue shards ----------
export function makeShards(R = [2.7, 3.9, 2.7], n = 260) {
  const geo = new THREE.TetrahedronGeometry(0.22, 0); const mat = keep(new THREE.MeshStandardMaterial({ color: '#bff0ff', emissive: '#4fc3ff', emissiveIntensity: 1.6, roughness: 0.2, transparent: true }));
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; const r = rng(77);
  const pts = Array.from({ length: n }, () => { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); const dir = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)); return { p: new THREE.Vector3(dir.x * R[0], dir.y * R[1], dir.z * R[2]), v: dir.clone().multiplyScalar(2.5 + r() * 5).add(new THREE.Vector3(0, 1.5, 0)), rot: new THREE.Vector3(r() * 6, r() * 6, r() * 6), sc: 0.6 + r() * 1.2 }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  m.userData.set = (u) => { m.visible = u > 0 && u < 2.2; if (!m.visible) return; mat.opacity = Math.max(0, 1 - u / 2.2);
    pts.forEach((p, i) => { P.copy(p.p).addScaledVector(p.v, u).add(new THREE.Vector3(0, -4.9 * u * u * 0.6, 0)); Q.setFromEuler(E.set(p.rot.x * u * 3, p.rot.y * u * 3, p.rot.z)); M.compose(P, Q, S.setScalar(p.sc)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; };
  return m;
}

// ---------- rain that stops on the shell ----------
export function makeRain(center, R = [2.7, 3.9, 2.7], n = 1400, area = 14, top = 16) {
  const geo = new THREE.CylinderGeometry(0.012, 0.012, 0.45, 4); const mat = keep(new THREE.MeshBasicMaterial({ color: '#d6ebff', transparent: true, opacity: 0.35, depthWrite: false }));
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; const r = rng(5);
  const drops = Array.from({ length: n }, (_, i) => { const near = i < n * 0.45; const rad = near ? Math.sqrt(r()) * R[0] * 0.98 : R[0] + r() * area; const a = r() * Math.PI * 2; return { x: center.x + Math.cos(a) * rad, z: center.z + Math.sin(a) * rad, ph: r() * top, sp: 16 + r() * 6 }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  m.userData.tick = (t, frozen = 1) => {
    drops.forEach((d, i) => { const dx = (d.x - center.x) / R[0], dz = (d.z - center.z) / R[2], q = dx * dx + dz * dz; let y = top - ((t * d.sp + d.ph * 3) % top);
      if (q < 1) { const ys = center.y + R[1] * Math.sqrt(1 - q) + 0.25; if (y < ys) y = frozen > 0.5 ? ys + Math.sin(t * 3 + d.ph) * 0.02 : y; }
      M.compose(P.set(d.x, y, d.z), Q, S); m.setMatrixAt(i, M); });
    m.instanceMatrix.needsUpdate = true; };
  return m;
}

// ---------- a speed trail behind the runner ----------
export function makeTrail() {
  const t = canvasTex(256, 32, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.85)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const g = new THREE.Group(); const mat = keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.18 + (i % 3) * 0.1), mat); p.position.set(-6, 0.8 + i * 0.75, (i % 2 ? 0.4 : -0.4)); g.add(p); }
  g.userData.set = (k) => { g.visible = k > 0.01; mat.opacity = k; };
  return g;
}
