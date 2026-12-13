import { useEffect, useRef } from 'react';
import { cover } from '../engine/draw';
import type { Img } from '../engine/types';

/** Square thumbnail of a picture. */
export function Thumb({ img, className }: { img: Img; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = c.height = 160;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 160, 160);
    cover(g, img, 0, 0, 160, 160, 1, 0.5);
  }, [img]);
  return <canvas ref={ref} className={className} />;
}
