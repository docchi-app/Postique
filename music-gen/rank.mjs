#!/usr/bin/env node
// Rank tracks against the EDM references (the owner's quality bar). Decodes each M4A and measures:
//  - flux: mean positive spectral flux per second (how much moves: hits, fills, chops), relative to the EDM mean
//  - bandDist: RMS distance (dB) of the drop's 6-band profile from the EDM drops' mean profile
//  - lowBars: share of bars more than 3 LU under the loudest bar (dead spots in the energy curve)
// score = z(flux) - z(bandDist) - z(lowBars). Usage: node music-gen/rank.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, Bus, Biquad, lufs } from './lib/dsp.mjs';
import { decode } from './analyze.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
const REF = ['edm-neon-drop', 'edm-baraat-trap'];
const BANDS = [[20, 60], [60, 250], [250, 800], [800, 2500], [2500, 6000], [6000, 16000]];
const ids = JSON.parse(fs.readFileSync(path.join(OUT, 'report.json'), 'utf8')).map((r) => r.id);
const sub = (b, s0, s1) => { const o = new Bus(s1 - s0); o.L.set(b.L.subarray(s0, s1)); o.R.set(b.R.subarray(s0, s1)); return o; };
function measure(id) {
  const b = decode(path.join(OUT, id + '.m4a')), map = JSON.parse(fs.readFileSync(path.join(OUT, id + '.json'), 'utf8'));
  const mono = new Float32Array(b.n); for (let i = 0; i < b.n; i++) mono[i] = (b.L[i] + b.R[i]) / 2;
  // spectral flux via 8 bandpass envelopes (cheap filterbank), 10 ms hops
  const fb = [100, 200, 400, 800, 1600, 3200, 6400, 12000].map((f) => new Biquad('bp', f, 1.2));
  const hop = Math.round(SR * 0.01), env = fb.map(() => 0), prev = fb.map(() => 0); let flux = 0, frames = 0;
  const acc = fb.map(() => 0);
  for (let i = 0; i < b.n; i++) {
    for (let k = 0; k < fb.length; k++) { const y = fb[k].p(mono[i]); acc[k] += y * y; }
    if ((i + 1) % hop === 0) {
      for (let k = 0; k < fb.length; k++) { env[k] = Math.log10(acc[k] / hop + 1e-10); flux += Math.max(0, env[k] - prev[k]); prev[k] = env[k]; acc[k] = 0; }
      frames++;
    }
  }
  const drop = map.sections.find((s) => s.kind === 'drop');
  const d0 = Math.round(drop.start * SR), d1 = Math.round(drop.end * SR);
  const prof = BANDS.map(([lo, hi]) => { const h = new Biquad('hp', lo), l = new Biquad('lp', hi); let e = 0; for (let i = d0; i < d1; i++) { const y = l.p(h.p(mono[i])); e += y * y; } return 10 * Math.log10(e / (d1 - d0) + 1e-12); });
  const tot = 10 * Math.log10(prof.reduce((a, v) => a + 10 ** (v / 10), 0)); // normalise profile to total power
  const barLen = 240 / map.bpm, bars = [];
  for (let k = 0; k < map.bars; k++) bars.push(lufs(sub(b, Math.round(k * barLen * SR), Math.round((k + 1) * barLen * SR))));
  const mx = Math.max(...bars.filter(Number.isFinite));
  return { id, flux: flux / frames, prof: prof.map((v) => v - tot), lowBars: bars.filter((v) => !(v > mx - 3)).length / bars.length, drop: map.drop };
}
const M = Object.fromEntries(ids.map((id) => [id, measure(id)]));
const refProf = BANDS.map((_, k) => REF.reduce((a, id) => a + M[id].prof[k], 0) / REF.length);
const refFlux = REF.reduce((a, id) => a + M[id].flux, 0) / REF.length;
for (const m of Object.values(M)) { m.bandDist = Math.sqrt(m.prof.reduce((a, v, k) => a + (v - refProf[k]) ** 2, 0) / BANDS.length); m.fluxRel = m.flux / refFlux; }
const cand = Object.values(M).filter((m) => !REF.includes(m.id));
const z = (key) => { const v = cand.map((m) => m[key]), mu = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length) || 1; return (x) => (x - mu) / sd; };
const zf = z('fluxRel'), zb = z('bandDist'), zl = z('lowBars');
for (const m of cand) m.score = zf(m.fluxRel) - zb(m.bandDist) - zl(m.lowBars);
const rows = Object.values(M).map((m) => ({ id: m.id, ref: REF.includes(m.id) ? 'EDM ref' : '', drop_s: m.drop, fluxVsEDM: +m.fluxRel.toFixed(2), bandDist_dB: +m.bandDist.toFixed(2), lowBars: +(m.lowBars * 100).toFixed(0) + '%', score: m.score != null ? +m.score.toFixed(2) : '' }))
  .sort((a, b) => (b.score === '' ? 99 : b.score) - (a.score === '' ? 99 : a.score));
console.table(rows);
fs.writeFileSync(path.join(OUT, 'rank.json'), JSON.stringify(rows, null, 1) + '\n');
