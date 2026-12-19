/**
 * Look rules the contract leaves open. The frames per job and the starting Look are in jobs.ts (`JOBS`), the auto-mat is `autoFrame` there.
 */
import type { FrameId, JobId } from './contract';
import { JOBS } from './jobs';

/** Frames the Look panel offers: a frame that does nothing for this shop is hidden, never greyed (spec Q4). */
export const framesFor = (job: JobId, sharp: boolean): FrameId[] => JOBS[job].options.frames.filter((f) => sharp || !JOBS[job].options.needsSharp.includes(f));

/** A detail slide or a small photo memory takes the frame's flat cousin (ovals crop badly on detail crops). */
export const detailFrame = (f: FrameId): FrameId => (f === 'cameo' || f === 'circle' ? 'deckle' : f === 'scallopc' ? 'scallop' : f);
