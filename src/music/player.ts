// W3a owns this file (features/music-w3.md §2 stub).
import type { Decoded, PlayerState, PlayTag, Song } from './types';
export const play = async (_song: Song, _o: { tag: PlayTag; from: number; to: number; loop?: boolean; at?: number; gain?: number; decoded?: Decoded }): Promise<void> => {};
export const pause = (): void => {};
export const stop = (): void => {};
export const state = (): PlayerState => ({ id: null, tag: null, playing: false, loading: false, pos: 0, from: 0, to: 0 });
export const onPlayer = (_cb: (s: PlayerState) => void): (() => void) => () => {};
/** The song time now, latency-compensated; null when not playing. */
export const clock = (): number | null => null;
export const setGain = (_v: number): void => {};
/** Resume the AudioContext from inside a tap. */
export const unlock = (): void => {};
