/*
 * The ready-made picture of each template's card (src/posters/<id>.webp, made by scripts/posters.mjs). The build gives each
 * a hashed name, so a new picture is a new address and the service worker may keep the files for good.
 */
import WORDS from '../posters/words.json';
const FILES = import.meta.glob('../posters/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;

/** The picture, if it says what the card says today (`words`: cardInput's cardWords). If not, the card paints itself, as without pictures. */
export const posterOf = (id: string, words: string): string | undefined =>
  (WORDS as Record<string, string>)[id] === words ? FILES[`../posters/${id}.webp`] : undefined;
