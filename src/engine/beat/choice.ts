import { lengthsOf } from './plan';
import type { ReelLen, TransitionId } from './types';
import type { Template } from '../types';

/** What a draft remembers about a Reel: its length and its transition (W3 adds the song inside the same object). Pure, so the draft codec can use it. */
export type ReelChoice = { len: ReelLen; tr: TransitionId };
export const DEFAULT_REEL: ReelChoice = { len: 'short', tr: 'auto' };

const LENS: ReelLen[] = ['short', 'long'];
const TRS: TransitionId[] = ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];

/**
 * The reel part of a draft, made safe: a missing or unknown value is the default; a length the template does not offer is Short.
 * `stored`: the value came from a saved record, so it must carry `v: 1` (only version 1 is understood; a newer one, or anything odd, falls
 * back to the defaults and never fails the draft).
 */
export function normalizeReel(r: unknown, tpl: Template, stored = false): ReelChoice | undefined {
  if (!tpl.beat) return undefined;
  const j = r as { v?: unknown; len?: unknown; tr?: unknown } | null | undefined;
  if (!j || typeof j !== 'object' || (stored && j.v !== 1) || !LENS.includes(j.len as ReelLen) || !TRS.includes(j.tr as TransitionId)) return { ...DEFAULT_REEL };
  const len = j.len as ReelLen;
  return { len: lengthsOf(tpl.beat).includes(len) ? len : 'short', tr: j.tr as TransitionId };
}
