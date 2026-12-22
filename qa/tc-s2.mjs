#!/usr/bin/env node
/*
 * Transitions core S2 (Personal): change points declared by the templates, D-088 above 150 BPM, Auto's mix and the schedule the painter reads. No browser.
 *   node qa/tc-s2.mjs
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'tc-s2-')), 'm.mjs');
await build({
  stdin: {
    contents: `export * from './src/engine/beat/plan'; export * from './src/engine/beat/transitions'; export { normalizeReel } from './src/engine/beat/choice';
export { PLAN_SPEC as W12 } from './src/templates/wave3/wrapped12reel.plan';
export { countdownTpl } from './src/templates/countdown'; export { ekDorTpl } from './src/templates/wave3/ekdor'; export { flashcutTpl } from './src/templates/flashcut';`,
    resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', define: { 'import.meta.env': '{}' },
  external: [], loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl' },
});
const M = await import(pathToFileURL(out).href);
let n = 0;
const ok = (c, m) => (n++, assert.ok(c, m));
/** tc-s2b rules on a schedule: one Auto type per phrase (8 beats), a new phrase differs; no dissolve below a 0.5 s gap; window <= 0.2 of a fast gap (min 2 f). */
function phrases(cs, strength, ctx) {
  const HARD = new Set(['cut', 'zoom', 'flash', 'whip']);
  const body = cs.filter((c) => c.scope === 'full' && !c.roll && !c.own && c.kind !== 'end' && c.beat >= 0);
  let last, lastPh;
  for (const c of body) {
    const ph = Math.floor(c.beat / 8);
    const i = cs.indexOf(c);
    const near = Math.min(c.land - (i ? cs[i - 1].land : 0), cs[i + 1] ? cs[i + 1].land - c.land : 1e9);
    if (c.auto && ph === lastPh) ok(c.type === last || near < 15, `${ctx}: phrase ${ph} switches ${last} -> ${c.type}`);
    else if (c.auto && last !== undefined) ok(c.type !== last, `${ctx}: phrase ${ph} repeats ${last}`);
    last = c.type; lastPh = ph;
  }
  cs.forEach((c, i) => {
    if (c.scope !== 'full' || c.own) return;
    const gp = c.land - (i ? cs[i - 1].land : 0);
    const gn = cs[i + 1] ? cs[i + 1].land - c.land : 1e9;
    if (c.auto && strength !== 'calm' && Math.min(gp, gn) < 15) ok(HARD.has(c.type), `${ctx}: ${c.type} at ${c.land} in a ${Math.min(gp, gn)} f gap`);
    if (gp < 15 && c.len > 0) ok(c.len <= Math.max(2, Math.floor(0.2 * gp)), `${ctx}: window ${c.len} over 0.2 of gap ${gp}`);
  });
}
const specs = { countdown: M.countdownTpl.beat, ekdor: M.ekDorTpl.beat, wrapped12: M.W12, flashcut: M.flashcutTpl.beat };
const want = { countdown: { short: 4 }, ekdor: { short: 5 }, wrapped12: { short: 13, long: 13 } };
for (const bpm of [0, 80, 104, 124, 150, 151, 170]) {
  for (const [id, spec] of Object.entries(specs)) {
    for (const len of ['short', 'long']) {
      if (spec.lengths && !spec.lengths.includes(len)) continue;
      for (const strength of ['calm', 'lively', 'bold']) {
        const t = M.compilePlan(spec, len, bpm ? { bpm } : undefined, strength);
        const s = M.scheduleFor(spec, t, 'auto');
        const w = want[id]?.[len];
        if (w !== undefined && id !== 'ekdor') ok(s.changes.length === w, `${id} ${len} ${bpm} ${strength}: ${s.changes.length} changes, want ${w}`);
        if (id === 'ekdor') ok(s.changes.length === 5, `ekdor ${s.changes.length}`);
        let prev = 0;
        for (const c of s.changes) {
          ok(c.land > prev && c.land <= t.frames, `${id}: lands rise inside the reel`);
          ok(c.len <= Math.floor(0.45 * (c.land - prev)) + 0, `${id}: window ${c.len} over 0.45 of the gap ${c.land - prev}`);
          ok(c.land - c.len >= prev, `${id}: window starts after the previous change`);
          prev = c.land;
        }
        if (bpm && id !== 'countdown') ok(s.changes.every((c) => c.beat >= 0 || c.offGrid || id === 'wrapped12' || id === 'ekdor'), `${id}: lands on beats`);
        const named = M.scheduleFor(spec, t, 'fade');
        ok(named.hash !== s.hash || s.changes.length === 0 || s.changes.every((c) => c.own), `${id}: Auto and Fade have different schedule hashes`);
        phrases(s.changes, strength, `${id} ${bpm} ${strength}`);
        ok(s.changes.every((c) => !c.auto || c.drift > 1), `${id}: Auto drifts`);
      }
    }
  }
}
// D-088: above 150 BPM Lively and Bold cut every beat (over the template's cutEvery), Calm every 2nd.
const fc = specs.flashcut;
const gap = (t) => (t.cutFrames[1] - t.cutFrames[0]) / ((t.beatFrames[1] - t.beatFrames[0]));
for (const bpm of [151, 170]) {
  const bd = M.compilePlan({ ...fc, cutEvery: { short: 2, long: 2 } }, 'short', { bpm }, 'lively');
  ok(Math.abs(gap(bd) - 1) < 0.15, `lively ${bpm}: cut every beat, got ${gap(bd)}`);
  ok(Math.abs(gap(M.compilePlan(fc, 'short', { bpm }, 'bold')) - 1) < 0.15, `bold ${bpm}: every beat`);
  ok(Math.abs(gap(M.compilePlan({ ...fc, cutEvery: { short: 1, long: 1 } }, 'short', { bpm }, 'calm')) - 2) < 0.3, `calm ${bpm}: every 2nd beat`);
}
ok(Math.abs(gap(M.compilePlan(fc, 'short', { bpm: 120 }, 'lively')) - 2) < 0.2, 'lively 120: the template keeps its 2');
// Rolls: Calm ignores them, Lively/Bold change on each roll hit; the schedule marks the roll changes short.
{
  const beats = Array.from({ length: 40 }, (_, i) => i * 0.5);
  const hits = [3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9].map((t) => ({ t, kind: 'roll' }));
  const spec = M.flashcutTpl.beat;
  const lively = M.compilePlan(spec, 'short', { bpm: 120, beats, hits }, 'lively');
  const calm = M.compilePlan(spec, 'short', { bpm: 120, beats, hits }, 'calm');
  ok(lively.rolls?.length >= 4 && !calm.rolls, 'rolls: Lively uses them, Calm ignores');
  const s = M.scheduleFor(spec, lively, 'fade');
  ok(s.changes.some((c) => c.roll && c.len <= 2), 'roll changes are at most 2 f');
}
// The codec keeps the strength; an unknown one is dropped.
{
  const tpl = M.flashcutTpl;
  ok(M.normalizeReel({ v: 1, len: 'short', tr: 'fade', motion: 'bold' }, tpl, true).motion === 'bold', 'reel.motion stored');
  ok(M.normalizeReel({ v: 1, len: 'short', tr: 'fade', motion: 'wild' }, tpl, true).motion === undefined, 'unknown motion dropped');
  ok(M.normalizeReel({ v: 1, len: 'short', tr: 'fade' }, tpl, true).motion === undefined, 'old draft: no motion');
}
// tc-s2b rule 3/4: Twelve frames' 13 changes are `own` (no painted transition over the template's deal-out), the cover holds <= 1 bar, and the plate wipe,
// the words and the number take their duration from the SAME monthSwap clock (label land == photo land).
{
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(join(root, 'src/templates/wave3/wrapped12reel.ts'), 'utf8');
  ok(/easeOut\(u \/ swapSec\(mi\)\)/.test(src) && /1 - easeOut\(u \/ swapSec\(mi\)\)/.test(src) && /monthSwap\(next - at\)/.test(src), 'w12: plate, words and number share monthSwap');
  ok(!/0\.34 \* FPS|delay = mi === 0/.test(src), 'w12: no private timing left on the label / number');
  for (const bpm of [80, 104, 124, 150, 170]) for (const len of ['short', 'long']) {
    const t = M.compilePlan(M.W12, len, { bpm }, 'lively');
    const s = M.scheduleFor(M.W12, t, 'auto');
    ok(s.changes.length === 13 && s.changes.every((c) => c.own && c.type === 'cut'), `w12 ${bpm} ${len}: 13 own changes, no painted type over the template's own change`);
    const bf = t.beatFrames[1] - t.beatFrames[0];
    ok(s.changes[0].land <= 4 * bf * 1.05 + 1 || s.changes[0].land <= 60, `w12 ${bpm} ${len}: cover at most a bar (${s.changes[0].land} f, beat ${bf})`);
  }
}
console.log(`tc-s2 OK: ${n} checks`);
