/**
 * Twelve frames, one year (Reel): where each month falls in the beat plan. Pure (no imports but types) so qa/wrapped12reel-plan.mjs can load it alone.
 *
 * The plan is `noCuts` with an end card of 2 (Short) or 4 (Long) beats, so the template schedules its own months from the plan's beat frames
 * (season-1 MUST 2): the cover takes at least 2 beats, each of the 12 months takes at least `b` beats, the largest of 4, 3, 2.5, 2, 1.5, 1, ½ that lets
 * cover + months fit before the end card; spare beats go to the cover, which holds at most 2.5 s (rounded down to a half beat); what is beyond stays
 * at the end (the last month holds longer), so every month starts on a half beat. All 12 months always show. Where not even ½ a beat a month leaves the cover 2 beats
 * (a slow song: 60 bpm Short), the cover shrinks to 1 beat and the months share what is left in equal frames (any real tempo leaves 9 frames or more).
 */
import { FPS, type BeatPlanSpec, type BeatTiming } from '../../engine/beat/types';

/** The Reel's beat plan: no photo cuts, an end card of 2 (Short) or 4 (Long) beats. The template adds its `stillBeat` on top. */
export const PLAN_SPEC = { cutEvery: { short: 2, long: 2 }, noCuts: true, outroBeats: { short: 2, long: 4 },
  // D-095 + owner 2026-12-21: Short is 7 bars, so the song decides its length (cover 2 + 12 months x 2 + end card 2 beats: 13.5 s at 124 bpm,
  // 16.8 s at 100, 11.2 s with no music); Long is the shared 17.5 s.
  aim: { short: { bars: 7 } }, accents: 'beat', autoPref: 'flash',
  // Change points: cover -> month 1 ... month 12, then the end card: 13, every one a must (a month is never dropped).
  // All `own`: the template animates each (plate wipe, month number, month words on ONE clock, tc-s2b rule 3) and the deal-out into the index is
  // the one clean change into the end card (rule 4); a painted transition on top would double it.
  changes: (t: BeatTiming) => schedule(t).starts.map((land, i, a) => ({ land, kind: i === a.length - 1 ? ('end' as const) : ('step' as const), keep: 'must' as const, own: true })),
} as const satisfies BeatPlanSpec;

/** Beats a month may take, largest first. */
export const MONTH_BEATS = [4, 3, 2.5, 2, 1.5, 1, 0.5] as const;
/** The cover holds at most this long (seconds); beats beyond it go to the months. Never under COVER_MIN beats. */
export const COVER_MAX_SEC = 2.5;
/** ... and never longer than one bar (4 beats): the months get the time (tc-s2b rule 3). */
export const COVER_MAX_BEATS = 4;
/** Frames of a month's change (plate wipe, number roll, words swap): ONE clock for all three. */
export const monthSwap = (monthFrames: number) => Math.max(2, Math.min(6, Math.floor(monthFrames * 0.2)));
/** The cover's least length, in beats. */
const COVER_MIN = 2;

export type Sched = {
  /** First frame of each month 0..11, then the frame the end card starts (13 entries, strictly rising). */
  starts: number[];
  /** Beats a month takes (0 when the months had to share the time). */
  b: number;
  /** Beats the cover holds. */
  coverBeats: number;
  /** The frame the year roll starts at on the cover. */
  rollFrame: number;
};

/** Frame of a beat position that may fall between beats (a half). */
function at(bf: number[], x: number) {
  const i = Math.min(bf.length - 2, Math.max(0, Math.floor(x + 1e-9)));
  return Math.round(bf[i] + (x - i) * (bf[i + 1] - bf[i]));
}

const memo = new WeakMap<BeatTiming, Sched>();

export function schedule(tm: BeatTiming): Sched {
  let s = memo.get(tm);
  if (s) return s;
  const bf = tm.beatFrames;
  // Free beats: how many whole beats lie before the end card.
  const out = tm.outroFrame;
  let free = 0;
  while (free + 1 < bf.length && bf[free + 1] <= out) free++;
  const b = MONTH_BEATS.find((m) => COVER_MIN + 12 * m <= free) ?? 0;
  const starts: number[] = [];
  let coverBeats: number;
  if (b) {
    // The spare beats go to the cover, up to COVER_MAX_SEC rounded down to a half beat; what is beyond that stays at the end (the last month
    // holds longer). Every month starts on a half beat.
    const beatFrames = bf[free] / free;
    const cap = Math.max(COVER_MIN, Math.min(COVER_MAX_BEATS, Math.floor(((COVER_MAX_SEC * FPS) / beatFrames) * 2) / 2));
    coverBeats = Math.min(free - 12 * b, cap);
    for (let j = 0; j < 12; j++) starts.push(at(bf, coverBeats + j * b));
  } else {
    coverBeats = Math.min(1, free / 2);
    const c = Math.max(1, at(bf, coverBeats));
    for (let j = 0; j < 12; j++) starts.push(Math.round(c + (j * (out - c)) / 12));
  }
  starts.push(out);
  // Strictly rising (a degenerate plan with fewer frames than months still gives each month a frame).
  for (let j = 1; j <= 12; j++) if (starts[j] < starts[j - 1] + 1) starts[j] = starts[j - 1] + 1;
  const first = starts[0];
  const roll = coverBeats >= COVER_MIN ? at(bf, 1) : Math.round(first / 2);
  s = { starts, b, coverBeats, rollFrame: Math.min(roll, Math.max(1, first - 1)) };
  memo.set(tm, s);
  return s;
}

/** The month a frame falls in: -1 on the cover, 0..11, and 12 from the end card on. */
export function monthAt(sc: Sched, f: number) {
  const st = sc.starts;
  if (f < st[0]) return -1;
  if (f >= st[12]) return 12;
  let j = 11;
  while (f < st[j]) j--;
  return j;
}
