// Hair and hats: meshes sitting on the head (head: radius 0.6, height 1.2, origin at the chin, +Z is the face).
// Hair is built as a smooth shell that hugs the top of the head and hangs straight down below it, cut at a hairline
// that is high over the forehead and lower at the sides and back; style details (spikes, curls, fringe) sit on it.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type HairStyle = "messy" | "sidePart" | "bob" | "long" | "ponytail" | "tufts" | "bun" | "curly" | "spikyTop" | "bald" | "beanie" | "rainHat" | "aviator";

const cap = (r: number, h: number, seg = 9) => {
  // dome covering the top of the head (hats)
  const g = new THREE.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, h / r, 1);
  return g;
};
const add = (grp: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...rot); m.scale.set(...s);
  m.castShadow = true;
  grp.add(m);
  return m;
};

// ---------- the hair shell ----------
// The head's top is close to a superellipse: (r/0.6)^N + ((y-0.92)/0.28)^N = 1, straight sides below y 0.92.
const EDGE = 0.92, N = 3.5;
type Sample = { s: number; r: number; y: number; nr: number; ny: number };
const curves = new Map<number, Sample[]>();
const hairCurve = (off: number): Sample[] => {
  const hit = curves.get(off);
  if (hit) return hit;
  const a = 0.6 + off, b = 0.28 + off, e = 2 / N, out: Sample[] = [];
  let s = 0, pr = 0, py = EDGE + b;
  const push = (r: number, y: number, nr: number, ny: number) => {
    s += Math.hypot(r - pr, y - py); pr = r; py = y;
    const l = Math.hypot(nr, ny) || 1;
    out.push({ s, r, y, nr: nr / l, ny: ny / l });
  };
  for (let i = 0; i <= 48; i++) {
    const f = (i / 48) * (Math.PI / 2), sf = Math.sin(f), cf = Math.cos(f);
    const r = a * Math.pow(sf, e), y = EDGE + b * Math.pow(cf, e);
    push(r, y, Math.pow(r / a, N - 1) / a, Math.pow((y - EDGE) / b, N - 1) / b);
  }
  for (let y = EDGE - 0.04; y >= -1.0; y -= 0.04) push(a, y, 1, 0);
  curves.set(off, out);
  return out;
};
const sAtY = (c: Sample[], y: number) => {
  if (y >= c[0].y) return 0;
  for (let i = 1; i < c.length; i++) if (c[i].y <= y) {
    const p = c[i - 1], q = c[i], t = p.y === q.y ? 0 : (p.y - y) / (p.y - q.y);
    return p.s + (q.s - p.s) * t;
  }
  return c[c.length - 1].s;
};
const atS = (c: Sample[], s: number) => {
  let i = 1;
  while (i < c.length - 1 && c[i].s < s) i++;
  const p = c[i - 1], q = c[i], t = Math.min(1, Math.max(0, (s - p.s) / (q.s - p.s || 1)));
  const l = (k: keyof Sample) => p[k] + (q[k] - p[k]) * t;
  return { r: l("r"), y: l("y"), nr: l("nr"), ny: l("ny") };
};
/** a point on the shell (and its outward normal) at angle th (0 = front, +x to the character's left) and height y */
const onShell = (off: number, th: number, y: number) => {
  const c = hairCurve(off), q = atS(c, sAtY(c, y));
  const sx = Math.sin(th), cz = Math.cos(th);
  return { p: new THREE.Vector3(q.r * sx, q.y, q.r * cz), n: new THREE.Vector3(q.nr * sx, q.ny, q.nr * cz).normalize() };
};
type ShellOpts = { off: number; line: (th: number) => number; flare?: (y: number) => number; bulge?: (th: number, y: number) => number; lip?: number; segU?: number; segV?: number };
const shell = ({ off, line, flare, bulge, lip = 0.06, segU = 96, segV = 30 }: ShellOpts) => {
  const c = hairCurve(off), pos: number[] = [], idx: number[] = [];
  const rows = segV + 2;
  for (let i = 0; i <= segU; i++) {
    const th = -Math.PI + (2 * Math.PI * i) / segU, sx = Math.sin(th), cz = Math.cos(th);
    const sEnd = sAtY(c, line(th));
    for (let j = 0; j <= segV; j++) {
      const q = atS(c, (sEnd * j) / segV), b = bulge ? bulge(th, q.y) : 0;
      const r = q.r + (flare ? flare(q.y) : 0) + b * q.nr;
      pos.push(r * sx, q.y + b * q.ny, r * cz);
    }
    // the lip: the hair's cut edge has thickness, folding back in towards the head
    const q = atS(c, sEnd), b = bulge ? bulge(th, q.y) : 0, r = q.r + (flare ? flare(q.y) : 0) + b * q.nr - lip;
    pos.push(r * sx, q.y + b * q.ny + lip * 0.3 * q.ny, r * cz);
  }
  for (let i = 0; i < segU; i++) for (let j = 0; j < rows - 1; j++) {
    const a = i * rows + j, b = (i + 1) * rows + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  let g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  return g;
};
// hairline helpers: keys are [angle from the front (0..PI), height]; smooth between keys, mirrored left/right
const sm = (t: number) => t * t * (3 - 2 * t);
const keys = (k: [number, number][]) => (th: number) => {
  const a = Math.abs(th);
  for (let i = 1; i < k.length; i++) if (a <= k[i][0]) {
    const t = (a - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
    return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * sm(t);
  }
  return k[k.length - 1][1];
};
/** pointed locks along the hairline: a triangle wave, 0 between locks and `amp` at each tip */
const locks = (th: number, n: number, amp: number) => {
  const f = (((th + Math.PI) / (2 * Math.PI)) * n) % 1;
  return amp * (1 - Math.abs(f * 2 - 1));
};
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** a smooth cone standing on the shell, leaning along `dir` */
const spikeAt = (grp: THREE.Group, mat: THREE.Material, geo: THREE.BufferGeometry, p: THREE.Vector3, dir: THREE.Vector3, len: number, sink = 0.1) => {
  const m = new THREE.Mesh(geo, mat);
  const d = dir.clone().normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  m.scale.set(1, len, 1);
  m.position.copy(p).addScaledVector(d, len / 2 - sink);
  m.castShadow = true;
  grp.add(m);
};

/** a flat pointed lock of hair: its base on the shell at p, hanging along `dir`, its flat side facing `out` */
const lockAt = (grp: THREE.Group, mat: THREE.Material, geo: THREE.BufferGeometry, p: THREE.Vector3, dir: THREE.Vector3, out: THREE.Vector3, len: number, wid = 1, sink = 0.07) => {
  const y = dir.clone().normalize();
  const z = out.clone().addScaledVector(y, -out.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const m = new THREE.Mesh(geo, mat);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  m.scale.set(wid, len, 1);
  m.position.copy(p).addScaledVector(y, len / 2 - sink);
  m.castShadow = true;
  grp.add(m);
};

export const buildHair = (style: HairStyle, color: string) => {
  const grp = new THREE.Group();
  if (style === "bald") return grp;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true });
  const hair = new THREE.MeshStandardMaterial({ color, roughness: 0.62, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.8), roughness: 0.65, side: THREE.DoubleSide });
  const R = 0.66;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cone = new THREE.ConeGeometry(0.17, 1, 12);
  const sh = (o: ShellOpts, m: THREE.Material = hair) => add(grp, shell(o), m, [0, 0, 0]);
  switch (style) {
    case "messy": { // thick, messy hair: long pointed locks falling over the forehead and eyes, ragged at the sides and back, one stray curl on top
      const g = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
      const line = keys([[0, 0.98], [1.0, 0.9], [1.4, 0.62], [Math.PI, 0.5]]);
      sh({ off: 0.05, lip: 0.08, line: (th) => line(th) - locks(th, 26, 0.07), bulge: (_th, y) => 0.07 * g(y - 1.16, 0.16) });
      const lock = new THREE.ConeGeometry(0.15, 1, 10);
      lock.scale(1, 1, 0.42);
      const down = new THREE.Vector3(0, -1, 0);
      let k = 0;
      // the fringe: a curtain of locks over the forehead, the middle ones longest
      for (let i = 0; i < 11; i++, k++) {
        const th = -1.05 + (i / 10) * 2.1, { p, n } = onShell(0.07, th, 1.1 + hash(k) * 0.04);
        const dir = down.clone().addScaledVector(n, 0.32).add(new THREE.Vector3(Math.sin(th) * 0.25 + (hash(k + 7) - 0.5) * 0.35, 0, 0));
        lockAt(grp, hair, lock, p, dir, n, 0.36 + 0.1 * g(th, 0.6) + hash(k + 3) * 0.06, 1.05);
      }
      // a second, shorter layer between them so no gaps show
      for (let i = 0; i < 10; i++, k++) {
        const th = -0.95 + ((i + 0.5) / 10) * 1.9, { p, n } = onShell(0.09, th, 1.16);
        lockAt(grp, hair, lock, p, down.clone().addScaledVector(n, 0.5), n, 0.34 + hash(k) * 0.08, 1.1);
      }
      // sides and back: locks hanging down, flicking outward
      for (let i = 0; i < 18; i++, k++) {
        const th = (i % 2 ? 1 : -1) * (1.35 + (Math.floor(i / 2) / 8) * (Math.PI - 1.35)), y = line(th) + 0.22;
        const { p, n } = onShell(0.07, th, y);
        lockAt(grp, hair, lock, p, down.clone().addScaledVector(n, 0.45), n, 0.36 + hash(k) * 0.12, 1.15);
      }
      // the crown: short locks sticking out and back
      for (let i = 0; i < 9; i++, k++) {
        const th = -Math.PI + ((i + 0.5) / 9) * Math.PI * 2, { p, n } = onShell(0.07, th, 1.2);
        if (Math.abs(th) < 1.4) continue;
        lockAt(grp, hair, lock, p, n.clone().multiplyScalar(0.4).add(new THREE.Vector3(0, -0.25, -1)), new THREE.Vector3(0, 1, 0), 0.32 + hash(k) * 0.1, 1.1);
      }
      // the top: overlapping locks swept back over the crown so it is not a smooth bowl
      for (const [y, n0, len] of [[1.24, 7, 0.42], [1.17, 11, 0.4], [1.07, 13, 0.36]] as const) for (let i = 0; i < n0; i++, k++) {
        const th = -Math.PI + ((i + 0.5 * (n0 % 2)) / n0) * Math.PI * 2;
        if (y < 1.2 && Math.abs(th) < 0.8) continue;
        const { p, n } = onShell(0.075, th + (hash(k) - 0.5) * 0.3, y);
        const back = new THREE.Vector3(Math.sin(th) * 0.5, -0.45, -1).addScaledVector(n, 0.35);
        lockAt(grp, hair, lock, p, back, n, len * (0.85 + hash(k + 2) * 0.3), 1.3, 0.09);
      }
      // the stray curl
      add(grp, new THREE.TorusGeometry(0.11, 0.025, 6, 16, Math.PI * 1.3), hair, [0.05, 1.42, 0.05], [0, 0.4, 0.6]);
      break;
    }
    case "sidePart": { // neat short cut, parted on the right, the fringe swept up and across to the left; short sideburns
      const line = keys([[0, 1.0], [0.75, 0.97], [1.2, 0.78], [1.5, 0.66], [Math.PI, 0.5]]);
      const g = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
      sh({
        off: 0.04, lip: 0.07,
        line: (th) => line(th) + 0.035 * Math.sin(th),
        bulge: (th, y) =>
          0.13 * g(th - 0.2, 0.75) * g(y - 1.08, 0.13) // the swept fringe rolling over the forehead
          + 0.05 * g(y - 1.18, 0.12)                   // a little volume on top
          - 0.03 * g(th + 0.62, 0.05) * (y > 0.98 ? 1 : 0), // the part: a thin groove on the right
      });
      break;
    }
    case "bob": { // chin-length bob with a straight fringe; full and rounded, the ends turning in under the jaw
      const line = keys([[0, 0.96], [0.9, 0.96], [1.12, 0.3], [Math.PI, 0.3]]);
      const g = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
      sh({
        off: 0.05, lip: 0.1,
        flare: (y) => 0.08 * g(y - 0.55, 0.35) - (y < 0.38 ? 0.12 * sm(Math.min(1, (0.38 - y) / 0.1)) : 0),
        bulge: (_th, y) => 0.05 * g(y - 1.15, 0.12),
        line: (th) => line(th) - (Math.abs(th) < 0.92 ? locks(th, 26, 0.03) : locks(th, 40, 0.025)),
      });
      break;
    }
    case "long": { // long straight hair to below the shoulders, soft and full
      const line = keys([[0, 0.97], [0.85, 0.95], [1.1, 0.1], [1.8, -0.55], [Math.PI, -0.6]]);
      const g = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
      sh({
        off: 0.05, lip: 0.09,
        flare: (y) => (y < 0.85 ? 0.06 * sm(Math.min(1, (0.85 - y) / 0.7)) : 0),
        bulge: (_th, y) => 0.05 * g(y - 1.15, 0.12),
        line: (th) => line(th) - locks(th, 34, 0.05),
      });
      break;
    }
    case "ponytail": { // pulled back smooth, a tail hanging from the back of the head
      sh({ off: 0.04, line: (th) => keys([[0, 1.0], [0.9, 0.97], [1.3, 0.78], [Math.PI, 0.45]])(th) - locks(th, 20, 0.03) });
      add(grp, new THREE.TorusGeometry(0.11, 0.05, 8, 16), dark, [0, 0.95, -0.66], [0.25, 0, 0]);
      add(grp, new THREE.CapsuleGeometry(0.15, 0.55, 8, 14), hair, [0, 0.58, -0.76], [-0.2, 0, 0], [1, 1, 0.85]);
      add(grp, new THREE.SphereGeometry(0.15, 14, 10), hair, [0, 0.22, -0.82], [0, 0, 0], [0.8, 1.4, 0.7]);
      break;
    }
    case "tufts": { // short messy hair, little tufts sticking out all over the top
      sh({ off: 0.04, line: (th) => keys([[0, 1.0], [1.0, 0.92], [1.4, 0.74], [Math.PI, 0.52]])(th) - locks(th, 18, 0.06) });
      for (let i = 0; i < 16; i++) {
        const th = hash(i) * Math.PI * 2 - Math.PI, y = 1.02 + hash(i + 40) * 0.2;
        const { p, n } = onShell(0.04, th, y);
        spikeAt(grp, hair, cone, p, n.add(new THREE.Vector3(Math.sin(i) * 0.3, 0.4, 0)), 0.22 + hash(i + 9) * 0.12, 0.06);
      }
      break;
    }
    case "bun": { // hair pulled up into a round bun on top
      sh({ off: 0.04, line: (th) => keys([[0, 1.0], [0.9, 0.97], [1.3, 0.76], [Math.PI, 0.48]])(th) - locks(th, 22, 0.025) });
      add(grp, new THREE.SphereGeometry(0.3, 20, 14), hair, [0, 1.42, -0.12]);
      add(grp, new THREE.TorusGeometry(0.2, 0.05, 8, 20), dark, [0, 1.27, -0.1], [Math.PI / 2 + 0.15, 0, 0]);
      break;
    }
    case "curly": { // a full head of tight round curls
      sh({ off: 0.05, line: (th) => keys([[0, 0.99], [0.9, 0.95], [1.3, 0.76], [Math.PI, 0.5]])(th) }, dark);
      const ball = new THREE.IcosahedronGeometry(1, 2);
      let k = 0;
      for (let row = 0; row < 6; row++) {
        const y = 1.26 - row * 0.1, n = 6 + row * 3;
        for (let i = 0; i < n; i++, k++) {
          const th = -Math.PI + ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
          if (Math.abs(th) < 0.85 && y < 1.02) continue; // keep the forehead clear
          if (y < keys([[0, 0.99], [0.9, 0.95], [1.3, 0.76], [Math.PI, 0.5]])(th) + 0.08) continue;
          const { p, n: nn } = onShell(0.05, th, y);
          const r = 0.13 + hash(k) * 0.05;
          add(grp, ball, hair, [p.x + nn.x * 0.04, p.y + nn.y * 0.04, p.z + nn.z * 0.04], [hash(k + 3), hash(k + 5), 0], [r, r, r]);
        }
      }
      // a fringe row of curls just above the forehead
      for (let i = -3; i <= 3; i++) {
        const { p, n } = onShell(0.05, i * 0.24, 1.02);
        const r = 0.12 + hash(i + 70) * 0.04;
        add(grp, ball, hair, [p.x + n.x * 0.05, p.y + n.y * 0.05, p.z + n.z * 0.05], [0, 0, 0], [r, r, r]);
      }
      break;
    }
    case "spikyTop": { // short sides, a crown of spikes standing up and leaning back
      sh({ off: 0.035, line: (th) => keys([[0, 1.0], [0.9, 0.95], [1.3, 0.76], [Math.PI, 0.55]])(th) - locks(th, 24, 0.04) });
      const rings: [number, number, number][] = [[1.26, 1, 0.5], [1.22, 6, 0.46], [1.12, 9, 0.38], [1.0, 11, 0.3]]; // [height on head, count, length]
      let k = 0;
      for (const [y, n, len] of rings) for (let i = 0; i < n; i++, k++) {
        const th = -Math.PI + ((i + 0.5 * (k % 2)) / n) * Math.PI * 2;
        const { p, n: nn } = onShell(0.035, th, y);
        const dir = nn.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.75, -0.25));
        spikeAt(grp, hair, cone, p, dir, len * (0.85 + hash(k) * 0.3), 0.12);
      }
      break;
    }
    case "rainHat": // a domed hat with a wide brim, lower at the back
      mat.flatShading = false;
      add(grp, cap(R + 0.04, 0.6, 20), mat, [0, 0.8, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.42, R + 0.5, 0.09, 24), mat, [0, 0.82, -0.06], [-0.12, 0, 0]);
      break;
    case "aviator": { // LoopKid: big rounded aviator helmet with a centre seam, thick rim, goggles pushed up, dark green ear pads
      mat.flatShading = false;
      const flap = new THREE.MeshStandardMaterial({ color: "#2f6e25", roughness: 0.8 });
      const strap = new THREE.MeshStandardMaterial({ color: "#7a4a22", roughness: 0.7 });
      const lens = new THREE.MeshStandardMaterial({ color: "#ffa21a", roughness: 0.25, emissive: "#7a3d00", emissiveIntensity: 0.3 });
      const seam = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.78), roughness: 0.75 });
      const D = 0.74, DH = 0.74, Y0 = 0.91;                       // dome radius, dome height, dome base
      add(grp, cap(D, DH, 32), mat, [0, Y0, -0.02]);
      // the helmet comes down over the back and sides of the head (open at the front for the face)
      add(grp, new THREE.CylinderGeometry(D - 0.02, D - 0.04, 0.5, 32, 1, true, Math.PI * 0.36, Math.PI * 1.28), mat, [0, Y0 - 0.25, -0.02]);
      add(grp, new THREE.TorusGeometry(D - 0.01, 0.075, 10, 40), mat, [0, Y0, -0.02], [Math.PI / 2, 0, 0]);       // thick rim
      const sm = add(grp, new THREE.TorusGeometry(D, 0.022, 6, 40, Math.PI), seam, [0, Y0, -0.02], [0, Math.PI / 2, 0], [1, DH / D, 1]);
      sm.castShadow = false;
      for (const sx of [-1, 1]) add(grp, new THREE.CapsuleGeometry(0.2, 0.42, 6, 14), flap, [sx * 0.74, 0.44, 0.08], [0, 0, 0], [0.75, 1, 1.35]);
      // the goggle strap runs from behind the goggles down the sides and round the back just above the rim (tilted, not level)
      add(grp, new THREE.TorusGeometry(D + 0.015, 0.05, 8, 56, Math.PI * 1.44), strap, [0, 1.06, -0.03], [Math.PI / 2 - 0.2, 0, Math.PI * 0.78]); // open at the front: it ends at the goggles' outer rims
      for (const sx of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(sx * 0.29, 1.21, 0.6); g.rotation.set(-0.38, sx * 0.42, 0); grp.add(g);
        add(g, new THREE.TorusGeometry(0.22, 0.065, 10, 24), strap, [0, 0, 0]);
        add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), lens, [0, 0, 0], [Math.PI / 2, 0, 0]);
      }
      add(grp, box, strap, [0, 1.21, 0.69], [-0.38, 0, 0], [0.16, 0.08, 0.07]);
      break;
    }
    case "beanie": // H11
      mat.flatShading = false;
      add(grp, cap(R + 0.03, 0.62, 20), mat, [0, 0.78, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.2, 20), mat, [0, 0.82, 0]);
      break;
  }
  return grp;
};
