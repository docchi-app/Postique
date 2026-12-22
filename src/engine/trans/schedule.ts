import { FPS } from '../beat/types';
import { autoPick, AUTO_DRIFT, FAST_GAP, FAST_SHARE, HARD, type Pick } from './auto';
import { GAP_CLAMP, lengthOf } from './length';
import { MIN_CONF, type Change, type ChangeDecl, type ChangeKind, type ChangeScope, type ChangeSource, type Concrete, type Grid, type Schedule, type ScheduleOpts, type Strength } from './types';

/** Shortest a photo may show between two changes (frames); a `may` change that would make a shorter one is dropped. Same as plan.ts MIN_SEG_FRAMES. */
export const MIN_GAP = 9;
/** Roll hits closer than this are thinned (a fill's 16ths at 150 BPM are 6 frames apart). */
const ROLL_GAP = 4;
/** A roll change's window is at most this long: a hard cut or a 2 f flash. */
const ROLL_LEN = 2;
const BEAT_SPAN = 1; // a roll hit is part of a span while the hits are at most a beat apart

export const isMusic = (g: Grid) => !g.fixed && (g.conf === undefined || g.conf >= MIN_CONF);
/** Beats a template's cut takes at least: Calm above 150 BPM lands every 2nd beat; Lively and Bold keep the template's own (D-088). */
export const unitFor = (g: Grid, strength: Strength): 1 | 2 => (isMusic(g) && g.bpm > 150 && strength === 'calm' ? 2 : 1);

/** Frame of a (fractional) beat position. Past the last beat the last spacing goes on. */
export function frameAtBeat(bf: number[], x: number): number {
  const n = bf.length - 1;
  const i = Math.min(n - 1, Math.max(0, Math.floor(x + 1e-9)));
  return Math.round(bf[i] + (x - i) * (bf[i + 1] - bf[i]));
}
const beatOfFrame = (bf: number[], f: number) => {
  let lo = 0, hi = bf.length - 1, at = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (bf[m] <= f) (at = m), (lo = m + 1);
    else hi = m - 1;
  }
  return at;
};

/** Roll spans of a song's hits: runs of 2+ roll hits at most `beatSec` apart. Times in the hits' own unit. Shared by the schedule and the waveform strips. */
export function rollSpans(hits: { t: number; kind: string }[], beatSec: number): number[][] {
  const ts = hits.filter((h) => h.kind === 'roll').map((h) => h.t).sort((a, b) => a - b);
  const out: number[][] = [];
  for (let i = 0; i < ts.length; ) {
    let j = i;
    while (j + 1 < ts.length && ts[j + 1] - ts[j] <= beatSec + 1e-9) j++;
    if (j > i) out.push(ts.slice(i, j + 1));
    i = j + 1;
  }
  return out;
}
/** The fill list S4 draws as strips: whole-song spans in seconds, with whether the fill ends within a beat of `endT` (an end card / section end counts, D-089). */
export const rollList = (hits: { t: number; kind: string }[], beatSec: number, endT?: number) =>
  rollSpans(hits, beatSec).map((h) => ({ from: h[0], to: h[h.length - 1], hits: h, beforeEnd: endT !== undefined && endT - h[h.length - 1] <= beatSec * BEAT_SPAN + 1e-9 && endT >= h[h.length - 1] }));

type P = { kind: ChangeKind; scope: ChangeScope; keep: 'must' | 'may'; land: number; beat: number; off?: 'half' | 'squeezed'; roll?: boolean; repeat?: boolean; own?: boolean };

/** Expand a grid source into declarations. In music the strides follow `unit`. */
function declsOf(src: Extract<ChangeSource, { kind: 'grid' }>, g: Grid, unit: number): ChangeDecl[] {
  const nb = g.beatFrames.length - 1;
  const end = src.outroBeat !== undefined && src.outroBeat < nb ? src.outroBeat : undefined;
  const stride = Math.max(src.cutEvery, unit === 2 ? 2 : 1);
  const out: ChangeDecl[] = [];
  for (let b = stride; !src.noCuts && b < (end ?? nb); b += stride) out.push({ kind: 'photo', scope: 'full', at: b, keep: 'may' });
  if (end !== undefined) out.push({ kind: 'end', scope: 'full', at: end, keep: 'must' });
  return out;
}

/** Land declared changes on the grid. Music: whole beats (downbeats for `land: 'down'`), must changes never dropped (whole beat, then half beat, then squeezed). */
function place(decls: ChangeDecl[], g: Grid): P[] {
  const bf = g.beatFrames;
  const nb = bf.length - 1;
  const ds = [...decls].sort((a, b) => a.at - b.at);
  if (!isMusic(g)) {
    // Template timing: the declared position as is, kept strictly rising.
    const out: P[] = [];
    for (const d of ds) {
      const land = frameAtBeat(bf, d.at);
      if (land <= (out.length ? out[out.length - 1].land : 0) || land >= g.frames + 1) continue;
      out.push({ kind: d.kind, scope: d.scope, keep: d.keep, land, beat: beatOfFrame(bf, land), ...(d.own ? { own: true } : {}) });
    }
    return out;
  }
  const downs = g.downs ?? Array.from({ length: Math.ceil(nb / 4) + 1 }, (_, i) => i * 4);
  const want = (d: ChangeDecl) => {
    if (d.land === 'down') {
      let best = downs[0] ?? 0;
      for (const x of downs) if (Math.abs(x - d.at) < Math.abs(best - d.at) || (Math.abs(x - d.at) === Math.abs(best - d.at) && x > best)) best = x;
      return best;
    }
    return Math.floor(d.at + 0.5 + 1e-9);
  };
  const musts = ds.filter((d) => d.keep === 'must');
  const mays = ds.filter((d) => d.keep === 'may');
  const placed: P[] = [];
  if (musts.length) {
    // Positions in half beats. Try whole beats (step 2), then half beats (step 1).
    const w = musts.map((d) => want(d) * 2);
    let pos: number[] | undefined;
    for (const step of [2, 1]) {
      const j = [...w];
      for (let k = 0; k < j.length; k++) j[k] = Math.max(j[k], k ? j[k - 1] + step : step);
      // The end card is anchored at its own beat (the plan put it there); earlier changes give way to it, never the other way round.
      const top = 2 * (nb - 1);
      for (let k = j.length - 1; k >= 0; k--) j[k] = Math.min(j[k], musts[k].kind === 'end' ? w[k] : top, k < j.length - 1 ? j[k + 1] - step : top);
      if (j[0] >= step) { pos = j; break; }
    }
    if (pos) {
      pos.forEach((h, k) => {
        const half = h % 2 === 1;
        const land = half ? Math.round((bf[(h - 1) / 2] + bf[(h + 1) / 2]) / 2) : bf[h / 2];
        const d = musts[k];
        placed.push({ kind: d.kind, scope: d.scope, keep: 'must', land, beat: half ? -1 : h / 2, ...(half ? { off: 'half' as const } : {}), ...(d.own ? { own: true } : {}) });
      });
    } else {
      // Not even half beats fit: share the time in equal frames.
      const lo = 2, hi = Math.max(lo + musts.length, g.frames - 1);
      musts.forEach((d, k) => placed.push({ kind: d.kind, scope: d.scope, keep: 'must', land: Math.round(lo + ((hi - lo) * (k + 1)) / musts.length), beat: -1, off: 'squeezed', ...(d.own ? { own: true } : {}) }));
    }
  }
  const endLand = Math.min(Infinity, ...placed.filter((p) => p.kind === 'end').map((p) => p.land));
  for (const d of mays) {
    const j = want(d);
    if (j <= 0 || j >= nb) continue;
    const land = bf[j];
    if (land >= endLand) continue;
    if (placed.some((p) => Math.abs(p.land - land) < MIN_GAP)) continue;
    placed.push({ kind: d.kind, scope: d.scope, keep: 'may', land, beat: j, ...(d.own ? { own: true } : {}) });
  }
  return placed.sort((a, b) => a.land - b.land);
}

const fnv = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) (h ^= s.charCodeAt(i)), (h = Math.imul(h, 16777619));
  return (h >>> 0).toString(36);
};

/**
 * The one schedule preview, export, tiles and QA read. Pure. Windows sit wholly before `land` (a punch type keeps a short tail after),
 * length from the beat grid and strength, clamped to 0.45 of the gap to the previous change.
 */
export function schedule(src: ChangeSource, g: Grid, o: ScheduleOpts): Schedule {
  const music = isMusic(g);
  const unit = unitFor(g, o.strength);
  let ps: P[];
  if (src.kind === 'fixed') ps = src.points.map((q) => ({ kind: q.kind, scope: q.scope ?? 'full', keep: q.keep ?? 'may', land: q.land, beat: beatOfFrame(g.beatFrames, q.land), ...(q.own ? { own: true } : {}), ...(q.roll ? { roll: true } : {}) })).map((q) => ({ ...q, beat: g.beatFrames[q.beat] === q.land ? q.beat : -1 }));
  else ps = place(src.kind === 'grid' ? declsOf(src, g, unit) : src.decls, g);

  // Rolls: Lively and Bold change on every roll hit; Calm ignores them.
  const used: number[] = [];
  if (music && o.strength !== 'calm' && o.rolls?.length && src.kind !== 'fixed') {
    const endLand = Math.min(Infinity, ...ps.filter((p) => p.kind === 'end').map((p) => p.land));
    for (const span of o.rolls) {
      const a = span[0], b = span[span.length - 1];
      ps = ps.filter((p) => !(p.keep === 'may' && p.scope === 'full' && p.land >= a && p.land <= b));
      let k = 0;
      for (const f of span) {
        if (f <= 0 || f >= Math.min(endLand, g.frames)) continue;
        if (ps.some((p) => Math.abs(p.land - f) < ROLL_GAP)) continue;
        const repeat = o.photos !== undefined && k >= o.photos;
        ps.push({ kind: 'photo', scope: 'full', keep: 'may', land: f, beat: beatOfFrame(g.beatFrames, f), roll: true, ...(repeat ? { repeat: true } : {}) });
        used.push(f);
        k++;
      }
    }
    ps.sort((x, y) => x.land - y.land);
  }

  // Types, lengths.
  const beatLen = (land: number) => {
    const k = beatOfFrame(g.beatFrames, land - 1);
    return k >= 0 && k < g.beatFrames.length - 1 ? g.beatFrames[k + 1] - g.beatFrames[k] : (FPS * 60) / g.bpm;
  };
  const changes: Change[] = [];
  let prev: Concrete | undefined;
  let prevLand = 0;
  // Auto keeps ONE type per phrase (2 bars) and switches only at the first change of a new phrase (tc-s2b rule 1). Roll, own and local changes sit outside it.
  const barOf = (b: number) => (g.downs ? Math.max(0, g.downs.filter((d) => d <= b).length - 1) : Math.floor(Math.max(0, b) / 4));
  let phrase = -1;
  let phrasePick: Pick | undefined;
  let phrases = 0;
  ps.forEach((q, i) => {
    const gapPrev = q.land - prevLand;
    const gapNext = i + 1 < ps.length ? ps[i + 1].land - q.land : Infinity;
    const fast = Math.min(gapPrev, gapNext) < FAST_GAP;
    const down = q.beat >= 0 && (g.downs ? g.downs.includes(q.beat) : q.beat % 4 === 0);
    let type: Concrete;
    let dir: 'up' | undefined;
    let auto = false;
    if (q.scope === 'local' || q.own) type = 'cut';
    else if (q.repeat) type = changes.filter((c) => c.repeat).length % 2 ? 'flash' : 'zoom';
    else if (o.choice === 'auto') {
      auto = true;
      let pick: Pick;
      if (q.roll) pick = { type: (o.strength === 'bold' ? 'flash' : 'cut') as Concrete };
      else if (o.creator || q.kind === 'end') pick = autoPick(i, o.strength, prev, { end: q.kind === 'end', seed: o.seed, creator: o.creator, strongBeat: down, fast });
      else {
        const ph = Math.floor(barOf(beatOfFrame(g.beatFrames, q.land)) / 2);
        if (!phrasePick || ph !== phrase || (fast && !HARD.has(phrasePick.type) && o.strength !== 'calm')) {
          phrasePick = autoPick(phrases++, o.strength, prev, { seed: o.seed, strongBeat: down, fast });
          phrase = ph;
        }
        pick = phrasePick;
      }
      type = pick.type;
      dir = pick.dir;
    } else type = o.choice;
    if (q.scope !== 'local' && !q.own) prev = type;
    let { len, tail } = lengthOf(q.scope === 'local' || q.own ? 'fade' : type, o.strength, beatLen(q.land));
    if (q.roll) len = Math.min(len, ROLL_LEN);
    len = Math.min(len, Math.floor(GAP_CLAMP * gapPrev));
    // Fast gap (< 0.5 s): the window is at most 0.2 of the gap, 2 frames at least (never over the 0.45 clamp).
    if (fast && len > 0 && gapPrev < FAST_GAP) len = Math.min(len, Math.max(2, Math.floor(FAST_SHARE * gapPrev)), Math.max(1, Math.floor(GAP_CLAMP * gapPrev)));
    if (type === 'cut') len = q.scope === 'local' || q.own ? len : 0;
    prevLand = q.land;
    changes.push({ i, kind: q.kind, scope: q.scope, land: q.land, len, tail, type, ...(dir ? { dir } : {}), auto, drift: auto && !o.creator ? AUTO_DRIFT : 1, beat: q.beat, down, ...(q.off ? { offGrid: q.off } : {}), ...(q.own ? { own: true } : {}), ...(q.roll ? { roll: true } : {}), ...(q.repeat ? { repeat: true } : {}) });
  });
  // A tail never runs into the next window.
  for (let i = 0; i < changes.length; i++) {
    const n = changes[i + 1];
    changes[i].tail = Math.max(0, Math.min(changes[i].tail, n ? n.land - n.len - changes[i].land : g.frames - changes[i].land));
  }
  let loopSeam: Change | undefined;
  if (o.loop && changes.length) {
    const last = changes[changes.length - 1].land;
    const type: Concrete = o.choice === 'auto' ? autoPick(changes.length, o.strength, prev, { seed: o.seed, creator: o.creator, strongBeat: true }).type : o.choice;
    const l = lengthOf(type, o.strength, beatLen(g.frames));
    loopSeam = { i: changes.length, kind: 'frame', scope: 'full', land: g.frames, len: Math.min(l.len, Math.floor(GAP_CLAMP * (g.frames - last))), tail: 0, type, auto: o.choice === 'auto', drift: 1, beat: g.beatFrames.length - 1, down: true };
  }
  const hash = fnv(changes.concat(loopSeam ? [loopSeam] : []).map((c) => `${c.land},${c.len},${c.tail},${c.type},${c.dir ?? ''}`).join('|') + `|${g.frames}`);
  return { changes, frames: g.frames, unit, music, ...(loopSeam ? { loopSeam } : {}), rolls: used, hash };
}

/** Auto drift scale at frame `f` of a change's window (1 outside it, rising to `drift` at `land`). Auto only. */
export function driftAt(c: Change, f: number): number {
  if (c.drift === 1 || c.len <= 0 || f < c.land - c.len || f >= c.land + c.tail) return 1;
  return 1 + (c.drift - 1) * Math.min(1, (f - (c.land - c.len)) / c.len);
}
