import { boundaries } from './plan';
import type { BeatPlanSpec, BeatTiming, TransitionId } from './types';

type Concrete = Exclude<TransitionId, 'auto'>;
const POOLS: Record<'fast' | 'mid' | 'slow', Concrete[]> = {
  fast: ['cut', 'whip', 'glitch', 'zoom'],
  mid: ['cut', 'slide', 'zoom', 'cut'],
  slow: ['fade', 'slide', 'cut', 'fade'],
};
const ORDER: ('fast' | 'mid' | 'slow')[] = ['slow', 'mid', 'fast'];

/**
 * What Auto does at boundary number `ci` (1-based, see `boundaries`). Deterministic: the same plan and index always give the same type.
 * A cut on a bar's first beat takes the template's own pick; the others come from a pool by tempo, at index (ci×7+3) % 4. A song's
 * energy moves the pool one up (≥ 0.7) or down (≤ 0.3). With no music the middle pool is used.
 */
export function autoFor(spec: BeatPlanSpec, timing: BeatTiming, ci: number, energy?: number): Concrete {
  const f = boundaries(timing)[ci - 1];
  const beat = timing.beatFrames.indexOf(f);
  if (beat >= 0 && beat % 4 === 0) return spec.autoPref;
  let tier = timing.fixed ? 1 : timing.bpm >= 115 ? 2 : timing.bpm <= 88 ? 0 : 1;
  if (!timing.fixed && energy !== undefined) tier = Math.max(0, Math.min(2, tier + (energy >= 0.7 ? 1 : energy <= 0.3 ? -1 : 0)));
  return POOLS[ORDER[tier]][(ci * 7 + 3) % 4];
}

/** The transition at cut `ci` for the reel's choice: a fixed one, or Auto's pick. */
export function transitionAt(tr: TransitionId, spec: BeatPlanSpec, timing: BeatTiming, ci: number, energy?: number): Concrete {
  return tr === 'auto' ? autoFor(spec, timing, ci, energy) : tr;
}
