// Synthesizes this episode's sound effects into fx/*.wav (mono, 44.1 kHz). Times inside the crowd bed are video seconds.
// Run from this folder:  node synth.mjs   (then node build.mjs)
import { writeFileSync, mkdirSync } from 'node:fs';

const SR = 44100, SPEED = 1.29;
mkdirSync('fx', { recursive: true });
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const noise = (n, r) => { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = r() * 2 - 1; return b; };
function bq(type, f, q) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q); let b0, b1, b2; const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; } else { b0 = a; b1 = 0; b2 = -a; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]; }
function filt(x, type, f, q = 0.707) { const fn = typeof f === 'function'; let co = fn ? null : bq(type, f, q); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { if (fn && i % 32 === 0) co = bq(type, clamp(f(i / SR), 20, 18000), q); const [b0, b1, b2, a1, a2] = co; const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y; } return out; }
function reverb(x, wet = 0.3, size = 1, tail = 1.6) { const n = x.length + Math.ceil(tail * SR); const w = new Float32Array(n);
  for (const d0 of [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]) { const d = Math.round(d0 * size); const b = new Float32Array(d); let k = 0, lp = 0; for (let i = 0; i < n; i++) { const y = b[k]; lp = y * 0.75 + lp * 0.25; b[k] = (i < x.length ? x[i] : 0) + lp * 0.84; k = (k + 1) % d; w[i] += y; } }
  for (const d of [556, 441, 341, 225]) { const b = new Float32Array(d); let k = 0; for (let i = 0; i < n; i++) { const bo = b[k], inp = w[i]; b[k] = inp + bo * 0.5; k = (k + 1) % d; w[i] = bo - inp; } }
  const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = (i < x.length ? x[i] : 0) + w[i] * wet * 0.1; return out; }
const add = (dst, src, at = 0, g = 1) => { const o = Math.round(at * SR); for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * g; return dst; };
function ping(b, t0, f, amp, decay, attack = 0.002) { const i0 = Math.round(t0 * SR), n = Math.min(b.length - i0, Math.ceil(decay * 7 * SR)); for (let i = 0; i < n; i++) { const t = i / SR; b[i0 + i] += Math.sin(2 * Math.PI * f * t) * amp * Math.exp(-t / decay) * Math.min(1, t / attack); } }
function norm(x, peak = 0.9) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); const g = m ? peak / m : 1; for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
function fade(x, inS = 0.005, outS = 0.05) { const a = inS * SR, b = outS * SR; for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / a, (x.length - i) / b); return x; }
function save(name, x) { x = fade(norm(x)); const d = Buffer.alloc(44 + x.length * 2); d.write('RIFF', 0); d.writeUInt32LE(36 + x.length * 2, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) d.writeInt16LE(Math.round(clamp(x[i], -1, 1) * 32767), 44 + i * 2); writeFileSync(`fx/${name}.wav`, d); console.log('fx', name, (x.length / SR).toFixed(2) + 's'); }

// ---------- building blocks ----------
function shing(dur = 1.5, seed = 3) { const b = buf(dur), r = mulberry(seed); const sc = filt(noise(b.length, r), 'bp', (t) => 1800 + t / 0.2 * 5200, 2.5);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += t < 0.2 ? sc[i] * Math.sin(Math.PI * t / 0.2) * 0.9 : 0; }
  for (const [f, a, d] of [[2350, 0.5, 0.45], [2362, 0.3, 0.4], [3712, 0.35, 0.35], [5120, 0.25, 0.28], [6480, 0.18, 0.2], [8020, 0.12, 0.15]]) ping(b, 0.17, f, a, d, 0.003);
  return b; }
function scream(dur, f0, { rise = 1.45, vib = 0.035, form = [[950, 6], [1900, 8], [3100, 10]], drive = 2.5, seed = 1, soft = false } = {}) {
  const n = Math.ceil(dur * SR), r = mulberry(seed); const ph = new Float64Array(n); let p = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dur; const f = f0 * (1 + (rise - 1) * Math.min(1, u * 4)) * (1 - 0.15 * Math.max(0, u - 0.7) / 0.3) * (1 + vib * Math.sin(2 * Math.PI * 6.5 * t) + 0.012 * Math.sin(2 * Math.PI * 13.3 * t) + 0.01 * (r() - 0.5)); p += 2 * Math.PI * f / SR; ph[i] = p; }
  const K = Math.floor(7000 / (f0 * rise)); const src = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 1; k <= K; k++) s += Math.sin(k * ph[i]) / (soft ? k * k : k); src[i] = s; }
  const out = new Float32Array(n); for (const [F, Q] of form) { const y = filt(src, 'bp', F, Q); for (let i = 0; i < n; i++) out[i] += y[i] * 2.2; }
  const br = filt(noise(n, r), 'bp', 2600, 1.2); for (let i = 0; i < n; i++) { const t = i / SR; const e = Math.min(1, t / 0.07) * Math.min(1, (dur - t) / 0.4); out[i] = Math.tanh((out[i] + br[i] * 0.25) * drive) * e; }
  return out; }
function voices(dur, n, fc, level, seed, q = 5) { // crowd-like voices: noise through moving formants with syllable envelopes
  const N = Math.ceil(dur * SR), out = new Float32Array(N), r = mulberry(seed);
  for (let v = 0; v < n; v++) { const f0 = 0.7 + r() * 0.7, rate = 2.2 + r() * 3, ph = r() * 6, ph2 = r() * 6; const nz = noise(N, r); const y = filt(nz, 'bp', (t) => fc(t) * f0, q);
    for (let i = 0; i < N; i++) { const t = i / SR; const e = Math.pow(Math.max(0, Math.sin(2 * Math.PI * rate * t + ph)), 1.5) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 0.27 * t + ph2)); out[i] += y[i] * e * level(t); } }
  return out; }
function clap(b, t0, amp, r) { const n = Math.round(0.012 * SR), i0 = Math.round(t0 * SR); let lp = 0; for (let i = 0; i < n && i0 + i < b.length; i++) { const x = (r() * 2 - 1) * Math.exp(-i / (0.003 * SR)); lp = lp * 0.6 + x * 0.4; b[i0 + i] += (x - lp) * amp; } }
function whoosh(dur = 0.55, f0 = 400, f1 = 2800, seed = 5) { const b = buf(dur), r = mulberry(seed); const y = filt(noise(b.length, r), 'bp', (t) => { const u = t / dur; return u < 0.55 ? f0 + (f1 - f0) * (u / 0.55) : f1 - (f1 - f0) * 0.6 * ((u - 0.55) / 0.45); }, 1.6);
  for (let i = 0; i < b.length; i++) { const u = i / b.length; b[i] = y[i] * Math.pow(Math.sin(Math.PI * u), 2); } return b; }
function thud(dur = 0.35, f = 80, seed = 7) { const b = buf(dur), r = mulberry(seed); const nz = filt(noise(b.length, r), 'lp', 420); let p = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += 2 * Math.PI * f * (1 + 0.8 * Math.exp(-t / 0.03)) / SR; b[i] = Math.sin(p) * Math.exp(-t / 0.09) + nz[i] * 1.5 * Math.exp(-t / 0.05); } return b; }
function sparkle(dur, n, seed, f0 = 2500, f1 = 7500) { const b = buf(dur), r = mulberry(seed); for (let k = 0; k < n; k++) ping(b, r() * (dur - 0.5), f0 + r() * (f1 - f0), 0.15 + r() * 0.2, 0.08 + r() * 0.2); return b; }
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------- the effects ----------
// a sword drawn that screams (small fighter / big champion)
function drawScream(big) { const s = shing(1.6, big ? 4 : 3); const sc = big ? scream(2.4, 400, { drive: 3, seed: 2, form: [[850, 5], [1700, 7], [2900, 9]] }) : scream(1.4, 600, { seed: 3 }); const b = buf((big ? 2.4 : 1.4) + 0.4); add(b, s, 0, 0.8); add(b, sc, 0.15, big ? 1 : 0.8); return reverb(b, big ? 0.45 : 0.35, 1.2, 1.8); }
// the katana's yawn: a soft vowel glide and a little shimmer
function yawn() { const dur = 1.7, n = Math.ceil(dur * SR); let p = 0; const src = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; const f = t < 0.55 ? 220 + 120 * (t / 0.55) : 340 - 160 * clamp((t - 0.55) / 0.95); p += 2 * Math.PI * f * (1 + 0.01 * Math.sin(2 * Math.PI * 5 * t)) / SR; let s = 0; for (let k = 1; k <= 18; k++) s += Math.sin(k * p) / Math.pow(k, 1.5); src[i] = s; }
  const F1 = filt(src, 'bp', (t) => t < 1.1 ? 820 - 300 * (t / 1.1) : 520 - 250 * clamp((t - 1.1) / 0.5), 4), F2 = filt(src, 'bp', (t) => t < 1.1 ? 1250 - 400 * (t / 1.1) : 850 - 400 * clamp((t - 1.1) / 0.5), 5);
  const b = buf(dur + 0.3); for (let i = 0; i < n; i++) { const t = i / SR; b[i] = (F1[i] + F2[i] * 0.6) * Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.4) * 1.5; }
  add(b, sparkle(1.4, 7, 11, 3000, 6000), 0.1, 0.15); add(b, shing(1.2, 5), 0, 0.35); return reverb(b, 0.35, 1.0, 1.2); }
function glass() { const b = buf(2.2), r = mulberry(9); const cr = filt(noise(Math.round(0.02 * SR), r), 'hp', 2000); add(b, cr.map((v, i) => v * Math.exp(-i / (0.004 * SR)) * 1.5));
  for (let k = 0; k < 30; k++) { const t = 0.25 * Math.pow(k / 30, 0.7); const c = filt(noise(Math.round(0.0015 * SR), r), 'hp', 3000); add(b, c, t, 0.6 * (1 - k / 40)); }
  for (let k = 0; k < 55; k++) { const t = 0.05 + 1.7 * Math.pow(r(), 1.8); ping(b, t, 3000 + r() * 6500, 0.12 + r() * 0.3, 0.04 + r() * 0.2); }
  add(b, thud(0.3, 90, 3), 0, 0.5); return reverb(b, 0.3, 1.1, 1.2); }
function clash() { const b = buf(2.6), r = mulberry(13); add(b, thud(0.4, 70, 5), 0, 0.9); const tr = filt(noise(Math.round(0.03 * SR), r), 'hp', 1500); add(b, tr.map((v, i) => v * Math.exp(-i / (0.006 * SR))), 0, 1.4);
  for (const [f, a, d] of [[523, 0.5, 0.8], [526, 0.35, 0.75], [1312, 0.45, 0.6], [1987, 0.4, 0.5], [2741, 0.3, 0.4], [3604, 0.25, 0.35], [4890, 0.18, 0.25], [6120, 0.12, 0.18]]) ping(b, 0.002, f, a, d, 0.001);
  for (let k = 0; k < 22; k++) { const c = filt(noise(Math.round(0.002 * SR), r), 'hp', 4000); add(b, c, 0.02 + r() * 0.5, 0.4 * r()); }
  return reverb(b, 0.45, 1.3, 1.8); }
function cryBoth() { const b = buf(2.4); add(b, scream(2.0, 430, { seed: 5, drive: 2.6 }), 0, 0.9); add(b, scream(2.0, 700, { seed: 6, soft: true, form: [[720, 5], [1450, 6]], drive: 1.8, vib: 0.045 }), 0.08, 0.8); return reverb(b, 0.4, 1.2, 1.5); }
function steps() { const b = buf(1.6), r = mulberry(17); [0, 0.25, 0.5, 0.75, 1.0].forEach((t, k) => { add(b, thud(0.25, 65 + k * 3, k + 20), t, 0.8); add(b, filt(noise(Math.round(0.08 * SR), r), 'hp', 1800).map((v, i) => v * Math.exp(-i / (0.02 * SR))), t, 0.25); }); return b; }
function drop() { const b = buf(1.2), r = mulberry(19); for (const [f, a, d] of [[1820, 0.4, 0.12], [2930, 0.3, 0.09], [4310, 0.2, 0.07]]) ping(b, 0, f, a, d); add(b, thud(0.35, 110, 9), 0, 0.8); add(b, filt(noise(Math.round(0.2 * SR), r), 'lp', 1500).map((v, i) => v * Math.exp(-i / (0.06 * SR))), 0.01, 0.5); return reverb(b, 0.25); }
function swish() { return whoosh(0.32, 900, 3500, 21); }
function taps() { const b = buf(4.2), r = mulberry(23); [0, 0.22, 1.1, 1.3, 2.4, 2.55, 3.3].forEach((t) => { for (const [f, a] of [[3200, 0.5], [4700, 0.35], [6150, 0.2]]) ping(b, t, f * (0.97 + r() * 0.06), a, 0.035); }); return reverb(b, 0.6, 1.4, 2); }
function drone(dur = 5.2) { const b = buf(dur), r = mulberry(29); const nz = filt(noise(b.length, r), 'lp', 260); for (let i = 0; i < b.length; i++) { const t = i / SR; const e = Math.min(1, t / 1.2) * Math.min(1, (dur - t) / 1.0); b[i] = (Math.sin(2 * Math.PI * 55 * t) * 0.5 + Math.sin(2 * Math.PI * 82.5 * t) * 0.3 + Math.sin(2 * Math.PI * 110.3 * t) * 0.15 + nz[i] * 2.5 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.4 * t))) * e; } return b; }
function quiet() { const dur = 1.4, b = buf(dur); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 880 * Math.pow(330 / 880, clamp(t / 1.1)) * (1 + 0.01 * Math.sin(2 * Math.PI * 6 * t)); p += 2 * Math.PI * f / SR; b[i] = (Math.sin(p) + 0.2 * Math.sin(2 * p)) * Math.min(1, t / 0.05) * Math.exp(-t / 0.6); } return reverb(b, 0.5, 1.3, 1.5); }
function magic(seed = 31) { const b = buf(1.8), r = mulberry(seed); [84, 88, 91, 96, 100].forEach((m, k) => ping(b, k * 0.055, midi(m), 0.35, 0.45)); add(b, filt(noise(Math.round(0.45 * SR), r), 'lp', 900).map((v, i) => v * Math.sin(Math.PI * i / (0.45 * SR)) * 2.5), 0.05, 0.6);
  add(b, sparkle(1.4, 16, seed + 1, 3500, 8000), 0.1, 0.5); return reverb(b, 0.4, 1.2, 1.4); }
function aww() { const dur = 1.5; const v = voices(dur, 18, (t) => 1100 - 500 * clamp(t / 1.1), (t) => Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.5), 41, 4); return reverb(v, 0.3, 1.3, 1.0); }
function chime() { const b = buf(3.2); for (const [m, a] of [[84, 0.5], [88, 0.35], [91, 0.3]]) { const f = midi(m); ping(b, 0, f, a, 0.9); ping(b, 0, f * 2.76, a * 0.3, 0.35); ping(b, 0, f * 5.4, a * 0.15, 0.15); } return reverb(b, 0.45, 1.3, 2); }
// the lullaby: a slightly wobbly music box waltz, a shaky low hum (the champion) and later a small, clear voice (the boy)
function lullaby(childAt) { const beat = 60 / 132; const mel = [[76, 1], [79, 1], [76, 1], [74, 2], [72, 1], [74, 1], [76, 1], [79, 1], [76, 3], [81, 1], [79, 1], [76, 1], [74, 2], [76, 1], [72, 1], [74, 1], [71, 1], [72, 3]];
  const chords = [[48, 55, 64], [43, 55, 62], [48, 55, 64], [48, 52, 60], [53, 57, 65], [43, 55, 59], [45, 52, 60], [48, 55, 64]]; const total = 24 * beat + 2.5; const b = buf(total), r = mulberry(37);
  const wob = (t) => Math.pow(2, (16 * Math.sin(2 * Math.PI * 0.7 * t) + 7 * Math.sin(2 * Math.PI * 2.3 * t)) / 1200);
  const box = (m, t0, amp) => { const f = midi(m), i0 = Math.round(t0 * SR), n = Math.min(b.length - i0, Math.round(2.4 * SR)); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += 2 * Math.PI * f * wob(t0 + t) / SR; b[i0 + i] += amp * Math.min(1, t / 0.002) * (Math.sin(p) * Math.exp(-t / 0.9) + 0.3 * Math.sin(2 * p) * Math.exp(-t / 0.4) + 0.1 * Math.sin(5.4 * p) * Math.exp(-t / 0.12)); } };
  let bt = 0; const notes = mel.map(([m, d]) => { const n = { m, t: bt * beat + (r() - 0.5) * 0.03, d: d * beat }; bt += d; return n; });
  notes.forEach((n) => box(n.m, n.t, 0.5)); chords.forEach((c, k) => { box(c[0], k * 3 * beat, 0.32); box(c[1], (k * 3 + 1) * beat, 0.2); box(c[2], (k * 3 + 2) * beat, 0.2); });
  const hum = (oct, start, amp, shaky, form) => { const n = b.length; let p = 0; const src = new Float32Array(n); const env = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; const nt = notes.findLast((q) => q.t <= t) || notes[0]; const f = midi(nt.m + oct) * (1 + (shaky ? 0.018 : 0.009) * Math.sin(2 * Math.PI * (shaky ? 5.2 : 5.8) * t) + (shaky ? 0.006 * Math.sin(2 * Math.PI * 11.7 * t) : 0));
      p += 2 * Math.PI * f / SR; let s = 0; for (let k = 1; k <= 10; k++) s += Math.sin(k * p) / Math.pow(k, shaky ? 1.6 : 2.4); src[i] = s; const u = t - nt.t; env[i] = t < start ? 0 : Math.min(1, u / 0.06, (t - start) / 0.5) * (0.75 + 0.25 * Math.exp(-u / 0.3)) * Math.min(1, (24 * beat + 0.6 - t) / 0.8) * (shaky ? 0.85 + 0.15 * Math.sin(2 * Math.PI * 3.1 * t) : 1); }
    let y = new Float32Array(n); for (const [F, Q] of form) { const z = filt(src, 'bp', F, Q); for (let i = 0; i < n; i++) y[i] += z[i]; } for (let i = 0; i < n; i++) b[i] += y[i] * env[i] * amp; };
  hum(-12, 0, 1.1, true, [[340, 3], [820, 5]]); hum(0, childAt, 1.0, false, [[560, 3], [1150, 5]]);
  return reverb(b, 0.4, 1.3, 2.2); }
// the crowd bed over the whole video: murmur, cheers with claps and whistles, silence for the lullaby
function crowd(keys) { const dur = 57.2; const lv = (tv) => { const t = tv * SPEED; let i = 0; while (i < keys.length - 2 && keys[i + 1][0] < t) i++; const [a, x] = keys[i], [b2, y] = keys[i + 1]; return x + (y - x) * clamp((t - a) / (b2 - a)); };
  const ex = (tv) => clamp((lv(tv) - 0.5) / 0.4); const b = voices(dur, 30, (t) => 600 * (1 + 0.45 * ex(t)), (t) => Math.pow(lv(t), 0.9), 43, 4);
  const r = mulberry(47); const base = filt(noise(b.length, r), 'lp', 900); for (let i = 0; i < b.length; i++) b[i] += base[i] * 0.6 * lv(i / SR);
  for (let t = 0; t < dur; t += 0.01) { const l = lv(t), e = ex(t); if (r() < 0.01 * (e * 30 + l * 4)) clap(b, t, (0.5 + r()) * (0.4 + l), r); if (e > 0.3 && r() < 0.012 * e) { const w = buf(0.6); let p = 0; const f0 = 1700 + r() * 900; for (let i = 0; i < w.length; i++) { const u = i / w.length; p += 2 * Math.PI * f0 * (1 + 0.35 * Math.sin(Math.PI * u)) / SR; w[i] = Math.sin(p) * Math.sin(Math.PI * u) * 0.35 * e; } add(b, w, t); } }
  return reverb(b, 0.3, 1.4, 1.0); }

const CROWD = [[0, 0.35], [2.6, 0.45], [3.1, 0.7], [4.4, 0.4], [8.4, 0.35], [10.0, 0.75], [11.6, 0.7], [13.9, 1.0], [16.2, 0.85], [18.9, 0.4], [26.0, 0.45], [27.0, 0.7], [28.3, 1.0], [30.2, 0.75], [32.2, 0.12], [36, 0.08], [45, 0.03], [46.8, 0], [58.5, 0], [61.5, 0.18], [64.3, 0.2], [64.7, 0.75], [65.8, 0.3], [67.5, 0.22], [69.9, 0.3], [70.5, 0.95], [72.3, 0.9]];
save('crowd', crowd(CROWD));
save('draw_small', drawScream(false)); save('draw_big', drawScream(true)); save('yawn', yawn()); save('glass', glass()); save('whoosh', whoosh()); save('whoosh_big', whoosh(0.8, 300, 2200, 8));
save('steps', steps()); save('clash', clash()); save('cry_both', cryBoth()); save('drop', drop()); save('swish', swish()); save('taps', taps()); save('drone', drone()); save('quiet', quiet());
save('magic', magic(31)); save('magic2', magic(51)); save('land', thud(0.4, 75, 33)); save('aww', aww()); save('chime', chime());
save('lullaby', lullaby((52.4 - 46.9) / SPEED));
