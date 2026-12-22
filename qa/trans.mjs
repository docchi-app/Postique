#!/usr/bin/env node
/*
 * Unit tests of the transitions core (src/engine/trans: schedule, length, auto). No browser: bundled with esbuild like qa/beat.mjs.
 *
 *   node qa/trans.mjs
 *
 * Shadow: boundaries() (now schedule-backed) equals the old cuts + end card. Rules: landing on the beat grid, unit, must/may, length table,
 * gap clamp, Auto pools (never twice in a row, differs from every named choice), rolls (Lively/Bold only, fill before the end card), loop seam.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'trans-')), 'trans.mjs');
await build({
  stdin: {
    contents: `export * from './src/engine/beat/plan'; export * from './src/engine/trans/schedule'; export * from './src/engine/trans/length'; export * from './src/engine/trans/auto'; export * from './src/engine/trans/types';`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
});
const T = await import(pathToFileURL(out).href);
const { compilePlan, boundaries, gridOf, schedule, rollSpans, rollList, lengthOf, autoPick, strengthOf, driftAt, MIN_CONF, AUTO_POOLS, GAP_CLAMP } = T;

let n = 0;
const ok = (c, m) => (n++, assert.ok(c, m));
const eq = (a, b, m) => (n++, assert.deepEqual(a, b, m));

// The 5 Reel templates' plan specs (as in src/templates).
const SPECS = {
  flashcut: { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'flash' },
  beatdump: { cutEvery: { short: 1, long: 1 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'whip' },
  countdown: { cutEvery: { short: 1, long: 1 }, outroAt: 4, noCuts: true, accents: 'beat', autoPref: 'zoom' },
  wrapped12: { cutEvery: { short: 2, long: 2 }, noCuts: true, outroBeats: { short: 2, long: 4 }, accents: 'beat', autoPref: 'flash' },
  ekdor: { cutEvery: { short: 1, long: 1 }, noCuts: true, accents: 'beat', autoPref: 'whip' },
};
// Declared change points (AC1 table): countdown 3 numbers + reveal; wrapped12 cover->12 months->end = 13; ekdor 5 stations, no end card.
const DECLS = {
  countdown: () => [1, 2, 3].map((at) => ({ kind: 'step', scope: 'full', at, keep: 'must' })).concat([{ kind: 'end', scope: 'full', at: 4, keep: 'must', land: 'down' }]),
  wrapped12: (len, t) => [...Array.from({ length: 12 }, (_, k) => ({ kind: 'step', scope: 'local', at: 2 + k * 1, keep: 'must' })), { kind: 'end', scope: 'full', at: t.beatFrames.length - 1 - SPECS.wrapped12.outroBeats[len], keep: 'must', land: 'down' }],
  ekdor: () => [2, 4, 6, 8, 10].map((at) => ({ kind: 'frame', scope: 'full', at, keep: 'must' })),
};
const BPMS = [60, 80, 104, 124, 150, 151, 157, 170];
const STRENGTHS = ['calm', 'lively', 'bold'];
const NAMED = ['cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];
const srcOf = (name, spec, len, t) => {
  if (DECLS[name]) return { kind: 'decls', decls: DECLS[name](len, t) };
  const nb = t.beatFrames.length - 1;
  const ob = spec.outroBeats ? nb - spec.outroBeats[len] : undefined;
  return { kind: 'grid', cutEvery: spec.cutEvery[len], outroBeat: ob, noCuts: spec.noCuts };
};

function checkSchedule(s, g, ctx) {
  const lands = s.changes.map((c) => c.land);
  ok(lands.every((l, i) => l > 0 && l <= g.frames && (i === 0 || l > lands[i - 1])), `${ctx}: lands rise inside the reel ${lands}`);
  s.changes.forEach((c, i) => {
    const gap = c.land - (i ? lands[i - 1] : 0);
    ok(c.len >= 0 && c.len <= Math.floor(GAP_CLAMP * gap), `${ctx}: len ${c.len} within 0.45 of gap ${gap}`);
    ok(c.len <= c.land, `${ctx}: window starts after 0`);
    const nxt = s.changes[i + 1];
    ok(c.tail >= 0 && (!nxt || c.land + c.tail <= nxt.land - nxt.len), `${ctx}: tail ${c.tail} stays out of next window`);
    ok(c.tail === 0 || ['flash', 'zoom', 'glitch'].includes(c.type), `${ctx}: only punch types keep a tail`);
    if (s.music && !c.offGrid) ok(g.beatFrames.includes(c.land), `${ctx}: land ${c.land} is a beat frame`);
  });
}

// ---- 1. Shadow: boundaries() equals the compiled plan's cuts + end card, fixed and music ----
let shadow = 0;
for (const [name, spec] of Object.entries(SPECS)) for (const len of ['short', 'long']) for (const bpm of [undefined, ...BPMS]) {
  const t = compilePlan(spec, len, bpm ? { bpm } : undefined);
  const want = t.outroFrame < t.frames ? [...t.cutFrames.slice(1), t.outroFrame] : t.cutFrames.slice(1);
  eq(boundaries(t), want, `shadow ${name} ${len} ${bpm}`);
  shadow++;
}

// ---- 2. Length table ----
eq(lengthOf('fade', 'calm', 30), { len: 15, tail: 0 }, 'calm 60 bpm');
eq(lengthOf('fade', 'calm', 100), { len: 18, tail: 0 }, 'calm cap 18');
eq(lengthOf('fade', 'calm', 6), { len: 6, tail: 0 }, 'calm floor 6');
eq(lengthOf('zoom', 'lively', 15), { len: 6, tail: 2 }, 'lively 120 bpm');
eq(lengthOf('slide', 'lively', 15), { len: 6, tail: 0 }, 'lively slide no tail');
eq(lengthOf('fade', 'lively', 60), { len: 12, tail: 0 }, 'lively cap 12');
eq(lengthOf('flash', 'bold', 10), { len: 3, tail: 3 }, 'bold floor 3 + tail 3');
eq(lengthOf('whip', 'bold', 60), { len: 6, tail: 0 }, 'bold cap 6');
eq(lengthOf('cut', 'bold', 15), { len: 0, tail: 0 }, 'cut none');

// ---- 3. Every template x BPM x length x strength x music state ----
const GRIDS = [];
for (const [name, spec] of Object.entries(SPECS)) for (const len of ['short', 'long']) {
  for (const bpm of [undefined, ...BPMS]) GRIDS.push({ name, spec, len, bpm, label: `${bpm ?? 'fixed'}` });
  GRIDS.push({ name, spec, len, bpm: 124, conf: 0.5, label: 'lowconf' });
}
let sched = 0;
for (const G of GRIDS) {
  const t = compilePlan(G.spec, G.len, G.bpm ? { bpm: G.bpm } : undefined);
  const g = { ...gridOf(t), ...(G.conf !== undefined ? { conf: G.conf } : {}) };
  for (const st of STRENGTHS) for (const choice of ['auto', 'fade', 'zoom']) {
    const ctx = `${G.name} ${G.len} ${G.label} ${st} ${choice}`;
    const s = schedule(srcOf(G.name, G.spec, G.len, t), g, { choice, strength: st, seed: 0 });
    checkSchedule(s, g, ctx);
    eq(s.hash, schedule(srcOf(G.name, G.spec, G.len, t), g, { choice, strength: st, seed: 0 }).hash, `${ctx}: deterministic`);
    // AC1 counts
    const c = s.changes;
    if (G.name === 'countdown') eq(c.length, 4, `${ctx}: countdown = 3 numbers + reveal`);
    if (G.name === 'wrapped12') eq(c.length, 13, `${ctx}: wrapped12 = 12 months + end (must never dropped)`);
    if (G.name === 'ekdor') eq(c.length, 5, `${ctx}: ekdor = 5 stations, no end card`);
    if (G.name === 'wrapped12') ok(c.filter((x) => x.kind === 'step').every((x) => x.type === 'cut'), `${ctx}: month labels are local = timing only`);
    // Tempo: > 150 Calm = every 2nd beat on photo cuts; Lively/Bold keep the template's stride
    if (G.name === 'beatdump' && G.bpm > 150 && !G.conf) {
      const photos = c.filter((x) => x.kind === 'photo');
      const bi = photos.map((x) => x.beat);
      if (st === 'calm') ok(bi.every((b, i) => b % 2 === 0 && (!i || b - bi[i - 1] >= 2)), `${ctx}: calm every 2nd beat ${bi}`);
      else ok(bi.every((b, i) => !i || b - bi[i - 1] === 1), `${ctx}: ${st} every beat ${bi}`);
    }
    // AC3 on templates with >= 3 changes: Auto uses >= 2 types, never the same twice in a row, differs from each named choice
    if (choice === 'auto' && c.filter((x) => x.scope === 'full').length >= 3) {
      const ty = c.filter((x) => x.scope === 'full').map((x) => x.type + (x.dir ?? ''));
      checkPhrases(c, g, st, ctx);
      for (const nm of NAMED) ok(ty.some((x) => x !== nm) || c.every((x) => !x.auto || x.drift > 1), `${ctx}: differs from ${nm} (types or drift)`);
    }
    sched++;
  }
}

/** tc-s2b: Auto = one type per phrase (2 bars), a new phrase differs from the last; fast gaps (< 15 f) hard edges only, windows <= 0.2 of the gap (min 2 f). */
function checkPhrases(c, g, st, ctx) {
  const HARD = new Set(['cut', 'zoom', 'flash', 'whip']);
  const barOf = (b) => (g.downs ? Math.max(0, g.downs.filter((d) => d <= b).length - 1) : Math.floor(Math.max(0, b) / 4));
  const body = c.filter((x) => x.scope === 'full' && !x.roll && !x.own && x.kind !== 'end');
  let last, lastPh = -1, lastFastOnly = true;
  for (const x of body) {
    const ph = Math.floor(barOf(g.beatFrames.findLastIndex((f) => f <= x.land)) / 2);
    const key = x.type + (x.dir ?? '');
    const i = c.indexOf(x);
    const gp = x.land - (i ? c[i - 1].land : 0);
    const gn = c[i + 1] ? c[i + 1].land - x.land : Infinity;
    if (ph === lastPh && last !== undefined) ok(key === last || Math.min(gp, gn) < 15, `${ctx}: same phrase keeps its type (${last} -> ${key} at ${x.land})`);
    else if (last !== undefined) ok(key !== last, `${ctx}: new phrase differs from the last (${key} twice at ${x.land})`);
    last = key; lastPh = ph;
  }
  for (const x of c) {
    const i = c.indexOf(x);
    const gp = x.land - (i ? c[i - 1].land : 0);
    const gn = c[i + 1] ? c[i + 1].land - x.land : Infinity;
    if (x.scope !== 'full' || x.own) continue;
    if (Math.min(gp, gn) < 15 && st !== 'calm' && x.auto) ok(HARD.has(x.type), `${ctx}: ${x.type} at ${x.land} in a fast gap ${gp}/${gn}`);
    if (gp < 15 && x.len > 0) ok(x.len <= Math.max(2, Math.floor(0.2 * gp)), `${ctx}: window ${x.len} over 0.2 of the gap ${gp}`);
  }
}

// ---- 4. Must changes never dropped: wrapped12 at 160/170 Short; may dropped first ----
{
  const t = compilePlan(SPECS.wrapped12, 'short', { bpm: 170 });
  const tight = [...Array.from({ length: 12 }, (_, k) => ({ kind: 'step', scope: 'local', at: 1 + k * 0.5, keep: 'must' })), { kind: 'end', scope: 'full', at: 8, keep: 'must', land: 'down' }];
  const s = schedule({ kind: 'decls', decls: tight }, gridOf(t), { choice: 'fade', strength: 'lively' });
  eq(s.changes.length, 13, 'wrapped12 170 Short: 13');
  ok(s.changes.some((c) => c.offGrid === 'half'), 'wrapped12 170 Short: needed half beats');
  const mix = [{ kind: 'step', scope: 'full', at: 1, keep: 'must' }, { kind: 'photo', scope: 'full', at: 1, keep: 'may' }, { kind: 'photo', scope: 'full', at: 1.4, keep: 'may' }, { kind: 'step', scope: 'full', at: 8, keep: 'must' }];
  const s2 = schedule({ kind: 'decls', decls: mix }, gridOf(compilePlan(SPECS.flashcut, 'short', { bpm: 124 })), { choice: 'fade', strength: 'lively' });
  eq(s2.changes.map((c) => c.kind), ['step', 'step'], 'may changes on a taken beat or too close are dropped');
}
// A must change lands on the downbeat when asked
{
  const t = compilePlan(SPECS.countdown, 'short', { bpm: 124 });
  const s = schedule({ kind: 'decls', decls: DECLS.countdown() }, gridOf(t), { choice: 'zoom', strength: 'bold' });
  const last = s.changes[3];
  ok(last.down && last.beat % 4 === 0, 'countdown reveal on a downbeat');
  const dn = schedule({ kind: 'decls', decls: [{ kind: 'end', scope: 'full', at: 5, keep: 'must', land: 'down' }] }, { ...gridOf(t), downs: [2, 6, 10, 14] }, { choice: 'cut', strength: 'calm' });
  eq(dn.changes[0].beat, 6, 'song downbeats used (nearest to 5, ties later)');
}

// ---- 5. Creator docs: 2 / 6 / 12 frames, music and none, loop seam ----
const frameSeconds = (k) => (k <= 2 ? 5 : k <= 4 ? 4 : k <= 6 ? 3 : k <= 10 ? 2.4 : 24 / k);
for (const k of [2, 6, 12]) for (const bpm of [undefined, 60, 104, 124, 150, 157, 170]) for (const st of STRENGTHS) for (const choice of ['auto', 'fade']) {
  const t = compilePlan(SPECS.flashcut, 'long', bpm ? { bpm } : undefined);
  const g = gridOf(t);
  const beatSec = 60 / (bpm ?? 80);
  const bars = Math.max(1, Math.round(frameSeconds(k) / (4 * beatSec)));
  const decls = Array.from({ length: k - 1 }, (_, j) => ({ kind: 'frame', scope: 'full', at: (j + 1) * bars * 4, keep: 'must', land: 'down' }));
  const ctx = `creator ${k} ${bpm ?? 'none'} ${st} ${choice}`;
  const s = schedule({ kind: 'decls', decls }, g, { choice, strength: st, creator: true, loop: true });
  ok(s.changes.length === k - 1 || (g.beatFrames.length - 1) / (bars * 4) < k, `${ctx}: n-1 changes ${s.changes.length}`);
  ok(s.loopSeam && s.loopSeam.land === g.frames && s.loopSeam.len <= Math.floor(GAP_CLAMP * (g.frames - (s.changes.at(-1)?.land ?? 0))), `${ctx}: loop seam`);
  checkSchedule(s, g, ctx);
  if (choice === 'auto') {
    ok(s.changes.every((c) => c.drift === 1), `${ctx}: creator Auto has no drift`);
    if (st === 'lively' && s.changes.length >= 2) ok(s.changes[0].type === 'fade' && s.changes[1].type === 'fade', `${ctx}: dissolve-led`);
  }
  sched++;
}
// Creator no music: virtual beat 0.75 s = 22.5 f -> Lively fade = 9 f = fix-3's 0.3 s dissolve
eq(lengthOf('fade', 'lively', 22.5).len, 9, 'Creator Lively no music = 9 f fade');

// ---- 6. Rolls ----
{
  const t = compilePlan(SPECS.flashcut, 'short', { bpm: 124 });
  const g = gridOf(t);
  const fill = Array.from({ length: 8 }, (_, i) => t.outroFrame - 24 + i * 3); // the last ~1 s before the end card, 3 f apart
  const thin = Array.from({ length: 8 }, (_, i) => t.outroFrame - 36 + i * 5);
  const base = { kind: 'grid', cutEvery: 2, outroBeat: t.beatFrames.indexOf(t.outroFrame) };
  const calm = schedule(base, g, { choice: 'auto', strength: 'calm', rolls: [thin] });
  eq(calm.rolls, [], 'calm ignores rolls');
  ok(!calm.changes.some((c) => c.roll), 'calm: no roll changes');
  for (const st of ['lively', 'bold']) {
    const s = schedule(base, g, { choice: 'auto', strength: st, rolls: [thin], photos: 5 });
    ok(s.rolls.length >= 6, `${st}: roll hits become changes (${s.rolls.length})`);
    const rc = s.changes.filter((c) => c.roll);
    ok(rc.every((c) => c.len <= 2 && c.land < t.outroFrame), `${st}: roll windows <= 2 f, before the end card`);
    ok(rc.some((c) => c.repeat), `${st}: out of photos = repeat-punch`);
    ok(rc.filter((c) => c.repeat).every((c) => c.type === 'zoom' || c.type === 'flash'), `${st}: repeat is a punch`);
    ok(s.changes.some((c) => c.kind === 'end' && c.land === t.outroFrame), `${st}: end card kept`);
    checkSchedule({ ...s, music: false }, g, `roll ${st}`);
    const no = schedule(base, g, { choice: 'auto', strength: st });
    ok(s.changes.length > no.changes.length, `${st}: more changes in the fill`);
    ok(schedule(base, g, { choice: 'auto', strength: st, rolls: [thin], photos: 5 }).hash === s.hash, `${st}: roll deterministic`);
  }
  ok(fill.length === 8, 'fill fixture');
  const hits = thin.map((f) => ({ t: f / 30, kind: 'roll' })).concat([{ t: 3, kind: 'drop' }, { t: 0.2, kind: 'roll' }]);
  const spans = rollSpans(hits, 0.484);
  eq(spans.length, 1, 'a lone roll hit is no roll');
  const rl = rollList(hits, 0.484, t.outroFrame / 30);
  ok(rl.length === 1 && rl[0].beforeEnd === true && rl[0].hits.length === 8, 'fill ending within a beat of the end card is flagged');
  // fixed grid: rolls are for music only
  const fx = schedule({ kind: 'grid', cutEvery: 2, outroBeat: 12 }, gridOf(compilePlan(SPECS.flashcut, 'short')), { choice: 'auto', strength: 'bold', rolls: [thin] });
  eq(fx.rolls, [], 'no music: rolls ignored');
}

// ---- 7. Auto details ----
{
  for (const st of STRENGTHS) {
    let prev;
    for (let i = 0; i < 40; i++) { const p = autoPick(i, st, prev, { seed: 3 }); ok(p.type !== prev, `auto ${st} ${i} no repeat`); prev = p.type; }
    eq(autoPick(5, st, undefined, { end: true }).type, AUTO_POOLS[st][0].type, `auto ${st}: end card = pool[0]`);
  }
  eq(strengthOf({ creator: 'bold', reel: 'calm' }), 'bold', 'strength: creator first');
  eq(strengthOf({ reel: 'calm', song: 'bold' }), 'calm', 'strength: reel choice over song tag');
  eq(strengthOf({ song: 'bold' }), 'bold', 'strength: song tag');
  eq(strengthOf({ creator: 'none' }), 'lively', 'strength: default Lively');
  const c = { land: 100, len: 10, tail: 2, drift: 1.03 };
  ok(driftAt(c, 89) === 1 && Math.abs(driftAt(c, 100) - 1.03) < 1e-9 && driftAt(c, 102) === 1, 'drift only inside the window, 1.03 at land');
  ok(MIN_CONF === 1.25, 'MIN_CONF mirrors hits.ts');
}

console.log(`trans OK: ${n} checks, ${shadow} shadow plans, ${sched} schedules`);
