/**
 * Which words of an Offer / Price list can be too long, and how they are fitted (B2's half of AC-B4). Builder B1's `wordsMeter(d, key)` calls
 * `fitOf(tplId, key, text, kit)` for a template it does not own: the answer is the same fit the post draws with, so the meter never disagrees
 * with the picture. `null` = this word is not fitted (a number, or not a word of this template).
 */
import type { Kit } from '../../creator/contract';
import { fit } from './b2glue';
import { offerRow, endsOnKicker, type OfferFmt, type OfferSize } from './offerLayout';
import { copyOf, isHindi } from './offerCopy';
import type { FitState } from '../../creator/fit';

export type WordFit = { state: FitState; size: number; start: number; min: number };

let cv: CanvasRenderingContext2D | null = null;
const g = () => (cv ??= document.createElement('canvas').getContext('2d')!);

const OFFER_FMT: Record<string, OfferFmt> = { 'cr-offer': 'status916', 'cr-offer-reel916': 'reel916', 'cr-offer-feed45': 'feed45' };

export function fitOf(tplId: string, key: string, text: string, kit: Kit, size: OfferSize = 'M'): WordFit | null {
  const fmt = OFFER_FMT[tplId];
  const hi = isHindi(kit);
  const ctx = g();
  if (!fmt || !text.trim()) return null;
  const story = fmt !== 'feed45';
  const Lo = offerRow(fmt, size);
  const ins = story ? 48 : 40;
  if (key === 'title') {
    const start = story ? (hi ? 62 : 70) : hi ? 54 : 60;
    const min = Lo.tl === 1 ? 40 : 48;
    const r = fit(ctx, text, fmt === 'reel916' ? 690 : 780, { lines: Lo.tl, size: start, min, role: 'disp', hi });
    return { state: r.state, size: r.size, start, min };
  }
  if (key === 'kicker' || key === 'ends') {
    const c = copyOf(kit);
    // the kicker line carries the end date too (unless it has its own line, or the ticket stub carries it)
    const joined = key === 'kicker' ? text : endsOnKicker(Lo, 'circle') ? `${c.kicker} · ${text}` : null;
    if (joined === null) return null;
    const start = hi ? 30 : 26;
    const r = fit(ctx, key === 'ends' && endsOnKicker(Lo, 'circle') ? joined : text, 1080 - 2 * ins - 64, { lines: 1, size: start, min: 26, role: 'lab', hi });
    return { state: r.state, size: r.size, start, min: 26 };
  }
  return null;
}
