#!/usr/bin/env node
/*
 * B-050 (hits found automatically), the detector part, no browser: src/music/analyse.ts (the feeder the Worker and the decodeAudioData fallback share,
 * so detect.ts + hits.ts exactly as the phone runs them) is bundled with esbuild and fed ffmpeg PCM, as scripts/hits-eval.mjs does. Needs ffmpeg.
 *
 *   node qa/hits-detect.mjs
 *
 * AC2  matched roll hits (B-048 truth) are within 33 ms, median error <= 15 ms; the drop hit is within 1 beat.
 * AC3  drops: Baraat Trap 13.24, Neon Drop 15.25, Festive Kirtan 2.15 and 27.86 and Dhol Bounce 3.87 and 27.10 are found within 1 beat; nothing else is
 *      called a drop on any of the 8 tracks. (Baraat's drop2 at 26.50 and the lo-fi tracks' second drops are a change of content or of a few dB, not a
 *      step in level: no energy detector can find them. Reported as "not found" below, as is the rest.)
 * AC4  rolls: recall of the B-048 roll hits >= 50 % on Baraat Trap, Neon Drop and Dhol Bounce; a roll only ever ends within 1 beat before a drop.
 * AC5  below MIN_CONF the answer is [] (also checked on a beatless pad clip).
 * AC9b the negatives (qa/fixtures/hits/neg-*.m4a, rendered by our own generator, owned audio): steady trap hats, half-time, humanised dhol fills,
 *      pop chorus lift, no drop at all, a fade-in, a beatless pad: 0 drops and 0 rolls. neg-fill-lift (a fill straight into a level lift) must find the lift.
 * AC11 a 300 s song: no hit after 240 s.
 * Prints the table of every track (drops / rolls vs the B-048 maps) so the report can quote it.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'hits-detect-'));
const out = join(tmp, 'm.mjs');
await build({
  stdin: { contents: `export * from './src/music/analyse'; export * from './src/music/hits'; export * from './src/music/detect';`, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const M = await import(pathToFileURL(out).href);

const problems = [];
const check = (ok, msg) => {
  if (!ok) {
    problems.push(msg);
    console.log('  FAIL ' + msg);
  }
};
const pcm = (file, rate = 48000) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(rate), '-'], { maxBuffer: 1 << 30 });
  assert.equal(r.status, 0, 'ffmpeg: ' + r.stderr);
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
};
const analyse = (x, rate = 48000) => {
  const f = M.feeder(rate, x.length / rate);
  for (let i = 0; i < x.length; i += rate) f.push(x.subarray(i, i + rate));
  return f.done();
};
const median = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

// D-089 (transitions core): a fast fill into the END of the song is a roll (synthetic envelope, no drop anywhere). A steady groove to the end is not.
{
  const { HOP, RATE } = M;
  const T = 20;
  const n = Math.floor((T * RATE) / HOP);
  const make = (fill) => {
    const hi = new Float32Array(n);
    const low = new Float32Array(n).fill(0.5);
    const hit = (t) => { const k = Math.round((t * RATE) / HOP); if (k > 1 && k < n - 1) hi[k] = 1; };
    for (let t = 0.25; t < T; t += 0.25) if (!fill || t < T - 1.0) hit(t);
    if (fill) for (let t = T - 1.0; t < T - 0.03; t += 0.0625) hit(t);
    return { e: new Float32Array(n), low, hi, n };
  };
  const beats = Array.from({ length: Math.floor(T / 0.5) }, (_, i) => i * 0.5);
  const d = { bpm: 120, beats, down: 0, conf: 3 };
  const withFill = M.findHits(make(true), d);
  check(withFill.length >= 4 && withFill.every((h) => h.kind === 'roll') && withFill[0].t > T - 2.2, `end fill: ${withFill.length} roll hits in the last 2 s (${withFill.map((h) => h.t.toFixed(2)).join(' ')})`);
  check(M.findHits(make(false), d).length === 0, 'end fill: a steady groove to the end is no roll');
  // A fill in the MIDDLE of the song (a section can end on it): found as `fill` hits, never as rolls; none without a fill.
  const mid = (fillAt) => {
    const e = make(false);
    if (fillAt) for (let t = fillAt - 1.0; t < fillAt - 0.03; t += 0.0625) { const k = Math.round((t * RATE) / HOP); for (let j = -4; j <= 0; j++) e.hi[k + j] = 0; }
    if (fillAt) for (let t = fillAt - 1.0; t < fillAt - 0.03; t += 0.0625) e.hi[Math.round((t * RATE) / HOP)] = 1;
    return e;
  };
  const mf = M.findHits(mid(10), d);
  check(mf.length >= 5 && mf.every((h) => h.kind === 'fill' && h.t > 8.7 && h.t < 10), `mid-song fill: ${mf.length} fill hits (${mf.map((h) => h.kind + h.t.toFixed(2)).join(' ')})`);
  check(M.findHits(mid(0), d).length === 0, 'mid-song: no fill, no hits');
}

const dir = join(root, 'music/v1');
const idx = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const lib = Object.fromEntries(idx.tracks.map((t) => [t.id, { t, map: JSON.parse(readFileSync(join(dir, t.map), 'utf8')), file: join(dir, t.file) }]));

/** The drops each track must give (B-048 truth, the ones that are a step in level). */
const MUST = {
  'edm-baraat-trap': [13.24],
  'edm-neon-drop': [15.25],
  'festive-kirtan-rush': [2.15, 27.86],
  'punjabi-dhol-bounce': [3.87, 27.1],
};
const ROLL_TRACKS = ['edm-baraat-trap', 'edm-neon-drop', 'punjabi-dhol-bounce'];

console.log('--- the 8 Postique beats vs the B-048 hits');
const errs = [];
for (const [id, { map, file }] of Object.entries(lib)) {
  const a = analyse(pcm(file));
  const beat = 60 / map.bpm;
  const th = map.hits ?? [];
  const drops = a.hits.filter((h) => h.kind === 'drop');
  const rolls = a.hits.filter((h) => h.kind === 'roll');
  const tDrops = th.filter((h) => h.kind === 'drop').map((h) => h.t);
  const tRolls = th.filter((h) => h.kind === 'roll').map((h) => h.t);
  const found = tDrops.filter((t) => drops.some((d) => Math.abs(d.t - t) <= beat));
  const extra = drops.filter((d) => !tDrops.some((t) => Math.abs(d.t - t) <= beat));
  const rollMatched = tRolls.filter((t) => rolls.some((r) => Math.abs(r.t - t) <= 1 / 30));
  for (const t of tRolls) {
    const near = rolls.map((r) => Math.abs(r.t - t)).filter((d) => d <= 1 / 30);
    if (near.length) errs.push(Math.min(...near));
  }
  const recall = tRolls.length ? rollMatched.length / tRolls.length : null;
  const precision = rolls.length ? rolls.filter((r) => tRolls.some((t) => Math.abs(r.t - t) <= 1 / 30)).length / rolls.length : null;
  console.log(
    `${id.padEnd(22)} bpm ${a.bpm.toFixed(1).padStart(5)} conf ${a.conf.toFixed(2)}  drops ${found.length}/${tDrops.length} found${extra.length ? ' +' + extra.length + ' extra' : ''}` +
      `  not found: ${tDrops.filter((t) => !found.includes(t)).map((t) => t.toFixed(2)).join(' ') || '-'}  rolls ${rolls.length} (truth ${tRolls.length}) recall ${recall === null ? '-' : Math.round(recall * 100) + '%'} precision ${precision === null ? '-' : Math.round(precision * 100) + '%'}`,
  );
  for (const t of MUST[id] ?? []) check(drops.some((d) => Math.abs(d.t - t) <= beat), `${id}: drop at ${t} within 1 beat`);
  check(extra.length === 0, `${id}: no drop that is not in the B-048 map (${extra.map((d) => d.t.toFixed(2)).join(' ')})`);
  if (ROLL_TRACKS.includes(id)) check(recall >= 0.5, `${id}: roll recall ${recall} >= 50%`);
  // a roll ends within 1 beat before a drop
  if (rolls.length) {
    const last = rolls[rolls.length - 1].t;
    check(drops.some((d) => d.t >= last && d.t - last <= beat), `${id}: the roll ends within 1 beat before a drop`);
  }
  // sorted, inside the song
  check(a.hits.every((h, i) => h.t >= 0 && h.t <= a.length && (i === 0 || h.t >= a.hits[i - 1].t)), `${id}: hits sorted and inside the song`);
}
if (errs.length) {
  const med = median(errs) * 1000;
  console.log(`matched roll hits: ${errs.length}, median error ${med.toFixed(1)} ms, max ${(Math.max(...errs) * 1000).toFixed(1)} ms`);
  check(med <= 15, `median roll timing error ${med.toFixed(1)} ms <= 15`);
}

// Most phones' songs are 44.1 kHz and the envelope is built from them as they come: the roll rule must not depend on the rate (review fix: it once did).
console.log('--- the same at 44.1 kHz');
for (const id of ROLL_TRACKS) {
  const { map, file } = lib[id];
  const a = analyse(pcm(file, 44100), 44100);
  const tRolls = (map.hits ?? []).filter((h) => h.kind === 'roll').map((h) => h.t);
  const rolls = a.hits.filter((h) => h.kind === 'roll');
  const recall = tRolls.filter((t) => rolls.some((r) => Math.abs(r.t - t) <= 1 / 30)).length / tRolls.length;
  console.log(`${id.padEnd(22)} rolls ${rolls.length} (truth ${tRolls.length}) recall ${Math.round(recall * 100)}%`);
  check(recall >= 0.5, `${id}: roll recall at 44.1 kHz ${recall} >= 50%`);
}
for (const f of ['neg-riser-hats.m4a']) {
  const a = analyse(pcm(join(root, 'qa/fixtures/hits', f), 44100), 44100);
  check(a.hits.every((h) => h.kind !== 'roll'), `${f}: 0 false rolls at 44.1 kHz`);
}

console.log('--- negatives (our own generator, owned audio)');
const negDir = join(root, 'qa/fixtures/hits');
for (const f of readdirSync(negDir).filter((n) => n.startsWith('neg-') && n.endsWith('.m4a')).sort()) {
  const a = analyse(pcm(join(negDir, f)));
  const drops = a.hits.filter((h) => h.kind === 'drop');
  const rolls = a.hits.filter((h) => h.kind === 'roll');
  console.log(`${f.padEnd(24)} bpm ${a.bpm.toFixed(1).padStart(5)} conf ${a.conf.toFixed(2)}  drops ${drops.length} rolls ${rolls.length}`);
  if (f === 'neg-fill-lift.m4a') {
    // the lift is bar 8 of 118 BPM: 8 bars x 4 x 60/118
    check(drops.length === 1 && Math.abs(drops[0].t - (8 * 240) / 118) <= 60 / 118, `${f}: the lift (${((8 * 240) / 118).toFixed(2)} s) is found as the one drop`);
    check(rolls.length > 0, `${f}: the fill before the lift is a roll`);
  } else if (f === 'neg-riser-hats.m4a') {
    // a white-noise riser over steady 16th hats before a chorus (review fix): the swell is no roll. The chorus may be the one drop.
    check(drops.length <= 1, `${f}: at most the chorus as a drop`);
    check(rolls.length === 0, `${f}: 0 false rolls (a riser over steady hats)`);
  } else {
    check(drops.length === 0, `${f}: 0 false drops`);
    check(rolls.length === 0, `${f}: 0 false rolls`);
  }
}

{
  // a 2-beat 32nd fill over steady 16th hats into a hard drop (118 BPM, drop at bar 8): the roll is the fill, not the 2 bars of hats before it
  const f = 'fill-over-hats.m4a';
  const a = analyse(pcm(join(negDir, f)));
  const beat = 60 / 118;
  const dropT = 32 * beat;
  const fillT = dropT - 2 * beat;
  const drops = a.hits.filter((h) => h.kind === 'drop');
  const rolls = a.hits.filter((h) => h.kind === 'roll');
  console.log(`${f.padEnd(24)} bpm ${a.bpm.toFixed(1).padStart(5)} drops ${drops.map((d) => d.t.toFixed(2))} rolls ${rolls.length} from ${rolls[0] ? rolls[0].t.toFixed(2) : '-'} (fill at ${fillT.toFixed(2)})`);
  check(drops.length === 1 && Math.abs(drops[0].t - dropT) <= beat, `${f}: the drop at ${dropT.toFixed(2)} s`);
  check(rolls.length >= 4, `${f}: the fill is a roll`);
  check(rolls.length > 0 && rolls[0].t >= fillT - beat, `${f}: the roll starts within 1 beat of the fill (${rolls[0] ? rolls[0].t.toFixed(2) : '-'} >= ${(fillT - beat).toFixed(2)}), not at the start of the hats`);
}

console.log('--- AC5 low confidence gives no hits');
{
  const st = M.newEnvState();
  const x = pcm(lib['edm-neon-drop'].file);
  for (let i = 0; i < x.length; i += 48000) M.envelope(x.subarray(i, i + 48000), null, st);
  const env = M.envOf(st);
  const d = M.detect(env);
  check(M.findHits(env, d).length > 0, 'Neon Drop: hits with its own confidence');
  check(M.findHits(env, { ...d, conf: M.MIN_CONF - 0.01 }).length === 0, 'Neon Drop: [] just below MIN_CONF');
  check(M.findHits(env, { ...d, conf: 0 }).length === 0, 'Neon Drop: [] at conf 0');
}

console.log('--- AC11 only the first 240 s are analysed');
{
  // Neon Drop looped to 300 s: the drop comes back every 38 s, the hits must stop at 240 s.
  const f = join(tmp, 'long.wav');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '9', '-i', lib['edm-neon-drop'].file, '-t', '300', '-ac', '1', '-ar', '48000', f]);
  assert.equal(r.status, 0, String(r.stderr));
  const a = analyse(pcm(f));
  const last = a.hits[a.hits.length - 1];
  console.log(`300 s file: length ${a.length.toFixed(1)} s, ${a.hits.length} hits, last at ${last ? last.t.toFixed(1) : '-'} s`);
  check(a.length > 299, 'the song length is the whole file');
  check(a.hits.length > 0 && a.hits.every((h) => h.t <= M.MAX_ANALYSE_SECONDS), 'no hit after 240 s');
}

if (problems.length) {
  console.log(`\nhits-detect FAILED: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('\nhits-detect: all checks passed');
