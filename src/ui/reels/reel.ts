import { inputTiming } from '../../engine/render';
import type { BeatSource, ReelLen, TransitionId } from '../../engine/beat/types';
import { lengthsOf } from '../../engine/beat/plan';
import type { Template } from '../../engine/types';

/** What a draft remembers about a Reel: its length and its transition (W3 adds the song inside the same object). */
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

/** The `reel` of a render input for a draft: only beat templates have one. */
export function reelOf(d: { tpl: Template; reel?: ReelChoice }, music?: BeatSource): { len: ReelLen; tr: TransitionId; music?: BeatSource } | undefined {
  if (!d.tpl.beat) return undefined;
  const r = d.reel ?? DEFAULT_REEL;
  return { len: r.len, tr: r.tr, ...(music ? { music } : {}) };
}

/** The length in seconds a draft's video has (a beat template's plan, else the template's own). */
export const reelSeconds = (d: { tpl: Template; reel?: ReelChoice }) => {
  const t = inputTiming({ template: d.tpl, reel: reelOf(d) });
  return t ? t.frames / 30 : d.tpl.duration;
};

/** Seconds of each length the template offers, for the Short / Long labels (no music: the 0.8 s grid). */
export const lengthSeconds = (tpl: Template, len: ReelLen) => {
  const t = inputTiming({ template: tpl, reel: { len } });
  return t ? t.frames / 30 : tpl.duration;
};
