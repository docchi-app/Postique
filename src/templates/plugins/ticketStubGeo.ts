/** Offer geometry (S2b): pure numbers in post px at 1080 wide, ported from offerLayout.ts (design/business-templates @ 4f8ec81 OFFER_L). */
import type { FrameId } from '../../creator/contract';

export type OfferFmt = 'feed45' | 'status916' | 'reel916';
export type OSize = 'S' | 'M' | 'L';
type Box = { x: number; y: number; w: number; h: number };
/** The Reel's drop lands on this beat (bar 2). */
export const DROP_BEAT = 4;
/** y of: wordmark, kicker, number (top) and its size, circle frame top, frame diameter, title, end-date line (0 = joins the kicker), CTA pill; title lines. */
type Row = { wm: number; kick: number; num: number; numS: number; cir: number; d: number; title: number; ends: number; cta: number; tl: number };
const T: Record<OfferFmt, Record<OSize, Row>> = {
  status916: {
    S: { wm: 262, kick: 338, num: 400, numS: 400, cir: 730, d: 570, title: 1346, ends: 1490, cta: 1560, tl: 2 },
    M: { wm: 250, kick: 322, num: 356, numS: 340, cir: 622, d: 740, title: 1384, ends: 0, cta: 1572, tl: 2 },
    L: { wm: 250, kick: 322, num: 384, numS: 260, cir: 574, d: 900, title: 1494, ends: 0, cta: 1572, tl: 1 },
  },
  reel916: {
    S: { wm: 236, kick: 312, num: 372, numS: 380, cir: 690, d: 530, title: 1250, ends: 0, cta: 1392, tl: 2 },
    M: { wm: 236, kick: 308, num: 340, numS: 320, cir: 590, d: 680, title: 1290, ends: 0, cta: 1384, tl: 1 },
    L: { wm: 236, kick: 308, num: 368, numS: 250, cir: 556, d: 740, title: 1310, ends: 0, cta: 1400, tl: 1 },
  },
  feed45: {
    S: { wm: 84, kick: 146, num: 214, numS: 260, cir: 462, d: 420, title: 940, ends: 1100, cta: 1168, tl: 2 },
    M: { wm: 76, kick: 136, num: 184, numS: 240, cir: 366, d: 590, title: 984, ends: 0, cta: 1180, tl: 2 },
    L: { wm: 72, kick: 130, num: 170, numS: 210, cir: 326, d: 760, title: 1112, ends: 0, cta: 1200, tl: 1 },
  },
};
export const offerRow = (fmt: OfferFmt, size: OSize): Row => T[fmt][size];
export const WIDTH = 1080;
export const heightOf = (fmt: OfferFmt) => (fmt === 'feed45' ? 1350 : 1920);
/** The Reels caption line: nothing below it is read. */
export const REEL_CAPTION_Y = 1482;

/** Where the photo frame goes: circles are a square under the number; ticket and stamp are a card that starts just under the number's glyphs. */
export function frameBox(fmt: OfferFmt, size: OSize, frame: FrameId): Box {
  const L = offerRow(fmt, size);
  const cx = WIDTH / 2;
  const glyphB = L.num + L.numS * 0.85;
  // the round frames are a square under the number; every other frame is a card under its glyphs (the registry's frames may swell past the box at size L: more air)
  const round = frame === 'scallopc' || frame === 'circle' || frame === 'roundel';
  const gap = frame === 'ticket' || frame === 'stamp' ? 12 : 40;
  return round ? { x: cx - L.d / 2, y: L.cir, w: L.d, h: L.d } : { x: cx - L.d / 2, y: glyphB + gap, w: L.d, h: L.cir + L.d - glyphB - gap };
}
/** The end date joins the kicker line unless the row has its own line (S) or the frame is a ticket (its stub carries the date). */
export const endsOnKicker = (row: Row, frame: FrameId) => !row.ends && frame !== 'ticket';
