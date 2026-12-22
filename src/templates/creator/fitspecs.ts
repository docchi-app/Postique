/**
 * Where a word of a Creator post has to fit: ONE table that the templates (to draw) and the Words fit meter (to say Fits / Smaller text / Too long)
 * both read, so the meter can never disagree with the post. Boxes are in 1080-wide post px, like the mockups' `data-fit` attributes.
 * Slice B owns newin + restock; B2 adds its keys for offer + prices below (one line each).
 */
import { breakLines, fitText, type FitOpts, type FitResult } from '../../creator/fit';
import type { Fmt, JobId, Look } from '../../creator/contract';
import { signatureGap } from '../../creator/signature';
import { face, isHi, LEAD } from './paint';
import { offerMaker, pricesMaker } from '../plugins/fitspecs-b2';

export type FitSpec = {
  box: { w: number; h?: number };
  opts: Omit<FitOpts, 'font'> & { font: (px: number) => string };
  /** The post sets this word in capitals (the Price list's heading line): measure it that way. */
  upper?: true;
};

/** hi = the kit speaks Hindi (the mockups' `L(S)`: Hindi uses its own, smaller sizes); `text` picks the font by script. */
export type SpecArgs = { fmt: Fmt; look: Look; hi: boolean; text: string; /** The kit's name: the header row (wordmark + kicker) is one fit box. */ kitName?: string };
type Maker = (key: string, a: SpecArgs) => FitSpec | null;

const disp = (a: SpecArgs) => (px: number) => face('disp', px, isHi(a.text));
const lead = (a: SpecArgs, role: 'disp' | 'body' | 'num' = 'disp') => LEAD[role](isHi(a.text));

/** The header row of a post: the wordmark at the left and the kicker at the right are ONE box of 936 px (Design DA M3). */
const ROW_W = 936;
const GAP = 24;
const LABEL_MIN = 180;
let hctx: CanvasRenderingContext2D | null = null;
export function headerRow(name: string, status: boolean): { px: number; w: number; labelW: number } {
  const ctx = (hctx ??= document.createElement('canvas').getContext('2d')!);
  const hiN = isHi(name);
  const base = status ? 44 : 36;
  const markW = name.trim() ? base + signatureGap(base) : 0; // the signature mark the wordmark draws before the name
  let px = hiN ? base * 1.05 : base * 1.15;
  ctx.font = face('disp', px, hiN);
  // the wordmark steps down (floor 26) before the kicker is squeezed under LABEL_MIN
  while (px > 26 && ctx.measureText(name).width + markW > ROW_W - GAP - LABEL_MIN) {
    px -= 2;
    ctx.font = face('disp', px, hiN);
  }
  const w = ctx.measureText(name).width;
  return { px, w: w + markW, labelW: ROW_W - GAP - w - markW };
}

const newin: Maker = (key, a) => {
  const status = a.fmt === 'status916';
  if (key === 'label') {
    const hr = headerRow(a.kitName ?? '', status);
    const size = a.hi ? (status ? 30 : 28) : 26;
    return { box: { w: hr.labelW }, upper: true, opts: { lines: 1, size, min: 26, lh: LEAD.lab(isHi(a.text)), spacing: isHi(a.text) ? 0 : 0.12, font: (px) => face('lab', px, isHi(a.text)) } };
  }
  if (key === 'ot') return { box: { w: ROW_W }, opts: { lines: 2, size: a.hi ? 92 : 104, min: 60, maxH: 210, lh: lead(a), font: disp(a) } };
  if (key === 'o1' || key === 'o2' || key === 'o3') return { box: { w: 780 }, opts: { lines: 1, size: 44, min: 30, lh: 1.3, font: (px) => face('body', px, isHi(a.text), 600) } };
  if (key === 'o1s' || key === 'o2s' || key === 'o3s') return { box: { w: 780 }, opts: { lines: 1, size: 34, min: 26, lh: 1.3, font: (px) => face('body', px, isHi(a.text), 500) } };
  if (key === 'name')
    return {
      box: { w: status ? (a.hi ? 660 : 640) : a.hi ? 640 : 650 },
      opts: status
        ? { lines: 3, size: a.hi ? 104 : 124, min: a.hi ? 64 : 76, maxH: 300, lh: lead(a), font: disp(a) }
        : { lines: 3, size: a.hi ? 104 : 128, min: a.hi ? 60 : 72, maxH: a.hi ? 268 : 258, lh: lead(a), font: disp(a) },
    };
  if (key === 'd1' || key === 'd2' || key === 'd3') return { box: { w: 820 }, opts: { lines: 3, size: a.hi ? 50 : 58, min: 38, maxH: 144, lh: a.hi ? 1.25 : 1.02, font: disp(a) } };
  if (key === 'price') return { box: { w: 204 }, opts: { lines: 1, size: status ? 36 : 33, min: 26, lh: 1, font: (px) => face('num', px, false) } };
  return null;
};

const restock: Maker = (key, a) => {
  const status = a.fmt === 'status916';
  if (key === 'sub')
    return { box: { w: status ? 900 : 936 }, opts: { lines: 2, size: status ? (a.hi ? 76 : 88) : a.hi ? 66 : 76, min: 56, lh: lead(a), font: disp(a) } };
  if (key === 'word') {
    const D = status ? 360 : 300;
    return a.hi
      ? { box: { w: D * 0.58 }, opts: { lines: 2, size: status ? 50 : 42, min: 30, lh: 1.15, font: (px) => face('body', px, true, 700) } }
      : { box: { w: D * 0.6 }, opts: { lines: 1, size: a.text.length > 4 ? (status ? 76 : 62) : status ? 92 : 76, min: 40, lh: 0.9, font: disp(a) } };
  }
  if (key === 'name') return { box: { w: 560 }, opts: { lines: 1, size: status ? 38 : 36, min: 26, lh: lead(a, 'body'), font: (px) => face('body', px, isHi(a.text), 600) } };
  if (key === 'price') return { box: { w: 204 }, opts: { lines: 1, size: 33, min: 26, lh: 1, font: (px) => face('num', px, false) } };
  return null;
};

const MAKERS: Partial<Record<JobId, Maker>> = { 'cr-newin': newin, 'cr-restock': restock, 'cr-offer': offerMaker, 'cr-prices': pricesMaker };

export const fitSpec = (job: JobId, key: string, a: SpecArgs): FitSpec | null => MAKERS[job]?.(key, a) ?? null;


export type Fitted = { /** What the post draws: the text, or (too long) the longest run of whole words that fits: "the post keeps the last text that fit". */ text: string; res: FitResult; /** Words left out. */ over: number };

/** Fits `text` into `spec`; when it cannot, cuts back to the longest whole-word prefix that does. */
export function fitWord(ctx: CanvasRenderingContext2D, text: string, spec: FitSpec): Fitted {
  const up = (t: string) => (spec.upper ? t.toUpperCase() : t);
  const res = fitText(ctx, up(text), spec.box, spec.opts);
  if (res.state !== 'long') return { text, res: balance(ctx, text, spec, res), over: 0 };
  const words = text.split(/\s+/).filter(Boolean);
  // the longest whole-word prefix that fits (fit is monotonic in length): a binary search, not one fitText per word
  let lo = 0;
  let hi = words.length - 1;
  let best: { n: number; r: FitResult } | null = null;
  while (lo < hi) {
    const n = Math.ceil((lo + hi) / 2);
    const r = fitText(ctx, up(words.slice(0, n).join(' ')), spec.box, spec.opts);
    if (r.state !== 'long') (best = { n, r }), (lo = n);
    else hi = n - 1;
  }
  if (!best && words.length > 1) {
    const r = fitText(ctx, up(words[0]), spec.box, spec.opts);
    if (r.state !== 'long') best = { n: 1, r };
  }
  if (best) {
    const t = words.slice(0, best.n).join(' ').replace(/[\s·•,;:|\-–—]+$/, ''); // no dangling separator where the text was cut
    return { text: t, res: balance(ctx, t, spec, best.r), over: words.length - best.n };
  }
  // not even one word fits at the floor (a single very long word): draw it at the floor and let the meter say Too long
  return { text, res, over: Math.max(1, words.length) };
}

/** CSS `text-wrap: balance` (the mockups' headings): the same number of lines, as even as the words allow. */
function balance(ctx: CanvasRenderingContext2D, text: string, spec: FitSpec, res: FitResult): FitResult {
  const n = res.lines.length;
  if (n < 2 || text.includes('\n')) return res;
  ctx.font = spec.opts.font(res.size);
  let lo = 0;
  let hi = spec.box.w;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const b = breakLines(ctx, spec.upper ? text.toUpperCase() : text, mid);
    if (!b.wide && b.lines.length <= n) hi = mid;
    else lo = mid;
  }
  const b = breakLines(ctx, spec.upper ? text.toUpperCase() : text, hi);
  return b.lines.length === n ? { ...res, lines: b.lines } : res;
}
