// Kid's bedroom: a closed room (camera can stand anywhere inside), painted walls with a white skirting board, wooden
// floor, a bed against the back wall with a nightstand beside it holding an old radio, a window with curtains, posters,
// a desk with a lamp, a shelf and a round rug. `night` darkens the window (moon and stars) and lights the lamps.
// Room: x -12..12, z -10..10, y 0..11. The bed's head is at the back wall (z = -10) on the left; the radio stands on the
// nightstand at about (-4, 2.7, -8.8), facing +Z.
import * as THREE from "three";
import type { Vfx } from "../vfx";
import { box, cyl, glow, planks, plane, pointLight, signTexture, std, surface } from "./kit";

export type BedroomParams = {
  night: boolean;
  /** the radio's dial glows and a warm light falls around it */
  radioOn: boolean;
  wall: string; wallDark: string; trim: string; floor: string; floorDark: string;
  blanket: string; blanket2: string;
};
export const BEDROOM_DEFAULTS: BedroomParams = {
  night: true, radioOn: true,
  wall: "#8fb0d8", wallDark: "#7896bd", trim: "#f2efe8", floor: "#c08a55", floorDark: "#8a5a32",
  blanket: "#3f7fd0", blanket2: "#f2c14e",
};
export const RADIO_POS: [number, number, number] = [-4, 2.72, -8.8];

const W = 24, D = 20, H = 11;

/** an old tabletop radio: wooden case, cloth speaker grille, a tuning dial that glows when on, two knobs and an antenna */
export const buildRadio = (on: boolean) => {
  const g = new THREE.Group();
  const wood = std("#7a3b22", { roughness: 0.45 }), dark = std("#2a1a12", { roughness: 0.6 }), metal = std("#c9c4b8", { roughness: 0.3, metalness: 0.7 });
  // the front panel as one drawing: grille on the left, dial window on the right
  const front = signTexture(512, 320, (c, w, h) => {
    c.fillStyle = "#6e3420"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d9c7a4"; c.fillRect(24, 24, 280, h - 48); // grille cloth
    c.fillStyle = "#3a2214";
    for (let y = 40; y < h - 40; y += 18) for (let x = 40 + ((y / 18) % 2) * 9; x < 290; x += 18) { c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = "#4a2a18"; c.lineWidth = 8; c.strokeRect(24, 24, 280, h - 48);
    c.fillStyle = "#1c120c"; c.fillRect(326, 34, 166, 120); // dial window
    c.fillStyle = on ? "#f4c870" : "#cbb48a"; c.fillRect(334, 42, 150, 104);
    c.fillStyle = "#3a2214"; c.font = "bold 18px Arial"; c.textAlign = "center";
    for (let i = 0; i < 6; i++) { const x = 346 + i * 26; c.fillRect(x, 60, 3, 22 + (i % 2) * 10); c.fillText(String(54 + i * 20), x + 1, 112); }
    c.fillStyle = "#c0281e"; c.fillRect(412, 48, 5, 90); // needle
  });
  const glowMask = signTexture(512, 320, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); if (on) { c.fillStyle = "#ffb54a"; c.fillRect(334, 42, 150, 104); } });
  const frontMat = new THREE.MeshStandardMaterial({ map: front, roughness: 0.5, emissiveMap: glowMask, emissive: new THREE.Color("#ffffff"), emissiveIntensity: on ? 0.55 : 0 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.0), [wood, wood, wood, wood, frontMat, wood]);
  body.position.y = 0.8; body.castShadow = true; body.receiveShadow = true; g.add(body);
  box(g, [2.7, 0.12, 1.08], dark, [0, 1.62, 0]);
  box(g, [2.7, 0.1, 1.08], dark, [0, 0.05, 0]);
  for (const x of [0.62, 1.02]) cyl(g, 0.11, 0.12, dark, [x, 0.38, 0.52], [Math.PI / 2, 0, 0], 16);
  // carrying handle and antenna
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 20, Math.PI), dark);
  handle.position.set(-0.3, 1.66, 0); handle.castShadow = true; g.add(handle);
  const ant = cyl(g, 0.025, 2.2, metal, [1.0, 2.5, -0.2], [0.15, 0, -0.42], 8);
  ant.castShadow = true;
  cyl(g, 0.05, 0.08, metal, [0.55, 3.5, -0.03], [0, 0, 0], 10);
  return g;
};

export const buildBedroom = (scene: THREE.Scene, p: BedroomParams): Vfx[] => {
  const night = p.night;
  // floor, ceiling, four walls
  const floor = plane(scene, W, D, planks(p.floor, p.floorDark, [W / 8, D / 8], 7), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  floor.receiveShadow = true;
  const ceil = surface("#cfcac2", "#ece8e0", [3, 3], 4, { emissive: new THREE.Color("#ece8e0"), emissiveIntensity: night ? 0.08 : 0.3 });
  plane(scene, W, D, ceil, [0, H, 0], [Math.PI / 2, 0, 0]);
  const wallMat = surface(p.wallDark, p.wall, [4, 2], 11);
  // back wall with a window hole (x 1.5..6.5, y 4.6..8.8)
  const wx0 = 1.5, wx1 = 6.5, wy0 = 4.6, wy1 = 8.8;
  box(scene, [wx0 + W / 2, H, 0.5], wallMat, [(-W / 2 + wx0) / 2, H / 2, -D / 2]);
  box(scene, [W / 2 - wx1, H, 0.5], wallMat, [(W / 2 + wx1) / 2, H / 2, -D / 2]);
  box(scene, [wx1 - wx0, wy0, 0.5], wallMat, [(wx0 + wx1) / 2, wy0 / 2, -D / 2]);
  box(scene, [wx1 - wx0, H - wy1, 0.5], wallMat, [(wx0 + wx1) / 2, (H + wy1) / 2, -D / 2]);
  box(scene, [0.5, H, D], wallMat, [-W / 2, H / 2, 0]);
  box(scene, [0.5, H, D], wallMat, [W / 2, H / 2, 0]);
  box(scene, [W, H, 0.5], wallMat, [0, H / 2, D / 2]);
  // skirting board and a picture rail
  const trim = std(p.trim, { roughness: 0.5 });
  for (const [s, pos] of [[[W, 0.6, 0.12], [0, 0.3, -D / 2 + 0.3]], [[0.12, 0.6, D], [-W / 2 + 0.3, 0.3, 0]], [[0.12, 0.6, D], [W / 2 - 0.3, 0.3, 0]], [[W, 0.6, 0.12], [0, 0.3, D / 2 - 0.3]]] as const)
    box(scene, s as unknown as [number, number, number], trim, pos as unknown as [number, number, number]);
  box(scene, [W, 0.18, 0.1], trim, [0, 9.6, -D / 2 + 0.3]);

  // the window: sky behind, frame, cross bars, curtains
  const sky = signTexture(256, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, "#0b1030"); gr.addColorStop(1, "#24305e"); } else { gr.addColorStop(0, "#7fb2ec"); gr.addColorStop(1, "#d6e8fa"); }
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (night) {
      c.fillStyle = "#ffffff"; for (let i = 0; i < 40; i++) { const x = (i * 97) % w, y = (i * 53) % (h * 0.8); c.fillRect(x, y, 2, 2); }
      c.fillStyle = "#fff6d8"; c.beginPath(); c.arc(w * 0.7, h * 0.28, 26, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#0b1030"; c.beginPath(); c.arc(w * 0.7 + 12, h * 0.28 - 6, 22, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = night ? "#10142a" : "#8aa0b8"; // rooftops across the street
    for (let i = 0; i < 6; i++) c.fillRect(i * 46 - 10, h * (0.72 + (i % 3) * 0.05), 44, h);
    if (night) { c.fillStyle = "#ffd27a"; for (let i = 0; i < 6; i++) c.fillRect(i * 46 + 8, h * (0.82 + (i % 3) * 0.04), 8, 10); }
  });
  plane(scene, wx1 - wx0, wy1 - wy0, glow("#ffffff", night ? 0.9 : 1.15, sky), [(wx0 + wx1) / 2, (wy0 + wy1) / 2, -D / 2 - 0.4]);
  const frame = std("#f4f1ea", { roughness: 0.5 });
  box(scene, [wx1 - wx0 + 0.5, 0.3, 0.7], frame, [(wx0 + wx1) / 2, wy0, -D / 2 + 0.1]);
  box(scene, [wx1 - wx0 + 0.5, 0.25, 0.6], frame, [(wx0 + wx1) / 2, wy1, -D / 2]);
  box(scene, [0.2, wy1 - wy0, 0.3], frame, [(wx0 + wx1) / 2, (wy0 + wy1) / 2, -D / 2]);
  box(scene, [wx1 - wx0, 0.2, 0.3], frame, [(wx0 + wx1) / 2, (wy0 + wy1) / 2, -D / 2]);
  const curtain = std("#e2574c", { roughness: 0.9 });
  for (const x of [wx0 - 0.7, wx1 + 0.7]) for (let k = 0; k < 3; k++) cyl(scene, 0.32, 6.4, curtain, [x + (k - 1) * 0.42, 6.3, -D / 2 + 0.55 + (k % 2) * 0.12], [0, 0, 0], 10);
  cyl(scene, 0.07, wx1 - wx0 + 3.6, std("#5a3a22"), [(wx0 + wx1) / 2, 9.55, -D / 2 + 0.6], [0, 0, Math.PI / 2], 8);

  // the bed: frame, mattress, blanket with a stripe, pillow
  const woodM = std("#9a6236", { roughness: 0.55 });
  const bx = -8.5, bz0 = -D / 2 + 0.25, len = 9, wid = 5;
  box(scene, [wid + 0.4, 1.0, len], woodM, [bx, 0.7, bz0 + len / 2]);
  for (const [x, z] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) box(scene, [0.4, 0.4, 0.4], woodM, [bx + x * (wid / 2), 0.2, bz0 + 0.2 + z * (len - 0.4)]);
  box(scene, [wid + 0.4, 4.0, 0.4], woodM, [bx, 2.0, bz0 + 0.2]); // headboard
  box(scene, [wid + 0.4, 2.2, 0.4], woodM, [bx, 1.1, bz0 + len - 0.2]); // footboard
  box(scene, [wid - 0.1, 0.7, len - 0.8], std("#f4f2ee", { roughness: 0.9 }), [bx, 1.55, bz0 + len / 2]);
  const blanket = signTexture(256, 256, (c, w, h) => { c.fillStyle = p.blanket; c.fillRect(0, 0, w, h); c.fillStyle = p.blanket2; for (let i = 0; i < 4; i++) c.fillRect(0, 30 + i * 60, w, 16); });
  box(scene, [wid + 0.1, 0.35, len - 3.0], new THREE.MeshStandardMaterial({ map: blanket, roughness: 0.95 }), [bx, 2.0, bz0 + len / 2 + 1.1]);
  box(scene, [wid - 1.2, 0.6, 1.6], std("#ffffff", { roughness: 0.95 }), [bx, 2.1, bz0 + 1.4], [0.15, 0, 0]);

  // nightstand with the radio and a small lamp
  box(scene, [2.9, 2.6, 2.2], woodM, [-4, 1.3, -D / 2 + 1.35]);
  box(scene, [2.6, 0.9, 0.08], std("#b47a46"), [-4, 1.8, -D / 2 + 2.47]);
  cyl(scene, 0.07, 0.08, std("#3a2a1a"), [-4, 1.8, -D / 2 + 2.53], [Math.PI / 2, 0, 0], 8);
  const radio = buildRadio(p.radioOn);
  radio.position.set(...RADIO_POS);
  radio.rotation.y = -0.12;
  scene.add(radio);

  // desk on the right with a lamp, a chair, a shelf above
  box(scene, [3.2, 0.25, 7], woodM, [W / 2 - 1.85, 3.3, -3]);
  for (const z of [-6.2, 0.2]) box(scene, [3.0, 3.2, 0.25], woodM, [W / 2 - 1.85, 1.6, z]);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.9, 16, 1, true), std("#f2c14e", { side: THREE.DoubleSide }));
  shade.position.set(W / 2 - 1.6, 5.2, -5.2); shade.castShadow = true; scene.add(shade);
  cyl(scene, 0.06, 1.6, std("#333"), [W / 2 - 1.6, 4.2, -5.2], [0, 0, 0], 8);
  cyl(scene, 0.4, 0.12, std("#333"), [W / 2 - 1.6, 3.48, -5.2], [0, 0, 0], 12);
  const chair = new THREE.Group();
  box(chair, [2.2, 0.25, 2.2], std("#d94b3d"), [0, 2.1, 0]);
  box(chair, [0.25, 2.4, 2.2], std("#d94b3d"), [1.0, 3.3, 0]);
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) box(chair, [0.2, 2.0, 0.2], std("#333"), [x, 1.0, z]);
  chair.position.set(W / 2 - 4.6, 0, -2.6); chair.rotation.y = 0.3; scene.add(chair);
  box(scene, [2.2, 0.2, 8], woodM, [W / 2 - 1.3, 7.6, -3]);
  const books = ["#e2574c", "#3f7fd0", "#f2c14e", "#5cb85c", "#9b59b6", "#e67e22"];
  books.forEach((c, i) => box(scene, [1.4, 1.2 + (i % 3) * 0.2, 0.45], std(c), [W / 2 - 1.3, 8.3 + (i % 3) * 0.1, -6.2 + i * 0.6]));
  box(scene, [1.2, 1.2, 1.2], std("#5cb85c"), [W / 2 - 1.3, 8.3, -1.0], [0, 0.4, 0]);

  // posters
  const poster = (draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, pos: [number, number, number], ry: number) =>
    plane(scene, w, h, new THREE.MeshStandardMaterial({ map: signTexture(256, Math.round((256 * h) / w), draw), roughness: 0.8 }), pos, [0, ry, 0]);
  poster((c, w, h) => { c.fillStyle = "#1d2b53"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff77a8"; c.beginPath(); c.moveTo(w / 2, 40); c.lineTo(w / 2 + 40, 200); c.lineTo(w / 2 - 40, 200); c.fill(); c.fillStyle = "#ffcc00"; c.fillRect(w / 2 - 14, 200, 28, 50); c.fillStyle = "#fff"; c.font = "bold 40px Arial"; c.textAlign = "center"; c.fillText("SPACE", w / 2, h - 40); for (let i = 0; i < 30; i++) c.fillRect((i * 71) % w, (i * 37) % (h * 0.6), 3, 3); },
    3.2, 4.4, [-1.2, 6.6, -D / 2 + 0.27], 0);
  poster((c, w, h) => { c.fillStyle = "#ffd23f"; c.fillRect(0, 0, w, h); c.fillStyle = "#e2574c"; c.fillRect(30, 30, w - 60, h - 120); c.fillStyle = "#111"; c.font = "bold 44px Arial"; c.textAlign = "center"; c.fillText("BLOX", w / 2, h - 50); c.fillStyle = "#fff"; c.fillRect(70, 80, 40, 40); c.fillRect(w - 110, 80, 40, 40); },
    3.4, 4.0, [W / 2 - 0.27, 6.0, 3.5], -Math.PI / 2);
  poster((c, w, h) => { c.fillStyle = "#2e7d32"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(20, 20, w - 40, h - 40); c.beginPath(); c.arc(w / 2, h / 2, 50, 0, Math.PI * 2); c.stroke(); },
    4.0, 2.8, [-W / 2 + 0.27, 6.2, 2.0], Math.PI / 2);

  // round rug
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40), new THREE.MeshStandardMaterial({ map: signTexture(256, 256, (c, w) => { for (let i = 0; i < 5; i++) { c.fillStyle = ["#e2574c", "#f2c14e", "#3f7fd0", "#f2efe8", "#e2574c"][i]; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - i * 24, 0, Math.PI * 2); c.fill(); } }), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(1.5, 0.03, 1); rug.receiveShadow = true; scene.add(rug);

  // ceiling lamp (lit by day too: it is just a shade); at night the room lives on warm lamplight
  cyl(scene, 1.2, 0.3, glow("#fff4dc", night ? 0.7 : 1.1), [0, H - 0.2, 0], [0, 0, 0], 24);
  if (night) {
    pointLight(scene, "#ffd9a0", 14, [W / 2 - 1.6, 4.6, -5.2], 16, 2);
    pointLight(scene, "#9bb4ff", 6, [(wx0 + wx1) / 2, 7, -D / 2 + 1.5], 14, 2);
  }
  if (p.radioOn) pointLight(scene, "#ffb860", night ? 6 : 3, [RADIO_POS[0], RADIO_POS[1] + 1.2, RADIO_POS[2] + 1.6], 9, 2);
  return [];
};
