/*
 * Where does text go? While `textLog.on` (a dry run for the safe-zone check), every piece of text a template draws
 * writes down its box: `paintText` and `paintUnits` (headlines), `spaced` (letter-spaced lines) and plain `fillText`
 * (which `textBlock` and most small labels end in). Kept apart from the rest of the engine so text.ts and draw.ts can
 * use it without an import cycle.
 *
 * A dry run draws nothing: while it is on, the text helpers log and return, and `fillText` is replaced by a logger.
 */

/** A box in the units of the frame, plus whether it is something the person typed (or a headline). */
export type LoggedBox = { x: number; y: number; w: number; h: number; text: string; /** From `paintText`: a headline or caption. */ head: boolean; /** Drawn as decoration: a second showing of a word the person types elsewhere (never the place to edit it). Still counted by the safe-zone check. */ decor?: boolean; /** How the text was aligned, and its letter size in the frame's units. */ align?: 'left' | 'center' | 'right'; size?: number; /** The font it was set in, and its width in that font's own units. */ font?: string; fw?: number };

/** Used by the dry run. `base` is canvas pixels per design unit; `fields` are the values of the template's text fields. */
export const textLog = { on: false, base: 1, boxes: [] as LoggedBox[], fields: [] as string[], /** > 0 while a template draws decoration (see `LoggedBox.decor`). */ decor: 0 };

const DEVA = /[ऀ-ॿ꣠-ꣿ]/;

/** Font size in px from a CSS font string. */
export function fontPx(font: string) {
  return parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? '16');
}

/**
 * How far a line of text of this size reaches above and below its baseline: the box the safe-zone check uses.
 * Hindi stands taller (marks above, matras below), so templates anchor titles by their box, not their baseline.
 */
export const reachUp = (size: number, s: string) => size * (DEVA.test(s) ? 1.05 : 0.82);
export const reachDown = (size: number, s: string) => size * (DEVA.test(s) ? 0.45 : 0.25);

/**
 * Called by `paintText`, `paintUnits` and `spaced`. `w` is the text width, `left` its left edge, `y` its baseline,
 * all in the current units. `align`: how the words are lined up (turned sideways: by their middle).
 */
export function logText(ctx: CanvasRenderingContext2D, text: string, left: number, y: number, w: number, size: number, deva: boolean, head = true, align: CanvasTextAlign = ctx.textAlign) {
  const above = deva ? size * 1.05 : size * 0.82;
  const below = deva ? size * 0.45 : size * 0.25;
  const m = ctx.getTransform();
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [px, py] of [[left, y - above], [left + w, y - above], [left, y + below], [left + w, y + below]]) {
    const dx = (m.a * px + m.c * py + m.e) / textLog.base;
    const dy = (m.b * px + m.d * py + m.f) / textLog.base;
    if (dx < x0) x0 = dx;
    if (dx > x1) x1 = dx;
    if (dy < y0) y0 = dy;
    if (dy > y1) y1 = dy;
  }
  textLog.boxes.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, text, head, align: Math.abs(m.b) > Math.abs(m.a) || align === 'center' ? 'center' : align === 'right' || align === 'end' ? 'right' : 'left', size: (size * Math.hypot(m.c, m.d)) / textLog.base, font: ctx.font, fw: w, ...(textLog.decor > 0 ? { decor: true } : {}) });
}

type Fill = (this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number) => void;
let original: Fill | null = null;

/** The left edge of text drawn at `x` with this alignment. */
const leftOf = (align: CanvasTextAlign, x: number, w: number) => (align === 'center' ? x - w / 2 : align === 'right' || align === 'end' ? x - w : x);

function loggingFill(this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number) {
  if (!text) return;
  let w = this.measureText(text).width;
  if (maxWidth !== undefined && w > maxWidth) w = maxWidth;
  logText(this, text, leftOf(this.textAlign, x, w), y, w, fontPx(this.font), DEVA.test(text), false);
}

/** Starts a dry run: text is written down, never drawn. Always pair with `endTextLog`. */
export function beginTextLog(base: number, fields: string[]) {
  textLog.boxes = [];
  textLog.base = base;
  textLog.decor = 0;
  textLog.fields = fields;
  textLog.on = true;
  if (!original) {
    original = CanvasRenderingContext2D.prototype.fillText as Fill;
    CanvasRenderingContext2D.prototype.fillText = loggingFill as typeof CanvasRenderingContext2D.prototype.fillText;
  }
}

export function endTextLog() {
  textLog.on = false;
  if (original) {
    CanvasRenderingContext2D.prototype.fillText = original as typeof CanvasRenderingContext2D.prototype.fillText;
    original = null;
  }
}

const norm = (s: string) => s.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();

/**
 * Is this piece of text something the person can edit? True for text a template draws through `paintText`
 * (its headlines) and for any other text that is part of a field's value, however the template cut it up
 * (upper-cased, cut with an ellipsis, wrapped into lines, split at "/").
 */
export function isUserText(b: LoggedBox) {
  if (b.decor) return false;
  if (b.head) return true;
  const s = norm(b.text);
  if (!s) return false;
  return textLog.fields.some((f) => {
    const v = norm(f);
    return v.includes(s) && (s.length >= 2 || v === s);
  });
}
