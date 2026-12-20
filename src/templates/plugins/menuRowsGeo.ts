/** Price list geometry (S2b): pure maths in post px at 1080 wide, ported from pricesLayout.ts (design/business-templates @ 4f8ec81 TPL.prices). */
export type BandSize = 'S' | 'M' | 'L';
export type Geo = { story: boolean; hi: boolean };
/** A row's type never sets below this (px); the photo band gives way first. */
export const MIN_ROW_PX = 30;

export const bandH = (story: boolean, z: BandSize) => (z === 'S' ? 0 : story ? { M: 360, L: 500 }[z] : { M: 300, L: 410 }[z]);
export const mastPx = (story: boolean, z: BandSize) => (z === 'S' || story ? 96 : 84);

/** Row type size and pitch for a frame with `nRows` rows (`nSubs` with a second line, `nSec` headings) under a band of size `z`. */
export function rowMetrics(g: Geo, z: BandSize, nRows: number, nSubs: number, nSec: number, scale = 1) {
  const lh = g.hi ? 1.22 : 0.95;
  const band = z === 'S' ? 84 : bandH(g.story, z) + (g.story ? 50 : 44);
  const top = (g.story ? 270 : 72) + band + mastPx(g.story, z) * lh + 108;
  const headH = g.hi ? 72 : 66;
  const avail = (g.story ? 1440 : 1222) - top - nSec * headH;
  const pitch = Math.min(g.story ? 92 : 84, Math.floor(avail / (nRows + nSubs * 0.5)));
  const fs = Math.min(Math.round((g.story ? 44 : 40) * scale), Math.round(pitch * (g.hi ? 0.5 : 0.56)));
  return { fs, pitch, headH, top };
}

/** A Status frame's rows set at least this large (px): D-A4 pages a long list into more frames rather than squeeze it, and a photo band gives way before it. */
export const STORY_ROW_PX = { en: 36, hi: 40 };
/** The band actually drawn: the one asked for, stepped down (L → M → none) until the fullest frame's rows set at the floor (30 px; on a Status 36 / 40) or more. */
export function bandFor(g: Geo, asked: BandSize, full: { rows: number; subs: number; heads: number }, scale = 1): BandSize {
  const order: BandSize[] = ['S', 'M', 'L'];
  let z = asked;
  const floor = g.story ? STORY_ROW_PX[g.hi ? 'hi' : 'en'] : MIN_ROW_PX;
  while (z !== 'S' && rowMetrics(g, z, full.rows, full.subs, full.heads, scale).fs < floor) z = order[order.indexOf(z) - 1];
  return z;
}

/** ₹ amounts the way a menu sets them: digits get Indian grouping, anything else (450 / box) is kept as typed. */
const INR = new Intl.NumberFormat('en-IN');
export function priceText(raw: string): { sym: boolean; v: string } {
  const s = raw.replace(/^\s*(₹|rs\.?|inr)\s*/i, '').trim();
  if (/^\d+$/.test(s)) return { sym: true, v: INR.format(Number(s)) };
  if (/^[\d,]+$/.test(s)) return { sym: true, v: s };
  return { sym: /^\d/.test(s), v: s };
}

/** Type floor of a price list frame (px): 4:5 30; Status 36 (Latin) / 40 (Devanagari: matras need the room). Frames are paged so the rows set at this size or more. */
const PAGE_FS = { en: 30, hi: 30 };
const pageFs = (story: boolean, hi: boolean) => (story ? STORY_ROW_PX[hi ? 'hi' : 'en'] : PAGE_FS[hi ? 'hi' : 'en']);
/** Do these rows (name | price | note words, a name with no price = heading) set on ONE frame without the photo band, at the floor size or more? Blank items weigh nothing. */
export function menuFits(t: Record<string, string>, ids: string[], story: boolean, hiKit = false): boolean {
  let rows = 0, subs = 0, heads = 0, hi = hiKit;
  for (const id of ids) {
    const n = (t[`${id}.name`] ?? '').trim(), p = (t[`${id}.price`] ?? '').trim();
    if (!n && !p) continue;
    if (/[\u0900-\u097F]/.test(n)) hi = true;
    if (!p) heads++;
    else {
      rows++;
      if ((t[`${id}.note`] ?? '').trim()) subs++;
    }
  }
  return rowMetrics({ story, hi }, 'S', rows, subs, heads).fs >= pageFs(story, hi);
}
