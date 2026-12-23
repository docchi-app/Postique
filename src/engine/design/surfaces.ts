/* Surfaces drawn in code: linen, stone, and a paper for dark colours (the usual fibres look like hairs there). One small tile each, repeated. */
import { wave } from '../../templates/wave5/strip-b';

export type Surface = 'linen' | 'stone';
const SIDE = 512;
const tiles = new Map<string, HTMLCanvasElement>();

function rgb(base: string): [number, number, number] {
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = base;
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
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

/** Smooth noise that repeats after SIDE, -1…1, in `n` cells across. */
function cloud(n: number, r: () => number) {
  const v = Float32Array.from({ length: n * n }, () => r() * 2 - 1);
  return (x: number, y: number) => {
    const [fx, fy] = [(x / SIDE) * n, (y / SIDE) * n];
    const [i, j] = [Math.floor(fx), Math.floor(fy)];
    const s = (u: number) => u * u * (3 - 2 * u);
    const [u, w] = [s(fx - i), s(fy - j)];
    const at = (a: number, b: number) => v[(b % n) * n + (a % n)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
  };
}

function tile(kind: Surface | 'dark', base: string) {
  const key = kind + base;
  const hit = tiles.get(key);
  if (hit) return hit;
  let q = 90210;
  const r = () => (q = (q * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const [R, G, B] = rgb(base);
  const c = document.createElement('canvas');
  c.width = c.height = SIDE;
  const g = c.getContext('2d')!;
  const d = g.createImageData(SIDE, SIDE);
  const [big, mid, fine] = [cloud(4, r), cloud(16, r), cloud(96, r)];
  // Linen: threads 4 px wide, each with its own shade and thickness, over and under in turn.
  const thread = () => Array.from({ length: SIDE / 4 }, () => (r() - 0.5) * (r() > 0.93 ? 20 : 9));
  const [warp, weft] = [thread(), thread()];
  const slub = wave(7);
  for (let y = 0, i = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++, i += 4) {
      const n = r() - 0.5;
      let v: number;
      if (kind === 'linen') {
        const [a, b] = [x >> 2, y >> 2];
        const over = (a + b) % 2 === 0;
        const across = over ? y & 3 : x & 3;
        const run = over ? weft[b] + slub(a * 0.5 + b * 9) * 4 : warp[a] + slub(b * 0.5 + a * 9 + 99) * 4;
        v = run + (across === 0 ? -11 : across === 3 ? -5 : 4) + n * 8 + big(x, y) * 3;
      } else if (kind === 'stone') {
        const m = mid(x, y);
        v = big(x, y) * 9 + m * 6 + fine(x, y) * 6 + n * 12;
        // Mineral flecks, gathered where the stone is darker.
        if (r() < 0.012 - m * 0.008) v += r() > 0.4 ? -26 : 20;
      } else v = big(x, y) * 4 + mid(x, y) * 2.5 + fine(x, y) * 2 + n * 7;
      d.data[i] = R + v;
      d.data[i + 1] = G + v;
      d.data[i + 2] = B + v * 0.94;
      d.data[i + 3] = 255;
    }
  g.putImageData(d, 0, 0);
  if (tiles.size > 8) tiles.clear();
  tiles.set(key, c);
  return c;
}

/** The surface as a fill, fixed to the post like the paper is. */
export function surfaceFill(ctx: CanvasRenderingContext2D, kind: Surface | 'dark', base: string): CanvasPattern | string {
  const p = ctx.createPattern(tile(kind, base), 'repeat');
  p?.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return p ?? base;
}
