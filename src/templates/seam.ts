import { clamp, print, rrect, wrap, photoIn } from '../engine/draw';
import { cellsOf, type Cell, type Rect } from '../engine/layout';
import { typedLines } from '../engine/lines';
import { lineScale } from '../engine/text';
import type { Img } from '../engine/types';

/** Height of a carousel slide in design units. */
export const SH = 450;

/** Cells written in design units ([x, y, w, h, tilt°?]) on a design `W` wide, as fractions of the whole design. */
export const cellsFrom = (W: number, rects: number[][]): Cell[] => cellsOf(rects.map(([x, y, w, h, r]) => [x / W, y / SH, w / W, h / SH, r ?? 0]));

/** The biggest size (from `size` down to `min`) at which `text` fits in `maxLines` lines of width `maxW`. */
export function fitLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, min: number, maxLines: number, make: (s: number) => string) {
  // typed lines raise the cap (never past 3), and the letters may go a little smaller rather than lose a line
  const typed = typedLines(text);
  if (typed > 1) (maxLines = Math.max(maxLines, typed)), (min = Math.min(min, 10));
  let lines: string[] = [];
  let s = size;
  for (; s >= min; s -= 2) {
    ctx.font = make(s);
    lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { lines, size: s, lh: s * 0.96 * lineScale(text) };
  }
  s = Math.max(min, s + 2);
  ctx.font = make(s);
  return { lines: lines.slice(0, maxLines), size: s, lh: s * 0.96 * lineScale(text) };
}

/**
 * A photo in a white mat with a soft shadow, centred on the cell, dropping in with a little spin.
 * `border` is the mat on the top and sides; `bottom` the mat below (a deeper one gives an instant-photo look).
 */
export function matted(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  r: Rect,
  p: number,
  border: number,
  bottom = border,
  tape: string | null = null,
  tilt = 0,
) {
  const a = r.a * clamp(p * 1.7);
  if (a <= 0.004 || r.w < 1 || r.h < 1) return;
  const q = 1 - p;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - q * 90);
  const s = 1 - 0.1 * q;
  ctx.scale(s, s);
  print(ctx, img, 0, 0, r.w, r.h, r.rot + tilt + q * 0.22, { border, bottom, tapeColor: tape });
  ctx.restore();
}

/** A portrait cut-out: thin white rim, soft shadow, rises into place. */
export function cutout(ctx: CanvasRenderingContext2D, img: Img | undefined, r: Rect, p: number, tilt: number, radius: number) {
  const a = r.a * clamp(p * 1.7);
  if (a <= 0.004 || r.w < 1 || r.h < 1) return;
  const q = 1 - p;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + q * 110);
  ctx.rotate(tilt + q * 0.12);
  const s = 1 - 0.1 * q;
  ctx.scale(s, s);
  const x = -r.w / 2;
  const y = -r.h / 2;
  const rim = 3;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = '#FFFFFF';
  rrect(ctx, x, y, r.w, r.h, radius);
  ctx.fill();
  ctx.restore();
  photoIn(ctx, img, () => rrect(ctx, x + rim, y + rim, r.w - rim * 2, r.h - rim * 2, Math.max(0, radius - rim)), x + rim, y + rim, r.w - rim * 2, r.h - rim * 2);
  ctx.restore();
}
