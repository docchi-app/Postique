#!/usr/bin/env node
// Postique beats generator: render tracks -> WAV -> -14 LUFS master -> AAC/M4A + beat map JSON.
// Usage: node music-gen/render.mjs [trackId ...]   (no args = all tracks)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, Bus, reverb, delay, compress, pumpEnv, applyEnv, limit, filtBus, dbToGain, lufs, writeWav } from './lib/dsp.mjs';
import { Song } from './lib/song.mjs';
import { resetNoise } from './lib/inst.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const TMP = process.env.BEATS_TMP || path.join(HERE, '.tmp');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

export const TARGET_LUFS = -14;

// Standard bus mix: spec[bus] = {gain, rev, dly, pump, hp, lp, comp}
export function mixdown(song, spec, { rev = {}, dly = {}, pumpTimes = [], pump = {} } = {}) {
  const master = new Bus(song.n), revSend = new Bus(song.n), dlySend = new Bus(song.n);
  let pe = null;
  const dbg = process.env.BEATS_DEBUG ? {} : null;
  for (const [name, bus] of Object.entries(song.bus)) {
    const s = spec[name] ?? {};
    if (s.hp) filtBus(bus, 'hp', s.hp, 0.7);
    if (s.lp) filtBus(bus, 'lp', s.lp, 0.7);
    if (s.eq) for (const [type, f, q, g] of s.eq) filtBus(bus, type, f, q, g);
    if (s.comp) compress(bus, s.comp);
    if (s.pump && pumpTimes.length) { pe ??= pumpEnv(song.n, pumpTimes, pump); const d = s.pump; applyEnv(bus, pe.map((g) => 1 - d * (1 - g))); }
    if (s.rev) bus.mixInto(revSend, s.rev);
    if (s.dly) bus.mixInto(dlySend, s.dly);
    bus.mixInto(master, s.gain ?? 1);
    if (dbg) dbg[name] = busLevels(song, bus, s.gain ?? 1);
  }
  if (dbg) console.table(dbg);
  const rv = reverb(revSend, rev);
  if (rev.pump && pe) applyEnv(rv, pe.map((g) => 1 - rev.pump * (1 - g)));
  rv.mixInto(master, rev.gain ?? 1);
  if (dly.time) delay(dlySend, dly).mixInto(master, dly.gain ?? 1);
  return master;
}

function decodedPeakDb(file) {
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const f = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let pk = 0; for (let i = 0; i < f.length; i++) { const a = Math.abs(f[i]); if (a > pk) pk = a; }
  return +(20 * Math.log10(pk)).toFixed(2);
}
// per-section K-weighted level of a bus (debug)
function busLevels(song, bus, g) {
  const o = {};
  for (const sec of song.sections) {
    const s0 = Math.round(sec.start * song.barLen * SR), s1 = Math.round(sec.end * song.barLen * SR);
    const b = new Bus(s1 - s0); b.L.set(bus.L.subarray(s0, s1)); b.R.set(bus.R.subarray(s0, s1)); b.scale(g);
    const v = lufs(b); o[sec.name] = Number.isFinite(v) ? +v.toFixed(1) : null;
  }
  return o;
}
// integrated loudness + true peak via ffmpeg's BS.1770 meter (summary is on stderr)
function measure(file) {
  const res = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${file}" -af ebur128=peak=true:framelog=quiet -f null - 2>&1`], { encoding: 'utf8' });
  const I = +res.match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0];
  const tp = +res.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/g).pop().match(/-?[\d.]+|-inf/)[0];
  return { I, tp };
}

export async function renderTrack(def) {
  const t0 = Date.now();
  resetNoise(def.seed);
  const song = new Song({ bpm: def.bpm, sections: def.sections, seed: def.seed, tail: def.tail ?? 4, swing: def.swing ?? 0 });
  def.compose(song);
  let master = def.mix(song);
  // master: high-pass, wrap the tail onto the start so the loop is seamless, crop to whole bars
  filtBus(master, 'hp', 28, 0.7);
  const L = Math.round(song.length * SR);
  const out = new Bus(L);
  for (let i = 0; i < master.n; i++) { const j = i % L; out.L[j] += master.L[i]; out.R[j] += master.R[i]; }
  for (const [type, f, q, g] of def.masterEq ?? [['ls', 110, 0.7, -2], ['hs', 5500, 0.7, 2.5]]) filtBus(out, type, f, q, g);
  // glue
  compress(out, { thr: def.glueThr ?? -14, ratio: 2, att: 0.02, rel: 0.2, knee: 8 });
  // loudness: iterate gain + limiter until within 0.2 LU of target (BS.1770 via ffmpeg), then
  // encode AAC and check the DECODED peak; if the codec overshoots past -1 dBFS, lower the ceiling and redo.
  const wav = path.join(TMP, def.id + '.wav');
  const m4a = path.join(OUT, def.id + '.m4a');
  const kbps = Math.max(96, Math.min(128, Math.floor((590 * 1024 * 8) / song.length / 1000)));
  let gainDb = TARGET_LUFS - lufs(out), ceil = -2.0, m, mm;
  for (let pass = 0; pass < 5; pass++) {
    for (let it = 0; it < 6; it++) {
      const final = new Bus(L); final.L.set(out.L); final.R.set(out.R); final.scale(dbToGain(gainDb));
      limit(final, { ceilDb: ceil, laMs: 5, relMs: 150 });
      writeWav(wav, final, fs);
      m = measure(wav);
      if (Math.abs(m.I - TARGET_LUFS) < 0.2) break;
      gainDb += TARGET_LUFS - m.I;
    }
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', kbps + 'k', '-ar', '44100', '-movflags', '+faststart',
      '-metadata', `title=${def.title}`, '-metadata', 'artist=Postique beats', '-metadata', 'comment=Generated by music-gen (synthesized, no samples)', m4a]);
    mm = measure(m4a);
    mm.peak = decodedPeakDb(m4a);
    if (mm.peak <= -1.0 && mm.tp <= -0.5) break;
    ceil = Math.max(-4.5, ceil - Math.max(0.5, mm.peak + 1.2));
  }
  const map = { id: def.id, title: def.title, vibe: def.vibe, key: def.key, ...song.beatMap() };
  fs.writeFileSync(path.join(OUT, def.id + '.json'), JSON.stringify(map) + '\n');
  const info = { id: def.id, title: def.title, vibe: def.vibe, bpm: def.bpm, key: def.key, bars: song.bars, length: +song.length.toFixed(2),
    wav: { lufs: m.I, truePeak: m.tp }, m4a: { lufs: mm.I, truePeak: mm.tp, samplePeak: mm.peak, kbps, bytes: fs.statSync(m4a).size }, ceil, renderMs: Date.now() - t0 };
  console.log(JSON.stringify(info));
  return info;
}

async function main() {
  const dir = path.join(HERE, 'tracks');
  const ids = process.argv.slice(2);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort();
  const infos = [];
  for (const f of files) {
    const def = (await import(path.join(dir, f))).default;
    if (ids.length && !ids.includes(def.id)) continue;
    infos.push(await renderTrack(def));
  }
  if (!ids.length) fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(infos, null, 1) + '\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
