import { inputLayout, inputSeqPages, renderFrame, STILL_TIME, type RenderInput } from './render';
import { probe } from './probe';
import { verdict, type Verdict } from './quality';
import { designSize, isPuzzle, type Img } from './types';

/*
 * How is each photo used in its spot? A dry run of the template at the moment stills are taken, with
 * `cover()` only noting sizes (see probe.ts). It depends on the layout and the template, so it is run
 * again whenever those change.
 */

/** Pixels of the saved file per design unit: 4K stories and 2160-wide slides are 6, puzzle tiles 8. */
const unitOf = (input: RenderInput) => (isPuzzle(input.template) ? 8 : 6);

let scratch: HTMLCanvasElement | null = null;

export type Probed = {
  /** Saved-file pixels across ÷ original pixels across (0 when the photo is not drawn). */
  scale: number[];
  /** How much of the photo's height its spot cuts away (0..1). */
  vcrop: number[];
};

export function probeSlots(input: RenderInput): Probed {
  const layout = inputLayout(input);
  const { w, h } = designSize(input.template, layout, inputSeqPages(input));
  const cv = (scratch ??= document.createElement('canvas'));
  cv.width = Math.max(8, Math.round(w / 10));
  cv.height = Math.max(8, Math.round(h / 10));
  probe.on = true;
  probe.base = cv.width / w;
  probe.unit = unitOf(input);
  probe.list = input.photos;
  probe.scale = input.photos.map(() => 0);
  probe.vcrop = input.photos.map(() => 0);
  try {
    renderFrame(cv, { ...input, watermark: false, strip: undefined, guides: false, marks: undefined }, STILL_TIME);
    return { scale: probe.scale.slice(), vcrop: probe.vcrop.slice() };
  } finally {
    probe.on = false;
    probe.list = [];
  }
}

const NONE: Verdict = { soft: false, scale: 0, why: null };

/** The verdict for each slot: only photos the person picked can be flagged. */
export function verdictsOf(p: Probed, user: (Img | null)[]): Verdict[] {
  return p.scale.map((s, i) => (user[i] ? verdict(user[i]!.info, s) : NONE));
}

export function softVerdicts(input: RenderInput, user: (Img | null)[]): Verdict[] {
  return verdictsOf(probeSlots(input), user);
}
