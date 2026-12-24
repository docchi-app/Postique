import { launchGone } from '../platform/launch';
import { clearSceneCache } from './scenes';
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
/** True once fonts are in, so screens can draw at once instead of waiting a frame. */
export let fontsLoaded = false;

/** Resolves once fonts are in (or after 2.5 s, so the app still works offline) and the app's launch frame is gone. */
export function fontsReady(): Promise<void> {
  if (!ready) {
    const load = fontCss().then(() => Promise.all([
      ...FACES.map((f) => document.fonts.load(f).catch(() => [])),
      ...DEVA_WEIGHTS.map((w) => document.fonts.load(`${w} 20px "Anek Devanagari"`, 'आ').catch(() => [])),
    ])).then(() => undefined);
    let late = false;
    const timeout = new Promise<void>((r) => setTimeout(() => (r(), (late = true)), 2500));
    // Fonts that come after the limit: what is drawn from then on has them, not the pictures kept from before.
    void load.then(() => late && (clearSceneCache(), repaintCartoons()));
    // Everything drawn with fonts waits here, and Home's cards are one long task (2.8 s on an emulator). Fonts that are in at once (cached by a page before in
    // the same process, or failed at once: no network) would put it before the page's first frame, under the launch frame.
    ready = Promise.all([Promise.race([load, timeout]), launchGone()]).then(() => {
      clearSceneCache();
      repaintCartoons();
      fontsLoaded = true;
    });
  }
  return ready;
}
