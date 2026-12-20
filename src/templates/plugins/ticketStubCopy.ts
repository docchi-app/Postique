/** Words the Offer and Price list plugins say themselves (never an invented number, date or order line: X2), in the kit's script. */
import type { Kit } from '../../creator/contract';
import { T } from '../../creator/strings-b2';

/** Hindi posts for a Devanagari kit; everything else (English, Hinglish) is set in Latin. */
export const isHindi = (k: Kit) => k.lang === 'hi';
export const copyOf = (k: Kit) => (isHindi(k) ? T.hi : T.en);

/** "98765 43210": 10-digit Indian mobiles in two fives; anything else as typed. */
export function formatWa(raw: string | undefined): string {
  const d = (raw ?? '').replace(/\D/g, '');
  const n = d.length === 12 && d.startsWith('91') ? d.slice(2) : d;
  return n.length === 10 ? `${n.slice(0, 5)} ${n.slice(5)}` : n ? (raw ?? '').trim() : '';
}
