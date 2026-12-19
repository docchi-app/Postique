/**
 * Canvas helpers the Creator Offer and Price list share (B2). Everything draws in export px at 1080 wide (the template scales the design
 * units 360 → 1080 once), so the numbers are the mockup's numbers. A CSS line box is reproduced by `lineTop`: the glyphs are centred
 * in a box of `size × lh`, so text can be placed by the box top like the mockup does.
 */

export const PAPER = '#F6F1E9';
export const INK = '#1B1714';

export type Role = 'disp' | 'body' | 'lab' | 'num';
const FAM: Record<Role, [string, string]> = {
  disp: ["'Instrument Serif', serif", "'Tiro Devanagari Hindi', serif"],
  body: ["'Inter Tight', sans-serif", "'Mukta', sans-serif"],
  lab: ["'Inter Tight', sans-serif", "'Mukta', sans-serif"],
  num: ["'Inter Tight', sans-serif", "'Inter Tight', sans-serif"],
};
const WEIGHT: Record<Role, number> = { disp: 400, body: 500, lab: 600, num: 600 };
/** Line height (× size) the mockup's CSS gives each role: `.disp` .95 (Hindi 1.22), `.body` 1.3 (Hindi 1.45), `.lab` 1.2, `.num` 1. */
export const LH = (r: Role, hi: boolean) => (r === 'disp' ? (hi ? 1.22 : 0.95) : r === 'body' ? (hi ? 1.45 : 1.3) : r === 'lab' ? 1.2 : 1);

export const fontOf = (r: Role, size: number, hi: boolean, weight = WEIGHT[r]) => `${weight} ${size}px ${FAM[r][hi ? 1 : 0]}`;

/** Baseline y for a line whose CSS box starts at `top`: the glyphs are centred in the box. */
export function lineTop(ctx: CanvasRenderingContext2D, top: number, size: number, lh: number): number {
  const m = ctx.measureText('Hg');
  const asc = m.fontBoundingBoxAscent ?? size * 0.8;
  const desc = m.fontBoundingBoxDescent ?? size * 0.2;
  return top + (size * lh - (asc + desc)) / 2 + asc;
}

export type Pen = { role: Role; size: number; hi: boolean; weight?: number; color: string; spacing?: number; upper?: boolean };

/** Sets the font and, when the engine supports it, the letter spacing (px; Devanagari never gets any: it would split the shirorekha). */
export function setPen(ctx: CanvasRenderingContext2D, p: Pen) {
  ctx.font = fontOf(p.role, p.size, p.hi, p.weight);
  ctx.fillStyle = p.color;
  const ls = p.hi ? 0 : (p.spacing ?? 0) * p.size;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${ls}px`;
}
export const resetPen = (ctx: CanvasRenderingContext2D) => ((ctx as unknown as { letterSpacing: string }).letterSpacing = '0px');

/** Width of `s` in the pen (letter spacing included; the trailing spacing is dropped, so a centred line is centred). */
export function measure(ctx: CanvasRenderingContext2D, s: string, p: Pen): number {
  setPen(ctx, p);
  const w = ctx.measureText(s).width;
  const ls = p.hi ? 0 : (p.spacing ?? 0) * p.size;
  resetPen(ctx);
  return w - (s.length ? ls : 0);
}

/** A text's ink box (px at 1080), the string and its size: what the mark log wants. */
export type Ink = { x: number; y: number; w: number; h: number; s: string; px: number };

/**
 * One line of text placed like the mockup: `top` is its CSS line box top, `align` is about `x`. Returns the ink box measured from the
 * glyphs (actualBoundingBox), for the checker's mark log.
 */
export function line(ctx: CanvasRenderingContext2D, s: string, x: number, top: number, p: Pen, align: 'left' | 'center' | 'right' = 'left'): Ink {
  const text = p.upper && !p.hi ? s.toUpperCase() : s;
  setPen(ctx, p);
  const w = measure(ctx, text, p);
  const lh = LH(p.role, p.hi);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  const base = lineTop(ctx, top, p.size, lh);
  setPen(ctx, p);
  ctx.fillText(text, x0, base);
  const m = ctx.measureText(text);
  resetPen(ctx);
  return { x: x0 - m.actualBoundingBoxLeft, y: base - m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + Math.max(w, m.actualBoundingBoxRight), h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, s: text, px: p.size };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** The pill the mockup's `pill()` makes: height h, side padding h/2, a centred line. Returns its box and the text's ink box. */
export function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  bg: string,
  parts: { s: string; pen: Pen }[],
  o: { anchor?: 'left' | 'center' | 'right'; w?: number; scale?: number } = {},
): { box: { x: number; y: number; w: number; h: number }; ink: Ink[] } {
  const gap = 0;
  const widths = parts.map((q) => measure(ctx, q.s, q.pen));
  const inner = widths.reduce((a, b) => a + b, 0) + gap;
  const w = o.w ?? inner + h; // padding h/2 each side
  const anchor = o.anchor ?? 'left';
  const x0 = anchor === 'left' ? x : anchor === 'right' ? x - w : x - w / 2;
  const sc = o.scale ?? 1;
  ctx.save();
  if (sc !== 1) {
    ctx.translate(x0 + w / 2, y + h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-(x0 + w / 2), -(y + h / 2));
  }
  ctx.fillStyle = bg;
  roundRect(ctx, x0, y, w, h, h / 2);
  ctx.fill();
  const ink: Ink[] = [];
  let cx = x0 + (w - inner) / 2;
  parts.forEach((q, i) => {
    const lh = LH(q.pen.role, q.pen.hi);
    const top = y + (h - q.pen.size * lh) / 2;
    ink.push(line(ctx, q.s, cx, top, q.pen, 'left'));
    cx += widths[i];
  });
  ctx.restore();
  return { box: { x: x0, y, w, h }, ink };
}
