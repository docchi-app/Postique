/**
 * Creator Offer: pure geometry (no canvas). Port of `_renderer/templates2.js` OFFER_L + TPL.offer (design/business-templates @ 4f8ec81),
 * export px at 1080 wide. The big serif number touches the frame ring and never the photo; at L the number steps down so it clears the kicker.
 */
export type OfferFmt = 'feed45' | 'status916' | 'reel916';
export type OfferSize = 'S' | 'M' | 'L';
export type OfferFrame = 'circle' | 'scallopc' | 'ticket' | 'stamp';
/** The frames the Look sheet offers on an Offer, in the sheet's order (scallop first: the screens 21-25 row). */
export const OFFER_FRAMES: OfferFrame[] = ['scallopc', 'circle', 'ticket', 'stamp'];

export type OfferRow = {
  /** y of the wordmark, kicker, number (top of its box), photo frame (top, circle frames), headline, end-date line (0 = joins the kicker), CTA pill. */
  wm: number;
  kick: number;
  num: number;
  /** Number type size. */
  numS: number;
  cir: number;
  /** Photo frame diameter / width. */
  d: number;
  title: number;
  ends: number;
  cta: number;
  /** Title lines (1 or 2). */
  tl: number;
};

const T: Record<OfferFmt, Record<OfferSize, OfferRow>> = {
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

export const offerRow = (fmt: OfferFmt, size: OfferSize): OfferRow => T[fmt][size];

export type Box = { x: number; y: number; w: number; h: number };

/** The export canvas of each format, in px. */
export const SIZE: Record<OfferFmt, { w: number; h: number }> = {
  feed45: { w: 1080, h: 1350 },
  status916: { w: 1080, h: 1920 },
  reel916: { w: 1080, h: 1920 },
};

/** Where the photo frame goes: circles are a square under the number; ticket and stamp are a card that starts just under the number's glyphs. */
export function offerFrameBox(fmt: OfferFmt, size: OfferSize, frame: OfferFrame): { R: Box; glyphB: number } {
  const L = offerRow(fmt, size);
  const cx = SIZE[fmt].w / 2;
  const glyphB = L.num + L.numS * 0.85;
  const rect = frame === 'ticket' || frame === 'stamp';
  const R: Box = rect ? { x: cx - L.d / 2, y: glyphB + 12, w: L.d, h: L.cir + L.d - glyphB - 12 } : { x: cx - L.d / 2, y: L.cir, w: L.d, h: L.d };
  return { R, glyphB };
}

/** The end date joins the kicker line unless the row has its own line (S) or the frame is a ticket (its stub carries the date). */
export const endsOnKicker = (row: OfferRow, frame: OfferFrame) => !row.ends && frame !== 'ticket';

/** Safe zones in px at 1080 wide (templates index): feed x 66-1014 / y 56-1294; Status y 250-1670; Reels y 230-1482, nothing right of x 906 below y 730. */
export const REEL_CAPTION_Y = 1482;
export const SAFE = {
  feed45: { x0: 66, x1: 1014, y0: 56, y1: 1294 },
  status916: { x0: 0, x1: 1080, y0: 250, y1: 1670 },
  reel916: { x0: 0, x1: 906, y0: 230, y1: 1482 },
} as const;
