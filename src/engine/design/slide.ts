import { renderFrame, STILL_TIME, type RenderInput } from '../render';
import { SLIDE_W } from '../types';

/** Room round a design's slide while it is drawn alone: about what a crossing print reaches. At 2× this is 5760×2700, under iOS's 16.7 million pixel limit. */
const AROUND = 300;

/**
 * One slide of a carousel on its own canvas. A design's photos cross the joins, and a photo cut by the canvas edge is sampled
 * a little differently: so a design's slide is drawn with room round it and the middle kept, the same pixels as in the whole strip.
 */
export function renderSlide(c: HTMLCanvasElement, input: RenderInput, i: number) {
  if (!input.template.seq?.passes) return renderFrame(c, input, STILL_TIME, { x: i * SLIDE_W, w: SLIDE_W });
  const side = Math.round((AROUND * c.width) / SLIDE_W);
  const wide = document.createElement('canvas');
  wide.width = c.width + side * 2;
  wide.height = c.height;
  const around = (side * SLIDE_W) / c.width;
  renderFrame(wide, input, STILL_TIME, { x: i * SLIDE_W - around, w: SLIDE_W + around * 2 });
  c.getContext('2d')!.drawImage(wide, -side, 0);
  wide.width = 0;
}
