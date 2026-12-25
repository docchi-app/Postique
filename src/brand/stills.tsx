/* Small pictures of the person's real slides, for the export and save loaders. Drawn from the preview photos already in memory, only once a loader is on screen. */
import { useEffect, useRef } from 'react';
import { renderFrame, type RenderInput, type View } from '../engine/render';

export function Still({ input, t, view, ratio, delay }: { input: () => RenderInput; t: number; view?: View; ratio: number; delay: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // One per turn of the event loop, so the file being made is not held up by all of them at once.
    const id = window.setTimeout(() => {
      // The sheet can drop the canvas just before this timer is cleared.
      const c = ref.current;
      if (!c) return;
      c.width = 192;
      c.height = Math.round(192 * ratio);
      try {
        renderFrame(c, input(), t, view);
      } catch (e) {
        console.error(e);
      }
    }, delay);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={4} height={5} style={{ aspectRatio: `1 / ${ratio}` }} />;
}
