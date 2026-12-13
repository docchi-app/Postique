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
/** Width and height of the native-pixel patch the block score is read from. */
const PATCH = 512;

/*
 * The two measures below are plain, self-contained functions (no outside names), so the same code can run
 * on the page and, as text, inside a Web Worker. Reading pixels back from a canvas stalls the page for
 * tens of milliseconds, so the work is done in the worker and the result arrives a moment after the photo.
 */

/**
 * Variance of the Laplacian over grey values (0..255) of a w×h picture. A sharp photo scores in the
 * hundreds or more; one that is out of focus, upscaled or smeared by compression, in the low tens.
 */
function lapVar(g: Float32Array, w: number, h: number): number {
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
}

/**
 * JPEG block-edge score: how much bigger the jumps are across the 8-pixel block lines than elsewhere
 * (1 = no blocks). Needs native pixels, because resizing wipes the blocks out. Tries all 8 offsets, since a
 * rotated photo can start its blocks anywhere. A smooth picture makes any tiny step look big as a ratio, so
 * the step must also be real (a grey level or more).
 */
function blockScore(g: Float32Array, w: number, h: number): number {
  const col = new Float64Array(8);
  const row = new Float64Array(8);
  const cn = new Float64Array(8);
  const rn = new Float64Array(8);
  for (let y = 0; y < h; y++)
    for (let x = 1; x < w; x++) {
      const d = Math.abs(g[y * w + x] - g[y * w + x - 1]);
      col[x & 7] += d;
      cn[x & 7]++;
    }
  for (let y = 1; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.abs(g[y * w + x] - g[(y - 1) * w + x]);
      row[y & 7] += d;
      rn[y & 7]++;
    }
  let best = 1;
  for (const [a, c] of [[col, cn], [row, rn]] as const) {
    const m: number[] = [];
    let total = 0;
    for (let i = 0; i < 8; i++) {
      m.push(a[i] / Math.max(1, c[i]));
      total += m[i];
    }
    for (let p = 0; p < 8; p++) {
      const rest = (total - m[p]) / 7;
      if (rest > 0.5 && m[p] - rest >= 1 && m[p] / rest > best) best = m[p] / rest;
    }
  }
  return best;
}

/** Grey values of a picture (a bitmap or canvas) drawn 1:1. */
function greyOf(el: CanvasImageSource, w: number, h: number): Float32Array | null {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(el, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  c.width = 0;
  return out;
}

/** The worker's code: the two measures above, written out as text. */
function workerSource() {
  return `
const lapVar = ${lapVar.toString()};
const blockScore = ${blockScore.toString()};
const grey = (bm) => {
  const w = bm.width, h = bm.height;
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  g.drawImage(bm, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const o = new Float32Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  return o;
};
self.onmessage = (e) => {
  const { id, a, b } = e.data;
  let sharp = -1, blocky = -1;
  try {
    sharp = lapVar(grey(a), a.width, a.height);
    if (b) blocky = blockScore(grey(b), b.width, b.height);
  } catch (err) {}
  a.close();
  if (b) b.close();
  self.postMessage({ id, sharp, blocky });
};`;
}

let worker: Worker | null | undefined;
let nextId = 1;
const waiting = new Map<number, (r: { sharp: number; blocky: number }) => void>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  worker = null;
  try {
    if (typeof OffscreenCanvas === 'undefined') return null;
    const url = URL.createObjectURL(new Blob([workerSource()], { type: 'text/javascript' }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    w.onmessage = (e: MessageEvent<{ id: number; sharp: number; blocky: number }>) => {
      waiting.get(e.data.id)?.(e.data);
      waiting.delete(e.data.id);
    };
    w.onerror = () => {
      worker = null;
      for (const done of waiting.values()) done({ sharp: -1, blocky: -1 });
      waiting.clear();
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

/** Called when a measure lands, so the editor can look at the photo again. */
const listeners = new Set<() => void>();
export function onMeasured(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** The two small pictures a measure is made from. Made while the full-size photo is still open. */
export type Patches = { a: ImageBitmap; b: ImageBitmap | null };

/**
 * Cuts out what the measures need: a grey-able copy with a long edge of 512 px (smaller photos are not
 * blown up), and for JPEG a 512 px patch of native pixels from the middle. Async, and light on the page.
 */
export async function patches(preview: Img, full: CanvasImageSource, fw: number, fh: number, jpeg: boolean): Promise<Patches | null> {
  try {
    const s = resize(preview.el, preview.w, preview.h, SHARP_SIDE);
    const a = await createImageBitmap(s.el as ImageBitmapSource);
    if (s.el !== preview.el && s.el instanceof HTMLCanvasElement) s.el.width = 0;
    let b: ImageBitmap | null = null;
    const sw = Math.min(PATCH, fw);
    const sh = Math.min(PATCH, fh);
    if (jpeg && sw >= 64 && sh >= 64) b = await createImageBitmap(full as ImageBitmapSource, Math.floor((fw - sw) / 2), Math.floor((fh - sh) / 2), sw, sh);
    return { a, b };
  } catch {
    return null;
  }
}

/** Works out sharpness and block score from the patches, off the page when it can, and writes them on `info`. */
export async function measure(info: PhotoInfo, p: Patches | null): Promise<void> {
  if (!p) return;
  const w = getWorker();
  let r: { sharp: number; blocky: number };
  if (w) {
    const id = nextId++;
    r = await new Promise((res) => {
      waiting.set(id, res);
      w.postMessage({ id, a: p.a, b: p.b }, p.b ? [p.a, p.b] : [p.a]);
    });
  } else {
    // No worker here: do it on the page, once the browser has a spare moment.
    await new Promise<void>((res) => setTimeout(res, 50));
    const ga = greyOf(p.a, p.a.width, p.a.height);
    const gb = p.b ? greyOf(p.b, p.b.width, p.b.height) : null;
    r = { sharp: ga ? lapVar(ga, p.a.width, p.a.height) : -1, blocky: gb && p.b ? blockScore(gb, p.b.width, p.b.height) : -1 };
    p.a.close();
    p.b?.close();
  }
  info.sharp = r.sharp;
  if (p.b) info.blocky = r.blocky;
  notifyInfo();
}

/** Tells the editor that something it may want to look at again has landed on a photo's `info`. */
export function notifyInfo() {
  for (const fn of listeners) fn();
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
