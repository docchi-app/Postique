/**
 * The seams B2's templates stand on, wrapped for 1080-px drawing: the frame painter, photo cover, fit and the mark log.
 * A template scales its context once (design units → 1080 px) and draws in the mockup's numbers; the frame painter wants design units,
 * so `frame()` steps back into them for the call.
 */
import { drawFrame } from '../../engine/frames-creator';
import { cover } from '../../engine/draw';
import { fitText, type FitResult } from '../../creator/fit';
import { mark, markAll, PX, type Box, type FrameId, type Size, type Theme } from '../../creator/contract';
import type { Img } from '../../engine/types';
import { LH, fontOf, type Ink, type Role } from './b2draw';

export type Photo = { img: Img | undefined; sharp: boolean };

/** A carousel draws its slides side by side in strip coordinates: marks carry the slide's x offset (px), set by the template before each slide. */
export const markShift = { x: 0 };

/** The shop's frame family: draws the photo in its frame inside `R` (px) and logs what the frame drew. Returns the photo window in px. */
export function frame(ctx: CanvasRenderingContext2D, id: FrameId, R: Box, ph: Photo, size: Size, theme: Theme): Box {
  ctx.save();
  ctx.scale(PX, PX);
  const r = drawFrame(ctx, id, { x: R.x / PX, y: R.y / PX, w: R.w / PX, h: R.h / PX }, { size, theme, photo: ph.img, sharp: ph.sharp });
  ctx.restore();
  markAll(markShift.x ? r.marks.map((m) => ({ ...m, x: m.x + markShift.x })) : r.marks);
  return { x: r.inner.x * PX, y: r.inner.y * PX, w: r.inner.w * PX, h: r.inner.h * PX };
}

/** A photo painted edge to edge into `R` (px), cropped like CSS object-fit: cover. */
export function coverPx(ctx: CanvasRenderingContext2D, ph: Photo, R: Box, zoom = 1) {
  ctx.save();
  ctx.scale(PX, PX);
  cover(ctx, ph.img, R.x / PX, R.y / PX, R.w / PX, R.h / PX, zoom);
  ctx.restore();
}

/**
 * Fits `s` into `w` px at the role's font: starts at `size`, steps down 3 px, takes `lines` lines at most (a third line only at a smaller size,
 * via `maxH`), never below `min`. When there are two lines, they are balanced (CSS `text-wrap: balance`, which the mockup's headlines use).
 */
export function fit(ctx: CanvasRenderingContext2D, s: string, w: number, o: { lines: number; size: number; min: number; role: Role; hi: boolean; maxH?: number; bold?: number }): FitResult {
  const lh = LH(o.role, o.hi);
  const font = (px: number) => fontOf(o.role, px, o.hi, o.bold);
  const r = fitText(ctx, s, { w }, { lines: o.lines, size: o.size, min: o.min, maxH: o.maxH, lh, font });
  if (r.lines.length === 2 && !s.includes('\n')) {
    ctx.save();
    ctx.font = font(r.size);
    const lines = balance(ctx, s, w, 2);
    ctx.restore();
    if (lines) return { ...r, lines };
  }
  return r;
}

/** Splits `s` into exactly `n` lines with the narrowest widest line (balanced); null when it will not break that way. */
function balance(ctx: CanvasRenderingContext2D, s: string, w: number, n: number): string[] | null {
  const words = s.split(/\s+/).filter(Boolean);
  if (words.length < n) return null;
  let best: string[] | null = null;
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const wa = ctx.measureText(a).width;
    const wb = ctx.measureText(b).width;
    if (wa > w || wb > w) continue;
    const m = Math.max(wa, wb);
    if (m < bestW) {
      bestW = m;
      best = [a, b];
    }
  }
  return best;
}

/* ------------------------------------------------------------------ marks (px at 1080) */

export const markText = (k: Ink, o: { loud?: boolean; pill?: boolean; tag?: string } = {}) =>
  mark({ kind: 'text', x: k.x + markShift.x, y: k.y, w: k.w, h: k.h, text: k.s, px: k.px, ...(o.loud ? { loud: true } : {}), ...(o.pill ? { pill: true } : {}), ...(o.tag ? { tag: o.tag } : {}) });
export const markRect = (b: Box, kind: 'photo' | 'opaque' | 'shade', tag?: string, loud?: boolean) => mark({ kind, x: b.x + markShift.x, y: b.y, w: b.w, h: b.h, ...(tag ? { tag } : {}), ...(loud ? { loud: true } : {}) });
