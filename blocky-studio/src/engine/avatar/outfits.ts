// Clothing is flat print on the boxes: canvas textures for the torso front, torso sides/back, sleeves and legs.
import * as THREE from "three";
import { drawFace, EXPRESSIONS, faceKey, type FaceOpts } from "./faces";

export type TorsoPrint =
  | { kind: "plain"; color: string }
  | { kind: "varsity"; color: string; strip: string; trim?: string } // open jacket over a tee: strip = tee colour
  | { kind: "stripes"; color: string; color2: string; bands?: number }
  | { kind: "plaid"; color: string; color2: string }
  | { kind: "coat"; color: string; trim: string } // buttoned, belted coat with a collar and pockets: trim = buttons, belt, seams
  | { kind: "vest"; color: string; shirt: string; tie?: string; belt?: string; trim?: string }; // waistcoat over a collared shirt and tie, belt at the hem

export type Outfit = {
  torso: TorsoPrint;
  sleeves?: { color: string; length?: number; cuff?: string; lower?: string; split?: number; band?: string }; // length 0..1 of the arm covered (default 1); cuff = varsity-style striped cuff colour; lower = colour from split (0..1) down, band = stitched seam colour at the split
  legs: { color: string; length?: number; shoes?: string; lower?: string; split?: number; band?: string }; // length < 1 = shorts (rest is skin); lower = boots/socks colour from split down; band = knee band colour
};

const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

const hem = (g: CanvasRenderingContext2D, S: number, trim: string, u0 = 0, u1 = 1) => {
  g.fillStyle = trim;
  g.fillRect(u0 * S, 0.935 * S, (u1 - u0) * S, 0.012 * S);
  g.fillRect(u0 * S, 0.968 * S, (u1 - u0) * S, 0.012 * S);
};

const body = (g: CanvasRenderingContext2D, S: number, p: TorsoPrint) => {
  g.fillStyle = p.color; g.fillRect(0, 0, S, S);
  if (p.kind === "stripes") {
    const n = p.bands ?? 7; g.fillStyle = p.color2;
    for (let i = 0; i < n; i++) g.fillRect(0, ((i * 2 + 1) / (n * 2)) * S, S, S / (n * 2));
  }
  if (p.kind === "plaid") {
    g.fillStyle = p.color2; g.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) { g.fillRect(((i * 2 + 1) / 8) * S, 0, S / 8, S); g.fillRect(0, ((i * 2 + 1) / 8) * S, S, S / 8); }
    g.globalAlpha = 1;
  }
};

/** torso front (2x2 studs). Varsity layout measured on the reference hero (report B 1.6). */
export const torsoFront = (p: TorsoPrint) =>
  tex("tf" + JSON.stringify(p), 512, 512, (g) => {
    const S = 512;
    body(g, S, p);
    if (p.kind === "varsity") {
      const trim = p.trim ?? "#f2efec";
      g.fillStyle = p.strip; g.fillRect(0.38 * S, 0, 0.205 * S, S);
      g.fillStyle = trim;
      for (const v of [0.09, 0.27, 0.45, 0.62, 0.79, 0.96]) { g.beginPath(); g.arc(0.36 * S, v * S, 0.015 * S, 0, Math.PI * 2); g.fill(); }
      for (const [u, lean] of [[0.17, 1], [0.87, -1]] as const) {
        g.save(); g.translate(u * S, 0.72 * S); g.rotate((lean * 6 * Math.PI) / 180); g.fillRect(-0.01 * S, -0.15 * S, 0.02 * S, 0.3 * S); g.restore();
      }
      hem(g, S, trim, 0, 0.33); hem(g, S, trim, 0.64, 1);
    }
    if (p.kind === "vest") {
      const trim = p.trim ?? "#d8d8d8", belt = p.belt ?? "#151515", tie = p.tie ?? "#151515";
      g.fillStyle = p.shirt; g.beginPath(); g.moveTo(0.27 * S, 0); g.lineTo(0.73 * S, 0); g.lineTo(0.5 * S, 0.52 * S); g.closePath(); g.fill();   // shirt in the V of the vest
      g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 0.01 * S;                                                                                    // collar points
      g.beginPath(); g.moveTo(0.33 * S, 0); g.lineTo(0.42 * S, 0.14 * S); g.lineTo(0.5 * S, 0.04 * S); g.lineTo(0.58 * S, 0.14 * S); g.lineTo(0.67 * S, 0); g.stroke();
      g.fillStyle = tie; g.beginPath(); g.moveTo(0.47 * S, 0.05 * S); g.lineTo(0.53 * S, 0.05 * S); g.lineTo(0.515 * S, 0.1 * S); g.lineTo(0.55 * S, 0.4 * S);
      g.lineTo(0.5 * S, 0.47 * S); g.lineTo(0.45 * S, 0.4 * S); g.lineTo(0.485 * S, 0.1 * S); g.closePath(); g.fill();                             // tie
      g.strokeStyle = trim; g.lineWidth = 0.008 * S; g.setLineDash([0.02 * S, 0.014 * S]);                                                            // stitched edges of the vest
      g.beginPath(); g.moveTo(0.25 * S, 0); g.lineTo(0.5 * S, 0.55 * S); g.lineTo(0.75 * S, 0); g.stroke();
      g.beginPath(); g.moveTo(0.04 * S, 0); g.lineTo(0.04 * S, 0.8 * S); g.moveTo(0.96 * S, 0); g.lineTo(0.96 * S, 0.8 * S); g.stroke(); g.setLineDash([]);
      g.fillStyle = trim; for (const v of [0.6, 0.68, 0.76]) { g.beginPath(); g.arc(0.5 * S, v * S, 0.013 * S, 0, Math.PI * 2); g.fill(); }  // buttons
      g.fillStyle = belt; g.fillRect(0, 0.84 * S, S, 0.11 * S);                                                                                         // belt and buckle
      g.strokeStyle = trim; g.lineWidth = 0.012 * S; g.strokeRect(0.45 * S, 0.855 * S, 0.1 * S, 0.08 * S);
    }
    if (p.kind === "coat") {
      const dark = "rgba(0,0,0,0.28)", light = "rgba(255,255,255,0.16)";
      g.fillStyle = light; g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.2 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();        // collar, two lapels
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.lineWidth = 0.014 * S; g.beginPath(); g.moveTo(0.2 * S, 0); g.lineTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.stroke();
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.5 * S, S); g.stroke();                                                                   // front seam
      g.fillStyle = p.trim; for (const v of [0.4, 0.52, 0.76, 0.88]) { g.beginPath(); g.arc(0.56 * S, v * S, 0.024 * S, 0, Math.PI * 2); g.fill(); } // buttons
      g.fillStyle = dark; g.fillRect(0, 0.6 * S, S, 0.085 * S);                                                                                       // belt
      g.fillStyle = p.trim; g.fillRect(0.44 * S, 0.59 * S, 0.12 * S, 0.105 * S); g.fillStyle = p.color; g.fillRect(0.465 * S, 0.615 * S, 0.07 * S, 0.055 * S);
      g.strokeStyle = dark; for (const u of [0.1, 0.68]) g.strokeRect(u * S, 0.76 * S, 0.22 * S, 0.16 * S);                                           // pockets
      g.fillStyle = light; for (const u of [0.1, 0.68]) g.fillRect(u * S, 0.76 * S, 0.22 * S, 0.045 * S);
    }
  });

export const torsoSide = (p: TorsoPrint) =>
  tex("ts" + JSON.stringify(p), 256, 256, (g) => {
    body(g, 256, p);
    if (p.kind === "varsity") hem(g, 256, p.trim ?? "#f2efec");
    if (p.kind === "coat") { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0.6 * 256, 256, 0.085 * 256); }
    if (p.kind === "vest") { // sides: the shirt shows, with a seam and a strap with a buckle loop, and the belt below
      const S = 256, belt = p.belt ?? "#151515", ink = "#1a1a1e";
      g.fillStyle = p.shirt; g.fillRect(0, 0, S, S);
      g.fillStyle = "rgba(0,0,0,0.1)"; g.fillRect(0, 0, 0.12 * S, S);
      g.strokeStyle = ink; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0.55 * S, 0); g.lineTo(0.55 * S, 0.58 * S); g.stroke(); g.setLineDash([]);
      g.fillStyle = p.shirt; g.fillRect(0, 0.6 * S, S, 0.1 * S); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(-4, 0.6 * S, S + 8, 0.1 * S);
      g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(0, 0.675 * S); g.lineTo(S, 0.675 * S); g.stroke(); g.setLineDash([]);
      g.lineWidth = 5; g.fillStyle = p.shirt; g.fillRect(0.48 * S, 0.54 * S, 0.12 * S, 0.22 * S); g.strokeRect(0.48 * S, 0.54 * S, 0.12 * S, 0.22 * S);
      g.fillStyle = belt; g.fillRect(0, 0.78 * S, S, 0.22 * S);
    }
  });

/** torso back: the vest from behind (shirt at the edges, belt with a small buckle); other prints use the side texture */
export const torsoBack = (p: TorsoPrint) => {
  if (p.kind !== "vest") return torsoSide(p);
  return tex("tb" + JSON.stringify(p), 512, 512, (g) => {
    const S = 512, belt = p.belt ?? "#151515", trim = p.trim ?? "#d8d8d8";
    g.fillStyle = p.shirt; g.fillRect(0, 0, S, S);
    g.fillStyle = p.color; g.beginPath(); g.moveTo(0.1 * S, 0); g.lineTo(0.9 * S, 0); g.lineTo(0.95 * S, 0.3 * S); g.lineTo(0.95 * S, S); g.lineTo(0.05 * S, S); g.lineTo(0.05 * S, 0.3 * S); g.closePath(); g.fill();
    g.strokeStyle = trim; g.lineWidth = 0.008 * S; g.setLineDash([0.02 * S, 0.014 * S]); g.beginPath(); g.moveTo(0.5 * S, 0.05 * S); g.lineTo(0.5 * S, 0.8 * S); g.stroke(); g.setLineDash([]);
    g.fillStyle = belt; g.fillRect(0, 0.82 * S, S, 0.12 * S);
    g.strokeStyle = trim; g.lineWidth = 0.01 * S; g.strokeRect(0.47 * S, 0.845 * S, 0.06 * S, 0.06 * S);
  });
};

/** one arm side face (1x2 studs, v = 0 at the shoulder) */
export const armSide = (o: Outfit, skin: string) => {
  const s = o.sleeves ?? { color: o.torso.color };
  return tex("as" + JSON.stringify(s) + skin, 128, 256, (g) => {
    const len = s.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = s.color; g.fillRect(0, 0, 128, 256 * len);
    if (s.lower) { const sp = s.split ?? 0.66; g.fillStyle = s.lower; g.fillRect(0, 256 * sp, 128, 256 * (len - sp)); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 256 * (sp + 0.08), 128, 3); }
    if (s.band) { // a rolled cuff above the split: two dark seams with a stitched line between them
      const sp = s.split ?? 0.66, y0 = 256 * (sp - 0.13), y1 = 256 * (sp - 0.05);
      g.fillStyle = s.band; g.fillRect(0, y0, 128, 5); g.fillRect(0, y1, 128, 6);
      for (let x = 3; x < 128; x += 12) g.fillRect(x, y0 + 10, 7, 2);
      g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, y0 + 5, 128, y1 - y0 - 5);
      if (s.lower) { g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(0, 256 * (sp + 0.17), 128, 3); }
    }
    if (s.cuff) {
      g.fillStyle = s.cuff; g.fillRect(0, 256 * 0.87, 128, 256 * 0.13);
      g.fillStyle = s.color; g.fillRect(0, 256 * 0.905, 128, 4); g.fillRect(0, 256 * 0.95, 128, 4);
    }
  });
};

/** one leg side face (1x2 studs, v = 0 at the hip) */
export const legSide = (o: Outfit, skin: string) =>
  tex("ls" + JSON.stringify(o.legs) + skin, 128, 256, (g) => {
    const len = o.legs.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = o.legs.color; g.fillRect(0, 0, 128, 256 * len);
    if (o.legs.band) { g.fillStyle = o.legs.band; g.fillRect(0, 256 * 0.42, 128, 256 * 0.09); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 256 * 0.42, 128, 3); }
    if (o.legs.lower) { // boots: the top edge is ragged, like folded-over cloth
      const sp = o.legs.split ?? 0.68; g.fillStyle = o.legs.lower; g.beginPath(); g.moveTo(0, 256 * (sp + 0.03));
      for (let x = 0; x <= 128; x += 16) g.lineTo(x, 256 * (sp + ((x / 16) % 2 ? -0.015 : 0.03)));
      g.lineTo(128, 256); g.lineTo(0, 256); g.closePath(); g.fill();
      g.fillStyle = "rgba(0,0,0,0.12)"; for (const v of [0.8, 0.86]) g.fillRect(10, 256 * v, 108, 2);
    }
    g.fillStyle = o.legs.shoes ?? "#0c0a0e"; g.fillRect(0, 256 * 0.9, 128, 256 * 0.1);
  });

/**
 * Head texture: wraps the full 360 degrees (u = 0.5 is the front), skin colour with the face decal projected onto the
 * front half so that it looks like the flat drawing when seen from the front (x_projected = sin(angle)).
 */
export const headTexture = (skin: string, expression: string, opts?: FaceOpts) =>
  tex("hd" + skin + faceKey(expression, opts), 1024, 512, (g) => {
    const spec = EXPRESSIONS[expression];
    if (!spec) throw new Error(`unknown expression "${expression}". Known: ${Object.keys(EXPRESSIONS).join(", ")}`);
    g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
    // depth painted into the skin: darker toward the sides and back, a shadow under the hairline and under the chin
    for (let x = 0; x < 1024; x += 4) { const ang = Math.abs((x / 1024 - 0.5) * Math.PI * 2), k = Math.min(1, Math.max(0, (ang - 0.75) / 1.3)); g.fillStyle = `rgba(70,30,22,${(0.3 * k * k).toFixed(3)})`; g.fillRect(x, 0, 4, 512); }
    const top = g.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, "rgba(60,25,18,0.34)"); top.addColorStop(1, "rgba(60,25,18,0)"); g.fillStyle = top; g.fillRect(0, 0, 1024, 150);
    const chin = g.createLinearGradient(0, 430, 0, 512); chin.addColorStop(0, "rgba(60,25,18,0)"); chin.addColorStop(1, "rgba(60,25,18,0.36)"); g.fillStyle = chin; g.fillRect(0, 430, 1024, 82);
    const F = 512, face = document.createElement("canvas");
    face.width = face.height = F;
    drawFace(face.getContext("2d")!, F, spec, opts);
    // columns covering angles -80..80 degrees around the front
    for (let x = 0; x < 1024; x++) {
      const ang = (x / 1024 - 0.5) * Math.PI * 2;
      if (Math.abs(ang) > 1.4) continue;
      const sx = (0.5 + Math.sin(ang) / 2) * F;
      g.drawImage(face, sx, 0, 1, F, x, 0, 1, 512);
    }
  });
