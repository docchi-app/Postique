import { FPS, type BeatClock, type BeatTiming } from './types';

/** A little more than float noise: `i / 30 * 30` can come out a hair under `i`. */
const EPS = 1e-4;

/** Index of the last element of the ascending list that is <= x, or -1. */
function lastAtOrBefore(list: number[], x: number) {
  let lo = 0;
  let hi = list.length - 1;
  let at = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= x) (at = mid), (lo = mid + 1);
    else hi = mid - 1;
  }
  return at;
}

/** The frame a moment in seconds falls on, held inside the reel (the last frame is `frames - 1`). */
export const frameAt = (timing: BeatTiming, t: number) => Math.min(timing.frames - 1, Math.max(0, t * FPS + EPS));

/** What a beat template needs to know to paint the moment `t` (seconds from the start of the reel). Pure: the same plan and time give the same clock. */
export function beatClock(timing: BeatTiming, t: number, slots: number): BeatClock {
  const f = frameAt(timing, t);
  const n = timing.cutFrames.length;
  const outro = f >= timing.outroFrame && timing.outroFrame < timing.frames;
  const seg = Math.max(0, lastAtOrBefore(timing.cutFrames, f));
  const segStart = timing.cutFrames[seg];
  const segEnd = seg + 1 < n ? timing.cutFrames[seg + 1] : timing.outroFrame;
  const beatIdx = Math.max(0, lastAtOrBefore(timing.beatFrames, f));
  const ai = lastAtOrBefore(timing.accentFrames, f);
  const sinceAccent = ai < 0 ? 99 : (f - timing.accentFrames[ai]) / FPS;
  const s = Math.max(1, slots);
  return {
    timing,
    f,
    seg,
    segT: outro ? (f - timing.outroFrame) / FPS : (f - segStart) / FPS,
    segLen: (segEnd - segStart) / FPS,
    photo: seg % s,
    pass: Math.floor(seg / s),
    beatIdx,
    sinceBeat: (f - timing.beatFrames[beatIdx]) / FPS,
    down: beatIdx % 4 === 0,
    accent: sinceAccent,
    accentIdx: Math.max(0, ai),
    outroT: outro ? (f - timing.outroFrame) / FPS : -1,
    outro,
  };
}
