/*
 * Item layouts (S1.2): where the 1-4 items of a page go, from ONE table. Boxes are POST px (1080 wide). A page's items always fill the cells of the
 * grid for THEIR count (the last page of 5 items at 2 per frame shows 1 hero), so a cell is never empty.
 *   n=1 hero · n=2 duo · n=3 trio · n=4 grid4 · 'list' = rows without photos (price list).
 * A cell is `wide` (photo left, words right) when it is much wider than tall, else words sit under the photo.
 */
import type { PBox, ItemLayout } from './types';

export type Cell = { photo: PBox; text: PBox; wide: boolean };
const GAP = 24;

/** The default area the items occupy in a format (below the header, above the foot), when a layer gives none. */
export const DEFAULT_AREA: Record<'feed45' | 'tall', PBox> = {
  feed45: { x: 72, y: 150, w: 936, h: 1000 },
  tall: { x: 72, y: 400, w: 936, h: 1150 },
};

const TEXT_H: Record<number, number> = { 1: 270, 2: 230, 3: 210, 4: 210 };

export function cellsOf(layout: ItemLayout, n: number, a: PBox, tall: boolean): Cell[] {
  if (layout === 'list') {
    const rowH = Math.min(120, (a.h - GAP * (n - 1)) / Math.max(1, n));
    return Array.from({ length: n }, (_, i) => {
      const r = { x: a.x, y: a.y + i * (rowH + GAP), w: a.w, h: rowH };
      return { photo: { x: r.x, y: r.y, w: 0, h: 0 }, text: r, wide: true };
    });
  }
  const cols = n === 1 ? 1 : n === 4 ? 2 : tall ? 1 : n;
  const rows = Math.ceil(n / cols);
  const cw = (a.w - GAP * (cols - 1)) / cols;
  const ch = (a.h - GAP * (rows - 1)) / rows;
  const wide = cw > ch * 1.3;
  const th = TEXT_H[n] ?? 170;
  return Array.from({ length: n }, (_, i) => {
    const c = { x: a.x + (i % cols) * (cw + GAP), y: a.y + Math.floor(i / cols) * (ch + GAP), w: cw, h: ch };
    if (wide) {
      const pw = Math.round(c.w * 0.46);
      return { wide, photo: { x: c.x, y: c.y, w: pw, h: c.h }, text: { x: c.x + pw + 28, y: c.y, w: c.w - pw - 28, h: c.h } };
    }
    return { wide, photo: { x: c.x, y: c.y, w: c.w, h: c.h - th }, text: { x: c.x, y: c.y + c.h - th + 18, w: c.w, h: th - 18 } };
  });
}

/** A frame sits in the cell's photo box; the square ones (scallopc, circle, roundel) are w×w and centred in it. */
export const SQUARE = new Set(['scallopc', 'circle', 'roundel']);
export function boxFor(frame: string, b: PBox): PBox {
  if (!SQUARE.has(frame)) return b;
  const s = Math.min(b.w, b.h);
  return { x: b.x + (b.w - s) / 2, y: b.y + (b.h - s) / 2, w: s, h: s };
}
