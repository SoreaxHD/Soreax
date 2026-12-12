// Suburb street: a sunny American-style residential street. A road along z (x -7..7 by default, `roadWidth`, yellow
// centre line), kerbs, sidewalks beside it, lawns, and two rows of two-storey clapboard houses facing the road, each with
// shutters, flower boxes, a porch, a picket fence, a mailbox, bushes and a tree. Power poles with wires run along the
// left side, cars are parked along both kerbs (none between z = carsClear[0] and carsClear[1], where actors stand).
// Scale matches the avatars (about 5.3 units tall): the houses are scaled x2, so doors are about 6 units high.
// `night` lights the windows, porch lamps and street lamps.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeCanvas, toTexture } from "../tex/textures";

export type SuburbParams = {
  night: boolean;
  /** parked cars along the kerbs */
  cars: boolean;
  /** no cars between these z values (keep the acting area free) */
  carsClear: [number, number];
  /** first and last house row position along z */
  span: [number, number];
  /** asphalt width; everything beside the road moves out with it */
  roadWidth: number;
};
export const SUBURB_DEFAULTS: SuburbParams = { night: false, cars: true, carsClear: [-32, 12], span: [-150, 70], roadWidth: 14 };

const rng = (seed: number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};

// ---------- textures (cached per key: every house shares them) ----------
const texCache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, repeat: [number, number], draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const k = key + repeat.join("x");
  if (!texCache.has(k)) {
    const { canvas, ctx } = makeCanvas(w, h);
    draw(ctx, w, h);
    texCache.set(k, toTexture(canvas, repeat));
  }
  return texCache.get(k)!;
};
const woodTex = (base: string, planks: number, seed: number, repeat: [number, number] = [1, 1], rot = false) => {
  const t = tex(`wood${base}${planks}${seed}${rot}`, 512, 512, repeat, (g, w, h) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    const pw = w / planks;
    for (let p = 0; p < planks; p++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,240,220"},${r() * 0.1})`; g.fillRect(p * pw, 0, pw, h);
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = `rgba(50,25,8,${0.06 + r() * 0.14})`; g.lineWidth = 0.8 + r() * 2.2; g.beginPath();
        const x0 = p * pw + r() * pw, a = 1 + r() * 5, f = 0.01 + r() * 0.03, ph = r() * 9;
        for (let y = 0; y <= h; y += 8) { const x = x0 + Math.sin(y * f + ph) * a; if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = "rgba(25,12,4,0.55)"; g.fillRect(p * pw, 0, 3, h);
      g.fillRect(p * pw, r() * h, pw, 2);
    }
  });
  if (rot) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
  return t;
};
const sidingTex = (base: string, repeat: [number, number]) => tex(`siding${base}`, 256, 256, repeat, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n, gr = g.createLinearGradient(0, y, 0, y + h / n);
    gr.addColorStop(0, "rgba(0,0,0,0.18)"); gr.addColorStop(0.15, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(255,255,255,0.06)");
    g.fillStyle = gr; g.fillRect(0, y, w, h / n);
  }
  const r = rng(7); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 6 + r() * 20, 1); }
});
const grassTex = (base: string, repeat: [number, number]) => tex(`grass${base}`, 256, 256, repeat, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,60,10" : "140,200,90"},${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2 + r() * 4); }
});
const concreteTex = (repeat: [number, number]) => tex("concrete", 256, 256, repeat, (g, w, h) => {
  g.fillStyle = "#c9c4b9"; g.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
});
const asphaltTex = (repeat: [number, number]) => tex("asphalt", 256, 256, repeat, (g, w, h) => {
  g.fillStyle = "#3c3c40"; g.fillRect(0, 0, w, h); const r = rng(9);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.fillStyle = "#e8c547"; g.fillRect(w / 2 - 4, 0, 8, h * 0.55);
});
const brickTex = (repeat: [number, number]) => tex("brick", 256, 256, repeat, (g, w, h) => {
  g.fillStyle = "#c9c1b2"; g.fillRect(0, 0, w, h); const r = rng(13);
  const bh = 32, bw = 64;
  for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) {
    const off = (y / bh) % 2 ? bw / 2 : 0; g.fillStyle = "#8e3b2e"; g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
    g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
  }
});

// ---------- small builders ----------
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const S = (c: string, r = 0.6) => {
  const k = c + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k)!;
};
const RBX = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};
const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
};
const lit = (c: string) => new THREE.MeshBasicMaterial({ color: c });

const flowers = (n: number, w: number, seed: number) => {
  const g = new THREE.Group(), r = rng(seed), cols = ["#ff4d6d", "#ffd93d", "#ff8fab", "#ffffff", "#b388ff"];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * w, z = (r() - 0.5) * 0.8;
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), S("#2e7d32"), x, 0.25, z, g);
    mesh(new THREE.SphereGeometry(0.14, 10, 8), S(cols[i % 5], 0.5), x, 0.55, z, g);
  }
  return g;
};

const house = (o: { wall: string; roof: string; shutter: string; lit: boolean; seed: number }) => {
  const w = 10, d = 8, h = 6.5, trim = "#f7f3ea";
  const g = new THREE.Group();
  box(w, h, d, new THREE.MeshStandardMaterial({ map: sidingTex(o.wall, [w / 4, h / 4]) }), 0, h / 2, 0, g);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.6, 0); shape.lineTo(w / 2 + 0.6, 0); shape.lineTo(0, h * 0.55); shape.closePath();
  const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 1.2, bevelEnabled: false }); rg.translate(0, h, -(d + 1.2) / 2);
  mesh(rg, new THREE.MeshStandardMaterial({ map: woodTex(o.roof, 8, 5) }), 0, 0, 0, g);
  const winMat = o.lit ? lit("#ffd98a") : S("#2b3550", 0.2), trimMat = S(trim);
  const win = (x: number, y: number) => {
    box(1.9, 1.9, 0.2, trimMat, x, y, d / 2 + 0.02, g); plane(1.6, 1.6, winMat, x, y, d / 2 + 0.13, g);
    box(0.1, 1.6, 0.1, trimMat, x, y, d / 2 + 0.16, g); box(1.6, 0.1, 0.1, trimMat, x, y, d / 2 + 0.16, g);
  };
  const wx = [-w / 4 - 0.4, w / 4 + 0.4];
  wx.forEach((x) => win(x, h * 0.62));
  box(1.8, 3.2, 0.2, trimMat, 0, 1.6, d / 2 + 0.02, g);
  plane(1.5, 3.0, new THREE.MeshStandardMaterial({ map: woodTex("#5a2e17", 3, 8) }), 0, 1.5, d / 2 + 0.13, g);
  const lamp = box(0.35, 0.5, 0.35, lit(o.lit ? "#ffe7a8" : "#e8dcc0"), 1.4, 2.8, d / 2 + 0.3, g); lamp.castShadow = false;
  box(3.4, 0.3, 2, S("#7a5a40"), 0, 0.15, d / 2 + 1, g);
  box(1.2, 3.5, 1.2, new THREE.MeshStandardMaterial({ map: brickTex([1, 2]) }), w / 2 - 2, h + 2.2, -1, g);
  const shut = S(o.shutter);
  wx.forEach((x, i) => {
    box(0.5, 1.9, 0.12, shut, x - 1.25, h * 0.62, d / 2 + 0.08, g); box(0.5, 1.9, 0.12, shut, x + 1.25, h * 0.62, d / 2 + 0.08, g);
    box(1.9, 0.35, 0.5, S("#6d4c41"), x, h * 0.62 - 1.15, d / 2 + 0.3, g);
    const fl = flowers(6, 1.6, o.seed * 3 + i); fl.position.set(x, h * 0.62 - 1.35, d / 2 + 0.3); fl.scale.setScalar(0.7); g.add(fl);
  });
  box(4.2, 0.25, 2.4, S(o.roof), 0, 3.6, d / 2 + 1.2, g);
  for (const x of [-1.9, 1.9]) box(0.25, 3.4, 0.25, trimMat, x, 1.85, d / 2 + 2.2, g);
  return g;
};

const roundTree = (s: number, seed: number, color = "#4caf3c") => {
  const g = new THREE.Group(), r = rng(seed);
  mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), S("#6d4a2e", 0.8), 0, 2, 0, g);
  const leaf = S(color, 0.75), leaf2 = S("#" + new THREE.Color(color).offsetHSL(0.02, 0, -0.06).getHexString(), 0.75);
  for (let i = 0; i < 6; i++) { const a = r() * 6.28; mesh(new THREE.SphereGeometry(1.4 + r() * 0.6, 20, 14), i % 2 ? leaf : leaf2, Math.cos(a) * 1.1, 4.6 + r() * 1.4, Math.sin(a) * 1.1, g); }
  mesh(new THREE.SphereGeometry(1.8, 20, 14), leaf, 0, 6, 0, g);
  g.scale.setScalar(s); return g;
};
const pineTree = (s: number, color = "#24502f") => {
  const g = new THREE.Group();
  box(0.6, 2, 0.6, S("#4b3220"), 0, 1, 0, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(2.4 - i * 0.6, 2.6, 7), new THREE.MeshStandardMaterial({ color, flatShading: true }), 0, 2.4 + i * 1.4, 0, g);
  g.scale.setScalar(s); return g;
};
const bush = (s: number, color: string) => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.75, 16, 12), S(color, 0.8), -0.6 + i * 0.6, 0.55, (i % 2) * 0.2, g);
  g.scale.setScalar(s); return g;
};
const fence = (len: number) => {
  const g = new THREE.Group(), m = S("#f5f5f0", 0.5), picket = RBX(0.28, 1.6, 0.12, 0.04);
  for (let x = -len / 2; x <= len / 2; x += 0.7) mesh(picket, m, x, 0.8, 0, g);
  mesh(RBX(len, 0.16, 0.1, 0.03), m, 0, 1.1, -0.08, g); mesh(RBX(len, 0.16, 0.1, 0.03), m, 0, 0.45, -0.08, g);
  return g;
};
const mailbox = (color: string) => {
  const g = new THREE.Group();
  mesh(RBX(0.18, 1.4, 0.18, 0.03), S("#5d4037"), 0, 0.7, 0, g); mesh(RBX(0.55, 0.5, 0.9, 0.2), S(color, 0.4), 0, 1.6, 0, g);
  mesh(RBX(0.05, 0.35, 0.12, 0.02), S("#ffeb3b"), 0.3, 1.8, 0.2, g);
  return g;
};
const car = (color: string, night: boolean) => {
  const g = new THREE.Group(); g.scale.setScalar(2);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 }), glass = S("#1c2833", 0.15);
  mesh(RBX(2.4, 1.0, 5, 0.3), paint, 0, 0.95, 0, g); mesh(RBX(2.1, 0.9, 2.6, 0.3), paint, 0, 1.8, -0.3, g);
  mesh(RBX(2.15, 0.65, 2.3, 0.2), glass, 0, 1.85, -0.3, g);
  for (const x of [-1.15, 1.15]) for (const z of [-1.6, 1.6]) {
    mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 18), S("#1a1a1a", 0.8), x, 0.48, z, g).rotation.z = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.37, 12), S("#cfd8dc", 0.3), x, 0.48, z, g).rotation.z = Math.PI / 2;
  }
  for (const x of [-0.8, 0.8]) {
    mesh(RBX(0.45, 0.25, 0.1, 0.05), night ? lit("#fffbe0") : S("#f4f1e4", 0.2), x, 1.05, 2.5, g);
    mesh(RBX(0.45, 0.2, 0.1, 0.05), night ? lit("#ff3030") : S("#c62828", 0.3), x, 1.1, -2.5, g);
  }
  return g;
};
const powerPole = (h: number) => {
  const g = new THREE.Group(), m = S("#6b4f37", 0.9);
  mesh(new THREE.CylinderGeometry(0.18, 0.24, h, 8), m, 0, h / 2, 0, g); mesh(RBX(2.6, 0.18, 0.18, 0.03), m, 0, h - 0.8, 0, g);
  return g;
};
const streetLamp = (night: boolean) => {
  const g = new THREE.Group(); g.scale.setScalar(1.6); const m = S("#222");
  box(0.25, 6, 0.25, m, 0, 3, 0, g); box(1.4, 0.2, 0.2, m, 0.6, 6, 0, g);
  box(0.6, 0.35, 0.6, night ? lit("#fff1c4") : S("#e8e4d8", 0.3), 1.2, 5.8, 0, g).castShadow = false;
  return g;
};
const hydrant = () => {
  const g = new THREE.Group(), m = S("#e53935", 0.35);
  mesh(new THREE.CylinderGeometry(0.28, 0.32, 1, 14), m, 0, 0.5, 0, g); mesh(new THREE.SphereGeometry(0.3, 14, 10), m, 0, 1.0, 0, g);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 10), m, 0, 0.65, 0, g).rotation.z = Math.PI / 2;
  return g;
};

export const buildSuburb = (scene: THREE.Scene, p: SuburbParams) => {
  const e = p.roadWidth / 2 - 5; // how far everything beside the road moves out
  const flat = (m: THREE.Mesh) => { m.rotation.x = -Math.PI / 2; return m; };
  flat(plane(600, 600, new THREE.MeshStandardMaterial({ map: grassTex(p.night ? "#3f7330" : "#5c9a42", [120, 120]) }), 0, 0, 0, scene));
  flat(plane(p.roadWidth, 600, new THREE.MeshStandardMaterial({ map: asphaltTex([1, 46]) }), 0, 0.02, 0, scene));
  for (const x of [-6.5 - e, 6.5 + e]) flat(plane(3, 600, new THREE.MeshStandardMaterial({ map: concreteTex([1, 200]) }), x, 0.04, 0, scene));
  for (const x of [-5.05 - e, 5.05 + e]) box(0.3, 0.3, 600, S("#bdbdbd"), x, 0.15, 0, scene);

  const walls = ["#e8e0cf", "#cfd8dc", "#f1e3c6", "#c9d6c0", "#e6cfc9", "#d8d0e6"], roofs = ["#4a3426", "#38404a", "#5b2f2a", "#3b4a35"];
  const shutters = ["#2f4f6f", "#6d2e2e", "#2e5d3a", "#4a4a4a"], carCols = ["#1e88e5", "#e53935", "#fdd835", "#43a047", "#f5f5f5", "#8e24aa"];
  let k = 0;
  for (let z = p.span[0]; z <= p.span[1]; z += 26) for (const side of [-1, 1]) {
    const hs = house({ wall: walls[k % walls.length], roof: roofs[k % roofs.length], shutter: shutters[k % 4], lit: p.night && k % 3 !== 1, seed: k });
    k++;
    hs.scale.setScalar(2); hs.position.set(side * (23.5 + e), 0, z); hs.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(hs);
    const path = flat(plane(2.6, 7.5, new THREE.MeshStandardMaterial({ map: concreteTex([1, 2]) }), side * (11.7 + e), 0.05, z, scene)); path.rotation.z = Math.PI / 2;
    const tree = k % 3 === 0 ? pineTree(1.9) : roundTree(1.55 + (k % 2) * 0.2, k); tree.position.set(side * (17 + e), 0, z + 13); scene.add(tree);
    for (const dz of [-6.6, 6.6]) { const f = fence(9.5); f.scale.setScalar(1.25); f.position.set(side * (8.4 + e), 0, z + dz); f.rotation.y = Math.PI / 2; scene.add(f); }
    const mb = mailbox(["#d32f2f", "#1565c0", "#2e7d32"][k % 3]); mb.scale.setScalar(1.6); mb.position.set(side * (8.3 + e), 0, z + 2.2); scene.add(mb);
    for (const dz of [-4, 4]) { const b = bush(1.4, k % 2 ? "#3f9a36" : "#4caf50"); b.position.set(side * (13.2 + e), 0, z + dz); scene.add(b); }
    const fl = flowers(16, 5, k); fl.position.set(side * (9.6 + e), 0, z - 7); fl.rotation.y = Math.PI / 2; scene.add(fl);
    const cz = z + 9;
    if (p.cars && k % 3 !== 2 && (cz < p.carsClear[0] || cz > p.carsClear[1])) {
      const c = car(carCols[k % 6], p.night); c.position.set(side * (2.55 + e), 0, cz); c.rotation.y = side > 0 ? 0 : Math.PI; scene.add(c);
    }
  }
  // power poles and two sagging wires on the left side
  const poles: [number, number][] = [];
  for (let z = p.span[0]; z <= p.span[1]; z += 24) { const pp = powerPole(15); pp.position.set(-8.4 - e, 0, z + 5); scene.add(pp); poles.push([-8.4 - e, z + 5]); }
  for (const dx of [-1.1, 1.1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < poles.length - 1; i++) {
      const [x0, z0] = poles[i], [x1, z1] = poles[i + 1];
      for (let s = 0; s <= 12; s++) { const u = s / 12; pts.push(new THREE.Vector3(x0 + dx + (x1 - x0) * u, 14.2 - Math.sin(u * Math.PI) * 0.6, z0 + (z1 - z0) * u)); }
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#202020" })));
  }
  // street lamps on the right sidewalk; at night the nearest ones carry a light
  for (let z = p.span[0] + 12; z <= p.span[1]; z += 36) {
    const l = streetLamp(p.night); l.position.set(7.9 + e, 0, z); l.rotation.y = Math.PI; scene.add(l);
    if (p.night && Math.abs(z) < 60) { const pl = new THREE.PointLight("#ffd98a", 40, 22, 2); pl.position.set(6 + e, 8.6, z); scene.add(pl); }
  }
  const hy = hydrant(); hy.scale.setScalar(1.6); hy.position.set(7.6 + e, 0, 6); scene.add(hy);
};
