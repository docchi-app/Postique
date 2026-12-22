import { withCrop } from '../engine/crop';
import { applyFilter } from '../engine/photo';
import { resize } from '../engine/resize';
import { frameSize, renderFrame, STILL_TIME, type RenderInput } from '../engine/render';
import { keepCovers } from '../engine/luma';
import { isCarousel, SLIDE_W, type Img } from '../engine/types';
import { slotImages, type Draft } from '../ui/Editor';
import { creatorDraw } from '../creator/live';

/** Snapshot width in pixels. Cards show it at 52–72 css px, Settings rows at 40: 240 is sharp on a 3× screen and ~10–20 KB as a JPEG. */
const SNAP_W = 240;

/** A small copy per picture, made once: the snapshot never draws from a full-size photo. */
const smalls = new WeakMap<object, Img>();
const small = (im: Img): Img => {
  if (im.ph || Math.max(im.w, im.h) <= 360) return im;
  let s = smalls.get(im.el);
  if (!s) smalls.set(im.el, (s = resize(im.el, im.w, im.h, 360)));
  return { ...s, info: im.info, sample: im.sample, bias: im.bias, pan: im.pan };
};

/** A small JPEG of the post as it looks now (the first slide of a carousel), for Home and Settings. Null if the browser cannot make one. */
export async function snapshot(d: Draft): Promise<Blob | null> {
  try {
    const photos = slotImages(d).map((im, i) => {
      const s = small(im);
      const cropped = withCrop(s, d.crop?.[i]);
      const out = applyFilter(cropped, d.filter, d.strength);
      const cut = d.raw[i]?.cut;
      return cut === undefined ? out : { ...out, cut };
    });
    const input: RenderInput = { template: d.tpl, photos, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq, creator: creatorDraw(d, true) };
    const f = frameSize(d.tpl, d.grid?.layout);
    const c = document.createElement('canvas');
    c.width = SNAP_W;
    c.height = Math.round((SNAP_W * f.h) / f.w);
    keepCovers(() => renderFrame(c, input, STILL_TIME, isCarousel(d.tpl) ? { x: 0, w: SLIDE_W } : undefined));
    return await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82));
  } catch {
    // A draft without a picture on its card is still a draft.
    return null;
  }
}
