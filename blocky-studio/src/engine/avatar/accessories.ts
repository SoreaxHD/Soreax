// Accessories worn on top of an outfit: a floating halo, a blindfold, a pair of sheathed swords at the left hip.
// Head pieces use head coordinates (radius 0.6, height 1.2, origin at the chin, +Z is the face);
// the swords use body coordinates (torso box x -1..1, y 2..4, z -0.5..0.5; +x is the character's left).
import * as THREE from "three";

export const ACCESSORIES = ["halo", "blindfold", "katanas"] as const;
export type Accessory = (typeof ACCESSORIES)[number];

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p); o.rotation.set(...r); o.castShadow = true;
  return o;
};

/** a gold wheel floating above the head: a rim with eight spokes that run past it to round knobs */
export const buildHalo = (y: number) => {
  const grp = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: "#d39b32", roughness: 0.32, metalness: 0.55, emissive: "#4a2c00", emissiveIntensity: 0.35 });
  const R = 0.62, K = 0.9;
  grp.add(mesh(new THREE.TorusGeometry(R, 0.05, 10, 48), gold, [0, 0, 0], [Math.PI / 2, 0, 0]));
  grp.add(mesh(new THREE.TorusGeometry(R * 0.28, 0.03, 8, 24), gold, [0, 0, 0], [Math.PI / 2, 0, 0]));
  grp.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), gold));
  const spoke = new THREE.CylinderGeometry(0.03, 0.03, K, 8), knob = new THREE.SphereGeometry(0.095, 14, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, cx = Math.sin(a), cz = Math.cos(a);
    const s = mesh(spoke, gold, [cx * K * 0.5, 0, cz * K * 0.5]);
    s.rotation.set(Math.PI / 2, 0, 0); s.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), a);
    grp.add(s);
    grp.add(mesh(knob, gold, [cx * K, 0, cz * K]));
  }
  grp.position.set(0, y, -0.05);
  grp.rotation.set(0.32, 0, 0.06); // tipped towards the viewer, as the reference shows it
  return grp;
};

/** a cloth band tied round the head over the eyes, the knot and two tails at the back */
export const buildBlindfold = () => {
  const grp = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: "#f1f1ee", roughness: 0.9 });
  const band = mesh(new THREE.CylinderGeometry(0.625, 0.625, 0.28, 48, 1, true), cloth, [0, 0.67, 0]);
  (band.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  grp.add(band);
  // a soft fold line across the front
  grp.add(mesh(new THREE.TorusGeometry(0.63, 0.012, 6, 40, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: "#d4d4d0", roughness: 0.9 }), [0, 0.66, 0], [Math.PI / 2, 0, Math.PI * 0.05]));
  grp.add(mesh(new THREE.SphereGeometry(0.09, 12, 8), cloth, [0, 0.67, -0.64], [0, 0, 0]));
  for (const sx of [-1, 1]) {
    const t = mesh(new THREE.BoxGeometry(0.1, 0.34, 0.03), cloth, [sx * 0.07, 0.5, -0.68], [0.25, 0, sx * 0.3]);
    grp.add(t);
  }
  return grp;
};

/** one sword lying along +z: wrapped grip forward (z > 0), guard at z = 0; behind it a curved scabbard, or with
 *  `drawn` a slightly curved steel blade with a pale edge */
const sword = (drawn = false) => {
  const grp = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.45 });
  const grip = new THREE.MeshStandardMaterial({ color: "#1b1b1e", roughness: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: "#e9e9ec", roughness: 0.6 });
  grp.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.82, 14), grip, [0, 0, 0.47], [Math.PI / 2, 0, 0]));
  grp.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), black, [0, 0, 0.9], [Math.PI / 2, 0, 0])); // pommel
  // the cord wrap: white diamonds along the outer side and the top of the grip
  const dia = new THREE.BoxGeometry(0.095, 0.095, 0.014);
  for (let i = 0; i < 5; i++) {
    const z = 0.18 + i * 0.15;
    const a = mesh(dia, white, [0.099, 0, z], [0, Math.PI / 2, Math.PI / 4]); grp.add(a);
    const b = mesh(dia, white, [0, 0.099, z], [Math.PI / 2, 0, Math.PI / 4]); grp.add(b);
  }
  grp.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 20), black, [0, 0, 0.05], [Math.PI / 2, 0, 0])); // guard
  if (drawn) {
    // blade: a flat strip swept along a gentle curve (back edge up), narrowing to a point
    const steel = new THREE.MeshStandardMaterial({ color: "#d5dae2", roughness: 0.25, metalness: 0.35, side: THREE.DoubleSide });
    const edge = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2, metalness: 0.2, side: THREE.DoubleSide });
    const L = 2.6, N = 32, pos: number[] = [], idx: number[] = [], epos: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, z = -0.03 - t * L, bend = 0.22 * t * t; // curves up toward the tip
      const w = t < 0.92 ? 0.16 : 0.16 * (1 - (t - 0.92) / 0.08); // width tapers to the tip
      pos.push(0, bend + w * 0.5, z, 0, bend - w * 0.5, z);
      epos.push(0, bend - w * 0.5, z, 0, bend - w * 0.5 + Math.min(w, 0.045), z);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const strip = (p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const blade = mesh(strip(pos), steel); blade.scale.x = 1;
    grp.add(blade);
    const e = mesh(strip(epos), edge, [0.004, 0, 0]); grp.add(e);
    const spine = mesh(new THREE.BoxGeometry(0.03, 0.03, 0.4), steel, [0, 0.06, -0.2]); grp.add(spine); // thick base near the guard
    return grp;
  }
  const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.04, -1.1), new THREE.Vector3(0, -0.24, -2.1));
  grp.add(mesh(new THREE.TubeGeometry(path, 24, 0.11, 12, false), black));
  grp.add(mesh(new THREE.SphereGeometry(0.11, 12, 8), black, [0, -0.24, -2.1]));
  return grp;
};

/** one drawn katana held at the grip: origin in the middle of the grip, blade pointing along -z */
export const buildDrawnKatana = () => {
  const s = sword(true);
  s.position.z = -0.47; // grip centre at the origin
  return new THREE.Group().add(s);
};

/** two swords stacked at the left hip, grips forward and up, scabbards sweeping back and down */
export const buildKatanas = () => {
  const grp = new THREE.Group();
  for (const [y, z] of [[1.95, 0.2], [1.64, 0.12]] as const) {
    const s = sword();
    s.position.set(1.16, y, z);
    s.rotation.set(-0.12, 0.08, 0);
    grp.add(s);
  }
  // the belt loop holding them
  grp.add(mesh(new THREE.BoxGeometry(0.12, 0.6, 0.2), new THREE.MeshStandardMaterial({ color: "#0e0e10", roughness: 0.8 }), [1.06, 1.82, 0.05]));
  return grp;
};
