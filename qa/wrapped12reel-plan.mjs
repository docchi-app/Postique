#!/usr/bin/env node
/*
 * Unit check of the Wrapped Reel's month scheduler (src/templates/wave3/wrapped12reel.plan.ts). No browser, no dev server (esbuild bundles it).
 *
 *   node qa/wrapped12reel-plan.mjs
 *
 * Season 1 MUST 2: at 60 / 90 / 120 / 175 bpm and with no music, Short and Long, ALL 12 months are scheduled before the end card; months start
 * strictly in order, the first after the cover (at least 2 beats when the tempo lets it), the last ends at the end card; beats per month is at least the
 * largest of 4, 3, 2.5, 2, 1.5, 1, 1/2 that fits; spare beats go to the cover, which holds at most 2.5 s (the rest goes to the months); 120 bpm Short (D-095, ~13.5 s) is
 * 2 + 12 x 2 + 2 beats; no music Short is 0.8 s a month and no music Long 1.2 s a month. Every month is at least 9 frames (0.3 s), the plan compiler's own shortest segment.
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
const { compilePlan, schedule, monthAt, MONTH_BEATS, COVER_MAX_SEC, PLAN_SPEC: SPEC } = await import(pathToFileURL(out).href);
// 60 bpm (Short: not even 12 half beats + a cover fit, the months share the time) is below the app's slowest song (70 bpm) and is checked apart.
const BPMS = [60, 70, 75, 88, 90, 92, 94, 100, 104, 110, 112, 120, 124, 126, 128, 135, 140, 145, 150, 160, 170, 175, 180, 184];
let n = 0;
const ok = (c, m) => (n++, assert.ok(c, m));

for (const len of ['short', 'long']) {
  for (const bpm of [undefined, ...BPMS]) {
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
    // Every month starts on a half beat (the cover and the plan keep to the beat grid), at every tempo the app can play (70 to 184 bpm, and no music).
    const half = new Set(t.beatFrames.slice(0, -1).flatMap((f, i) => [f, Math.round((f + t.beatFrames[i + 1]) / 2)]));
    if (s.b) for (let j = 0; j < 12; j++) ok(half.has(s.starts[j]), `${tag}: month ${j + 1} starts at frame ${s.starts[j]}, not on a half beat`);
    else ok(len === 'short' && bpm === 60, `${tag}: only 60 bpm Short may share the time`);
    // Beats per month: at least the largest of the set that fits (more only when the cover was capped), 12 months + cover fill the free beats,
    // the cover holds at most 2.5 s (never under 2 beats), and the months start where the beats put them.
    const free = t.beatFrames.findIndex((b) => b >= t.outroFrame);
    const want = MONTH_BEATS.find((m) => 2 + 12 * m <= free) ?? 0;
    ok(s.b === want, `${tag}: ${s.b} beats a month, wanted ${want} (free ${free})`);
    if (s.b) {
      ok(s.coverBeats >= 2 && s.coverBeats + 12 * s.b <= free + 1e-9, `${tag}: cover ${s.coverBeats} + 12 x ${s.b} fits ${free} beats`);
      const beatSec = t.beatFrames[free] / free / 30;
      ok(s.coverBeats * beatSec <= COVER_MAX_SEC + 1e-9 || s.coverBeats === 2 || s.coverBeats === free - 12 * s.b, `${tag}: the cover holds ${(s.coverBeats * beatSec).toFixed(2)} s (over ${COVER_MAX_SEC} s)`);
      const exact = (x) => Math.round(t.beatFrames[Math.floor(x + 1e-9)] + (x - Math.floor(x + 1e-9)) * (t.beatFrames[Math.floor(x + 1e-9) + 1] - t.beatFrames[Math.floor(x + 1e-9)]));
      for (let j = 0; j < 12; j++) ok(s.starts[j] === exact(s.coverBeats + j * s.b), `${tag}: month ${j + 1} where its beat is`);
    }
    console.log(`${tag.padEnd(16)} ${(t.frames / 30).toFixed(2)} s  ${t.bars * 4} beats  months ${s.b || 'shared'} beat(s) = ${((s.starts[1] - s.starts[0]) / 30).toFixed(2)} s  cover ${(s.starts[0] / 30).toFixed(2)} s`);
  }
}
// The worked examples of the spec.
{
  const s = schedule(compilePlan(SPEC, 'short', { bpm: 120 }));
  // D-095: Short is ~12-14 s now (7 bars at 120 bpm = 14 s), so every month gets 2 beats: 2 + 12 x 2 + 2 beats.
  ok(s.b === 2, 'b');
  ok(s.coverBeats === 2, 'cover');
  assert.deepEqual(s.starts.slice(0, 3), [30, 60, 90]);
  n++;
  ok(s.starts[12] === 390, 'end');
  const ns = schedule(compilePlan(SPEC, 'short'));
  ok(ns.starts[1] - ns.starts[0] === 24, 'no music Short: 0.8 s a month');
  // Owner 2026-12-21: Short is 7 bars at any tempo (the song decides the length); every month gets 2 beats.
  for (const bpm of [70, 100, 104, 110, 120, 124, 128]) {
    const t = compilePlan(SPEC, 'short', { bpm });
    ok(Math.abs(t.frames / 30 - (28 * 60) / bpm) < 0.05, `${bpm} bpm Short is ${(t.frames / 30).toFixed(1)} s`);
  }
  for (const bpm of [70, 100, 110, 120, 124, 128, 140, 150]) ok(schedule(compilePlan(SPEC, 'short', { bpm })).b >= 2, `${bpm} bpm Short: every month >= 2 beats`);
  const nl = schedule(compilePlan(SPEC, 'long'));
  ok(nl.starts[1] - nl.starts[0] === 36, 'no music Long: 1.2 s a month');
}
console.log(`ok: ${n} checks`);
