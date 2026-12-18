#!/usr/bin/env node
/*
 * Unit check of the Wrapped Reel's month scheduler (src/templates/wave3/wrapped12reel.plan.ts). No browser, no dev server (esbuild bundles it).
 *
 *   node qa/wrapped12reel-plan.mjs
 *
 * Season 1 MUST 2: at 60 / 90 / 120 / 175 bpm and with no music, Short and Long, ALL 12 months are scheduled before the end card; months start
 * strictly in order, the first after the cover (at least 2 beats when the tempo lets it), the last ends at the end card; beats per month is the
 * largest of 4, 3, 2, 1, 1/2 that fits; spare beats go to the cover; 120 bpm Short is 2 + 12 x 1 + 2 beats; no music Short is 0.4 s a month and
 * no music Long 1.2 s a month. Every month is at least 9 frames (0.3 s), the plan compiler's own shortest segment.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'w12-')), 'plan.mjs');
await build({
  stdin: { contents: `export * from './src/engine/beat/plan'; export * from './src/templates/wave3/wrapped12reel.plan';`, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const { compilePlan, schedule, monthAt, MONTH_BEATS } = await import(pathToFileURL(out).href);
const SPEC = { cutEvery: { short: 2, long: 2 }, noCuts: true, outroBeats: { short: 2, long: 4 }, accents: 'beat', autoPref: 'flash' };
let n = 0;
const ok = (c, m) => (n++, assert.ok(c, m));

for (const len of ['short', 'long']) {
  for (const bpm of [undefined, 60, 70, 90, 120, 128, 175]) {
    const tag = `${len} ${bpm ?? 'no music'}`;
    const t = compilePlan(SPEC, len, bpm ? { bpm } : undefined);
    const s = schedule(t);
    ok(s === schedule(t), `${tag}: schedule is remembered`);
    ok(s.starts.length === 13, `${tag}: 12 months + the end card`);
    ok(s.starts[12] === t.outroFrame, `${tag}: the last month ends at the end card`);
    ok(t.outroFrame < t.frames, `${tag}: the plan has an end card`);
    for (let j = 1; j <= 12; j++) ok(s.starts[j] > s.starts[j - 1], `${tag}: month ${j} starts after month ${j - 1}`);
    ok(s.starts[0] > 0, `${tag}: a cover first`);
    for (let j = 0; j < 12; j++) ok(s.starts[j + 1] - s.starts[j] >= 9, `${tag}: month ${j + 1} is ${s.starts[j + 1] - s.starts[j]} frames (< 9)`);
    // All 12 months show: a frame inside each one maps to it, the cover and the end card map to their own.
    ok(monthAt(s, 0) === -1, `${tag}: frame 0 is the cover`);
    for (let j = 0; j < 12; j++) ok(monthAt(s, Math.floor((s.starts[j] + s.starts[j + 1]) / 2)) === j, `${tag}: month ${j + 1} is reachable`);
    ok(monthAt(s, t.outroFrame) === 12, `${tag}: the end card`);
    ok(s.rollFrame > 0 && s.rollFrame < s.starts[0], `${tag}: the year rolls on the cover`);
    // Beats per month: the largest of the set that fits (when any does), months equal and on the beat grid.
    const free = t.beatFrames.findIndex((b) => b >= t.outroFrame);
    const want = MONTH_BEATS.find((m) => 2 + 12 * m <= free) ?? 0;
    ok(s.b === want, `${tag}: ${s.b} beats a month, wanted ${want} (free ${free})`);
    if (s.b) {
      ok(Math.abs(s.coverBeats - (free - 12 * s.b)) < 1e-9 && s.coverBeats >= 2, `${tag}: the spare beats go to the cover (${s.coverBeats})`);
      const exact = (x) => Math.round(t.beatFrames[Math.floor(x)] + (x - Math.floor(x)) * (t.beatFrames[Math.floor(x) + 1] - t.beatFrames[Math.floor(x)]));
      for (let j = 0; j < 12; j++) ok(s.starts[j] === exact(s.coverBeats + j * s.b), `${tag}: month ${j + 1} on its beat`);
    }
    console.log(`${tag.padEnd(16)} ${(t.frames / 30).toFixed(2)} s  ${t.bars * 4} beats  months ${s.b || 'shared'} beat(s) = ${((s.starts[1] - s.starts[0]) / 30).toFixed(2)} s  cover ${(s.starts[0] / 30).toFixed(2)} s`);
  }
}
// The worked examples of the spec.
{
  const s = schedule(compilePlan(SPEC, 'short', { bpm: 120 }));
  assert.equal(s.b, 1);
  assert.equal(s.coverBeats, 2);
  assert.deepEqual(s.starts.slice(0, 3), [30, 45, 60]);
  assert.equal(s.starts[12], 210);
  const ns = schedule(compilePlan(SPEC, 'short'));
  assert.equal(ns.starts[1] - ns.starts[0], 12, 'no music Short: 0.4 s a month');
  const nl = schedule(compilePlan(SPEC, 'long'));
  assert.equal(nl.starts[1] - nl.starts[0], 36, 'no music Long: 1.2 s a month');
  n += 8;
}
console.log(`ok: ${n} checks`);
