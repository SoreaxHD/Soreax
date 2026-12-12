// Browser entry: builds a character with the video engine and exports its parts as binary glTF (GLB), base64-encoded.
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { Avatar } from "../../src/engine/avatar/build";
import { buildHair } from "../../src/engine/avatar/hair";
import { buildDrawnKatana, buildKatanas } from "../../src/engine/avatar/accessories";
import { characterDef } from "../../src/schema/cast";

const toB64 = (buf: ArrayBuffer) => { let s = ""; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const glb = (obj: THREE.Object3D) => new Promise<string>((res, rej) =>
  new GLTFExporter().parse(obj, (r) => res(toB64(r as ArrayBuffer)), rej, { binary: true, onlyVisible: true }));

(window as unknown as { exportParts: (def: unknown, expr: string) => Promise<Record<string, string>> }).exportParts = async (raw, expr) => {
  const def = characterDef.parse(raw);
  const named = (o: THREE.Object3D, n: string) => { o.name = n; o.traverse((c) => { if (c !== o && !c.name) c.name = n + "_part"; }); return o; };
  // full body (rest pose)
  const full = new Avatar(def, expr);
  const body = named(full.root, "LoopKid");
  // head with face and cap, origin at the chin
  const a = new Avatar(def, expr);
  const head = (a as unknown as { head: THREE.Group }).head;
  head.removeFromParent(); head.position.set(0, 0, 0); head.rotation.set(0, 0, 0);
  const headScene = named(new THREE.Group().add(head), "LoopKid_Head");
  // cap only (same origin as the head: the chin)
  const cap = named(new THREE.Group().add(buildHair(def.hair.style, def.hair.color)), "LoopKid_Cap");
  // katanas, in the position they hang on the back (origin at the feet like the body)
  const kat = named(new THREE.Group().add(buildKatanas()), "LoopKid_Katanas");
  // one drawn katana for attacks, origin at the middle of the grip (where the hand holds it), blade along -z
  const drawn = named(new THREE.Group().add(buildDrawnKatana()), "LoopKid_Katana_Drawn");
  return { katana_drawn: await glb(drawn), full: await glb(body), head: await glb(headScene), cap: await glb(cap), katanas: await glb(kat) };
};
