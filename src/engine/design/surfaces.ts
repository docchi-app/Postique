/* Surfaces drawn in code: linen, stone, and a paper for dark colours (the usual fibres look like hairs there). One small tile each, repeated. */
import { tileFill } from '../../templates/wave5/strip-b';
import type { Rgb } from '../../templates/wave5/papertile';

export type Surface = 'linen' | 'stone';

const parts = new Map<string, Rgb>();
function rgb(base: string): Rgb {
  const hit = parts.get(base);
  if (hit) return hit;
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = base;
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  const out: Rgb = [d[0], d[1], d[2]];
  parts.set(base, out);
  return out;
}
const lumas = new Map<string, number>();
/** Dark enough that light fibres would stand out. */
export function isDark(base: string) {
  let v = lumas.get(base);
  if (v === undefined) {
    const [r, g, b] = rgb(base);
    lumas.set(base, (v = (r * 0.299 + g * 0.587 + b * 0.114) / 255));
  }
  return v < 0.3;
}

/** The surface as a fill, fixed to the post like the paper is. */
export const surfaceFill = (ctx: CanvasRenderingContext2D, kind: Surface | 'dark', base: string) => tileFill(ctx, [kind, ...rgb(base)], base);
