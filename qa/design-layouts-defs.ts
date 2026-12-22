/* Design samples for R1 fix-3 layouts: the slot rects of each layout option, in POST px (1080 wide). Samples only: the real build turns these into the `layout` id table. */
import type { Layer, PBox } from '../src/engine/doc/types';

export type Fmt = 'feed45' | 'status916';
type Mode = 'under' | 'line' | 'side' | 'sideL';
export type Slot = { p: PBox | 'full'; mode: Mode; big?: boolean; at?: { name: PBox; price: { x: number; y: number; anchor?: 'left' | 'right' } }; over?: boolean };
export type Opt = { id: string; name: string; slots: Slot[] };

const G = 24;
export function optionsFor(fmt: Fmt): Record<number, Opt[]> {
  const T = fmt === 'status916';
  const A: PBox = T ? { x: 72, y: 380, w: 936, h: 1160 } : { x: 72, y: 150, w: 936, h: 1000 };
  const H = A.h;
  const half = (A.w - G) / 2; // 456
  const sl = (p: PBox, mode: Mode = 'under', big = false): Slot => ({ p, mode, big });
  const o: Record<number, Opt[]> = {};

  // ---- 1 photo
  o[1] = [
    { id: 'hero', name: 'Hero', slots: [{ p: T ? { x: 120, y: 340, w: 840, h: 870 } : { x: 132, y: 150, w: 816, h: 840 }, mode: 'under', big: true, at: { name: T ? { x: 72, y: 1252, w: 650, h: 300 } : { x: 72, y: 1030, w: 650, h: 205 }, price: { x: 1008, y: T ? 1270 : 1062, anchor: 'right' } } }] },
    { id: 'full', name: 'Full bleed', slots: [{ p: 'full', mode: 'under', big: true, over: true, at: { name: { x: 72, y: T ? 1180 : 960, w: 700, h: T ? 300 : 260 }, price: { x: 1008, y: T ? 1210 : 990, anchor: 'right' } } }] },
    { id: 'side', name: 'Side caption', slots: [{ p: T ? { x: 72, y: 380, w: 640, h: 960 } : { x: 72, y: 150, w: 620, h: 880 }, mode: 'under', big: true, at: { name: { x: 736, y: T ? 900 : 600, w: 272, h: 300 }, price: { x: 736, y: T ? 1220 : 930 } } }] },
  ];

  // ---- 2 photos
  const ph2 = T ? 840 : 780;
  const rowH = (H - G) / 2;
  const bigH = T ? 1000 : 960;
  const smH = 390;
  const smY = A.y + bigH - 170 - smH;
  o[2] = [
    { id: 'sbs', name: 'Side by side', slots: [sl({ x: A.x, y: A.y, w: half, h: ph2 }, 'under', true), sl({ x: A.x + half + G, y: A.y, w: half, h: ph2 })] },
    { id: 'rows', name: 'Stacked', slots: [sl({ x: A.x, y: A.y, w: 540, h: rowH }, 'side', true), sl({ x: A.x, y: A.y + rowH + G, w: 540, h: rowH }, 'side')] },
    {
      id: 'bigsmall',
      name: 'Big + small',
      slots: [
        { p: { x: A.x, y: A.y, w: 600, h: bigH }, mode: 'under', big: true, at: { name: { x: 696, y: A.y, w: 312, h: 230 }, price: { x: 696, y: A.y + 250 } } },
        sl({ x: 696, y: smY, w: 312, h: smH }),
      ],
    },
  ];

  // ---- 3 photos
  const blk = (H - G) / 2;
  const r3 = (H - 2 * G) / 3;
  const pw = 296;
  const sOff = T ? [0, 140, 280] : [0, 100, 200];
  const sH = T ? 560 : 500;
  o[3] = [
    { id: 'hero2', name: 'Hero + 2', slots: [sl({ x: A.x, y: A.y, w: 540, h: T ? 860 : 780 }, 'under', true), sl({ x: 636, y: A.y, w: 372, h: T ? 400 : 330 }), sl({ x: 636, y: A.y + blk + G, w: 372, h: T ? 400 : 330 })] },
    { id: 'rows', name: 'Rows', slots: [0, 1, 2].map((i) => sl({ x: A.x, y: A.y + i * (r3 + G), w: T ? 420 : 340, h: r3 }, 'side', i === 0)) },
    { id: 'zigzag', name: 'Zigzag', slots: [0, 1, 2].map((i) => sl({ x: i % 2 ? 1008 - (T ? 520 : 480) : A.x, y: A.y + i * (r3 + G), w: T ? 520 : 480, h: r3 }, i % 2 ? 'sideL' : 'side', i === 0)) },
    { id: 'stagger', name: 'Stagger', slots: [0, 1, 2].map((i) => sl({ x: A.x + i * (pw + 24), y: A.y + sOff[i], w: pw, h: sH }, 'under', i === 0)) },
  ];

  // ---- 4 photos
  const gh = T ? 470 : 410;
  const gRow = gh + 12 + 60;
  const oh = T ? 440 : 360;
  const oRow = oh + 12 + 60;
  const oOff = T ? 100 : 70;
  const heroH = T ? 580 : 500;
  const stripY = A.y + heroH + 12 + 60 + G;
  const stripH = T ? 300 : 230;
  const z4 = (H - 3 * G) / 4;
  o[4] = [
    { id: 'grid', name: '2×2 grid', slots: [0, 1, 2, 3].map((i) => sl({ x: A.x + (i % 2) * (half + G), y: A.y + Math.floor(i / 2) * (gRow + G), w: half, h: gh }, 'line', i === 0)) },
    { id: 'herostrip', name: 'Hero + 3 strip', slots: [sl({ x: A.x, y: A.y, w: A.w, h: heroH }, 'line', true), ...[0, 1, 2].map((i) => sl({ x: A.x + i * (pw + 24), y: stripY, w: pw, h: stripH }, 'under'))] },
    { id: 'offset', name: 'Offset grid', slots: [0, 1, 2, 3].map((i) => sl({ x: A.x + (i % 2) * (half + G), y: A.y + (i % 2 ? oOff : 0) + Math.floor(i / 2) * (oRow + G), w: half, h: oh }, 'line', i === 0)) },
    ...(T ? [{ id: 'zigzag', name: 'Zigzag', slots: [0, 1, 2, 3].map((i) => sl({ x: i % 2 ? 1008 - 440 : A.x, y: A.y + i * (z4 + G), w: 440, h: z4 }, i % 2 ? 'sideL' : 'side', i === 0)) } as Opt] : []),
  ];
  return o;
}

/** A slot as real layers (photo + name + price) in the doc engine's own layer kinds. */
export function layersOf(s: Slot, i: number, T: boolean): Layer[] {
  const out: Layer[] = [];
  if (s.p === 'full') {
    out.push({ k: 'photo', box: 'full', of: 'item', index: i, zoom: 1.06, shade: 'both' });
  } else out.push({ k: 'photo', box: s.p, of: 'item', index: i, zoom: 1.06, ...(s.big && s.at && s.mode === 'under' && s.p.w >= 800 ? { caption: 'newIn' as const } : {}) });
  const p = s.p === 'full' ? { x: 0, y: 0, w: 1080, h: T ? 1920 : 1350 } : s.p;
  let name: PBox, price: { x: number; y: number; anchor?: 'left' | 'right' | 'center' };
  let lines = 2;
  let max = s.big ? 64 : 44;
  if (s.at) ({ name, price } = s.at);
  else if (s.mode === 'under') (name = { x: p.x, y: p.y + p.h + 14, w: p.w, h: 92 }), (price = { x: p.x, y: p.y + p.h + 14 + 100 });
  else if (s.mode === 'line') (name = { x: p.x, y: p.y + p.h + 12, w: p.w - 170, h: 48 }), (price = { x: p.x + p.w, y: p.y + p.h + 12, anchor: 'right' }), (lines = 1), (max = 40);
  else {
    const left = s.mode === 'side';
    const tw = left ? 1008 - (p.x + p.w) - 28 : p.x - 72 - 28;
    const tx = left ? p.x + p.w + 28 : 72;
    const ty = p.y + Math.max(0, (p.h - 190) / 2);
    name = { x: tx, y: ty, w: tw, h: 130 };
    price = { x: tx, y: ty + 140 };
    lines = 3;
    max = s.big ? 56 : 48;
  }
  out.push({ k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: name, fit: { max: s.at && s.big ? (s.p === 'full' ? 120 : s.p.w < 700 && s.mode === 'under' && s.p !== undefined && s.at.name.w < 400 ? 80 : T ? 124 : 128) : max, min: 26, lines: s.at && s.big && s.mode === 'under' && s.p !== 'full' ? 3 : lines }, ...(s.over ? { col: 'paper' as const } : {}), ...(s.big && s.p !== 'full' && s.at ? { loud: true } : {}) });
  out.push({ k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: price, h: s.big ? 64 : 52, solid: true });
  return out;
}
