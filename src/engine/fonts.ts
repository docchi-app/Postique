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
  '700 20px Unbounded',
  '900 20px Unbounded',
  '500 20px "Anek Devanagari"',
];

// Hindi text needs the Devanagari part of Anek Devanagari, which is a separate file for each
// weight. Loading with a Devanagari sample makes sure those files are in before Hindi is drawn.
const DEVA_WEIGHTS = [400, 500, 600, 700];

let ready: Promise<void> | null = null;
/** True once fonts are in, so screens can draw at once instead of waiting a frame. */
export let fontsLoaded = false;

/** Resolves once fonts are in, or after 2.5 s so the app still works offline. */
export function fontsReady(): Promise<void> {
  if (!ready) {
    const load = Promise.all([
      ...FACES.map((f) => document.fonts.load(f).catch(() => [])),
      ...DEVA_WEIGHTS.map((w) => document.fonts.load(`${w} 20px "Anek Devanagari"`, 'आ').catch(() => [])),
    ]).then(() => undefined);
    const timeout = new Promise<void>((r) => setTimeout(r, 2500));
    ready = Promise.race([load, timeout]).then(() => {
      clearSceneCache();
      repaintCartoons();
      fontsLoaded = true;
    });
  }
  return ready;
}
