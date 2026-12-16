// Postique beats generator: plays the recorded CC0 one-shots in samples/cc0 (see samples/fetch.mjs for provenance).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, mtof } from './dsp.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples', 'cc0');
const cache = new Map();
export function sample(name) {
  if (!cache.has(name)) {
    const f = path.join(DIR, name + '.flac');
    if (!fs.existsSync(f)) throw new Error(`missing sample ${name}: run node music-gen/samples/fetch.mjs`);
    const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
    cache.set(name, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
  }
  return cache.get(name);
}
const herm = (x, p) => {
  const i = Math.floor(p), f = p - i, xm = x[i - 1] ?? x[i] ?? 0, x0 = x[i] ?? 0, x1 = x[i + 1] ?? 0, x2 = x[i + 2] ?? 0;
  const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
  return ((c3 * f + c2) * f + c1) * f + x0;
};
// one-shot: semitone shift by resampling, optional max length with a short fade, gain, optional low/high trim
export function shot(name, { semis = 0, gain = 1, maxDur = null, fade = 0.02 } = {}) {
  const x = sample(name), r = Math.pow(2, semis / 12);
  let n = Math.floor((x.length - 2) / r);
  if (maxDur) n = Math.min(n, Math.round(maxDur * SR));
  const o = new Float32Array(n), F = Math.round(fade * SR);
  for (let i = 0; i < n; i++) o[i] = herm(x, i * r) * gain * (maxDur && i > n - F ? (n - i) / F : 1);
  return o;
}
// layered stroke (e.g. dha = na + ghe)
export function layer(...parts) {
  const n = Math.max(...parts.map((p) => p.length)), o = new Float32Array(n);
  for (const p of parts) for (let i = 0; i < p.length; i++) o[i] += p[i];
  return o;
}
// sustained multi-sampled harmonium: nearest root, resampled; loops the sustain with a crossfade if the note is long
const HARM = [48, 51, 54, 57, 60, 63, 66, 69, 72];
export function harmonium(midi, { dur = 1, gain = 1, att = 0.05, rel = 0.12 } = {}) {
  const root = HARM.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
  const x = sample('harm_' + root), r = mtof(midi) / mtof(root);
  const n = Math.round((dur + rel * 4) * SR), o = new Float32Array(n);
  const L0 = Math.round(0.8 * SR), L1 = Math.round(4.2 * SR), XF = Math.round(0.25 * SR); // loop region in source samples
  let p = Math.round(0.3 * SR); // start inside the sustain (attack is shaped below)
  for (let i = 0; i < n; i++) {
    let v = herm(x, p);
    if (p > L1 - XF) { const w = (p - (L1 - XF)) / XF; v = v * (1 - w) + herm(x, p - (L1 - L0)) * w; }
    p += r; if (p >= L1) p -= L1 - L0;
    const t = i / SR, env = Math.min(1, t / att) * (t > dur ? Math.exp(-(t - dur) / rel) : 1);
    o[i] = v * env * gain;
  }
  return o;
}
