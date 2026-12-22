/*
 * Item layouts per photos-per-frame (R1 fix-3): the options, their slot rects and the layers of a slot. Boxes are POST px of the DEFAULT area of the
 * format (feed45 {72,150,936,1000}, tall {72,380,936,1160}); `slotsOf` maps them onto the layer's own area (y scaled), so a doc with a shorter area keeps the same shape.
 * A layout and a frame design are independent choices: any layout takes any frame. Samples + rationale: docs/design/r1f3-layouts.md.
 */
import type { Layer, PBox } from './types';
import type { FrameId } from '../../creator/contract';

export type Mode = 'under' | 'line' | 'side' | 'sideL';
export type Slot = { p: PBox | 'full'; mode: Mode; big?: boolean; at?: { name: PBox; price: { x: number; y: number; anchor?: 'left' | 'right' } }; over?: boolean };
export type LayoutOpt = { id: string; name: string; nameHi: string; slots: Slot[] };
export const LAYOUT_A: Record<'feed45' | 'tall', PBox> = { feed45: { x: 72, y: 150, w: 936, h: 1000 }, tall: { x: 72, y: 380, w: 936, h: 1160 } };
const HI: Record<string, string> = { hero: 'हीरो', full: 'फ़ुल', side: 'साइड कैप्शन', sbs: 'साथ-साथ', rows: 'ऊपर-नीचे', bigsmall: 'बड़ा + छोटा', hero2: 'हीरो + 2', zigzag: 'ज़िगज़ैग', stagger: 'सीढ़ी', grid: '2×2 ग्रिड', herostrip: 'हीरो + 3', offset: 'ऑफ़सेट ग्रिड' };
const NM: Record<string, string> = { hero: 'Hero', full: 'Full bleed', side: 'Side caption', sbs: 'Side by side', rows: 'Stacked', bigsmall: 'Big + small', hero2: 'Hero + 2', zigzag: 'Zigzag', stagger: 'Stagger', grid: '2×2 grid', herostrip: 'Hero + 3 strip', offset: 'Offset grid' };

const G = 24;
function optionsFor(T: boolean): Record<number, { id: string; slots: Slot[] }[]> {
  const A: PBox = T ? LAYOUT_A.tall : LAYOUT_A.feed45;

  const H = A.h;
  const half = (A.w - G) / 2; // 456
  const sl = (p: PBox, mode: Mode = 'under', big = false): Slot => ({ p, mode, big });
  const o: Record<number, { id: string; slots: Slot[] }[]> = {};

  // ---- 1 photo
  o[1] = [
    { id: 'hero', slots: [{ p: T ? { x: 120, y: 340, w: 840, h: 870 } : { x: 132, y: 150, w: 816, h: 840 }, mode: 'under', big: true, at: { name: T ? { x: 72, y: 1252, w: 650, h: 300 } : { x: 72, y: 1030, w: 650, h: 205 }, price: { x: 1008, y: T ? 1270 : 1062, anchor: 'right' } } }] },
    { id: 'full', slots: [{ p: 'full', mode: 'under', big: true, over: true, at: { name: { x: 72, y: T ? 1180 : 960, w: 700, h: T ? 300 : 260 }, price: { x: 1008, y: T ? 1210 : 990, anchor: 'right' } } }] },
    { id: 'side', slots: [{ p: T ? { x: 72, y: 380, w: 640, h: 960 } : { x: 72, y: 150, w: 620, h: 880 }, mode: 'under', big: true, at: { name: { x: 736, y: T ? 900 : 600, w: 272, h: 300 }, price: { x: 736, y: T ? 1220 : 930 } } }] },
  ];

  // ---- 2 photos
  const ph2 = T ? 840 : 780;
  const rowH = (H - G) / 2;
  const bigH = T ? 1000 : 960;
  const smH = 390;
  const smY = A.y + bigH - 170 - smH;
  o[2] = [
    { id: 'sbs', slots: [sl({ x: A.x, y: A.y, w: half, h: ph2 }, 'under', true), sl({ x: A.x + half + G, y: A.y, w: half, h: ph2 })] },
    { id: 'rows', slots: [sl({ x: A.x, y: A.y, w: 540, h: rowH }, 'side', true), sl({ x: A.x, y: A.y + rowH + G, w: 540, h: rowH }, 'side')] },
    {
      id: 'bigsmall',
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
    { id: 'hero2', slots: [sl({ x: A.x, y: A.y, w: 540, h: T ? 860 : 780 }, 'under', true), sl({ x: 636, y: A.y, w: 372, h: T ? 400 : 330 }), sl({ x: 636, y: A.y + blk + G, w: 372, h: T ? 400 : 330 })] },
    { id: 'rows', slots: [0, 1, 2].map((i) => sl({ x: A.x, y: A.y + i * (r3 + G), w: T ? 420 : 340, h: r3 }, 'side', i === 0)) },
    { id: 'zigzag', slots: [0, 1, 2].map((i) => sl({ x: i % 2 ? 1008 - (T ? 520 : 480) : A.x, y: A.y + i * (r3 + G), w: T ? 520 : 480, h: r3 }, i % 2 ? 'sideL' : 'side', i === 0)) },
    { id: 'stagger', slots: [0, 1, 2].map((i) => sl({ x: A.x + i * (pw + 24), y: A.y + sOff[i], w: pw, h: sH }, 'under', i === 0)) },
  ];

  // ---- 4 photos
  const gh = T ? 470 : 410;
  const gRow = gh + 12 + 60;
  const oh = T ? 440 : 360;
  const oRow = oh + 12 + 60;
  const oOff = T ? 100 : 70;
  const heroH = T ? 580 : 500;
  const stripY = A.y + heroH + 12 + 60 + G;
  const stripH = T ? 300 : 290;
  const z4 = (H - 3 * G) / 4;
  o[4] = [
    { id: 'grid', slots: [0, 1, 2, 3].map((i) => sl({ x: A.x + (i % 2) * (half + G), y: A.y + Math.floor(i / 2) * (gRow + G), w: half, h: gh }, 'line', i === 0)) },
    { id: 'herostrip', slots: [sl({ x: A.x, y: A.y, w: A.w, h: heroH }, 'line', true), ...[0, 1, 2].map((i) => sl({ x: A.x + i * (pw + 24), y: stripY, w: pw, h: stripH }, 'under'))] },
    { id: 'offset', slots: [0, 1, 2, 3].map((i) => sl({ x: A.x + (i % 2) * (half + G), y: A.y + (i % 2 ? oOff : 0) + Math.floor(i / 2) * (oRow + G), w: half, h: oh }, 'line', i === 0)) },
    ...(T ? [{ id: 'zigzag', slots: [0, 1, 2, 3].map((i) => sl({ x: i % 2 ? 1008 - 440 : A.x, y: A.y + i * (z4 + G), w: 440, h: z4 }, i % 2 ? 'sideL' : 'side', i === 0)) } as { id: string; slots: Slot[] }] : []),
  ];
  return o;
}


const CACHE: Record<string, Record<number, LayoutOpt[]>> = {};
function table(tall: boolean) {
  const k = tall ? 't' : 'f';
  return (CACHE[k] ??= Object.fromEntries(Object.entries(optionsFor(tall)).map(([n, l]) => [n, l.map((o) => ({ ...o, name: NM[o.id], nameHi: HI[o.id] }))])));
}
/** The layouts offered for `n` photos per frame in this format (first = the default). */
export function layoutsFor(n: number, tall: boolean, noFull: boolean | readonly string[] = false): LayoutOpt[] {
  const l = table(tall)[n] ?? [];
  const ex = exOf(noFull);
  return ex.length ? l.filter((o) => !ex.includes(o.id) && !ex.includes(`${n}:${o.id}`)) : l;
}
/** What a doc leaves out: `true` = Full bleed (the old noFull flag), or a list of ids (all counts) / `count:id` pairs (one count). */
export const exOf = (x: boolean | readonly string[] | undefined): readonly string[] => (x === true ? ['full'] : x || []);
/** The exclusions of an items layer (`noFull` + `skip`). */
export const skipOf = (l: { noFull?: boolean; skip?: string[] }): string[] => [...(l.noFull ? ['full'] : []), ...(l.skip ?? [])];
/** Defaults: 1 hero, 2 sbs, 3 hero2 (feed) / rows (status), 4 grid. */
export const defaultLayout = (n: number, tall: boolean): string => (n === 3 ? (tall ? 'rows' : 'hero2') : n === 2 ? 'sbs' : n === 4 ? 'grid' : 'hero');
/** The id to use: the person's pick for `n` if this format offers it, else the default. */
/** Roundel (and any round frame) needs room: below this short side of a slot the whole post draws the print frame instead, so photos are never tiny. */
export const ROUND_MIN = 400;
export const needsFlat = (slots: Slot[], min = ROUND_MIN) => slots.some((s) => s.p !== 'full' && Math.min(s.p.w, s.p.h) < min);
export function pickLayout(sel: Record<number, string> | undefined, n: number, tall: boolean, noFull: boolean | readonly string[] = false): string {
  const id = sel?.[n];
  return id && layoutsFor(n, tall, noFull).some((o) => o.id === id) ? id : defaultLayout(n, tall);
}
/** The slots of layout `id` for `n` photos, mapped from the default area onto `area` (y scaled, x as is). */
/** `asTable` (the Offer ticket, which places its own words): never refit for a short area. */
export function slotsOf(id: string, n: number, tall: boolean, area: PBox, asTable = false, fill = false): Slot[] {
  const o = table(tall)[n]?.find((x) => x.id === id) ?? table(tall)[n]?.[0];
  if (!o) return [];
  const A = tall ? LAYOUT_A.tall : LAYOUT_A.feed45;
  const k = area.h / A.h;
  const my = (y: number) => area.y + (y - A.y) * k;
  const mb = (b: PBox): PBox => ({ x: b.x, y: my(b.y), w: b.w, h: b.h * k });
  const out: Slot[] = o.slots.map((s) => (s.p === 'full' ? s : { ...s, p: mb(s.p), ...(s.at ? { at: { name: mb(s.at.name), price: { ...s.at.price, y: my(s.at.price.y) } } } : {}) }));
  if (fill) return filled(o.id, out, area);
  // A short area (Festival) shrinks the photos' places but not the words under them: hero2's stacked pair takes name and price on one line, and no words run past the area.
  if (asTable || k >= 0.9) return out;
  return out.map((s, i) => {
    if (s.p === 'full' || s.at || s.mode !== 'under') return s;
    if (o.id === 'hero2' && i) {
      const h = (area.h - G) / 2;
      return { ...s, mode: 'line', p: { ...s.p, y: area.y + (i - 1) * (h + G), h: h - 90 } };
    }
    return k < 0.8 ? { ...s, p: { ...s.p, y: Math.min(s.p.y, area.y + area.h - 170 - s.p.h) } } : s;
  });
}

/** R1 round 5 (Festival): each photo takes its share of the area minus the words under it, so no band stays empty. `rows` and `zigzag` already fill. */
function filled(id: string, out: Slot[], area: PBox): Slot[] {
  const top = Math.min(...out.map((s) => (s.p === 'full' ? area.y : s.p.y)));
  const drop = id === 'stagger' ? Math.max(...out.map((s) => (s.p === 'full' ? 0 : s.p.y - top))) : 0;
  const half = (area.h - G) / 2;
  return out.map((s, i) => {
    if (s.p === 'full' || s.at || (s.mode !== 'under' && s.mode !== 'line')) return s;
    if (id === 'hero2' && i) return { ...s, mode: 'line', p: { ...s.p, y: area.y + (i - 1) * (half + G), h: half - 76 } };
    if (id === 'grid') return { ...s, p: { ...s.p, y: area.y + (i >> 1) * (half + G), h: half - 76 } };
    if (id === 'herostrip' || id === 'offset') return s;
    if (id === 'bigsmall') return { ...s, p: { ...s.p, y: area.y + area.h - 182 - s.p.h } };
    return { ...s, p: { ...s.p, h: area.h - 182 - drop } };
  });
}

/** A slot as real layers (photo + name + price) in the doc engine's own layer kinds. */
export function layersOf(s: Slot, i: number, T: boolean, frame?: FrameId, loud: 'price' | 'name' | false = 'name'): Layer[] {
  const out: Layer[] = [];
  if (s.p === 'full') {
    out.push({ k: 'photo', box: 'full', of: 'item', index: i, zoom: 1.06, shade: 'both', ...(frame ? { frames: [frame] } : {}) });
  } else out.push({ k: 'photo', box: s.p, of: 'item', index: i, zoom: 1.06, ...(frame ? { frames: [frame] } : {}), ...(s.big && s.at && s.mode === 'under' && s.p.w >= 800 ? { caption: 'newIn' as const } : {}) });
  const p = s.p === 'full' ? { x: 0, y: 0, w: 1080, h: T ? 1920 : 1350 } : s.p;
  let name: PBox, price: { x: number; y: number; anchor?: 'left' | 'right' | 'center' };
  let lines = 2;
  let max = s.big ? 64 : 44;
  if (s.at) ({ name, price } = s.at);
  else if (s.mode === 'under') (name = { x: p.x, y: p.y + p.h + 14, w: p.w, h: 92 }), (price = { x: p.x, y: p.y + p.h + 14 + 100 });
  else if (s.mode === 'line') (name = { x: p.x, y: p.y + p.h + 10, w: p.w - 170, h: 66 }), (price = { x: p.x + p.w, y: p.y + p.h + 12, anchor: 'right' }), (lines = 2), (max = 40);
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
  out.push({ k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: name, fit: { max: s.at && s.big ? (s.p === 'full' ? 120 : s.p.w < 700 && s.mode === 'under' && s.p !== undefined && s.at.name.w < 400 ? 80 : T ? 124 : 128) : max, min: 26, lines: s.at && s.big && s.mode === 'under' && s.p !== 'full' ? 3 : lines }, ...(s.over ? { col: 'paper' as const } : {}), ...(s.big && loud === 'name' ? { loud: true } : {}) });
  out.push({ k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: price, h: s.big ? 64 : 52, solid: true, ...(s.big && loud === 'price' ? { loud: true } : {}) });
  return out;
}
