import type { ReelLen } from '../engine/beat/types';
import type { ReelMusic } from './types';
let pending: { tplId: string; len: ReelLen; music: ReelMusic } | null = null;
export const setPendingReel = (p: typeof pending) => void (pending = p);
/** The editor calls this once when it creates a NEW draft for tplId; a draft that is being reopened ignores it. */
export const takePendingReel = (tplId: string) => { const p = pending; pending = null; return p && p.tplId === tplId ? p : null; };
