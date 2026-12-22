#!/usr/bin/env node
/*
 * B-048: cuts follow the song's hits (rolls, accents, drops). No browser, no dev server: plan.ts is bundled with esbuild and run on the real beat maps
 * in music/v1 (the same plan the editor preview and the saved MP4 both ask for: planFor / compilePlan with a BeatSource that carries the song's hits).
 *
 *   node qa/hits.mjs
 *
 * AC1  a map without `hits` plans exactly as before (compared with a copy of the old cut loop over random beat lists, 3 specs, 3 cut lengths);
 *      every committed map has valid hits (sorted, inside the song, known kinds) and a drop hit on each drop section.
 * AC3  inside a roll the cuts are the roll's hits, 9 frames apart at the least; a drop gets a cut; off the hits the grid is as before.
 * AC4  Baraat Trap from its build (6.62 s) and from 0: >= 4 cuts inside the roll (9.9 .. 13.3 s) and a cut at the drop (13.24 s) +-1 frame
 *      (or the start of the end card, when the reel's last 4 beats begin there).
 * AC5  all tracks, every downbeat start that fits, Short and Long, the 3 real templates' specs: no segment under 9 frames, no cut at or after the outro,
 *      lengths (frames, bars, beatFrames) equal to the plan without hits, Auto's pick is the same on a second compile.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'hits-')), 'hits.mjs');
await build({
  stdin: { contents: `export * from './src/engine/beat/plan'; export * from './src/engine/beat/auto'; export { beatSourceFor } from './src/ui/reels/reel';`, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'error',
});
const { compilePlan, autoFor, beatSourceFor, MIN_SEG_FRAMES } = await import(pathToFileURL(out).href);

const FPS = 30;
const dir = join(root, 'music/v1');
const idx = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const maps = Object.fromEntries(idx.tracks.map((t) => [t.id, JSON.parse(readFileSync(join(dir, t.map), 'utf8'))]));
const ok = (c, m) => assert.ok(c, m);

const SPECS = {
  flashcut: { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'flash' },
  beatdump: { cutEvery: { short: 1, long: 1 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'whip' },
  countdown: { cutEvery: { short: 1, long: 1 }, outroAt: 4, noCuts: true, accents: 'beat', autoPref: 'zoom' },
  slow4: { cutEvery: { short: 4, long: 4 }, outroBeats: { short: 4, long: 4 }, accents: 'bar', autoPref: 'slide' },
};

/** The BeatSource the app makes (src/ui/reels/reel.ts), from a map; without hits it is what a cached older map gives. */
function source(map, start, withHits) {
  const song = { src: 'own', id: 'x', status: 'ready', bpm: map.bpm, beats: map.beats, downbeats: map.downbeats, ...(withHits && map.hits ? { hits: map.hits } : {}) };
  return beatSourceFor(song, { src: 'own', id: 'x', start, sync: true, vol: 1 });
}

/* ---------- D-089: a fill just before a mid-song section end (the end card) is a roll; elsewhere or too thin it is not ---------- */
{
  const spec = SPECS.flashcut;
  const beats = Array.from({ length: 80 }, (_, i) => i * 0.5);
  const base = compilePlan(spec, 'short', { bpm: 120, beats }, 'lively');
  const endT = base.outroFrame / FPS;
  const fillAt = (end) => Array.from({ length: 8 }, (_, i) => ({ t: end - 1.0 + i * 0.11, kind: 'fill' }));
  const lively = compilePlan(spec, 'short', { bpm: 120, beats, hits: fillAt(endT) }, 'lively');
  ok(lively.rolls && lively.rolls.length >= 3, `fill before the section end: ${lively.rolls?.length} roll cuts`);
  ok(lively.cutFrames.length > base.cutFrames.length, 'the fill adds cuts');
  ok(!compilePlan(spec, 'short', { bpm: 120, beats, hits: fillAt(endT) }, 'calm').rolls, 'Calm ignores the fill');
  ok(!compilePlan(spec, 'short', { bpm: 120, beats, hits: fillAt(endT - 4) }, 'lively').rolls, 'a fill 4 s before the end is no roll');
  ok(!compilePlan(spec, 'short', { bpm: 120, beats, hits: fillAt(endT).slice(0, 2) }, 'lively').rolls, 'two hits are no fill');
  ok(compilePlan(spec, 'short', { bpm: 120, beats }, 'lively').cutFrames.join() === base.cutFrames.join(), 'no fill: the plan is as before');
}

/* ---------- the committed maps ---------- */
for (const t of idx.tracks) {
  const m = maps[t.id];
  ok(Array.isArray(m.hits) && m.hits.length > 0, `${t.id}: no hits`);
  let prev = -1;
  for (const h of m.hits) {
    ok(['roll', 'accent', 'drop'].includes(h.kind), `${t.id}: kind ${h.kind}`);
    ok(h.t >= prev && h.t >= 0 && h.t <= m.length, `${t.id}: hit ${h.t} not sorted / outside the song`);
    prev = h.t;
  }
  // A slow kit has no roll to cut on (B-048 review): no roll hits at or below 95 BPM.
  if (m.bpm <= 95) ok(!m.hits.some((h) => h.kind === 'roll'), `${t.id}: roll hits at ${m.bpm} BPM`);
  for (const s of m.sections.filter((x) => x.kind === 'drop')) {
    ok(m.hits.some((h) => h.kind === 'drop' && Math.abs(h.t - s.start) <= 0.05), `${t.id}: no drop hit at ${s.start}`);
  }
}

/* ---------- AC1: no hits = as before ---------- */
/** The cut loop of plan.ts before B-048, copied. */
function oldCuts(spec, t) {
  const cutEvery = spec.cutEvery[t.len];
  const nb = t.bars * 4;
  const cuts = [0];
  for (let i = cutEvery; !spec.noCuts && i < nb; i += cutEvery) {
    const f = t.beatFrames[i];
    if (f >= t.outroFrame) break;
    if (f - cuts[cuts.length - 1] < 9) continue;
    cuts.push(f);
  }
  while (cuts.length > 1 && t.outroFrame - cuts[cuts.length - 1] < 9) cuts.pop();
  return cuts;
}
{
  let s = 99;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let trial = 0; trial < 60; trial++) {
    const bpm = 70 + Math.floor(rnd() * 130);
    const beats = Array.from({ length: 90 }, (_, i) => (i * 60) / bpm + (rnd() - 0.5) * 0.02);
    for (const [name, spec] of Object.entries(SPECS)) {
      for (const len of ['short', 'long']) {
        const t = compilePlan(spec, len, { bpm, beats });
        assert.deepEqual(t.cutFrames, oldCuts(spec, t), `${name} ${len} ${bpm}`);
        // An empty hits list is the same as none.
        assert.deepEqual(compilePlan(spec, len, { bpm, beats, hits: [] }).cutFrames, t.cutFrames);
      }
    }
  }
  // A map without hits (a cached older one) is the same through the song source.
  for (const t of idx.tracks) {
    const m = maps[t.id];
    for (const [name, spec] of Object.entries(SPECS)) {
      const plain = compilePlan(spec, 'short', source(m, m.hook ?? 0, false));
      assert.deepEqual(plain.cutFrames, oldCuts(spec, plain), `${t.id} ${name} without hits`);
    }
  }
}

/* ---------- AC3: the rules, on a made-up song (120 BPM: a beat is 15 frames) ---------- */
{
  const beats = Array.from({ length: 90 }, (_, i) => i * 0.5);
  const flash = SPECS.flashcut; // a cut every 2 beats = 30 frames
  const cuts = (hits) => compilePlan(flash, 'short', { bpm: 120, beats, hits }).cutFrames;
  const base = cuts(undefined);
  // A roll of hits every 4 frames from frame 100 to 160: cuts on the hits, 9+ apart, none of the grid inside.
  const roll = Array.from({ length: 16 }, (_, i) => ({ t: (100 + i * 4) / FPS, kind: 'roll' }));
  const a = cuts(roll);
  const inside = a.filter((f) => f >= 100 && f <= 160);
  ok(inside.length >= 5 && inside.every((f) => (f - 100) % 4 === 0), 'roll cuts sit on hits');
  for (let i = 1; i < a.length; i++) ok(a[i] - a[i - 1] >= MIN_SEG_FRAMES, 'roll min segment');
  assert.deepEqual(a.filter((f) => f < 90), base.filter((f) => f < 90), 'before the roll: the grid');
  // A drop off the grid moves the nearest cut there; a drop between far cuts is added.
  const d1 = cuts([{ t: 64 / FPS, kind: 'drop' }]); // grid cut at 60: moved to 64 (62 would snap to the beat)
  ok(d1.includes(64) && !d1.includes(60), 'drop replaces the near grid cut');
  const d2 = cuts([{ t: 45 / FPS, kind: 'drop' }]); // 15 frames from the grid cuts at 30 and 60
  ok(d2.includes(45), 'drop is cut');
  for (let i = 1; i < d2.length; i++) ok(d2[i] - d2[i - 1] >= MIN_SEG_FRAMES, 'drop min segment');
  // An accent in a cut beat replaces it; in a beat without a cut it does nothing.
  const ac1 = cuts([{ t: 66 / FPS, kind: 'accent' }]); // beat 4 (frame 60) has a cut
  ok(ac1.includes(66) && !ac1.includes(60), 'accent replaces the cut of its beat');
  const ac2 = cuts([{ t: 82 / FPS, kind: 'accent' }]); // beat 5 (frame 75): no cut
  assert.deepEqual(ac2, base, 'accent in a beat without a cut changes nothing');
}

/* ---------- accent / drop snap to a beat within 2 frames ---------- */
{
  const beats = Array.from({ length: 90 }, (_, i) => i * 0.5); // 120 BPM: beat k at frame 15k
  const spec = SPECS.flashcut; // a cut every 2 beats
  const plan = (hits, s = spec) => compilePlan(s, 'short', { bpm: 120, beats, hits });
  // A drop 1 frame after beat 4 (frame 60) takes frame 60: the grid cut stays a beat cut.
  assert.ok(plan([{ t: 61 / FPS, kind: 'drop' }]).cutFrames.includes(60), 'drop snaps to the beat');
  assert.ok(!plan([{ t: 61 / FPS, kind: 'drop' }]).cutFrames.includes(61), 'and not beside it');
  // An accent 2 frames BEFORE beat 4 still replaces beat 4's cut (it lands in beat 3 by time, so only the snap finds beat 4).
  const acc = plan([{ t: 58 / FPS, kind: 'accent' }]).cutFrames;
  assert.ok(acc.includes(60) && !acc.includes(58), 'accent before the beat snaps to it');
  // Auto sees a downbeat: a drop at frame 120 (beat 8, a bar's first) +1 frame still gets the template's own pick.
  const t = plan([{ t: 121 / FPS, kind: 'drop' }]);
  assert.ok(t.cutFrames.includes(120) && autoFor(spec, t, t.cutFrames.indexOf(120), 0.5) === spec.autoPref, 'drop on a downbeat gets autoPref');
  // cutFrames always ascend.
  for (const hits of [[{ t: 61 / FPS, kind: 'drop' }, { t: 58 / FPS, kind: 'accent' }, { t: 1.5, kind: 'roll' }, { t: 1.6, kind: 'roll' }]]) {
    const c = plan(hits).cutFrames;
    assert.deepEqual(c, [...c].sort((a, b) => a - b));
  }
}

/* ---------- AC4: Baraat Trap ---------- */
{
  const m = maps['edm-baraat-trap'];
  const drop = m.sections.find((s) => s.kind === 'drop').start; // 13.2414
  for (const start of [0, 6.6207]) {
    for (const len of ['short', 'long']) {
      for (const [name, spec] of Object.entries(SPECS)) {
        if (spec.noCuts) continue;
        const src = source(m, start, true);
        const t = compilePlan(spec, len, src);
        const o = src.beats[0];
        const inRoll = t.cutFrames.filter((f) => f / FPS + o >= 9.9 && f / FPS + o <= 13.3);
        const dropF = Math.round((drop - o) * FPS);
        if (t.frames / FPS + o < 13.5) continue; // the window does not reach the drop
        ok(inRoll.length >= 4, `baraat ${name} ${len} from ${start}: ${inRoll.length} cuts in the roll`);
        // The drop is a cut, or the start of the end card when the reel ends there (Short from 6.62 s: its 4-beat end card starts on the drop).
        const edges = [...t.cutFrames, t.outroFrame];
        ok(edges.some((f) => Math.abs(f - dropF) <= 1), `baraat ${name} ${len} from ${start}: no cut at the drop (${dropF}) in ${t.cutFrames}, outro ${t.outroFrame}`);
        const before = compilePlan(spec, len, source(m, start, false)).cutFrames;
        console.log(`baraat ${name.padEnd(8)} ${len.padEnd(5)} from ${String(start).padEnd(6)}: ${before.length} cuts before, ${t.cutFrames.length} now, ${inRoll.length} in the roll, drop edge ${edges.filter((f) => Math.abs(f - dropF) <= 1)}`);
      }
    }
  }
}

/* ---------- AC5: every track ---------- */
let plans = 0;
let changed = 0;
for (const tr of idx.tracks) {
  const m = maps[tr.id];
  const starts = m.downbeats.filter((_, i) => i % 2 === 0);
  for (const start of starts) {
    for (const [name, spec] of Object.entries(SPECS)) {
      for (const len of ['short', 'long']) {
        const a = source(m, start, false);
        const b = source(m, start, true);
        if (a.beats.length < 8) continue;
        const without = compilePlan(spec, len, a);
        if (without.frames / FPS > m.length - a.beats[0] + 0.05) continue; // does not fit the song
        const t = compilePlan(spec, len, b);
        plans++;
        assert.equal(t.frames, without.frames, `${tr.id} ${name} ${len} @${start}: length changed`);
        assert.equal(t.bars, without.bars);
        assert.deepEqual(t.beatFrames, without.beatFrames);
        assert.equal(t.outroFrame, without.outroFrame);
        const bs = [...t.cutFrames, t.outroFrame];
        ok(t.cutFrames[0] === 0, 'first cut at 0');
        for (let i = 1; i < bs.length; i++) ok(bs[i] - bs[i - 1] >= MIN_SEG_FRAMES, `${tr.id} ${name} ${len} @${start}: segment ${bs[i] - bs[i - 1]} at ${bs[i - 1]}`);
        ok(t.cutFrames.every((f) => f < t.outroFrame), `${tr.id} ${name} ${len} @${start}: a cut after the outro`);
        if (spec.noCuts) assert.deepEqual(t.cutFrames, [0]);
        // Auto: same plan, same index -> same type (and a recompile gives the same plan).
        const again = compilePlan(spec, len, b);
        assert.deepEqual(again.cutFrames, t.cutFrames);
        const nb = t.outroFrame < t.frames ? t.cutFrames.length : t.cutFrames.length - 1;
        for (let ci = 1; ci <= nb; ci++) ok(autoFor(spec, t, ci, 0.7) === autoFor(spec, again, ci, 0.7), 'auto deterministic');
        if (JSON.stringify(t.cutFrames) !== JSON.stringify(without.cutFrames)) changed++;
      }
    }
  }
}
console.log(`${plans} plans over ${idx.tracks.length} tracks, ${changed} of them cut differently with hits`);
ok(changed > 0, 'hits changed no plan at all');
console.log('qa/hits.mjs: all checks passed');
