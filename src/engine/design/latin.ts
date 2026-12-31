/*
 * Big Latin faces only a design uses: `poster` (Gloock), `narrow` (Anton), `finger` (Nanum Pen, letters as a fingertip writes them). One weight each, in public/fonts/design
 * (SIL OFL, see OFL.txt there), fetched the first time a design draws or saves a word in one. A file's name changes when the file does: public/sw.js keeps them for good.
 * Until the file is in, the word is left out; if it cannot be had, the screen shows a stand-in, and a save stops with an error.
 */
import { styledFont } from '../typestyle';
import { HAND } from '../../templates/fonts';
import { redrawn } from './hindi';
import type { WordPart } from './types';

/** The families have their own names: the page's own Anton (Google Fonts, for older templates) is another file. */
const OWN = {
  poster: { file: 'gloock-1', family: 'Design Gloock', rest: '"Anek Devanagari", Georgia, serif', lead: 1 },
  narrow: { file: 'anton-1', family: 'Design Anton', rest: '"Anek Devanagari", Impact, sans-serif', lead: 1.08 },
  finger: { file: 'finger-1', family: 'Design Finger', rest: HAND, lead: 0.8 },
};
export type OwnFace = keyof typeof OWN;
export const isOwn = (face: WordPart['face']): face is OwnFace => face in OWN;
export const ownLead = (face: OwnFace) => OWN[face].lead;

const got = new Set<OwnFace>();
const loading = new Map<OwnFace, Promise<void>>();
/** When a face last failed: asked for again after a while. */
const failed = new Map<OwnFace, number>();
const AGAIN_MS = 5000;

function load(face: OwnFace): Promise<void> {
  if (got.has(face)) return Promise.resolve();
  let p = loading.get(face);
  if (!p) {
    const { file, family } = OWN[face];
    // Every weight: the browser never thickens the letters itself.
    const ff = new FontFace(family, `url(${import.meta.env.BASE_URL}fonts/design/${file}.woff2) format('woff2')`, { weight: '1 1000', display: 'block' });
    p = ff.load().then(
      (done) => {
        document.fonts.add(done);
        got.add(face);
        loading.delete(face);
        redrawn();
      },
      (e) => {
        failed.set(face, performance.now());
        loading.delete(face);
        redrawn();
        throw e;
      },
    );
    p.catch(() => undefined);
    loading.set(face, p);
  }
  return p;
}

/** True while any of these faces is being fetched: a picture drawn now may be missing a word. */
export const facesPending = () => loading.size > 0;

/** True while a word's face is on its way for the first time: nothing is drawn yet. Asks for the face. */
export function awaits(face: WordPart['face']): boolean {
  if (!isOwn(face) || got.has(face)) return false;
  const at = failed.get(face);
  if (at === undefined || performance.now() - at > AGAIN_MS) void load(face).catch(() => undefined);
  return at === undefined;
}

/** The font for a word. A type style the person picked goes before it. Hindi typed into it is drawn in Anek Devanagari, heavy like the face. */
export const ownFont = (face: OwnFace, size: number, hindi: boolean) =>
  styledFont('display', hindi ? 700 : 400, size, false, got.has(face) ? `"${OWN[face].family}", ${OWN[face].rest}` : OWN[face].rest);

/** For saving: waits for the faces these words use. Fails when one cannot be had, so no picture is made in another face. */
export async function ownReady(words: WordPart[]): Promise<void> {
  const all = Promise.all([...new Set(words.map((w) => w.face).filter(isOwn))].map(load));
  let timer = 0;
  const slow = new Promise<never>((_, no) => (timer = window.setTimeout(() => no(new Error('a font of this design did not load')), 15000)));
  slow.catch(() => undefined);
  await Promise.race([all, slow]).finally(() => clearTimeout(timer));
}

/** Letters the files do not hold, for the check of a new design's words. */
const LETTERS = /[^\n\x20-\x7e\xa0-\xffıŒœ‐-―‘-„†-•…‰′″‹›⁄€₹™−]/gu;
/** The finger face has no accents, ₹, long dash or three-dot sign. */
const FINGER = /[^\n\x20-\x7e¢£¥§©°±¶×÷‘’“”†‡‰™]/gu;
export const notHeld = (face: OwnFace, s: string) => [...new Set(s.match(face === 'finger' ? FINGER : LETTERS) ?? [])];
