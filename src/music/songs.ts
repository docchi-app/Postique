// W3a owns this file (features/music-w3.md §2): routes a song to the library or to My songs.
import * as library from './library';
import { listMine, mineBytes } from './mine';
import type { Song, SongSrc } from './types';

/**
 * A song by source and id. A Postique beat is downloaded first when it is not on the phone yet (drafts and Templates-for-song need its beats);
 * offline and not kept it comes back as 'remote' with no beats. Hidden tracks resolve too. Null when the id is unknown.
 */
export async function getSong(src: SongSrc, id: string): Promise<Song | null> {
  if (src === 'own') return library.getOwnSong(id);
  return (await listMine().catch(() => [])).find((s) => s.id === id) ?? null;
}

/** The song's file. A Postique beat comes from the library (downloaded when needed), a My song from the phone's own copy. */
export async function songBytes(src: SongSrc, id: string): Promise<Blob | ArrayBuffer> {
  return src === 'own' ? library.trackBytes(id) : mineBytes(id);
}
