#!/usr/bin/env node
/*
 * B-050 review fix: renders the two fixtures the first roll rule got wrong, from nothing (a tiny synth, owned audio, no samples), then encodes them
 * with ffmpeg (small AAC):
 *   neg-riser-hats.m4a    trap 140 BPM, steady 16th hats all the way, a white-noise riser (gain 0.25) over the 2 bars before a chorus that only lifts a
 *                         little: no roll (the swell of a riser is not a roll), no drop.
 *   fill-over-hats.m4a    118 BPM, steady 16th hats, a 2-beat 32nd snare fill ending at a hard bass drop: the roll is the fill, it starts within 1 beat of it
 *                         (not 2 bars back, where the hats start).
 *   node qa/fixtures/hits/gen-riser.mjs [outDir]      (needs ffmpeg; the committed files are what this printed)
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100;
const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2] ?? here;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A mono buffer with the voices of a small kit mixed in at times (seconds). */
function Mix(seconds, seed) {
  const x = new Float32Array(Math.ceil(seconds * SR));
  const r = rng(seed);
  const add = (t, fn, len) => {
    const i0 = Math.round(t * SR);
    for (let i = 0; i < len * SR && i0 + i < x.length; i++) x[i0 + i] += fn(i / SR);
  };
  return {
    x,
    kick: (t, g = 0.9) => add(t, (s) => g * Math.sin(2 * Math.PI * (45 * s + (75 * (1 - Math.exp(-s * 30))) / 30)) * Math.exp(-s * 12), 0.3),
    snare: (t, g = 0.5, len = 0.14) => add(t, (s) => g * ((r() * 2 - 1) * 0.8 + 0.4 * Math.sin(2 * Math.PI * 190 * s)) * Math.exp(-s * (len < 0.1 ? 60 : 24)), len),
    hat: (t, g = 0.25) => {
      let p = 0;
      add(t, (s) => {
        const n = r() * 2 - 1;
        const v = n - p; // a one-pole highpass of white noise
        p = n;
        return g * v * Math.exp(-s * 90);
      }, 0.05);
    },
    bass: (t, len, g) => add(t, (s) => g * Math.sin(2 * Math.PI * 46 * s) * Math.min(1, s * 80) * Math.min(1, (len - s) * 40 + 1), len),
    noiseRise: (t0, t1, gmax) => add(t0, (s) => gmax * (s / (t1 - t0)) * (r() * 2 - 1), t1 - t0),
    r,
  };
}

function wav(x) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0.95 ? 0.95 / peak : 1;
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] * g)) * 32767), 44 + 2 * i);
  return b;
}

const tmp = mkdtempSync(join(tmpdir(), 'gen-riser-'));
function encode(x, name) {
  const w = join(tmp, name + '.wav');
  writeFileSync(w, wav(x));
  const o = join(outDir, name + '.m4a');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', w, '-c:a', 'aac', '-b:a', '48k', '-ac', '1', o]);
  if (r.status !== 0) throw new Error(String(r.stderr));
  console.log('wrote', o);
}

// 1. riser over steady hats: 140 BPM, 20 bars; bars 0-7 verse, 8-19 chorus (a little more bass and a clap on 2 and 4), riser in bars 6-7.
// (RISER_VARIANTS=1 also writes riser-<bpm>-<gain>-<seed> for a robustness look; not committed.)
const riser = (bpm, gain, seed, name) => {
  const beat = 60 / bpm;
  const bar = 4 * beat;
  const m = Mix(20 * bar + 0.5, seed);
  for (let b = 0; b < 20; b++) {
    const chorus = b >= 8;
    for (let k = 0; k < 16; k++) m.hat(b * bar + (k * beat) / 4, (k % 4 === 0 ? 0.3 : 0.2) * (0.85 + 0.3 * m.r()));
    m.kick(b * bar);
    m.kick(b * bar + 2.5 * beat, 0.8);
    m.snare(b * bar + 2 * beat, 0.5);
    if (chorus) {
      m.snare(b * bar + beat, 0.3);
      m.snare(b * bar + 3 * beat, 0.3);
    }
    m.bass(b * bar, bar, chorus ? 0.5 : 0.4);
  }
  m.noiseRise(6 * bar, 8 * bar, gain);
  encode(m.x, name);
};
riser(140, 0.25, 11, 'neg-riser-hats');
if (process.env.RISER_VARIANTS) for (const [bpm, gain, seed] of [[128, 0.25, 3], [150, 0.25, 4], [140, 0.4, 5], [140, 0.15, 6], [100, 0.3, 7], [160, 0.25, 8]]) riser(bpm, gain, seed, `riser-${bpm}-${gain}-${seed}`);

// 2. a 2-beat 32nd fill over 16th hats into a hard drop: 118 BPM, 16 bars, the drop at bar 8 (bass 0.25 -> 0.9, kicks on every beat).
{
  const bpm = 118;
  const beat = 60 / bpm;
  const bar = 4 * beat;
  const m = Mix(16 * bar + 0.5, 23);
  for (let b = 0; b < 16; b++) {
    const drop = b >= 8;
    for (let k = 0; k < 16; k++) {
      const t = b * bar + (k * beat) / 4;
      if (b === 7 && k >= 8) continue; // the fill takes over the last 2 beats of bar 7
      m.hat(t, (k % 4 === 0 ? 0.3 : 0.2) * (0.85 + 0.3 * m.r()));
    }
    if (drop) for (let q = 0; q < 4; q++) m.kick(b * bar + q * beat);
    else {
      m.kick(b * bar);
      m.kick(b * bar + 2 * beat, 0.8);
    }
    m.snare(b * bar + 2 * beat, drop ? 0.6 : 0.45);
    if (b !== 7) m.bass(b * bar, bar, drop ? 0.9 : 0.25);
    else m.bass(b * bar, 2 * beat, 0.25);
  }
  // the fill: 32nd notes (16 over 2 beats) on a short snare, rising in level
  const f0 = 7 * bar + 2 * beat;
  for (let k = 0; k < 16; k++) m.snare(f0 + (k * beat) / 4 / 2, 0.25 + 0.3 * (k / 15), 0.07);
  encode(m.x, 'fill-over-hats');
}
