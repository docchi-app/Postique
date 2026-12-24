/*
 * An upright photo in a wide `night` box (one that two slides share). Filling the box would blow it up to one soft face, so it keeps
 * about the size it has on a slide of its own, at the right side of the box, and its left edge melts into a dark, very soft copy of itself.
 */
import { SLIDE_W, type Img } from '../types';
import { WIDE, type FreePart, type PhotoPart } from './types';

/** How far the left edge takes to melt. */
const MELT = 110;

const made = new WeakMap<FreePart[], Map<string, FreePart[]>>();
/** The parts with each upright photo stood aside in its wide box. The same list for the same photos: other answers are kept by it. */
export function aside(parts: FreePart[], photos: (Img | undefined)[]): FreePart[] {
  let shot = -1;
  const to = parts.map((p) => {
    if (p.kind !== 'photo') return 0;
    const img = photos[++shot];
    if (!p.night || p.w <= SLIDE_W || !img || img.ph || img.w >= img.h * WIDE) return 0;
    // A little wider than the whole photo would be: it fills the box from top to foot.
    return Math.round(Math.min(430, Math.max(350, p.h * (img.w / img.h) * 1.2)));
  });
  if (!to.some(Boolean)) return parts;
  const key = to.join();
  const had = made.get(parts) ?? new Map<string, FreePart[]>();
  made.set(parts, had);
  const out = had.get(key) ?? parts.map((p, i) => (to[i] ? { ...(p as PhotoPart), x: (p as PhotoPart).x + (p as PhotoPart).w - to[i], w: to[i], in: { x: (p as PhotoPart).x, w: (p as PhotoPart).w } } : p));
  had.set(key, out);
  return out;
}

const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const softs = new WeakMap<object, HTMLCanvasElement>();
/** The photo so soft that nothing in it can be recognised, filling a box of `w` × `h`. */
function softOf(img: Img, w: number, h: number) {
  const had = softs.get(img.el);
  if (had) return had;
  const s = Math.min(img.w / w, img.h / h);
  let from: CanvasImageSource = img.el;
  let cut = [(img.w - w * s) / 2, (img.h - h * s) / 2, w * s, h * s];
  // Down in steps, so all of it counts, and up again in steps, so no squares show.
  for (const cw of [160, 40, 13, 40, 160, 320]) {
    const c = canvas(cw, Math.max(4, Math.round((cw * h) / w)));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, cut[0], cut[1], cut[2], cut[3], 0, 0, c.width, c.height);
    [from, cut] = [c, [0, 0, c.width, c.height]];
  }
  softs.set(img.el, from as HTMLCanvasElement);
  return from as HTMLCanvasElement;
}

/** Draws the soft copy over the whole box `p`, which starts at `left` on the strip, and the photo itself from `at` in it on, its left edge melting. */
export function melted(ctx: CanvasRenderingContext2D, img: Img, p: PhotoPart, at: number, left: number, photo: () => void) {
  const m = ctx.getTransform();
  // The copy ends where the photo is whole.
  const wide = at + MELT;
  const soft = softOf(img, wide, p.h);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(soft, left, p.y, wide, p.h);
  ctx.fillStyle = 'rgba(14,10,34,0.5)';
  ctx.fillRect(left, p.y, wide, p.h);
  ctx.restore();
  // The copy comes back over the photo's left edge.
  const [x0, x1] = [Math.round(m.e + (left + at) * m.a) - 1, Math.round(m.e + (left + at + MELT) * m.a)];
  const [y0, y1] = [Math.round(m.f + p.y * m.d), Math.round(m.f + (p.y + p.h) * m.d)];
  const edge = canvas(x1 - x0, y1 - y0);
  const g = edge.getContext('2d')!;
  g.drawImage(ctx.canvas, x0, y0, edge.width, edge.height, 0, 0, edge.width, edge.height);
  photo();
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, edge.width, 0);
  for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgba(0,0,0,${(1 - (i / 8) ** 2 * (3 - i / 4)).toFixed(3)})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, edge.width, edge.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(edge, x0, y0);
  ctx.restore();
  edge.width = 0;
}
