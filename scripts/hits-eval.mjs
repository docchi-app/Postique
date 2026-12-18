#!/usr/bin/env node
/*
 * B-050 dev harness: the phone's hit finder, run in Node on any audio file. Nothing is uploaded, nothing is written (unless you pass --out).
 *
 *   node scripts/hits-eval.mjs <file|dir> [more files or dirs] [--list] [--json] [--truth <dir>] [--out <file.json>]
 *
 *   <file|dir>   an audio file (anything ffmpeg reads: mp3, m4a, wav, flac, ogg) or a folder of them. Needs ffmpeg on the PATH.
 *   --list       print every hit: kind and time (s), e.g. d15.25 r14.97 ...   (r = roll, d = drop)
 *   --json       one JSON line per file instead of the table
 *   --truth dir  where the library maps live (default music/v1; the folder holds index.json). A file that is one of the library's tracks
 *                (matched by its file name) is scored against the hits in its map (B-048): drops within 1 beat, rolls within 33 ms.
 *
 * It runs the SAME code as the phone: src/music/analyse.ts (the feeder the Worker and the decodeAudioData fallback both use) is bundled with
 * esbuild and fed the file's PCM in 1 s chunks, so the beat, the envelope and hits.ts are exactly the app's. Only the first 240 s count
 * (MAX_ANALYSE_SECONDS). A song of your own is fine to run: the file is only read here, and nothing is committed.
 *
 * Reading the output:  conf = how sure the beat is (below 1.25 no hits are made); drops/rolls = counts; for a library track also
 *   drop P/R (precision / recall of the drops) and roll P/R (of the roll hits) against the committed map.
 */
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const val = (n) => {
  const i = args.indexOf('--' + n);
  return i < 0 ? undefined : args[i + 1];
};
const valued = new Set(['--truth', '--out']);
const inputs = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
if (!inputs.length) {
  console.error('usage: node scripts/hits-eval.mjs <file|dir> [--list] [--json] [--truth <dir>] [--out <file.json>]');
  process.exit(2);
}

/** The phone's analysis code, bundled for Node. */
async function loadAnalyse() {
  const out = join(mkdtempSync(join(tmpdir(), 'hits-eval-')), 'analyse.mjs');
  await build({ entryPoints: [join(root, 'src/music/analyse.ts')], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
  return import(pathToFileURL(out).href);
}

const AUDIO = /\.(mp3|m4a|aac|wav|flac|ogg|opus|webm|mp4)$/i;
const files = [];
for (const p of inputs) {
  const abs = resolve(p);
  if (!existsSync(abs)) {
    console.error(p + ' does not exist');
    process.exit(2);
  }
  if (statSync(abs).isDirectory()) {
    for (const f of readdirSync(abs).sort()) if (AUDIO.test(f)) files.push(join(abs, f));
  } else files.push(abs);
}
if (!files.length) {
  console.error('no audio files found');
  process.exit(2);
}

/** Mono PCM at 48 kHz, like the phone's (the feeder takes it at the song's own rate; 48 kHz here so no resampling step). */
function pcm(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], { maxBuffer: 1 << 30 });
  if (r.error || r.status !== 0) throw new Error('ffmpeg could not read ' + file + (r.stderr ? ': ' + String(r.stderr).trim() : ''));
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
}

/* ---------- truth: the library maps ---------- */

const truthDir = resolve(val('truth') || join(root, 'music/v1'));
const library = new Map();
if (existsSync(join(truthDir, 'index.json'))) {
  const idx = JSON.parse(readFileSync(join(truthDir, 'index.json'), 'utf8'));
  for (const t of idx.tracks) {
    const map = JSON.parse(readFileSync(join(truthDir, t.map), 'utf8'));
    library.set(t.file, { id: t.id, map });
  }
}

/** Precision / recall of `found` against `truth` (both lists of times); a pair is a match within `tol` seconds, each truth hit used once. */
function pr(found, truth, tol) {
  const used = new Set();
  let tp = 0;
  for (const f of found) {
    let best = -1;
    let bd = Infinity;
    truth.forEach((t, i) => {
      const d = Math.abs(t - f);
      if (!used.has(i) && d <= tol && d < bd) (best = i), (bd = d);
    });
    if (best >= 0) (used.add(best), tp++);
  }
  return { tp, precision: found.length ? tp / found.length : null, recall: truth.length ? tp / truth.length : null };
}
const pct = (x) => (x === null ? '  -' : String(Math.round(x * 100)).padStart(3) + '%');

/* ---------- run ---------- */

const A = await loadAnalyse();
const rows = [];
for (const file of files) {
  const x = pcm(file);
  const t0 = performance.now();
  const f = A.feeder(48000, x.length / 48000);
  for (let i = 0; i < x.length; i += 48000) f.push(x.subarray(i, i + 48000));
  let a;
  try {
    a = f.done();
  } catch (e) {
    rows.push({ file: basename(file), error: String(e?.message ?? e) });
    continue;
  }
  const ms = performance.now() - t0;
  const hits = a.hits;
  const row = {
    file: basename(file),
    seconds: +a.length.toFixed(1),
    bpm: +a.bpm.toFixed(1),
    conf: +a.conf.toFixed(2),
    drops: hits.filter((h) => h.kind === 'drop').length,
    rolls: hits.filter((h) => h.kind === 'roll').length,
    ms: Math.round(ms),
    hits,
  };
  const lib = library.get(basename(file));
  if (lib) {
    const beat = 60 / lib.map.bpm;
    const th = lib.map.hits ?? [];
    const times = (arr, k) => arr.filter((h) => h.kind === k).map((h) => h.t);
    row.track = lib.id;
    row.dropPR = pr(times(hits, 'drop'), times(th, 'drop'), beat);
    row.rollPR = pr(times(hits, 'roll'), times(th, 'roll'), 1 / 30);
    row.truth = { drops: times(th, 'drop').length, rolls: times(th, 'roll').length };
  }
  rows.push(row);
}

if (flag('json')) for (const r of rows) console.log(JSON.stringify(r));
else {
  for (const r of rows) {
    if (r.error) {
      console.log(`${r.file.padEnd(34)} ${r.error}`);
      continue;
    }
    let line = `${r.file.padEnd(34)} ${String(r.seconds).padStart(5)} s  ${String(r.bpm).padStart(6)} BPM  conf ${String(r.conf).padStart(4)}  drops ${r.drops}  rolls ${String(r.rolls).padStart(3)}  ${String(r.ms).padStart(4)} ms`;
    if (r.dropPR) {
      line += `  | vs map: drops ${r.dropPR.tp}/${r.truth.drops} P ${pct(r.dropPR.precision)} R ${pct(r.dropPR.recall)}  rolls P ${pct(r.rollPR.precision)} R ${pct(r.rollPR.recall)}`;
    }
    console.log(line);
    if (flag('list')) console.log('  ' + (r.hits.map((h) => h.kind[0] + h.t.toFixed(2)).join(' ') || '(no hits: the cuts follow the beat grid)'));
  }
}
if (val('out')) writeFileSync(resolve(val('out')), JSON.stringify(rows, null, 1) + '\n');
