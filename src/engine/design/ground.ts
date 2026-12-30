/* The ground of a post: one background under all its slides, in strip units (n × 360 wide), painted in one piece before any slide. */
import { cover } from '../draw';
import { onRepaint } from '../repaint';
import type { Img, SlideArgs } from '../types';
import { footShade } from '../../templates/wave5/strip-b';
import { colour, paperOn, type Look } from './parts';
import type { Area } from './pull';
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

/** A tiny copy of the ground photo as it lies behind the post, one brightness (0…1) per CELL × CELL units. */
type Tiny = { key: string; cols: number; rows: number; lum: Float32Array };
const CELL = 6;
const tinies = new WeakMap<object, Tiny>();
onRepaint((el) => tinies.delete(el));
const lin = (v: number) => (v <= 10.3 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const lumOf = (px: ArrayLike<number>, i: number) => 0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]);
function tinyOf(img: Img, g: Extract<Ground, { kind: 'photo' }>, w: number, h: number): Tiny {
  const key = [w, h, g.fy, g.dim, img.pan?.u, img.pan?.v, img.pan?.z].join();
  const el = img.el as object;
  const had = tinies.get(el);
  if (had?.key === key) return had;
  const c = document.createElement('canvas');
  [c.width, c.height] = [Math.ceil(w / CELL), Math.ceil(h / CELL)];
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.imageSmoothingQuality = 'high';
  // The same place in the photo as `cover` shows.
  const s = Math.max(w / img.w, h / img.h) * Math.max(img.pan?.z ?? 1, 1);
  const [dw, dh] = [img.w * s, img.h * s];
  const at = (size: number, box: number, mid: number) => Math.min(0, Math.max(box - size, box / 2 - mid * size));
  const [left, top] = img.pan ? [at(dw, w, img.pan.u), at(dh, h, img.pan.v)] : [(w - dw) / 2, (h - dh) * middleFy(img, w, h, g.fy ?? 0.5)];
  x.drawImage(img.el, left / CELL, top / CELL, dw / CELL, dh / CELL);
  if (g.dim) {
    x.fillStyle = `rgba(14,12,10,${g.dim})`;
    x.fillRect(0, 0, c.width, c.height);
  }
  const px = x.getImageData(0, 0, c.width, c.height).data;
  const t = { key, cols: c.width, rows: c.height, lum: Float32Array.from({ length: c.width * c.height }, (_, i) => lumOf(px, i * 4)) };
  tinies.set(el, t);
  return t;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * How well letters of luminance `ink` read on `on`, 0 to about 106 (the APCA formula). The usual ratio (`contrast`) favours dark letters on
 * middle tones: on evening sea it gave the dark ink 3.4 and the light one 3.0, though the eye reads the light one far more easily (here 33 and 57).
 */
export function reads(ink: number, on: number) {
  const [t, b] = [ink, on].map((y) => (y < 0.022 ? y + (0.022 - y) ** 1.414 : y));
  return 114 * (b > t ? b ** 0.56 - t ** 0.57 : t ** 0.62 - b ** 0.65);
}
/** Enough for large letters. */
const READS = 45;

/** The colour for a word on the ground (`inks`), and the glow it needs where neither colour reads well everywhere. `a` in strip units. */
export function inkOn(g: Ground | undefined, photo: Img | null | undefined, w: number, h: number, a: Area, own?: string): { col: string; glow?: string } | undefined {
  if (g?.kind !== 'photo' || !g.inks || !photo || photo.ph || photo.fill) return undefined;
  const t = tinyOf(photo, g, w, h);
  const cells: number[] = [];
  for (let y = Math.max(0, Math.floor(a.y0 / CELL)); y < Math.min(t.rows, a.y1 / CELL); y++) for (let x = Math.max(0, Math.floor(a.x0 / CELL)); x < Math.min(t.cols, a.x1 / CELL); x++) cells.push(t.lum[y * t.cols + x]);
  if (!cells.length) return undefined;
  cells.sort((p, q) => p - q);
  // The hardest tenth decides, not the average: the darkest one for the dark ink, the brightest one for the light.
  const [low, high] = [cells[Math.floor(cells.length * 0.1)], cells[Math.floor(cells.length * 0.9)]];
  const [dark, light] = g.inks.map((c) => lumOf(rgb(c), 0));
  const [d, l] = [reads(dark, low), reads(light, high)];
  // The design's own choice stays while it reads.
  const useDark = own === g.inks[0] && d >= READS ? true : own === g.inks[1] && l >= READS ? false : d >= l;
  return { col: g.inks[useDark ? 0 : 1], ...((useDark ? d : l) < READS ? { glow: g.inks[useDark ? 1 : 0] } : {}) };
}
