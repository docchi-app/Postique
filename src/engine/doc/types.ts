/*
 * Creator fix-2: TemplateDoc schema 1, TYPES ONLY (compile-free stubs so S1 engine and S3 UI can start in parallel; S1 adds validate/compile on top).
 * A doc is plain JSON: no code, no eval, no URLs. Behaviour that JSON cannot say is a named plugin (≤150 lines each, reviewed).
 * Owner: S0 (shape changes go through the lead).
 */
import type { FrameId, Fmt, ItemField, JobId, Size, TypePair } from '../../creator/contract';

export type DocFormat = Fmt;
export type ItemLayout = 'hero' | 'duo' | 'trio' | 'grid4' | 'list';

/** Items: how many a post takes and how many sit on one frame. */
export type ItemsSpec = {
  min: number;
  max: number;
  /** Items per frame: the default, and the ones the Items panel offers (subset of 1..4). */
  perPage: { default: number; allowed: number[] };
  /** Words of one item (keys of `${id}.${key}` in the draft); `optional` ones can be hidden with `show`. */
  fields: { key: ItemField; label: [string, string]; optional?: boolean; multiline?: boolean; placeholder?: [string, string] }[];
  /** Photos per item (0 = rows without photos, e.g. a price list). */
  /** 2 = a pair per item (Before/after): photos `2i` (before) and `2i+1` (after) of item i; layouts come from `pairLayouts.ts`. */
  photo: 0 | 1 | 2;
  /** Photos that belong to the post, not to an item (a price list's band photo): `photo` layers with `of: 'fixed'` and `index` read them. They come first in the photo slots. */
  fixed?: number;
};

/** The text options a doc allows (closed lists; the engine applies them). */
export type TypeSpec = { pairs: TypePair[]; sizes: Size[]; cases: ('normal' | 'upper')[]; aligns: ('start' | 'centre')[] };

/** Crop of a photo layer's source before the frame fits it: fractions of the source height cut from the top and bottom (0..0.3). Pure and still. */
export type PhotoCrop = { top: number; bottom: number };
/** A rectangle in POST px (1080 wide; 1350 or 1920 high), the units the mockups use. */
export type PBox = { x: number; y: number; w: number; h: number };
/** Colour roles a layer may use; the engine resolves them from the theme (never a hex). */
export type ColRole = 'ink' | 'ink2' | 'paper' | 'acc' | 'onAcc';
/** A document word: a post-wide field (cover/end words, e.g. the Restock stamp word). */
export type DocField = { key: string; label: [string, string]; multiline?: boolean; placeholder?: [string, string]; optional?: boolean };

/**
 * Layers, drawn in order. A layer with `when` draws only if that shared field is filled (`'field'`) or empty (`'!field'`).
 * Text fields: `of: 'item'` reads item `item` (0-based) of the page (name | price | note), otherwise a shared field key.
 */
/** `'field'` / `'!field'`: a shared (or item-0) word is filled / empty. Object form (all given keys must hold): `items` = how many items this page has ('1' or '2+'), `frame` = the frame that will be drawn after auto-mat ('bleed' or '!bleed'), `kit: 'wa'` = the kit has a WhatsApp number. */
export type When = string | { items?: '1' | '2+'; frame?: string; kit?: 'wa'; /** Festival: the layer draws only when the user typed or picked a date (shared field `date`). */ date?: true };
export type Layer = { when?: When; /** S4: `grow` takes freed height, `move` sits below it, `foot` only follows a missing WhatsApp number. */ flow?: 'grow' | 'move' | 'foot'; /** M1: names a part in `motion.parts` (its move); the layer's box is the part's extent. */ part?: string } & (
  | { k: 'ground'; fill?: 'bg' | 'paper'; grain?: boolean }
  | { k: 'photo'; box: PBox | 'full'; of?: 'item' | 'fixed'; index?: number; /** Photo pair: which photo of the item (0 = before, 1 = after); only with `items.photo: 2`. */ half?: 0 | 1; /** Customer love: cut the chat header / input bar off before the frame fit. */ crop?: PhotoCrop; /** Card tilt in degrees (−4..4), applied to the framed photo. */ tilt?: number; /** Chat cards: the picture's top and bottom fade into its own background inside the frame's window, so a message cut by the frame ends softly. */ fade?: true; /** `top-line`: hide the first bubble row (sender name line), a per-card switch (`show.hideName`); no drag box this round (D-093). */ blur?: 'top-line'; frames?: FrameId[]; zoom?: number; /** Product Reel: extra zoom multiplier on odd beat segments (the same photo reframes on alternate beats). */ alt?: number; /** The print frame's tilt in degrees (default -1.6; Restock's D-A4 polaroid leans the other way). */ rot?: number; shade?: 'bottom' | 'top' | 'both'; /** Height of the bottom shade as a fraction of the page (default 0.4); the Product Reel's headline sits higher. */ shadeH?: number; /** The print frame's hand-set foot line: the typed `label` (else "new in ✦") left, the month right. */ caption?: 'newIn' }
  | { k: 'text'; field: string; of?: 'item'; item?: number; role: 'display' | 'body' | 'label'; box: PBox; fit?: { max: number; min: number; lines: number }; col?: ColRole; weight?: number; pill?: boolean; loud?: boolean; hideEmpty?: boolean; /** A word that fits on one line sits at the foot of its box, next to what follows it (Product Reel's name over its price). */ sink?: true; /** A price pill set after the last line of this text (Restock "name  ₹480"): `paper` = paper-filled (on a photo), else outlined in ink. */ trail?: { field: string; h: number; paper?: boolean } }
  | { k: 'sticker'; field: string; of?: 'item'; item?: number; shape: 'pill' | 'price'; at: { x: number; y: number; anchor?: 'left' | 'right' | 'center' }; h: number; loud?: boolean; outline?: boolean; /** Solid in both styles (New in's price pill, D-A4). */ solid?: boolean; /** A price only: the widest it may be; wider is scaled down. */ maxW?: number }
  | { k: 'shape'; shape: 'rule' | 'leaders' | 'vrule'; box: PBox; col?: ColRole }
  | { k: 'wordmark'; x: number; y: number; size: number; maxW?: number; col?: ColRole; pill?: boolean }
  | { k: 'cta'; y: number }
  | { k: 'counter'; at: { x: number; y: number } }
  | { k: 'items'; layout: ItemLayout; /** S2: 2+ items draw the end-screen boxes (endslots.ts). */ end?: true; /** S4: the photos take the area minus their words. */ fill?: true; /** F2: the items are photo PAIRS (`items.photo: 2`): pairLayouts.ts draws them, the pick is `draft.layout[n]` as for photo layouts. */ pair?: true; /** F3: the items are chat screenshot cards (Customer love): chatLayouts.ts draws them, the pick is `draft.layout[n]`. */ chat?: true; /** F5: names the Look sheet's layout family (`registerLayoutFamily`) so the Layout row offers this doc's own layouts (pair / chat); set with `pair` / `chat`. */ family?: 'pair' | 'chat'; /** R1 fix-3: the engine's layout table (and the Look sheet's Layout row) applies; absent = the doc keeps its default layout for every count. */ layouts?: boolean; /** with `layouts`: the Full-bleed layout is not offered (the doc has its own full-bleed frame and headline/stamp spots) */ noFull?: boolean; /** with `layouts`: ids (`id` = every count, `n:id` = one count) this doc cannot fit (the Offer ticket); the Look sheet does not offer them */ skip?: string[]; area?: PBox; loud?: 'price' | 'name' | false; /** A plugin that draws the items itself (the Price list's menu rows, the Offer card); the engine's own cells are skipped. */ plugin?: string; args?: Record<string, string | number | boolean> }
  | { k: 'plugin'; name: string; box?: PBox; args?: Record<string, string | number | boolean> }
);

/** Motion as data (M1): the parts that move (the template's signature move); every other layer rises in softly. See engine/doc/motion.ts. */
export type MotionSpec = import('./motion').MotionData;

/** A change point of a video format for the TC Schedule (compile.ts maps these onto `beat.changes`; the doc only declares). */
export type ChangeDeclDoc = { kind: 'photo' | 'frame' | 'text' | 'step' | 'end'; scope: 'full' | 'local'; /** Seconds, template timing (no music). */ at: number; keep: 'must' | 'may'; land?: 'down' | 'beat'; /** The template animates this change itself: the Schedule lands it but paints no transition. */ own?: true; /** `item`: one decl per filled item. */ per?: 'item' };

export type TemplateDoc = {
  schema: 1;
  /** Template id: the id of a variant in `contract-ids.json` (never renamed). */
  id: string;
  job: JobId;
  format: DocFormat;
  items: ItemsSpec;
  type: TypeSpec;
  /** Frame ids this job offers, preferred order first (≥7 for a photo job). */
  frames: FrameId[];
  /** Post-wide words (cover/end), keyed by name. Item words are `items.fields`. */
  fields?: DocField[];
  /** Head / tail pages (usually none) and the body page: the body layers are drawn once per PAGE, and its `items` layer lays out that page's items. */
  head: Layer[];
  body: Layer[];
  tail: Layer[];
  motion?: MotionSpec;
  /** reel916 / status916 video only: the change points (F2 schema; compile does not read them until F5). */
  changes?: ChangeDeclDoc[];
  /** The tail page exists only when this holds (read live, like the Price list's page count): `{ kit: 'wa' }` = the kit has a WhatsApp number. Words typed in the draft cannot decide it (the slide count is not a function of the words). */
  tailWhen?: { kit: 'wa' };
  /** reel916 only: seconds with no music, and the beat plan (a Reel is a story template timed by beats; it has no seq pages). */
  duration?: number;
  beat?: import('../types').Template['beat'];
};
