// Small building blocks shared by the interior sets: boxes, glowing panels, canvas signs and lights.
import * as THREE from "three";
import { makeCanvas, noiseCanvas, toTexture } from "../tex/textures";

export const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
/** a material that lights itself (screens, neon, lit dials): `k` > 1 makes it bloom */
export const glow = (color: string, k = 1.6, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), map: map ?? null, toneMapped: false, fog: false });

export const box = (parent: THREE.Object3D, size: [number, number, number], mat: THREE.Material | THREE.Material[], pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
};
export const cyl = (parent: THREE.Object3D, r: number, h: number, mat: THREE.Material, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], seg = 20) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
};
export const plane = (parent: THREE.Object3D, w: number, h: number, mat: THREE.Material, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

/** a soft plaster or concrete surface: noise between two colours */
export const surface = (dark: string, light: string, repeat: [number, number], seed: number, o: THREE.MeshStandardMaterialParameters = {}) => {
  const c = noiseCanvas({ size: 512, seed, dark, light, baseCells: 14, octaves: 5, contrast: 1.1, grain: 0.35 });
  return new THREE.MeshStandardMaterial({ map: toTexture(c, repeat), bumpMap: toTexture(c, repeat), bumpScale: 0.4, roughness: 0.85, ...o });
};

/** wooden floor boards running along x */
export const planks = (base: string, dark: string, repeat: [number, number], seed: number) => {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  const a = new THREE.Color(dark), b = new THREE.Color(base), c = new THREE.Color();
  const rows = 8, h = S / rows;
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let row = 0; row < rows; row++) {
    let x = -r() * S * 0.5;
    while (x < S) {
      const w = S * (0.35 + r() * 0.4);
      c.copy(a).lerp(b, 0.45 + r() * 0.55);
      ctx.fillStyle = "#" + c.getHexString(); ctx.fillRect(x, row * h, w, h);
      ctx.fillStyle = "rgba(40,20,10,0.55)"; ctx.fillRect(x, row * h, 3, h);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(60,30,15,${0.06 + r() * 0.08})`; ctx.fillRect(x + r() * w, row * h + r() * h, w * 0.3 * r(), 2); }
      x += w;
    }
    ctx.fillStyle = "rgba(40,20,10,0.6)"; ctx.fillRect(0, row * h, S, 3);
  }
  const t = toTexture(canvas, repeat);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
};

/** a canvas sign: text drawn by `draw` on a w x h canvas, returned as a texture */
export const signTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx, w, h);
  const t = toTexture(canvas);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
/** neon-style text: a coloured glow behind a pale core */
export const neonText = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") => {
  g.font = `900 ${size}px "Arial Black", Arial, sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  g.shadowColor = color; g.shadowBlur = size * 0.35; g.fillStyle = color;
  for (let i = 0; i < 3; i++) g.fillText(text, x, y);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.globalAlpha = 0.85; g.fillText(text, x, y); g.globalAlpha = 1;
};

export const pointLight = (scene: THREE.Object3D, color: string, intensity: number, pos: [number, number, number], distance = 18, decay = 1.6) => {
  const l = new THREE.PointLight(color, intensity, distance, decay);
  l.position.set(...pos);
  scene.add(l);
  return l;
};
