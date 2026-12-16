#!/usr/bin/env node
/*
 * Unit tests of the beat plan (src/engine/beat: plan.ts, clock.ts, auto.ts, transitions.ts windows). No browser, no dev server:
 * the modules are bundled with esbuild (a dependency of vite) into a temp file and loaded from there.
 *
 *   node qa/beat.mjs
 *
 * Covers music R1 W2 AC2: no-music grid (every cut exactly 24 frames), 12 tempos x Short/Long (range, whole bars, beat frames within
 * 0.5 frame of the exact time, total error), a drifting beats array (no accumulated drift), the 9-frame minimum segment, Auto's table.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'beat-')), 'beat.mjs');
await build({
  stdin: {
    contents: `export * from './src/engine/beat/plan'; export * from './src/engine/beat/clock'; export * from './src/engine/beat/auto'; export { WINDOWS, frames, activeAt, rng, zoomScale, washAlpha } from './src/engine/beat/transitions';`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const B = await import(pathToFileURL(out).href);
const { compilePlan, beatClock, autoFor, boundaries, WINDOWS, frames, activeAt } = B;

const FLASHCUT = { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'flash' };
const DUMP = { cutEvery: { short: 1, long: 1 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'whip' };
const COUNT = { cutEvery: { short: 1, long: 1 }, outroAt: 4, noCuts: true, accents: 'beat', autoPref: 'zoom' };
const SPECS = { flashcut: FLASHCUT, beatdump: DUMP, countdown: COUNT };
const BPMS = [70, 75, 88, 90, 100, 110, 120, 128, 140, 160, 175, 180];
const RANGE = { short: [8, 10, 10.5], long: [15, 20, 20] };
let n = 0;
const ok = (c, m) => (n++, assert.ok(c, m));

// No music: the grid.
for (const [name, spec] of Object.entries(SPECS)) {
  for (const len of ['short', 'long']) {
    const t = compilePlan(spec, len);
    const sec = t.frames / 30;
    const [lo, hi] = RANGE[len];
    ok(t.fixed && t.bars >= 1, `${name} ${len} fixed`);
    ok(sec >= lo && sec <= hi, `${name} ${len} no music: ${sec} s is outside ${lo}..${hi}`);
    ok(t.beatFrames.length === t.bars * 4 + 1 && t.beatFrames[t.bars * 4] === t.frames, `${name} ${len} whole bars`);
    if (!spec.noCuts) for (let i = 1; i < t.cutFrames.length; i++) assert.equal(t.cutFrames[i] - t.cutFrames[i - 1], (24 * spec.cutEvery[len]) / spec.cutEvery[len], `${name} ${len} cut gap`), n++;
    // Beat spacing is 0.8 s / cutEvery.
    for (let i = 1; i < t.beatFrames.length; i++) assert.equal(t.beatFrames[i] - t.beatFrames[i - 1], 24 / spec.cutEvery[len], `${name} ${len} beat gap`), n++;
    console.log(`${name.padEnd(9)} ${len.padEnd(5)} no music: ${t.frames} frames = ${sec.toFixed(2)} s, ${t.bars} bars, ${t.cutFrames.length} segments, outro @${t.outroFrame}`);
  }
}
// The worked examples of the spec: cutEvery 2 gives Short 6 bars = 9.6 s (288 frames), Long 11 bars = 17.6 s (528).
assert.equal(compilePlan(FLASHCUT, 'short').frames, 288);
assert.equal(compilePlan(FLASHCUT, 'long').frames, 528);
assert.equal(compilePlan(FLASHCUT, 'short').bars, 6);
assert.equal(compilePlan(FLASHCUT, 'long').bars, 11);
n += 4;

// 12 tempos x Short/Long.
for (const bpm of BPMS) {
  for (const [name, spec] of Object.entries(SPECS)) {
    for (const len of ['short', 'long']) {
      const t = compilePlan(spec, len, { bpm });
      const sec = t.frames / 30;
      const [lo, hi, cap] = RANGE[len];
      const inRange = sec >= lo - 0.02 && sec <= hi + 0.02;
      // Only a very slow tempo may miss the range (70 BPM Short: 6.86 or 10.29 s); then the cap holds.
      ok(inRange || (bpm <= 75 && len === 'short' && sec <= cap + 0.02), `${name} ${len} ${bpm} BPM: ${sec.toFixed(2)} s`);
      ok(sec <= cap + 0.02, `${name} ${len} ${bpm} BPM over the cap: ${sec}`);
      ok(t.beatFrames.length === t.bars * 4 + 1, `${name} ${len} ${bpm} whole bars`);
      for (let i = 0; i < t.beatFrames.length; i++) {
        const exact = ((i * 60) / bpm) * 30;
        ok(Math.abs(t.beatFrames[i] - exact) <= 0.5 + 1e-9, `${name} ${len} ${bpm} BPM beat ${i}: ${t.beatFrames[i]} vs ${exact}`);
      }
      const exactTotal = ((t.bars * 4 * 60) / bpm) * 30;
      ok(Math.abs(t.frames - exactTotal) <= 0.5 + 1e-9, `${name} ${len} ${bpm} total ${t.frames} vs ${exactTotal}`);
      // Segments.
      const bs = [...t.cutFrames, t.outroFrame];
      for (let i = 1; i < bs.length; i++) ok(bs[i] - bs[i - 1] >= 9, `${name} ${len} ${bpm}: segment of ${bs[i] - bs[i - 1]} frames`);
      ok(t.cutFrames[0] === 0, 'first cut at 0');
    }
  }
}
// 70 BPM Short is the documented cap case.
{
  const t = compilePlan(FLASHCUT, 'short', { bpm: 70 });
  console.log(`70 BPM short: ${(t.frames / 30).toFixed(2)} s (${t.bars} bars)`);
  ok(t.frames / 30 <= 10.5 + 0.02 && t.bars === 3, '70 BPM short takes the nearest bar count under the cap');
}

// A drifting beats array (+-3% jitter around 120 BPM): frames come from the absolute times.
{
  let s = 12345;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const beats = [];
  // Each beat has its own jitter around its nominal time, so the clock drifts +-3% of a beat and returns; plus a slow tempo creep.
  for (let i = 0; i < 80; i++) beats.push((i * 0.5) * (1 + 0.02 * Math.sin(i / 9)) + (rnd() - 0.5) * 0.06 * 0.5);
  for (const len of ['short', 'long']) {
    const t = compilePlan(FLASHCUT, len, { bpm: 120, beats });
    for (let i = 0; i < t.beatFrames.length; i++) ok(t.beatFrames[i] === Math.round((beats[i] - beats[0]) * 30), `drift ${len} beat ${i}`);
    ok(t.frames === Math.round((beats[t.bars * 4] - beats[0]) * 30), 'drift total from absolute time');
    ok(t.frames / 30 >= RANGE[len][0] - 0.3 && t.frames / 30 <= RANGE[len][1] + 0.3, `drift ${len} range ${t.frames / 30}`);
    // No accumulation: the last beat is as close to its time as the first.
    const last = t.beatFrames.length - 1;
    ok(Math.abs(t.beatFrames[last] - (beats[last] - beats[0]) * 30) <= 0.5 + 1e-9, 'drift no accumulation');
  }
}

// A song whose beat list starts after 0 (a section on a later beat): the reel starts on its first beat, so the length and the cuts do not shift.
{
  const base = Array.from({ length: 80 }, (_, i) => i * 0.5);
  for (const len of ['short', 'long']) {
    const a = compilePlan(FLASHCUT, len, { bpm: 120, beats: base });
    const c = compilePlan(FLASHCUT, len, { bpm: 120, beats: base.map((x) => x + 0.35) });
    assert.deepEqual(c.beatFrames, a.beatFrames);
    assert.equal(c.frames, a.frames);
    n += 2;
  }
}

// Minimum segment: a cut every beat at 200 BPM (9 frames a beat) is allowed, one at 220 BPM (8.2) is thinned out so none is under 9.
for (const bpm of [200, 220, 240]) {
  const t = compilePlan(DUMP, 'short', { bpm });
  const bs = [...t.cutFrames, t.outroFrame];
  for (let i = 1; i < bs.length; i++) ok(bs[i] - bs[i - 1] >= 9, `min segment at ${bpm} BPM`);
}

// Beat clock.
{
  const t = compilePlan(FLASHCUT, 'short');
  const c0 = beatClock(t, 0, 5);
  assert.equal(c0.seg, 0); assert.equal(c0.photo, 0); assert.equal(c0.beatIdx, 0); assert.ok(c0.down); assert.equal(c0.pass, 0);
  const c1 = beatClock(t, 24 / 30, 5);
  assert.equal(c1.seg, 1); assert.equal(c1.photo, 1); assert.ok(Math.abs(c1.segT) < 1e-4);
  const c2 = beatClock(t, 23 / 30, 5);
  assert.equal(c2.seg, 0);
  const c6 = beatClock(t, (24 * 5) / 30, 5);
  assert.equal(c6.seg, 5); assert.equal(c6.photo, 0); assert.equal(c6.pass, 1);
  const outro = beatClock(t, t.outroFrame / 30, 5);
  assert.ok(outro.outro && Math.abs(outro.outroT) < 1e-4 && outro.segLen > 0);
  assert.ok(!beatClock(t, (t.outroFrame - 1) / 30, 5).outro);
  const last = beatClock(t, 100, 5);
  assert.equal(last.f, t.frames - 1);
  n += 14;
  // Every exported frame i / 30 maps to exactly frame i.
  for (let i = 0; i < t.frames; i++) ok(Math.floor(beatClock(t, i / 30, 5).f) === i, 'frame ' + i);
}

// Windows in frames: 120 to 250 ms in total (a Cut has none).
{
  const want = { cut: [0, 0], flash: [1, 5], zoom: [1, 6], slide: [3, 3], whip: [2, 2], glitch: [0, 6], fade: [3, 3] };
  for (const [k, w] of Object.entries(WINDOWS)) {
    const pre = frames(w.pre);
    const post = frames(w.post);
    assert.deepEqual([pre, post], want[k], `${k} window`);
    const ms = ((pre + post) * 1000) / 30;
    if (k !== 'cut') ok(ms >= 120 && ms <= 250 + 1e-9, `${k} total ${ms} ms`);
    // The table (ms) itself.
    ok(w.pre + w.post >= 120 || k === 'cut', `${k} table`);
    ok(w.pre + w.post <= 250, `${k} table max`);
  }
  // Clamp to 40% of the neighbouring segment: a 10-frame segment allows 4 frames.
  const t = compilePlan(DUMP, 'short', { bpm: 180 });
  for (const ty of ['fade', 'slide', 'flash']) {
    for (let f = 0; f < t.frames; f++) {
      const a = activeAt(DUMP, t, ty, f);
      if (!a) continue;
      const bs = boundaries(t);
      const i = bs.indexOf(a.at);
      const prev = i === 0 ? 0 : bs[i - 1];
      const next = i + 1 < bs.length ? bs[i + 1] : t.frames;
      ok(a.pre <= Math.floor(0.4 * (a.at - prev)) && a.post <= Math.floor(0.4 * (next - a.at)), `${ty} clamp at frame ${f}: ${a.pre}/${a.post}`);
      ok(a.at > 0, 'no transition on frame 0');
    }
  }
  // None on frame 0 and none across the loop seam.
  const t2 = compilePlan(FLASHCUT, 'short');
  for (const ty of ['flash', 'zoom', 'slide', 'whip', 'glitch', 'fade']) {
    ok(!activeAt(FLASHCUT, t2, ty, 0), `${ty} on frame 0`);
    ok(!activeAt(FLASHCUT, t2, ty, t2.frames - 1) || activeAt(FLASHCUT, t2, ty, t2.frames - 1).dt < 0 === false, `${ty} at the loop seam`);
  }
  ok(!activeAt(FLASHCUT, t2, 'cut', 24), 'cut has no window');
}

// Auto: the snapshot table. Same inputs, same outputs, and the pools of the spec.
{
  const rows = [];
  const mid = compilePlan(FLASHCUT, 'long');
  for (const [label, src] of [['no music', undefined], ['90 bpm', { bpm: 90 }], ['128 bpm', { bpm: 128 }], ['175 bpm', { bpm: 175 }], ['70 bpm', { bpm: 70 }], ['128 e.9', { bpm: 128, energy: 0.9 }], ['128 e.1', { bpm: 128, energy: 0.1 }]]) {
    const t = compilePlan(FLASHCUT, 'long', src);
    const bn = boundaries(t).length;
    const row = Array.from({ length: bn }, (_, i) => autoFor(FLASHCUT, t, i + 1, src?.energy)).join(',');
    rows.push(`${label}: ${row}`);
    assert.equal(row, Array.from({ length: bn }, (_, i) => autoFor(FLASHCUT, t, i + 1, src?.energy)).join(','), 'deterministic');
    n++;
  }
  void mid;
  const SNAP = [
    'no music: cut,zoom,flash,slide,cut,cut,flash,zoom,cut,cut,flash,slide,cut,cut,flash,zoom,cut,cut,flash,slide,cut,cut,flash',
  ];
  console.log(rows.join('\n'));
  // Check by rule rather than by memory of the table: downbeat cuts take the template's pick, the rest the pool at (ci*7+3)%4.
  const POOL = { fast: ['cut', 'whip', 'glitch', 'zoom'], mid: ['cut', 'slide', 'zoom', 'cut'], slow: ['fade', 'slide', 'cut', 'fade'] };
  const tierOf = (bpm, e) => {
    let k = bpm >= 115 ? 2 : bpm <= 88 ? 0 : 1;
    if (e !== undefined) k = Math.max(0, Math.min(2, k + (e >= 0.7 ? 1 : e <= 0.3 ? -1 : 0)));
    return ['slow', 'mid', 'fast'][k];
  };
  for (const [src] of [[undefined], [{ bpm: 90 }], [{ bpm: 128 }], [{ bpm: 175 }], [{ bpm: 70 }], [{ bpm: 128, energy: 0.9 }], [{ bpm: 128, energy: 0.1 }]]) {
    const t = compilePlan(FLASHCUT, 'long', src);
    boundaries(t).forEach((f, i) => {
      const ci = i + 1;
      const down = t.beatFrames.indexOf(f) % 4 === 0;
      const want = down ? 'flash' : POOL[src ? tierOf(src.bpm, src.energy) : 'mid'][(ci * 7 + 3) % 4];
      ok(autoFor(FLASHCUT, t, ci, src?.energy) === want, `auto ${JSON.stringify(src)} cut ${ci}: ${autoFor(FLASHCUT, t, ci, src?.energy)} vs ${want}`);
    });
  }
  void SNAP;
  // Frozen table for the template's default (no music, Short): a change here is a change of look for every saved Auto draft.
  const t = compilePlan(FLASHCUT, 'short');
  const row = boundaries(t).map((_, i) => autoFor(FLASHCUT, t, i + 1)).join(',');
  assert.equal(row, 'zoom,flash,cut,flash,zoom,flash,cut,flash,zoom,flash', 'Auto snapshot, flashcut short, no music');
  n++;
}
console.log(`beat.mjs: ${n} checks ok`);
