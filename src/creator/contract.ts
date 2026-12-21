/*
 * Creator R1: the B0 contract (docs/team/features/creator-r1.md, "B0 contract"). Types and the few runtime constants every builder shares.
 * Pure: no imports from the app except types, so any file may import this one. Builders do not change it; the lead does.
 *
 * Who owns what (the seams): frames = C (engine/frames-creator.ts), oklch/themeOf = C (creator/oklch.ts), fitText = C (creator/fit.ts),
 * the kit store = A (creator/kitStore.ts), the Look panel / words meter = B, share = D (creator/share.ts), createCreatorDraft = C (creator/draft.ts).
 */
import type { Img } from '../engine/types';
import ids from './contract-ids.json';

/** A rectangle, in the units of whatever it is drawn in. */
export type Box = { x: number; y: number; w: number; h: number };

/** The four ways a Creator post leaves the app. feed45 = 4:5 (1080×1350); the others are 9:16 (1080×1920). */
export type Fmt = 'feed45' | 'status916' | 'reel916' | 'story916';
export type JobId = 'cr-newin' | 'cr-offer' | 'cr-restock' | 'cr-prices' | 'cr-reel' | 'cr-fest';
/** F2: the four factory jobs. Not in `JobId` yet: widening it breaks every Record<JobId,…> (strings-a, caption, feed) that F3/F4 fill per job. When a job's JobDoc lands, move its id into `JobId` and `JOB_IDS` (one line each). */
export type NewJobId = 'cr-reel' | 'cr-love' | 'cr-ba' | 'cr-fest';
export type FrameId = 'bleed' | 'scallop' | 'scallopc' | 'circle' | 'cameo' | 'deckle' | 'print' | 'stack' | 'ticket' | 'stamp' | 'tag' | 'roundel' | 'garland';
export type Swatch = 'tint' | 'mid' | 'deep';
export type Size = 'S' | 'M' | 'L';

/** Build-time pin: the job ids of contract-ids.json are exactly `JobId` (a job added or renamed fails tsc here; template ids and field keys are pinned by qa/r1f2-codec.mjs). */
export const PINNED_JOBS: Record<JobId, unknown> = ids.jobs;

export const JOB_IDS: JobId[] = ['cr-newin', 'cr-offer', 'cr-restock', 'cr-prices', 'cr-reel', 'cr-fest'];
/** Every job a TemplateDoc may name: the live four plus the factory four (validateDoc reads this). */
export const DOC_JOB_IDS: (JobId | NewJobId)[] = [...JOB_IDS, 'cr-reel', 'cr-love', 'cr-ba', 'cr-fest'];
export const FRAME_IDS: FrameId[] = ['bleed', 'scallop', 'scallopc', 'circle', 'cameo', 'deckle', 'print', 'stack', 'ticket', 'stamp', 'tag', 'roundel', 'garland'];

/** Export size of each format, in px. Templates draw in design units (360 wide); the mockups and the checker work at 1080. */
export const FMT_PX: Record<Fmt, { w: number; h: number }> = {
  feed45: { w: 1080, h: 1350 },
  status916: { w: 1080, h: 1920 },
  reel916: { w: 1080, h: 1920 },
  story916: { w: 1080, h: 1920 },
};
/** px of a 1080-wide export per design unit (360 wide). */
export const PX = 3;

/** Motion intensity of a Creator video (D-079): Calm / Lively / Bold; None = a still, no video offered. Absent = Lively (additive: old drafts need no change). */
export type MotionLevel = 'calm' | 'lively' | 'bold' | 'none';
export const MOTIONS: MotionLevel[] = ['calm', 'lively', 'bold', 'none'];

/** The controlled options of a post: Elegant or Bold, photo size, frame and colour swatch. */
export type Look = {
  style: 'elegant' | 'bold';
  size: Size;
  frame: FrameId;
  swatch: Swatch;
  /** Optional overrides (fix-2 S3): the paper of a print / ticket / stamp and the ink of the text (ink applies on a light ground only). Absent = today's look. */
  paper?: string;
  ink?: string;
  /** Motion of the video / reel (fix-2 S3): absent = lively. Read by the motion engine. */
  motion?: MotionLevel;
};

/** The kit's colours, all hex. `seed` is what came from the photos (or the kind's fallback); tint/mid/deep are the three swatches. */
export type KitColour = { seed: string; tint: string; mid: string; deep: string; bold: string; ink: string; paper: string };

export type KitKind = 'food' | 'clothes' | 'beauty' | 'jewellery' | 'creator' | 'other';
export type KitLang = 'en' | 'hinglish' | 'hi';

export type PriceItem = { name: string; price: string };
export type PriceList = { id: string; title: string; items: PriceItem[] };
export const MAX_PRICE_LISTS = 3;
export const MAX_PRICE_ITEMS = 36;

/** The shop kit (one per device, D-066 Q3). Photos are ids into the kit store (own IndexedDB `postique-kit`). */
export type Kit = {
  v: 1;
  name: string;
  kind: KitKind;
  lang: KitLang;
  colour: KitColour;
  /** True while the colour still comes from the photos (the person has not picked one). */
  colourAuto: boolean;
  /** The frame this shop's posts open on. */
  signature: FrameId;
  wa?: { number: string; app: 'wa' | 'wab' | 'both' };
  handle?: string;
  city?: string;
  logoId?: string;
  priceLists: PriceList[];
  photoIds: string[];
};

/** Which colours a theme paints with (see oklch.ts `themeOf`). */
export type Theme = {
  /** The post's background. */
  bg: string;
  /** The ground the photo sits on (what a photo's own edge blends into). */
  ground: string;
  /** The mat: a frame's paper or card colour. */
  mat: string;
  ink: string;
  /** The accent: the brand colour on the ground. */
  acc: string;
  /** The card stack's back card: a light tint of the accent (a faint paper on a dark ground), alpha already decided. */
  stackBack: { color: string; alpha: number };
  /** The paper a print / ticket / stamp is made of. */
  paper: string;
  /** True when the ground is dark, so the ink is light. */
  dark: boolean;
};

/** Per photo slot: is the ORIGINAL at least 1600 px wide (bleed / garland are allowed)? */
/**
 * `preview`: true in the editor canvas, the Preview sheet and Home thumbs (so a template may draw preview-only chips and add pills: "Framed to look sharper",
 * "Add your offer"); false in export / shareRender, where those never appear.
 */
export type CreatorDraw = {
  kit: Kit;
  look: Look;
  fmt: Fmt;
  sharp: boolean[];
  preview?: boolean;
  /** The editor canvas only: preview chips are HTML overlays (creator/chips.tsx), so the engine does not paint its own prompts. */
  htmlChips?: boolean;
  /** fix-2 (S1): the draft's text options, items per frame and per-field visibility; absent = the defaults (DEFAULT_CREATOR_TYPE, 1, all shown). */
  type?: CreatorType;
  perFrame?: number;
  /** R1 fix-3: the layout id picked per photos-per-frame count (absent = each count's default). */
  layout?: Record<number, string>;
  show?: Record<string, boolean>;
  /** M1: set only while a motion video frame is painted (export): where this frame is in its clip. Absent = the settle pose (every still, thumb, checker). */
  mo?: import('../engine/doc/motion').MoClock;
};

/** The 5 type pairs (each has a Devanagari partner), the text options a post offers. */
export type TypePair = 'classic' | 'modern' | 'hand' | 'display' | 'mono';
export const TYPE_PAIRS: TypePair[] = ['classic', 'modern', 'hand', 'display', 'mono'];
/** Text options of a Creator post (fix-2): pair, size (scales the fit max, 26 px floor), case (Latin only), align. */
export type CreatorType = { pair: TypePair; size: Size; case: 'normal' | 'upper'; align: 'start' | 'centre' };
export const DEFAULT_CREATOR_TYPE: CreatorType = { pair: 'classic', size: 'M', case: 'normal', align: 'start' };

/** Items: 1..MAX_ITEMS (seq bodies), shown 1..4 per frame. Item field keys are `${id}.name|price|note` (id = b1, b2 …), one photo slot each. */
export const MAX_ITEMS = 10;
/** `who` (a first name, hidden by default) and `line` (a one-line caption) are Customer love's (F2). */
export const ITEM_FIELDS = ['name', 'price', 'note', 'who', 'line'] as const;
export type ItemField = (typeof ITEM_FIELDS)[number];

/**
 * What a draft remembers of its Creator side (saved in the draft record). The kit itself is never copied in: drafts read the live kit.
 * v2 (fix-2): `type` options, `perFrame` (items per frame, from the job's allowed list), `show` (per-field visibility of optional lines; absent key = shown).
 */
export type CreatorState = { job: JobId; fmt: Fmt; look: Look; type: CreatorType; perFrame: number; show: Record<string, boolean>; /** R1 fix-3: layout id per count; absent = defaults. */ layout?: Record<number, string>; /** S1: 'today' = made from the Today card (its own photo), so Today continues its own draft, not the kit card's. */ src?: 'today' };
/** A new v2 state for a job: the first fields as given, the rest at their defaults. */
export const creatorState = (job: JobId, fmt: Fmt, look: Look, more: Partial<Pick<CreatorState, 'type' | 'perFrame' | 'show' | 'layout' | 'src'>> = {}): CreatorState => ({
  job,
  fmt,
  look,
  type: more.type ?? { ...DEFAULT_CREATOR_TYPE },
  perFrame: more.perFrame ?? 1,
  show: more.show ?? {},
  ...(more.layout && Object.keys(more.layout).length ? { layout: more.layout } : {}),
  ...(more.src === 'today' ? { src: 'today' as const } : {}),
});

/** One of the four jobs: which template draws it in each format, and which Look options it offers. */
export type Job = {
  id: JobId;
  /** Formats this job can be shared as, the first being the one the editor opens on. */
  formats: Fmt[];
  /** Template id per format (they are plain Templates, registered but not in Home's lists while the flag is off). Story shares the Status variant. */
  templateOf: Partial<Record<Fmt, string>>;
  options: { sizes: Size[]; frames: FrameId[]; /** Frames that need a sharp original (auto-mat otherwise). */ needsSharp: FrameId[] };
  /** The Look a new post of this job starts with, for this kit. */
  defaults: (k: Kit) => Look;
  /** Slides per format (missing = 1): the carousel formats that are more than one frame. */
  pages: Partial<Record<Fmt, number>>;
  /** The text fields that take a product or service name (the checker sets a 35-character English / 41-character Hindi name in each: AC-C4). */
  nameKeys: string[];
  /**
   * Example words for the QA checker and the diff sheets ONLY: may be a filled sample ("15% off …"). Never read by createCreatorDraft, Today or the intake: a real
   * draft starts from the template's own day-1 fields and the kit's true facts (X2).
   */
  sample: (k: Kit) => Record<string, string>;
};

/* ------------------------------------------------------------------ marks (the checker's eyes) */

/**
 * What a template tells the checker about what it drew (qa/creator-check.mjs runs check.js's rules over these).
 * Boxes are in 1080-wide px of the post (not design units): `PX` × design units.
 */
export type Mark = {
  kind: 'text' | 'photo' | 'opaque' | 'shade' | 'label' | 'watermark' | 'fit' | 'logo';
  x: number;
  y: number;
  w: number;
  h: number;
  /** text: the string, and its size in px at 1080. */
  text?: string;
  px?: number;
  /** The one loud element of the post (price pill, number, stamp). Exactly one per frame. */
  loud?: boolean;
  /** text: it sits on its own opaque pill / card (`opaque` marks cover it), so text-on-photo is fine. */
  pill?: boolean;
  /** text on a ring: only the floor and safe-zone rules apply (the mockup checker skips svg text in its collision tests). */
  ring?: boolean;
  /** A short name for failure messages. */
  tag?: string;
  /** photo: its exact outline in the same px (a scallop, an oval, a rotated print). Absent = the box. */
  shape?: Path2D;
};

/** Like textLog: while `on`, templates and frames push what they draw. `mark()` is a no-op when off (the normal case). */
export const markLog: { on: boolean; marks: Mark[]; /** design → canvas transform at the start of the template's draw (set by renderFrame while `on`): marks are mapped back through it. */ base: DOMMatrix; /** the pose of the motion part being drawn (post px, set by moPart while `on`): addMark maps its boxes through it so mid-motion checks see the moved box. */ pose: DOMMatrix | null } = {
  on: false,
  pose: null,
  marks: [],
  base: (typeof DOMMatrix !== 'undefined' ? new DOMMatrix() : null) as unknown as DOMMatrix,
};
export function mark(m: Mark) {
  if (markLog.on) markLog.marks.push(m);
}

/** Logs a list of marks (what `drawFrame` returned). */
export const markAll = (ms: Mark[], dx = 0, dy = 0) => markLog.on && ms.forEach((m) => mark(dx || dy ? { ...m, x: m.x + dx, y: m.y + dy, shape: m.shape && shifted(m.shape, dx, dy) } : m));
function shifted(p: Path2D, dx: number, dy: number) {
  const q = new Path2D();
  q.addPath(p, new DOMMatrix().translate(dx, dy));
  return q;
}

/* ------------------------------------------------------------------ the kit store (A owns the implementation) */

export type Side = 'creator' | 'personal';

export interface KitStore {
  /** The stored kit, or null (none made yet, or deleted). */
  get(): Promise<Kit | null>;
  /** The kit as last read or written, synchronously (null before the first read). Rendering uses this: never async in a draw. */
  peek(): Kit | null;
  put(k: Kit): Promise<void>;
  del(): Promise<void>;
  /** Stores photos (2048 px long side, JPEG q85) and returns their ids. */
  addPhotos(f: Blob[], side: Side): Promise<string[]>;
  photo(id: string): Promise<Blob | null>;
  recent(side: Side): Promise<string[]>;
  star(id: string, on: boolean): Promise<void>;
  /** Bytes the kit store holds (counts toward the draft store's MAX_BYTES). */
  usage(): Promise<number>;
  subscribe(fn: (k: Kit | null) => void): () => void;
}

/** What a frame draw hands back (see engine/frames-creator.ts). */
/**
 * What a frame draw hands back. `clip` = the photo's exact shape and `inner` = its box (both in the caller's design units, rotation included in `clip`),
 * `rot` = degrees the whole frame is tilted (print, stack, stamp), `foot` = the caption strip of a print / the stub of a ticket (design units, UNrotated: draw
 * into it through `decorate`, which runs inside the tilt), `marks` = what to tell the checker (post px; shift a carousel slide with `markAll(ms, -slideX*PX)`).
 */
export type FrameResult = { clip: Path2D; inner: Box; rot: number; foot: Box | null; marks: Mark[] };
export type FrameOpts = {
  /** S / M / L: the template sizes `box`; the edge (scallop bump, deckle, hairlines) stays in px so it looks the same at every size. */
  size: Size;
  theme: Theme;
  photo: Img | null | undefined;
  /** The original is ≥ 1600 px wide. `bleed` is only drawn for a sharp photo (a soft one falls back, see `frameFor`). */
  sharp: boolean;
  /** A blurred copy of the photo behind the frame, 30 % (the echo). */
  echo?: boolean;
  zoom?: number;
  /** 0..1 up-and-down position of the crop window (cover's `fy`; default 0.5) and left-and-right (`fx`; default 0.5). */
  fy?: number;
  fx?: number;
  /** Print: tilt in degrees (default −1.6); stamp default 0; set 0 to draw a print straight. */
  rot?: number;
  /** Print: reserve a deeper caption foot. Ticket: where the perforation sits, 0..1 of the height (default 0.76). */
  caption?: boolean;
  fyLine?: number;
  /** Tag frame: how far (px) the string may rise above the frame top (default 260); a template with a number above the frame shortens it. */
  stringRise?: number;
  /** Roundel / garland ornament: petals (default), kites or christmas (roundel only). */
  occasion?: 'rangoli' | 'kites' | 'christmas';
  /** Deckle: the torn edge's seed (default 7). */
  seed?: number;
  /**
   * Called inside the frame's own transform, in 1080-px units local to the frame (origin = the frame's top-left, tilt applied), after the photo:
   * draw a print's caption in `foot`, a ticket's stub, a stamp's denomination. `inner` and `foot` are in the same local px.
   */
  decorate?: (ctx: CanvasRenderingContext2D, local: { w: number; h: number; inner: Box; foot: Box | null }) => void;
};
