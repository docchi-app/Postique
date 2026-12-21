import { lengthsOf } from './plan';
import type { ReelLen, TransitionId } from './types';
import type { Template } from '../types';
import type { ReelMusic } from '../../music/types';

/** What a draft remembers about a Reel: its length, its transition and its song (music R1 W3b). Pure, so the draft codec can use it. */
export type ReelChoice = { len: ReelLen; tr: TransitionId; music?: ReelMusic; /** Motion strength; absent = the song's tag, else Lively (strengthOf). */ motion?: 'calm' | 'lively' | 'bold' };
export const DEFAULT_REEL: ReelChoice = { len: 'short', tr: 'auto' };

const LENS: ReelLen[] = ['short', 'long'];
const MOTIONS = ['calm', 'lively', 'bold'];
const TRS: TransitionId[] = ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];

/**
 * The song of a stored reel, made safe: an unknown `src`, a missing `id` or a non-finite `start` / `vol` drops the song (the Reel opens without
 * music), never the draft. `vol` is clamped to 0..1, `start` to ≥ 0, `sync` defaults to on.
 */
export function normalizeMusic(m: unknown): ReelMusic | undefined {
  const j = m as { src?: unknown; id?: unknown; start?: unknown; sync?: unknown; vol?: unknown } | null | undefined;
  if (!j || typeof j !== 'object') return undefined;
  if ((j.src !== 'own' && j.src !== 'mine') || typeof j.id !== 'string' || !j.id) return undefined;
  if (typeof j.start !== 'number' || !Number.isFinite(j.start) || typeof j.vol !== 'number' || !Number.isFinite(j.vol)) return undefined;
  return { src: j.src, id: j.id, start: Math.max(0, j.start), sync: j.sync !== false, vol: Math.max(0, Math.min(1, j.vol)) };
}

/**
 * The reel part of a draft, made safe: a missing or unknown value is the default; a length the template does not offer is Short.
 * `stored`: the value came from a saved record, so it must carry `v: 1` (only version 1 is understood; a newer one, or anything odd, falls
 * back to the defaults and never fails the draft).
 */
export function normalizeReel(r: unknown, tpl: Template, stored = false, creator = false): ReelChoice | undefined {
  // A Creator motion post has no beat plan (no `tpl.beat`) but keeps its song and strength: only those survive, so it stays on the defaults for len / tr.
  if (!tpl.beat && !creator) return undefined;
  const j = r as { v?: unknown; len?: unknown; tr?: unknown; music?: unknown; motion?: unknown } | null | undefined;
  if (!j || typeof j !== 'object' || (stored && j.v !== 1) || !LENS.includes(j.len as ReelLen) || !TRS.includes(j.tr as TransitionId)) return tpl.beat ? { ...DEFAULT_REEL } : undefined;
  const len = j.len as ReelLen;
  const music = normalizeMusic(j.music);
  const motion = MOTIONS.includes(j.motion as string) ? (j.motion as 'calm' | 'lively' | 'bold') : undefined;
  if (!tpl.beat && !music && !motion) return undefined;
  return { len: tpl.beat && lengthsOf(tpl.beat).includes(len) ? len : 'short', tr: j.tr as TransitionId, ...(music ? { music } : {}), ...(motion ? { motion } : {}) };
}
