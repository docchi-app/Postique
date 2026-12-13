import type { Img } from './types';

/** Largest side kept in memory. Big enough for a 1080×1920 export, small enough for phones. */
const MAX_SIDE = 1600;

function toCanvas(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const s = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/** Reads a picked file. Uses the EXIF rotation, so phone photos come out upright. */
export async function loadFile(file: File): Promise<Img> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const c = toCanvas(bmp, bmp.width, bmp.height);
    bmp.close();
    return { el: c, w: c.width, h: c.height };
  } catch {
    // Older Safari, or HEIC it cannot decode through createImageBitmap.
    const url = URL.createObjectURL(file);
    try {
      const im = new Image();
      im.src = url;
      await im.decode();
      const c = toCanvas(im, im.naturalWidth, im.naturalHeight);
      return { el: c, w: c.width, h: c.height };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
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

/** Returns a filtered copy. The original is never changed. */
export function applyFilter(img: Img, id: FilterId, strength: number): Img {
  if (id === 'original' || strength <= 0) return img;
  const m = filterMatrix(id, strength);
  const c = document.createElement('canvas');
  c.width = img.w;
  c.height = img.h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img.el, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const gg = d[i + 1];
    const b = d[i + 2];
    d[i] = m[0] * r + m[1] * gg + m[2] * b + m[4];
    d[i + 1] = m[5] * r + m[6] * gg + m[7] * b + m[9];
    d[i + 2] = m[10] * r + m[11] * gg + m[12] * b + m[14];
  }
  g.putImageData(data, 0, 0);
  return { el: c, w: c.width, h: c.height };
}

/** A small version, for filter thumbnails. */
export function thumb(img: Img, side = 160): Img {
  const s = side / Math.min(img.w, img.h);
  const c = document.createElement('canvas');
  c.width = c.height = side;
  const g = c.getContext('2d')!;
  const w = img.w * s;
  const h = img.h * s;
  g.drawImage(img.el, (side - w) / 2, (side - h) / 2, w, h);
  return { el: c, w: side, h: side };
}
