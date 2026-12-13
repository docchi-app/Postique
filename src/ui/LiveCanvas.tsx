import { useEffect, useRef } from 'react';
import { renderFrame, type RenderInput } from '../engine/render';

type Props = {
  input: RenderInput;
  /** Change this to play the animation from the start again. */
  replayKey?: unknown;
  /** Seconds to hold the last frame before looping. */
  hold?: number;
  maxDpr?: number;
  className?: string;
};

/** A canvas that plays a template on a loop, only while it is on screen. */
export function LiveCanvas({ input, replayKey, hold = 1.5, maxDpr = 2, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef(input);
  inputRef.current = input;
  const start = useRef(performance.now());

  useEffect(() => {
    start.current = performance.now();
  }, [replayKey]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0;
    let visible = true;

    const size = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const w = Math.max(90, Math.round(r.width * dpr));
      const h = Math.round((w * 16) / 9);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    size();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(c);

    function loop() {
      raf = 0;
      if (!visible || !c) return;
      const inp = inputRef.current;
      const cycle = inp.template.duration + hold;
      const t = ((performance.now() - start.current) / 1000) % cycle;
      renderFrame(c, inp, Math.min(t, inp.template.duration));
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [hold, maxDpr]);

  return <canvas ref={ref} className={className} />;
}
