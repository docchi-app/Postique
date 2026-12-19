/*
 * Fit text into a box (the app's port of draw.js `data-fit`): start at `size`, step down 3 px until it takes no more than `lines` lines
 * (and no more than `maxH` px of height, so a THIRD line only comes with a smaller size), never below `min`.
 * State: 'fits' = the start size works · 'smaller' = a smaller size works (Words shows amber) · 'long' = does not fit at `min` (red; the post keeps the last text that fit).
 * B0: working first version; C verifies it against the mockup renders in the diff sheets.
 */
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

export function fitText(ctx: CanvasRenderingContext2D, s: string, box: { w: number; h?: number }, o: FitOpts): FitResult {
  const lh = o.lh ?? 1.1;
  const step = o.step ?? 3;
  const maxH = o.maxH ?? box.h ?? 0;
  const saved = ctx.font;
  let size = o.size;
  let res!: { lines: string[]; wide: boolean };
  const over = () => {
    ctx.font = o.font(size);
    res = breakLines(ctx, s, box.w);
    return res.wide || res.lines.length > o.lines || (maxH > 0 && res.lines.length * lh * size > maxH);
  };
  let guard = 80;
  while (over() && size - step >= o.min && guard--) size -= step;
  const bad = over();
  ctx.font = saved;
  return { size, lines: res.lines, h: res.lines.length * lh * size, state: bad ? 'long' : size === o.size ? 'fits' : 'smaller' };
}
