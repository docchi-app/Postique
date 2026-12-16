// W3a owns this file (features/music-w3.md §2 stub): routes to the library or to My songs.
import type { Song, SongSrc } from './types';
export const getSong = async (_src: SongSrc, _id: string): Promise<Song | null> => null;
export const songBytes = async (_src: SongSrc, _id: string): Promise<Blob | ArrayBuffer> => { throw new Error('w3a'); };
