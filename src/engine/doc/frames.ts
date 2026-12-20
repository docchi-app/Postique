/** Frame registry rules for docs (S1.4): the registry is src/engine/frames; a job gives a PREFERRED ORDER, any photo layer may take any frame that passes auto-mat. */
import { FRAME_IDS, type FrameId, type Kit } from '../../creator/contract';
import type { TemplateDoc } from './types';

/** Frames that need a sharp original (≥1600 px wide); a soft photo falls back (auto-mat). */
export const NEEDS_SHARP: FrameId[] = ['bleed', 'garland'];

/** The frames a doc offers in the Look panel: its preferred order first, then the rest of the registry (a frame is hidden only with a reason, see `hiddenReason`). */
export const offeredFrames = (doc: TemplateDoc): FrameId[] => [...doc.frames, ...FRAME_IDS.filter((f) => !doc.frames.includes(f))];

export function autoFrameDoc(doc: TemplateDoc, frame: FrameId, sharp: boolean, kit: Kit): { frame: FrameId; auto: boolean } {
  if (sharp || !NEEDS_SHARP.includes(frame)) return { frame, auto: false };
  const ok = (f: FrameId) => !NEEDS_SHARP.includes(f);
  const pick = (ok(kit.signature) && doc.frames.includes(kit.signature) ? kit.signature : undefined) ?? doc.frames.find(ok) ?? 'print';
  return { frame: pick, auto: true };
}
