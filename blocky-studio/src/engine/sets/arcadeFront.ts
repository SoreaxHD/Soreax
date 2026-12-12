// The arcade from the street: a pavement and road in front of a row of shops; in the middle the arcade, with a big
// neon ARCADE sign ringed by bulbs, a striped awning, glass doors and shop windows glowing with game screens.
// Plain neighbouring shops either side. The facade stands at z = -12, the doors centred at x = 0; the pavement runs
// from z = -12 to z = -4, the road beyond it toward +Z. `night` lights the windows and street lamps more strongly.
import * as THREE from "three";
import { hash01 } from "../core/rng";
import type { Vfx } from "../vfx";
import { box, cyl, glow, neonText, plane, pointLight, signTexture, std, surface } from "./kit";

export type ArcadeFrontParams = { night: boolean; wall: string; neighbours: string[] };
export const ARCADE_FRONT_DEFAULTS: ArcadeFrontParams = { night: false, wall: "#3b2a5a", neighbours: ["#c9a27a", "#8fa6a0", "#d9c7a0", "#a7838a"] };

export const buildArcadeFront = (scene: THREE.Scene, p: ArcadeFrontParams, seed: number): Vfx[] => {
  const FZ = -12, night = p.night;
  // road, kerb, pavement
  plane(scene, 400, 300, surface("#2a2a2e", "#3c3c42", [60, 45], 41), [0, 0, 140], [-Math.PI / 2, 0, 0]);
  const slab = signTexture(256, 256, (c, w) => { c.fillStyle = "#b8b2a8"; c.fillRect(0, 0, w, w); c.strokeStyle = "#8e887e"; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, w); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } });
  slab.repeat.set(30, 2); slab.wrapS = slab.wrapT = THREE.RepeatWrapping;
  box(scene, [240, 0.4, 8.6], new THREE.MeshStandardMaterial({ map: slab, roughness: 0.9 }), [0, 0.2, FZ + 4.3]);
  box(scene, [240, 0.45, 0.5], std("#9a948a"), [0, 0.22, FZ + 8.6]);
  for (let x = -100; x < 100; x += 8) box(scene, [4, 0.02, 0.4], std("#e8e4d8"), [x, 0.02, FZ + 18]); // centre line

  // the arcade building
  const AW = 26, AH = 15;
  box(scene, [AW, AH, 3], surface("#24183c", p.wall, [4, 3], 42), [0, AH / 2, FZ - 1.5]);
  box(scene, [AW + 0.6, 0.6, 3.4], std("#1a1028"), [0, AH + 0.3, FZ - 1.5]);
  // shop windows full of screens, either side of the doors
  const win = (k: number) => signTexture(256, 160, (c, w, h) => {
    c.fillStyle = "#120a22"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 12 + i * 62;
      c.fillStyle = "#2a1e46"; c.fillRect(x, 40, 52, h - 40);
      c.fillStyle = ["#ff3fa4", "#2ee6ff", "#ffd23f", "#7cfc00"][(i + k) % 4]; c.fillRect(x + 8, 52, 36, 28);
      c.fillStyle = "#ffffff"; c.fillRect(x + 6, 32, 40, 10);
    }
  });
  for (const s of [-1, 1]) {
    plane(scene, 8, 5.2, glow("#ffffff", night ? 1.2 : 0.85, win(s + 1)), [s * 7.6, 3.6, FZ + 0.02]);
    const fr = std("#15101e");
    box(scene, [8.4, 0.3, 0.4], fr, [s * 7.6, 1.0, FZ + 0.1]); box(scene, [8.4, 0.3, 0.4], fr, [s * 7.6, 6.2, FZ + 0.1]);
    box(scene, [0.3, 5.5, 0.4], fr, [s * 3.5, 3.6, FZ + 0.1]); box(scene, [0.3, 5.5, 0.4], fr, [s * 11.7, 3.6, FZ + 0.1]);
  }
  // glass doors with warm light behind
  plane(scene, 5, 7, glow("#ffd9a8", night ? 1.0 : 0.8), [0, 3.5, FZ + 0.02]);
  const dfr = std("#c8c8d0", { metalness: 0.7, roughness: 0.3 });
  box(scene, [0.2, 7, 0.3], dfr, [-2.5, 3.5, FZ + 0.15]); box(scene, [0.2, 7, 0.3], dfr, [2.5, 3.5, FZ + 0.15]); box(scene, [0.2, 7, 0.3], dfr, [0, 3.5, FZ + 0.15]);
  box(scene, [5.2, 0.25, 0.3], dfr, [0, 7.0, FZ + 0.15]);
  // striped awning
  const stripes = signTexture(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#e2264d"; c.fillRect(i * 32, 0, 32, h); } });
  const awn = box(scene, [AW - 1, 0.2, 3.2], new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8 }), [0, 7.8, FZ + 1.5], [0.32, 0, 0]);
  awn.castShadow = true;
  box(scene, [AW - 1, 0.8, 0.12], new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8 }), [0, 7.05, FZ + 3.0]);
  // the big sign with chasing bulbs round its edge
  const sign = signTexture(1024, 300, (c, w, h) => { c.fillStyle = "#14081e"; c.fillRect(0, 0, w, h); neonText(c, "ARCADE", w / 2, h / 2 + 8, 210, "#ff3fa4"); });
  box(scene, [18.6, 5.4, 0.6], std("#1a0e26"), [0, 11.2, FZ + 0.2]);
  plane(scene, 17.6, 5.0, glow("#ffffff", 1.5, sign), [0, 11.2, FZ + 0.52]);
  const bulb = new THREE.SphereGeometry(0.17, 10, 8), onM = glow("#ffe9a0", 2.4), offM = std("#5a4a30");
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) {
    const t = i / 46, per = 2 * (18.6 + 5.4), d = t * per;
    let x: number, y: number;
    if (d < 18.6) { x = -9.3 + d; y = 13.9; } else if (d < 18.6 + 5.4) { x = 9.3; y = 13.9 - (d - 18.6); } else if (d < 2 * 18.6 + 5.4) { x = 9.3 - (d - 18.6 - 5.4); y = 8.5; } else { x = -9.3; y = 8.5 + (d - 2 * 18.6 - 5.4); }
    const b = new THREE.Mesh(bulb, onM); b.position.set(x, y, FZ + 0.6); scene.add(b); bulbs.push(b);
  }
  const fx: Vfx[] = [{ object: new THREE.Object3D(), update: (f) => { const step = Math.floor(f / 4); bulbs.forEach((b, i) => (b.material = (i + step) % 3 === 0 ? offM : onM)); } }];

  // neighbouring shops: plain fronts with windows and doors
  const shop = (x: number, w: number, h: number, color: string, k: number) => {
    box(scene, [w, h, 3], surface(new THREE.Color(color).multiplyScalar(0.8).getStyle(), color, [w / 8, h / 8], 50 + k), [x, h / 2, FZ - 1.5]);
    box(scene, [w + 0.4, 0.5, 3.4], std("#5a5048"), [x, h + 0.25, FZ - 1.5]);
    for (let fl = 0; fl < Math.floor(h / 5); fl++) for (let i = 0; i < Math.floor(w / 4); i++) {
      const wx = x - w / 2 + 2.2 + i * 4, wy = 2.4 + fl * 5 + (fl > 0 ? 1 : 0);
      if (fl === 0 && i === 1) { box(scene, [2.2, 4.6, 0.2], std("#4a3020"), [wx, 2.3, FZ + 0.05]); continue; }
      const lit = night && hash01(i + fl * 7 + k * 31, seed) < 0.5;
      box(scene, [2.4, 2.8, 0.2], lit ? glow("#ffd890", 1.1) : std("#2c3440", { roughness: 0.2, metalness: 0.3 }), [wx, wy, FZ + 0.05]);
    }
  };
  shop(-AW / 2 - 7, 14, 12, p.neighbours[0], 0);
  shop(-AW / 2 - 21, 14, 16, p.neighbours[1], 1);
  shop(AW / 2 + 7, 14, 13, p.neighbours[2], 2);
  shop(AW / 2 + 21, 14, 11, p.neighbours[3], 3);
  // street lamps along the kerb
  for (const x of [-26, 0, 26]) {
    const lx = x + 13;
    cyl(scene, 0.15, 9, std("#2a2a30"), [lx, 4.5, FZ + 7.6], [0, 0, 0], 8);
    box(scene, [0.2, 0.2, 1.6], std("#2a2a30"), [lx, 9, FZ + 6.9]);
    box(scene, [0.8, 0.3, 0.8], glow("#fff1c8", night ? 2 : 0.9), [lx, 8.8, FZ + 6.2]);
    if (night) pointLight(scene, "#ffdca0", 30, [lx, 8.4, FZ + 6.2], 18, 2);
  }
  pointLight(scene, "#ff3fa4", night ? 30 : 10, [0, 10, FZ + 4], 20, 2);
  return fx;
};
