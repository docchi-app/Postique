import type { Concrete, Strength } from './types';

/** Fraction of a beat, floor and cap (frames at 30 fps) and the punch tail, per strength. D-085, plan round 2 final numbers. */
const TABLE: Record<Strength, { k: number; min: number; max: number; tail: number }> = {
  calm: { k: 0.5, min: 6, max: 18, tail: 0 },
  lively: { k: 0.4, min: 5, max: 12, tail: 2 },
  bold: { k: 0.18, min: 3, max: 6, tail: 3 },
};
/** Types whose impact is at the end of the window, so they keep a short tail after the landing. */
export const PUNCH: ReadonlySet<Concrete> = new Set<Concrete>(['flash', 'zoom', 'glitch']);
/** The window never takes more than this share of the gap to the previous change. */
export const GAP_CLAMP = 0.45;

/** Window length and tail for one change, from the REAL beat length `b` in frames (not the unit). 'cut' has none. */
export function lengthOf(type: Concrete, strength: Strength, b: number): { len: number; tail: number } {
  if (type === 'cut') return { len: 0, tail: 0 };
  const t = TABLE[strength];
  const len = Math.max(t.min, Math.min(t.max, Math.round(t.k * b)));
  return { len, tail: PUNCH.has(type) ? t.tail : 0 };
}
