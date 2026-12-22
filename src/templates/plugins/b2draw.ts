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

/** Scales what is drawn next by `k` about (x, y). */
export function scaleAbout(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
}

/**
 * An add pill (X2: day 1 invents nothing; "Add your offer", "Taking orders?", "Add your prices"): a dashed outline in the pen's colour with its
 * line centred inside, `h` tall, `pad` px of space either side of the text. `lhBox` is the text box height as a multiple of the size (where the
 * line sits inside the pill). Drawn in the editor and thumbnails only (the caller checks `preview`). Returns the text's ink box.
 */
export function addPill(ctx: CanvasRenderingContext2D, cx: number, y: number, h: number, text: string, pen: Pen, pad: number, lhBox: number): Ink {
  const w = measure(ctx, text, pen) + pad;
  ctx.save();
  ctx.strokeStyle = pen.color;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  roundRect(ctx, cx - w / 2, y, w, h, h / 2);
  ctx.stroke();
  ctx.restore();
  return line(ctx, text, cx, y + (h - pen.size * lhBox) / 2, pen, 'center');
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
  const widths = parts.map((q) => measure(ctx, q.s, q.pen));
  const inner = widths.reduce((a, b) => a + b, 0);
  const w = o.w ?? inner + h; // padding h/2 each side
  const anchor = o.anchor ?? 'left';
  const x0 = anchor === 'left' ? x : anchor === 'right' ? x - w : x - w / 2;
  const sc = o.scale ?? 1;
  ctx.save();
  if (sc !== 1) scaleAbout(ctx, x0 + w / 2, y + h / 2, sc);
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

/**
 * The day-1 prompt of a post that has nothing of the person's yet ("Add your offer", "Add your prices"): the words themselves, big, in the display face and the accent at
 * half strength, so the card reads as a designed card waiting for one fact, not an empty one with a dashed pill. Fitted into `w` over at most two lines, centred in
 * the box (cx, top .. top + h). Returns each line's ink box, for the mark log.
 */
export function ghostLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  size: number,
  cx: number,
  top: number,
  h: number,
  hi: boolean,
  color: string,
): Ink[] {
  const lh = LH('disp', hi) * size;
  const y0 = top + (h - lines.length * lh) / 2;
  ctx.save();
  ctx.globalAlpha = 0.5;
  const out = lines.map((ln, i) => line(ctx, ln, cx, y0 + i * lh, { role: 'disp', size, hi, color }, 'center'));
  ctx.restore();
  return out;
}
