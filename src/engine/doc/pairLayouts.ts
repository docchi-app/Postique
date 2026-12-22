/*
 * Pair layouts (factory F2): where the before/after PAIRS of a page go (`items.photo: 2`, an `items` layer with `pair: true`). One table like layouts.ts,
 * but each item is TWO photos (half 0 = before, half 1 = after), so the ids differ from the photo layouts. Boxes are POST px of the layer's area.
 * Returns plain layers (photo halves, the split divider, and each item's name + price under or over the pair): the engine draws them like any layers.
 * Layout × frame stay independent except `split`, which is two full-height bleed halves with a 4 px Paper divider at x 540 (feed45) and ignores the frame pick.
 */
import type { FrameId } from '../../creator/contract';
import type { Img } from '../types';
import type { Layer, PBox } from './types';

export type PairOpt = { id: string; name: string; nameHi: string };
const G = 24;
const NM: Record<string, [string, string]> = {
  sweep: ['Sweep split', 'स्वाइप स्प्लिट'],
  diptych: ['Side by side', 'साथ-साथ'],
  topbottom: ['Top and bottom', 'ऊपर-नीचे'],
  split: ['Split', 'स्प्लिट'],
  stacked: ['Stacked prints', 'ऊपर-नीचे प्रिंट'],
  'after-hero': ['After first', 'बाद वाली बड़ी'],
  splits: ['Two splits', 'दो स्प्लिट'],
  columns: ['Two columns', 'दो कॉलम'],
};
const IDS: Record<number, string[]> = { 1: ['sweep', 'diptych', 'topbottom', 'split', 'stacked', 'after-hero'], 2: ['splits', 'columns'] };

/** The pair layouts for `n` pairs on a frame (2 pairs: no full-bleed split). */
export const pairLayoutsFor = (n: number): PairOpt[] => (IDS[n] ?? []).map((id) => ({ id, name: NM[id][0], nameHi: NM[id][1] }));
export const PAIR_COUNTS = [1, 2];
export const isPairLayout = (id: string, n: number) => (IDS[n] ?? []).includes(id);
export const defaultPairLayout = (n: number) => (n === 2 ? 'splits' : 'sweep');
export const pickPairLayout = (sel: Record<number, string> | undefined, n: number) => (sel?.[n] && isPairLayout(sel[n], n) ? sel[n] : defaultPairLayout(n));

const CAP = 150;
/** Pair layouts whose photos fill the whole frame (words sit over them); the others are prints on the paper ground. */
export const pairFills = (id: string) => id === 'sweep' || id === 'split';
/** A Reel's area for the layouts on paper: under the heading, above the app's own buttons. The caption stays clear of the right-hand rail. */
export const PAIR_REEL_AREA: PBox = { x: 72, y: 470, w: 936, h: 944 };
type Pr = { a: PBox; b: PBox; tilt?: [number, number]; over?: boolean; frame?: FrameId };

function plan(id: string, n: number, A: PBox, tall: boolean): { pairs: Pr[]; cap: PBox[]; rule?: PBox } {
  const H = tall ? 1920 : 1350;
  const half = (A.w - G) / 2;
  if (n === 2) {
    const rowH = (A.h - G) / 2;
    if (id === 'columns') {
      const ph = (rowH * 2 + G - CAP - G) / 2;
      const col = (i: number) => ({ b: { x: A.x + i * (half + G), y: A.y, w: half, h: ph }, a: { x: A.x + i * (half + G), y: A.y + ph + G, w: half, h: ph } });
      return { pairs: [col(0), col(1)], cap: [0, 1].map((i) => ({ x: A.x + i * (half + G), y: A.y + 2 * ph + 2 * G, w: half, h: CAP - G })) };
    }
    const ph = rowH - CAP;
    const row = (i: number) => ({ b: { x: A.x, y: A.y + i * (rowH + G), w: half, h: ph }, a: { x: A.x + half + G, y: A.y + i * (rowH + G), w: half, h: ph } });
    return { pairs: [row(0), row(1)], cap: [0, 1].map((i) => ({ x: A.x, y: A.y + i * (rowH + G) + ph + 8, w: A.w, h: CAP - 20 })) };
  }
  const ph = A.h - CAP;
  if (id === 'sweep') {
    // B/A (§9.7): both halves share ONE box (one crop), the engine splits it at the knob (pairSweep.ts); the item's name + price sit under it
    if (tall) {
      // reel: the BEFORE fills the frame (under the safe zones); the name card sits at y 1270 over a bottom shade, the head over a top scrim (pairSweep.ts); both are `pill` text (on a plate)
      const full: PBox = { x: 0, y: 0, w: 1080, h: H };
      return { pairs: [{ b: full, a: full, frame: 'bleed', over: true }], cap: [{ x: 72, y: 1270, w: 808, h: 100 }] };
    }
    const box: PBox = { x: A.x, y: A.y, w: A.w, h: ph };
    return { pairs: [{ b: box, a: box, frame: 'bleed' }], cap: [{ x: A.x, y: A.y + ph + 28, w: A.w, h: 100 }] };
  }
  if (id === 'split') {
    const cap: PBox = tall ? { x: 72, y: 1270, w: 808, h: 100 } : { x: 72, y: H - 260, w: 936, h: 130 };
    return { pairs: [{ b: { x: 0, y: 0, w: 540, h: H }, a: { x: 540, y: 0, w: 540, h: H }, over: true, frame: 'bleed' }], cap: [cap], rule: { x: 538, y: 0, w: 4, h: H } };
  }
  const cap: PBox = { x: A.x, y: A.y + ph + 12, w: tall ? Math.min(A.w, 808) : A.w, h: CAP - 24 };
  if (id === 'stacked') {
    const w = 640;
    const h = Math.round(ph * 0.58);
    return { pairs: [{ b: { x: A.x, y: A.y + 20, w, h }, a: { x: A.x + A.w - w, y: A.y + ph - h - 10, w, h }, tilt: [-2, 1.5] }], cap: [cap] };
  }
  if (id === 'topbottom') {
    const h = (ph - G) / 2;
    return { pairs: [{ b: { x: A.x, y: A.y, w: A.w, h }, a: { x: A.x, y: A.y + h + G, w: A.w, h } }], cap: [cap] };
  }
  if (id === 'after-hero') {
    const s = { x: A.x + 24, y: A.y + 24, w: 280, h: 350 };
    return { pairs: [{ a: { x: A.x, y: A.y, w: A.w, h: ph }, b: s }], cap: [cap] };
  }
  return { pairs: [{ b: { x: A.x, y: A.y, w: half, h: ph }, a: { x: A.x + half + G, y: A.y, w: half, h: ph } }], cap: [cap] };
}

/** The layers of pair layout `id` for `n` pairs: photos (half 0 before, 1 after), the divider of `split`, and each item's name + price. */
export function pairLayersOf(id: string, n: number, A: PBox, tall: boolean, frame?: FrameId): Layer[] {
  const p = plan(isPairLayout(id, n) ? id : defaultPairLayout(n), n, A, tall);
  const out: Layer[] = [];
  p.pairs.forEach((pr, i) => {
    const fr = pr.frame ?? frame;
    const two: Layer[] = [];
    ([pr.b, pr.a] as PBox[]).forEach((box, h) => {
      const half = (h === 0 ? 0 : 1) as 0 | 1;
      const t = pr.tilt?.[h];
      // the shade spans the frame: on `split` the second half draws it once for both
      two.push({ k: 'photo', box, of: 'item', index: i, half, zoom: 1.06, ...(pr.over && (id === 'sweep' || h === 1) ? { shade: 'bottom' as const } : {}), ...(fr ? { frames: [fr] } : {}), ...(t ? { tilt: t } : {}) });
    });
    // the small BEFORE print lies on the big AFTER
    out.push(...(id === 'after-hero' ? two.reverse() : two));
  });
  // the shared words BEFORE / AFTER sit as pills on the corner of each half (F3); empty = nothing drawn
  p.pairs.forEach((pr, i) => ([pr.b, pr.a] as PBox[]).forEach((box, h) => {
    // sweep: BEFORE is the left half, AFTER the right one (revealed from the right edge); labels sit on the corners of their half
    const sw = pr.b === pr.a;
    const left = h === 0 || (!sw && id !== 'after-hero');
    const low = tall && pr.over; // full-frame photos on a Reel: the labels sit just above the name, clear of the app's own bars
    out.push({ k: 'sticker', field: h === 0 ? 'before' : 'after', shape: 'pill', at: { x: left ? box.x + 40 : sw && tall ? 880 : box.x + box.w - 40, y: low ? 1196 : box.y + 40, ...(left ? {} : { anchor: 'right' as const }) }, h: 52, solid: true, ...(i === 0 && h === 1 && !sw && n === 1 ? { loud: true } : {}) });
  }));
  if (p.rule) out.push({ k: 'shape', shape: 'vrule', box: p.rule, col: 'paper' });
  p.pairs.forEach((pr, i) => {
    const c = p.cap[i];
    out.push({ k: 'text', field: 'name', of: 'item', item: i, role: 'display', box: { ...c, w: c.w - 200 }, fit: { max: n === 2 ? 48 : id === 'sweep' ? 72 : 64, min: 26, lines: 1 }, ...(pr.over ? { col: 'paper' as const, pill: true } : {}) });
    out.push({ k: 'sticker', field: 'price', of: 'item', item: i, shape: 'price', at: { x: c.x + c.w, y: c.y + 8, anchor: 'right' }, h: 56, solid: true });
  });
  return out;
}

/** The area both photos of pair `i` cover together. */
function areaOf(layers: Layer[], i: number): PBox {
  const [a, b] = layers.filter((o): o is Extract<Layer, { k: 'photo' }> => o.k === 'photo' && o.index === i).map((o) => o.box as PBox);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/**
 * A pair with only one of its two photos in a saved file: that photo stands alone in the pair's whole area with its own label, never beside a
 * blurred stand-in. The editor keeps the grey "+" box, so nothing changes there. Returns `layers` itself when every pair is whole.
 */
export function soloPairs(layers: Layer[], items: { photo?: Img; photo2?: Img }[]): Layer[] {
  // the half that is missing, per item
  const gone = items.map((it) => (it.photo?.fill === it.photo2?.fill ? -1 : it.photo?.fill ? 0 : 1));
  if (gone.every((h) => h < 0)) return layers;
  let label = -1;
  return layers.flatMap((l): Layer[] => {
    if (l.k === 'photo' && l.half !== undefined && gone[l.index ?? 0] >= 0) {
      if (l.half === gone[l.index ?? 0]) return [];
      const shade = layers.some((o) => o.k === 'photo' && o.index === l.index && o.shade) ? ('bottom' as const) : undefined;
      return [{ ...l, shade, tilt: undefined, box: areaOf(layers, l.index ?? 0) }];
    }
    // the labels come in pairs, item by item: before, after
    if (l.k === 'sticker' && (l.field === 'before' || l.field === 'after')) {
      const i = ++label >> 1;
      const half = l.field === 'before' ? 0 : 1;
      if (gone[i] < 0) return [l];
      if (gone[i] === half) return [];
      // the label moves to the grown photo's own corner; on a full-frame Reel it stays on its low row, clear of the app's bars
      const u = areaOf(layers, i);
      const own = layers.find((o): o is Extract<Layer, { k: 'photo' }> => o.k === 'photo' && o.index === i && o.half === half)!.box as PBox;
      const low = l.at.y > own.y + 40;
      return [{ ...l, at: half === 0 ? { ...l.at, x: u.x + 40, y: low ? l.at.y : u.y + 40 } : { ...l.at, x: low ? 880 : u.x + u.w - 40, y: low ? l.at.y : u.y + 40, anchor: 'right' as const } }];
    }
    if (l.k === 'shape' && l.shape === 'vrule') return [];
    return [l];
  });
}
