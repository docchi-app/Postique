/**
 * Where the words of an Offer have to fit: ONE table that the template (to draw) and the Words fit meter (to say Fits / Smaller text / Too long) both read.
 * Same shape as slice B1's `fitspecs.ts` (`FitSpec`, `SpecArgs`), so the one-line wiring there is `'cr-offer': offerMaker`.
 * Boxes are in 1080-wide post px, from the mockups' `data-fit` attributes (templates2.js TPL.offer).
 * `upper`: the post sets this word in capitals with letter spacing, so the meter must measure the capitals (the font callback sets the spacing).
 * The Price list has no fitted Words (its rows come from the kit's price list and step down / shorten on their own, see pricesDraw.ts).
 */
import type { Fmt, Look } from '../../creator/contract';
import { fitText, type FitOpts, type FitResult } from '../../creator/fit';
import { fontOf, LH } from './b2draw';
import { endsOnKicker, offerRow, SIZE, type OfferFmt } from './offerLayout';

export type SpecArgs = { fmt: Fmt; look: Look; hi: boolean; text: string };
export type FitSpec = { box: { w: number; h?: number }; opts: FitOpts; upper?: true };

const OFMT: Partial<Record<Fmt, OfferFmt>> = { feed45: 'feed45', status916: 'status916', reel916: 'reel916', story916: 'status916' };

/** Letter-spaced capitals: the font callback also sets the canvas' spacing, so `fitText` measures what the post draws. */
const labFont = (g: () => CanvasRenderingContext2D | null, hi: boolean, spacing: number) => (px: number) => {
  const ctx = g();
  if (ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = hi ? '0px' : `${spacing * px}px`;
  return fontOf('lab', px, hi);
};

let cur: CanvasRenderingContext2D | null = null;

export function offerMaker(key: string, a: SpecArgs): FitSpec | null {
  const fmt = OFMT[a.fmt];
  if (!fmt) return null;
  const Lo = offerRow(fmt, a.look.size);
  const story = fmt !== 'feed45';
  const hi = a.hi;
  const lineW = SIZE[fmt].w - 2 * (story ? 48 : 40) - 64;
  const joined = endsOnKicker(Lo, a.look.frame === 'ticket' ? 'ticket' : 'circle');
  if (key === 'title')
    return { box: { w: fmt === 'reel916' ? 690 : 780 }, opts: { lines: Lo.tl, size: story ? (hi ? 62 : 70) : hi ? 54 : 60, min: Lo.tl === 1 ? 40 : 48, lh: LH('disp', hi), font: (px) => fontOf('disp', px, hi) } };
  if (key === 'kicker') return { box: { w: joined ? 420 : lineW }, upper: true, opts: { lines: 1, size: hi ? 30 : 26, min: 26, lh: LH('lab', hi), font: labFont(() => cur, hi, 0.12) } };
  if (key === 'ends') {
    if (Lo.ends && a.look.frame !== 'ticket') return { box: { w: lineW }, opts: { lines: 1, size: hi ? 36 : 34, min: 26, lh: LH('body', hi), font: (px) => fontOf('body', px, hi) } };
    return { box: { w: a.look.frame === 'ticket' ? Lo.d - 120 : 500 }, upper: true, opts: { lines: 1, size: a.look.frame === 'ticket' ? (hi ? 32 : 28) : hi ? 30 : 26, min: 26, lh: LH('lab', hi), font: labFont(() => cur, hi, 0.12) } };
  }
  return null;
}

/** The Price list's one fitted word: the heading line under the masthead ("Menu · December"), one line of letter-spaced capitals. */
export function pricesMaker(key: string, a: SpecArgs): FitSpec | null {
  if (key !== 'label') return null;
  return { box: { w: 936 }, upper: true, opts: { lines: 1, size: a.hi ? 30 : 26, min: 26, lh: LH('lab', a.hi), font: labFont(() => cur, a.hi, 0.12) } };
}

export type Fitted = { text: string; res: FitResult; over: number };

/** Fits `text` into a spec; when it cannot, cuts back to the longest run of whole words that does ("the post keeps the last text that fit"). */
export function fitSpecText(ctx: CanvasRenderingContext2D, text: string, spec: FitSpec): Fitted {
  cur = ctx;
  const saved = ctx.font;
  const up = (s: string) => (spec.upper ? s.toUpperCase() : s);
  const run = (s: string) => fitText(ctx, up(s), spec.box, spec.opts);
  try {
    const res = run(text);
    if (res.state !== 'long') return { text, res, over: 0 };
    const words = text.split(/\s+/).filter(Boolean);
    for (let n = words.length - 1; n >= 1; n--) {
      const t = words.slice(0, n).join(' ');
      const r = run(t);
      if (r.state !== 'long') return { text: t, res: r, over: words.length - n };
    }
    return { text, res, over: Math.max(1, words.length) };
  } finally {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = '0px';
    ctx.font = saved;
    cur = null;
  }
}
