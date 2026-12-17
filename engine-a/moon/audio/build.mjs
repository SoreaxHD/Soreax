// Builds the episode's sound from the ElevenLabs take of the narrator Adam (n1.mp3, word timings w1.json):
//   inserts pauses for the action (PAUSES), writes ../words.json (captions, unsped time), sections.json and ../mix.m4a.
//   The voice is sped up like the Schutzengel voice: faster AND higher by SPEED (asetrate), not atempo.
// Run from this folder with ffmpeg on the PATH:  node build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const SR = 44100, SPEED = 1.29, TAIL = 2.2, FADE = 0.012;
// [take, the word the pause comes before (n-th time it occurs in that take, 1-based), seconds]
const PAUSES = [
  [1, 'One', 1, 0.4], [1, 'Nobody', 1, 0.3], [1, 'Until', 1, 0.3], [1, 'The', 1, 0.8], [1, 'Within', 1, 0.6], [1, 'Missiles,', 1, 0.2], [1, 'Everyone', 1, 0.4], [1, 'Everyone', 2, 0.4],
  [1, 'While', 1, 0.7], [1, 'The', 2, 0.4], [1, '"If', 1, 0.6], [1, 'LoopKid', 1, 0.6], [1, 'Three', 1, 0.3], [1, '"STOP', 1, 0.2], [1, 'Two', 1, 0.4], [1, '"YOU\'RE', 1, 0.2],
  [1, 'One', 2, 0.4], [1, 'Someone', 1, 0.4], [1, 'The', 3, 0.7], [1, 'Millions', 1, 0.9], [1, 'Until', 2, 0.6], [1, 'Followed', 1, 0.4], [1, 'LoopKid', 2, 0.7], [1, 'The', 4, 0.7],
  [1, '"That', 1, 0.5], [1, '"That', 2, 0.3], [1, 'A', 2, 0.8], [1, 'EARTH...', 1, 0.6],
];
const ff = (args, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 1 << 30 });
const decode = (f) => { const b = ff(['-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };

const segs = [], words = []; let cur = 0;
for (let k = 1; k <= 1; k++) {
  const pcm = decode(`n${k}.mp3`), j = JSON.parse(readFileSync(`w${k}.json`, 'utf8'));
  const W = (j.words || j).filter((w) => w.type === 'word' && !/^\[|\]$/.test(w.text)).map((w) => [w.text, w.start, w.end]);
  // cut points: before word i (midpoint of the gap), with the pause that goes there
  const cuts = new Map(); const seen = {};
  W.forEach((w, i) => { seen[w[0]] = (seen[w[0]] || 0) + 1; const p = PAUSES.find((q) => q[0] === k && q[1] === w[0] && q[2] === seen[w[0]]); if (p) cuts.set(i, p[3]); });
  // cut point between word i-1 and word i: the middle of the last real silence (< -48 dB for 30 ms+) before word i, so no
  // syllable is clipped (word times from the transcript are often off by a tenth of a second)
  const rms = (t) => { const a = Math.round(t * SR) - 441; let q = 0; for (let n = 0; n < 882; n++) { const v = pcm[a + n] || 0; q += v * v; } return 20 * Math.log10(Math.sqrt(q / 882) + 1e-9); };
  const cutT = (i) => { const a = Math.max(W[i - 1][1] + 0.12, W[i - 1][2] - 0.7), b = W[i][1] + 0.05; let best = null, run = null, mn = 1e9, mt = (W[i - 1][2] + W[i][1]) / 2;
    for (let t = a; t <= b; t += 0.005) { const r = rms(t); if (r < mn) { mn = r; mt = t; } if (r < -48) { if (!run) run = [t, t]; run[1] = t; } else if (run) { if (run[1] - run[0] >= 0.03) best = run; run = null; } }
    if (run && run[1] - run[0] >= 0.03) best = run; return best ? (best[0] + best[1]) / 2 : mt; };
  let i0 = 0;
  const flush = (i1) => { // words i0..i1-1 as one piece
    const s = i0 === 0 ? Math.max(0, W[0][1] - 0.05) : cutT(i0);
    const e = i1 >= W.length ? Math.min(pcm.length / SR, W[W.length - 1][2] + 0.3) : cutT(i1);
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

// ---- mix: voice sped up and pitched up by SPEED; sound effects (sfx.json: [file in fx/ or library name, unsped time, gain dB])
// are added after the speed-up, so they keep their own pitch; the music bed ducks under DUCK ([unsped from, to, factor]).
let sfx = []; try { sfx = JSON.parse(readFileSync('sfx.json', 'utf8')); } catch {}
const DUCK = [];
const LIB = '../../../blocky-studio/sfx/';
const src = (name) => name.startsWith('fx/') ? name + '.wav' : name.includes('/') ? name : LIB + name + '.wav';
const inputs = ['-i', 'voice.wav'], parts = [];
let f = `[0:a]asetrate=${Math.round(SR * SPEED)},aresample=${SR}[vx];`;
sfx.forEach(([name, t, db = 0], i) => { inputs.push('-i', src(name)); const ms = Math.max(0, Math.round(t / SPEED * 1000)); f += `[${i + 1}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=${db}dB,adelay=${ms}:all=1[s${i}];`; parts.push(`[s${i}]`); });
inputs.push('-stream_loop', '-1', '-i', 'music.mp3');
const vid = total / SPEED, ramp = 0.6;
const duck = DUCK.map(([a, b, k]) => `(1-${(1 - k).toFixed(3)}*clip((t-${(a / SPEED).toFixed(2)})/${ramp},0,1)*clip((${(b / SPEED).toFixed(2)}-t)/${ramp},0,1))`).join('*');
f += `[${1 + sfx.length}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=-19dB,volume='${duck || 1}':eval=frame[m];`;
f += `[vx]${parts.join('')}[m]amix=inputs=${2 + parts.length}:normalize=0:duration=first,alimiter=limit=0.95,afade=t=out:st=${(vid - 1.2).toFixed(2)}:d=1.2[out]`;
ff([...inputs, '-filter_complex', f, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', '-y', '../mix.m4a']);
console.log('mix.m4a written with', sfx.length, 'sound effects');
