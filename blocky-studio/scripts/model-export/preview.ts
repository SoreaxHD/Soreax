// Browser entry: loads GLB files and renders them from a few angles (to check an export).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
(window as unknown as { preview: (files: string[], size: number) => Promise<string> }).preview = async (files, size) => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(size * 4, size * files.length); r.outputColorSpace = THREE.SRGBColorSpace; r.setScissorTest(true);
  for (let row = 0; row < files.length; row++) {
    const gltf = await new GLTFLoader().parseAsync(Uint8Array.from(atob(files[row]), (c) => c.charCodeAt(0)).buffer, "");
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#8fa3bf");
    scene.add(new THREE.HemisphereLight("#ffffff", "#667", 1.6)); const d = new THREE.DirectionalLight("#fff", 2); d.position.set(3, 5, 4); scene.add(d);
    scene.add(gltf.scene);
    const box = new THREE.Box3().setFromObject(gltf.scene), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    for (let i = 0; i < 4; i++) {
      const a = [0, Math.PI / 4, Math.PI / 2, Math.PI][i];
      const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
      cam.position.set(c.x + Math.sin(a) * s * 1.6, c.y + s * 0.25, c.z + Math.cos(a) * s * 1.6); cam.lookAt(c);
      const y = (files.length - 1 - row) * size;
      r.setViewport(i * size, y, size, size); r.setScissor(i * size, y, size, size); r.render(scene, cam);
    }
  }
  return r.domElement.toDataURL("image/png");
};
