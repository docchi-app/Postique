/**
 * Look rules for the Creator jobs (templates index, "Controlled options"): which frames a job allows, which one each kind of
 * shop starts on, and the auto-mat that swaps a frame needing a sharp photo for the shop's signature frame.
 * Pure data and functions: the Look panel, the templates and the checker all read this one table.
 */
export type LookStyle = 'elegant' | 'bold';
export type LookSize = 'S' | 'M' | 'L';
export type LookSwatch = 'tint' | 'mid' | 'deep';
export type LookFrame = 'bleed' | 'scallop' | 'scallopc' | 'circle' | 'cameo' | 'deckle' | 'print' | 'stack' | 'ticket' | 'stamp';
export type CrKind = 'food' | 'clothes' | 'beauty' | 'jewellery' | 'creator' | 'other';

export type LookJob = 'cr-newin' | 'cr-offer' | 'cr-restock' | 'cr-prices';

type Opts = { frames: LookFrame[]; sizes: boolean };

/** Frames per job, in the order the Look row shows them. */
export const JOB_OPTS: Record<LookJob, Opts> = {
  'cr-newin': { frames: ['scallop', 'print', 'cameo', 'stack'], sizes: true },
  'cr-offer': { frames: ['scallopc', 'circle', 'ticket', 'stamp'], sizes: true },
  'cr-restock': { frames: ['bleed', 'print', 'deckle', 'cameo'], sizes: true },
  'cr-prices': { frames: ['print', 'deckle', 'scallop'], sizes: true },
};

/** The frame each kind of shop owns (a bakery is scalloped, a boutique is prints, a mehendi studio is ovals). */
export const SIGNATURE: Record<CrKind, LookFrame> = { food: 'scallop', clothes: 'print', beauty: 'cameo', jewellery: 'stack', creator: 'stack', other: 'scallop' };

const DEFAULT_FRAME: Record<LookJob, Record<CrKind, LookFrame>> = {
  'cr-newin': { food: 'scallop', clothes: 'print', beauty: 'cameo', jewellery: 'stack', creator: 'stack', other: 'scallop' },
  'cr-offer': { food: 'scallopc', clothes: 'ticket', beauty: 'circle', jewellery: 'circle', creator: 'ticket', other: 'circle' },
  'cr-restock': { food: 'bleed', clothes: 'print', beauty: 'deckle', jewellery: 'print', creator: 'bleed', other: 'print' },
  'cr-prices': { food: 'scallop', clothes: 'print', beauty: 'deckle', jewellery: 'print', creator: 'print', other: 'print' },
};

export const NEEDS_SHARP: LookFrame[] = ['bleed'];
/** An original at least this wide may go full bleed (the 2048 px copy is needed for 9:16, which the kit stores). */
export const SHARP_W = 1600;

export const defaultFrame = (job: LookJob, kind: CrKind): LookFrame => DEFAULT_FRAME[job][kind];
export const defaultSize = (job: LookJob): LookSize => (job === 'cr-prices' ? 'M' : 'M');

/** The Look a new post starts with. */
export function defaultLook(job: LookJob, kind: CrKind): { style: LookStyle; size: LookSize; frame: LookFrame; swatch: LookSwatch } {
  return { style: 'elegant', size: defaultSize(job), frame: defaultFrame(job, kind), swatch: 'tint' };
}

export type FrameState = { frame: LookFrame; /** The frame asked for was swapped for the shop's own (soft photo). */ auto: boolean };

/**
 * The frame actually drawn. A frame that needs a sharp photo (bleed) on a soft one falls back to the shop's signature frame;
 * `auto` is true then, so the preview can show the "Framed to look sharper" chip.
 */
export function resolveFrame(job: LookJob, asked: LookFrame, kind: CrKind, sharp: boolean): FrameState {
  const f = JOB_OPTS[job].frames.includes(asked) ? asked : defaultFrame(job, kind);
  if (NEEDS_SHARP.includes(f) && !sharp) {
    const sig = SIGNATURE[kind];
    const alt = JOB_OPTS[job].frames.includes(sig) ? sig : defaultFrame(job, kind) !== f ? defaultFrame(job, kind) : JOB_OPTS[job].frames.find((x) => !NEEDS_SHARP.includes(x))!;
    return { frame: alt, auto: true };
  }
  return { frame: f, auto: false };
}

/** Frames the Look panel offers: a frame that does nothing for this shop is hidden, not greyed (spec Q4). */
export function framesFor(job: LookJob, sharp: boolean): LookFrame[] {
  return JOB_OPTS[job].frames.filter((f) => sharp || !NEEDS_SHARP.includes(f));
}

/** A detail slide or a small photo memory takes the frame's flat cousin (ovals crop badly on detail crops). */
export const detailFrame = (f: LookFrame): LookFrame => (f === 'cameo' || f === 'circle' ? 'deckle' : f === 'scallopc' ? 'scallop' : f);
