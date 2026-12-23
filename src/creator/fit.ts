/*
 * Fit text into a box (the app's port of draw.js `data-fit`): start at `size`, step down 3 px until it takes no more than `lines` lines
 * (and no more than `maxH` px of height, so a THIRD line only comes with a smaller size), never below `min`.
 * State: 'fits' = the start size works · 'smaller' = a smaller size works (Words shows amber) · 'long' = does not fit at `min` (red; the post keeps the last text that fit).
 * B0: working first version; C verifies it against the mockup renders in the diff sheets.
 */
import { oneSpaced, typedLines } from '../engine/lines';

export type FitState = 'fits' | 'smaller' | 'long';
export type FitOpts = {
  /** Most lines allowed. */
  lines: number;
  /** Starting size and the floor, in the same px as `box` (1080-wide px for a post). */
  size: number;
  min: number;
  /** Optional height budget: a line more only fits at a smaller size. */
  maxH?: number;
  /** Line height, as a multiple of the size (draw.js default 1.1). */
  lh?: number;
  /** The CSS font for a size in px, e.g. `(px) => `700 ${px}px "Tiro Devanagari Hindi"``. */
  font: (px: number) => string;
  /** Step in px (draw.js: 3). */
  step?: number;
  /** Letter-spacing in em applied while measuring (the mockup's display face: −0.01). Draw with the same value. */
  spacing?: number;
  /** CSS `text-wrap: balance` (the mockup's display text): the same number of lines, as even as they can be. */
  balance?: boolean;
};
export type FitResult = { size: number; lines: string[]; state: FitState; /** Height the lines take, px. */ h: number };

/** Breaks `s` into lines no wider than `w` at the context's current font; honours typed line breaks; a word wider than `w` stays whole (the caller sees it overflow). */
export function breakLines(ctx: CanvasRenderingContext2D, s: string, w: number): { lines: string[]; wide: boolean } {
  const out: string[] = [];
  let wide = false;
  for (const para of s.split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = cur ? cur + ' ' + word : word;
      if (cur && ctx.measureText(next).width > w) {
        out.push(cur);
        cur = word;
      } else cur = next;
      if (ctx.measureText(cur).width > w + 0.5) wide = true;
    }
    out.push(cur);
  }
  return { lines: out, wide };
}

const TYPED_MIN = 26;
const setSpacing = (ctx: CanvasRenderingContext2D, px: number) => {
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
};

export function fitText(ctx: CanvasRenderingContext2D, s: string, box: { w: number; h?: number }, o: FitOpts): FitResult {
  if (s.includes('\n')) {
    // Typed lines raise the line cap; if they still do not fit, the breaks give way, never the words.
    const lines = Math.max(o.lines, typedLines(s));
    let typed = fitBox(ctx, s, box, { ...o, lines });
    // a box made for one row holds two only in small letters: down to the 26 px floor
    if (typed.state === 'long') {
      // and the box grows down to take them at that size
      const maxH = o.maxH ?? box.h ?? 0;
      typed = fitBox(ctx, s, box, { ...o, lines, min: Math.min(o.min, TYPED_MIN), ...(maxH ? { maxH: Math.max(maxH, Math.ceil(lines * (o.lh ?? 1.1) * TYPED_MIN)) } : {}) });
    }
    if (typed.state !== 'long') return typed;
    const joined = fitBox(ctx, oneSpaced(s), box, o);
    return joined.state === 'long' ? typed : joined;
  }
  return fitBox(ctx, s, box, o);
}

function fitBox(ctx: CanvasRenderingContext2D, s: string, box: { w: number; h?: number }, o: FitOpts): FitResult {
  const lh = o.lh ?? 1.1;
  const step = o.step ?? 3;
  const maxH = o.maxH ?? box.h ?? 0;
  const saved = ctx.font;
  let size = o.size;
  let res!: { lines: string[]; wide: boolean };
  const over = () => {
    ctx.font = o.font(size);
    if (o.spacing) setSpacing(ctx, o.spacing * size);
    res = breakLines(ctx, s, box.w);
    return res.wide || res.lines.length > o.lines || (maxH > 0 && res.lines.length * lh * size > maxH);
  };
  let guard = 80;
  // draw.js steps while over and size > min; the last step is clamped to `min` here, so `min` really is a floor (the mockup's lands up to `step - 1` px under it).
  while (over() && size > o.min && guard--) size = Math.max(o.min, size - step);
  const bad = over();
  if (o.balance && res.lines.length > 1 && !res.wide) {
    // Narrow the box until one more line would be needed, keep the narrowest width that still gives this line count.
    const n = res.lines.length;
    let lo = 0;
    let hi = box.w;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      const t = breakLines(ctx, s, mid);
      if (!t.wide && t.lines.length <= n) hi = mid;
      else lo = mid;
    }
    res = breakLines(ctx, s, hi);
  }
  ctx.font = saved;
  setSpacing(ctx, 0);
  return { size, lines: res.lines, h: res.lines.length * lh * size, state: bad ? 'long' : size === o.size ? 'fits' : 'smaller' };
}
