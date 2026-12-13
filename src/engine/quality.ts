import { resize } from './resize';
import type { Img, PhotoInfo } from './types';

/*
 * Will this photo look soft when it is posted? Three cheap signals, all worked out once when the photo
 * is added: its size against the biggest file we save, how sharp it is, and (for JPEG) how visible the
 * 8×8 compression blocks are. The size part depends on where the photo sits, so it is measured later
 * by a dry run of the template (see probe.ts) and passed to `soft()`.
 */

/** Long edge of the grey copy the sharpness is measured on. */
const SHARP_SIDE = 512;

function grey(el: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dw: number, dh: number) {
  const c = document.createElement('canvas');
  c.width = dw;
  c.height = dh;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.imageSmoothingQuality = 'high';
  g.drawImage(el, sx, sy, sw, sh, 0, 0, dw, dh);
  const d = g.getImageData(0, 0, dw, dh).data;
  const out = new Float32Array(dw * dh);
  for (let i = 0; i < out.length; i++) out[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  c.width = 0;
  return out;
}

/**
 * Variance of the Laplacian on a grey copy with a long edge of 512 px (smaller photos are not blown up).
 * A sharp photo scores in the hundreds; one that is out of focus, upscaled or smeared by compression, in
 * the low tens.
 */
export function sharpness(img: Img): number {
  try {
    const s = resize(img.el, img.w, img.h, SHARP_SIDE);
    const g = grey(s.el, 0, 0, s.w, s.h, s.w, s.h);
    if (s.el !== img.el && s.el instanceof HTMLCanvasElement) s.el.width = 0;
    if (!g) return -1;
    const w = s.w;
    const h = s.h;
    let sum = 0;
    let sq = 0;
    let n = 0;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
        sum += l;
        sq += l * l;
        n++;
      }
    const mean = sum / n;
    return sq / n - mean * mean;
  } catch {
    return -1;
  }
}

/**
 * JPEG block-edge score: how much bigger the jumps are across the 8-pixel block lines than elsewhere
 * (1 = no blocks). Read from the middle of the full-size picture at 1:1, because resizing wipes the
 * blocks out. Tries all 8 offsets, since a rotated photo can start its blocks anywhere.
 */
export function blockiness(full: CanvasImageSource, fw: number, fh: number): number {
  try {
    const S = 512;
    const sw = Math.min(S, fw);
    const sh = Math.min(S, fh);
    if (sw < 64 || sh < 64) return -1;
    const g = grey(full, Math.floor((fw - sw) / 2), Math.floor((fh - sh) / 2), sw, sh, sw, sh);
    if (!g) return -1;
    // Mean jump between neighbouring pixels, by column position and by row position mod 8.
    const col = new Float64Array(8);
    const row = new Float64Array(8);
    const cn = new Float64Array(8);
    const rn = new Float64Array(8);
    for (let y = 0; y < sh; y++)
      for (let x = 1; x < sw; x++) {
        const d = Math.abs(g[y * sw + x] - g[y * sw + x - 1]);
        col[x & 7] += d;
        cn[x & 7]++;
      }
    for (let y = 1; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        const d = Math.abs(g[y * sw + x] - g[(y - 1) * sw + x]);
        row[y & 7] += d;
        rn[y & 7]++;
      }
    let best = 1;
    for (const [a, c] of [[col, cn], [row, rn]] as const) {
      const m = Array.from({ length: 8 }, (_, i) => a[i] / Math.max(1, c[i]));
      const total = m.reduce((p, q) => p + q, 0);
      for (let p = 0; p < 8; p++) {
        const rest = (total - m[p]) / 7;
        // A smooth picture makes any tiny step look big in a ratio, so the step must also be real (a level or more).
        if (rest > 0.5 && m[p] - rest >= 1) best = Math.max(best, m[p] / rest);
      }
    }
    return best;
  } catch {
    return -1;
  }
}

/** Sharpness and (for JPEG) block score of a photo that was just decoded at full size. */
export function measure(info: PhotoInfo, preview: Img, full: CanvasImageSource, fw: number, fh: number, jpeg: boolean) {
  info.sharp = sharpness(preview);
  if (jpeg) info.blocky = blockiness(full, fw, fh);
}

/*
 * Thresholds, tuned on real photos (see the README):
 *  - `scale` is saved-file pixels across ÷ original pixels across, for the biggest file we save.
 *    Stories are posted at 1080 px across, so a scale of 2 means the photo has exactly as many pixels
 *    as the screen shows it at. Above that it has fewer, and it looks soft.
 *  - Above HARD (2.4: a little past that line, so a crisp photo just under it is left alone) the photo
 *    is small for its spot, whatever else is true. A 4000×3000 phone photo in a full-frame 4K story is
 *    1.4×; a 1600×1200 WhatsApp copy is 3.4×; a 1200×1600 one is 2.6×; a 1080×2340 screenshot is 2.1×.
 *  - Between SOFT and HARD it is flagged only if the picture is also soft or compression-blocky.
 *    That is where a crisp screenshot lands: borderline, and left alone while it is sharp.
 *  - A picture that is very soft even at its own size is flagged once it is enlarged at all.
 */
export const HARD = 2.4;
export const SOFT = 1.6;
export const SHARP_LOW = 40;
export const SHARP_VERY_LOW = 20;
export const BLOCKY_HIGH = 1.2;

export type Verdict = { soft: boolean; scale: number; why: 'small' | 'soft' | 'blocky' | null };

/** Should this photo get the "may look soft" hint, given how much it is enlarged in its spot? */
export function verdict(info: PhotoInfo | undefined, scale: number): Verdict {
  const none: Verdict = { soft: false, scale, why: null };
  if (!info || !(scale > 0)) return none;
  if (scale > HARD) return { soft: true, scale, why: 'small' };
  const sharp = info.sharp ?? -1;
  const blocky = info.blocky ?? -1;
  if (scale > SOFT) {
    if (sharp >= 0 && sharp < SHARP_LOW) return { soft: true, scale, why: 'soft' };
    if (blocky > BLOCKY_HIGH) return { soft: true, scale, why: 'blocky' };
  }
  if (scale > 1 && sharp >= 0 && sharp < SHARP_VERY_LOW) return { soft: true, scale, why: 'soft' };
  return none;
}
