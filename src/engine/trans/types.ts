/**
 * Transitions core (S1): the types of the one scheduler every consumer reads. Type-only (no runtime imports) so qa/trans.mjs loads it alone.
 * A template declares its change points as data; `schedule()` (schedule.ts) lands them on the beat grid and gives each a length and a type.
 */
import type { TransitionId } from '../beat/types';

export type Concrete = Exclude<TransitionId, 'auto'>;
/** Look Motion: sets window lengths and Auto's pool. */
export type Strength = 'calm' | 'lively' | 'bold';
/** step = a month, a countdown number. */
export type ChangeKind = 'photo' | 'frame' | 'text' | 'step' | 'end';
/** full = the whole picture changes; local = only text / one element (timing only, no full-frame transition is painted). */
export type ChangeScope = 'full' | 'local';

/** A change point as a template declares it. `at` is in beats (fractional ok) from the reel start, on the template's own grid. */
export type ChangeDecl = {
  kind: ChangeKind;
  scope: ChangeScope;
  at: number;
  /** must: never dropped (months). may: dropped first when the beats run out (an extra photo pass). */
  keep: 'must' | 'may';
  /** down: lands on a bar's first beat (reveal, Creator frames); beat: any beat. Default beat. */
  land?: 'down' | 'beat';
  /** The template animates this change itself: no transition is painted (timing and the beat landing still apply). */
  own?: boolean;
};

/** The time base changes land on. Frames at 30 fps. */
export type Grid = {
  /** No music: the template's fixed grid. */
  fixed: boolean;
  bpm: number;
  frames: number;
  /** Frame of beat 0..nb (the last is `frames`). */
  beatFrames: number[];
  /** Beat INDEXES that are a bar's first, from the song's own downbeats when known; default every 4th. */
  downs?: number[];
  /** Beat confidence; under MIN_CONF the beat is a guess = no music. */
  conf?: number;
};
/** Same threshold as music/hits.ts MIN_CONF. */
export const MIN_CONF = 1.25;

export type ChangeSource =
  /** Lands already decided (the compiled plan's cuts and end card): the adapter behind boundaries(). */
  | { kind: 'fixed'; points: { land: number; kind: ChangeKind; scope?: ChangeScope; keep?: 'must' | 'may'; own?: boolean; roll?: boolean }[] }
  /** Declared points, landed by the rules. */
  | { kind: 'decls'; decls: ChangeDecl[] }
  /** Photo cuts every `cutEvery` beats, an end card at beat `outroBeat` (none: no end change). `noCuts` = end only. */
  | { kind: 'grid'; cutEvery: number; outroBeat?: number; noCuts?: boolean };

export type Change = {
  i: number;
  kind: ChangeKind;
  scope: ChangeScope;
  /** Frame the new picture is fully in. */
  land: number;
  /** Transition frames, all BEFORE `land`. */
  len: number;
  /** Frames a punch type (flash, zoom, glitch) keeps after `land`. */
  tail: number;
  type: Concrete;
  /** 'up' = slide that goes up (a parameter of slide, not a type). */
  dir?: 'up';
  /** Auto picked the type. */
  auto: boolean;
  /** Scale reached at the end of the window (Auto drift 1.03); 1 = none. */
  drift: number;
  /** Beat index the change sits on, or -1 off a whole beat. */
  beat: number;
  down: boolean;
  /** Template animates the change itself (see ChangeDecl.own): type 'cut', no paint. */
  own?: boolean;
  /** Could not land on a whole beat: a half beat, or squeezed between frames. */
  offGrid?: 'half' | 'squeezed';
  /** A hit of a roll (fill): a fast change. */
  roll?: boolean;
  /** Out of photos in a roll: a punch on the current item, no new photo. */
  repeat?: boolean;
};

export type Schedule = {
  changes: Change[];
  frames: number;
  /** Beats per change at the template's cuts (>150 BPM Calm = 2). */
  unit: 1 | 2;
  /** Beat landing was on (music, confident beat). */
  music: boolean;
  /** Creator loop: the last frame dissolves into frame 0. Lands on `frames`. */
  loopSeam?: Change;
  /** Frames of the roll hits that were used (Lively/Bold), for the strips and QA. */
  rolls: number[];
  /** Changes of the same schedule hash to the same value; frozen keys read it. */
  hash: string;
};

export type ScheduleOpts = {
  choice: TransitionId;
  strength: Strength;
  /** Template seed for Auto's walk. */
  seed?: number;
  /** Creator doc: dissolve-led pools, no drift. */
  creator?: boolean;
  /** Creator loop seam. */
  loop?: boolean;
  /** Roll hits, in frames (see rollSpans). Lively/Bold use them, Calm ignores. */
  rolls?: number[][];
  /** Distinct photos available; a roll with more hits than that repeats-punches the current photo. */
  photos?: number;
};
