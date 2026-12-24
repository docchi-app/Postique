/*
 * A design as data: JSON a designer writes by hand, compiled into an ordinary variable-slide Template.
 * A colour (`col`) is any CSS colour, or 'ink', 'paper' or 'accent' for the design's own; 'accent' follows the colour the person picks.
 * Paint order over the whole post: sheets and full photos, then prints, tape and lines, then words.
 * Units: a slide is 360 × 450. A box may start left of 0 or run past 360 (it crosses that join, at most one slide away).
 */
import type { SampleId } from '../samples.data';
import type { Surface } from './surfaces';
import type { Join } from './join';
import type { Rip } from './edge';

/** `hindi` may be left out in new designs (D-124): the English word is shown then. */
export type Three = { en: string; hinglish: string; hindi?: string };
/** Single posts: where a part stands instead when the post's photo is wider than tall (from WIDE on), so people at the edges stay in. */
export type Wide = Partial<Record<'x' | 'y' | 'w' | 'h' | 'size' | 'hindi', number>> & { ink?: [up: number, down: number] };
/** Width ÷ height from which a photo counts as wide. */
export const WIDE = 1.15;
export type Box = { x: number; y: number; w: number; h: number; /** Radians, about the middle. */ rot?: number };

/** full: no border, to the edges (painted first). thin: no border. print/instant: white paper round it. booth: one frame of a photo-booth strip. circle: a square box. stamp: a postage stamp's punched white edge. arch: a window with a flat foot. */
export type Frame = 'full' | 'thin' | 'print' | 'instant' | 'booth' | 'circle' | 'arch' | 'stamp';
/** `rip` and `ripCorner` (edge.ts): `thin` and `full` only, torn with the bare paper showing. */
export type PhotoPart = Box & Rip & {
  kind: 'photo';
  frame: Frame;
  /** `circle` and `arch` only: a white paper edge, with a print's shadow. */
  edge?: boolean;
  /** `arch` only: a round top (default) or the pointed one of a jharokha. */
  top?: 'round' | 'point';
  bw?: boolean;
  /** Printed in one ink: the photo's darks and lights become these two colours (ink.ts). */
  ink?: [dark: string, light: string];
  /** A soft colour over the photo: the colour, and how much of it, 0…1. */
  tint?: [col: string, k: number];
  /** The light of an hour, two pale colours, from the sky down to the horizon: whites take it, darks stay. Photos from different days look like one. */
  light?: [sky: string, horizon: string];
  /** Printed into what lies under it (multiply), not laid on it: the paper shows in the lights. */
  onto?: boolean;
  /** Darkened, 0…1. */
  dim?: number;
  blur?: boolean;
  /** Shows the same photo as photo `same` of this slide (0-based, counting photos after shortcuts are expanded), usually as its blurred ground. */
  same?: number;
  /** Darkens one end, for light words that lie on the photo. */
  shade?: 'foot' | 'top';
  zoom?: number;
  /** Other values for a wide photo: see `Wide`. */
  wide?: Wide;
  /** Which part of a photo taller than its box shows when no face is known: 0 its top … 1 its foot (default 0.4). Low values keep heads in. */
  fy?: number;
  /** Set by the design's `keepTop`: the `fy` of a person's photo with no known face. */
  top0?: number;
  /** Set by `expand`: the frame lies on a strip's white paper, or on a card. */
  onPaper?: boolean;
  /** `thin` only, from the top edge to the foot: never made smaller beside a new neighbour, it ends at the edge of its slide instead. */
  slice?: boolean;
  /** Set by the shortcuts: parts of one slide with the same number are one piece, and only move together. */
  set?: number;
  /** `thin` only: edges torn by hand, any of "trbl" (top, right, bottom, left), with the white core of the paper showing. */
  torn?: string;
  /** Hangs on the design's thread (cord or ribbon): its top and turn come from there, and what lies on it goes along. `x`: where it hangs. `y` only says where the parts on it were drawn. */
  hang?: boolean;
  /** The thread passes in front of this photo, not behind it. */
  over?: boolean;
  /** Seen only by the bulbs of a `wire`: bright up to this many units from a lit one, dark beyond, with edges that fall off into the wall. */
  lit?: number;
  /** `lit` only: the photo starts at the wire and follows its curve, and fades out all round with the light: no box to see. The wire can never cross a head. */
  below?: boolean;
  /** `lit` only: a still from the evening. Straight clean edges, deep blue-violet where no bulb reaches, a dark foot for words (`shade` foot: darker and higher). Above its box the room goes on softly to the top of the slide, so the wire need not cross a head. Beside a slide it was not drawn for it ends at the join. */
  night?: boolean;
  /** Set by `aside` (night.ts): the wide box an upright photo stands in, at its right side. Its left edge melts into the dark of that box. */
  in?: { x: number; w: number };
  /** `thin` and `arch` with no edge: stands on a band of the ground, with a shadow where its foot touches. */
  stand?: boolean;
  /** Photos tied to their place by words or a row: a person's photo may only change places with another of the same group (arrange.ts). Unmarked spots are one group. Draws nothing. */
  group?: string;
  /** Layer inside its paint pass; higher is on top. Default: list order. */
  z?: number;
};
/** A window in a sheet: its box from the sheet's top left corner. */
export type Hole = Box & { /** Default: a plain box. */ shape?: 'round' | 'arch' | 'point' };
/** Colour or paper laid on the slide, under the prints. `over`: among the prints instead (a card on a photo). `shadow`: a soft edge shadow. */
export type SheetPart = Box & { kind: 'sheet'; col: string; paper?: boolean; over?: boolean; shadow?: boolean; /** Edges torn by hand, any of "trbl". */ torn?: string; /** Cloth or stone in this colour. */ surface?: Surface; /** Windows cut out of it: the ground shows through. */ holes?: Hole[]; /** As for a photo. */ set?: number; z?: number };
export type TapePart = Box & { kind: 'tape'; col?: string; z?: number };
export type LinePart = { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number; col: string; z?: number };
export type WordPart = {
  kind: 'word';
  /** The slide's number as it is now, in the accent colour and the title face: x, y, size. It goes when the word does. */
  count?: [x: number, y: number, size: number];
  /** Unique on its slide. A middle slide's word is stored as `b3.title`; cover and end words keep a plain key, so those two must differ. */
  key: string;
  label?: [en: string, hi: string];
  text: Three;
  /** The words when a post is started from the person's own photos: true of any photo. All words of a design have it, or none. */
  plain?: Three;
  /** The left, middle or right of the text (by `align`), and the baseline of the first line (the last with `up`). */
  x: number;
  y: number;
  w: number;
  size: number;
  /** Hindi only: times the size, for a big title whose Hindi lines would run into what stands below. */
  hindi?: number;
  /** The room for the real letters, above and below the baseline. They are as large as it allows, up to `size`: tails and Hindi marks move the baseline first, long text takes up to `lines` lines or gets smaller. */
  ink?: [up: number, down: number];
  /** With `ink`: smaller letters stay at the top of the room, not at its baseline. */
  hang?: boolean;
  /** With `ink`: the key of a word whose room meets this one's. Each names the other, and both get smaller together until their letters are clear. */
  apart?: string;
  /** Other values for a wide photo: see `Wide`. */
  wide?: Wide;
  /** Smallest size it may shrink to. Never below MIN_WORD. */
  min?: number;
  lines?: number;
  up?: boolean;
  /** The last three are for big titles, one weight, never slanted: see latin.ts. */
  face: 'hand' | 'serif' | 'sans' | 'mono' | 'display' | 'poster' | 'narrow' | 'finger';
  weight?: number;
  italic?: boolean;
  lead?: number;
  align?: 'left' | 'center' | 'right';
  rot?: number;
  /** Default: the design's ink. */
  col?: string;
  /** Letters set loose: [dx, dy] steps, repeated along the word. */
  loose?: [dx: number, dy: number][];
  /** Painted among the prints: whatever comes later in the list (or has a higher `z`) lies over it. One line, only its foot or one end hidden. */
  under?: boolean;
  z?: number;
  /** Widely spaced: the gap between letters, times the size. Hindi is spaced between words, so its top line stays whole. */
  track?: number;
  /** Letters stacked from top to bottom, middle on `x`, first baseline on `y`; `w` is then the height of the column. */
  vertical?: boolean;
};
/** Shortcuts: each expands to the free parts above before anything is drawn or checked. */
export type PatternPart = { /** As for a photo, for every photo in it. */ group?: string } & (
  | (Box & { kind: 'contact'; cols: number; rows: number; gap: number; bw?: boolean; /** Cells that stay in colour. */ colour?: number[]; /** Lies on its own white paper, with a margin. */ sheet?: boolean })
  | (Box & { kind: 'strip'; n: number; dir: 'down' | 'across'; bw?: boolean })
  | (Box & { kind: 'grid'; /** Column widths and row heights as shares. */ cols: number[]; rows: number[]; gap: number }));

export type FreePart = PhotoPart | SheetPart | TapePart | LinePart | WordPart;
export type Part = FreePart | PatternPart;
export const ABOUT = ['any', 'trip', 'family', 'wedding', 'food', 'friends', 'shop'] as const;
export type About = (typeof ABOUT)[number];
/** One line through all slides. `points` are one slide's worth, from x 0 to 360, repeated on every slide: the last `y` is the first. */
export type Thread = WireEnd & { kind: 'cord' | 'road' | 'ribbon' | 'stitch' | 'wire'; width: number; col: string; /** `wire` only: nails and bulbs of its own for the cover or the end. The nail next to the join stays the same. */ cover?: WireEnd; end?: WireEnd; /** `wire` only: how each middle slide hangs, in turn, so the wire does not repeat. Their first and last nails are the thread's own. */ mids?: WireEnd[]; /** `wire` only: as many bulbs on every slide as the post has slides, evenly apart; `bulbs` then only says which are lit first. */ each?: boolean; /** With `each` only: photos keep clean straight sides and meet at the join, none fades out to its left or right. */ clean?: boolean };
/** For a `wire` the points are nails, none on a join, and the third number says how far it hangs after that nail. `bulbs`: their x places in the order they are lit, one more on each slide, all on the last (wire.ts). */
/** `size`: how large the bulbs are, 1 to 3. `lead`: this slide's newest light hangs by itself, [x, y, size]. */
export type WireEnd = { points: [x: number, y: number, sag?: number][]; bulbs?: number[]; size?: number; lead?: [x: number, y: number, size: number] };
/** Where all shadows of the design fall, in units, for a print lying on the page (`dx` 0, `dy` 3 is a design without it), and how soft they are (1: as without it). */
export type Light = { dx: number; dy: number; soft: number };
export type DesignSlide = {
  parts: Part[];
  /** Middle slides this one makes no sense without (1 the first after the cover), when pages are taken out for few photos: the start of its sentence, the question it answers. A pair names each other. Draws nothing. */
  needs?: number[];
};
/** A strip of colour along the whole post (wall, floor, shelf). */
export type Band = { y: number; h: number; col: string; paper?: boolean; surface?: Surface };
/** fade: colours from the first slide to the last. bands: painted over the paper, in list order. */
export type DrawnGround = { kind: 'fade'; cols: string[] } | { kind: 'bands'; bands: Band[] };
/**
 * One background under all slides, laid out again for the number of slides. `photo`: one optional photo of its own, after all counted photo
 * spots, starting with `sample`. `else` is drawn when the person has none that is good enough (ground.ts).
 * A live design never gains or loses a photo ground: saved drafts would look different.
 */
export type Ground = DrawnGround | { kind: 'photo'; sample: SampleId; /** The height in the photo (0…1) that stays in the middle. */ fy?: number; dim?: number; /** Darkens one end, for light words. */ shade?: 'foot' | 'top'; /** Words on it take whichever of these two colours reads better on the photo really there; an unquiet place also gets a soft glow behind the letters. */ inks?: [dark: string, light: string]; else: DrawnGround };
export type Design = {
  schema: 1;
  id: string;
  name: string;
  nameHi: string;
  /** The name of a post with the `plain` words: true of any photos. Needed when the words have `plain`. */
  plainName?: { en: string; hi: string };
  /** What its words are about. `any`: they are true of any photo, so it may open when a person starts from photos (D-105). A design whose words all have `plain` may too, whatever this says. Left out: something else. */
  about?: About;
  paper: string;
  /** Paper fibres (default true) or a flat colour. */
  fibres?: boolean;
  /** Cloth or stone in the paper's colour, in place of paper. */
  surface?: Surface;
  ink: string;
  accent: string;
  ground?: Ground;
  /** One part at every join: a fold or a window bar (join.ts). */
  join?: Join;
  /** A person's photo with no known face shows its top, not its middle, so heads stay in (a photo spot's own `fy` wins). Every new design sets this. The six from December do not: their pictures are frozen. */
  keepTop?: boolean;
  thread?: Thread;
  light?: Light;
  /** After slides are added or removed, a neighbour's print that was pulled back no longer counts as covering this slide's faces. Every new design sets this. Live ones do not: their drafts are frozen. */
  pulledClear?: boolean;
  /** One slide is a single post. Otherwise: cover, middle slides (these can be added and removed), end. */
  slides: DesignSlide[];
  /**
   * Words for slides the person adds, used in order: the first word of an added slide takes the next one, its other words start empty.
   * Used up: no words, never a repeat. Left out: an added slide repeats its layout's words. `plain`: as for a word; a line without it is left out of a post started from photos.
   * A live design never gains, loses or reorders these: words nobody changed in a draft would no longer be known as the design's own.
   */
  added?: { text: Three; plain?: Three }[];
  /** Sample photos in reading order, one per photo spot (`same` spots take none). Extra ones go to slides the person adds. */
  samples: SampleId[];
};

/** `fy` under `keepTop`: a little below the very top, which is often ceiling or sky. */
export const KEEP_TOP = 0.08;

/** 26 px on a saved slide 1080 wide. */
export const MIN_WORD = (26 * 360) / 1080;
/** A photo covering less than this share of its slide is a small print. */
export const SMALL_SHARE = 0.2;
export const isSmall = (b: Box) => (b.w * b.h) / (360 * 450) < SMALL_SHARE;
