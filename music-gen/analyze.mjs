#!/usr/bin/env node
// Per-section loudness + spectral band balance for rendered tracks (decodes the M4A with ffmpeg).
// Usage: node music-gen/analyze.mjs [trackId ...]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, Bus, Biquad, lufs } from './lib/dsp.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
export function decode(file) {
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  const f = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), n = f.length / 2, b = new Bus(n);
  for (let i = 0; i < n; i++) { b.L[i] = f[2 * i]; b.R[i] = f[2 * i + 1]; }
  return b;
}
const BANDS = [['sub', 20, 60], ['low', 60, 250], ['lowmid', 250, 800], ['mid', 800, 2500], ['pres', 2500, 6000], ['air', 6000, 16000]];
function bandDb(b, s0, s1) {
  return BANDS.map(([name, lo, hi]) => {
    const h = new Biquad('hp', lo, 0.7), h2 = new Biquad('hp', lo, 0.7), l = new Biquad('lp', hi, 0.7), l2 = new Biquad('lp', hi, 0.7);
    let e = 0;
    for (let i = s0; i < s1; i++) { const x = l2.p(l.p(h2.p(h.p((b.L[i] + b.R[i]) / 2)))); e += x * x; }
    return [name, (10 * Math.log10(e / (s1 - s0) + 1e-12)).toFixed(1)];
  });
}
export function analyze(id) {
  const b = decode(path.join(OUT, id + '.m4a'));
  const map = JSON.parse(fs.readFileSync(path.join(OUT, id + '.json'), 'utf8'));
  const rows = [];
  for (const s of map.sections) {
    const s0 = Math.round(s.start * SR), s1 = Math.min(b.n, Math.round(s.end * SR));
    const sub = new Bus(s1 - s0); sub.L.set(b.L.subarray(s0, s1)); sub.R.set(b.R.subarray(s0, s1));
    rows.push({ section: s.name, lufs: +lufs(sub).toFixed(1), ...Object.fromEntries(bandDb(b, s0, s1)) });
  }
  // loop seam: sample jump between last and first sample
  const seam = Math.max(Math.abs(b.L[b.n - 1] - b.L[0]), Math.abs(b.R[b.n - 1] - b.R[0]));
  let pk = 0; for (let i = 0; i < b.n; i++) pk = Math.max(pk, Math.abs(b.L[i]), Math.abs(b.R[i]));
  return { id, rows, peakDb: +(20 * Math.log10(pk)).toFixed(2), seamJump: +seam.toFixed(4), decodedSec: +(b.n / SR).toFixed(3) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(OUT).filter((f) => f.endsWith('.m4a')).map((f) => f.slice(0, -4));
  for (const id of ids) { const a = analyze(id); console.log(a.id, 'peak', a.peakDb, 'dBFS seam', a.seamJump, 'dur', a.decodedSec); console.table(a.rows); }
}
