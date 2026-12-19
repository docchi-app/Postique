/**
 * Q5 (spec defaults): the Offer Reel's audio is the music/v1 default track for the kit's kind. Hard-coded ids and hooks from music/v1/index.json
 * (rev 4) so a new draft needs no network to choose; a track that later leaves the library still resolves (library.ts `getOwnSong`).
 * The mockup's own Offer Reels run on Dhol Bounce (124 bpm), so that is the default for every kind that sells to a crowd; Beauty gets the calmer one.
 */
import type { KitKind } from '../../creator/contract';
import type { ReelMusic } from '../../music/types';

const TRACKS = {
  dhol: { id: 'punjabi-dhol-bounce', hook: 3.871 },
  swag: { id: 'punjabi-desi-swag', hook: 2.3077 },
} as const;

const BY_KIND: Record<KitKind, keyof typeof TRACKS> = { food: 'dhol', clothes: 'dhol', beauty: 'swag', jewellery: 'swag', creator: 'dhol', other: 'dhol' };

export function offerMusic(kind: KitKind): ReelMusic {
  const t = TRACKS[BY_KIND[kind]];
  return { src: 'own', id: t.id, start: t.hook, sync: true, vol: 0.8 };
}
