import { watermark } from './draw';
import { designSize, isCarousel, SLIDE_W, type Img, type Template } from './types';

export type RenderInput = {
  template: Template;
  photos: Img[];
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
};

/** Part of the design to show, in design units. Used to show one carousel slide. */
export type View = { x: number; w: number };

function isLight(t: Template, accent: string) {
  return typeof t.light === 'function' ? t.light(accent) : !!t.light;
}

/** Draws one frame of a template onto a canvas. With a view, only that part is shown. */
export function renderFrame(canvas: HTMLCanvasElement, input: RenderInput, t: number, view?: View) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { w, h } = designSize(input.template);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (view) {
    const s = canvas.width / view.w;
    ctx.setTransform(s, 0, 0, canvas.height / h, -view.x * s, 0);
  } else {
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  try {
    input.template.draw({ ctx, t, photos: input.photos, text: input.text, accent: input.accent });
  } finally {
    ctx.restore();
  }
  if (input.watermark) watermark(ctx, isLight(input.template, input.accent), w, h);
}

/** Size of one visible frame in design units: a slide for carousels, the story otherwise. */
export function frameSize(t: Template) {
  return isCarousel(t) ? { w: SLIDE_W, h: designSize(t).h } : designSize(t);
}

/** The moment still images are taken: after every intro animation has finished. */
export const STILL_TIME = 3.2;
