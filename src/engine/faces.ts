/* Font files the app ships in public/fonts/creator (all SIL OFL, see OFL.txt there): each is fetched once, when something first asks for it, and works offline. */
const BASE = import.meta.env.BASE_URL + 'fonts/creator/';
const DEVA = 'U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const KEYS = { 'Tiro Devanagari Hindi': 'tiro', Mukta: 'mukta', Kalam: 'kalam' };
export type Shipped = keyof typeof KEYS;

const loading = new Map<string, Promise<void>>();

/** Fetches one weight of one script and adds it to the page. Fails when the file cannot be had; a later call tries again. */
export function loadFace(family: Shipped, weight: number, script: 'deva' | 'latin'): Promise<void> {
  const file = `${KEYS[family]}-${script}-${weight}.woff2`;
  let p = loading.get(file);
  if (!p) {
    const ff = new FontFace(family, `url(${BASE}${file}) format('woff2')`, { weight: String(weight), unicodeRange: script === 'deva' ? DEVA : LATIN, display: 'block' });
    p = ff.load().then((done) => void document.fonts.add(done));
    p.catch(() => loading.delete(file));
    loading.set(file, p);
  }
  return p;
}
