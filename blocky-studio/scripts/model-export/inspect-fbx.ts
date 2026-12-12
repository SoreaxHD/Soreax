// Browser entry: parse an FBX, list its hierarchy (meshes, bones, materials) and render four views.
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
(window as unknown as { inspect: (b64: string, size: number) => Promise<{ tree: string[]; png: string; anims: string[]; groups: string[] }> }).inspect = async (b64, size) => {
  const buf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
  const obj = new FBXLoader().parse(buf, "");
  await new Promise((r) => setTimeout(r, 1500)); // embedded textures decode asynchronously
  const hide = (window as unknown as { hide?: string[] }).hide ?? [];
  obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) for (const mat of ([] as THREE.Material[]).concat(m.material)) if (hide.some((h) => mat.name.includes(h))) mat.visible = false; });
  // triangles per material group
  obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && Array.isArray(m.material)) for (const g of m.geometry.groups) (window as unknown as { groups: string[] }).groups.push(`${(m.material as THREE.Material[])[g.materialIndex!].name}: ${g.count / 3} tris`); });
  const tree: string[] = [];
  const walk = (o: THREE.Object3D, d: number) => {
    const m = o as THREE.Mesh; let extra = "";
    if ((m as THREE.Mesh).isMesh) {
      const mats = ([] as THREE.Material[]).concat(m.material as THREE.Material);
      extra = ` verts=${m.geometry.getAttribute("position").count} skinned=${(m as THREE.SkinnedMesh).isSkinnedMesh ? 1 : 0} mats=[${mats.map((x) => `${x.name}:${(x as THREE.MeshStandardMaterial).map ? "tex" : "col#" + ((x as THREE.MeshStandardMaterial).color?.getHexString() ?? "")}`).join(",")}]`;
    }
    tree.push(`${"  ".repeat(d)}${o.type} "${o.name}" pos=${o.position.toArray().map((v) => v.toFixed(2))} rot=${[o.rotation.x, o.rotation.y, o.rotation.z].map((v) => v.toFixed(2))} scale=${o.scale.x.toFixed(3)}${extra}`);
    o.children.forEach((c) => walk(c, d + 1));
  };
  walk(obj, 0);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(size * 4, size); r.outputColorSpace = THREE.SRGBColorSpace; r.setScissorTest(true);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#8fa3bf");
  scene.add(new THREE.HemisphereLight("#fff", "#667", 1.8)); const d = new THREE.DirectionalLight("#fff", 2); d.position.set(3, 5, 4); scene.add(d);
  scene.add(obj); obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  tree.unshift(`BBOX size=${s.toArray().map((v) => v.toFixed(2))} center=${c.toArray().map((v) => v.toFixed(2))}`);
  const L = s.length() * (window as unknown as { zoom?: number }).zoom! ;
  [0, Math.PI / 4, Math.PI / 2, Math.PI].forEach((a, i) => {
    const cam = new THREE.PerspectiveCamera(30, 1, L * 0.01, L * 10);
    cam.position.set(c.x + Math.sin(a) * L * 1.7, c.y + s.y * ((window as unknown as { lookY?: number }).lookY ?? 0) + L * 0.2, c.z + Math.cos(a) * L * 1.7); cam.lookAt(c.x, c.y + s.y * ((window as unknown as { lookY?: number }).lookY ?? 0), c.z);
    r.setViewport(i * size, 0, size, size); r.setScissor(i * size, 0, size, size); r.render(scene, cam);
  });
  return { tree, png: r.domElement.toDataURL("image/png"), groups: (window as unknown as { groups: string[] }).groups, anims: (obj.animations ?? []).map((a) => a.name + " " + a.duration.toFixed(2)) };
};
