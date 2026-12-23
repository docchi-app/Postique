/*
 * Words the person dragged (basic-editing spec, slice 3a). `Edit` is what a draft keeps; `WordBox` is where the template itself
 * puts the words of one field. A place is absolute, in design units, so words stay where they were put when the text changes.
 */
import { cleanText } from './lines';
import type { HomePiece, Move } from './moved';
import { wordRuns, type RenderInput } from './render';
import type { LoggedBox } from './textlog';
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

/** The strings of a field where they are drawn now. */
export function placedPieces(b: WordBox, p?: Placed): Box[] {
  const r = placedBox(b, p);
  const k = b.w > 0 ? r.w / b.w : 1;
  return b.pieces.map((q) => ({ x: r.x + (q.x - b.x) * k, y: r.y + (q.y - b.y) * k, w: q.w * k, h: q.h * k }));
}

/**
 * The field whose words are under a point: the nearest string, then the smallest (a tall title reaches over a small date).
 * `picked`: the selected field, which also answers between its lines, where its ring shows.
 */
export function wordAt(boxes: WordBox[], place: (key: string) => Placed | undefined, x: number, y: number, picked?: string | null, pad = 6): WordBox | undefined {
  const away = (r: Box) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
  const near = (r: Box) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  const hits = boxes.flatMap((b) => placedPieces(b, place(b.key)).filter(near).map((r) => ({ b, away: away(r), area: r.w * r.h })));
  hits.sort((p, q) => p.away - q.away || p.area - q.area);
  return hits[0]?.b ?? boxes.find((b) => b.key === picked && near(placedBox(b, place(b.key))));
}

/** Do these words now lie over those of another field, where the template itself keeps them apart? */
export function liesOnWords(b: WordBox, boxes: WordBox[], place: (key: string) => Placed | undefined): boolean {
  const cover = (a: Box[], c: Box[]) =>
    Math.max(0, ...a.flatMap((p) => c.map((q) => (Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y))) / Math.min(p.w * p.h, q.w * q.h))));
  const mine = placedPieces(b, place(b.key));
  return boxes.some((o) => o !== b && cover(mine, placedPieces(o, place(o.key))) > 0.2 && cover(b.pieces, o.pieces) <= 0.2);
}

/* ---------- Snapping ---------- */

/** How near, in design units, an edge or middle must come to snap. */
const SNAP = 6;
/** A line to show while words are snapped: `x` stands at x = `at`, `y` lies at y = `at`. */
export type SnapLine = { axis: 'x' | 'y'; at: number; from: number; to: number };
/** Which parts of a box may snap on an axis: 0 its start, 0.5 its middle, 1 its end. A drag uses all, a side handle only its own side. */
export type SnapParts = { x: number[]; y: number[] };
const ALL_PARTS: SnapParts = { x: [0, 0.5, 1], y: [0, 0.5, 1] };
const FRAME: Box = { x: 0, y: 0, w: SLIDE_W, h: STORY_H };

/** How far to shift `r` on each axis so it snaps to the canvas middle, its own `home` or `others`, and the lines that show it. Never out of the area. */
export function snapBox(r: Box, home: Box, others: Box[], parts: SnapParts = ALL_PARTS): { dx: number; dy: number; lines: SnapLine[] } {
  const one = (axis: 'x' | 'y') => {
    const [side, cross, depth] = axis === 'x' ? (['w', 'y', 'h'] as const) : (['h', 'x', 'w'] as const);
    let best: { by: number; line: SnapLine } | null = null;
    const look = (to: Box, mine: number[], its: number[]) => {
      for (const p of mine.filter((v) => parts[axis].includes(v)))
        for (const q of its) {
          const at = to[axis] + to[side] * q;
          const by = at - (r[axis] + r[side] * p);
          if (Math.abs(by) > SNAP || (best && Math.abs(by) >= Math.abs(best.by) - 0.01)) continue;
          const there = { ...r, [axis]: r[axis] + by };
          if (Math.abs(clampBox(there)[axis] - there[axis]) > 0.01) continue;
          best = { by, line: { axis, at, from: Math.min(r[cross], to[cross]), to: Math.max(r[cross] + r[depth], to[cross] + to[depth]) } };
        }
    };
    look(FRAME, [0.5], [0.5]);
    look(home, [0.5], [0.5]);
    for (const o of others) {
      look(o, [0.5], [0.5]);
      look(o, [0, 1], [0, 1]);
    }
    return best as { by: number; line: SnapLine } | null;
  };
  const x = one('x');
  const y = one('y');
  return { dx: x?.by ?? 0, dy: y?.by ?? 0, lines: [x, y].flatMap((s) => (s ? [s.line] : [])) };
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

/** The places of a saved draft that this template still understands. Anything else (another version, field or layout, a non-number) is dropped. */
export function readEdit(raw: unknown, t: Template): Edit | undefined {
  const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const e = obj(raw);
  const from = e?.v === 1 && canPlace(t) ? obj(e.place) : null;
  if (!from) return undefined;
  const place: Edit['place'] = {};
  for (const at of ['', ...(t.layouts ?? []).map((l) => l.id)]) {
    const fields = Object.hasOwn(from, at) ? obj(from[at]) : null;
    if (!fields) continue;
    const mine: Record<string, Placed> = {};
    for (const { key } of t.fields) {
      const p = Object.hasOwn(fields, key) ? obj(fields[key]) : null;
      if (!p || !num(p.x) || !num(p.y)) continue;
      mine[key] = {
        x: p.x,
        y: p.y,
        ...(num(p.s) && p.s > 0 ? { s: p.s } : {}),
        ...(num(p.w) && p.w > 0 ? { w: p.w } : {}),
        ...(p.al === 'left' || p.al === 'center' || p.al === 'right' ? { al: p.al } : {}),
      };
    }
    if (Object.keys(mine).length) place[at] = mine;
  }
  return Object.keys(place).length ? { v: 1, place } : undefined;
}

/** The same places, whatever the order they were made in? */
export function sameEdit(a?: Edit, b?: Edit) {
  if (a === b) return true;
  const list = (e?: Edit) =>
    Object.entries(e?.place ?? {})
      .flatMap(([at, fields]) => Object.entries(fields).map(([key, p]) => JSON.stringify([at, key, p.x, p.y, p.s ?? null, p.w ?? null, p.al ?? null])))
      .sort()
      .join();
  return list(a) === list(b);
}

/* ---------- Finding the words of a field ---------- */

// Letters to swap in, rarest first; `ø` when a text uses the whole alphabet.
const LATIN = 'xzqjkvwybpgfmucdlhrsnioatø';
const HINDI = 'ङञढझठघफछथ';
const DEVA = /[ऀ-ॿ]/;

/** Changes every letter and digit of a text into one that no field uses (`all`), so none of its own words is left. Case and marks stay. */
function swapper(own: string, all: string): (s: string) => string {
  const used = all.toLowerCase();
  const free = (set: string) => [...set].find((c) => !used.includes(c)) ?? [...set].find((c) => !own.toLowerCase().includes(c)) ?? set[set.length - 1];
  const latin = free(LATIN);
  const hindi = free(HINDI);
  const digit = free('8069354712');
  return (s) =>
    s.replace(/[\p{L}\p{Nd}]/gu, (c) => {
      if (/\d/.test(c)) return digit === c ? String((+c + 1) % 10) : digit;
      if (DEVA.test(c)) return /\p{Nd}/u.test(c) ? String.fromCharCode(0x966 + +digit) : hindi;
      return c !== c.toLowerCase() ? latin.toUpperCase() : latin;
    });
}

const mid = (a: Box, b: Box) => Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);

/** The strings of `a` that `b` no longer has. Of equal strings, the ones nearest to `b`'s are taken as kept. */
function goneFrom(a: LoggedBox[], b: LoggedBox[]): LoggedBox[] {
  const left = new Set(a);
  for (const s of new Set(b.map((x) => x.text))) {
    const pairs = b.filter((x) => x.text === s).flatMap((y) => a.filter((x) => x.text === s).map((x) => ({ x, y, d: mid(x, y) })));
    pairs.sort((p, q) => p.d - q.d);
    const done = new Set<LoggedBox>();
    for (const { x, y } of pairs) {
      if (!left.has(x) || done.has(y)) continue;
      left.delete(x);
      done.add(y);
    }
  }
  return [...left];
}

type Found = { boxes: WordBox[]; /** Every string of the frame, with its field (none: a fixed label). */ all: (WordPiece & { key?: string })[] };
const found = new Map<string, Found>();
// words measured before their font arrived must be measured again
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => found.clear());
/** For the lab: how many times the words were looked for (a drag must not add to it). */
export const placeStats = { finds: 0 };

function find(input: RenderInput): Found {
  const text = cleanText(input.text);
  const id = JSON.stringify([input.template.id, text, input.grid, input.type, input.accent, input.photos.map((p) => p && [Math.round((p.w / p.h) * 100), !!p.ph])]);
  const old = found.get(id);
  if (old) return old;
  placeStats.finds++;
  const keys = Object.keys(text).filter((k) => text[k]?.trim());
  const all = Object.values(text).join(' ');
  const runs = wordRuns(
    { ...input, text },
    ['', ...keys].map((key) => {
      if (!key) return { text, swap: (s: string) => s };
      const swap = swapper(text[key], all);
      const other = swap(text[key]);
      // nothing to swap (an emoji, a dash): a letter instead
      return { text: { ...text, [key]: other === text[key] ? 'x' : other }, swap };
    }),
  );
  const a = runs[0];
  const owner = new Map<LoggedBox, string>();
  keys.forEach((key, i) => {
    for (const b of goneFrom(a, runs[i + 1])) if (!b.decor && b.text.trim() && !owner.has(b)) owner.set(b, key);
  });
  // the same words again inside a fixed line ("THANK YOU, 2026" below recap's big year) stay with that line
  const plain = (v: string) => v.replace(/[^\p{L}\p{M}\p{N}]+/gu, '').toLowerCase();
  for (const key of keys) {
    const mine = a.filter((b) => owner.get(b) === key);
    const own = plain(text[key]);
    if (own && mine.some((b) => plain(b.text) === own)) for (const b of mine) if (plain(b.text) !== own && plain(b.text).includes(own)) owner.delete(b);
  }
  const pieces = a.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, text: b.text, size: b.size ?? 0, align: b.align ?? 'left', key: owner.get(b) }));
  const boxes = keys.flatMap((key): WordBox[] => {
    const mine = pieces.filter((p) => p.key === key).map(({ key: _, ...p }) => p);
    if (!mine.length) return [];
    const x = Math.min(...mine.map((p) => p.x));
    const y = Math.min(...mine.map((p) => p.y));
    return [{ key, x, y, w: Math.max(...mine.map((p) => p.x + p.w)) - x, h: Math.max(...mine.map((p) => p.y + p.h)) - y, align: mine[0].align, size: Math.max(...mine.map((p) => p.size)), pieces: mine }];
  });
  const out = { boxes, all: pieces };
  if (found.size > 40) found.clear();
  found.set(id, out);
  return out;
}

/** The boxes of every field with words on the settled frame, where the template puts them. Cached; the person's places never change it. */
export function wordBoxes(input: RenderInput): WordBox[] {
  return canPlace(input.template) ? find(input).boxes : [];
}

/** For `renderFrame`: every string of the frame with the move of its field. Null when no word of this layout was dragged. */
export function homePieces(input: RenderInput): HomePiece[] | null {
  const mine = input.edit?.place[placeLayout(input)];
  if (!mine || !canPlace(input.template)) return null;
  const keys = Object.keys(mine).filter((k) => !isPlaceLocked(input.template.id, k));
  if (!keys.length) return null;
  const { boxes, all } = find(input);
  const moves = new Map<string, Move>();
  for (const b of boxes) {
    if (!keys.includes(b.key)) continue;
    const r = placedBox(b, mine[b.key]);
    const k = b.w > 0 ? r.w / b.w : 1;
    moves.set(b.key, { k, x: r.x - k * b.x, y: r.y - k * b.y });
  }
  return moves.size ? all.map((p) => ({ ...p, move: p.key ? moves.get(p.key) : undefined })) : null;
}
