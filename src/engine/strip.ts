import { lumaAt } from './luma';
import { SLIDE_H, SLIDE_W } from './types';

/*
 * The strip view of a carousel: preview chrome only. Seam lines, slide numbers, the dimming of the
 * slides that are not in focus. None of this is ever part of a saved file: only `renderFrame` calls
 * it, and only when the preview passes a `strip`.
 */

export type StripChrome = {
  /** Design x at the centre of the view, so slides are dimmed by how far they are from it. */
  focus: number;
  /** 0 = the whole strip is shown, 1 = one slide is shown large. */
  k: number;
  /** The slide the person is on. */
  slide: number;
  pages: number;
  /** Device pixels per CSS pixel, so lines and numbers keep their size on screen. */
  dpr: number;
  accent: string;
  /** Slide height in design units (default SLIDE_H). */
  slideH?: number;
};

/** How much of each neighbour peeks in beside the current slide (a fraction of a slide). */
export const PEEK = 0.15;
/** Viewport in design units when one slide is shown: the slide plus a peek on each side. */
export const STRIP_VIEW = { w: SLIDE_W * (1 + 2 * PEEK), h: SLIDE_H + 54 };
/** The strip viewport for a template whose slides are `slideH` tall (9:16 Creator frames: 640). */
export const stripViewOf = (slideH: number = SLIDE_H) => (slideH === SLIDE_H ? STRIP_VIEW : { w: STRIP_VIEW.w, h: slideH + 54 });

const smooth = (x: number) => {
  const v = x < 0 ? 0 : x > 1 ? 1 : x;
  return v * v * (3 - 2 * v);
};

let numFont = '';
let numSize = 0;

/** Draws the chrome on top of a finished frame. `m` is the transform the frame was drawn with. */
export function drawStrip(ctx: CanvasRenderingContext2D, c: StripChrome) {
  const SH = c.slideH ?? SLIDE_H;
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  const css = c.dpr / scale; // one CSS pixel in design units
  ctx.save();

  // Dim the slides that are away from the centre of the view.
  const dim = 0.46 * c.k;
  if (dim > 0.004) {
    ctx.fillStyle = '#08080A';
    for (let i = 0; i < c.pages; i++) {
      const away = smooth(Math.abs(i * SLIDE_W + SLIDE_W / 2 - c.focus) / SLIDE_W - 0.25);
      if (away <= 0.002) continue;
      ctx.globalAlpha = dim * away;
      ctx.fillRect(i * SLIDE_W, 0, SLIDE_W, SH);
    }
    ctx.globalAlpha = 1;
  }

  // Seam lines: light by default, dark where the picture under them is bright. Where no picture
  // sits under the seam (paper, plain colour), both, so the line shows on any background.
  const lw = Math.max(css * 1.1, 0.4);
  for (let i = 1; i < c.pages; i++) {
    const x = i * SLIDE_W;
    const L = lumaAt(m, x - css, 0, x + css, SH);
    if (L < 0) {
      ctx.fillStyle = 'rgba(10,10,12,0.42)';
      ctx.fillRect(x - lw / 2 + css * 0.8, 0, lw, SH);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(x - lw / 2 - css * 0.2, 0, lw, SH);
    } else {
      ctx.fillStyle = L > 0.6 ? 'rgba(10,10,12,0.5)' : 'rgba(255,255,255,0.82)';
      ctx.fillRect(x - lw / 2, 0, lw, SH);
    }
  }

  // Slide numbers above each slide, and a frame round the current one: whole-strip view only.
  const wk = 1 - c.k;
  if (wk > 0.02) {
    const size = Math.round((11 * c.dpr) / scale * 4) / 4;
    if (size !== numSize) {
      numSize = size;
      numFont = `600 ${size}px Geist, system-ui, sans-serif`;
    }
    ctx.globalAlpha = wk;
    ctx.font = numFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < c.pages; i++) {
      ctx.fillStyle = i === c.slide ? c.accent : 'rgba(255,255,255,0.62)';
      ctx.fillText(String(i + 1), i * SLIDE_W + SLIDE_W / 2, -7 * css);
    }
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2 * css;
    ctx.strokeRect(c.slide * SLIDE_W + css, css, SLIDE_W - 2 * css, SH - 2 * css);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}
