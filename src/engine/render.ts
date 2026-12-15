import { watermark } from './draw';
import { resetCovers } from './luma';
import { ladder } from './resize';
import { setPlaceholderDpr } from './placeholder';
import { drawStrip, type StripChrome } from './strip';
import { clearMarks, drawMarks } from './marks';
import { enterStyle, restoreStyle, type TypeSel } from './typestyle';
import { layoutOf, resolveGrid, type GridStyle, type ResolvedGrid } from './layout';
import { designSize, isCarousel, isPuzzle, pagesOf, SLIDE_W, TILE_H, TILE_W, type Img, type SeqSlide, type Template } from './types';
import { seqPages } from './seq';

export type RenderInput = {
  template: Template;
  photos: Img[];
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
  /** Templates with layouts: the chosen layout and style. */
  grid?: GridStyle;
  /** Puzzles: faint lines between tiles. For the preview only, never saved. */
  guides?: boolean;
  /** Type style, text effect, text colour and text animation. Missing means the template's own. */
  type?: TypeSel;
  /** Carousel strip view: seam lines, slide numbers and dimming. For the preview only, never saved. */
  strip?: StripChrome;
  /** Photo slots to mark with an amber "may look soft" dot. For the preview only, never saved. */
  marks?: number[];
  /** Variable-slide carousels: the body slides of this draft. Missing means the template's default count. */
  seq?: SeqSlide[];
};

/** Part of the design to show, in design units. Used to show one carousel slide or puzzle tile. */
export type View = { x: number; w: number; y?: number; h?: number };

function isLight(t: Template, accent: string, grid?: GridStyle) {
  return typeof t.light === 'function' ? t.light(accent, grid) : !!t.light;
}

/** Is the corner where the watermark sits light? That is the last slide's, which a carousel may set apart (`endLight`). */
function isLightAtMark(t: Template, accent: string, grid?: GridStyle) {
  const e = t.endLight;
  return e === undefined ? isLight(t, accent, grid) : typeof e === 'function' ? e(accent, grid) : e;
}

/** Is the design light overall, so marks on top of it are drawn dark? */
export const isLightInput = (input: RenderInput) => isLight(input.template, input.accent, input.grid);

/** The layout an input asks for, if its template has layouts. */
export function inputLayout(input: RenderInput) {
  return layoutOf(input.template, input.grid?.layout);
}

/**
 * Draws one frame of a template onto a canvas. With a view, only that part is shown.
 * `glide` replaces the cells while a layout change is in progress.
 */
export function renderFrame(canvas: HTMLCanvasElement, input: RenderInput, t: number, view?: View, glide?: ResolvedGrid) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const layout = inputLayout(input);
  const { w, h } = designSize(input.template, layout, inputSeqPages(input));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (view) {
    const sx = canvas.width / view.w;
    const sy = canvas.height / (view.h ?? h);
    ctx.setTransform(sx, 0, 0, sy, -view.x * sx, -(view.y ?? 0) * sy);
  } else {
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  const grid = input.grid ? (glide ?? resolveGrid(input.template, input.grid)) : undefined;
  // A dry run that only learns which photo sizes are wanted (ladder.ts) must not wipe what the live frame noted for taps.
  if (!ladder.rec) resetCovers(input.photos);
  // Empty-spot "+" circles size themselves in CSS pixels, so they need the canvas's pixel ratio.
  if (canvas.clientWidth) setPlaceholderDpr(canvas.width / canvas.clientWidth);
  const prevStyle = enterStyle(input.type, input.accent);
  try {
    if (input.strip) {
      // Nothing is drawn beside the strip, so a template's shadows never spill into the margin.
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
    }
    input.template.draw({ ctx, t, photos: input.photos, text: input.text, accent: input.accent, grid, seq: input.seq });
  } finally {
    restoreStyle(prevStyle);
    ctx.restore();
  }
  if (input.guides && isPuzzle(input.template)) tileGuides(ctx, input.template, w, h);
  if (input.watermark) watermark(ctx, isLightAtMark(input.template, input.accent, input.grid), w, h);
  if (input.strip) drawStrip(ctx, input.strip);
  if (canvas.clientWidth) {
    if (input.marks?.length) drawMarks(ctx, input.marks, canvas.width / canvas.clientWidth);
    else clearMarks();
  }
}

/** Faint lines where the puzzle is cut into posts. Light and dark together, so they show on any photo. */
function tileGuides(ctx: CanvasRenderingContext2D, tpl: Template, w: number, h: number) {
  const m = ctx.getTransform();
  const px = 1 / Math.max(0.0001, Math.hypot(m.a, m.b));
  ctx.save();
  ctx.lineWidth = px * 1.1;
  const cols = tpl.puzzle?.cols ?? 3;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  for (const [col, dx] of [['rgba(0,0,0,0.28)', px], ['rgba(255,255,255,0.5)', 0]] as const) {
    ctx.strokeStyle = col;
    for (let c = 1; c < cols; c++) line(c * TILE_W + dx, 0, c * TILE_W + dx, h);
    for (let r = 1; r < Math.round(h / TILE_H); r++) line(0, r * TILE_H + dx, w, r * TILE_H + dx);
  }
  ctx.restore();
}

/** Slides of a variable-slide carousel with this draft's body slides; undefined for every other template (and for a draft with no `seq`: the default count). */
export function inputSeqPages(input: { template: Template; seq?: SeqSlide[] }) {
  return input.template.seq && input.seq ? seqPages(input.template.seq, input.seq) : undefined;
}

/** Size of one visible frame in design units: a slide for carousels, the story or whole puzzle otherwise. */
export function frameSize(t: Template, layoutId?: string) {
  const d = designSize(t, layoutOf(t, layoutId));
  return isCarousel(t) ? { w: SLIDE_W, h: d.h } : d;
}

/** How many slides a carousel has with the chosen layout. */
export function slideCount(t: Template, layoutId?: string) {
  return pagesOf(t, layoutOf(t, layoutId));
}

/** How many slides this input's carousel has (the draft's own count for a variable-slide carousel). */
export function inputPages(input: { template: Template; grid?: { layout?: string }; seq?: SeqSlide[] }) {
  return pagesOf(input.template, layoutOf(input.template, input.grid?.layout), inputSeqPages(input));
}

/** The moment still images are taken: after every intro animation has finished. */
export const STILL_TIME = 3.2;
