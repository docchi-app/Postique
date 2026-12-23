/*
 * The Product Reel's all-products end page: 2 to 5 products fill the safe height (320 to `foot`). Boxes are 1080x1920 px; words right of centre stop at x 880
 * (the app's right rail). Every photo is at least 456 px wide, its name and a small price pill are right under it, and photos take the cell nearest their own shape.
 */
import type { Layer, PBox } from './types';
import type { FrameId, Size } from '../../creator/contract';

const TOP = 320;
const L = 72;
const R = 552;
const G = 26;
/** Under a photo: the name (two lines) and its price. */
const NAME = 150;
type Cell = { p: PBox; w: number };

function cells(n: number, foot: number, ratio: number[]): Cell[] {
  const H = foot - TOP;
  const col = (x: number, w: number, rows: number, y0 = TOP, h = H): Cell[] => {
    const ch = (h - G * (rows - 1)) / rows;
    return Array.from({ length: rows }, (_, i) => ({ p: { x, y: y0 + i * (ch + G), w, h: ch - NAME }, w: Math.min(w, 880 - x) }));
  };
  if (n === 2) return ratio.every((r) => r > 1.15) ? col(L, 936, 2) : [...col(L, 456, 1), ...col(R, 456, 1)];
  if (n === 3) {
    const h = Math.round(H * 0.46);
    return [...col(L, 936, 1, TOP, h), ...col(L, 456, 1, TOP + h + G, H - h - G), ...col(R, 456, 1, TOP + h + G, H - h - G)];
  }
  return [...col(L, 456, 2), ...col(R, 456, n === 4 ? 2 : 3)];
}

/** Item index → cell: the widest photo takes the widest cell; equal shapes keep the person's order. */
function assign(cs: Cell[], ratio: number[]): Cell[] {
  const by = (v: number[]) => v.map((r, i) => ({ r, i })).sort((a, b) => (Math.abs(a.r - b.r) < 0.02 ? a.i - b.i : b.r - a.r)).map((x) => x.i);
  const c = by(cs.map((x) => x.p.w / x.p.h));
  const out: Cell[] = [];
  by(ratio.slice(0, cs.length)).forEach((item, k) => (out[item] = cs[c[k]]));
  return out;
}

export function endLayers(n: number, foot: number, ratio: number[], size: Size, nm: { size: number; h: (i: number) => number }, frame?: FrameId): Layer[] {
  const m = Math.min(5, n);
  const k = { S: 0.72, M: 0.86, L: 1 }[size];
  return assign(cells(m, foot, ratio), ratio).flatMap((c, i): Layer[] => {
    const p = { x: c.p.x, y: c.p.y + c.p.h * (1 - k), w: c.p.w * k, h: c.p.h * k };
    return [
      { k: 'photo', box: p, of: 'item', index: i, zoom: 1.06, ...(frame ? { frames: [frame] } : {}) },
      { k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: { x: c.p.x, y: c.p.y + c.p.h + 10, w: Math.min(328, c.w), h: 9999 }, fit: { max: nm.size, min: 26, lines: 2 } },
      { k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: { x: c.p.x, y: c.p.y + c.p.h + 16 + nm.h(i) }, h: 42, solid: true, maxW: c.w },
    ];
  });
}
