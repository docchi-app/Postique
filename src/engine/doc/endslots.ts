/*
 * The Product Reel's all-products end page: 2 to 5 products fill the safe height (330 to `foot`). Boxes are 1080x1920 px; in the lower rows (from y 720 down), words stop at x 896
 * (the app's right rail). Every photo is near square or portrait, its name and price sit right under it (beside it for the lead photo of three), and the names
 * are as big as the page allows: one size for all, on up to three lines (four for two products).
 */
import type { Layer, PBox } from './types';
import type { FrameId, Size } from '../../creator/contract';

const TOP = 330;
const GAP = 34;
/** Photo to name (a tilted print's corner stays clear of the words), name to price, the price pill. */
const AIR = 22;
const PILL_GAP = 12;
const PILL = 50;
const RAIL_X = 896;
/** A photo is never flatter than this (height over width), nor taller. */
const LOW = 0.72;
const TALL = 1.55;
/** `beside`: the words stand right of the photo. `free`: the photo is as wide as its own shape asks, up to `w`. */
type Cell = { row: number; x: number; w: number; beside?: boolean; free?: boolean };
/** Height of name `i` at `px` in `w`, or Infinity when that is too big for it (0 = no name). */
export type NameH = (i: number, px: number, w: number) => number;

function cells(n: number, ratio: number[], centre: boolean): Cell[] {
  const one: Cell = { row: 0, x: 72, w: 936, free: true };
  // centred words need room on both sides of a photo's middle, so the right column stands further from the rail
  const two = (row: number): Cell[] => (centre ? [{ row, x: 120, w: 400 }, { row, x: 560, w: 400 }] : [{ row, x: 72, w: 456 }, { row, x: 552, w: 456 }]);
  if (n === 2) return ratio.every((r) => r > 1.15) ? [one, { ...one, row: 1 }] : two(0);
  if (n === 3) return [{ ...one, beside: !centre }, ...two(1)];
  return n === 4 ? [...two(0), ...two(1)] : [...[72, 392, 712].map((x) => ({ row: 0, x, w: 296 })), ...two(1)];
}

/** Item index → cell: the widest photo takes the widest cell; equal shapes keep the person's order. */
function assign(cs: Cell[], ratio: number[]): Cell[] {
  const by = (v: number[]) => v.map((r, i) => ({ r, i })).sort((a, b) => (Math.abs(a.r - b.r) < 0.02 ? a.i - b.i : b.r - a.r)).map((x) => x.i);
  const c = by(cs.map((x) => x.w));
  const out: Cell[] = [];
  by(ratio.slice(0, cs.length)).forEach((item, k) => (out[item] = cs[c[k]]));
  return out;
}

export function endLayers(n: number, foot: number, ratio: number[], size: Size, max: number, nameH: NameH, priced: (i: number) => boolean, o: { scale: number; centre: boolean; frame?: FrameId }): Layer[] {
  const m = Math.min(5, n);
  const k = { S: 0.74, M: 0.87, L: 1 }[size];
  const cs = assign(cells(m, ratio, o.centre), ratio);
  const rows = Math.max(...cs.map((c) => c.row)) + 1;
  const shape = (i: number) => Math.min(1.5, Math.max(1, ratio[i]));
  const besideW = Math.round(560 * k);
  /** Where the words of item i run. */
  const wordBox = (c: Cell): { x: number; w: number } => {
    if (c.beside) return { x: c.x + besideW + 34, w: 1008 - c.x - besideW - 34 };
    const right = c.row === 0 && rows > 1 ? 1008 : RAIL_X;
    if (!o.centre) return { x: c.x, w: Math.min(c.w, right - c.x) };
    const mid = c.x + c.w / 2;
    const half = Math.min(c.w / 2, right - mid);
    return { x: mid - half, w: half * 2 };
  };
  const words = (i: number, px: number) => {
    const h = nameH(i, px, wordBox(cs[i]).w);
    return h + (priced(i) ? PILL + (h ? PILL_GAP : 0) : 0);
  };
  const plan = (px: number) => {
    const text = Array.from({ length: rows }, (_, r) => Math.max(0, ...cs.map((c, i) => (c.row === r && !c.beside ? AIR + words(i, px) : 0))));
    const h = (foot - TOP - GAP * (rows - 1) - text.reduce((a, b) => a + b, 0)) / rows;
    const need = Math.max(...cs.map((c, i) => (c.beside ? Math.max(besideW * LOW, words(i, px)) : (c.free ? 520 / shape(i) : c.w * LOW) * k)));
    return { text, h, ok: h >= need };
  };
  let px = Math.max(26, Math.round(max * o.scale));
  while (px > 26 && !plan(px).ok) px--;
  const { text, h } = plan(px);
  const rowH = text.map((_, r) => Math.min(h, ...cs.filter((c) => c.row === r).map((c) => (c.beside || c.free ? h : c.w * k * TALL))));
  // what the photos leave over opens the rows a little, never a hole
  const spare = foot - TOP - GAP * (rows - 1) - text.reduce((a, b) => a + b, 0) - rowH.reduce((a, b) => a + b, 0);
  const gap = GAP + Math.min(40, rows > 1 ? spare / rows : 0);
  return cs.flatMap((c, i): Layer[] => {
    const y = TOP + Array.from({ length: c.row }, (_, r) => rowH[r] + text[r] + gap).reduce((a, b) => a + b, 0);
    const ph = rowH[c.row];
    const pw = c.beside ? besideW : c.free ? Math.min(c.w, ph * shape(i)) : c.w * k;
    const p: PBox = { x: o.centre ? c.x + (c.w - pw) / 2 : c.x, y, w: pw, h: ph };
    const b = wordBox(c);
    const nh = nameH(i, px, b.w);
    const ty = c.beside ? y + (ph - words(i, px)) / 2 : y + ph + AIR;
    return [
      { k: 'photo', box: p, of: 'item', index: i, zoom: 1.06, ...(o.frame ? { frames: [o.frame] } : {}) },
      { k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: { x: b.x, y: ty, w: b.w, h: 9999 }, fit: { max: px / o.scale, min: 26, lines: m === 2 ? 4 : 3 } },
      { k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: o.centre ? { x: b.x + b.w / 2, y: ty + nh + (nh ? PILL_GAP : 0), anchor: 'center' } : { x: b.x, y: ty + nh + (nh ? PILL_GAP : 0) }, h: PILL, solid: true, maxW: b.w },
    ];
  });
}
