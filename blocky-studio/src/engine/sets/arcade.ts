// Arcade interior: a closed, dim room lit by neon strips and glowing screens. Rows of arcade cabinets along both side
// walls and the back wall, a patterned carpet, and at the back in the middle a broken claw machine against the wall.
// Behind the claw machine the back wall has a glass panel looking into a small hidden room whose floor is covered with
// used birthday candles. `claw.pulled` (0..1) slides the machine forward to reveal the panel. The entrance (glass double
// doors with a WELCOME sign) is in the front wall; `doorOpen` (0..1) swings the doors in, letting daylight in.
// Room: x -18..18, z -18..14, y 0..12. Claw machine at (0, -16.2) facing +Z; glass panel x -2.2..2.2, y 0.6..6.4 in the
// back wall; hidden room x -6..6, z -26..-18. Entrance doors centred at x = 9 in the front wall (z = 14).
import * as THREE from "three";
import { hash01 } from "../core/rng";
import type { Vfx } from "../vfx";
import { box, cyl, glow, neonText, plane, pointLight, signTexture, std, surface } from "./kit";

export type ArcadeParams = {
  claw: { pulled: number; broken: boolean };
  doorOpen: number;
  /** animate within the shot: [first local frame, last local frame, value from, value to] (eased) */
  clawAnim?: [number, number, number, number];
  doorAnim?: [number, number, number, number];
  /** the hidden room's candles: how many, and the fraction that burn */
  candles: { count: number; lit: number };
  wall: string; neon: [string, string, string];
};
export const ARCADE_DEFAULTS: ArcadeParams = {
  claw: { pulled: 0, broken: true },
  doorOpen: 0,
  candles: { count: 360, lit: 0.18 },
  wall: "#2a1e46", neon: ["#ff3fa4", "#2ee6ff", "#ffd23f"],
};
const W = 36, Z0 = -18, Z1 = 14, H = 12;

const GAMES = [
  { name: "ZAP!", body: "#d62839", scr: ["#0d1b2a", "#ff3fa4", "#2ee6ff"] },
  { name: "RACER", body: "#1d4ed8", scr: ["#102a10", "#7cfc00", "#ffd23f"] },
  { name: "BLOX", body: "#7c3aed", scr: ["#1a0d2a", "#ffd23f", "#ff6b35"] },
  { name: "STAR", body: "#111118", scr: ["#000814", "#ffffff", "#2ee6ff"] },
  { name: "DINO", body: "#0f9d58", scr: ["#1b1b00", "#ff3fa4", "#7cfc00"] },
  { name: "BOOM", body: "#f97316", scr: ["#200000", "#ffd23f", "#ff3fa4"] },
];

/** an upright arcade cabinet facing +Z, its base centred on the origin */
const cabinet = (i: number) => {
  const g = new THREE.Group(), game = GAMES[i % GAMES.length];
  const body = std(game.body, { roughness: 0.45 }), black = std("#121216", { roughness: 0.6 });
  const side = signTexture(128, 256, (c, w, h) => { c.fillStyle = game.body; c.fillRect(0, 0, w, h); c.fillStyle = game.scr[1]; c.beginPath(); c.moveTo(0, h * 0.35); c.lineTo(w, h * 0.2); c.lineTo(w, h * 0.32); c.lineTo(0, h * 0.47); c.fill(); c.fillStyle = game.scr[2]; c.fillRect(0, h * 0.55, w, 10); });
  const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 0.45 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.8, 7.0, 2.6), [sideM, sideM, body, body, black, body]);
  m.position.y = 3.5; m.castShadow = true; m.receiveShadow = true; g.add(m);
  // screen: a little pixel game, different on each cabinet
  const scr = signTexture(256, 200, (c, w, h) => {
    c.fillStyle = game.scr[0]; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 26; k++) { c.fillStyle = game.scr[1 + (k % 2)]; const s = 8 + (k % 3) * 6; c.fillRect(hash01(k, i) * (w - s), 30 + hash01(k + 50, i) * (h - 60), s, s); }
    c.fillStyle = "#ffffff"; c.font = "bold 22px monospace"; c.fillText("SCORE " + String(1000 + i * 2371).slice(0, 4) + "0", 14, 24);
    c.fillStyle = game.scr[1]; c.fillRect(w / 2 - 14, h - 34, 28, 18);
  });
  const screen = plane(g, 2.1, 1.7, glow("#ffffff", 1.25, scr), [0, 4.85, 1.12], [-0.22, 0, 0]);
  screen.receiveShadow = false;
  box(g, [2.5, 2.1, 0.2], black, [0, 4.85, 1.0], [-0.22, 0, 0]);
  // marquee
  const mq = signTexture(256, 80, (c, w, h) => { c.fillStyle = "#14101c"; c.fillRect(0, 0, w, h); neonText(c, game.name, w / 2, h / 2 + 2, 52, game.scr[1]); });
  plane(g, 2.7, 0.85, glow("#ffffff", 1.3, mq), [0, 6.45, 1.31]);
  box(g, [2.8, 0.25, 2.9], body, [0, 7.05, 0.15]);
  // control panel with a joystick and buttons
  box(g, [2.8, 0.5, 1.2], body, [0, 3.35, 1.6], [0.35, 0, 0]);
  cyl(g, 0.06, 0.5, black, [-0.6, 3.75, 1.65], [0, 0, 0], 8);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), std("#e11d48", { roughness: 0.3 })); ball.position.set(-0.6, 4.02, 1.65); g.add(ball);
  [game.scr[1], game.scr[2], "#ffffff"].forEach((col, k) => cyl(g, 0.12, 0.1, glow(col, 1.1), [0.15 + k * 0.38, 3.64, 1.62 + (k % 2) * 0.1], [0.35, 0, 0], 12));
  // coin door
  box(g, [0.9, 1.0, 0.06], std("#2b2b30", { metalness: 0.5, roughness: 0.4 }), [0, 1.6, 1.31]);
  for (const x of [-0.18, 0.18]) box(g, [0.12, 0.3, 0.02], glow("#ff3030", 1.4), [x, 1.75, 1.35]);
  return g;
};

/** the claw machine: a cabinet base, a glass case full of plush toys, a claw on a gantry, a sign on top */
const clawMachine = (broken: boolean) => {
  const g = new THREE.Group();
  const pink = std("#ff6fae", { roughness: 0.4 }), yellow = std("#ffd23f", { roughness: 0.4 }), chrome = std("#d8d8e0", { roughness: 0.25, metalness: 0.8 });
  box(g, [3.6, 3.2, 3.6], pink, [0, 1.6, 0]);
  box(g, [3.7, 0.25, 3.7], yellow, [0, 3.3, 0]);
  box(g, [3.7, 0.25, 3.7], yellow, [0, 7.3, 0]);
  box(g, [3.6, 1.0, 3.6], pink, [0, 7.9, 0]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, [0.18, 4.0, 0.18], yellow, [x * 1.72, 5.3, z * 1.72]);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, depthWrite: false });
  for (const [s, p, r] of [[[3.4, 3.8], [0, 5.3, 1.72], 0], [[3.4, 3.8], [1.72, 5.3, 0], Math.PI / 2], [[3.4, 3.8], [-1.72, 5.3, 0], Math.PI / 2]] as const)
    plane(g, s[0], s[1], glass, p as unknown as [number, number, number], [0, r, 0]);
  box(g, [3.4, 3.8, 0.1], std("#2a1a3a"), [0, 5.3, -1.72]);
  // plush toys: a pile of round critters
  const cols = ["#ff6b6b", "#4dabf7", "#ffd43b", "#69db7c", "#da77f2", "#ffa94d", "#f8f9fa"];
  for (let k = 0; k < 26; k++) {
    const r = 0.32 + hash01(k, 3) * 0.14, x = (hash01(k, 4) - 0.5) * 2.6, z = (hash01(k, 5) - 0.5) * 2.6, y = 3.45 + r + (k > 14 ? 0.45 : 0) + hash01(k, 6) * 0.2;
    const toy = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), std(cols[k % cols.length], { roughness: 0.95 }));
    toy.position.set(x, y, z); toy.castShadow = true; g.add(toy);
    for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), std("#111")); e.position.set(x + ex * r * 3, y + r * 0.25, z + r * 0.95); g.add(e); }
  }
  // gantry, cable and a three-fingered claw hanging askew
  box(g, [3.2, 0.12, 0.12], chrome, [0, 7.0, 0.3]);
  box(g, [0.3, 0.2, 0.3], chrome, [0.6, 6.9, 0.3]);
  cyl(g, 0.025, 1.2, chrome, [0.6, 6.25, 0.3], [0, 0, 0], 6);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2, f = box(g, [0.07, 0.6, 0.07], chrome, [0.6 + Math.sin(a) * 0.18, 5.45, 0.3 + Math.cos(a) * 0.18]);
    f.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5);
  }
  // front: joystick, button, coin slot, prize chute
  box(g, [3.0, 0.45, 0.9], yellow, [0, 3.0, 1.95]);
  cyl(g, 0.05, 0.45, std("#111"), [-0.6, 3.4, 2.0], [0, 0, 0], 8);
  const kb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), std("#e11d48")); kb.position.set(-0.6, 3.65, 2.0); g.add(kb);
  cyl(g, 0.2, 0.12, glow("#2ee6ff", broken ? 0.3 : 1.2), [0.5, 3.28, 2.05], [0, 0, 0], 14);
  box(g, [1.2, 1.0, 0.1], std("#1a1a1f"), [0.6, 1.2, 1.82]);
  // the sign: dark and dead when broken
  const sign = signTexture(256, 72, (c, w, h) => { c.fillStyle = "#1a0d24"; c.fillRect(0, 0, w, h); if (broken) { c.fillStyle = "#4a3a58"; c.font = "900 50px Arial Black, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("CLAW", w / 2, h / 2 + 2); } else neonText(c, "CLAW", w / 2, h / 2 + 2, 50, "#ff3fa4"); });
  plane(g, 3.2, 0.9, broken ? new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 }) : glow("#ffffff", 1.3, sign), [0, 7.9, 1.81]);
  if (broken) { // a paper note taped on the glass
    const note = signTexture(200, 140, (c, w, h) => { c.fillStyle = "#f6f1e2"; c.fillRect(0, 0, w, h); c.fillStyle = "#c0281e"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText("OUT OF", w / 2, 52); c.fillText("ORDER", w / 2, 96); c.fillStyle = "rgba(220,220,200,0.8)"; c.fillRect(70, 0, 60, 14); });
    plane(g, 1.5, 1.05, new THREE.MeshStandardMaterial({ map: note, roughness: 0.9 }), [-0.5, 5.6, 1.76], [0, 0, 0.06]);
  }
  return g;
};

export const buildArcade = (scene: THREE.Scene, p: ArcadeParams, seed: number): Vfx[] => {
  const fx: Vfx[] = [];
  // carpet: dark with neon shapes
  const carpet = signTexture(512, 512, (c, w, h) => {
    c.fillStyle = "#16112c"; c.fillRect(0, 0, w, h);
    const col = ["#ff3fa4", "#2ee6ff", "#ffd23f", "#7cfc00", "#a66bff"];
    for (let k = 0; k < 60; k++) {
      c.strokeStyle = c.fillStyle = col[k % col.length]; c.lineWidth = 6;
      const x = hash01(k, 11) * w, y = hash01(k, 12) * h, s = 14 + hash01(k, 13) * 22;
      switch (k % 4) {
        case 0: c.beginPath(); c.arc(x, y, s * 0.6, 0, Math.PI * 2); c.stroke(); break;
        case 1: c.beginPath(); c.moveTo(x, y - s * 0.6); c.lineTo(x + s * 0.6, y + s * 0.5); c.lineTo(x - s * 0.6, y + s * 0.5); c.closePath(); c.stroke(); break;
        case 2: c.beginPath(); c.moveTo(x - s, y); for (let q = 0; q < 4; q++) c.lineTo(x - s + (q + 1) * s * 0.5, y + (q % 2 ? -1 : 1) * s * 0.3); c.stroke(); break;
        case 3: c.fillRect(x - 4, y - 4, 9, 9); break;
      }
    }
  });
  carpet.repeat.set(W / 9, (Z1 - Z0) / 9); carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping;
  plane(scene, W, Z1 - Z0, new THREE.MeshStandardMaterial({ map: carpet, roughness: 1 }), [0, 0, (Z0 + Z1) / 2], [-Math.PI / 2, 0, 0]);
  plane(scene, W, Z1 - Z0, surface("#0e0c18", "#1c1830", [4, 4], 5), [0, H, (Z0 + Z1) / 2], [Math.PI / 2, 0, 0]);
  const wall = surface("#1c1430", p.wall, [5, 2], 21);
  // back wall with the panel opening (x -2.2..2.2, y 0.6..6.4)
  const px = 2.2, py0 = 0.6, py1 = 6.4;
  box(scene, [W / 2 - px, H, 0.6], wall, [-(W / 2 + px) / 2, H / 2, Z0]);
  box(scene, [W / 2 - px, H, 0.6], wall, [(W / 2 + px) / 2, H / 2, Z0]);
  box(scene, [2 * px, py0, 0.6], wall, [0, py0 / 2, Z0]);
  box(scene, [2 * px, H - py1, 0.6], wall, [0, (H + py1) / 2, Z0]);
  box(scene, [0.6, H, Z1 - Z0], wall, [-W / 2, H / 2, (Z0 + Z1) / 2]);
  box(scene, [0.6, H, Z1 - Z0], wall, [W / 2, H / 2, (Z0 + Z1) / 2]);
  // front wall with the entrance (x 6.5..11.5, y 0..7.5)
  const dx0 = 6.5, dx1 = 11.5, dh = 7.5;
  box(scene, [dx0 + W / 2, H, 0.6], wall, [(dx0 - W / 2) / 2, H / 2, Z1]);
  box(scene, [W / 2 - dx1, H, 0.6], wall, [(W / 2 + dx1) / 2, H / 2, Z1]);
  box(scene, [dx1 - dx0, H - dh, 0.6], wall, [(dx0 + dx1) / 2, (H + dh) / 2, Z1]);
  // neon strips round the top of the walls, in three colours
  const [n0, n1, n2] = p.neon;
  box(scene, [W - 1, 0.18, 0.18], glow(n0, 2.2), [0, 10.4, Z0 + 0.4]);
  box(scene, [W - 1, 0.18, 0.18], glow(n1, 2.2), [0, 10.0, Z0 + 0.4]);
  box(scene, [0.18, 0.18, Z1 - Z0 - 1], glow(n1, 2.2), [-W / 2 + 0.4, 10.4, (Z0 + Z1) / 2]);
  box(scene, [0.18, 0.18, Z1 - Z0 - 1], glow(n0, 2.2), [W / 2 - 0.4, 10.4, (Z0 + Z1) / 2]);
  box(scene, [W - 1, 0.18, 0.18], glow(n2, 2.2), [0, 10.4, Z1 - 0.4]);
  // cabinets: along both side walls and the back wall either side of the claw machine
  let k = 0;
  for (let z = Z0 + 4.5; z < Z1 - 5; z += 3.3, k++) {
    const l = cabinet(k); l.position.set(-W / 2 + 1.7, 0, z); l.rotation.y = Math.PI / 2; scene.add(l);
    const r = cabinet(k + 3); r.position.set(W / 2 - 1.7, 0, z); r.rotation.y = -Math.PI / 2; scene.add(r);
  }
  for (const x of [-11.5, -8.2, 8.2, 11.5]) { const c = cabinet(k++); c.position.set(x, 0, Z0 + 1.7); scene.add(c); }
  // a back-to-back island of cabinets down the middle of the room
  for (const z of [-2, 1.3]) for (const s of [-1, 1]) { const c = cabinet(k++); c.position.set(s * 1.4 - 9, 0, z); c.rotation.y = s * Math.PI / 2; scene.add(c); }
  // the claw machine, slid forward as it is pulled away from the wall
  const claw = clawMachine(p.claw.broken);
  const placeClaw = (v: number) => { const q = Math.min(1, Math.max(0, v)); claw.position.set(q * 1.2, 0, Z0 + 2.15 + q * 4.2); claw.rotation.y = -q * 0.25; };
  placeClaw(p.claw.pulled);
  scene.add(claw);
  const anim = (a: [number, number, number, number], f: number) => { const t = Math.min(1, Math.max(0, (f - a[0]) / Math.max(1, a[1] - a[0]))), e = t * t * (3 - 2 * t); return a[2] + (a[3] - a[2]) * e; };
  if (p.clawAnim) { const a = p.clawAnim; fx.push({ object: new THREE.Object3D(), update: (f) => placeClaw(anim(a, f)) }); }

  // the glass panel and the hidden room behind it
  const glass = new THREE.MeshPhysicalMaterial({ color: "#a8c8d8", transparent: true, opacity: 0.22, roughness: 0.02, metalness: 0.1, depthWrite: false });
  plane(scene, 2 * px, py1 - py0, glass, [0, (py0 + py1) / 2, Z0 + 0.05]);
  const frame = std("#3a3a42", { metalness: 0.6, roughness: 0.4 });
  box(scene, [2 * px + 0.3, 0.2, 0.7], frame, [0, py0, Z0]); box(scene, [2 * px + 0.3, 0.2, 0.7], frame, [0, py1, Z0]);
  box(scene, [0.2, py1 - py0, 0.7], frame, [-px, (py0 + py1) / 2, Z0]); box(scene, [0.2, py1 - py0, 0.7], frame, [px, (py0 + py1) / 2, Z0]);
  const RZ0 = -26, RW = 12, RH = 8;
  const dull = surface("#2c302a", "#4a5046", [3, 2], 31);
  plane(scene, RW, Z0 - RZ0, surface("#2a2a28", "#44443e", [3, 3], 32), [0, 0.01, (Z0 + RZ0) / 2], [-Math.PI / 2, 0, 0]);
  box(scene, [RW, RH, 0.4], dull, [0, RH / 2, RZ0]);
  box(scene, [0.4, RH, Z0 - RZ0], dull, [-RW / 2, RH / 2, (Z0 + RZ0) / 2]);
  box(scene, [0.4, RH, Z0 - RZ0], dull, [RW / 2, RH / 2, (Z0 + RZ0) / 2]);
  box(scene, [RW, 0.4, Z0 - RZ0], dull, [0, RH, (Z0 + RZ0) / 2]);
  // the candles: thin striped sticks in rows on the floor, burnt down to different heights, a few still burning
  const n = p.candles.count, cols = ["#ff8fb8", "#8fd3ff", "#fff08f", "#a8f0a0", "#d0a8ff", "#ffffff"];
  const stick = new THREE.CylinderGeometry(0.07, 0.07, 1, 8), wick = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 4);
  const sticks = new THREE.InstancedMesh(stick, std("#ffffff", { roughness: 0.6 }), n);
  const flameGeo = new THREE.ConeGeometry(0.06, 0.22, 8);
  const lit: number[] = [];
  const mtx = new THREE.Matrix4(), col = new THREE.Color();
  const per = Math.ceil(Math.sqrt(n * 1.6));
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per), c = i % per;
    const x = -RW / 2 + 0.6 + (c / (per - 1)) * (RW - 1.2) + (hash01(i, seed) - 0.5) * 0.12;
    const z = Z0 - 0.7 - row * ((Z0 - RZ0 - 1.4) / Math.ceil(n / per)) + (hash01(i, seed + 1) - 0.5) * 0.12;
    const h = 0.18 + hash01(i, seed + 2) * 0.55;
    mtx.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((hash01(i, seed + 3) - 0.5) * 0.12, 0, (hash01(i, seed + 4) - 0.5) * 0.12)), new THREE.Vector3(1, h, 1));
    sticks.setMatrixAt(i, mtx);
    sticks.setColorAt(i, col.set(cols[i % cols.length]));
    const w = new THREE.Mesh(wick, std("#222")); w.position.set(x, h + 0.05, z); scene.add(w);
    if (hash01(i, seed + 5) < p.candles.lit) lit.push(i), (w.userData = { x, y: h + 0.2, z });
    if (w.userData.x !== undefined) {
      const f = new THREE.Mesh(flameGeo, glow("#ffb347", 2.6)); f.position.set(x, h + 0.2, z); f.userData.base = h + 0.2; f.name = "flame"; scene.add(f);
      fx.push({ object: new THREE.Object3D(), update: (frame) => { const s = 0.8 + 0.4 * hash01(Math.floor(frame / 2) + i * 13, seed); f.scale.set(1, s, 1); f.position.y = f.userData.base + (s - 1) * 0.1; } });
    }
  }
  sticks.castShadow = true; sticks.receiveShadow = true;
  scene.add(sticks);
  const roomLight = pointLight(scene, "#ffa04a", 26, [0, 2.4, (Z0 + RZ0) / 2], 16, 2);
  fx.push({ object: new THREE.Object3D(), update: (frame) => { roomLight.intensity = 26 * (0.85 + 0.25 * hash01(Math.floor(frame / 2), seed + 9)); } });

  // the entrance: glass double doors swinging in, daylight outside, a WELCOME sign above
  const open = Math.min(1, Math.max(0, p.doorAnim ? Math.max(p.doorAnim[2], p.doorAnim[3]) : p.doorOpen));
  const hinges: [THREE.Group, number][] = [];
  const doorGlass = new THREE.MeshPhysicalMaterial({ color: "#d8ecff", transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
  const dframe = std("#c8c8d0", { metalness: 0.7, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(), half = (dx1 - dx0) / 2;
    hinge.position.set(s < 0 ? dx0 : dx1, 0, Z1 - 0.1);
    hinge.rotation.y = s * -Math.min(1, Math.max(0, p.doorOpen)) * 1.35;
    hinges.push([hinge, s]);
    const leaf = new THREE.Group(); leaf.position.x = -s * half / 2; hinge.add(leaf);
    plane(leaf, half - 0.2, dh - 0.3, doorGlass, [0, dh / 2, 0], [0, Math.PI, 0]);
    box(leaf, [half, 0.2, 0.12], dframe, [0, 0.1, 0]); box(leaf, [half, 0.2, 0.12], dframe, [0, dh - 0.1, 0]);
    box(leaf, [0.15, dh, 0.12], dframe, [-half / 2, dh / 2, 0]); box(leaf, [0.15, dh, 0.12], dframe, [half / 2, dh / 2, 0]);
    box(leaf, [0.08, 1.6, 0.25], dframe, [s * (half / 2 - 0.4), 3.6, -0.15]);
    scene.add(hinge);
  }
  const outside = signTexture(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#cfe6ff"); g.addColorStop(0.55, "#fff8ea"); g.addColorStop(0.56, "#bdb4a6"); g.addColorStop(1, "#9c9488"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  plane(scene, 9, 10, glow("#ffffff", 0.8, outside), [(dx0 + dx1) / 2, 4, Z1 + 3], [0, Math.PI, 0]);
  const doorLight = pointLight(scene, "#fff2dc", 14 * open, [(dx0 + dx1) / 2, 5, Z1 - 1.5], 20, 2);
  if (p.doorAnim) { const a = p.doorAnim; fx.push({ object: new THREE.Object3D(), update: (f) => { const v = Math.min(1, Math.max(0, anim(a, f))); for (const [h, s] of hinges) h.rotation.y = s * -v * 1.35; doorLight.intensity = 14 * v; } }); }
  const welcome = signTexture(512, 110, (c, w, h) => { c.fillStyle = "#120c20"; c.fillRect(0, 0, w, h); neonText(c, "WELCOME", w / 2, h / 2 + 4, 78, "#2ee6ff"); });
  plane(scene, 5.4, 1.15, glow("#ffffff", 0.95, welcome), [(dx0 + dx1) / 2, dh + 1.2, Z1 - 0.35], [0, Math.PI, 0]);
  const mat = signTexture(256, 128, (c, w, h) => { c.fillStyle = "#3a1f14"; c.fillRect(0, 0, w, h); c.fillStyle = "#e8c070"; c.font = "bold 40px Arial"; c.textAlign = "center"; c.fillText("WELCOME", w / 2, h / 2 + 14); });
  plane(scene, 4.2, 2.1, new THREE.MeshStandardMaterial({ map: mat, roughness: 1 }), [(dx0 + dx1) / 2, 0.03, Z1 - 1.6], [-Math.PI / 2, 0, Math.PI]);

  // light: coloured ceiling lights over the aisles and the glow of the neon
  pointLight(scene, n0, 22, [-8, 10, -8], 22, 2);
  pointLight(scene, n1, 22, [8, 10, -8], 22, 2);
  pointLight(scene, n1, 18, [-8, 10, 6], 22, 2);
  pointLight(scene, n0, 18, [8, 10, 6], 22, 2);
  pointLight(scene, "#ffffff", 14, [0, 9, -12], 18, 2);
  cyl(scene, 0.7, 0.15, glow("#ffffff", 1.0), [0, H - 0.1, -12], [0, 0, 0], 16);
  return fx;
};
