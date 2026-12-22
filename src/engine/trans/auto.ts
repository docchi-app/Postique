import { boundaries } from '../beat/plan';
import type { BeatPlanSpec, BeatTiming, TransitionId } from '../beat/types';
import type { Concrete, Strength } from './types';

// ---- Legacy Auto (Personal today): unchanged until S2 switches the painter to the schedule. ----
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

// ---- Transitions core Auto: strength-driven pools (plan round 2, owner D-090). ----
export type Pick = { type: Concrete; dir?: 'up' };
const s = (): Pick => ({ type: 'slide' });
const su = (): Pick => ({ type: 'slide', dir: 'up' });
const p = (type: Concrete): Pick => ({ type });

/** Personal / Reel pools. Walk (i·7+3+seed) % n, never the same type twice in a row; the end card starts from entry 0. */
export const AUTO_POOLS: Record<Strength, Pick[]> = {
  calm: [p('fade'), s(), p('fade'), su(), p('fade')],
  lively: [s(), p('zoom'), p('fade'), p('whip'), p('zoom')],
  bold: [p('whip'), p('zoom'), p('glitch'), p('flash'), p('whip'), p('zoom')],
};
/**
 * Fast changes (gap under FAST_GAP frames): hard edges only (cut, punch zoom, flash, whip). No dissolve, smear or stripes: at 0.35 s a dissolve is
 * a double exposure. Calm keeps its short fades.
 */
export const FAST_POOLS: Record<Strength, Pick[]> = {
  calm: AUTO_POOLS.calm,
  lively: [p('zoom'), p('whip'), p('cut'), p('flash')],
  bold: [p('whip'), p('zoom'), p('flash'), p('cut')],
};
/** A gap to the neighbouring change under this many frames (0.5 s) is "fast": windows cap at FAST_SHARE of the gap, Auto uses FAST_POOLS. */
export const FAST_GAP = 15;
export const FAST_SHARE = 0.2;
/** Hard-edge types: the only ones a fast gap may carry for Auto. */
export const HARD: ReadonlySet<Concrete> = new Set<Concrete>(['cut', 'zoom', 'flash', 'whip']);
/** Creator docs: dissolve-led (D-090: mostly dissolves, occasional zoom / slide on a strong beat). Repeats of fade are the point. */
export const CREATOR_POOLS: Record<Strength, Pick[]> = {
  calm: [p('fade')],
  lively: [p('fade'), p('fade'), s()],
  bold: [p('zoom'), p('fade'), p('whip')],
};
/** Scale an Auto window ends at (a drift from 1.00), so Auto never equals a named transition frame for frame. Creator: none (Lively fade = fix-3's dissolve). */
export const AUTO_DRIFT = 1.03;

/** Auto's pick for change `i` (0-based in the whole schedule), given the previous pick. `strongBeat`: Creator only, slide/zoom wait for one. */
export function autoPick(i: number, strength: Strength, prev: Concrete | undefined, o: { end?: boolean; seed?: number; creator?: boolean; strongBeat?: boolean; fast?: boolean } = {}): Pick {
  if (o.creator) {
    const pool = CREATOR_POOLS[strength];
    const c = pool[i % pool.length];
    return c.type !== 'fade' && !o.strongBeat ? p('fade') : c;
  }
  const pool = o.fast ? FAST_POOLS[strength] : AUTO_POOLS[strength];
  let k = o.end ? 0 : (((i * 7 + 3 + (o.seed ?? 0)) % pool.length) + pool.length) % pool.length;
  for (let n = 0; n < pool.length && pool[k].type === prev; n++) k = (k + 1) % pool.length;
  return pool[k];
}

/** Look Motion resolver: Creator look.motion; Personal reel.motion, else the song's M2 tag, else Lively. `none` is not a strength (no video). */
export function strengthOf(a: { creator?: string; reel?: string; song?: string }): Strength {
  const ok = (v?: string): v is Strength => v === 'calm' || v === 'lively' || v === 'bold';
  return ok(a.creator) ? a.creator : ok(a.reel) ? a.reel : ok(a.song) ? a.song : 'lively';
}
