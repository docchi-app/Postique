/*
 * What templates tell the checker (markLog, AC-C4). Helpers over contract.ts `mark()`. All no-ops unless `markLog.on` (qa/creator-check.mjs turns it on),
 * so a real draw pays one boolean per call. Call them with the ctx in DESIGN units (360 wide, as templates draw): boxes are converted to post px (×PX).
 * A carousel logs in strip px; the checker splits slides by x.
 *
 * Paint order matters: log a pill/card (`markRect('opaque', …)`) BEFORE the text on it, and a shade before the text on it. A text logged earlier than an
 * opaque box that overlaps it counts as covered.
 */
import { fontPx } from '../engine/textlog';
import { PX, markLog, mark, type Box, type Mark } from './contract';
import type { FitResult } from './fit';

/** The ink box of a line of text at (x, y) in the context's current font, alignment and baseline, in design units (measureText actualBoundingBox*). */
export function inkBox(ctx: CanvasRenderingContext2D, s: string, x: number, y: number): Box {
  const m = ctx.measureText(s);
  return { x: x - m.actualBoundingBoxLeft, y: y - m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
}

const px = (b: Box) => ({ x: b.x * PX, y: b.y * PX, w: b.w * PX, h: b.h * PX });

export type TextMarkOpts = {
  /** The one loud element of the frame (price pill, number, stamp). */
  loud?: boolean;
  /** The text sits on its own opaque pill/card, or on a designed shade (≥ 60 %): text-on-photo is fine. */
  pill?: boolean;
  tag?: string;
};

/** Logs one line of text (already set on ctx: font, align, baseline). Does not draw. */
export function markText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextMarkOpts = {}) {
  if (!markLog.on || !s.trim()) return;
  mark({ kind: 'text', text: s, px: fontPx(ctx.font) * PX, ...px(inkBox(ctx, s, x, y)), loud: o.loud, pill: o.pill, tag: o.tag });
}

/** `fillText` + `markText`: the usual way to draw a line the checker should see. */
export function drawText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextMarkOpts = {}) {
  ctx.fillText(s, x, y);
  markText(ctx, s, x, y, o);
}

/** Draws lines (from `fitText`) one under the other from (x, y) with the fitted size's line height, logging each line; returns the height used, design units. */
export function drawLines(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, lh: number, o: TextMarkOpts = {}) {
  lines.forEach((l, i) => drawText(ctx, l, x, y + i * lh, o));
  return lines.length * lh;
}

/** Logs a rectangle: `opaque` (a pill / card ≥ 60 % opaque), `shade` (a designed shade under text on a photo), `photo` (a photo window with no frame), `label` (the brand-deal pill: `capPx` = its text's cap height in post px). */
export function markRect(kind: 'opaque' | 'shade' | 'photo' | 'label', b: Box, o: { capPx?: number; tag?: string } = {}) {
  if (!markLog.on) return;
  mark({ kind, ...px(b), ...(o.capPx ? { px: o.capPx } : {}), tag: o.tag });
}

/** A text that did not fit at its minimum size ('long'): the checker fails it (AC-B4's red state). */
export function markFit(r: Pick<FitResult, 'state'>, tag: string, text = '') {
  if (markLog.on && r.state === 'long') mark({ kind: 'fit', x: 0, y: 0, w: 0, h: 0, text, tag } satisfies Mark);
}
