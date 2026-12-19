/** What an Offer says: the person's words, else the kit-language neutral lines (never an invented number, date or order line: X2). */
import type { Kit, KitKind } from '../../creator/contract';
import { T } from '../../creator/strings-b2';
import type { OfferCopy } from './offerDraw';

/** Hindi posts for a Devanagari kit; everything else (English, Hinglish) is set in Latin. */
export const isHindi = (k: Kit) => k.lang === 'hi';
export const copyOf = (k: Kit) => (isHindi(k) ? T.hi : T.en);

/** "98765 43210": 10-digit Indian mobiles in two fives; anything else as typed (digits and spaces). */
export function formatWa(raw: string | undefined): string {
  const d = (raw ?? '').replace(/\D/g, '');
  const n = d.length === 12 && d.startsWith('91') ? d.slice(2) : d;
  return n.length === 10 ? `${n.slice(0, 5)} ${n.slice(5)}` : n ? (raw ?? '').trim() : '';
}

export const ctaOf = (kind: KitKind, k: Kit) => copyOf(k).cta[kind];

export function offerCopyOf(k: Kit, text: Record<string, string>): OfferCopy {
  const c = copyOf(k);
  return {
    big: (text.big ?? '').trim(),
    off: c.off,
    title: (text.title ?? '').trim(),
    ends: (text.ends ?? '').trim(),
    kicker: (text.kicker ?? '').trim() || c.kicker,
    cta: ctaOf(k.kind, k),
    wa: formatWa(k.wa?.number),
    name: k.name,
    addOffer: c.addOffer,
    addOrders: c.addOrders,
    waWord: c.waWord,
  };
}
