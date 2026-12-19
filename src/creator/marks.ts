/*
 * What templates tell the checker (markLog, AC-C4). Helpers over contract.ts `mark()`. All no-ops unless `markLog.on` (qa/creator-check.mjs turns it on),
 * so a real draw pays one boolean per call. Call them with the ctx in whatever units you draw in: design units, a frame's local px inside `decorate`, a tilted
 * print: boxes go through the context's transform to post px (×PX, strip px for a carousel; the checker splits slides by x).
 *
 * Paint order matters: log a pill/card (`markRect('opaque', …)`) BEFORE the text on it, and a shade before the text on it. A text logged earlier than an
 * opaque box that overlaps it counts as covered.
 */
import { fontPx } from '../engine/textlog';
import { PX, markLog, mark, type Box, type Mark } from './contract';
import type { FitResult } from './fit';

/** The ink box of a line of text at (x, y) in the context's current font, alignment and baseline, in the context's current units (measureText actualBoundingBox*). */
export function inkBox(ctx: CanvasRenderingContext2D, s: string, x: number, y: number): Box {
  const m = ctx.measureText(s);
  return { x: x - m.actualBoundingBoxLeft, y: y - m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
}

/**
 * A box in the context's CURRENT units → post px, whatever the transform: design units, a frame's local px inside `decorate`, a tilted print (the box of the
 * rotated box), a carousel slide. The map goes through `markLog.base`, the transform renderFrame had when the template's draw began.
 */
function toPost(ctx: CanvasRenderingContext2D, b: Box) {
  const m = markLog.base.inverse().multiply(ctx.getTransform());
  const pts = [m.transformPoint(new DOMPoint(b.x, b.y)), m.transformPoint(new DOMPoint(b.x + b.w, b.y)), m.transformPoint(new DOMPoint(b.x, b.y + b.h)), m.transformPoint(new DOMPoint(b.x + b.w, b.y + b.h))];
  const xs = pts.map((p) => p.x * PX);
  const ys = pts.map((p) => p.y * PX);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, scale: Math.hypot(m.a, m.b) * PX };
}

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
  const { scale, ...box } = toPost(ctx, inkBox(ctx, s, x, y));
  mark({ kind: 'text', text: s, px: fontPx(ctx.font) * scale, ...box, loud: o.loud, pill: o.pill, tag: o.tag });
}

/** `fillText` + `markText`: the usual way to draw a line the checker should see. */
export function drawText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextMarkOpts = {}) {
  ctx.fillText(s, x, y);
  markText(ctx, s, x, y, o);
}

/** Draws lines (from `fitText`) one under the other from (x, y) with the fitted size's line height, logging each line; returns the height used, in the context's units. */
export function drawLines(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, lh: number, o: TextMarkOpts = {}) {
  lines.forEach((l, i) => drawText(ctx, l, x, y + i * lh, o));
  return lines.length * lh;
}

type RectKind = 'opaque' | 'shade' | 'photo' | 'label';
type RectOpts = { capPx?: number; tag?: string };

/**
 * Logs a rectangle: `opaque` (a pill / card ≥ 60 % opaque), `shade` (a designed shade under text on a photo), `photo` (a photo window with no frame),
 * `label` (the brand-deal pill: `capPx` = its text's cap height in post px).
 * `markRect(ctx, kind, box)` maps the box through ctx's transform (use this one, esp. inside `decorate`); `markRect(kind, box)` takes design units at the base transform.
 */
export function markRect(ctx: CanvasRenderingContext2D, kind: RectKind, b: Box, o?: RectOpts): void;
export function markRect(kind: RectKind, b: Box, o?: RectOpts): void;
export function markRect(a: CanvasRenderingContext2D | RectKind, b: RectKind | Box, c?: Box | RectOpts, d?: RectOpts) {
  if (!markLog.on) return;
  const [ctx, kind, box, o] = typeof a === 'string' ? [null, a, b as Box, (c as RectOpts) ?? {}] : [a, b as RectKind, c as Box, d ?? {}];
  const p = ctx ? toPost(ctx, box) : { x: box.x * PX, y: box.y * PX, w: box.w * PX, h: box.h * PX };
  mark({ kind, x: p.x, y: p.y, w: p.w, h: p.h, ...(o.capPx ? { px: o.capPx } : {}), tag: o.tag });
}

/** A text that did not fit at its minimum size ('long'): the checker fails it (AC-B4's red state). */
export function markFit(r: Pick<FitResult, 'state'>, tag: string, text = '') {
  if (markLog.on && r.state === 'long') mark({ kind: 'fit', x: 0, y: 0, w: 0, h: 0, text, tag } satisfies Mark);
}
