/*
 * Photo effects of a doc's photo layer (factory F2): `crop` (cut the top / bottom of the source before the frame fits it) and `blur: 'top-line'`
 * (hide the first bubble row of a chat screenshot, as a mosaic). Pure and still: the result is a new Img over a small canvas, cached per source + settings.
 * Privacy (D-004, D-093): this runs on the device before any frame sees the pixels, so nothing cropped or hidden can reach a frame, an export or a thumb.
 */
import type { Img } from '../types';
import type { PhotoCrop } from './types';

/** The blurred strip: the top 9% of the cropped picture (one bubble row of a 9:19.5 screenshot, cut to a card). */
export const NAME_LINE = 0.09;
/**
 * A chat's header (status bar + name bar) has a fixed size on screen, so its share of the height grows on shorter phones: ~10% at 9:20, ~13% at 9:16.
 * A tall picture loses at least this share of its WIDTH from the top, so the name bar is gone at every phone shape, also when the person trimmed the bottom of
 * the screenshot first (it is shorter, the bar is not). Privacy wins over a line of chat. Only a picture near square or wider (cut down to the bubbles) stays on `crop.top`.
 */
export const HEADER_OF_WIDTH = 0.32;
const TALL = 1.2;
const cache = new WeakMap<object, Map<string, Img>>();

export function fxImg(img: Img | undefined, crop?: PhotoCrop, hide?: boolean): Img | undefined {
  if (!img || img.ph || (!crop && !hide)) return img;
  const key = `${crop?.top ?? 0}|${crop?.bottom ?? 0}|${hide ? 1 : 0}`;
  let m = cache.get(img.el as object);
  if (!m) cache.set(img.el as object, (m = new Map()));
  const hit = m.get(key);
  if (hit && hit.w === Math.round(img.w)) {
    // the pixels are cached, the person's crop pick is not: it can change on the same picture
    if (hit.bias === img.bias) return hit;
    const again = { ...hit, bias: img.bias };
    m.set(key, again);
    return again;
  }
  const header = crop?.top && img.h / img.w >= TALL ? (HEADER_OF_WIDTH * img.w) / img.h : 0;
  const top = Math.min(0.3, Math.max(0, crop?.top ?? 0, header));
  const bot = Math.min(0.3, Math.max(0, crop?.bottom ?? 0));
  const sy = Math.round(img.h * top);
  const sh = Math.max(1, Math.round(img.h * (1 - top - bot)));
  const cv = document.createElement('canvas');
  cv.width = img.w;
  cv.height = sh;
  const g = cv.getContext('2d')!;
  g.drawImage(img.el, 0, sy, img.w, sh, 0, 0, img.w, sh);
  if (hide) {
    const bh = Math.round(sh * NAME_LINE);
    // a mosaic of the strip (opaque, deterministic): downscale to ~28 px cells, then scale back up without smoothing
    const cell = Math.max(12, Math.round(bh / 3));
    const tw = Math.max(1, Math.ceil(img.w / cell));
    const th = Math.max(1, Math.ceil(bh / cell));
    const tiny = document.createElement('canvas');
    tiny.width = tw;
    tiny.height = th;
    const tg = tiny.getContext('2d')!;
    tg.imageSmoothingQuality = 'high';
    tg.drawImage(cv, 0, 0, img.w, bh, 0, 0, tw, th);
    g.imageSmoothingEnabled = false;
    g.drawImage(tiny, 0, 0, tw, th, 0, 0, img.w, bh);
  }
  const out: Img = { ...img, el: cv, w: img.w, h: sh };
  m.set(key, out);
  return out;
}
