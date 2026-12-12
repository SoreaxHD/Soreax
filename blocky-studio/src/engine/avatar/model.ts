// Characters from a real 3D model (an FBX exported from Blender/Roblox Studio with an R15 skeleton) instead of the
// built-in block avatar. A cast entry with `"model": "models/<name>/<file>.fbx"` (a path under public/) uses this.
//
// The model must be loaded before the engine starts (models are fetched asynchronously): CanvasHost calls
// `preloadModels` for every model the props mention. After that, `new ModelAvatar(def)` is synchronous.
//
// Posing: the same channels as the block avatar (shoulder pitch/roll, hip pitch, head pitch/yaw/roll, torso pitch,
// root height). Each channel is a rotation in BODY space (+X = the character's left, +Y up, +Z forward) about the
// joint. For a bone with rest local rotation L and rest model-space rotation W, a body-space rotation D gives
// L' = L * W^-1 * D * W, which is exact as long as the bone's parents follow the same rule.
// The face is part of the model (it does not change): expressions, blinks and talking are ignored.
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterDef } from "../../schema/cast";
import type { Pose } from "../anim/clips";
import { buildHair } from "./hair";

const cache = new Map<string, THREE.Object3D>();
const d2r = Math.PI / 180;
/** height of the neck joint above the feet in the block avatar: the model is scaled so its Head bone sits here */
const NECK_Y = 3.96;

const mapsReady = (obj: THREE.Object3D, timeoutMs = 8000) => new Promise<void>((resolve) => {
  const t0 = performance.now();
  const check = () => {
    let pending = 0;
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of ([] as THREE.Material[]).concat(m.material)) {
        const map = (mat as THREE.MeshStandardMaterial).map;
        const img = map?.image as HTMLImageElement | undefined;
        if (map && (!img || (img instanceof HTMLImageElement && !(img.complete && img.naturalWidth > 0)))) pending++;
      }
    });
    if (pending === 0 || performance.now() - t0 > timeoutMs) resolve();
    else setTimeout(check, 50);
  };
  check();
});

/** matte standard materials, so the model is lit like the rest of the world */
const toStandard = (obj: THREE.Object3D) => obj.traverse((o) => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; // skinned bounds do not follow the pose
  const conv = (src: THREE.Material) => {
    const s = src as THREE.MeshPhongMaterial;
    const out = new THREE.MeshStandardMaterial({ name: s.name, color: s.color ?? new THREE.Color("#ffffff"), map: s.map ?? null, roughness: 0.8, metalness: 0, transparent: s.transparent, opacity: s.opacity, alphaTest: s.map ? 0.5 : 0 });
    if (out.map) out.map.colorSpace = THREE.SRGBColorSpace;
    return out;
  };
  m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
});

/** fetch and parse every model once; `resolveUrl` turns a public/ path into a URL (Remotion's staticFile) */
export const preloadModels = async (paths: string[], resolveUrl: (p: string) => string = (p) => p) => {
  for (const p of paths) {
    if (cache.has(p)) continue;
    const res = await fetch(resolveUrl(p));
    if (!res.ok) throw new Error(`model ${p}: HTTP ${res.status}`);
    const obj = new FBXLoader().parse(await res.arrayBuffer(), "");
    await mapsReady(obj);
    toStandard(obj);
    cache.set(p, obj);
  }
};

/** every `"model": "..."` value inside a props object */
export const modelPaths = (props: unknown) => [...new Set([...JSON.stringify(props ?? {}).matchAll(/"model":"([^"]+)"/g)].map((m) => m[1]))];

/** bounds of the head mesh part (the material group whose name contains "Head") in world space, at rest */
const headBounds = (model: THREE.Object3D) => {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !Array.isArray(m.material)) return;
    const pos = m.geometry.getAttribute("position"), idx = m.geometry.getIndex();
    for (const g of m.geometry.groups) {
      if (!(m.material as THREE.Material[])[g.materialIndex!].name.includes("Head")) continue;
      for (let i = g.start; i < g.start + g.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld));
    }
  });
  return box;
};

type Joint = { bone: THREE.Bone; restLocal: THREE.Quaternion; restWorld: THREE.Quaternion; restWorldInv: THREE.Quaternion };

export class ModelAvatar {
  readonly root = new THREE.Group();
  private lean = new THREE.Group();
  private joints = new Map<string, Joint>();
  private tmpQ = new THREE.Quaternion();
  private tmpE = new THREE.Euler();

  constructor(readonly def: CharacterDef & { model?: string }) {
    const src = def.model ? cache.get(def.model) : undefined;
    if (!src) throw new Error(`model "${def.model}" was not preloaded`);
    const model = cloneSkinned(src);
    // per-character look: materials are shared between clones, so copy them before changing anything
    const st = def.modelStyle;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const one = (mat: THREE.Material) => {
        const c = mat.clone() as THREE.MeshStandardMaterial;
        if (st?.hide?.some((h) => c.name.includes(h))) c.visible = false;
        const col = st?.colors?.[c.name];
        if (col) c.color.set(col);
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
    });
    const holder = new THREE.Group();
    holder.add(model);
    this.lean.add(holder);
    this.root.add(this.lean);

    // scale so the neck (Head bone) sits at the block avatar's neck height, feet on y = 0
    this.root.updateMatrixWorld(true);
    const bones = new Map<string, THREE.Bone>();
    model.traverse((o) => { if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone); });
    const head = bones.get("Head");
    if (!head) throw new Error(`model "${def.model}" has no Head bone (expected an R15 skeleton)`);
    const box = new THREE.Box3().setFromObject(model, true);
    const neckY = head.getWorldPosition(new THREE.Vector3()).y;
    const s = NECK_Y / (neckY - box.min.y);
    holder.scale.setScalar(s);
    holder.position.y = -box.min.y * s;
    this.root.updateMatrixWorld(true);

    for (const name of ["Head", "LeftUpperArm", "RightUpperArm", "LeftUpperLeg", "RightUpperLeg", "LeftHand", "RightHand"]) {
      const bone = bones.get(name);
      if (!bone) continue;
      const restWorld = bone.getWorldQuaternion(new THREE.Quaternion());
      this.joints.set(name, { bone, restLocal: bone.quaternion.clone(), restWorld, restWorldInv: restWorld.clone().invert() });
    }

    // extra hair: a built-in hair shell (made for a head 1.2 tall with its origin at the chin), fitted to the model's head
    if (st?.hair) {
      const hb = headBounds(model);
      const j = this.joints.get("Head")!;
      const a = new THREE.Object3D();
      const k = (hb.max.y - hb.min.y) / 1.2 * (st.hair.scale ?? 1);
      // place the anchor at the bottom centre of the head, body-aligned, in the Head bone's space
      const p = new THREE.Vector3((hb.min.x + hb.max.x) / 2, hb.min.y + (st.hair.y ?? 0), (hb.min.z + hb.max.z) / 2);
      j.bone.updateMatrixWorld(true);
      a.position.copy(j.bone.worldToLocal(p));
      a.quaternion.copy(j.restWorldInv);
      a.scale.setScalar(k / j.bone.getWorldScale(new THREE.Vector3()).x);
      a.add(buildHair(st.hair.style, st.hair.color));
      a.traverse((o) => { o.castShadow = true; });
      j.bone.add(a);
    }
    if (def.scale) this.root.scale.setScalar(def.scale);
  }

  /** set a joint to its rest rotation followed by `d`, a rotation in body space */
  private turn(name: string, d: THREE.Quaternion) {
    const j = this.joints.get(name);
    if (!j) return;
    // L' = L * W^-1 * D * W
    j.bone.quaternion.copy(j.restLocal).multiply(this.tmpQ.copy(j.restWorldInv).multiply(d).multiply(j.restWorld));
  }

  setPose(p: Pose) {
    const v = (k: string) => p[k] ?? 0;
    const q = new THREE.Quaternion();
    for (const s of ["L", "R"] as const) {
      const sx = s === "L" ? 1 : -1, side = s === "L" ? "Left" : "Right";
      const pitch = v(`${s}.shoulderPitch`), roll = v(`${s}.shoulderRoll`);
      this.tmpE.set(-pitch * d2r, 0, sx * roll * d2r * (Math.cos(pitch * d2r) >= 0 ? 1 : -1), "ZXY");
      this.turn(`${side}UpperArm`, q.setFromEuler(this.tmpE));
      this.tmpE.set(-v(`${s}.hipPitch`) * d2r, 0, 0, "XYZ");
      this.turn(`${side}UpperLeg`, q.setFromEuler(this.tmpE));
    }
    this.tmpE.set(v("headPitch") * d2r, v("headYaw") * d2r, v("headRoll") * d2r, "YXZ");
    this.turn("Head", q.setFromEuler(this.tmpE));
    this.lean.rotation.x = v("torsoPitch") * d2r;
    this.lean.position.y = v("rootY");
  }

  /** the face is part of the model: nothing to swap */
  setExpression(_name: string, _opts?: unknown) {}

  /** hide everything but the head is not supported for models (sheets only) */
  showOnlyHead() {}

  /** attachment point at the wrist, oriented like the body at rest (for held props) */
  handAnchor(s: "L" | "R") {
    const a = new THREE.Object3D();
    const j = this.joints.get(s === "L" ? "LeftHand" : "RightHand");
    if (!j) { this.root.add(a); return a; }
    a.quaternion.copy(j.restWorldInv);
    a.scale.setScalar(1 / j.bone.getWorldScale(new THREE.Vector3()).x); // undo the model's own scale
    j.bone.add(a);
    return a;
  }
}
