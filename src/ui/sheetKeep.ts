/*
 * The finished slide pictures ("sheets") of Home's carousel cards that have left the screen (LiveCanvas). The last few to leave keep theirs, so
 * coming back paints nothing; past the cap the longest gone lets go first.
 * Cost: a sheet is the card's bitmap, width x height x 4 bytes: about 0.7 MB for a card 368 x 460 px (a 412 px phone at 2x). The cap is what
 * the cards OFF screen hold at most, about 24 such sheets. Cards on screen keep their own on top of it (two, or all their slides before a wrap).
 */
const CAP = 16 * 1024 * 1024;
const gone = new Map<object, { bytes: number; drop: () => void }>();

export function sheetsGone(card: object, bytes: number, drop: () => void) {
  gone.delete(card);
  if (bytes) gone.set(card, { bytes, drop });
  let held = 0;
  for (const g of gone.values()) held += g.bytes;
  for (const [key, g] of gone) {
    if (held <= CAP) break;
    held -= g.bytes;
    gone.delete(key);
    g.drop();
  }
}

/** The card is on screen again, or is gone for good: its sheets are no longer counted here. */
export const sheetsBack = (card: object) => void gone.delete(card);
