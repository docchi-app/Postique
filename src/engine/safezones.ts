import { inputLayout, inputSeqPages, renderFrame, STILL_TIME, type RenderInput } from './render';
import { probe } from './probe';
import { designSize, isCarousel, isPuzzle, STORY_H, SLIDE_W } from './types';
import { beginTextLog, endTextLog, isUserText, textLog } from './textlog';

/*
 * Story safe zones: where the apps put their own buttons on top of a story, a Reel, a Short or a Status.
 * Plain shapes in the preview only; nothing here is ever drawn into a saved file.
 *
 * The lint half answers "does any text sit under those buttons?" by a dry run of the template that writes down
 * where every piece of text goes (`paintText`, `spaced` and `fillText`, which also covers `textBlock`; see textlog.ts).
 * Text the person can edit and headlines are what counts; small fixed labels (issue tags, page numbers) are listed apart.
 */

export type SafePreset = 'story' | 'reels' | 'status';
export const SAFE_PRESETS: SafePreset[] = ['story', 'reels', 'status'];

/** A band in 0..1 of the frame. `id` picks its label. */
export type Band = { id: 'top' | 'bottom' | 'right'; x: number; y: number; w: number; h: number };

/*
 * Rough shares of a 9:16 frame that the apps cover. Story and Status follow common guidance for organic stories: about
 * 250 px at the top and at the bottom of 1080×1920 (13%); ads need more (Meta asks for 14% and 20%), so a post that is
 * clear of the 13% bands is fine as a story but not as an ad. Reels is video-first and has its own, taller bottom band and
 * the like and share strip; it is an overlay and a lint only, not a target the templates are laid out for. The like and share column of Reels and Shorts sits at
 * the right edge, between the top and the caption.
 */
const SHARES: Record<SafePreset, { top: number; bottom: number; right?: { w: number; from: number } }> = {
  story: { top: 0.13, bottom: 0.13 },
  reels: { top: 0.12, bottom: 0.22, right: { w: 0.16, from: 0.38 } },
  status: { top: 0.1, bottom: 0.12 },
};

export function bandsOf(p: SafePreset): Band[] {
  const c = SHARES[p];
  const out: Band[] = [
    { id: 'top', x: 0, y: 0, w: 1, h: c.top },
    { id: 'bottom', x: 0, y: 1 - c.bottom, w: 1, h: c.bottom },
  ];
  if (c.right) out.push({ id: 'right', x: 1 - c.right.w, y: c.right.from, w: c.right.w, h: 1 - c.bottom - c.right.from });
  return out;
}

/** A piece of text and where it sits, in design units of the story frame. */
export type TextBox = { x: number; y: number; w: number; h: number; text: string; band: Band['id']; /** Something the person can edit, or a headline. False: a fixed label. */ user: boolean };

/** How much of a text box must lie in a band before it counts: a stray descender is fine. */
const MIN_OVERLAP = 0.25;

/** Is this input a story? Safe zones only make sense for a full 9:16 frame. */
export const isStory = (input: Pick<RenderInput, 'template'>) => !isCarousel(input.template) && !isPuzzle(input.template);

let scratch: HTMLCanvasElement | null = null;

/** Every piece of text of a story at the given moment (the one stills are taken at by default), in design units. */
export function textBoxes(input: RenderInput, at = STILL_TIME) {
  const layout = inputLayout(input);
  const { w, h } = designSize(input.template, layout, inputSeqPages(input));
  const cv = (scratch ??= document.createElement('canvas'));
  // Same shape as the story, a little over a quarter size: big enough for fits that depend on pixels.
  cv.width = Math.round(w / 2);
  cv.height = Math.round(h / 2);
  beginTextLog(cv.width / w, Object.values(input.text));
  // Pictures are skipped: only the text is wanted.
  probe.on = true;
  probe.list = [];
  try {
    renderFrame(cv, { ...input, watermark: false, strip: undefined, guides: false, marks: undefined }, at);
    // A few templates draw one headline twice (colour fringes); keep the first of each.
    const out: (typeof textLog.boxes[number] & { user: boolean })[] = [];
    for (const b of textLog.boxes) {
      if (!out.some((o) => o.text === b.text && Math.abs(o.y - b.y) < 2 && Math.abs(o.x - b.x) < 14)) out.push({ ...b, user: isUserText(b) });
    }
    return out;
  } finally {
    endTextLog();
    probe.on = false;
  }
}

/**
 * The text boxes that sit in a band of the preset, each with the band it overlaps most. Only what the person can edit and
 * headlines, unless `fixed` asks for the small fixed labels too. `at` is the moment of the dry run, `min` the share of a box
 * that must lie in a band to count.
 */
export function lintText(input: RenderInput, preset: SafePreset, o: { fixed?: boolean; at?: number; min?: number } = {}): TextBox[] {
  if (!isStory(input)) return [];
  const bands = bandsOf(preset).map((b) => ({ ...b, x: b.x * SLIDE_W, y: b.y * STORY_H, w: b.w * SLIDE_W, h: b.h * STORY_H }));
  const out: TextBox[] = [];
  const min = o.min ?? MIN_OVERLAP;
  for (const t of textBoxes(input, o.at)) {
    if (!t.user && !o.fixed) continue;
    const area = t.w * t.h;
    if (area <= 0) continue;
    let worst: Band['id'] | null = null;
    let most = 0;
    for (const b of bands) {
      const ox = Math.max(0, Math.min(t.x + t.w, b.x + b.w) - Math.max(t.x, b.x));
      const oy = Math.max(0, Math.min(t.y + t.h, b.y + b.h) - Math.max(t.y, b.y));
      const k = (ox * oy) / area;
      if (k > most) {
        most = k;
        worst = b.id;
      }
    }
    if (worst && most >= min) out.push({ ...t, band: worst });
  }
  return out;
}
