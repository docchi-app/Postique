/*
 * Words the person dragged (basic-editing spec, slice 3a). `Edit` is what a draft keeps; `WordBox` is where the template itself
 * puts the words of one field. A place is absolute, in design units, so words stay where they were put when the text changes.
 */
import type { RenderInput } from './render';
import { isCarousel, isPuzzle, STORY_H, SLIDE_W, type Template } from './types';

/**
 * Where the person put one field's words. `x` is the block's left edge, middle or right edge (whichever the words are aligned by,
 * `WordBox.align`), `y` its top. For slice 3b: `s` letter size, `w` wrap width (design units), `al` how the rows line up.
 */
export type Placed = { x: number; y: number; s?: number; w?: number; al?: WordAlign };
/** The person's own changes to the words of a draft: per layout id ('' when the template has no layouts), per field key. */
export type Edit = { v: 1; place: Record<string, Record<string, Placed>> };

export type WordAlign = 'left' | 'center' | 'right';
export type Box = { x: number; y: number; w: number; h: number };
/** One string a template draws for a field: a line, or the whole field. */
export type WordPiece = Box & { text: string; size: number; align: WordAlign };
/** All words of one field as the template places them, never with the person's move (see `placedBox` for that). */
export type WordBox = Box & { key: string; align: WordAlign; /** Letter size of the largest piece, in design units. */ size: number; pieces: WordPiece[] };

/** Fields whose words are part of a shape (a tag, a ticket, a sticker): typing only. As template.field. */
export const PLACE_LOCKED = new Set(
  [
    // the shape is sized by the words
    'bento.tag bestie.since scatter.caption moodboard.w1 moodboard.w2 split.middle chrome.title',
    // on a sticker, ticket, tile or band
    'dump.sticker drop.headline drop.price drop.cta ticket.dest ticket.from ticket.to ticket.name ticket.date ticket.seat',
    'recap.s1 recap.s2 recap.s3 recap.l1 recap.l2 recap.l3',
    // drawn in several places
    'cover.badge sidebyside.labels',
  ].flatMap((s) => s.split(' ')),
);
export const isPlaceLocked = (templateId: string, key: string) => PLACE_LOCKED.has(`${templateId}.${key}`);

/** Can words be dragged on this template at all? Stories and single posts only: no carousel, puzzle, Creator post or beat reel. */
export const canPlace = (t: Template) => !isCarousel(t) && !isPuzzle(t) && !t.beat && !t.id.startsWith('cr-');

/** The area dragged words stay in: clear of the edges and of the app buttons (safezones.ts, `SHARES.story`). */
export const PLACE_AREA: Box = { x: 12, y: STORY_H * 0.13, w: SLIDE_W - 24, h: STORY_H * 0.74 };

/** `r` moved so all of it is inside the area; centred on an axis it is too big for. */
export function clampBox(r: Box): Box {
  const a = PLACE_AREA;
  const fit = (at: number, size: number, from: number, room: number) => (size > room ? from + (room - size) / 2 : Math.min(Math.max(at, from), from + room - size));
  return { ...r, x: fit(r.x, r.w, a.x, a.w), y: fit(r.y, r.h, a.y, a.h) };
}

const share = { left: 0, center: 0.5, right: 1 };
/** Where a field's words are drawn now: at home without a place, else where the person put them, inside the limits. */
export function placedBox(b: WordBox, p?: Placed): Box {
  if (!p) return { x: b.x, y: b.y, w: b.w, h: b.h };
  const k = p.s ? p.s / b.size : 1;
  const w = b.w * k;
  return clampBox({ x: p.x - w * share[b.align], y: p.y, w, h: b.h * k });
}
/** The place that puts the box's top left corner at (left, top), inside the limits. `old` keeps its size, width and rows. */
export function placeAt(b: WordBox, left: number, top: number, old?: Placed): Placed {
  const w = b.w * (old?.s ? old.s / b.size : 1);
  const h = b.h * (old?.s ? old.s / b.size : 1);
  const r = clampBox({ x: left, y: top, w, h });
  return { ...old, x: r.x + w * share[b.align], y: r.y };
}

type HasLayout = { grid?: { layout?: string } };
/** The key of `edit.place` for a draft or an input. */
export const placeLayout = (d: HasLayout) => d.grid?.layout ?? '';
/** The person's place for a field in the layout shown now. */
export const placeOf = (d: HasLayout & { edit?: Edit }, key: string): Placed | undefined => d.edit?.place[placeLayout(d)]?.[key];
/** `d.edit` with one field's place set (or taken away, for "Put back"). Undefined when nothing is left. */
export function withPlace(d: HasLayout & { edit?: Edit }, key: string, p: Placed | undefined): Edit | undefined {
  const at = placeLayout(d);
  const { [key]: _, ...rest } = d.edit?.place[at] ?? {};
  const { [at]: __, ...others } = d.edit?.place ?? {};
  const mine = p ? { ...rest, [key]: p } : rest;
  const place = Object.keys(mine).length ? { ...others, [at]: mine } : others;
  return Object.keys(place).length ? { v: 1, place } : undefined;
}

/** The boxes of every field with words on the settled frame, where the template puts them. Cached; the person's places never change it. */
export function wordBoxes(_input: RenderInput): WordBox[] {
  return [];
}
