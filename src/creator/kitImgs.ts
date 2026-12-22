/*
 * The kit's photos as drawable pictures for Home's thumbnails and the Today card (not the editor: that goes through createCreatorDraft).
 * One small decode (720 px long side, upright by EXIF) per photo id, kept while Home lives; `ow` of the ORIGINAL rides along as PhotoInfo so a
 * frame that needs a sharp original (bleed) is only drawn when the original was big enough, as in the editor (AC-B2).
 */
import { resize } from '../engine/resize';
import type { Img } from '../engine/types';
import { kitStore } from './kitStore';
import * as kdb from './kitDb';

const SIDE = 720;
const cache = new Map<string, Promise<Img | null>>();
/** A 720 px canvas is ~2 MB: keep the few photos Home is using, not every one ever drawn. */
const KEEP = 8;

export function kitImg(id: string): Promise<Img | null> {
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      const rec = await kdb.getPhoto(id).catch(() => undefined);
      const blob = rec?.blob ?? (await kitStore.photo(id));
      if (!blob) return null;
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      const img = resize(bmp, bmp.width, bmp.height, SIDE);
      const [ow, oh] = [bmp.width, bmp.height];
      if (img.el !== bmp) bmp.close();
      return { ...img, info: { ow: rec?.ow ?? ow, oh: rec?.oh ?? oh, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null } } as Img;
    })().catch(() => null);
    cache.set(id, p);
    if (cache.size > KEEP) {
      const old = cache.keys().next().value as string;
      const gone = cache.get(old);
      cache.delete(old);
      // An evicted picture that is an ImageBitmap (a photo already small enough to need no resize) holds decoded pixels until the GC gets to it:
      // close it after a grace period for a draw that still holds it (canvases just go with the last reference).
      void gone?.then((img) => img && typeof ImageBitmap !== 'undefined' && img.el instanceof ImageBitmap && setTimeout(() => (img.el as ImageBitmap).close(), 30000));
    }
  } else {
    cache.delete(id);
    cache.set(id, p);
  }
  return p;
}

export async function kitImgs(ids: string[]): Promise<Img[]> {
  return (await Promise.all(ids.map(kitImg))).filter((i): i is Img => !!i);
}

let ph: Img | null = null;
/**
 * The picture a card shows while the shop has no photo yet (screen 03): a soft beige slot with a photo icon. The same object every time, so cards
 * share one decode. Drawn as a real photo (not the editor's `ph` marker): Home thumbs only, never saved or shared.
 */
export function placeholderImg(): Img {
  if (ph) return ph;
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 800;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, '#c9c0b0');
  gr.addColorStop(1, '#8f877a');
  g.fillStyle = gr;
  g.fillRect(0, 0, 640, 800);
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 14;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeRect(220, 330, 200, 150);
  g.beginPath();
  g.moveTo(232, 466);
  g.lineTo(300, 392);
  g.lineTo(340, 432);
  g.lineTo(370, 404);
  g.lineTo(410, 450);
  g.stroke();
  g.beginPath();
  g.arc(384, 376, 14, 0, Math.PI * 2);
  g.fill();
  ph = { el: c, w: 640, h: 800, info: { ow: 640, oh: 800, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null } } as Img;
  return ph;
}
