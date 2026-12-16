// W3b owns this file (features/music-w3.md §2 stub).
import type { Song } from './types';
export const listMine = async (): Promise<Song[]> => [];
export const addMine = async (_file: File): Promise<Song> => { throw new Error('w3b'); };
export const removeMine = async (_id: string): Promise<void> => {};
export const onMine = (_cb: () => void): (() => void) => () => {};
export const mineBytes = async (_id: string): Promise<Blob> => { throw new Error('w3b'); };
