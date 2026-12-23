import { schedule } from '../trans/schedule';
import type { ChangeKind, Grid, Schedule } from '../trans/types';
import { FPS, type BeatPlanSpec, type BeatSource, type BeatTiming, type Hit, type ReelLen } from './types';

/** Seconds a cut lasts with no music: every cut is exactly this long (0.8 s = 24 frames). */
export const GRID_SEC = 0.8;
/** The shortest a segment may be; a cut that would make a shorter one is dropped (9 frames at 30 fps). */
export const MIN_SEG_FRAMES = 9;
/** Lengths worth aiming for and the range each must land in (seconds). */
const AIM = { short: { target: 9, lo: 8, hi: 10, cap: 10.5 }, long: { target: 17.5, lo: 15, hi: 20, cap: 20 } } as const;

/** What a cut candidate is worth when two are closer than MIN_SEG_FRAMES: the higher one stays. */
const PRI_GRID = 1;
const PRI_HIT = 2;
const PRI_DROP = 3;
type Cand = { f: number; pri: number; /** Where the cut goes instead if this one loses (an accent that replaced a grid cut). */ alt?: number };

/**
 * The cuts of a reel whose song has hits (B-048), as frames after 0. The beat grid (every `cutEvery` beats) is the base; on top of it
 *   - inside a roll (a run of `roll` hits at most a beat apart) the grid is off and the cuts are the roll's hits, thinned to MIN_SEG_FRAMES apart;
 *   - a `drop` always cuts: it replaces the nearest grid cut when that is within half a cut length, else it is added;
 *   - an `accent` replaces the grid cut of the beat it falls in (and does nothing where the beat has no cut).
 * Where two cuts are closer than MIN_SEG_FRAMES the higher-ranked one stays (drop, then roll / accent, then grid), else the earlier.
 * With no hits this is exactly the old grid walk. `grid` and `hits` are already inside 0 < f < outroFrame.
 */
function hitCuts(grid: number[], hits: { f: number; kind: Hit['kind'] }[], beatFrames: number[], cutEvery: number, beatSec: number): number[] {
  const nb = beatFrames.length - 1;
  const rolls = hits.filter((h) => h.kind === 'roll').map((h) => h.f);
  const spans: [number, number][] = [];
  const maxGap = beatSec * FPS;
  for (let i = 0; i < rolls.length; ) {
    let j = i;
    while (j + 1 < rolls.length && rolls[j + 1] - rolls[j] <= maxGap) j++;
    if (j > i) spans.push([rolls[i], rolls[j]]);
    i = j + 1;
  }
  const inSpan = (f: number) => spans.some(([a, b]) => f >= a && f <= b);
  const cands = new Map<number, Cand>(); // by frame
  const add = (c: Cand) => {
    const old = cands.get(c.f);
    if (!old || old.pri < c.pri) cands.set(c.f, c);
  };
  for (const f of grid) if (!inSpan(f)) add({ f, pri: PRI_GRID });
  for (const h of hits) {
    if (h.kind === 'roll') {
      if (inSpan(h.f)) add({ f: h.f, pri: PRI_HIT }); // a lone roll hit is no roll
    }
    else if (h.kind === 'drop') {
      let near: number | undefined;
      for (const g of cands.keys()) if (cands.get(g)!.pri === PRI_GRID && (near === undefined || Math.abs(g - h.f) < Math.abs(near - h.f))) near = g;
      const replaces = near !== undefined && Math.abs(near - h.f) <= (cutEvery * beatSec * FPS) / 2;
      if (replaces) cands.delete(near!);
      add({ f: h.f, pri: PRI_DROP, ...(replaces ? { alt: near } : {}) });
    } else if (h.kind === 'accent') {
      // An accent: the grid cut of its beat, if that beat has one.
      let j = 0;
      while (j + 1 < nb && beatFrames[j + 1] <= h.f) j++;
      const g = beatFrames[j];
      if (j > 0 && j % cutEvery === 0 && cands.get(g)?.pri === PRI_GRID && !inSpan(h.f)) {
        cands.delete(g);
        add({ f: h.f, pri: PRI_HIT, alt: g });
      }
    }
  }
  const out: Cand[] = [{ f: 0, pri: Infinity }];
  const place = (c: Cand): boolean => {
    const near = out.filter((o) => Math.abs(c.f - o.f) < MIN_SEG_FRAMES);
    if (near.some((o) => o.pri >= c.pri)) return false;
    for (const o of near) out.splice(out.indexOf(o), 1);
    out.push(c);
    return true;
  };
  for (const c of [...cands.values()].sort((a, b) => a.f - b.f)) if (!place(c) && c.alt !== undefined) place({ f: c.alt, pri: PRI_GRID });
  return out.map((o) => o.f).sort((a, b) => a - b);
}

/** The lengths a template offers. */
export const lengthsOf = (spec: BeatPlanSpec): ReelLen[] => spec.lengths ?? ['short', 'long'];

/**
 * Time (seconds) of beat `i`. A `beats` array is followed as given (a song that drifts); past its end, and with none, the beat
 * comes from the tempo. Never accumulated: each beat is worked out from the start.
 */
function beatTime(i: number, beatSec: number, beats?: number[]) {
  if (!beats || beats.length === 0) return i * beatSec;
  if (i < beats.length) return beats[i];
  const last = beats.length - 1;
  const step = last > 0 ? (beats[last] - beats[0]) / last : beatSec;
  return beats[last] + (i - last) * (step > 0 ? step : beatSec);
}

/** D-089: the `fill` hits that count as rolls: those in the last 1.5 s before `endF` (a frame; the end card or the end of the reel) when there are 3+ of them. Shared by the plan and the waveform strips. */
export function endFills<H extends { t: number; kind: string }>(hits: H[], origin: number, endF: number): H[] {
  const near = hits.filter((h) => { const f = (h.t - origin) * FPS; return h.kind === 'fill' && f > endF - 1.5 * FPS - 1e-6 && f < endF; });
  return near.length >= 3 ? near : [];
}

/**
 * Compiles a template's beat plan into frames.
 *
 * No music: the beat is `0.8 / cutEvery` seconds, so a cut is always 24 frames. With music: `60 / bpm`, or the song's own beat times.
 * The length is a whole number of bars: Short aims for 9 s inside 8 to 10, Long for 17.5 s inside 15 to 20. Where no whole bar count
 * fits (a very slow song), the nearest one is taken, capped at 10.5 s (Short) or 20 s (Long). Every frame is rounded from an absolute time.
 */
export function compilePlan(spec: BeatPlanSpec, len: ReelLen, src?: BeatSource, strength?: 'calm' | 'lively' | 'bold'): BeatTiming {
  const fixed = !src;
  // D-088: above 150 BPM Lively and Bold change on EVERY beat (over the template's cutEvery); Calm keeps every 2nd beat at the most.
  const own = spec.cutEvery[len];
  const cutEvery = strength && src && src.bpm > 150 ? (strength === 'calm' ? Math.max(own, 2) : 1) : own;
  const bpm = src ? src.bpm : (60 * cutEvery) / GRID_SEC;
  const beatSec = src ? 60 / src.bpm : GRID_SEC / cutEvery;
  // A song's beat list may start after 0 (a section that begins on a later beat): the reel starts on its first beat, so that is time 0.
  const beats = src?.beats && src.beats.length ? src.beats.map((b) => b - src.beats![0]) : undefined;
  const at = (i: number) => beatTime(i, beatSec, beats);
  const aim = spec.aim?.[len] ?? AIM[len];
  // The bar count: the one whose length is closest to the target inside the range, else the nearest overall under the cap.
  let best = 'bars' in aim ? aim.bars : 0;
  let bestScore = Infinity;
  if (!('bars' in aim)) for (let n = 1; n <= 64; n++) {
    const sec = at(4 * n) - at(0);
    if (sec > aim.cap + 1e-9) break;
    const inRange = sec >= aim.lo - 1e-9 && sec <= aim.hi + 1e-9;
    const score = Math.abs(sec - aim.target) + (inRange ? 0 : 1000);
    if (score < bestScore) {
      bestScore = score;
      best = n;
    }
  }
  const bars = Math.max(1, best);
  const nb = bars * 4;
  const beatFrames: number[] = [];
  for (let i = 0; i <= nb; i++) beatFrames.push(Math.round(at(i) * FPS));
  const frames = beatFrames[nb];
  const outBeats = spec.outroBeats?.[len] ?? 0;
  const outroFrame = spec.outroAt !== undefined ? beatFrames[Math.min(nb, spec.outroAt)] : outBeats > 0 ? beatFrames[nb - outBeats] : frames;
  const origin = src?.beats?.[0] ?? 0;
  // An accent or a drop within 2 frames of a beat IS that beat (the song's beat times and its hits are measured apart): it takes the beat's frame,
  // so the cut counts as a beat cut (it replaces the grid cut instead of sitting beside it, and Auto sees a downbeat). Rolls keep their own frames.
  const snap = (f: number, kind: Hit['kind']) => (kind === 'roll' ? f : beatFrames.find((b) => Math.abs(b - f) <= 2) ?? f);
  // D-089: a fill (kind 'fill', any place in the song) counts as a roll when it sits in the last 1.5 s before the section's end (the end card, or the end of the reel) and has 3+ hits there.
  const fillsEnd = endFills(src?.hits ?? [], origin, outroFrame);
  const hitsIn = src?.hits ? [...src.hits.filter((h) => h.kind !== 'fill'), ...(fillsEnd.length ? fillsEnd.map((h) => ({ t: h.t, kind: 'roll' as const })) : [])] : undefined;
  const hitFrames =
    spec.noCuts || !hitsIn?.length
      ? []
      : hitsIn
          .filter((h) => !(strength === 'calm' && h.kind === 'roll')) // D-089: Calm ignores rolls
          .map((h) => ({ f: snap(Math.round((h.t - origin) * FPS), h.kind), kind: h.kind }))
          .filter((h) => h.f > 0 && h.f < outroFrame)
          .sort((a, b) => a.f - b.f);
  const grid: number[] = [];
  for (let i = cutEvery; !spec.noCuts && i < nb && beatFrames[i] < outroFrame; i += cutEvery) grid.push(beatFrames[i]);
  const cutFrames = hitCuts(grid, hitFrames, beatFrames, cutEvery, beatSec);
  // A last cut that leaves the final segment too short is dropped too.
  while (cutFrames.length > 1 && outroFrame - cutFrames[cutFrames.length - 1] < MIN_SEG_FRAMES) cutFrames.pop();
  const step = spec.accents === 'beat' ? 1 : spec.accents === 'half' ? 2 : 4;
  const accentFrames: number[] = [];
  for (let i = 0; i < nb; i += step) {
    const f = beatFrames[i];
    if (!accentFrames.length || f > accentFrames[accentFrames.length - 1]) accentFrames.push(f);
  }
  const rollSet = new Set(hitFrames.filter((h) => h.kind === 'roll').map((h) => h.f));
  const rolls = cutFrames.filter((f) => f > 0 && rollSet.has(f));
  return { len, fixed, bpm, bars, frames, beatFrames, cutFrames, outroFrame, accentFrames, cutEvery, ...(strength ? { strength } : {}), ...(rolls.length ? { rolls } : {}) };
}

const memo = new Map<string, BeatTiming>();
const memoKeys = new WeakMap<object, number>();
let nextKey = 1;
const keyOf = (o: object) => memoKeys.get(o) ?? (memoKeys.set(o, nextKey), nextKey++);

/** `compilePlan`, remembered: a preview asks for the plan on every frame. */
export function planFor(spec: BeatPlanSpec, len: ReelLen, src?: BeatSource, strength?: 'calm' | 'lively' | 'bold'): BeatTiming {
  const k = `${keyOf(spec)}:${len}:${src ? keyOf(src) : '-'}:${strength ?? ''}`;
  let t = memo.get(k);
  if (!t) {
    if (memo.size > 64) memo.clear();
    t = compilePlan(spec, len, src, strength);
    memo.set(k, t);
  }
  return t;
}

/** The frame grid a compiled plan gives the scheduler. */
export const gridOf = (t: BeatTiming): Grid => ({ fixed: t.fixed, bpm: t.bpm, frames: t.frames, beatFrames: t.beatFrames });
const smemo = new WeakMap<BeatTiming, Schedule>();
/** The plan's own cuts and end card as a Schedule (lands as compiled; lengths from a nominal Lively fade). The adapter behind boundaries(). */
export function scheduleOf(t: BeatTiming): Schedule {
  let s = smemo.get(t);
  if (!s) {
    const points: { land: number; kind: ChangeKind }[] = t.cutFrames.slice(1).map((land) => ({ land, kind: 'photo' }));
    if (t.outroFrame < t.frames) points.push({ land: t.outroFrame, kind: 'end' });
    smemo.set(t, (s = schedule({ kind: 'fixed', points }, gridOf(t), { choice: 'fade', strength: 'lively' })));
  }
  return s;
}
/** The frames where the picture changes for good: every cut after the first, and the start of the end card. A transition can sit on each. */
export const boundaries = (t: BeatTiming): number[] => scheduleOf(t).changes.map((c) => c.land);

const evens = new WeakMap<BeatTiming, Map<number, BeatTiming>>();
/**
 * The plan of a reel of `n` products: every product is on screen for the same number of beats, once (or in whole passes when the reel is long), then the end card.
 * The length is the plan's own; only where its cuts sit changes. With fewer beats than products + 1 the cuts split the time evenly instead, so none is lost.
 */
export function evenPlan(t: BeatTiming, n: number): BeatTiming {
  let m = evens.get(t);
  if (!m) evens.set(t, (m = new Map()));
  const old = m.get(n);
  if (old) return old;
  const nb = t.beatFrames.length - 1;
  const kMax = Math.max(1, Math.min(nb, Math.round((2.6 * t.bpm) / 60)));
  let best: { k: number; r: number; cost: number } | undefined;
  for (let r = 1; r * n < nb; r++) for (let k = 1; k <= kMax && r * n * k < nb; k++) {
    const sec = ((nb - r * n * k) * 60) / t.bpm; // the end card: 1.2 to 3.2 s reads well
    const cost = (sec < 1.2 ? (1.2 - sec) * 20 : sec > 3.2 ? (sec - 3.2) * 20 : 0) + (r - 1) * 2 - k * 0.5;
    if (!best || cost < best.cost) best = { k, r, cost };
  }
  const cuts = best ? Array.from({ length: n * best.r }, (_, i) => t.beatFrames[i * best!.k]) : Array.from({ length: n }, (_, i) => Math.round((i * t.frames) / (n + 1)));
  const outroFrame = best ? t.beatFrames[n * best.r * best.k] : Math.round((n * t.frames) / (n + 1));
  const { rolls: _r, ...rest } = t;
  const out: BeatTiming = { ...rest, cutFrames: cuts, outroFrame, cutEvery: best?.k ?? 1 };
  m.set(n, out);
  return out;
}
