// LoopKid FBX characters for the old engine: same interface as makeChar (root, body, head, armL, armR, legL, legR),
// the group rotations are copied onto the R15 bones every frame by ch.apply().
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

let SRC = null;
const NECK_Y = 4; // the old block characters have their neck pivot at y = 4

export async function loadModel(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const obj = new FBXLoader().parse(buf, '');
  const t0 = performance.now();
  await new Promise((res) => { const chk = () => { let pend = 0; obj.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const img = m.map && m.map.image; if (m.map && (!img || (img instanceof HTMLImageElement && !(img.complete && img.naturalWidth > 0)))) pend++; } }); if (!pend || performance.now() - t0 > 8000) res(); else setTimeout(chk, 50); }; chk(); });
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const conv = (s) => { const m = new THREE.MeshStandardMaterial({ name: s.name, color: s.color ? s.color.clone() : new THREE.Color('#fff'), map: s.map || null, roughness: 0.75, metalness: 0, alphaTest: s.map ? 0.5 : 0 }); if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; return m; };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
  SRC = obj;
}
export const hasModel = () => !!SRC;

// per-character looks on the one LoopKid model: LoopKid as he is; everyone else without cap, goggles, katanas and the
// model's hair and face, with a drawn face (expressions, blinking), their own hair and clothes split by body part
const GEAR = ['Cap', 'Goggle', 'Katana', 'Hair'];
const P = (shirt, arms, fore, legs, feet, shirtCol, shoe) => ({ hide: GEAR, colors: { LK_Suit_Black: shirt, LK_Shirt_White: shirtCol || arms, LK_Shoe_White: shoe || feet }, parts: { torso: shirt, upperArms: arms, forearms: fore, hands: 'SKIN', legs, feet }, face: true });
export const STYLES = {
  loopkid: {},
  bro: P('#2f9d3a', '#2f9d3a', 'SKIN', '#3b5ba8', '#f4f4f4'),
  dad: P('#3b4650', '#3b4650', '#3b4650', '#2b2f36', '#1e1e1e', '#a9c8e8', '#2a2a2a'),
  dad2: P('#00897b', '#00897b', '#00897b', '#263238', '#1e1e1e', '#b2dfdb', '#2a2a2a'),
  mom: P('#f9c74f', '#f9c74f', 'SKIN', '#9ec3e6', '#f4f4f4', '#fff3d6', '#f4f4f4'),
  n1: P('#5e35b1', '#5e35b1', '#5e35b1', '#212121', '#212121', '#7e57c2', '#f4f4f4'),
  n2: P('#ef6c00', '#ef6c00', 'SKIN', '#5d4037', '#f4f4f4', '#ffe0b2', '#f4f4f4'),
};

const partOf = (b) => /Hand/.test(b) ? 'hands' : /LowerArm/.test(b) ? 'forearms' : /UpperArm/.test(b) ? 'upperArms' : /Foot/.test(b) ? 'feet' : /Leg/.test(b) ? 'legs' : 'torso';
function splitParts(m, colors) {
  const geo = m.geometry.clone(), mats = m.material.slice();
  const ix = geo.getIndex(), gx = (i) => (ix ? ix.getX(i) : i), si = geo.getAttribute('skinIndex'), sw = geo.getAttribute('skinWeight');
  const names = m.skeleton.bones.map((b) => b.name);
  const vp = (v) => { let best = 0, w = -1; for (let c = 0; c < 4; c++) { const x = sw.getComponent(v, c); if (x > w) { w = x; best = si.getComponent(v, c); } } return partOf(names[best]); };
  const pm = new Map(), out = [], groups = [];
  for (const g of geo.groups) {
    const mat = mats[g.materialIndex];
    if (!mat.name.includes('Suit')) { groups.push([out.length, g.count, g.materialIndex]); for (let i = g.start; i < g.start + g.count; i++) out.push(gx(i)); continue; }
    const by = new Map();
    for (let i = g.start; i < g.start + g.count; i += 3) {
      const a = gx(i), b = gx(i + 1), c = gx(i + 2), pa = vp(a), pb = vp(b), pc = vp(c), p = pa === pb || pa === pc ? pa : pb === pc ? pb : pa;
      let mi = g.materialIndex; const col = colors[p];
      if (col) { if (!pm.has(p)) { const x = mat.clone(); x.name = mat.name + '_' + p; x.color.set(col); mats.push(x); pm.set(p, mats.length - 1); } mi = pm.get(p); }
      if (!by.has(mi)) by.set(mi, []); const arr = by.get(mi); arr.push(a, b, c);
    }
    for (const [mi, tri] of by) { groups.push([out.length, tri.length, mi]); for (const t of tri) out.push(t); }
  }
  geo.setIndex(out); geo.clearGroups(); for (const [a, b, c] of groups) geo.addGroup(a, b, c);
  m.geometry = geo; m.material = mats;
}

// the head material group in world space (skinning applied), and its bounds
function headPart(model) {
  const pts = [], v = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isMesh || !Array.isArray(m.material)) return;
    const pos = m.geometry.getAttribute('position'), ix = m.geometry.getIndex();
    for (const g of m.geometry.groups) { if (!m.material[g.materialIndex].name.includes('Head')) continue;
      for (let i = g.start; i < g.start + g.count; i++) { const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(pos, k); if (m.isSkinnedMesh) m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld); pts.push(v.x, v.y, v.z); } }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.computeVertexNormals(); geo.computeBoundingBox();
  return { mesh: new THREE.Mesh(geo), box: geo.boundingBox.clone() };
}

export function makeModelChar(style, { scale = 1, skin = '#f0c29b', hair = null, faceTex = null, expr = 'neutral' } = {}) {
  const st = STYLES[style] || {};
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const grp = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); body.add(g); return g; };
  const legL = grp(-0.5, 2), legR = grp(0.5, 2), armL = grp(-1.5, 4), armR = grp(1.5, 4), head = grp(0, 4);
  const torso = new THREE.Object3D(); body.add(torso);
  const model = cloneSkinned(SRC);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const one = (m) => { const c = m.clone(); if (st.hide && st.hide.some((h) => c.name.includes(h))) c.visible = false; const col = st.colors && st.colors[c.name]; if (col) c.color.set(col); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  const sk = (c) => (c === 'SKIN' ? skin : c);
  if (st.parts) { const parts = {}; for (const k in st.parts) parts[k] = sk(st.parts[k]); model.traverse((o) => { if (o.isSkinnedMesh && Array.isArray(o.material)) splitParts(o, parts); }); }
  if (st.face) model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name.includes('Head')) { m.map = null; m.color.set(skin); } });
  const holder = new THREE.Group(); holder.add(model); body.add(holder);
  root.updateMatrixWorld(true);
  const bones = {}; model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const box = new THREE.Box3().setFromObject(model, true);
  const neckY = bones.Head.getWorldPosition(new THREE.Vector3()).y;
  const s = NECK_Y / (neckY - box.min.y);
  holder.scale.setScalar(s); holder.position.y = -box.min.y * s;
  root.updateMatrixWorld(true);
  // the block rig faces +Z with its armL at x = -1.5, i.e. the character's RIGHT arm
  const map = [[armL, 'RightUpperArm'], [armR, 'LeftUpperArm'], [legL, 'RightUpperLeg'], [legR, 'LeftUpperLeg'], [head, 'Head']];
  const joints = map.filter(([, n]) => bones[n]).map(([g, n]) => { const b = bones[n]; const w = b.getWorldQuaternion(new THREE.Quaternion()); return { g, b, L: b.quaternion.clone(), W: w, Wi: w.clone().invert() }; });
  const tq = new THREE.Quaternion();
  let faceMat = new THREE.MeshBasicMaterial();
  if (st.face) {
    const { mesh, box: hb } = headPart(model), sz = hb.getSize(new THREE.Vector3()), hbone = bones.Head;
    const side = Math.min(sz.x, sz.y) * 0.92;
    const geo = new DecalGeometry(mesh, new THREE.Vector3((hb.min.x + hb.max.x) / 2, hb.min.y + sz.y * 0.5, hb.max.z), new THREE.Euler(0, 0, 0), new THREE.Vector3(side, side, sz.z * 0.9));
    mesh.geometry.dispose();
    faceMat = new THREE.MeshStandardMaterial({ map: faceTex ? faceTex(expr) : null, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const decal = new THREE.Mesh(geo, faceMat); decal.renderOrder = 2; root.add(decal); root.updateMatrixWorld(true); hbone.attach(decal);
    if (hair) { // the block hair group (made for a 1.32 x 1.22 x 1.22 head whose origin is the neck) stretched to the model head
      const a = new THREE.Group(); a.add(hair); hair.position.set(0, 0, 0);
      a.scale.set(sz.x / 1.32, sz.y / 1.22, sz.z / 1.22); a.position.set((hb.min.x + hb.max.x) / 2, hb.min.y - 0.05 * sz.y / 1.22, (hb.min.z + hb.max.z) / 2);
      root.add(a); root.updateMatrixWorld(true); hbone.attach(a);
    }
  }
  root.scale.setScalar(scale);
  const ch = { root, body, head, torso, armL, armR, legL, legR, faceMat, expr: 'neutral', seed: Math.random() * 100, busy: false, FS: '', isModel: true,
    setExpr(e) { ch.expr = e; },
    pose() { for (const p of [armL, armR, legL, legR, head]) p.rotation.set(0, 0, 0); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); },
    // L' = L * W^-1 * D * W, D = the group's rotation in body space
    apply() { for (const j of joints) j.b.quaternion.copy(j.L).multiply(tq.copy(j.Wi).multiply(j.g.quaternion).multiply(j.W)); },
  };
  return ch;
}
