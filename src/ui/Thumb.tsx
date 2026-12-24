import { useEffect, useRef } from 'react';
import { cover } from '../engine/draw';
import { resize } from '../engine/photo';
import type { Img } from '../engine/types';

/** A ~256 px copy per picture, made once: thumbnails (the photo strip and the grid both draw them) scale from this, not from the full-size photo. */
const smalls = new WeakMap<object, { ver: number; img: Img }>();
function smallOf(img: Img, ver: number): Img {
  if (img.ph || Math.max(img.w, img.h) <= 320) return img;
  const hit = smalls.get(img.el);
  if (hit && hit.ver === ver) return hit.img;
  const small = resize(img.el, img.w, img.h, 256);
  smalls.set(img.el, { ver, img: small });
  return small;
}

/** Square thumbnail of a picture, drawn at the screen's real pixel size. */
/** `ver` changes when a sample photo has loaded into the picture, so the thumbnail is drawn again. */
export function Thumb({ img, className, ver = 0 }: { img: Img; className?: string; ver?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const side = Math.round((c.clientWidth || 72) * Math.min(3, window.devicePixelRatio || 1));
    c.width = c.height = side;
    // A copy that is only measured (brand/creatorRoom.tsx) needs the box, not the picture: shrinking the photos is most of its cost.
    if (c.closest('[data-measure]')) return;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, side, side);
    cover(g, smallOf(img, ver), 0, 0, side, side, 1, 0.5);
  }, [img, ver]);
  return <canvas ref={ref} className={className} />;
}
