/**
 * Creator Price list: pure layout maths (no canvas), so qa/creator-b2.mjs can test it on its own.
 * Port of `_renderer/templates2.js` TPL.prices (design/business-templates @ 4f8ec81), all numbers in export px at 1080 wide.
 * AC-B1: overflow → extra frames (Status 8 rows a frame; a 4:5 post as many as set at ≥ 30 px text-only), the photo band steps down when the rows would set under 30 px.
 */

export type PriceRow = { name: string; price: string; sub?: string };
export type PriceSection = { head: string; rows: PriceRow[] };
export type BandSize = 'S' | 'M' | 'L';
export type PricesFmt = 'feed45' | 'status916';

export const ROWS_PER_FRAME = 8;
/** A row's type never sets below this (px at 1080 wide); the band gives way first. */
export const MIN_ROW_PX = 30;

/** One frame's sections: the rows of one slice of the list, a section that continues from the frame before is marked `cont`. */
export type PriceFrame = { sections: (PriceSection & { cont: boolean })[]; rows: number };

/**
 * Splits the list into frames of at most `ROWS_PER_FRAME` rows. The rows are spread evenly over `ceil(n / 8)` frames (12 rows = 6 + 6, not 8 + 4)
 * and a frame breaks at a section boundary when one is within a row of the even split, so a section is kept whole where it can be.
 */
export function paginate(sections: PriceSection[], per = ROWS_PER_FRAME): PriceFrame[] {
  const flat: { s: number; r: PriceRow }[] = [];
  sections.forEach((s, si) => s.rows.forEach((r) => flat.push({ s: si, r })));
  const n = flat.length;
  if (n === 0) return [{ sections: [], rows: 0 }];
  const frames = Math.ceil(n / per);
  // Cut points: the even split, nudged to a section boundary within 1 row when that does not push a frame past `per`.
  // The even split puts the extra rows on the first frames (17 = 6 + 6 + 5); a cut is nudged to a section edge within one row when that keeps every frame ≤ `per`.
  const base = Math.floor(n / frames);
  const extra = n % frames;
  const cuts: number[] = [0];
  for (let k = 1; k < frames; k++) {
    let c = k * base + Math.min(k, extra);
    for (const d of [0, -1, 1]) {
      const cand = c + d;
      if (cand > cuts[k - 1] && cand < n && flat[cand].s !== flat[cand - 1].s) {
        c = cand;
        break;
      }
    }
    c = Math.min(c, cuts[k - 1] + per);
    c = Math.max(c, n - per * (frames - k));
    cuts.push(c);
  }
  cuts.push(n);
  const out: PriceFrame[] = [];
  for (let k = 0; k < frames; k++) {
    const slice = flat.slice(cuts[k], cuts[k + 1]);
    const secs: PriceFrame['sections'] = [];
    let lastS = -1;
    for (const { s, r } of slice) {
      if (s === lastS) secs[secs.length - 1].rows.push(r);
      else secs.push({ head: sections[s].head, rows: [r], cont: !secs.length && cuts[k] > 0 && flat[cuts[k] - 1].s === s });
      lastS = s;
    }
    out.push({ sections: secs, rows: slice.length });
  }
  return out;
}

/**
 * Rows a frame may hold: a Status frame 8; a 4:5 post as many as still set at ≥ 30 px with no photo band (owner: the 12-item menu is ONE text-only frame, a list splits
 * only when it cannot be). `heads` = section headings in the list (each takes a row of room).
 */
export function rowsPerFrame(g: PricesGeo, heads = 0): number {
  if (g.fmt === 'status916') return ROWS_PER_FRAME;
  let n = 1;
  while (n < 36 && rowMetrics(g, 'S', n + 1, 0, heads).fs >= MIN_ROW_PX) n++;
  return n;
}

/** The frames of a list in a format: sections kept whole where they can be, at most `rowsPerFrame` rows each. */
export const framesFor = (sections: PriceSection[], g: PricesGeo): PriceFrame[] =>
  paginate(sections, rowsPerFrame(g, sections.filter((s) => s.head).length));

/** Geometry that depends on the frame's format and the Hindi line height (devanagari sets taller). */
export type PricesGeo = {
  fmt: PricesFmt;
  /** Hindi: taller masthead line, bigger heading type. */
  hi: boolean;
};

export const bandH = (fmt: PricesFmt, z: BandSize) => (z === 'S' ? 0 : fmt === 'status916' ? { M: 360, L: 500 }[z] : { M: 300, L: 410 }[z]);

/** Masthead (the shop's name) size: 96, or 84 on a 4:5 post that has a band. */
export const mastPx = (fmt: PricesFmt, z: BandSize) => (z === 'S' || fmt === 'status916' ? 96 : 84);

/**
 * Row type size and pitch for a frame with `nRows` rows (`nSubs` of them with a second line) and `nSec` section headings under a band of size `z`.
 * Mirrors the mockup's `fsFor`: the masthead block above the rows is `top`, the rows get what is left down to the note / CTA line.
 */
export function rowMetrics(g: PricesGeo, z: BandSize, nRows: number, nSubs: number, nSec: number) {
  const story = g.fmt === 'status916';
  const lh = g.hi ? 1.22 : 0.95;
  const band = z === 'S' ? 84 : bandH(g.fmt, z) + (story ? 50 : 44);
  const mast = mastPx(g.fmt, z) * lh;
  const top = (story ? 270 : 72) + band + mast + 108;
  const headH = g.hi ? 72 : 66;
  const avail = (story ? 1440 : 1222) - top - nSec * headH;
  const pitch = Math.min(story ? 92 : 84, Math.floor(avail / (nRows + nSubs * 0.5)));
  const fs = Math.min(story ? 44 : 40, Math.round(pitch * (g.hi ? 0.5 : 0.56)));
  return { fs, pitch, headH, top };
}

/**
 * The band size actually used: the one asked for, stepped down (L → M → none) until the rows set at 30 px or more. 'S' means no band.
 * One size per post, so the fullest frame decides.
 */
export function bandFor(g: PricesGeo, asked: BandSize, frames: PriceFrame[]): BandSize {
  const order: BandSize[] = ['S', 'M', 'L'];
  let z = asked;
  const fits = (s: BandSize) =>
    frames.every((f) => {
      const subs = f.sections.reduce((a, s2) => a + s2.rows.filter((r) => r.sub).length, 0);
      return rowMetrics(g, s, f.rows, subs, f.sections.filter((x) => x.head).length).fs >= MIN_ROW_PX;
    });
  while (z !== 'S' && !fits(z)) z = order[order.indexOf(z) - 1];
  return z;
}
