import type { RenderInput } from '../engine/render';
import { creatorDraw } from '../creator/live';
import type { Draft } from './Editor';

/**
 * The part of a `RenderInput` that comes from the draft. Every picture of a draft (preview, checks, Home card, saved files, shares)
 * starts from this, so a new choice on the draft cannot be missing from one of them. The caller adds photos, watermark and reel.
 * `preview`: a Creator post drawn on screen, not for a file.
 */
export function draftInput(d: Draft, preview = false): Omit<RenderInput, 'photos' | 'watermark'> {
  return { template: d.tpl, text: d.text, accent: d.accent, grid: d.grid, type: d.type, seq: d.seq, creator: creatorDraw(d, preview), ...(d.edit ? { edit: d.edit } : {}) };
}
