#!/usr/bin/env node
// QA gate for rendered beats: spec checks + beat-map exactness after AAC decode.
// Usage: node music-gen/qa.mjs   (needs out/*.m4a + .tmp/*.wav from render.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR } from './lib/dsp.mjs';
import { decode } from './analyze.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out'), TMP = process.env.BEATS_TMP || path.join(HERE, '.tmp');
const report = JSON.parse(fs.readFileSync(path.join(OUT, 'report.json'), 'utf8'));
function readWavMono(file) {
  const b = fs.readFileSync(file), n = (b.length - 44) / 8, m = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = (b.readFloatLE(44 + i * 8) + b.readFloatLE(48 + i * 8)) / 2;
  return m;
}
let fail = 0;
const rows = [];
for (const t of report) {
  const map = JSON.parse(fs.readFileSync(path.join(OUT, t.id + '.json'), 'utf8'));
  const dec = decode(path.join(OUT, t.id + '.m4a'));
  const decMono = new Float32Array(dec.n); for (let i = 0; i < dec.n; i++) decMono[i] = (dec.L[i] + dec.R[i]) / 2;
  const wav = readWavMono(path.join(TMP, t.id + '.wav'));
  // lag between decoded AAC and the master WAV (search +-2048 samples on a 3 s window after the intro)
  const s0 = Math.round(SR * 5), W = Math.round(SR * 3);
  let best = 0, bestC = -Infinity;
  for (let lag = -2048; lag <= 2048; lag++) {
    let c = 0; for (let i = s0; i < s0 + W; i += 2) c += wav[i] * (decMono[i + lag] || 0);
    if (c > bestC) { bestC = c; best = lag; }
  }
  // loop seam on the master: jump across the seam vs typical step size
  let typ = 0; for (let i = 1; i < wav.length; i++) typ = Math.max(typ, Math.abs(wav[i] - wav[i - 1]));
  const seam = Math.abs(wav[0] - wav[wav.length - 1]);
  const beatsOk = map.beats.length === map.bars * 4 && map.downbeats.length === map.bars && map.beats.every((b, k) => Math.abs(b - k * 60 / map.bpm) < 1e-3);
  const sectionsOk = map.sections[0].start === 0 && Math.abs(map.sections.at(-1).end - map.length) < 1e-3;
  const checks = {
    length: t.length >= 30 && t.length <= 45,
    wholeBars: Math.abs(dec.n / SR - map.length) < 0.03,
    lufs: Math.abs(t.m4a.lufs + 14) <= 0.5,
    noClip: t.m4a.samplePeak <= -1.0,
    size: t.m4a.bytes <= 660 * 1024,
    beatMap: beatsOk && sectionsOk,
    aacLag0: best === 0,
    seam: seam <= typ * 0.5,
  };
  const ok = Object.values(checks).every(Boolean);
  if (!ok) fail++;
  rows.push({ id: t.id, bpm: t.bpm, sec: t.length, lufs: t.m4a.lufs, peak: t.m4a.samplePeak, kB: Math.round(t.m4a.bytes / 1024), lag: best, seam: +(seam / typ).toFixed(3), fails: Object.entries(checks).filter(([, v]) => !v).map(([k]) => k).join(',') || '-' });
}
console.table(rows);
fs.writeFileSync(path.join(OUT, 'qa.json'), JSON.stringify(rows, null, 1) + '\n');
process.exit(fail ? 1 : 0);
