import { inputSeconds } from '../../engine/render';
import type { BeatSource, ReelLen, TransitionId } from '../../engine/beat/types';
import { DEFAULT_REEL, normalizeReel, type ReelChoice } from '../../engine/beat/choice';
import type { Template } from '../../engine/types';

export { DEFAULT_REEL, normalizeReel, type ReelChoice };

/** The `reel` of a render input for a draft: only beat templates have one. */
export function reelOf(d: { tpl: Template; reel?: ReelChoice }, music?: BeatSource): { len: ReelLen; tr: TransitionId; music?: BeatSource } | undefined {
  if (!d.tpl.beat) return undefined;
  const r = d.reel ?? DEFAULT_REEL;
  return { len: r.len, tr: r.tr, ...(music ? { music } : {}) };
}

/** The length in seconds a draft's video has (a beat template's plan, else the template's own). */
export const reelSeconds = (d: { tpl: Template; reel?: ReelChoice }) => inputSeconds({ template: d.tpl, reel: reelOf(d) });

/** Seconds of each length the template offers, for the Short / Long labels (no music: the 0.8 s grid). */
export const lengthSeconds = (tpl: Template, len: ReelLen) => inputSeconds({ template: tpl, reel: { len } });
