import { useEffect, useRef } from 'react';
import { cover } from '../engine/draw';
import type { Img } from '../engine/types';

/** Square thumbnail of a picture, drawn at the screen's real pixel size. */
/** `ver` changes when a sample photo has loaded into the picture, so the thumbnail is drawn again. */
export function Thumb({ img, className, ver = 0 }: { img: Img; className?: string; ver?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const side = Math.round((c.clientWidth || 72) * Math.min(3, window.devicePixelRatio || 1));
    c.width = c.height = side;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, side, side);
    cover(g, img, 0, 0, side, side, 1, 0.5);
  }, [img, ver]);
  return <canvas ref={ref} className={className} />;
}
