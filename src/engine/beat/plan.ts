import { FPS, type BeatPlanSpec, type BeatSource, type BeatTiming, type ReelLen } from './types';

/** Seconds a cut lasts with no music: every cut is exactly this long (0.8 s = 24 frames). */
export const GRID_SEC = 0.8;
/** The shortest a segment may be; a cut that would make a shorter one is dropped (9 frames at 30 fps). */
export const MIN_SEG_FRAMES = 9;
/** Lengths worth aiming for and the range each must land in (seconds). */
const AIM = { short: { target: 9, lo: 8, hi: 10, cap: 10.5 }, long: { target: 17.5, lo: 15, hi: 20, cap: 20 } } as const;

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

/**
 * Compiles a template's beat plan into frames.
 *
 * No music: the beat is `0.8 / cutEvery` seconds, so a cut is always 24 frames. With music: `60 / bpm`, or the song's own beat times.
 * The length is a whole number of bars: Short aims for 9 s inside 8 to 10, Long for 17.5 s inside 15 to 20. Where no whole bar count
 * fits (a very slow song), the nearest one is taken, capped at 10.5 s (Short) or 20 s (Long). Every frame is rounded from an absolute time.
 */
export function compilePlan(spec: BeatPlanSpec, len: ReelLen, src?: BeatSource): BeatTiming {
  const fixed = !src;
  const cutEvery = spec.cutEvery[len];
  const bpm = src ? src.bpm : (60 * cutEvery) / GRID_SEC;
  const beatSec = src ? 60 / src.bpm : GRID_SEC / cutEvery;
  // A song's beat list may start after 0 (a section that begins on a later beat): the reel starts on its first beat, so that is time 0.
  const beats = src?.beats && src.beats.length ? src.beats.map((b) => b - src.beats![0]) : undefined;
  const at = (i: number) => beatTime(i, beatSec, beats);
  const aim = AIM[len];
  // The bar count: the one whose length is closest to the target inside the range, else the nearest overall under the cap.
  let best = 0;
  let bestScore = Infinity;
  for (let n = 1; n <= 64; n++) {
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
  const cutFrames = [0];
  for (let i = cutEvery; !spec.noCuts && i < nb; i += cutEvery) {
    const f = beatFrames[i];
    if (f >= outroFrame) break;
    if (f - cutFrames[cutFrames.length - 1] < MIN_SEG_FRAMES) continue;
    cutFrames.push(f);
  }
  // A last cut that leaves the final segment too short is dropped too.
  while (cutFrames.length > 1 && outroFrame - cutFrames[cutFrames.length - 1] < MIN_SEG_FRAMES) cutFrames.pop();
  const step = spec.accents === 'beat' ? 1 : spec.accents === 'half' ? 2 : 4;
  const accentFrames: number[] = [];
  for (let i = 0; i < nb; i += step) {
    const f = beatFrames[i];
    if (!accentFrames.length || f > accentFrames[accentFrames.length - 1]) accentFrames.push(f);
  }
  return { len, fixed, bpm, bars, frames, beatFrames, cutFrames, outroFrame, accentFrames, cutEvery };
}

const memo = new Map<string, BeatTiming>();
const memoKeys = new WeakMap<object, number>();
let nextKey = 1;
const keyOf = (o: object) => memoKeys.get(o) ?? (memoKeys.set(o, nextKey), nextKey++);

/** `compilePlan`, remembered: a preview asks for the plan on every frame. */
export function planFor(spec: BeatPlanSpec, len: ReelLen, src?: BeatSource): BeatTiming {
  const k = `${keyOf(spec)}:${len}:${src ? keyOf(src) : '-'}`;
  let t = memo.get(k);
  if (!t) {
    if (memo.size > 64) memo.clear();
    t = compilePlan(spec, len, src);
    memo.set(k, t);
  }
  return t;
}

/** Length in seconds of a compiled plan. */
/** The frames where the picture changes for good: every cut after the first, and the start of the end card. A transition can sit on each. */
const bmemo = new WeakMap<BeatTiming, number[]>();
export function boundaries(t: BeatTiming): number[] {
  let b = bmemo.get(t);
  if (!b) bmemo.set(t, (b = t.outroFrame < t.frames ? [...t.cutFrames.slice(1), t.outroFrame] : t.cutFrames.slice(1)));
  return b;
}

