/**
 * Look rules the contract leaves open: the auto-mat (a frame that needs a sharp photo, on a soft one, becomes the shop's own frame)
 * and the flat cousin a detail slide uses. The frames per job and the starting Look are in jobs.ts (`JOBS`).
 */
import type { FrameId, JobId, Kit } from './contract';
import { JOBS } from './jobs';

export type FrameState = { frame: FrameId; /** The frame asked for was swapped for the shop's own (soft photo): the preview shows "Framed to look sharper". */ auto: boolean };

/** The frame actually drawn: bleed on a photo whose original is under 1600 px falls back to the kit's signature frame for this job. */
export function resolveFrame(job: JobId, asked: FrameId, kit: Kit, sharp: boolean): FrameState {
  const o = JOBS[job].options;
  const f = o.frames.includes(asked) ? asked : JOBS[job].defaults(kit).frame;
  if (o.needsSharp.includes(f) && !sharp) {
    const alt = JOBS[job].defaults(kit).frame;
    return { frame: o.needsSharp.includes(alt) ? (o.frames.find((x) => !o.needsSharp.includes(x)) as FrameId) : alt, auto: true };
  }
  return { frame: f, auto: false };
}

/** Frames the Look panel offers: a frame that does nothing for this shop is hidden, never greyed (spec Q4). */
export const framesFor = (job: JobId, sharp: boolean): FrameId[] => JOBS[job].options.frames.filter((f) => sharp || !JOBS[job].options.needsSharp.includes(f));

/** A detail slide or a small photo memory takes the frame's flat cousin (ovals crop badly on detail crops). */
export const detailFrame = (f: FrameId): FrameId => (f === 'cameo' || f === 'circle' ? 'deckle' : f === 'scallopc' ? 'scallop' : f);
