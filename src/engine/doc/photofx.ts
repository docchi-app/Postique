/*
 * Photo effects of a doc's photo layer (factory F2): `crop` (cut the top / bottom of the source before the frame fits it) and `blur: 'top-line'`
 * (hide the first bubble row of a chat screenshot, as a mosaic). Pure and still: the result is a new Img over a small canvas, cached per source + settings.
 * Privacy (D-004, D-093): this runs on the device before any frame sees the pixels, so nothing cropped or hidden can reach a frame, an export or a thumb.
 */
import { onRepaint } from '../repaint';
import type { Img } from '../types';
import type { PhotoCrop } from './types';
import { commonColour, firstLine } from './chatlines';

/** The blurred strip: the top 9% of the cropped picture (one bubble row of a 9:19.5 screenshot, cut to a card). */
export const NAME_LINE = 0.09;
/**
 * The strip is never thinner than this share of the WIDTH: a chat's text size follows the screen width, so on a picture trimmed to a message or two the
 * sender line is taller than 9% of the height. Measured: a group bubble's name / phone line under an 8 dp margin ends at 9.2% of a 360 dp wide screen.
 */
export const NAME_OF_WIDTH = 0.095;
/**
 * A chat's header (status bar + name bar) has a fixed size on screen, so its share of the height grows on shorter phones: ~10% at 9:20, ~13% at 9:16.
 * A tall picture loses at least this share of its WIDTH from the top, so the name bar is gone at every phone shape, also when the person trimmed the bottom of
 * the screenshot first (it is shorter, the bar is not). Privacy wins over a line of chat. Only a picture near square or wider (cut down to the bubbles) stays on `crop.top`.
 */
export const HEADER_OF_WIDTH = 0.32;
const TALL = 1.2;
export const CUT_MAX = 0.45;
export const CUT_STEP = 0.03;
const cache = new WeakMap<object, Map<string, Img>>();
onRepaint((el) => cache.delete(el));

/** The automatic cut of a chat picture's top: the crop's share, more for a tall phone picture, never over 30%. */
export function autoTop(img: Img, top: number): number {
  const header = top && img.h / img.w >= TALL ? (HEADER_OF_WIDTH * img.w) / img.h : 0;
  return Math.min(0.3, Math.max(0, top, header));
}

/** What of the picture is kept: the first row and the number of rows. */
export function keptRows(img: Img, crop?: PhotoCrop) {
  const { top, bot } = sharesOf(img, crop);
  return { sy: Math.round(img.h * top), sh: Math.max(1, Math.round(img.h * (1 - top - bot))) };
}
function sharesOf(img: Img, crop?: PhotoCrop) {
  // the person's own cut (chat pictures only) replaces the automatic one and has its own cap
  const top = crop?.top && img.cut !== undefined ? Math.min(CUT_MAX, Math.max(0, img.cut)) : autoTop(img, crop?.top ?? 0);
  const bot = Math.min(0.3, Math.max(0, crop?.bottom ?? 0));
  return { top, bot };
}

export function fxImg(img: Img | undefined, crop?: PhotoCrop, hide?: boolean): Img | undefined {
  const covers = img?.covers ?? [];
  if (!img || img.ph || (!crop && !hide && !covers.length)) return img;
  const { top, bot } = sharesOf(img, crop);
  const key = `${top}|${bot}|${hide ? 1 : 0}|${covers.join(';')}`;
  let m = cache.get(img.el as object);
  if (!m) cache.set(img.el as object, (m = new Map()));
  const hit = m.get(key);
  if (hit && hit.w === Math.round(img.w)) {
    // the pixels are cached, the person's crop pick is not: it can change on the same picture
    if (hit.bias === img.bias && hit.pan === img.pan) return hit;
    const again = { ...hit, bias: img.bias, pan: img.pan };
    m.set(key, again);
    return again;
  }
  const { sy, sh } = keptRows(img, crop);
  const cv = document.createElement('canvas');
  cv.width = img.w;
  cv.height = sh;
  const g = cv.getContext('2d')!;
  g.drawImage(img.el, 0, sy, img.w, sh, 0, 0, img.w, sh);
  // the lines the person covered: a solid block of the colour behind the text, so nothing of the letters is left
  for (const [x, y, w, h] of covers) {
    const bx = Math.max(0, Math.floor(x * img.w));
    const by = Math.max(0, Math.floor(y * img.h) - sy);
    const bw = Math.min(img.w, Math.ceil((x + w) * img.w)) - bx;
    const bb = Math.min(sh, Math.ceil((y + h) * img.h) - sy) - by;
    if (bw < 1 || bb < 1) continue;
    g.fillStyle = `rgb(${commonColour(g.getImageData(bx, by, bw, bb).data).join(',')})`;
    g.fillRect(bx, by, bw, bb);
  }
  // the first line with something on it (looked for in the untouched picture: covering a line must not send the blur to the next one)
  const line = hide ? firstLine(img, sy, sh) : null;
  if (line) {
    const strip = Math.max(sh * NAME_LINE, img.w * NAME_OF_WIDTH);
    const end = Math.min(line[1] + img.w * 0.01, line[0] + strip);
    const bh = Math.min(sh, Math.round(line[0] < strip ? Math.max(strip, end) : end));
    // a mosaic of the strip (opaque, deterministic): downscale to ~28 px cells, then scale back up without smoothing
    const cell = Math.max(12, Math.round(strip / 3));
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
  // at most 2 copies per photo: stepping the cut must not pile up canvases
  while (m.size >= 2) {
    const [k, old] = m.entries().next().value!;
    (old.el as HTMLCanvasElement).width = 0;
    m.delete(k);
  }
  m.set(key, out);
  return out;
}
