/*
 * The marks of the paper tile and of the surfaces (linen, stone, dark paper). Alone in this file so that the worker (paper.worker.ts) takes in nothing else.
 */
import { seeded } from '../wave0/seeded';

const TAU = Math.PI * 2;
export type Paper = readonly [base: string, ink: string, strength: number];
export type Rgb = readonly [r: number, g: number, b: number];
export type SurfaceTile = readonly [kind: 'linen' | 'stone' | 'dark', ...Rgb];
export type TileKey = Paper | SurfaceTile;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

/** Paints a tile in steps: always the same marks in the same order, however the steps are spread over time. */
export const paintTile = (c: Canvas, k: TileKey) => (k.length === 4 ? paintSurface(c, ...k) : paintPaper(c, ...k));

/** A sheet of paper: soft mottling and short fibres on `base`. */
function* paintPaper(c: Canvas, base: string, ink: string, strength: number): Generator<void> {
  c.width = 1240;
  c.height = 900;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  const r = seeded(77);
  for (let i = 0; i < 70; i++) {
    const x = r() * c.width;
    const y = r() * c.height;
    const rad = 60 + r() * 160;
    const light = r() > 0.5;
    for (const dx of [-c.width, 0, c.width]) {
      const q = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      const col = light ? '255,255,255' : ink;
      q.addColorStop(0, `rgba(${col},${0.05 * strength})`);
      q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q;
      g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
    if (i % 5 === 4) yield;
  }
  g.lineWidth = 1;
  for (let i = 0; i < 1500; i++) {
    const x = r() * c.width;
    const y = r() * c.height;
    const a = r() * TAU;
    const n = 4 + r() * 12;
    g.strokeStyle = r() > 0.45 ? `rgba(255,255,255,${0.22 * strength})` : `rgba(${ink},${0.07 * strength})`;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * n * 0.5 + r() * 3, y + Math.sin(a) * n * 0.5, x + Math.cos(a) * n, y + Math.sin(a) * n);
    g.stroke();
    if (i % 150 === 149) yield;
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.16 * strength})` : `rgba(${ink},${0.06 * strength})`;
    g.fillRect(r() * c.width, r() * c.height, 1.4, 1.4);
    if (i % 1500 === 1499) yield;
  }
}

/** Smooth noise along a line, -1…1. */
export function wave(seed: number) {
  const r = seeded(seed * 7919 + 13);
  const v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return (s: number) => {
    const i = Math.floor(s);
    const u = s - i;
    const k = u * u * (3 - 2 * u);
    const at = (n: number) => v[((n % 256) + 256) % 256];
    return at(i) * (1 - k) + at(i + 1) * k;
  };
}

const SIDE = 512;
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

/** Linen, stone, or a paper for dark colours (the usual fibres look like hairs there). */
function* paintSurface(c: Canvas, ...[kind, R, G, B]: SurfaceTile): Generator<void> {
  let q = 90210;
  const r = () => (q = (q * 1664525 + 1013904223) % 4294967296) / 4294967296;
  c.width = c.height = SIDE;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const d = g.createImageData(SIDE, SIDE);
  const [big, mid, fine] = [cloud(4, r), cloud(16, r), cloud(96, r)];
  // Linen: threads 4 px wide, each with its own shade and thickness, over and under in turn.
  const thread = () => Array.from({ length: SIDE / 4 }, () => (r() - 0.5) * (r() > 0.93 ? 20 : 9));
  const [warp, weft] = [thread(), thread()];
  const slub = wave(7);
  for (let y = 0, i = 0; y < SIDE; y++) {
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
    if (y % 32 === 31) yield;
  }
  g.putImageData(d, 0, 0);
}
