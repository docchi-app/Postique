/*
 * Creator fonts (AC-C2): Tiro Devanagari Hindi (Hindi display), Mukta (Hindi body, 400/500/600/700) and Kalam (Hindi hand), self-hosted in
 * public/fonts/creator/ so they work offline in the native app, loaded LAZILY the first time a Creator screen or draft opens.
 * Nothing here touches FACES (engine/fonts.ts) or index.html: with the flag off the app loads exactly what it loads today (X5).
 * The Latin families the Creator templates use (Instrument Serif, Inter Tight, Caveat) are already in the app.
 */
const BASE = import.meta.env.BASE_URL + 'fonts/creator/';
const DEVA = 'U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

type Face = { family: string; weight: number; file: string; range: string };
const face = (family: string, key: string, weight: number): Face[] => [
  { family, weight, file: `${key}-deva-${weight}.woff2`, range: DEVA },
  { family, weight, file: `${key}-latin-${weight}.woff2`, range: LATIN },
];
const FACES: Face[] = [...face('Tiro Devanagari Hindi', 'tiro', 400), ...[400, 500, 600, 700].flatMap((w) => face('Mukta', 'mukta', w)), ...face('Kalam', 'kalam', 400), ...face('Kalam', 'kalam', 700)];

const LATIN_OWN = ['400 30px "Instrument Serif"', 'italic 400 30px "Instrument Serif"', '500 30px "Inter Tight"', '600 30px "Inter Tight"', '700 30px Caveat'];

let ready: Promise<boolean> | null = null;

/** Loads the Creator fonts once. Resolves true when all are in, false after 6 s or on an error (the post draws with the fallback face; call again later to retry). */
export function loadCreatorFonts(): Promise<boolean> {
  if (ready) return ready;
  if (typeof FontFace === 'undefined' || !document.fonts) return (ready = Promise.resolve(false));
  let timer = 0;
  // The Latin families the templates use are the app's own (Google CSS in index.html): ask for them too, so "ready" means every face of a Creator post is in.
  const own = LATIN_OWN.map((f) => document.fonts.load(f).catch(() => []));
  const all = Promise.all([
    ...own,
    ...FACES.map(async (f) => {
      const ff = new FontFace(f.family, `url(${BASE}${f.file}) format('woff2')`, { weight: String(f.weight), unicodeRange: f.range, display: 'block' });
      document.fonts.add(await ff.load());
    }),
  ]).then(() => true);
  const slow = new Promise<boolean>((r) => (timer = window.setTimeout(() => r(false), 6000)));
  ready = Promise.race([all, slow])
    .catch(() => false)
    .then((ok) => {
      clearTimeout(timer);
      if (!ok) ready = null; // a later call tries again
      return ok;
    });
  return ready;
}
