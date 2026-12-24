/*
 * The Hindi partners of a design's serif and handwritten faces: Tiro Devanagari Hindi (thick and thin strokes, beside Instrument Serif)
 * and Kalam (a pen, beside Caveat). Fetched the first time a design draws Hindi in that face; until then Anek Devanagari stands in.
 */
import { loadFace, type Shipped } from '../faces';
import type { WordPart } from './types';

type Partner = { family: Shipped; stack: string; /** Size beside the English face at the same `size`. */ k: number; /** Line step, times the size drawn. */ lead: number };
const PARTNERS: Partial<Record<WordPart['face'], Partner>> = {
  serif: { family: 'Tiro Devanagari Hindi', stack: '"Instrument Serif", "Tiro Devanagari Hindi", "Anek Devanagari", Georgia, serif', k: 0.96, lead: 1.02 },
  hand: { family: 'Kalam', stack: 'Caveat, Kalam, "Anek Devanagari", cursive', k: 0.9, lead: 1.04 },
};
const weightOf = (face: WordPart['face'], weight = 400) => (face === 'hand' && weight >= 600 ? 700 : 400);

const got = new Set<string>();
let version = 0;
/** Changes when a Hindi face, or one of latin.ts, comes in: cards that keep a finished picture draw it again. */
export const hindiVersion = () => version;

/** A face came in (or never will): what was measured or kept with the stand-in is made again. */
export function redrawn() {
  version++;
  // A face added already loaded sends no `loadingdone`.
  document.fonts.dispatchEvent(new Event('loadingdone'));
}

async function load(family: Shipped, weight: number) {
  const id = family + weight;
  if (got.has(id) || typeof FontFace === 'undefined') return;
  try {
    await loadFace(family, weight, 'deva');
  } catch {
    return;
  }
  if (got.has(id)) return;
  got.add(id);
  redrawn();
}

/** The partner to draw a Hindi word with, once its file is in. The first ask fetches it. */
export function hindiFace(w: WordPart): Partner | undefined {
  const p = PARTNERS[w.face];
  if (!p) return undefined;
  const weight = weightOf(w.face, w.weight);
  if (got.has(p.family + weight)) return p;
  void load(p.family, weight);
  return undefined;
}

/** Waits (6 s at most) for the partners these words use, before a post is saved. */
export function hindiReady(words: WordPart[]): Promise<unknown> {
  const all = Promise.all(words.map((w) => PARTNERS[w.face] && load(PARTNERS[w.face]!.family, weightOf(w.face, w.weight))));
  return Promise.race([all, new Promise((r) => setTimeout(r, 6000))]);
}
