import type { Img } from './types';

/**
 * Shrinks a picture in halving steps, each with high-quality smoothing.
 * One big jump (say 4000 → 1000 px) skips pixels and looks jagged; steps don't.
 */
export function resize(src: CanvasImageSource, w: number, h: number, maxSide: number): Img {
  const target = Math.min(1, maxSide / Math.max(w, h));
  if (target === 1) return { el: src, w, h };
  let cur: CanvasImageSource = src;
  let cw = w;
  let ch = h;
  const tw = Math.round(w * target);
  const th = Math.round(h * target);
  while (cw / 2 >= tw) {
    const c = document.createElement('canvas');
    c.width = Math.round(cw / 2);
    c.height = Math.round(ch / 2);
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, c.width, c.height);
    cur = c;
    cw = c.width;
    ch = c.height;
  }
  if (cw !== tw || ch !== th) {
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, tw, th);
    cur = c;
  }
  return { el: cur, w: tw, h: th };
}


/*
 * Drawing a big photo into a small box in one go (say 4000 px into a 1000 px
 * frame) skips pixels: fine detail turns into gritty lines and moiré, worst in
 * Safari and in tilted frames. So photos are first shrunk, in steps, to about
 * the size they are drawn at, and those copies are kept for the next frame.
 */
const STEP = 1.15;
const KEEP = 6;
const sized = new WeakMap<object, Map<number, Img>>();

/** A copy of `img` with a long side of at least `need` pixels, never much more. */
export function fitted(img: Img, need: number): Img {
  const long = Math.max(img.w, img.h);
  if (!(need > 0) || long <= need * 1.5) return img;
  // Round the size up to a fixed ladder, so a slow zoom reuses a few copies.
  const side = Math.ceil(Math.pow(STEP, Math.ceil(Math.log(need) / Math.log(STEP))));
  if (side * 1.5 >= long) return img;
  const key = img.el as unknown as object;
  let m = sized.get(key);
  if (!m) sized.set(key, (m = new Map()));
  let out = m.get(side);
  if (out) {
    // Most recently used last.
    m.delete(side);
  } else {
    out = resize(img.el, img.w, img.h, side);
    if (m.size >= KEEP) {
      const oldest = m.keys().next().value as number;
      const old = m.get(oldest)!;
      if (old.el instanceof HTMLCanvasElement) old.el.width = 0;
      m.delete(oldest);
    }
  }
  m.set(side, out);
  return out;
}

/** Forgets the shrunk copies of a picture (when it is replaced or saved). */
export function forget(img: Img) {
  const m = sized.get(img.el as unknown as object);
  if (!m) return;
  for (const v of m.values()) if (v.el instanceof HTMLCanvasElement) v.el.width = 0;
  sized.delete(img.el as unknown as object);
}
