/**
 * Look rules the contract leaves open. The frames a post offers are `framesOf` (panels/model.ts); the job's own order and the starting Look are in jobs.ts (`JOBS`), the auto-mat is `autoFrame` there.
 */
import type { FrameId } from './contract';

/** A detail slide or a small photo memory takes the frame's flat cousin (ovals crop badly on detail crops). */
export const detailFrame = (f: FrameId): FrameId => (f === 'cameo' || f === 'circle' ? 'deckle' : f === 'scallopc' ? 'scallop' : f);
