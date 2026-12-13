import { watermark } from './draw';
import { DESIGN_H, DESIGN_W, type Img, type Template } from './types';

export type RenderInput = {
  template: Template;
  photos: Img[];
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
};

/** Templates whose background is light get a dark watermark. */
const LIGHT_BG = new Set(['dump', 'frame']);

/** Draws one frame of a template onto a canvas of any size with a 9:16 shape. */
export function renderFrame(canvas: HTMLCanvasElement, input: RenderInput, t: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(canvas.width / DESIGN_W, 0, 0, canvas.height / DESIGN_H, 0, 0);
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
  if (input.watermark) {
    const lightBg = LIGHT_BG.has(input.template.id) && !(input.template.id === 'frame' && input.accent === '#0B0B0C');
    watermark(ctx, lightBg);
  }
}

/** The moment the still image is taken: after every intro animation has finished. */
export const STILL_TIME = 3.2;
