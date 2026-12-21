import { inputSeconds } from '../../engine/render';
import type { BeatSource, ReelLen, TransitionId } from '../../engine/beat/types';
import { DEFAULT_REEL, normalizeReel, type ReelChoice } from '../../engine/beat/choice';
import { lengthsOf, planFor } from '../../engine/beat/plan';
import type { Template } from '../../engine/types';
import type { ReelMusic, Song } from '../../music/types';

export { DEFAULT_REEL, normalizeReel, type ReelChoice };

/** The `reel` of a render input for a draft: only beat templates have one. */
export function reelOf(d: { tpl: Template; reel?: ReelChoice }, music?: BeatSource): { len: ReelLen; tr: TransitionId; music?: BeatSource; motion?: 'calm' | 'lively' | 'bold' } | undefined {
  if (!d.tpl.beat) return undefined;
  const r = d.reel ?? DEFAULT_REEL;
  return { len: r.len, tr: r.tr, ...(music ? { music } : {}), ...(r.motion ? { motion: r.motion } : {}) };
}

/** The length in seconds a draft's video has (a beat template's plan, else the template's own). `music`: the song's beats, when the Reel is synced to one. */
export const reelSeconds = (d: { tpl: Template; reel?: ReelChoice }, music?: BeatSource) => inputSeconds({ template: d.tpl, reel: reelOf(d, music) });

/** A section is at most this long (Long's cap), so the beats handed to the plan need only reach this far past the start. */
const WINDOW = 22;

/**
 * The beats a Reel is planned from: the song's own beats from the section start, as W2's BeatSource. Undefined (the fixed 0.8 s grid) with no song,
 * a song whose beats are not known yet, or sync switched off. The start snaps to the beat nearest it, so the plan's first beat IS the audio's start.
 */
export function beatSourceFor(song: Song | null | undefined, m: ReelMusic | undefined): BeatSource | undefined {
  if (!song || !m || !m.sync || song.status !== 'ready' || !song.beats?.length || !(song.bpm > 0)) return undefined;
  const b = song.beats;
  let i = 0;
  while (i < b.length - 1 && b[i + 1] <= m.start + 1e-6) i++;
  // The nearer of the beat at or before the start and the one after it.
  if (i + 1 < b.length && Math.abs(b[i + 1] - m.start) < Math.abs(b[i] - m.start)) i++;
  const from = b[i];
  const out: number[] = [];
  for (let j = i; j < b.length && b[j] <= from + WINDOW; j++) out.push(b[j]);
  const hits = song.hits?.filter((h) => h.t >= from - 1e-6 && h.t <= from + WINDOW);
  return { bpm: song.bpm, beats: out, ...(song.energy !== undefined ? { energy: song.energy } : {}), ...(hits?.length ? { hits } : {}), ...(song.motion ? { motion: song.motion } : {}) };
}

/** Where in the song the audio starts: the plan's first beat when synced, else the stored start. */
export const sectionStart = (m: ReelMusic, beat?: BeatSource) => beat?.beats?.[0] ?? m.start;

/** Seconds each length would take with this song from this start, and the beats in it. */
export function lengthPlan(tpl: Template, len: ReelLen, beat?: BeatSource) {
  const t = planFor(tpl.beat!, len, beat);
  return { seconds: t.frames / 30, beats: t.beatFrames.length - 1 };
}

/**
 * Whether a length fits the song: a section from the first bar must end inside the song. Short and Long are both offered when the template has them;
 * a song shorter than the plan cannot be used for it.
 */
export function lengthFits(tpl: Template, len: ReelLen, song: Song | null | undefined, sync: boolean): boolean {
  if (!tpl.beat || !lengthsOf(tpl.beat).includes(len)) return false;
  if (!song || song.status !== 'ready') return true;
  const first = song.downbeats?.[0] ?? song.beats?.[0] ?? 0;
  const beat = sync ? beatSourceFor(song, { src: song.src, id: song.id, start: first, sync: true, vol: 1 }) : undefined;
  return lengthPlan(tpl, len, beat).seconds <= song.length - first + 0.05;
}

/** Seconds of each length the template offers, for the Short / Long labels (no music: the 0.8 s grid). */
export const lengthSeconds = (tpl: Template, len: ReelLen) => inputSeconds({ template: tpl, reel: { len } });
