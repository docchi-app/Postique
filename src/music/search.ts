import { entryOf } from './library';
import { vibeOf, VIBES } from './vibes';
import type { Song } from './types';

/** Lowercase; keeps a-z, 0-9 and Devanagari (so "lo-fi" matches "lofi" and Hindi titles match). */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '');

/** Everything a query can match on one song: titles (both languages), tags, vibe names and its words, the source name. */
function haystack(song: Song): string[] {
  const e = song.src === 'own' ? entryOf(song.id) : undefined;
  const v = vibeOf(song.vibe);
  return [song.title, e?.titleHi ?? '', ...(e?.tags ?? []), v?.en ?? '', v?.hi ?? '', v?.words ?? '', song.src === 'own' ? 'Postique beats' : 'Your song My songs'];
}

export const matches = (song: Song, q: string): boolean => {
  const n = norm(q);
  if (!n) return true;
  return haystack(song).some((h) => norm(h).includes(n)) || VIBES.some((v) => v.id === song.vibe && norm(v.words).includes(n));
};
