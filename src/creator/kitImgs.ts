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
