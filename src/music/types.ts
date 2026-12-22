import type { Hit } from '../engine/beat/types';
/** M2 tag: how much motion the song carries (Look Motion default for Personal reels). */
export type Motion = 'calm' | 'lively' | 'bold';
export type Vibe = 'desi' | 'lofi' | 'edm' | 'dev';            // Bollywood & Punjabi · Lo-fi & chill · EDM & hype · Devotional & festive
export type SongSrc = 'own' | 'mine';                           // Postique beat · My song
export type Section = { name: string; kind: string; startBar: number; bars: number; start: number; end: number; energy: number };
/** Beat map, the same shape as music-gen/out/<id>.json. Times in seconds from the start of the file. */
export type BeatMap = { bpm: number; offset: number; bars: number; length: number; loop: boolean;
  beats: number[]; downbeats: number[]; sections: Section[]; hits?: Hit[] };
/** One row of music/v1/index.json. */
export type TrackEntry = { id: string; title: string; titleHi?: string; vibe: Vibe; bpm: number; length: number; bars: number;
  file: string; bytes: number; map: string; hook: number; tags: string[]; motion?: Motion; hidden?: boolean; isNew?: boolean };
export type LibraryIndex = { schema: 1; rev: number; updated: string; tracks: TrackEntry[] };
/** A song as every screen sees it. */
export type Song = { src: SongSrc; id: string; title: string; sub: string; vibe?: Vibe; bpm: number; length: number;
  status: 'ready' | 'remote' | 'finding' | 'error'; err?: 'short' | 'decode' | 'big' | 'quota';
  beats?: number[]; downbeats?: number[]; hits?: Hit[]; hook: number; peaks?: Float32Array; energy?: number; conf?: number; motion?: Motion };
/** What a Reel stores about its song (draft `reel.music`). */
export type ReelMusic = { src: SongSrc; id: string; start: number; sync: boolean; vol: number };
/** The decoded part of a song: [from, from + buffer.duration). */
export type Decoded = { buffer: AudioBuffer; from: number };
export type PlayTag = 'prev' | 'reel';
export type PlayerState = { id: string | null; tag: PlayTag | null; playing: boolean; loading: boolean; pos: number; from: number; to: number };
