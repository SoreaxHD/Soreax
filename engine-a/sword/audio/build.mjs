// Builds the episode's sound from the three ElevenLabs takes (takes.json):
//   cuts every line out of its take, lays the lines out in scene order with gaps for the action,
//   writes ../words.json (captions, unsped time), lines.json (where each line sits), and ../mix.m4a
//   (voice + the voice from the shaft with an echo + sound effects + music, sped up by SPEED like the other episodes).
// Run from this folder with ffmpeg on the PATH:  node build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const SR = 44100, SPEED = 1.29;
const T = JSON.parse(readFileSync('takes.json', 'utf8'));
const ff = (args, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { input, maxBuffer: 1 << 30 });
const decode = (f) => { const b = ff(['-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const pcm = {}; for (const k of ['narr', 'alden', 'lk']) pcm[k] = decode(T[k].file);

const lines = [], words = [], clips = []; let cur = 0;
for (const [id, who, i0, i1, gap, fx] of T.lines) {
  const W = T[who].words, prev = W[i0 - 1], next = W[i1 + 1];
  const s = Math.max(prev ? (prev[2] + W[i0][1]) / 2 : 0, W[i0][1] - 0.06);
  const e = Math.min(next ? (W[i1][2] + next[1]) / 2 : W[i1][2] + 0.25, W[i1][2] + 0.14);
  cur += gap; const at = cur, off = at - s;
  clips.push({ who, fx, at, s, e });
  for (let i = i0; i <= i1; i++) words.push({ w: W[i][0], s: +(W[i][1] + off).toFixed(3), e: +(W[i][2] + off).toFixed(3), who: id });
  lines.push({ id, who, start: +(W[i0][1] + off).toFixed(3), end: +(W[i1][2] + off).toFixed(3), text: W.slice(i0, i1 + 1).map((w) => w[0]).join(' ') });
  cur = at + (e - s);
}
const total = cur + T.tail;
const N = Math.ceil(total * SR), voice = new Float32Array(N), below = new Float32Array(N);
for (const c of clips) {
  const src = pcm[c.who], a = Math.round(c.s * SR), b = Math.round(c.e * SR), o = Math.round(c.at * SR), dst = c.fx === 'below' ? below : voice, fade = Math.round(0.012 * SR);
  for (let i = a; i < b; i++) { const k = i - a, f = Math.min(1, k / fade, (b - i) / fade); dst[o + k] += (src[i] || 0) * f; }
}
const wav = (arr, f) => ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', '-y', f], Buffer.from(arr.buffer));
wav(voice, 'voice.wav'); wav(below, 'below.wav');
writeFileSync('../words.json', JSON.stringify(words, null, 0).replace(/},{/g, '},\n{'));
writeFileSync('lines.json', JSON.stringify({ total: +total.toFixed(3), video: +(total / SPEED).toFixed(3), lines }, null, 1));
console.log('unsped', total.toFixed(2), 's  video', (total / SPEED).toFixed(2), 's');
for (const l of lines) console.log(l.id.padEnd(3), String(l.start).padStart(7), String(l.end).padStart(7), l.text);

// ---- mix: sound effects (sfx.json: [name, unsped time, gain dB]) and the music bed ----
let sfx = []; try { sfx = JSON.parse(readFileSync('sfx.json', 'utf8')); } catch {}
const LIB = '../../../blocky-studio/sfx/', MUSIC = '../../../blocky-studio/projects/radio/audio/music.wav';
const inputs = ['-i', 'voice.wav', '-i', 'below.wav'], parts = [];
let f = '[0:a]volume=1.0[v];[1:a]lowpass=f=3200,aecho=0.8:0.6:120|260:0.45|0.25,volume=1.25[b];';
sfx.forEach(([name, t, db = 0], i) => { inputs.push('-i', name.includes('/') ? name : LIB + name + '.wav'); const ms = Math.max(0, Math.round(t * 1000)); f += `[${i + 2}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=${db}dB,adelay=${ms}:all=1[s${i}];`; parts.push(`[s${i}]`); });
f += `[v][b]${parts.join('')}amix=inputs=${2 + parts.length}:normalize=0:duration=first,atempo=${SPEED},alimiter=limit=0.95[vx];`;
inputs.push('-stream_loop', '-1', '-i', MUSIC);
f += `[${2 + sfx.length}:a]aformat=sample_rates=${SR}:channel_layouts=mono,volume=-19dB[m];[vx][m]amix=inputs=2:normalize=0:duration=first,afade=t=out:st=${(total / SPEED - 1.0).toFixed(2)}:d=1.0[out]`;
ff([...inputs, '-filter_complex', f, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', '-y', '../mix.m4a']);
console.log('mix.m4a written with', sfx.length, 'sound effects');
