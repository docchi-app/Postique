import type { Img, PhotoInfo } from './types';
import { applyMatrix } from './matrix';
import { resize } from './resize';
import { analyse, SIDE as FACE_SIDE } from './focus';
import { measure, patches } from './quality';

export { resize };

/**
 * Photo quality rules:
 * - The original file is kept. The app never saves from a reduced copy.
 * - The editor preview uses a copy up to PREVIEW_SIDE, enough for any screen.
 * - Saving decodes the original again: up to IMAGE_SIDE for 4K images (full
 *   resolution for almost every phone photo), up to VIDEO_SIDE for video.
 * - Every reduction is done in halving steps, which keeps fine detail clean.
 */
export const PREVIEW_SIDE = 2048;
export const IMAGE_SIDE = 4096;
export const VIDEO_SIDE = 2560;

/**
 * Size to decode each photo at when saving. Templates with many photos show each
 * one smaller, so they need fewer pixels per photo; this also keeps phones inside
 * their image-memory limit (about 384 MB on iPhone). Even with 7 photos, every
 * photo still has more pixels than the space it fills in a 4K image.
 */
export function exportSide(base: number, slots: number) {
  return Math.round(Math.min(base, Math.max(2048, base * Math.sqrt(2 / Math.max(1, slots)))));
}

/**
 * The same for a post that can hold many photos (a variable-slide carousel at ten slides has up to 23): every print on a slide is
 * small (at most about 1700 px across in a 2160-wide file, 850 in the 1080-wide swipe video), so past ten photos each is decoded no
 * bigger than that, which keeps the whole set in memory on a 2 GB phone.
 */
export function exportSideMany(base: number, slots: number) {
  return slots > 10 ? Math.min(exportSide(base, slots), base === IMAGE_SIDE ? 1792 : 1280) : exportSide(base, slots);
}

/** Decodes a file at full size, upright (uses the phone's EXIF rotation). */
export async function decode(file: Blob): Promise<{ el: CanvasImageSource; w: number; h: number }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { el: bmp, w: bmp.width, h: bmp.height };
  } catch {
    // Older Safari, or formats only the <img> decoder knows.
    const url = URL.createObjectURL(file);
    try {
      const im = new Image();
      im.src = url;
      await im.decode();
      return { el: im, w: im.naturalWidth, h: im.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Pictures this module decoded from a picked file: the only ones undo may let go, since the file gives them back. */
export const picked = new WeakSet<CanvasImageSource>();

/** Reads a picked photo for the editor. The original file stays attached for saving. */
export async function loadFile(file: File, side = PREVIEW_SIDE): Promise<Img> {
  const full = await decode(file);
  const img = resize(full.el, full.w, full.h, side);
  // What we learn about the photo: its real size, how sharp it is, where its faces are. The sharpness
  // and block score need the full-size picture, so their patches are cut now and measured in a worker; faces
  // are looked for afterwards. Both land on `info` a moment later.
  const info: PhotoInfo = { ow: full.w, oh: full.h, state: 'pending', refine: 'none', kind: 'none', faces: [], focus: null };
  const jpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
  // One small copy serves both: the sharpness patch and the face search.
  const small = resize(img.el, img.w, img.h, FACE_SIDE);
  const cut = await patches(small, full.el, full.w, full.h, jpeg);
  if (img.el !== full.el && full.el instanceof ImageBitmap) full.el.close();
  const out: Img = { ...img, src: file, info };
  picked.add(out.el);
  void measure(info, cut);
  void analyse(info, out, small);
  return out;
}

/**
 * Opens several files, at most `n` at a time: each one is decoded at full size before it is shrunk (48 MB for a 12 MP photo), so
 * opening twenty together would hold a gigabyte at once. A file that fails to open gives null; the order is kept.
 * `opened`: told of each photo as soon as it is open.
 */
export async function loadFiles(files: File[], side = PREVIEW_SIDE, n = 3, opened?: (img: Img) => void): Promise<(Img | null)[]> {
  const out: (Img | null)[] = new Array(files.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const i = next++;
      const img = (out[i] = await loadFile(files[i], side).catch(() => null));
      if (img) opened?.(img);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, files.length) }, worker));
  return out;
}

/** The picked file is gone (deleted from the gallery) and the device holds no copy of it. */
export class PhotoGone extends Error {
  constructor(readonly file: string) {
    super('Photo can no longer be read: ' + file);
  }
}

/**
 * The picked file at full size. A file deleted from the gallery since it was picked can't be read again: the copy
 * its draft stored (the same bytes) is used then. Any other failure is passed on as it is.
 */
export async function original(file: File) {
  try {
    return await decode(file);
  } catch (e) {
    // A deleted file can also pass for an empty one.
    const readable = await file.slice(0, 1).arrayBuffer().then((b) => b.byteLength > 0, () => false);
    if (readable) throw e;
    try {
      // Loaded here: the drafts code imports this module.
      const [{ photoIdOf }, { getPhotos }] = await Promise.all([import('../drafts/codec'), import('../drafts/db')]);
      const id = photoIdOf(file);
      const rec = id ? (await getPhotos([id]))[0] : undefined;
      if (rec) return await decode(rec.blob);
    } catch {
      // No database, or its copy can't be read either.
    }
    throw new PhotoGone(file.name);
  }
}

/** The best version of a photo for saving, at most `maxSide` on its long edge. */
export async function forExport(img: Img, maxSide: number): Promise<Img> {
  if (img.src) {
    const full = await original(img.src);
    const out = resize(full.el, full.w, full.h, maxSide);
    // Free the full decode straight away: phones have a tight limit on image memory.
    if (out.el !== full.el && full.el instanceof ImageBitmap) full.el.close();
    // The faces and the person's crop pick come along, so the saved file is cropped like the preview.
    return { ...out, src: img.src, info: img.info, bias: img.bias, pan: img.pan };
  }
  // A sample photo must never reach a saved file; the Save sheet fills empty spots before it gets here.
  if (img.sample) throw new Error('A sample photo cannot be saved');
  return img;
}

export type FilterId = 'original' | 'warm' | 'film' | 'soft' | 'mono' | 'vivid' | 'fade' | 'cool';

export const FILTERS: { id: FilterId; name: string; nameHi: string }[] = [
  { id: 'original', name: 'Original', nameHi: 'ओरिजिनल' },
  { id: 'warm', name: 'Warm', nameHi: 'वॉर्म' },
  { id: 'film', name: 'Film', nameHi: 'फ़िल्म' },
  { id: 'soft', name: 'Soft', nameHi: 'सॉफ़्ट' },
  { id: 'vivid', name: 'Vivid', nameHi: 'विविड' },
  { id: 'cool', name: 'Cool', nameHi: 'कूल' },
  { id: 'fade', name: 'Fade', nameHi: 'फ़ेड' },
  { id: 'mono', name: 'Mono', nameHi: 'मोनो' },
];

/*
 * Each filter is a 4×5 colour matrix (like SVG feColorMatrix), built from the same
 * pieces as CSS filters. Doing it by hand works in every browser, Safari included,
 * where canvas `ctx.filter` is not reliable.
 */
type M = number[]; // 20 numbers, rows R G B A, columns r g b a offset(0..255)
const I: M = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

function mul(a: M, b: M): M {
  // Result applies b first, then a.
  const out = new Array(20).fill(0);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      let v = c === 4 ? a[r * 5 + 4] : 0;
      for (let k = 0; k < 4; k++) v += a[r * 5 + k] * (c === 4 ? b[k * 5 + 4] : b[k * 5 + c]);
      out[r * 5 + c] = v;
    }
  }
  return out;
}
const saturate = (s: number): M => [
  0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0, 0,
  0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0, 0,
  0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0, 0,
  0, 0, 0, 1, 0,
];
const grayscale = (k: number) => saturate(1 - k);
const sepia = (k: number): M => {
  const a = 1 - k;
  return [
    0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0, 0,
    0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0, 0,
    0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a, 0, 0,
    0, 0, 0, 1, 0,
  ];
};
const contrast = (c: number): M => {
  const o = 127.5 * (1 - c);
  return [c, 0, 0, 0, o, 0, c, 0, 0, o, 0, 0, c, 0, o, 0, 0, 0, 1, 0];
};
const brightness = (b: number): M => [b, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, 1, 0];
const tint = (r: number, g: number, b: number): M => [1, 0, 0, 0, r, 0, 1, 0, 0, g, 0, 0, 1, 0, b, 0, 0, 0, 1, 0];
const chain = (...ms: M[]) => ms.reduce((acc, m) => mul(m, acc), I);

/** Strength 0–100. */
export function filterMatrix(id: FilterId, strength: number): M {
  const k = strength / 100;
  switch (id) {
    case 'warm':
      return chain(sepia(0.35 * k), saturate(1 + 0.3 * k), tint(8 * k, 2 * k, -6 * k));
    case 'film':
      return chain(contrast(1 + 0.12 * k), saturate(1 - 0.25 * k), sepia(0.18 * k), tint(0, 4 * k, 6 * k));
    case 'soft':
      return chain(brightness(1 + 0.1 * k), contrast(1 - 0.1 * k));
    case 'mono':
      return chain(grayscale(k), contrast(1 + 0.1 * k));
    case 'vivid':
      return chain(saturate(1 + 0.7 * k), contrast(1 + 0.08 * k));
    case 'cool':
      return chain(saturate(1 - 0.1 * k), tint(-8 * k, 2 * k, 14 * k));
    case 'fade':
      return chain(contrast(1 - 0.22 * k), saturate(1 - 0.2 * k), tint(10 * k, 8 * k, 6 * k));
    default:
      return I;
  }
}

/** Returns a filtered copy at the same size. The original is never changed. */
export function applyFilter(img: Img, id: FilterId, strength: number): Img {
  if (id === 'original' || strength <= 0) return img;
  const m = filterMatrix(id, strength);
  const c = document.createElement('canvas');
  c.width = img.w;
  c.height = img.h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img.el, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  applyMatrix(data.data, m);
  g.putImageData(data, 0, 0);
  return { el: c, w: c.width, h: c.height, src: img.src, sample: img.sample, info: img.info, bias: img.bias, pan: img.pan };
}

/** A small square version, for filter thumbnails. */
export function thumb(img: Img, side = 160): Img {
  const small = resize(img.el, img.w, img.h, Math.ceil((side * Math.max(img.w, img.h)) / Math.min(img.w, img.h)));
  const s = side / Math.min(small.w, small.h);
  const c = document.createElement('canvas');
  c.width = c.height = side;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  const w = small.w * s;
  const h = small.h * s;
  g.drawImage(small.el, (side - w) / 2, (side - h) / 2, w, h);
  return { el: c, w: side, h: side };
}
