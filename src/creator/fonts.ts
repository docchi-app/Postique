/*
 * Creator fonts (AC-C2): Tiro Devanagari Hindi (Hindi display), Mukta (Hindi body, 400/500/600/700) and Kalam (Hindi hand), self-hosted in
 * public/fonts/creator/ so they work offline in the native app, loaded LAZILY the first time a Creator screen or draft opens.
 * Nothing here touches FACES (engine/fonts.ts) or index.html: with the flag off the app loads exactly what it loads today (X5).
 * The Latin families the Creator templates use (Instrument Serif, Inter Tight, Caveat) are already in the app.
 */
import { loadFace, type Shipped } from '../engine/faces';
import { fontCss } from '../engine/fonts';

type Face = [family: Shipped, weight: number];
const FACES: Face[] = [['Tiro Devanagari Hindi', 400], ['Mukta', 400], ['Mukta', 500], ['Mukta', 600], ['Mukta', 700], ['Kalam', 400], ['Kalam', 700]];

const LATIN_OWN = ['400 30px "Instrument Serif"', 'italic 400 30px "Instrument Serif"', '500 30px "Inter Tight"', '600 30px "Inter Tight"', '700 30px Caveat'];

let ready: Promise<boolean> | null = null;

/** Loads the Creator fonts once. Resolves true when all are in, false 6 s after the font stylesheet is over or on an error (the post draws with the fallback face; call again later to retry). */
export function loadCreatorFonts(): Promise<boolean> {
  if (ready) return ready;
  if (typeof FontFace === 'undefined' || !document.fonts) return (ready = Promise.resolve(false));
  let timer = 0;
  // The Latin families the templates use are the app's own (Google CSS in index.html): ask for them too, so "ready" means every face of a Creator post is in.
  const own = LATIN_OWN.map((f) => fontCss().then(() => document.fonts.load(f)).catch(() => []));
  const all = Promise.all([
    ...own,
    ...FACES.flatMap(([family, weight]) => [loadFace(family, weight, 'deva'), loadFace(family, weight, 'latin')]),
  ]).then(() => true);
  // The 6 s start when the stylesheet is over: a slow font host must not end the wait before the faces are even known.
  const slow = fontCss().then(() => new Promise<boolean>((r) => (timer = window.setTimeout(() => r(false), 6000))));
  ready = Promise.race([all, slow])
    .catch(() => false)
    .then((ok) => {
      clearTimeout(timer);
      if (!ok) ready = null; // a later call tries again
      return ok;
    });
  return ready;
}
