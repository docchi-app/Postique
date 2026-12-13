import { useEffect, useRef } from 'react';
import { cover } from '../engine/draw';
import type { Img } from '../engine/types';

/** Square thumbnail of a picture, drawn at the screen's real pixel size. */
export function Thumb({ img, className }: { img: Img; className?: string }) {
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
  }, [img]);
  return <canvas ref={ref} className={className} />;
}
