import { renderFrame, STILL_TIME, type RenderInput } from '../render';
import { defaultSeq } from '../seq';
import { SLIDE_W } from '../types';
import { overhang } from './compile';
import { alone } from './ground';

/** Room left of a slide while it is drawn alone, and the most on its right. With both at 2× that is 5760×2700, under iOS's 16.7 million pixel limit. */
const ROOM = 300;

/**
 * One slide of a carousel on its own canvas. A design's photos cross the joins, and a photo cut by the canvas edge is sampled
 * a little differently: so a design's slide is drawn with room round it and the middle kept, the same pixels as in the whole strip.
 * The canvas ends where the parts on the slide end. Its start stays put, and nothing is
 * clipped away: either would be cheaper, and either changes some pixels.
 */
export function renderSlide(c: HTMLCanvasElement, input: RenderInput, i: number) {
  const plain = () => renderFrame(c, input, STILL_TIME, { x: i * SLIDE_W, w: SLIDE_W });
  const spec = input.template.seq;
  if (!spec?.passes) return plain();
  const k = c.width / SLIDE_W;
  const right = Math.round(Math.ceil(Math.min(ROOM, overhang(input.template, input.seq ?? defaultSeq(spec), input.photos, i))) * k);
  const side = Math.round(ROOM * k);
  const wide = document.createElement('canvas');
  wide.width = side + c.width + right;
  wide.height = c.height;
  // No memory for it: a few edge pixels off is better than an empty picture.
  if (!wide.getContext('2d')) return plain();
  alone.x = i * SLIDE_W;
  try {
    renderFrame(wide, input, STILL_TIME, { x: i * SLIDE_W - side / k, w: wide.width / k });
  } finally {
    alone.x = undefined;
  }
  const g = c.getContext('2d');
  g?.setTransform(1, 0, 0, 1, 0, 0);
  g?.clearRect(0, 0, c.width, c.height);
  g?.drawImage(wide, -side, 0);
  // Its memory goes back at once, not when the browser gets round to it.
  wide.width = 0;
  wide.height = 0;
}
