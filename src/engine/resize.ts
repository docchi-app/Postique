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

/**
 * How `fitted()` behaves. In the live preview (`live`) a frame never shrinks anything: it draws the copy that is ready (or the picture
 * itself) and asks for the missing size to be made when the page is idle. In a dry run (`rec`) it only writes down what each picture
 * is asked for (the long side wanted, in canvas pixels). Saving uses neither, and shrinks on the spot as before.
 */
export const ladder = { live: false, rec: null as Map<Img, number> | null };

/** The size a copy is made at for a wanted long side: a fixed ladder, so a slow zoom reuses a few copies. */
export const ladderSide = (need: number) => Math.ceil(Math.pow(STEP, Math.ceil(Math.log(need) / Math.log(STEP))));

/** Sizes asked for during a live frame that were not ready: the idle worker (ladder.ts) makes them. */
export const wanted = new Map<Img, Set<number>>();
let onWanted: (() => void) | null = null;
/** Queues the copy of `img` at `side` for the idle worker. Returns true if it was not queued yet. */
export function want(img: Img, side: number) {
  let set = wanted.get(img);
  if (!set) wanted.set(img, (set = new Set()));
  if (set.has(side)) return false;
  set.add(side);
  return true;
}
export const setWantedListener = (fn: (() => void) | null) => (onWanted = fn);

/** The copy of `img` at ladder size `side`, made now if it does not exist yet. */
export function ensure(img: Img, side: number): Img {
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
      free(m.get(oldest)!);
      m.delete(oldest);
    }
  }
  m.set(side, out);
  return out;
}

/** Is the copy at this size already made? */
export const ready = (img: Img, side: number) => !!sized.get(img.el as unknown as object)?.has(side);

/** The smallest ready copy that is at least `side` long and at most about twice as big: close enough to draw from without making another. */
export function covered(img: Img, side: number): Img | undefined {
  const m = sized.get(img.el as unknown as object);
  let best: Img | undefined;
  let bs = side * 2.2;
  if (m) for (const [k, v] of m) if (k >= side && k <= bs) [best, bs] = [v, k];
  return best;
}

/** Hands `img` a ready-made smaller copy (the filter worker makes half and quarter size ones), found by its own long side. */
export function seed(img: Img, copy: Img) {
  const key = img.el as unknown as object;
  let m = sized.get(key);
  if (!m) sized.set(key, (m = new Map()));
  m.set(Math.max(copy.w, copy.h), copy);
}

/** Lets go of a shrunk copy's memory (a canvas, or an image bitmap from the worker). */
function free(v: Img) {
  if (v.el instanceof HTMLCanvasElement) v.el.width = 0;
  else if (v.el instanceof ImageBitmap) v.el.close();
}

/** A copy of `img` with a long side of at least `need` pixels, never much more. */
export function fitted(img: Img, need: number): Img {
  if (ladder.rec) {
    if (need > (ladder.rec.get(img) ?? 0)) ladder.rec.set(img, need);
    return img;
  }
  const long = Math.max(img.w, img.h);
  if (!(need > 0) || long <= need * 1.5) return img;
  const side = ladderSide(need);
  if (side * 1.5 >= long) return img;
  if (!ladder.live) return ensure(img, side);
  const m = sized.get(img.el as unknown as object);
  const hit = m?.get(side) ?? covered(img, side);
  if (hit) return hit;
  if (want(img, side)) onWanted?.();
  // The nearest bigger copy that is ready (never a smaller one, which would look soft), else the picture itself.
  let best: Img | undefined;
  let bs = Infinity;
  if (m) for (const [k, v] of m) if (k > side && k < bs) [best, bs] = [v, k];
  return best ?? img;
}

/** Forgets the shrunk copies of a picture (when it is replaced or saved). */
export function forget(img: Img) {
  wanted.delete(img);
  const m = sized.get(img.el as unknown as object);
  if (!m) return;
  for (const v of m.values()) free(v);
  sized.delete(img.el as unknown as object);
}
