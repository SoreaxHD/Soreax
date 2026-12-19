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
// Schutzengel cast (shots.js): every side character its own colours; hair and face come from makeChar's options
export const STYLES = {
  loopkid: {},
  dad: P('#3d5a80', '#3d5a80', '#3d5a80', '#5d4037', '#2a2a2a', '#dfe7f0', '#2a2a2a'),
  mom: P('#f06292', '#f06292', 'SKIN', '#9ec3e6', '#f4f4f4', '#ffe0ec', '#f4f4f4'),
  man: P('#fb8c00', '#fb8c00', '#fb8c00', '#2d3e66', '#f4f4f4', '#ffe0b2', '#f4f4f4'),
  officer: P('#1a237e', '#1a237e', '#1a237e', '#1a237e', '#111111', '#283593', '#111111'),
  mayor: P('#161616', '#161616', '#161616', '#161616', '#111111', '#3c3c3c', '#111111'),
  girl: P('#ffd54f', '#ffd54f', 'SKIN', '#5e35b1', '#f4f4f4', '#ff7043', '#f4f4f4'),
};
// a look built from makeChar options (shirt, pattern, accent, pants, shoes): crowds, angels, passers-by
export function autoStyle(o) {
  const shirt = o.shirt || '#c0392b', long = ['hoodie', 'buttons', 'sweater'].includes(o.pattern), shoes = o.shoes || '#f4f4f4';
  return P(shirt, shirt, long ? shirt : 'SKIN', o.pants || '#2d3e66', shoes, shirt, shoes); // LK_Shirt_White is the sleeves too: same colour as the shirt
}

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

// bounds (body space, skinning applied) of the vertices that follow the torso bones most
function torsoBox(model) {
  const box = new THREE.Box3(), v = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, pos = g.getAttribute('position'), ix = g.getIndex(), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), names = m.skeleton.bones.map((b) => b.name);
    const mats = [].concat(m.material), groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : pos.count, materialIndex: 0 }];
    const seen = new Set();
    for (const gr of groups) {
      if (GEAR.some((n) => (mats[gr.materialIndex] || mats[0]).name.includes(n))) continue; // no katanas, caps, goggles
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const k = ix ? ix.getX(i) : i; if (seen.has(k)) continue; seen.add(k);
        let best = 0, w = -1; for (let c = 0; c < 4; c++) { const x = sw.getComponent(k, c); if (x > w) { w = x; best = si.getComponent(k, c); } }
        if (!/Torso/.test(names[best])) continue;
        v.fromBufferAttribute(pos, k); m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld); box.expandByPoint(v);
      }
    }
  });
  return box;
}

export function makeModelChar(style, { scale = 1, skin = '#f0c29b', hair = null, faceTex = null, expr = 'neutral' } = {}) {
  const st = (typeof style === 'object' && style) || STYLES[style] || {};
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const grp = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); body.add(g); return g; };
  const legL = grp(-0.5, 2), legR = grp(0.5, 2), armL = grp(-1.5, 4), armR = grp(1.5, 4), head = grp(0, 4);
  // gfx: elbows, knees and the chest; only their rotation is used (copied onto the lower arm / leg and upper torso bones)
  const foreL = new THREE.Group(), foreR = new THREE.Group(), shinL = new THREE.Group(), shinR = new THREE.Group(), chest = new THREE.Group();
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
  const map = [[armL, 'RightUpperArm'], [armR, 'LeftUpperArm'], [legL, 'RightUpperLeg'], [legR, 'LeftUpperLeg'], [head, 'Head'],
    [foreL, 'RightLowerArm'], [foreR, 'LeftLowerArm'], [shinL, 'RightLowerLeg'], [shinR, 'LeftLowerLeg'], [chest, 'UpperTorso']];
  const joints = map.filter(([, n]) => bones[n]).map(([g, n]) => { const b = bones[n]; const w = b.getWorldQuaternion(new THREE.Quaternion()); return { g, b, L: b.quaternion.clone(), W: w, Wi: w.clone().invert() }; });
  const tq = new THREE.Quaternion();
  let faceMat = new THREE.MeshBasicMaterial();
  const { mesh, box: hb } = headPart(model), sz = hb.getSize(new THREE.Vector3()), hbone = bones.Head;
  // headSlot: block-head space (a 1.32 x 1.22 x 1.22 head whose origin is the neck) stretched onto the model head, on the
  // head bone; hair, caps, helmets and halos made for the block head go in here
  const headSlot = new THREE.Group();
  headSlot.scale.set(sz.x / 1.32, sz.y / 1.22, sz.z / 1.22); headSlot.position.set((hb.min.x + hb.max.x) / 2, hb.min.y - 0.05 * sz.y / 1.22, (hb.min.z + hb.max.z) / 2);
  root.add(headSlot); root.updateMatrixWorld(true); hbone.attach(headSlot);
  if (st.face) {
    // gfx: the model head has LoopKid's eye creases modelled in; drawn faces showed them as thin "glasses" lines. The side
    // cast gets a clean rounded head of the same size instead (a lathe: round, bevelled top and bottom), on the head bone.
    model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name.includes('Head')) m.visible = false; });
    const R = sz.x / 2, Hh = sz.y, bv = R * 0.34, prof = [new THREE.Vector2(0, -Hh / 2)];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI / 2; prof.push(new THREE.Vector2(R - bv + Math.cos(a) * bv, -Hh / 2 + bv + Math.sin(a) * bv)); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; prof.push(new THREE.Vector2(R - bv + Math.cos(a) * bv, Hh / 2 - bv + Math.sin(a) * bv)); }
    prof.push(new THREE.Vector2(0, Hh / 2));
    const hm = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55 }));
    hm.scale.z = sz.z / sz.x; hm.position.set((hb.min.x + hb.max.x) / 2, hb.min.y + Hh / 2, (hb.min.z + hb.max.z) / 2); hm.castShadow = hm.receiveShadow = true;
    root.add(hm); root.updateMatrixWorld(true); mesh.geometry.dispose(); mesh.geometry = hm.geometry.clone().applyMatrix4(hm.matrixWorld); mesh.updateMatrixWorld(true);
    hbone.attach(hm);
    const side = Math.min(sz.x, sz.y) * 0.92;
    const geo = new DecalGeometry(mesh,new THREE.Vector3((hb.min.x + hb.max.x) / 2, hb.min.y + sz.y * 0.5, hb.max.z), new THREE.Euler(0, 0, 0), new THREE.Vector3(side, side, sz.z * 0.9));
    faceMat = new THREE.MeshStandardMaterial({ map: faceTex ? faceTex(expr) : null, transparent: true, depthWrite: false, roughness: 1, metalness: 0, envMapIntensity: 0.35, // matte: drawn faces and beards must not shine
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const decal = new THREE.Mesh(geo, faceMat); decal.renderOrder = 2; root.add(decal); root.updateMatrixWorld(true); hbone.attach(decal);
    if (hair) { headSlot.add(hair); hair.position.set(0, 0, 0); }
  }
  mesh.geometry.dispose();
  // torsoSlot: block-torso space (2 x 2 x 1 box centred at y = 3) fitted to the model's torso; life jackets, sashes, wings
  const tb = torsoBox(model), tc = tb.getCenter(new THREE.Vector3()), ts = tb.getSize(new THREE.Vector3());
  const torsoSlot = new THREE.Group(); torsoSlot.scale.set(ts.x / 2, ts.y / 2, ts.z / 1); torsoSlot.position.set(tc.x, tc.y - 3 * ts.y / 2, tc.z); body.add(torsoSlot);
  // gfx: slots on the bones, so props and prints follow the skinned body exactly (world units at build time)
  // handL/handR: at the wrist of the block rig's armL/armR (the character's right/left hand); chestSlot: the torso front
  const slot = (bn, p) => { const g = new THREE.Group(), b = bones[bn]; if (!b) { body.add(g); return g; } if (p) g.position.copy(p); else b.getWorldPosition(g.position); root.add(g); root.updateMatrixWorld(true); b.attach(g); return g; };
  const handL = slot('RightHand'), handR = slot('LeftHand');
  const chestSlot = slot('UpperTorso', new THREE.Vector3(tc.x, tc.y, tb.max.z)); chestSlot.userData.size = [ts.x, ts.y, ts.z];
  root.scale.setScalar(scale);
  const ch = { root, body, head, torso, armL, armR, legL, legR, foreL, foreR, shinL, shinR, chest, faceMat, headSlot, torsoSlot, handL, handR, chestSlot, expr: 'neutral', seed: Math.random() * 100, busy: false, FS: '', isModel: true,
    setExpr(e) { ch.expr = e; },
    pose() { for (const p of [armL, armR, legL, legR, head, foreL, foreR, shinL, shinR, chest]) p.rotation.set(0, 0, 0); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); },
    // L' = L * W^-1 * D * W, D = the group's rotation in body space
    apply() { for (const j of joints) j.b.quaternion.copy(j.L).multiply(tq.copy(j.Wi).multiply(j.g.quaternion).multiply(j.W)); },
  };
  return ch;
}
