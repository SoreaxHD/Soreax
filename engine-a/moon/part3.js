// Episode 9: Ouroboros, part 3 (the lost god): the sphere of darkness, LoopKid's halo and smile, the voice in his head,
// the golden light-serpent that becomes the king's prison, and the serpent's neck when it lifts its head off its tail.
import { THREE, rng, clamp } from './lib.js';
import { canvasTex } from './refund.js';

const keep = (m) => { m.userData.keep = true; return m; };
const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
const glowTex = (inner, outer) => canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, inner); g.addColorStop(0.4, outer); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

// a rim that glows where the surface turns away from the camera (fresnel), added on top
function rimMat(color, power = 2.5, strength = 1.6) {
  return keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), ${power.toFixed(2)}); gl_FragColor = vec4(col * f * ${strength.toFixed(2)} * k, 1.0); }` }));
}

// ---------- the sphere of darkness: a black core, a purple rim, a turning disc and dust spiralling in ----------
export function makeDarkOrb(R = 14) {
  const g = new THREE.Group();
  const core = add(new THREE.SphereGeometry(R, 48, 32), keep(new THREE.MeshBasicMaterial({ color: '#030106' })), g);
  const rim = rimMat('#b04dff', 2.2, 2.2), rimM = add(new THREE.SphereGeometry(R * 1.06, 48, 32), rim, g);
  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex('rgba(150,40,255,0.0)', 'rgba(130,30,230,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const HS = R < 2 ? 1.6 : 3.6; if (R < 2) halo.material.opacity = 0.45; halo.scale.setScalar(R * HS); g.add(halo);
  const disc = add(new THREE.RingGeometry(R * 1.15, R * 2.1, 64), keep(new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c) => { c.translate(128, 128); for (let i = 0; i < 9; i++) { c.rotate(0.7); c.strokeStyle = `rgba(${170 + i * 8},${40 + i * 6},255,${0.5 - i * 0.04})`; c.lineWidth = 10 - i; c.beginPath(); c.arc(0, 0, 70 + i * 6, 0, 2.4); c.stroke(); } }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.8 })), g);
  disc.rotation.x = Math.PI / 2 - 0.35;
  const N = 600, r = rng(3), pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [r() * Math.PI * 2, r(), (r() - 0.5) * 0.6]);
  const dust = new THREE.Points(new THREE.BufferGeometry(), keep(new THREE.PointsMaterial({ color: '#c27bff', size: 0.05 * R, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
  dust.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dust.frustumCulled = false; g.add(dust);
  const light = new THREE.PointLight('#8a2be2', 0, R * 12, 1.2); g.add(light); const LI = 5 * R * R;
  g.userData.tick = (t, k) => { g.visible = k > 0.002; const s = Math.max(0.001, k); core.scale.setScalar(s); rimM.scale.setScalar(s); halo.scale.setScalar(R * HS * s); disc.scale.setScalar(s);
    rim.uniforms.k.value = 0.7 + 0.3 * Math.sin(t * 5); disc.rotation.z = t * 0.6; light.intensity = LI * k;
    for (let i = 0; i < N; i++) { const [a, u, h] = seed[i]; const f = (u + t * 0.25) % 1, rr = R * s * (1.2 + 2.6 * (1 - f)), aa = a + t * 1.4 + f * 4; pos[i * 3] = Math.cos(aa) * rr; pos[i * 3 + 1] = h * rr * 0.5; pos[i * 3 + 2] = Math.sin(aa) * rr; }
    dust.geometry.attributes.position.needsUpdate = true; dust.material.opacity = 0.85 * k; };
  return g;
}

// ---------- LoopKid's halo (head-slot units: the block head is 1.32 wide, its top at y = 1.22) ----------
export function makeHalo() {
  const g = new THREE.Group(); g.position.set(0, 1.95, -0.1); g.rotation.x = Math.PI / 2 - 0.25;
  const m = keep(new THREE.MeshStandardMaterial({ color: '#ffd54f', emissive: '#ffb300', emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.4, transparent: true }));
  add(new THREE.TorusGeometry(0.62, 0.07, 12, 48), m, g);
  const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex('rgba(255,230,150,0.9)', 'rgba(255,190,60,0.35)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  glow.scale.setScalar(2.4); g.add(glow);
  g.userData.set = (k) => { g.visible = k > 0.01; m.opacity = k; glow.material.opacity = 0.8 * k; g.scale.setScalar(0.6 + 0.4 * k); };
  return g;
}

// ---------- a calm smile over the painted mouth (head-slot units) ----------
export function makeSmile() {
  const g = new THREE.Group(); g.position.set(0, 0.36, 0.635);
  const arc = add(new THREE.TorusGeometry(0.17, 0.028, 8, 24, Math.PI * 0.8), keep(new THREE.MeshBasicMaterial({ color: '#3b1717' })), g); arc.rotation.z = Math.PI + Math.PI * 0.1;
  const patch = add(new THREE.CircleGeometry(0.12, 16), keep(new THREE.MeshStandardMaterial({ color: '#f2cdb6', roughness: 0.85 })), g, 0, -0.07, -0.002); patch.scale.set(1.3, 0.45, 1); // hides the painted frown
  g.visible = false; return g;
}

// ---------- golden rings that ripple out from LoopKid's head while the serpent speaks ----------
export function makeRipples() {
  const g = new THREE.Group(); const rings = [];
  for (let i = 0; i < 4; i++) { const m = add(new THREE.TorusGeometry(1, 0.06, 8, 64), keep(new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), g); rings.push(m); }
  g.userData.tick = (t, k) => { g.visible = k > 0.01; rings.forEach((m, i) => { const f = (t * 0.6 + i / 4) % 1; m.scale.setScalar(0.8 + f * 3.2); m.material.opacity = k * (1 - f); m.rotation.x = Math.sin(t + i) * 0.25; m.rotation.y = Math.cos(t * 0.7 + i) * 0.25; }); };
  return g;
}

// ---------- the prison: golden light-serpents coiling up around a point, then a ring that bites its tail ----------
export function makeLightCoil({ R = 3.0, H = 9, turns = 3.2, n = 2 } = {}) {
  const g = new THREE.Group(); const mat = keep(new THREE.MeshStandardMaterial({ color: '#ffca28', emissive: '#ff9f00', emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.2 }));
  const coils = [];
  for (let c = 0; c < n; c++) { const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, a = c * Math.PI + u * turns * Math.PI * 2; const rr = R * (1 + 0.25 * Math.sin(u * Math.PI)); pts.push(new THREE.Vector3(Math.cos(a) * rr, 0.2 + u * H, Math.sin(a) * rr)); }
    const curve = new THREE.CatmullRomCurve3(pts); const geo = new THREE.TubeGeometry(curve, 320, 0.24, 10, false); const m = add(geo, mat, g);
    const head = add(new THREE.SphereGeometry(0.55, 16, 12), mat, g); head.scale.set(1, 0.8, 1.5); coils.push({ m, curve, head, count: geo.index.count }); }
  // the closing ring at chest height
  const ringCurve = new THREE.EllipseCurve(0, 0, R * 1.15, R * 1.15, 0, Math.PI * 2 - 0.25); const rp = ringCurve.getPoints(120).map((p) => new THREE.Vector3(p.x, 4.6, p.y));
  const rgeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 200, 0.3, 12, false); const ring = add(rgeo, mat, g); const rhead = add(new THREE.SphereGeometry(0.7, 16, 12), mat, g); rhead.scale.set(1, 0.8, 1.5);
  const light = new THREE.PointLight('#ffb300', 0, 40, 1.4); light.position.y = 5; g.add(light);
  const Z = new THREE.Vector3(0, 0, 1), rc = new THREE.CatmullRomCurve3(rp);
  // orient by quaternion (lookAt on these produced NaNs that blacked out the whole frame through the bloom)
  const place = (head, curve, u) => { const uu = clamp(u, 0.001, 0.999); const p = curve.getPointAt(uu), d = curve.getTangentAt(uu).normalize(); head.position.copy(p); if (Number.isFinite(d.x) && d.lengthSq() > 0.5) head.quaternion.setFromUnitVectors(Z, d); };
  g.userData.set = (k, kr, t) => { g.visible = k > 0.001; for (const c of coils) { const u = clamp(k); c.m.geometry.setDrawRange(0, Math.floor((u * c.count) / 6) * 6); c.head.visible = u > 0.01 && u < 0.999; place(c.head, c.curve, u); }
    const ur = clamp(kr); ring.visible = ur > 0.001; ring.geometry.setDrawRange(0, Math.floor((ur * rgeo.index.count) / 6) * 6); rhead.visible = ur > 0.01; place(rhead, rc, ur);
    mat.emissiveIntensity = 0.5 + 0.15 * Math.sin(t * 6); light.intensity = 45 * Math.max(k, ur); };
  return g;
}

// ---------- the serpent's neck: a chain of scaly spheres from the end of the body up to the lifted head ----------
export function makeNeck(mat, n = 22, r = 6.3) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), mat, n); im.castShadow = true; im.frustumCulled = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  im.userData.set = (base, ctrl, top) => { for (let i = 0; i < n; i++) { const u = i / (n - 1); a.copy(base).lerp(ctrl, u); b.copy(ctrl).lerp(top, u); P.copy(a).lerp(b, u); S.setScalar(r * (1 - 0.06 * u)); M.compose(P, Q, S); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
  return im;
}

// ---------- light flowing from the god to the ring he is making ----------
export function makeStream(N = 500) {
  const pos = new Float32Array(N * 3), r = rng(17), seeds = Array.from({ length: N }, () => [r(), r(), r()]);
  const pts = new THREE.Points(new THREE.BufferGeometry(), keep(new THREE.PointsMaterial({ map: glowTex('rgba(255,250,220,1)', 'rgba(255,200,80,0.6)'), size: 7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe0a0' })));
  pts.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pts.frustumCulled = false;
  pts.userData.set = (t, k, from, ringAt) => { pts.visible = k > 0.01; pts.material.opacity = k; for (let i = 0; i < N; i++) { const [s, ph, h] = seeds[i]; const f = (ph + t * 0.45) % 1; const to = ringAt(s); const x = from.x + (to.x - from.x) * f, z = from.z + (to.z - from.z) * f; const y = from.y + (to.y - from.y) * f + Math.sin(f * Math.PI) * (30 + h * 30); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; } pts.geometry.attributes.position.needsUpdate = true; };
  return pts;
}
