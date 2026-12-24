/* The ground of a post: one background under all its slides, in strip units (n × 360 wide), painted in one piece before any slide. */
import { cover } from '../draw';
import type { Img, SlideArgs } from '../types';
import { footShade } from '../../templates/wave5/strip-b';
import { colour, paperOn, type Look } from './parts';
import type { Ground, DrawnGround } from './types';

/** Narrower originals look soft when they run behind a whole post. */
const WIDEST = 2700;
/** A photo that may run behind the post: there, wider than tall, large, and no face known in it (words and prints would lie on it). */
export function groundFit(img: Img | null | undefined): img is Img {
  if (!img || img.ph || img.fill) return false;
  if (img.sample) return img.w > img.h;
  const { ow, oh, faces } = img.info ?? { ow: img.w, oh: img.h, faces: [] };
  return ow > oh && ow >= WIDEST && !faces.length;
}

/** The part of the ground that is drawn when there is no photo for it. */
export const drawnOf = (g: Ground): DrawnGround => (g.kind === 'photo' ? g.else : g);

/** `fy` is the height in the photo that stays in the middle of the strip, however many slides the post has (`cover` counts by what is left over). */
function middleFy(img: Img, w: number, h: number, fy: number) {
  const dh = img.h * Math.max(w / img.w, h / img.h);
  return dh - h > 0.5 ? Math.min(1, Math.max(0, (fy * dh - h / 2) / (dh - h))) : 0.5;
}

/** Set while one slide is drawn alone with room round it (slide.ts): the ground is only wanted on the slide itself. */
export const alone: { x?: number } = {};

export function drawGround(ctx: CanvasRenderingContext2D, g: Ground, w: number, h: number, look: Look, accent: string, photo?: Img | null) {
  // A photo in this spot was put there by hand: it is always used (`groundFit` is for choosing one automatically).
  if (g.kind === 'photo' && photo && !photo.ph && !photo.fill) {
    ctx.save();
    ctx.beginPath();
    if (alone.x === undefined) ctx.rect(0, 0, w, h);
    else ctx.rect(alone.x - 2, 0, 364, h);
    ctx.clip();
    // The design's place, not the busiest part of the photo: only the person's own drag moves it.
    const img: Img = photo.pan ? photo : { ...photo, info: undefined, bias: undefined, sample: undefined, of: photo.of ?? photo };
    cover(ctx, img, 0, 0, w, h, 1, middleFy(photo, w, h, g.fy ?? 0.5));
    if (g.dim) {
      ctx.fillStyle = `rgba(14,12,10,${g.dim})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (g.shade) {
      ctx.translate(w / 2, h / 2);
      if (g.shade === 'top') ctx.rotate(Math.PI);
      footShade(ctx, w, h);
    }
    return ctx.restore();
  }
  const d = drawnOf(g);
  const col = (c: string) => colour(c, look, { accent } as SlideArgs);
  if (d.kind === 'fade') {
    const f = ctx.createLinearGradient(0, 0, w, 0);
    d.cols.forEach((c, i) => f.addColorStop(i / (d.cols.length - 1), col(c)));
    ctx.fillStyle = f;
    return ctx.fillRect(0, 0, w, h);
  }
  for (const b of d.bands) {
    ctx.fillStyle = b.paper || b.surface ? paperOn(ctx, col(b.col), b.surface) : col(b.col);
    ctx.fillRect(0, b.y, w, b.h);
  }
}

/** The colour at the foot of the last slide, for the mark there; undefined when the paper shows. */
export function endCol(g: Ground): string | undefined {
  const d = drawnOf(g);
  return d.kind === 'fade' ? d.cols[d.cols.length - 1] : d.bands.filter((b) => b.y <= 436 && b.y + b.h >= 436).pop()?.col;
}
