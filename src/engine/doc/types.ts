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
  photo: 0 | 1;
};

/** The text options a doc allows (closed lists; the engine applies them). */
export type TypeSpec = { pairs: TypePair[]; sizes: Size[]; cases: ('normal' | 'upper')[]; aligns: ('start' | 'centre')[] };

export type Layer =
  | { k: 'ground'; fill?: 'tint' | 'mid' | 'deep' | 'paper' }
  | { k: 'photo'; slot: 'item' | 'fixed'; frames?: FrameId[] }
  | { k: 'text'; field: string; role: 'display' | 'body' | 'label'; fit?: { max: number; min: number; lines: number } }
  | { k: 'sticker'; field: string; shape: 'pill' | 'price' }
  | { k: 'shape'; shape: 'rule' | 'leaders' }
  | { k: 'counter' }
  | { k: 'items'; layout: ItemLayout }
  | { k: 'plugin'; name: string; args?: Record<string, string | number | boolean> };

/** Motion as data (M1): enter / settle / loop per layer, defaults per style. */
export type MotionSpec = {
  enter?: 'rise' | 'fade' | 'pop' | 'wipe' | 'type';
  stagger?: number;
  loop?: 'kenburns' | 'breathe' | 'drift' | 'twinkle';
};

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
  /** Head / body / tail layers; the body layers are drawn once per item on a page. */
  head: Layer[];
  body: Layer[];
  tail: Layer[];
  motion?: MotionSpec;
};
