/*
 * The Product Reel's all-products end screen (R1 round 5, S2): 2 to 5 products fill the frame. Boxes are 1080x1920 px; words right of centre stop at x 880
 * (the app's right rail). Without a WhatsApp line the bottom is free, so photos grow.
 */
import type { Layer, PBox } from './types';
import type { FrameId } from '../../creator/contract';

type Card = { p: PBox; name: PBox; price: { x: number; y: number; anchor?: 'right' } };
const b = (x: number, y: number, w: number, h: number): PBox => ({ x, y, w, h });
const card = (p: PBox, name: PBox, py: number, px = name.x): Card => ({ p, name, price: { x: px, y: py } });
const L = 72;
const R = 552;

function cards(n: number, wa: boolean): Card[] {
  const d = wa ? 0 : 110;
  const e = wa ? 0 : 55;
  if (n === 2) return [card(b(L, 320, 456, 870 + d), b(L, 1204 + d, 456, 92), 1304 + d), card(b(R, 320, 456, 870 + d), b(R, 1204 + d, 328, 92), 1304 + d)];
  if (n === 3) return [
    { p: b(L, 320, 936, 430 + e), name: b(L, 764 + e, 560, 66), price: { x: 880, y: 764 + e, anchor: 'right' } },
    card(b(L, 850 + e, 456, 340 + e), b(L, 1204 + 2 * e, 456, 92), 1304 + 2 * e),
    card(b(R, 850 + e, 456, 340 + e), b(R, 1204 + 2 * e, 328, 92), 1304 + 2 * e),
  ];
  if (n === 4) return [0, 1, 2, 3].map((i) => {
    const x = i % 2 ? R : L;
    const row = i >> 1;
    const y = 320 + row * (524 + e);
    return card(b(x, y, 456, 352 + e), b(x, y + 364 + e, i % 2 ? 328 : 456, 84), y + 452 + e);
  });
  return [
    ...[0, 1, 2].map((i) => card(b(L + i * 320, 320, 296, 250), b(L + i * 320, 582, 296, 84), 670)),
    card(b(L, 744, 456, 446 + d), b(L, 1204 + d, 456, 92), 1304 + d),
    card(b(R, 744, 456, 446 + d), b(R, 1204 + d, 328, 92), 1304 + d),
  ];
}

export function endLayers(n: number, wa: boolean, frame?: FrameId): Layer[] {
  return cards(Math.min(5, n), wa).flatMap((c, i): Layer[] => [
    { k: 'photo', box: c.p, of: 'item', index: i, zoom: 1.06, ...(frame ? { frames: [frame] } : {}) },
    { k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: c.name, fit: { max: 40, min: 28, lines: 2 } },
    { k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: c.price, h: 48, solid: true },
  ]);
}
