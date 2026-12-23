/**
 * The song a Creator Reel (reel916) has when the person chose none (creator-r1 Q5). The editor's preview and the export both ask here, so they play the
 * same song and have the same length. Status / Story never get one (owner D-090).
 */
import { getSong } from '../../music/songs';
import { loadIndex } from '../../music/library';
import type { ReelMusic, Song, Vibe } from '../../music/types';
import type { KitKind } from '../contract';

/** Which Postique beat a shop's Reel cuts to: a vibe per kind (spec Q5: the music/v1 default for the kit's kind). */
const VIBE_OF: Record<KitKind, Vibe> = { food: 'desi', clothes: 'edm', beauty: 'lofi', jewellery: 'desi', creator: 'edm', other: 'lofi' };

/** The default song of a kind from the library: the first non-hidden track of its vibe (any track when that vibe is empty). Null when the library is not reachable. */
export async function defaultSong(kind: KitKind): Promise<{ m: ReelMusic; song: Song } | null> {
  try {
    const tracks = (await loadIndex()).filter((t) => !t.hidden);
    const pick = tracks.find((t) => t.vibe === VIBE_OF[kind]) ?? tracks[0];
    if (!pick) return null;
    const song = await getSong('own', pick.id);
    if (!song) return null;
    const first = song.downbeats?.[0] ?? song.beats?.[0] ?? song.hook ?? 0;
    return { m: { src: 'own', id: pick.id, start: first, sync: true, vol: 1 }, song };
  } catch {
    return null;
  }
}
