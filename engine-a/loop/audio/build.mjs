// Builds the episode's sound from the five ElevenLabs takes of the narrator (n1..n5.mp3, word timings w1..w5.json):
//   lays the takes end to end with pauses for the action (PAUSES), writes ../words.json (captions, unsped time),
//   sections.json (where each sentence sits) and ../mix.m4a. The voice is sped up like the Schutzengel and Radio
//   voices: faster AND higher by SPEED (asetrate), not atempo, which keeps the pitch.
// Run from this folder with ffmpeg on the PATH:  node build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const SR = 44100, SPEED = 1.29, TAIL = 1.8, FADE = 0.012;
// [take, the word the pause comes before (n-th time it occurs in that take, 1-based), seconds]
const PAUSES = [
  [1, 'Seven', 1, 0.7], [1, 'On', 1, 0.5], [1, '"There.', 1, 0.3],
  [2, 'Then', 1, 0.7], [2, 'Milo', 1, 0.3], [2, 'Seven', 1, 1.2], [2, 'LoopKid', 2, 0.3], [2, 'Seven', 2, 0.9], [2, 'This', 1, 0.3],
  [3, 'On', 1, 0.8], [3, 'Different', 1, 0.3], [3, 'Seven', 1, 1.0], [3, 'This', 1, 0.5],
  [4, 'At', 1, 0.9], [4, 'Below', 1, 0.5], [4, 'From', 1, 0.4], [4, 'The', 4, 0.5], [4, 'A', 1, 0.4],
  [5, 'For', 1, 1.0], [5, '"How\'d', 1, 0.3], [5, '"You', 1, 0.3], [5, 'The', 1, 1.1],
];
const ff = (args, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 1 << 30 });
const decode = (f) => { const b = ff(['-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };

const segs = [], words = []; let cur = 0;
for (let k = 1; k <= 5; k++) {
  const pcm = decode(`n${k}.mp3`), j = JSON.parse(readFileSync(`w${k}.json`, 'utf8'));
  const W = (j.words || j).filter((w) => w.type === 'word').map((w) => [w.text, w.start, w.end]);
  // cut points: before word i (midpoint of the gap), with the pause that goes there
  const cuts = new Map(); const seen = {};
  W.forEach((w, i) => { seen[w[0]] = (seen[w[0]] || 0) + 1; const p = PAUSES.find((q) => q[0] === k && q[1] === w[0] && q[2] === seen[w[0]]); if (p) cuts.set(i, p[3]); });
  let i0 = 0;
  const flush = (i1) => { // words i0..i1-1 as one piece
    const s = i0 === 0 ? Math.max(0, W[0][1] - 0.05) : (W[i0 - 1][2] + W[i0][1]) / 2;
    const e = i1 >= W.length ? Math.min(pcm.length / SR, W[W.length - 1][2] + 0.3) : (W[i1 - 1][2] + W[i1][1]) / 2;
    const off = cur - s; segs.push({ pcm, s, e, at: cur });
    for (let i = i0; i < i1; i++) words.push({ w: W[i][0], s: +(W[i][1] + off).toFixed(3), e: +(W[i][2] + off).toFixed(3), take: k });
    cur += e - s;
  };
  for (const [i, sec] of [...cuts.entries()].sort((a, b) => a[0] - b[0])) { if (i > i0) flush(i); else if (i === 0) {} cur += sec; i0 = i; }
  flush(W.length);
}
const total = cur + TAIL;
const N = Math.ceil(total * SR), voice = new Float32Array(N), fade = Math.round(FADE * SR);
for (const g of segs) { const a = Math.round(g.s * SR), b = Math.round(g.e * SR), o = Math.round(g.at * SR); for (let i = a; i < b; i++) { const q = i - a; voice[o + q] += (g.pcm[i] || 0) * Math.min(1, q / fade, (b - i) / fade); } }
ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', '-y', 'voice.wav'], Buffer.from(voice.buffer));

// captions: "Seven twelve." reads 7:12, "seven thirteen." 7:13; quotes dropped
const cap = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i], n = words[i + 1], low = w.w.toLowerCase();
  if (low === 'seven' && n && /^(twelve|thirteen)/i.test(n.w)) { cap.push({ w: /^twelve/i.test(n.w) ? '7:12' : '7:13', s: w.s, e: n.e }); i++; continue; }
  cap.push({ w: w.w.replace(/["“”]/g, ''), s: w.s, e: w.e });
}
writeFileSync('../words.json', JSON.stringify(cap, null, 0).replace(/},{/g, '},\n{'));
// sentences, for timing the shots
const sents = []; let s0 = 0;
cap.forEach((w, i) => { if (/[.?!—]$|^7:1/.test(w.w) || i === cap.length - 1) { sents.push([+cap[s0].s.toFixed(2), +w.e.toFixed(2), cap.slice(s0, i + 1).map((x) => x.w).join(' ')]); s0 = i + 1; } });
writeFileSync('sections.json', JSON.stringify({ total: +total.toFixed(3), video: +(total / SPEED).toFixed(3), sentences: sents }, null, 0).replace(/\],\[/g, '],\n['));
console.log('unsped', total.toFixed(2), 's  video', (total / SPEED).toFixed(2), 's');

// ---- mix: voice sped up and pitched up by SPEED, sound effects (sfx.json: [name, unsped time, gain dB]), music bed ----
let sfx = []; try { sfx = JSON.parse(readFileSync('sfx.json', 'utf8')); } catch {}
const LIB = '../../../blocky-studio/sfx/';
const inputs = ['-i', 'voice.wav'], parts = [];
let f = '[0:a]volume=1.0[v];';
sfx.forEach(([name, t, db = 0], i) => { inputs.push('-i', name.includes('/') ? name : LIB + name + '.wav'); const ms = Math.max(0, Math.round(t * 1000)); f += `[${i + 1}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=${db}dB,adelay=${ms}:all=1[s${i}];`; parts.push(`[s${i}]`); });
f += `[v]${parts.join('')}amix=inputs=${1 + parts.length}:normalize=0:duration=first,asetrate=${Math.round(SR * SPEED)},aresample=${SR},alimiter=limit=0.95[vx];`;
inputs.push('-stream_loop', '-1', '-i', 'music.mp3');
f += `[${1 + sfx.length}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=-19dB[m];[vx][m]amix=inputs=2:normalize=0:duration=first,afade=t=out:st=${(total / SPEED - 1.2).toFixed(2)}:d=1.2[out]`;
ff([...inputs, '-filter_complex', f, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', '-y', '../mix.m4a']);
console.log('mix.m4a written with', sfx.length, 'sound effects');
