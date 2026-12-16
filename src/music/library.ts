// W3a owns this file (features/music-w3.md §2 stub).
import type { BeatMap, Song, TrackEntry } from './types';
export const loadIndex = async (): Promise<TrackEntry[]> => [];
export const ownSongs = (): Song[] => [];
export const trackBytes = async (_id: string): Promise<ArrayBuffer> => { throw new Error('w3a'); };
export const trackMap = async (_id: string): Promise<BeatMap> => { throw new Error('w3a'); };
export const isCached = async (_id: string): Promise<boolean> => { throw new Error('w3a'); };
export const onLibrary = (_cb: () => void): (() => void) => () => {};
