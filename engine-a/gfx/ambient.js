// gfx: life in the world and light presets. Everything is a pure function of time (update(t)).
//   dust(scene, …)    sun-lit specks drifting in the air
//   birds(scene, …)   a few birds flapping across the sky
//   leaves(scene, …)  leaves tumbling down and drifting
//   night(scene, …)   moonlight preset for night scenes: cool key with shadows, soft sky fill, warm lamp pools,
//                     and faceFill(cam) - a dim light from the camera side so faces never sink into black
import * as THREE from 'three';

function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const dotTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();

export function dust(scene, center = [0, 3, 0], size = [16, 8, 16], n = 260, color = '#ffe2b0', px = 0.09) {
  const r = rng(31), base = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) base.push([center[0] + (r() - 0.5) * size[0], center[1] + (r() - 0.5) * size[1], center[2] + (r() - 0.5) * size[2], r() * 6.28, 0.3 + r() * 0.7]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: px, map: dotTex(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(pts);
  return (t) => { for (let i = 0; i < n; i++) { const [x, y, z, p, s] = base[i]; pos[i * 3] = x + Math.sin(t * 0.3 * s + p) * 0.6; pos[i * 3 + 1] = y + Math.sin(t * 0.22 * s + p * 2) * 0.4 + t * 0.05 * s; pos[i * 3 + 2] = z + Math.cos(t * 0.27 * s + p) * 0.6; } geo.attributes.position.needsUpdate = true; };
}

export function birds(scene, n = 5, { from = [-90, 34, -80], dir = [1, 0.02, 0.25], speed = 9, spread = 10, color = '#2b2b33' } = {}) {
  const r = rng(53), m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }), list = [];
  const wingGeo = new THREE.PlaneGeometry(1.3, 0.38); wingGeo.translate(0.65, 0, 0);
  for (let i = 0; i < n; i++) { const g = new THREE.Group(), wl = new THREE.Mesh(wingGeo, m), wr = new THREE.Mesh(wingGeo, m); wr.scale.x = -1; g.add(wl, wr); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 4, 8), m); body.rotation.x = Math.PI / 2; g.add(body); scene.add(g);
    list.push({ g, wl, wr, off: [(r() - 0.5) * spread, (r() - 0.5) * spread * 0.4, (r() - 0.5) * spread], ph: r() * 6, sp: speed * (0.85 + r() * 0.3) }); }
  const d = new THREE.Vector3(...dir).normalize();
  return (t) => { for (const b of list) { b.g.position.set(from[0] + b.off[0] + d.x * b.sp * t, from[1] + b.off[1] + d.y * b.sp * t + Math.sin(t * 1.3 + b.ph) * 0.6, from[2] + b.off[2] + d.z * b.sp * t); b.g.lookAt(b.g.position.clone().add(d));
    const f = Math.sin(t * 11 + b.ph) * 0.7; b.wl.rotation.z = f; b.wr.rotation.z = -f; } };
}

const leafTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 64; c.height = 44; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, 22); g.quadraticCurveTo(30, -6, 62, 22); g.quadraticCurveTo(30, 50, 2, 22); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(4, 22); g.lineTo(60, 22); g.stroke(); return (t = new THREE.CanvasTexture(c)); }; })();
export function leaves(scene, center = [0, 0, 0], size = [20, 14, 20], n = 40, colors = ['#e8a33c', '#d9662b', '#9cb84a', '#c9452e']) {
  const r = rng(77), list = [], geo = new THREE.PlaneGeometry(0.2, 0.14), lt = leafTex();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], map: lt, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 })); m.castShadow = true; scene.add(m);
    list.push({ m, x: center[0] + (r() - 0.5) * size[0], z: center[2] + (r() - 0.5) * size[2], y0: center[1] + r() * size[1], fall: 0.6 + r() * 0.6, ph: r() * 6.28, h: size[1] }); }
  return (t) => { for (const l of list) { const y = ((l.y0 - t * l.fall) % l.h + l.h) % l.h + 0.05; l.m.position.set(l.x + Math.sin(t * 1.4 + l.ph) * 0.8 + t * 0.6, y, l.z + Math.cos(t * 1.1 + l.ph) * 0.6); l.m.rotation.set(t * 2.1 + l.ph, t * 1.3 + l.ph * 2, Math.sin(t * 2 + l.ph) * 0.8); } };
}

// night lighting: call instead of addSun; lamps = [[x, y, z], …] light pools under street lamps
export function night(scene, { moonPos = [60, 90, -80], target = [0, 0, 0], size = 45, lamps = [] } = {}) {
  const moon = new THREE.DirectionalLight('#a9bdff', 1.7); moon.position.set(...moonPos); moon.target.position.set(...target); moon.castShadow = true; moon.userData.keep = true;
  moon.shadow.mapSize.set(4096, 4096); const c = moon.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 300; scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight('#4a5c9c', '#1a1a24', 0.9));
  const rim = new THREE.DirectionalLight('#7f9cff', 0.7); rim.position.set(-moonPos[0], moonPos[1] * 0.5, -moonPos[2]); rim.userData.keep = true; scene.add(rim); // separates characters from the dark background
  for (const [x, y, z] of lamps) { const p = new THREE.PointLight('#ffc477', 30, 16, 1.6); p.position.set(x, y, z); scene.add(p);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false })); bulb.position.set(x, y, z); scene.add(bulb); }
  scene.userData.env = 0.12; return moon;
}
export function faceFill(scene, color = '#ffd8b8', intensity = 6) { const p = new THREE.PointLight(color, intensity, 22, 1.5); p.userData.keep = true; scene.add(p);
  return (cam, target) => { p.position.copy(cam.position).lerp(target, 0.35).add(new THREE.Vector3(0, 1.2, 0)); }; }
