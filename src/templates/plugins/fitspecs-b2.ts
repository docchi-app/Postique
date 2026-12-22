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

/** The label face: the font plus the letter spacing (em; Devanagari never gets any) that `fitText` applies while measuring. */
const labOpts = (hi: boolean, size: number, w: number): FitSpec => ({ box: { w }, upper: true, opts: { lines: 1, size, min: 26, lh: LH('lab', hi), spacing: hi ? 0 : 0.12, font: (px) => fontOf('lab', px, hi) } });

export function offerMaker(key: string, a: SpecArgs): FitSpec | null {
  const fmt = OFMT[a.fmt];
  if (!fmt) return null;
  const Lo = offerRow(fmt, a.look.size);
  const story = fmt !== 'feed45';
  const hi = a.hi;
  const lineW = SIZE[fmt].w - 2 * (story ? 48 : 40) - 64;
  const joined = endsOnKicker(Lo, a.look.frame);
  if (key === 'title')
    return { box: { w: fmt === 'reel916' ? 690 : 780 }, opts: { lines: Lo.tl, size: story ? (hi ? 62 : 70) : hi ? 54 : 60, min: Lo.tl === 1 ? 40 : 48, lh: LH('disp', hi), font: (px) => fontOf('disp', px, hi), balance: true } };
  if (key === 'kicker') return labOpts(hi, hi ? 30 : 26, joined ? 420 : lineW);
  if (key === 'ends') {
    const ticket = a.look.frame === 'ticket';
    if (Lo.ends && !ticket) return { box: { w: lineW }, opts: { lines: 1, size: hi ? 36 : 34, min: 26, lh: LH('body', hi), font: (px) => fontOf('body', px, hi) } };
    return labOpts(hi, ticket ? (hi ? 32 : 28) : hi ? 30 : 26, ticket ? Lo.d - 120 : 500);
  }
  return null;
}

/** The Price list's one fitted word: the heading line under the masthead ("Menu · December"), one line of letter-spaced capitals. */
export function pricesMaker(key: string, a: SpecArgs): FitSpec | null {
  if (key !== 'label') return null;
  return labOpts(a.hi, a.hi ? 30 : 26, 936);
}

export type Fitted = { text: string; res: FitResult };

/**
 * Fits `text` into a spec; when it cannot, cuts back to the longest run of whole words that does ("the post keeps the last text that fit").
 * A shorter run always fits at least as well, so the cut is found by bisection (a few `fitText` runs, not one per word).
 */
export function fitSpecText(ctx: CanvasRenderingContext2D, text: string, spec: FitSpec): Fitted {
  const run = (s: string) => fitText(ctx, spec.upper ? s.toUpperCase() : s, spec.box, spec.opts);
  const res = run(text);
  if (res.state !== 'long') return { text, res };
  const words = text.split(/\s+/).filter(Boolean);
  let lo = 0; // words known to fit (0 = none)
  let hi = words.length - 1; // most that could
  let best: Fitted = { text, res };
  while (lo < hi) {
    const n = Math.ceil((lo + hi) / 2);
    const t = words.slice(0, n).join(' ');
    const r = run(t);
    if (r.state !== 'long') {
      lo = n;
      best = { text: t, res: r };
    } else hi = n - 1;
  }
  return best;
}
