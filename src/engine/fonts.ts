import { launchGone } from '../platform/launch';
import { clearSceneCache } from './scenes';
import { clearWidths } from './text';
import { repaintCartoons } from './samples';

// Every font the templates draw with. Canvas text does not wait for web fonts,
// so they are loaded up front; nothing is drawn until they are ready.
const FACES = [
  '400 20px Anton',
  '400 20px "Instrument Serif"',
  'italic 400 20px "Instrument Serif"',
  '700 20px Caveat',
  '400 20px "Space Mono"',
  '700 20px "Space Mono"',
  '600 20px "Inter Tight"',
  '800 20px "Inter Tight"',
  '600 20px Geist',
  '700 20px Unbounded',
  '900 20px Unbounded',
  '500 20px "Anek Devanagari"',
];

// Hindi text needs the Devanagari part of Anek Devanagari, which is a separate file for each
// weight. Loading with a Devanagari sample makes sure those files are in before Hindi is drawn.
const DEVA_WEIGHTS = [400, 500, 600, 700];

/** Resolves once the font stylesheet of index.html is in, or has failed. Before that the page knows none of its faces and `document.fonts.load` finds nothing to wait for. */
export const fontCss = () =>
  new Promise<void>((done) => {
    const l = document.getElementById('webfonts') as HTMLLinkElement | null;
    // index.html turns `print` into `all` when it is over.
    if (l?.media !== 'print') return done();
    l.addEventListener('load', () => done(), { once: true });
    l.addEventListener('error', () => done(), { once: true });
  });

let ready: Promise<void> | null = null;
/** The faces above really in, or failed: no limit, so it never resolves while the font host hangs. */
let faces: Promise<void> | null = null;
const loadFaces = () =>
  (faces ??= fontCss()
    .then(() => Promise.all([
      ...FACES.map((f) => document.fonts.load(f).catch(() => [])),
      ...DEVA_WEIGHTS.map((w) => document.fonts.load(`${w} 20px "Anek Devanagari"`, 'आ').catch(() => [])),
    ]))
    .then(() => void (facesOver = true)));
let facesOver = false;
/** Null once the app's fonts are in or have failed; before that, when they are. For a picture that is kept: it is made again then. */
export const fontsPending = () => (facesOver ? null : loadFaces());
/** True once fonts are in, so screens can draw at once instead of waiting a frame. */
export let fontsLoaded = false;

/** Resolves once fonts are in (or after 2.5 s, so the app still works offline) and the app's launch frame is gone. */
export function fontsReady(): Promise<void> {
  if (!ready) {
    const load = loadFaces();
    let late = false;
    const timeout = new Promise<void>((r) => setTimeout(() => (r(), (late = true)), 2500));
    // Fonts that come after the limit: what is drawn from then on has them, not the pictures kept from before.
    void load.then(() => late && (clearWidths(), clearSceneCache(), repaintCartoons()));
    // Everything drawn with fonts waits here, and Home's cards are one long task (2.8 s on an emulator). Fonts that are in at once (cached by a page before in
    // the same process, or failed at once: no network) would put it before the page's first frame, under the launch frame.
    ready = Promise.all([Promise.race([load, timeout]), launchGone()]).then(() => {
      clearWidths();
      clearSceneCache();
      repaintCartoons();
      fontsLoaded = true;
    });
  }
  return ready;
}

/** How long a save waits for fonts. A wait that ran out is not repeated in full: the next saves give the host a second. */
const SAVE_WAIT = 12000;
let saveWait = SAVE_WAIT;

/**
 * Before a file is drawn: waits until the fonts are really in, not the 2.5 s of `fontsReady`. `words`: the words of the post, which may need
 * files of their own (₹, Hindi). At once when they are in or the host cannot be reached; after the limit the file gets the stand-in fonts.
 * An abort ends the wait too: the caller looks at its signal.
 */
export async function fontsForSave(words: string, signal?: AbortSignal): Promise<void> {
  if (!document.fonts) return;
  let asked = !facesOver;
  const load = (async () => {
    await loadFaces();
    // Every weight of the stylesheet: a browser fetches one only when it is first drawn, which here would be in the file itself.
    const all = new Set([...document.fonts].map((f) => `${f.style} ${f.weight.split(' ')[0]} 20px "${f.family.replace(/["']/g, '')}"`));
    const text = 'Aआ' + words;
    await Promise.all([...all].map((f) => document.fonts.check(f, text) || ((asked = true), document.fonts.load(f, text).catch(() => []))));
  })().then(() => true, () => true);
  let timer = 0;
  let stop = () => {};
  const over = new Promise<boolean>((r) => {
    timer = window.setTimeout(() => r(false), saveWait);
    stop = () => r(true);
    if (signal?.aborted) stop();
    signal?.addEventListener('abort', stop);
  });
  const ok = await Promise.race([load, over]);
  clearTimeout(timer);
  signal?.removeEventListener('abort', stop);
  saveWait = ok ? SAVE_WAIT : 1000;
  // A stylesheet that never comes makes every canvas text slow (a save of 15 s took 35 s): it is given up. The real fonts then come with the next start.
  if (!ok) document.querySelector('#webfonts[media="print"]')?.remove();
  // The browser's own `loadingdone` can come after the first draw: words measured with the stand-in font are measured again.
  if (asked) document.fonts.dispatchEvent(new Event('loadingdone'));
}
