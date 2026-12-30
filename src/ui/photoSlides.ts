import { keepCovers, slotQuads } from '../engine/luma';
import { inputLayout, inputSeqPages, renderFrame, STILL_TIME, type RenderInput } from '../engine/render';
import { designSize, SLIDE_W } from '../engine/types';

/**
 * The slides of a carousel of fixed pages that show photo `slot`, the one that shows most of it first. A template does not list them, so the
 * strip is drawn once, small and off screen, and the photo's spots are read off it. A spot that only bleeds over a seam does not count.
 */
export function photoSlides(input: RenderInput, slot: number, pages: number): number[] {
  const { w, h } = designSize(input.template, inputLayout(input), inputSeqPages(input));
  const cv = document.createElement('canvas');
  cv.width = Math.round(w / 10);
  cv.height = Math.round(h / 10);
  const one = (SLIDE_W / w) * cv.width;
  const area = Array<number>(pages).fill(0);
  keepCovers(() => {
    renderFrame(cv, input, STILL_TIME);
    for (const q of slotQuads(slot, true)) {
      const xs = q.map((p) => p[0]);
      const ys = q.map((p) => p[1]);
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
      const tall = Math.min(cv.height, Math.max(...ys)) - Math.max(0, Math.min(...ys));
      area.forEach((_, i) => {
        const wide = Math.min(x1, (i + 1) * one) - Math.max(x0, i * one);
        if (tall > 0 && wide >= Math.min(x1 - x0, one) / 4) area[i] += wide * tall;
      });
    }
  });
  return area.flatMap((a, i) => (a ? [i] : [])).sort((a, b) => area[b] - area[a]);
}
