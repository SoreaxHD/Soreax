// What God's laptop shows, as a function of time t (unsped s); S = the sentence times. Drawn into a 1280 x 800 canvas.
import { clamp, lerp } from './lib.js';

const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const F = (w, s) => `${w} ${s}px Inter, sans-serif`;
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
function globe(g, x, y, r, t) { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, '#6fc3ff'); gr.addColorStop(1, '#1a5fb4'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#43a047'; const o = (t * 0.25 % 1) * r * 4; for (const [dx, dy, w, h] of [[-0.6, -0.3, 0.7, 0.5], [0.4, 0.1, 0.6, 0.7], [-0.2, 0.55, 0.5, 0.3], [1.6, -0.4, 0.8, 0.6], [2.4, 0.3, 0.6, 0.5]]) { for (const k of [0, -4]) { g.beginPath(); g.ellipse(x + (dx + k) * r + o, y + dy * r, w * r * 0.6, h * r * 0.6, 0.4, 0, 7); g.fill(); } } g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = r * 0.04; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
function cursor(g, x, y, click) { if (click > 0) { g.fillStyle = `rgba(255,214,0,${0.5 * click})`; g.beginPath(); g.arc(x, y, 34 * (1.4 - click * 0.4), 0, 7); g.fill(); }
  g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(12, 35); g.lineTo(21, 54); g.lineTo(29, 50); g.lineTo(20, 32); g.lineTo(36, 32); g.closePath(); g.fill(); g.stroke(); g.restore(); }
function folder(g, x, y, s, col = '#f2c14e') { g.fillStyle = col; rr(g, x - 60 * s, y - 40 * s, 50 * s, 20 * s, 6 * s); g.fill(); rr(g, x - 60 * s, y - 30 * s, 120 * s, 80 * s, 10 * s); g.fill(); }
function docIcon(g, x, y, s) { g.fillStyle = '#ffffff'; g.strokeStyle = '#555'; g.lineWidth = 3; rr(g, x - 40 * s, y - 52 * s, 80 * s, 104 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = '#9aa3ad'; for (let k = 0; k < 5; k++) g.fillRect(x - 26 * s, y - 30 * s + k * 16 * s, 52 * s, 6 * s); }
function dino(g, x, y, s) { g.fillStyle = '#4f7d3a'; g.beginPath(); g.ellipse(x, y + 10 * s, 40 * s, 24 * s, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 34 * s, y - 22 * s, 22 * s, 15 * s, 0, 0, 7); g.fill(); g.fillRect(x + 18 * s, y - 20 * s, 14 * s, 26 * s); g.beginPath(); g.moveTo(x - 36 * s, y); g.lineTo(x - 75 * s, y + 24 * s); g.lineTo(x - 30 * s, y + 24 * s); g.fill(); g.fillRect(x - 18 * s, y + 26 * s, 12 * s, 30 * s); g.fillRect(x + 8 * s, y + 26 * s, 12 * s, 30 * s); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 40 * s, y - 26 * s, 4 * s, 0, 7); g.fill(); }
function dragon(g, x, y, s) { g.fillStyle = '#b3261e'; g.beginPath(); g.ellipse(x, y + 10 * s, 36 * s, 20 * s, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 10 * s, y); g.lineTo(x - 60 * s, y - 50 * s); g.lineTo(x - 30 * s, y - 10 * s); g.lineTo(x + 10 * s, y - 60 * s); g.lineTo(x + 14 * s, y); g.fill(); g.beginPath(); g.ellipse(x + 42 * s, y - 14 * s, 18 * s, 12 * s, -0.4, 0, 7); g.fill(); g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(x + 58 * s, y - 16 * s); g.lineTo(x + 84 * s, y - 28 * s); g.lineTo(x + 84 * s, y - 2 * s); g.fill(); }
function giant(g, x, y, s) { g.fillStyle = '#8d6e63'; g.fillRect(x - 24 * s, y - 20 * s, 48 * s, 50 * s); g.fillStyle = '#e2b088'; g.fillRect(x - 18 * s, y - 56 * s, 36 * s, 34 * s); g.fillStyle = '#6d4c41'; g.fillRect(x - 24 * s, y + 30 * s, 20 * s, 30 * s); g.fillRect(x + 4 * s, y + 30 * s, 20 * s, 30 * s); g.strokeStyle = '#111'; g.lineWidth = 3 * s; g.strokeRect(x - 14 * s, y - 46 * s, 12 * s, 9 * s); g.strokeRect(x + 2 * s, y - 46 * s, 12 * s, 9 * s); }
// a point along a list of cursor keys [[t, x, y]]
function along(keys, t) { if (t <= keys[0][0]) return [keys[0][1], keys[0][2]]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, x0, y0] = keys[i - 1], [t1, x1, y1] = keys[i]; const u = sst(t0, t1, t); return [lerp(x0, x1, u), lerp(y0, y1, u)]; } const k = keys[keys.length - 1]; return [k[1], k[2]]; }
const clickAt = (t, ts) => Math.max(0, ...ts.map((c) => (t >= c && t < c + 0.35 ? 1 - (t - c) / 0.35 : 0)));

function windowFrame(g, title, k = 1) { const W = 1280, H = 800; g.save(); g.translate(W / 2, H / 2 + 10); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.globalAlpha = k; g.translate(-W / 2, -H / 2 - 10);
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, 66, 76, 1160, 690, 22); g.fill(); g.fillStyle = '#f7f8fa'; rr(g, 60, 66, 1160, 690, 22); g.fill(); g.fillStyle = '#e6e9ee'; rr(g, 60, 66, 1160, 70, 22); g.fill(); g.fillRect(60, 110, 1160, 26);
  for (const [i, c] of [['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].map((a, i) => [i, a[0]])) { g.fillStyle = c; g.beginPath(); g.arc(100 + i * 34, 101, 11, 0, 7); g.fill(); }
  g.fillStyle = '#333'; g.font = F('bold', 34); g.textAlign = 'center'; g.fillText(title, 640, 114); g.textAlign = 'left'; g.restore(); }

export function drawUI(g, t, S) {
  const W = 1280, H = 800;
  // wallpaper: a sky over clouds, HEAVEN OS
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7ab8ff'); sky.addColorStop(0.65, '#cfe6ff'); sky.addColorStop(1, '#fff4dc'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y, r] of [[150, 640, 90], [260, 660, 110], [380, 650, 80], [900, 620, 100], [1030, 650, 120], [1160, 640, 80]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(20,24,40,0.55)'; g.fillRect(0, 0, W, 44); g.fillStyle = '#fff'; g.font = F('bold', 26); g.fillText('☁  HEAVEN OS', 20, 31); g.textAlign = 'right'; g.fillText('∞:00', W - 20, 31); g.textAlign = 'left';

  const tDesk = S[4][0] + 0.45, tSet = S[5][0] + 1.7, tFiles = S[12][0] - 0.1, tOpenDel = S[12][1] - 0.45, tSearch = S[18][0] + 0.2, tDoc = S[20][0] + 0.55;
  let cx = 1000, cy = 640, clicks = [];
  if (t < tDesk) {
    // the desktop: one icon
    const hl = t > S[4][0] + 0.15; if (hl) { g.fillStyle = 'rgba(255,255,255,0.35)'; rr(g, 540, 210, 200, 250, 20); g.fill(); }
    globe(g, 640, 310, 78, t); g.fillStyle = '#fff'; g.font = F('bold', 40); g.textAlign = 'center'; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.strokeText('EARTH.EXE', 640, 440); g.fillText('EARTH.EXE', 640, 440); g.textAlign = 'left';
    [cx, cy] = along([[S[3][0] + 0.6, 1020, 640], [S[3][1] - 0.2, 660, 330]], t); clicks = [S[4][0] + 0.1, S[4][0] + 0.25];
  } else if (t < tFiles) {
    const k = sst(tDesk, tDesk + 0.35, t); windowFrame(g, 'EARTH.EXE', k);
    if (t < tSet) {
      globe(g, 360, 420, 200, t); g.fillStyle = '#222'; g.font = F('bold', 40); g.fillText('Status: RUNNING', 640, 290); g.font = F('', 34); g.fillStyle = '#555'; g.fillText('Humans: 8,000,000,000', 640, 350); g.fillText('Pigeons: too many', 640, 400);
      const hov = t > S[5][0] + 1.0; g.fillStyle = hov ? '#2f6fe4' : '#3d82f6'; rr(g, 640, 470, 300, 80, 16); g.fill(); g.fillStyle = '#fff'; g.font = F('bold', 38); g.fillText('⚙ Settings', 676, 523);
      [cx, cy] = along([[S[5][0] + 0.2, 660, 330], [S[5][0] + 1.3, 790, 515]], t); clicks = [S[5][0] + 1.5];
    } else {
      // settings: gravity and NPC intelligence
      const grav = lerp(100, 50, sst(S[7][0] + 0.05, S[7][0] + 0.8, t)), npc = sst(S[10][0] + 0.0, S[10][0] + 0.55, t);
      const rows = [['Gravity', grav / 100, `${Math.round(grav)}%`, t > S[6][0] - 0.2 && t < S[8][0]], ['NPC Intelligence', lerp(0.12, 1, npc), npc > 0.98 ? 'MAX' : npc > 0.02 ? '...' : 'LOW', t > S[9][0] - 0.2 && t < S[11][0]], ['Weather', 0.7, 'Sunny', false], ['Time speed', 0.5, '1.0x', false]];
      g.fillStyle = '#222'; g.font = F('bold', 44); g.fillText('⚙ Settings', 110, 200);
      rows.forEach(([name, v, txt, hl], i) => { const y = 270 + i * 118; if (hl) { g.fillStyle = '#fff3c4'; rr(g, 90, y - 50, 1100, 100, 16); g.fill(); }
        g.fillStyle = '#222'; g.font = F('bold', 38); g.fillText(name, 120, y + 12); g.fillStyle = '#d6dbe3'; rr(g, 560, y - 6, 460, 16, 8); g.fill();
        const red = i === 1 && txt === 'MAX'; g.fillStyle = red ? '#e53935' : '#3d82f6'; rr(g, 560, y - 6, 460 * v, 16, 8); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = red ? '#e53935' : '#3d82f6'; g.lineWidth = 5; g.beginPath(); g.arc(560 + 460 * v, y + 2, 20, 0, 7); g.fill(); g.stroke();
        g.fillStyle = red ? '#e53935' : '#222'; g.font = F('bold', 38); g.fillText(txt, 1050, y + 14); });
      const gx = 560 + 460 * (grav / 100), nx = 560 + 460 * lerp(0.12, 1, npc);
      [cx, cy] = along([[tSet, 790, 515], [S[6][0] + 0.5, 1020, 290], [S[7][0] + 0.05, 1020, 290], [S[7][0] + 0.8, 790, 290], [S[9][0] + 0.2, 790, 290], [S[9][0] + 1.2, 615, 408], [S[10][0], 615, 408], [S[10][0] + 0.55, 1020, 408]], t);
      if (t > S[7][0] && t < S[7][0] + 0.85) cx = gx; if (t > S[10][0] && t < S[10][0] + 0.6) cx = nx;
      clicks = [S[7][0], S[10][0]];
    }
  } else if (t < tSearch) {
    const k = sst(tFiles, tFiles + 0.3, t);
    if (t < tOpenDel) { windowFrame(g, 'EARTH.EXE  ›  Files', k);
      const items = [['Humans', '#f2c14e'], ['Animals', '#f2c14e'], ['Weather', '#f2c14e'], ['Physics', '#f2c14e'], ['DELETED CHARACTERS', '#9e2b2b']];
      items.forEach(([n, col], i) => { const x = 220 + (i % 3) * 400, y = 270 + Math.floor(i / 3) * 250; const del = i === 4; if (del && t > S[12][0] + 1.4) { g.fillStyle = '#ffe1e1'; rr(g, x - 170, y - 80, 340, 220, 18); g.fill(); }
        folder(g, x, y, 1.3, col); g.fillStyle = del ? '#9e2b2b' : '#333'; g.font = F('bold', del ? 34 : 36); g.textAlign = 'center'; g.fillText(n, x, y + 120); g.textAlign = 'left'; if (del) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 24, y - 6); g.lineTo(x + 24, y + 42); g.moveTo(x + 24, y - 6); g.lineTo(x - 24, y + 42); g.stroke(); } });
      [cx, cy] = along([[tFiles, 1020, 408], [S[12][0] + 1.6, 640, 560]], t); clicks = [tOpenDel - 0.3, tOpenDel - 0.15];
    } else { windowFrame(g, 'DELETED CHARACTERS', 1);
      const items = [['Dinosaurs', dino, S[13][0]], ['Dragons', dragon, S[14][0]], ['Giants', giant, S[15][0]]];
      items.forEach(([n, draw, th], i) => { const x = 260 + i * 380, y = 330; const on = t > th - 0.1 && (i === 2 ? t < S[16][0] : t < (items[i + 1] || [0, 0, 99])[2] - 0.1); if (on) { g.fillStyle = '#ffe9a8'; rr(g, x - 160, y - 130, 320, 300, 20); g.fill(); }
        draw(g, x, y, 1.5); g.fillStyle = '#222'; g.font = F('bold', 42); g.textAlign = 'center'; g.fillText(n, x, y + 140); g.textAlign = 'left'; });
      const tc = S[16][0] + 1.1, done = sst(tc, tc + 0.8, t); g.fillStyle = t > tc ? '#1b9e3e' : '#28c840'; rr(g, 440, 590, 400, 100, 20); g.fill(); g.fillStyle = '#fff'; g.font = F('bold', 46); g.textAlign = 'center';
      g.fillText(t < tc ? 'RESTORE ALL' : done < 1 ? `Restoring… ${Math.round(done * 100)}%` : 'RESTORED ✓', 640, 657); g.textAlign = 'left';
      [cx, cy] = along([[tOpenDel, 640, 560], [S[13][0] + 0.1, 300, 380], [S[14][0] + 0.1, 660, 380], [S[15][0] + 0.1, 1040, 380], [S[16][0] + 0.8, 660, 640]], t); clicks = [tc];
    }
  } else if (t < tDoc) {
    windowFrame(g, 'Search', 1);
    const q = 'undo', n = Math.floor(clamp((t - tSearch - 0.5) / 0.22, 0, q.length)), qq = q.slice(0, n) + (t < S[19][0] && Math.sin(t * 12) > 0 ? '|' : '');
    g.fillStyle = '#fff'; g.strokeStyle = '#3d82f6'; g.lineWidth = 4; rr(g, 120, 170, 1040, 90, 45); g.fill(); g.stroke(); g.fillStyle = '#222'; g.font = F('bold', 48); g.fillText('🔍  ' + qq, 160, 232);
    if (t > tSearch + 1.8 && t < S[19][0] + 0.3) { g.fillStyle = '#888'; g.font = F('', 40); g.fillText(`No results for "undo"`, 140, 360); }
    if (t > S[19][0] + 0.3) { const hl = t > S[19][0] + 1.6; if (hl) { g.fillStyle = '#ffe9a8'; rr(g, 110, 300, 1060, 150, 18); g.fill(); } docIcon(g, 200, 375, 1.0); g.fillStyle = '#222'; g.font = F('bold', 44); g.fillText('REASONS_FOR_DELETION.txt', 270, 392); }
    [cx, cy] = along([[tSearch, 640, 640], [tSearch + 0.4, 700, 230], [S[19][0] + 0.8, 700, 230], [S[19][0] + 1.6, 620, 380]], t); clicks = [S[20][0] + 0.15, S[20][0] + 0.3];
  } else {
    // the document; scrolls down to the last line
    windowFrame(g, 'REASONS_FOR_DELETION.txt', sst(tDoc, tDoc + 0.3, t)); g.save(); g.beginPath(); g.rect(60, 136, 1160, 620); g.clip();
    const scroll = sst(S[27][0] + 0.2, S[27][1] + 0.4, t) * 1500; g.translate(0, -scroll);
    g.fillStyle = '#222'; g.font = F('bold', 56); g.fillText('REASONS FOR DELETION', 110, 230); g.fillStyle = '#ccc'; g.fillRect(110, 260, 1060, 4);
    const lines = [['Dinosaurs', 'Too destructive.', S[21][0], S[23][0]], ['Dragons', 'Too powerful.', S[23][0], S[25][0]], ['Giants', 'Too intelligent.', S[25][0], S[27][0]]];
    lines.forEach(([a, b, t0, t1], i) => { const y = 360 + i * 120; if (t > t0 - 0.1 && t < t1 - 0.1) { g.fillStyle = '#fff07a'; g.fillRect(100, y - 62, 1080, 90); }
      g.fillStyle = '#111'; g.font = F('bold', 52); g.fillText(a, 120, y); const w = g.measureText(a + '  ').width; g.font = F('', 52); g.fillStyle = '#444'; g.fillText('—  ' + b, 120 + w, y); });
    g.fillStyle = '#e3e6ea'; for (let k = 0; k < 18; k++) g.fillRect(120, 760 + k * 60, 300 + ((k * 137) % 600), 14);
    const y = 1980; const tName = S[29][0] - 0.05, tRest = S[30][0];
    if (t > S[28][0] + 0.6) { const red = t > tRest; if (red) { g.fillStyle = 'rgba(229,57,53,0.14)'; g.fillRect(100, y - 70, 1080, 100); }
      g.fillStyle = red ? '#c62828' : '#111'; g.font = F('bold', 56); const nm = 'LoopKid'; const nv = t > tName ? nm : ''; g.fillText(nv, 120, y);
      if (t > tRest) { const full = '—  Attempted to overthrow God.'; const n = Math.floor(clamp((t - tRest) / 1.6) * full.length); const w = g.measureText(nm + '  ').width; g.font = F('bold', 50); g.fillText(full.slice(0, n), 120 + w, y); }
      if (t <= tName) { g.fillStyle = '#e3e6ea'; g.fillRect(120, y - 40, 260, 40); } }
    g.restore();
    [cx, cy] = along([[tDoc, 620, 380], [tDoc + 0.6, 1180, 700]], t);
  }
  cursor(g, cx, cy, clickAt(t, clicks));
}
