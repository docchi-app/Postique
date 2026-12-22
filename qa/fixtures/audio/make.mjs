#!/usr/bin/env node
/*
 * Audio fixtures for the music QA (W3b). No commercial songs, ever: everything here is synthesised, or one of our own Postique beats
 * (music/v1, CC0) transcoded. Written to FIXTURES (default <tmp>/postique-audio-fixtures), reused when already there.
 *
 *   click-120.wav click-128.wav   44.1 kHz stereo, 36 s: a quiet 220 Hz tone and a 3 ms click on every beat; the first beat at 0.137 s
 *                                 (same song as the S2 spike), plus .mp3 / .m4a of both
 *   drift.wav                     40 s, a kick + hat groove whose tempo drifts +-3 % (sine over the song, mean 110 BPM); drift.json = beat times
 *   long-4min.wav                 4 min, 44.1 kHz stereo (40 MB): a groove at 100 BPM (memory check)
 *   long-6min.mp3                 6 min at 124 BPM (a synthetic kick + hat groove, 64 kbit/s mono, ~3 MB), made on first use by longSong(): the beat-marks QA's long-song case
 *   short-6s.wav                  6 s of the click track (too short)
 *   not-audio.mp3                 a PNG renamed .mp3 (the decode error)
 *   big.mp3                       70 MB of an MP3 header + zeros (the big error; only the size matters)
 *   s3/<id>.wav / .mp3 / .json    the eight Postique beats of music/v1 as WAV and MP3 128k, with their beat maps
 *
 * Usage: import { fixtures } from './make.mjs'; const dir = fixtures();  or  node qa/fixtures/audio/make.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..', '..');
export const RATE = 44100;

export function wav(pcmL, pcmR, rate = RATE) {
  const n = pcmL.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  const q = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i++) { buf.writeInt16LE(q(pcmL[i]), 44 + i * 4); buf.writeInt16LE(q(pcmR[i]), 46 + i * 4); }
  return buf;
}

export function clickTrack(bpm, seconds = 36, phase = 0.137) {
  const n = Math.round(seconds * RATE);
  const pcm = new Float32Array(n);
  for (let i = 0; i < n; i++) pcm[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / RATE);
  const beat = 60 / bpm;
  const len = Math.round(0.003 * RATE);
  for (let k = 0; phase + k * beat < seconds - 0.1; k++) {
    const s0 = Math.round((phase + k * beat) * RATE);
    for (let j = 0; j < len && s0 + j < n; j++) pcm[s0 + j] += 0.7 * Math.sin((2 * Math.PI * 2000 * j) / RATE) * Math.exp(-j / (0.001 * RATE));
  }
  return pcm;
}

/** A kick (sine sweep) on every beat, a louder one on the bar, a hat on the off-beats. `beatAt(i)` gives the time of beat i. */
export function groove(seconds, beatAt) {
  const n = Math.round(seconds * RATE);
  const pcm = new Float32Array(n);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  for (let i = 0; beatAt(i) < seconds - 0.3; i++) {
    const t0 = beatAt(i);
    const s0 = Math.round(t0 * RATE);
    const amp = i % 4 === 0 ? 0.9 : 0.55;
    const kl = Math.round(0.22 * RATE);
    let ph = 0;
    for (let j = 0; j < kl && s0 + j < n; j++) {
      const t = j / RATE;
      ph += (2 * Math.PI * (45 + 90 * Math.exp(-t * 28))) / RATE;
      pcm[s0 + j] += amp * Math.sin(ph) * Math.exp(-t * 11);
    }
    const hs = Math.round((t0 + (beatAt(i + 1) - t0) / 2) * RATE);
    for (let j = 0; j < Math.round(0.04 * RATE) && hs + j < n; j++) pcm[hs + j] += 0.18 * rnd() * Math.exp(-j / (0.008 * RATE));
  }
  return pcm;
}

const run = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);

export function fixtures(dir = process.env.FIXTURES || path.join(os.tmpdir(), 'postique-audio-fixtures')) {
  const ready = path.join(dir, '.ready-v1');
  if (fs.existsSync(ready)) return dir;
  fs.mkdirSync(path.join(dir, 's3'), { recursive: true });
  for (const bpm of [120, 128]) {
    const p = clickTrack(bpm);
    fs.writeFileSync(path.join(dir, `click-${bpm}.wav`), wav(p, p));
    run('-i', path.join(dir, `click-${bpm}.wav`), '-c:a', 'libmp3lame', '-b:a', '128k', path.join(dir, `click-${bpm}.mp3`));
    run('-i', path.join(dir, `click-${bpm}.wav`), '-c:a', 'aac', '-b:a', '128k', path.join(dir, `click-${bpm}.m4a`));
  }
  const p6 = clickTrack(120, 6);
  fs.writeFileSync(path.join(dir, 'short-6s.wav'), wav(p6, p6));
  // Tempo drift: instantaneous tempo = 110 * (1 + 0.03 sin(2 pi t / 40)); beat times by numeric integration.
  const beats = [];
  let t = 0.2;
  while (t < 40) { beats.push(t); t += 60 / (110 * (1 + 0.03 * Math.sin((2 * Math.PI * t) / 40))); }
  const at = (i) => beats[i] ?? beats[beats.length - 1] + (i - beats.length + 1) * 0.5;
  const d = groove(40, at);
  fs.writeFileSync(path.join(dir, 'drift.wav'), wav(d, d));
  fs.writeFileSync(path.join(dir, 'drift.json'), JSON.stringify({ beats }));
  const long = groove(240, (i) => 0.3 + i * 0.6);
  fs.writeFileSync(path.join(dir, 'long-4min.wav'), wav(long, long));
  // A PNG (8-byte signature + junk) named .mp3.
  fs.writeFileSync(path.join(dir, 'not-audio.mp3'), Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(4000, 7)]));
  // 70 MB: a valid-looking MP3 frame header, then zeros. addMine rejects on size before it reads further.
  const big = Buffer.alloc(70 * 1024 * 1024);
  Buffer.from([0xff, 0xfb, 0x90, 0x64]).copy(big);
  fs.writeFileSync(path.join(dir, 'big.mp3'), big);
  const idx = JSON.parse(fs.readFileSync(path.join(root, 'music/v1/index.json'), 'utf8'));
  for (const tr of idx.tracks) {
    const src = path.join(root, 'music/v1', tr.file);
    run('-i', src, '-ar', '44100', '-ac', '2', path.join(dir, 's3', `${tr.id}.wav`));
    run('-i', src, '-c:a', 'libmp3lame', '-b:a', '128k', path.join(dir, 's3', `${tr.id}.mp3`));
    fs.copyFileSync(path.join(root, 'music/v1', tr.map), path.join(dir, 's3', `${tr.id}.json`));
  }
  fs.writeFileSync(ready, '1');
  return dir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(fixtures());

/** A synthetic 6-minute groove (124 BPM, nothing copyrighted) as a small MP3, generated into `dir` on first use (not in the repo): ~745 beats, ~186 bars. */
export function longSong(dir = fixtures()) {
  const mp3 = path.join(dir, 'long-6min.mp3');
  if (fs.existsSync(mp3)) return mp3;
  const g = groove(360, (i) => 0.3 + (i * 60) / 124);
  const w = path.join(dir, 'long-6min.wav');
  fs.writeFileSync(w, wav(g, g));
  run('-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', mp3);
  fs.rmSync(w);
  return mp3;
}
