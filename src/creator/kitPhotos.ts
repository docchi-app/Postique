/*
 * Shop photos for the kit (AC-A2, AC-A3): a picked file becomes a 2048 px long-side JPEG q85 (what the kit stores) with the original's
 * size recorded (`ow` x `oh`, so "sharp enough for a bleed frame" is judged on the original, not on the stored copy), and a 64 px
 * thumb of the pixels for the colour pick. Decoding goes through engine/photo's rules: upright by EXIF, shrunk in halving steps.
 */
import { decode } from '../engine/photo';
import { resize } from '../engine/resize';
import { pickColour, type Picked, type ShopKind } from './colourCore';
import type { KitPhoto } from './kitDb';

const KIT_SIDE = 2048;
const KIT_QUALITY = 0.85;
const THUMB = 64;

/**
 * JPEG of a canvas. `toDataURL` encodes at once on the main thread (~50 ms for 2048 px on a phone); `toBlob` is scheduled in idle time, which a busy page
 * (cards being drawn, animations) starves for up to a second per photo, and the first-run "aha" waits for these photos.
 */
const toBlob = async (c: HTMLCanvasElement, type: string, q: number): Promise<Blob> => {
  const url = c.toDataURL(type, q);
  if (!url.startsWith('data:' + type)) throw new Error('encode');
  return (await fetch(url)).blob();
};

const newPhotoId = () => 'kp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** A picked file as a kit photo. Throws when the file cannot be decoded (the caller skips it). */
export async function normalisePhoto(file: File): Promise<KitPhoto> {
  const full = await decode(file);
  try {
    const out = resize(full.el, full.w, full.h, KIT_SIDE);
    let c: HTMLCanvasElement;
    if (out.el instanceof HTMLCanvasElement && out.el !== full.el) c = out.el;
    else {
      // Already small enough: still re-encoded, so the stored copy is upright and a JPEG whatever the source was (HEIC, PNG ...).
      c = document.createElement('canvas');
      c.width = out.w;
      c.height = out.h;
      c.getContext('2d')!.drawImage(out.el, 0, 0);
    }
    const blob = await toBlob(c, 'image/jpeg', KIT_QUALITY);
    return { id: newPhotoId(), blob, w: out.w, h: out.h, ow: full.w, oh: full.h, added: Date.now() };
  } finally {
    if (full.el instanceof ImageBitmap) full.el.close();
  }
}

/** The 64 px RGBA pixels of a stored photo. */
async function thumbPixels(blob: Blob): Promise<Uint8ClampedArray> {
  const full = await decode(blob);
  try {
    const k = THUMB / Math.max(full.w, full.h);
    const w = Math.max(1, Math.round(full.w * Math.min(1, k)));
    const h = Math.max(1, Math.round(full.h * Math.min(1, k)));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(full.el, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  } finally {
    if (full.el instanceof ImageBitmap) full.el.close();
  }
}

/** The kit colour from these stored photos (or the kind's palette when they say nothing). */
export async function colourFromBlobs(blobs: Blob[], kind: ShopKind): Promise<Picked> {
  const px = await Promise.all(blobs.map((b) => thumbPixels(b).catch(() => null)));
  return pickColour(px.filter((p): p is Uint8ClampedArray => !!p), kind);
}
