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

// ---------- the effects (Ouroboros) ----------
// the serpent's slow breathing: low filtered noise that swells in and out
function breath(dur = 24, seed = 21) { const b = buf(dur), r = mulberry(seed); const lo = filt(filt(noise(b.length, r), 'lp', 180), 'lp', 260); const hi = filt(noise(b.length, r), 'bp', 700, 0.8);
  for (let i = 0; i < b.length; i++) { const t = i / SR; const ph = (t % 4.2) / 4.2; const e = Math.pow(Math.sin(Math.PI * ph), 2); b[i] = lo[i] * (0.35 + e) * 2.5 + hi[i] * e * 0.25; } return b; }
// a church-like bell: inharmonic partials, long ring
function bell(f = 196) { const b = buf(5); for (const [m, a, d] of [[0.5, 0.5, 2.4], [1, 1, 1.8], [1.19, 0.6, 1.4], [1.5, 0.45, 1.1], [2, 0.5, 0.9], [2.52, 0.3, 0.6], [3.01, 0.2, 0.4]]) ping(b, 0, f * m, a, d, 0.004); return reverb(b, 0.5, 1.3, 2.5); }
// a crowd: murmur, gasp, whispers
function crowd(dur, n, lvl, seed, fc = () => 900) { return filt(voices(dur, n, fc, lvl, seed, 4), 'lp', 3200); }
function gasp(seed = 31) { const dur = 1.2; const v = voices(dur, 22, (t) => 700 + 900 * Math.min(1, t / 0.25), (t) => Math.min(1, t / 0.08) * Math.exp(-Math.max(0, t - 0.2) / 0.35), seed, 3); const r = mulberry(seed + 1);
  const air = filt(noise(v.length, r), 'bp', 1800, 0.7); for (let i = 0; i < v.length; i++) { const t = i / SR; v[i] += air[i] * Math.min(1, t / 0.06) * Math.exp(-t / 0.3) * 0.8; } return reverb(v, 0.35, 1.2, 1.0); }
// the eye opening: a wet, low creak sliding up, plus a hiss
function eyeOpen() { const dur = 1.6, b = buf(dur + 0.5), r = mulberry(41); let p = 0; const n = Math.ceil(dur * SR);
  for (let i = 0; i < n; i++) { const t = i / SR; const f = 38 + 30 * (t / dur) + 6 * Math.sin(2 * Math.PI * 9 * t); p += 2 * Math.PI * f / SR; const g = (Math.sin(p) > 0.6 ? 1 : 0) * Math.exp(-((t * 31) % 1) * 4); b[i] = g * 0.6 * Math.min(1, t / 0.2); }
  const cr = filt(b, 'bp', 600, 1.4); const hs = filt(noise(b.length, r), 'hp', 3500); const o = buf(dur + 0.5); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = cr[i] * 2 + b[i] * 0.4 + hs[i] * 0.25 * Math.min(1, t / 0.4) * Math.max(0, 1 - t / dur); }
  return reverb(o, 0.4, 1.4, 1.6); }
// the roar: a low, rough voice with formants and a sub layer
function roar(dur = 2.2) { const r = mulberry(51); const sc = scream(dur, 70, { rise: 1.25, vib: 0.06, drive: 4, seed: 52, form: [[320, 3], [700, 4], [1300, 5]] }); const sub = buf(dur); let p = 0;
  for (let i = 0; i < sub.length; i++) { const t = i / SR; p += 2 * Math.PI * (42 + 8 * Math.sin(Math.PI * t / dur)) / SR; sub[i] = Math.sin(p) * Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.5); }
  const gr = filt(noise(sub.length, r), 'lp', 900); const b = buf(dur + 0.3); add(b, sc, 0, 0.9); add(b, sub, 0, 0.8); for (let i = 0; i < sub.length; i++) b[i] += gr[i] * 0.5 * Math.min(1, i / SR / 0.2) * Math.min(1, (dur - i / SR) / 0.5);
  return reverb(b, 0.45, 1.6, 2.2); }
// the jaws slamming shut and the darkness boom
function snap() { const b = buf(1.8), r = mulberry(61); add(b, thud(0.5, 55, 62), 0, 1); const cr = filt(noise(Math.round(0.05 * SR), r), 'hp', 1500); add(b, cr.map((v, i) => v * Math.exp(-i / (0.008 * SR))), 0, 1.2); add(b, thud(0.4, 120, 63), 0.02, 0.5); return reverb(b, 0.35, 1.2, 1.4); }
function boom(dur = 4) { const b = buf(dur), r = mulberry(71); let p = 0; const nz = filt(noise(b.length, r), 'lp', 300);
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += 2 * Math.PI * (34 + 30 * Math.exp(-t / 0.15)) / SR; b[i] = Math.sin(p) * Math.exp(-t / 1.1) + nz[i] * 2.2 * Math.exp(-t / 0.5); } return reverb(b, 0.5, 1.6, 2.5); }
// the cave: wind, distant hum and water drops
function cave(dur = 34, seed = 81) { const b = buf(dur), r = mulberry(seed); const w = filt(noise(b.length, r), 'bp', (t) => 300 + 120 * Math.sin(t * 0.4), 0.9);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = w[i] * 0.35 * (0.7 + 0.3 * Math.sin(t * 0.7)); }
  const d = buf(dur); for (let t = 0.6; t < dur - 1; t += 0.5 + r() * 1.6) { const f = 900 + r() * 1400; const i0 = Math.round(t * SR); for (let i = 0; i < 0.12 * SR && i0 + i < d.length; i++) { const x = i / SR; d[i0 + i] += Math.sin(2 * Math.PI * f * (1 + 2.5 * x) * x) * Math.exp(-x / 0.025) * (0.25 + r() * 0.2); } }
  return add(b, reverb(d, 0.8, 1.8, 2.5).subarray(0, b.length), 0, 1); }
// a heartbeat (lub-dub)
function heart(beats = 4, gap = 0.82) { const b = buf(beats * gap + 0.6); for (let k = 0; k < beats; k++) { add(b, thud(0.3, 52, 90 + k), k * gap, 1); add(b, thud(0.25, 60, 95 + k), k * gap + 0.19, 0.65); } return filt(b, 'lp', 400); }
// the goggles glowing: a rising hum with a shimmer
function glow() { const dur = 2.2, b = buf(dur + 0.6); let p = 0, q = 0;
  for (let i = 0; i < dur * SR; i++) { const t = i / SR, u = t / dur; p += 2 * Math.PI * (110 + 220 * u * u) / SR; q += 2 * Math.PI * (111.5 + 221 * u * u) / SR; b[i] = (Math.sin(p) + Math.sin(q) + 0.4 * Math.sin(3 * p)) * u * u * 0.5; }
  add(b, sparkle(dur, 14, 101, 3000, 8000), 0.3, 0.5); return reverb(b, 0.4, 1.3, 1.4); }
// a dark stinger: low detuned brass-like chord
function stinger(dur = 3) { const b = buf(dur); for (const [m, a] of [[38, 1], [45, 0.7], [41, 0.6], [26, 0.8]]) { for (const det of [-0.3, 0, 0.3]) { let p = 0; const f = midi(m + det * 0.1); for (let i = 0; i < b.length; i++) { const t = i / SR; p += 2 * Math.PI * f / SR; b[i] += ((p / Math.PI) % 2 - 1) * a * 0.3 * Math.min(1, t / 0.03) * Math.exp(-t / 1.2); } } }
  return reverb(filt(b, 'lp', (t) => 2400 * Math.exp(-t / 0.6) + 300), 0.45, 1.5, 2.2); }

// ---------- part 2 ----------
// cloth ripped away: a short torn-noise burst with a swish
function rip() { const b = buf(0.7), r = mulberry(201); const nz = filt(noise(b.length, r), 'bp', (t) => 2500 - 1500 * t, 1.2); for (let i = 0; i < b.length; i++) { const t = i / SR; const g = t < 0.25 ? (0.6 + 0.4 * Math.sin(t * 380)) * Math.min(1, t / 0.01) : Math.exp(-(t - 0.25) / 0.06); b[i] = nz[i] * g; } add(b, whoosh(0.4, 500, 2200, 202), 0.05, 0.5); return b; }
// the golden eye: a soft wet click and a tiny shimmer
function blink() { const b = buf(0.9), r = mulberry(211); const c = filt(noise(Math.round(0.02 * SR), r), 'bp', 1400, 3); add(b, c.map((v, i) => v * Math.exp(-i / (0.004 * SR))), 0, 1); add(b, c.map((v, i) => v * Math.exp(-i / (0.004 * SR))), 0.09, 0.7); add(b, sparkle(0.8, 5, 212, 3500, 7000), 0.05, 0.35); return reverb(b, 0.25, 0.8, 0.6); }
// a portal opening: rising swirl of noise and a golden chord
function portal(dur = 2.4, seed = 221) { const b = buf(dur + 0.8), r = mulberry(seed); const sw = filt(noise(Math.ceil(dur * SR), r), 'bp', (t) => 300 + 2600 * Math.pow(t / dur, 1.5), 2); for (let i = 0; i < sw.length; i++) { const u = i / sw.length; b[i] += sw[i] * Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.8; }
  for (const m of [62, 69, 74, 78]) { let p = 0; const f = midi(m); for (let i = 0; i < dur * SR; i++) { const t = i / SR; p += 2 * Math.PI * f * (1 + 0.004 * Math.sin(t * 6)) / SR; b[i] += Math.sin(p) * 0.12 * Math.min(1, t / 0.8) * Math.min(1, (dur - t) / 0.6); } }
  add(b, sparkle(dur, 12, seed + 1, 2500, 7000), 0.3, 0.4); return reverb(b, 0.45, 1.4, 1.6); }
// many boots marching
function march(dur = 6, bpm = 128) { const b = buf(dur), r = mulberry(231); const step = 60 / bpm; for (let t = 0.05, k = 0; t < dur - 0.3; t += step, k++) { for (let v = 0; v < 6; v++) add(b, thud(0.18, 70 + r() * 30, 232 + k * 7 + v), t + r() * 0.03, 0.25 * Math.min(1, t / 1.2)); const cl = filt(noise(Math.round(0.03 * SR), r), 'hp', 3000); add(b, cl.map((x, i) => x * Math.exp(-i / (0.006 * SR))), t + 0.01, 0.15); }
  return reverb(b, 0.4, 1.5, 1.4); }
// the quake: long low rumble with crumbling
function quake(dur = 7) { const b = buf(dur), r = mulberry(241); const lo = filt(filt(noise(b.length, r), 'lp', 90), 'lp', 140); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = lo[i] * 6 * Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 1.5) * (0.8 + 0.2 * Math.sin(t * 7)); }
  for (let k = 0; k < 40; k++) { const t = 0.3 + r() * (dur - 1); const c = filt(noise(Math.round(0.05 * SR), r), 'bp', 600 + r() * 1500, 1.5); add(b, c.map((x, i) => x * Math.exp(-i / (0.01 * SR))), t, 0.25); } return reverb(b, 0.35, 1.6, 1.5); }
// skin cracking: crackles that build, with a glowing hum
function cracking(dur = 3) { const b = buf(dur + 0.6), r = mulberry(251); for (let k = 0; k < 70; k++) { const u = Math.pow(r(), 0.6), t = u * dur; const c = filt(noise(Math.round(0.012 * SR), r), 'hp', 1800 + r() * 3000); add(b, c.map((x, i) => x * Math.exp(-i / (0.002 * SR))), t, 0.3 + 0.7 * u); }
  let p = 0; for (let i = 0; i < dur * SR; i++) { const t = i / SR; p += 2 * Math.PI * (90 + 40 * t / dur) / SR; b[i] += Math.sin(p) * 0.2 * (t / dur); } return reverb(b, 0.3, 1.0, 1.0); }
// six wings unfolding: heavy whooshes and leathery flaps
function wings() { const b = buf(3.4), r = mulberry(261); for (let k = 0; k < 3; k++) { add(b, whoosh(0.9, 150, 900, 262 + k), k * 0.45, 0.9); const fl = filt(noise(Math.round(0.08 * SR), r), 'bp', 400, 1); add(b, fl.map((x, i) => x * Math.exp(-i / (0.02 * SR))), k * 0.45 + 0.55, 0.9); }
  add(b, thud(0.5, 45, 263), 1.4, 0.6); return reverb(b, 0.45, 1.6, 1.8); }
// a breathy whisper shimmer under "little brother"
function hush(dur = 2.6) { const b = buf(dur + 1), r = mulberry(271); const n = filt(noise(Math.ceil(dur * SR), r), 'bp', 5200, 1.5); for (let i = 0; i < n.length; i++) { const t = i / SR; b[i] = n[i] * Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 0.8) * 0.5; } add(b, sparkle(dur, 8, 272, 4000, 9000), 0.2, 0.3); return reverb(b, 0.6, 1.8, 1.8); }

// ---------- episode 11 ----------
function rain(dur = 5) { const b = buf(dur), r = mulberry(301); const n = filt(filt(noise(b.length, r), 'hp', 1100), 'lp', 7500); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = n[i] * 0.5 * Math.min(1, t / 0.6, (dur - t) / 0.8); }
  for (let k = 0; k < 260; k++) ping(b, r() * (dur - 0.3), 1800 + r() * 3500, 0.05 + r() * 0.08, 0.012); return b; }
function hit() { const b = buf(1.4), r = mulberry(311); add(b, thud(0.45, 120, 312), 0, 0.8); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += 2 * Math.PI * (520 + 380 * Math.exp(-t * 5)) / SR; b[i] += Math.sin(p) * 0.35 * Math.exp(-t * 3.2) * Math.min(1, t / 0.01); }
  add(b, sparkle(1.2, 8, 313, 3000, 7000), 0.02, 0.4); return reverb(b, 0.4, 1.1, 1.2); }
function shatter() { const b = buf(2.4), r = mulberry(321); const n = filt(noise(Math.round(0.9 * SR), r), 'hp', 2400); for (let i = 0; i < n.length; i++) b[i] += n[i] * Math.exp(-i / SR * 6) * 0.8;
  add(b, thud(0.4, 70, 322), 0, 0.7); for (let k = 0; k < 90; k++) ping(b, Math.pow(r(), 1.8) * 1.4, 2200 + r() * 7000, 0.1 + r() * 0.25, 0.03 + r() * 0.08); return reverb(b, 0.45, 1.2, 1.4); }
function cheer(dur = 8) { const b = crowd(dur, 44, (t) => Math.min(1, t / 0.8) * Math.min(1, (dur - t) / 1.2), 331, () => 1300); const r = mulberry(332); for (let k = 0; k < 220; k++) clap(b, 0.4 + r() * (dur - 1.6), 0.25 + r() * 0.3, r); return b; }
save('rain', rain(5));
save('hit', hit());
save('shatter', shatter());
save('cheer', cheer(8));

// ---------- episode 12 ----------
function ring(dur = 3.4) { const b = buf(dur); for (let k = 0; k * 1.1 < dur - 0.2; k++) { const t0 = k * 1.1; for (let i = 0; i < 0.75 * SR; i++) { const t = i / SR, j = Math.round((t0 + t) * SR); if (j >= b.length) break;
  const on = Math.sin(2 * Math.PI * 22 * t) > -0.2 ? 1 : 0.25; b[j] += (Math.sin(2 * Math.PI * 1320 * t) * 0.5 + Math.sin(2 * Math.PI * 1760 * t) * 0.35) * on * Math.min(1, t / 0.01, (0.75 - t) / 0.03); } }
  const r = mulberry(401); const buzz = filt(noise(b.length, r), 'lp', 180); for (let i = 0; i < b.length; i++) b[i] += buzz[i] * 0.6 * (Math.sin(2 * Math.PI * (i / SR) / 1.1 * Math.PI) > 0 ? 1 : 0); return b; }
function poofs(dur = 1.6, n = 30, seed = 411) { const b = buf(dur + 0.8), r = mulberry(seed); for (let k = 0; k < n; k++) { const t0 = r() * dur * 0.7, len = 0.25 + r() * 0.2; const nz = filt(noise(Math.round(len * SR), r), 'bp', 500 + r() * 900, 1.2);
  for (let i = 0; i < nz.length; i++) { const t = i / SR; const j = Math.round(t0 * SR) + i; if (j < b.length) b[j] += nz[i] * Math.min(1, t / 0.008) * Math.exp(-t * 11) * (0.5 + r() * 0.0); } } return reverb(b, 0.3, 1, 0.8); }
save('ring', ring(3.4));
save('poofs', poofs(1.4, 40, 411));
save('poof1', poofs(0.05, 2, 421));
