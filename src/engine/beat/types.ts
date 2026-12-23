/**
 * Beat-timed reels (music R1, W2). A beat template is timed in beats, not seconds: the plan compiler (plan.ts) turns its
 * `BeatPlanSpec` plus a length choice (and, later, a song's beat times) into frames at 30 fps. Kept free of imports so the
 * QA unit checks (qa/beat.mjs) can load it on its own.
 */
export type ReelLen = 'short' | 'long';
export type TransitionId = 'auto' | 'cut' | 'flash' | 'zoom' | 'slide' | 'whip' | 'glitch' | 'fade';

/** A template's timing, in beats. Bars are 4 beats. */
export type BeatPlanSpec = {
  /** Beats between full-frame changes (photo segments). */
  cutEvery: { short: number; long: number };
  /** Beats at the end that hold the end card (no cuts). */
  outroBeats?: { short: number; long: number };
  /** Where text pops and flashes land. */
  accents: 'beat' | 'bar' | 'half';
  /** Auto's choice on downbeat cuts. */
  autoPref: Exclude<TransitionId, 'auto' | 'cut'>;
  /** The end card starts at this beat, counted from the start (a countdown's reveal on its first downbeat). Overrides `outroBeats`. */
  outroAt?: number;
  /** No photo cuts: the template paints its own changes (a countdown). Only the end card is a transition point. */
  noCuts?: boolean;
  /** The template can paint its photos and its words apart (`DrawArgs.part`): transitions move the photos only. `framed` = zooms go inside the photo's frame (`DrawArgs.punch`). */
  split?: 'full' | 'framed';
  /** Default: both. */
  lengths?: ReelLen[];
  /** A length target of its own, per length, instead of the shared one (Short 9 s / Long 17.5 s): seconds, or a fixed bar count (the song's tempo sets the length). */
  aim?: Partial<Record<ReelLen, { target: number; lo: number; hi: number; cap: number } | { bars: number }>>;
  /** Change points the template paints itself (a countdown's numbers, a year's months, a kite's stations), as frames of the compiled plan. Default: the plan's cuts and end card. */
  changes?: (t: BeatTiming) => { land: number; kind: 'photo' | 'frame' | 'text' | 'step' | 'end'; scope?: 'full' | 'local'; keep?: 'must' | 'may'; own?: boolean }[];
  /** The still image (a saved picture, a Home thumbnail) is taken this many beats in, plus 0.4 s. Default 4. */
  stillBeat?: number;
};

/** A real hit in a song (B-048), seconds from the start of the song file: part of a roll ("tak tak tak"), an accent (a crash, a chop) or the drop. */
export type Hit = {
  t: number;
  /** `fill`: a hit of a fast run (a fill) found anywhere in the song. The plan ignores it unless it falls in the last 1.5 s before the reel's end (the end card), where it counts as a roll (D-089). */
  kind: 'roll' | 'accent' | 'drop' | 'fill';
};

/**
 * Music timing; W3 fills it. Missing means no music: the fixed 0.8 s grid. `beats` are the song's beat times in seconds; the first one is where the reel starts.
 * `hits` are on the same clock as `beats` (the song file's); without them the cuts follow the beat grid alone.
 */
export type BeatSource = { bpm: number; beats?: number[]; energy?: number /* 0..1 */; hits?: Hit[]; /** The song's M2 motion tag: the default strength. */ motion?: 'calm' | 'lively' | 'bold' };

/** Compiled plan, all in frames at 30 fps. */
export type BeatTiming = {
  len: ReelLen;
  fixed: boolean;
  bpm: number;
  bars: number;
  /** Total; seconds = frames / 30. */
  frames: number;
  /** Frame of beat 0..nb (the last is `frames`). */
  beatFrames: number[];
  /** Start frame of each segment; [0] = 0. */
  cutFrames: number[];
  /** First frame of the end card (= frames if none). */
  outroFrame: number;
  /** Frames where text pops and flashes land (inside the reel). */
  accentFrames: number[];
  /** Beats between cuts (what the plan was made from; the tempo pool for Auto reads the same). */
  cutEvery: number;
  /** Motion strength the plan was made for (Calm ignores rolls, and above 150 BPM Calm cuts every 2nd beat, Lively/Bold every beat). Absent = the template's own. */
  strength?: 'calm' | 'lively' | 'bold';
  /** Frames of the cuts that are roll hits (fast changes). */
  rolls?: number[];
};

/** What a beat template's draw() learns about the moment it paints (see clock.ts). All times in seconds. */
export type BeatClock = {
  timing: BeatTiming;
  /** The frame being drawn (fractional while a preview plays between frames). */
  f: number;
  /** Segment number, 0-based, among the cuts (an end card counts as none: `outro` is true then). */
  seg: number;
  /** Seconds since this segment's cut, and its length. */
  segT: number;
  segLen: number;
  /** Which photo this segment shows: seg % slots. */
  photo: number;
  /** Which pass over the photos this is (0 for the first); templates flip a direction on every pass after the first. */
  pass: number;
  beatIdx: number;
  sinceBeat: number;
  /** The beat is a bar's first. */
  down: boolean;
  /** Seconds since the last accent (text pop, flash); a large number before the first. */
  accent: number;
  /** Seconds since the start of the end card, or -1 before it. */
  outroT: number;
  outro: boolean;
  /** This frame is the post's still (a saved picture, a thumbnail), not a frame of the video: moves are drawn at rest. */
  still?: boolean;
};

export const FPS = 30;
