/*
 * Words the person dragged (basic-editing spec, slice 3a). `Edit` is what a draft keeps; `WordBox` is where the template itself
 * puts the words of one field. A place is absolute, in design units, so words stay where they were put when the text changes.
 */
import { takesEnter } from './enter';
import { NEEDS_SHARP } from './doc/frames';
import { cleanText, oneSpaced } from './lines';
import type { HomePiece, Move } from './moved';
import { printKey, slideView, wordRuns, type RenderInput, type View } from './render';
import { fontPx, type LoggedBox } from './textlog';
import { graphemes, words } from './text';
import { defaultSeq, seqFields, seqOfLength, slideOfKey, slidesOf } from './seq';
import { isCarousel, isPuzzle, SLIDE_H, STORY_H, SLIDE_W, type Field, type Template } from './types';

/**
 * Where the person put one field's words. `x` is the block's left edge, middle or right edge (whichever the words are aligned by,
 * `WordBox.align`), `y` its top. For slice 3b: `s` letter size, `w` wrap width (design units), `al` how the rows line up.
 * `r`: turned by so many degrees, clockwise (missing: straight). `x` and `y` are then where that same point lies once turned, so
 * words typed later grow along the turned line and nothing else shifts.
 */
export type Placed = { x: number; y: number; s?: number; w?: number; al?: WordAlign; r?: number; /** Creator only: what `x` was measured by (the post's Align may change later). Missing: the template's own. */ a?: WordAlign };
/** The person's own changes to the words of a draft: per layout id ('' when the template has no layouts), per field key. */
export type Edit = {
  v: 1;
  place: Record<string, Record<string, Placed>>;
  /** Set by the screen on the input of a frame drawn while words are being dragged or sized, never kept in a draft: their shadow is not chosen anew (shade.ts). */
  live?: true;
};

export type WordAlign = 'left' | 'center' | 'right';
export type Box = { x: number; y: number; w: number; h: number };
/** One string a template draws for a field: a line, or the whole field. */
export type WordPiece = Box & { text: string; size: number; align: WordAlign; font?: string; fw?: number };
/** All words of one field as the template places them, never with the person's move (see `placedBox` for that). */
export type WordBox = Box & { key: string; align: WordAlign; /** Creator: `placeAt` stores the alignment. */ creator?: true; /** The area these words stay in (`placeArea`). */ area: Box; /** Letter size of the largest piece, in design units. */ size: number; pieces: WordPiece[]; /** With a wrap width: the strings as the template itself breaks them. */ own?: WordPiece[] };

/** Fields whose words are part of a shape (a tag, a ticket, a sticker): typing only. As template.field; without the slide's id in a carousel. */
export const PLACE_LOCKED = new Set(
  [
    // the shape is sized by the words
    'bento.tag bestie.since scatter.caption moodboard.w1 moodboard.w2 split.middle chrome.title',
    // on a sticker, ticket, tile or band
    'dump.sticker drop.headline drop.price drop.cta ticket.dest ticket.from ticket.to ticket.name ticket.date ticket.seat',
    'recap.s1 recap.s2 recap.s3 recap.l1 recap.l2 recap.l3',
    // drawn in several places
    'cover.badge sidebyside.labels',
    // carousels: an arrow and an underline are drawn around the words
    'w0-dump.note',
    // the highlighter swipe behind the title stays where it is
    'w0-tips.title',
    // on a torn scrap of paper drawn for the words, which would stay behind empty
    'w5-torn.title w5-torn.date w5-torn.note',
    // Creator, for every format of the post: the badge or tag is sized by the words (`price` everywhere, see `isPlaceLocked`)
    'cr-ba.before cr-ba.after',
    // on the paper card drawn for it, which would stay behind empty
    'd-two-days-udaipur.title d-two-days-udaipur.close d-two-days-udaipur.sign',
    'd-two-days-udaipur-b.title d-two-days-udaipur-b.close',
    // on a stamp; the price badge follows the name
    'cr-restock.word cr-restock.name',
    // rows with a dotted line to the price
    'cr-prices.name cr-prices.note cr-prices.line cr-prices.who',
  ].flatMap((s) => s.split(' ')),
);
/** Fields that can be moved and sized but get no side handles, besides those that take no Enter (enter.ts). As template.field. */
export const SIDE_LOCKED = new Set<string>([
  // draws two rows at most and drops the rest
  'magrid.headline',
]);
const isCreator = (templateId: string) => templateId.startsWith('cr-');
/** The field of a key: words shown on several Creator slides have one place per kind of slide, `head@body` (also `@head`, `@tail`). */
export const fieldOfKey = (key: string) => key.replace(/@(head|body|tail)$/, '');
/** The words a key stands for (`head@body` has its own only while line breaks or test letters are put in, see `pageWords` in doc/compile.ts). */
const textOf = (text: Record<string, string>, key: string) => text[key] ?? text[fieldOfKey(key)] ?? '';
/** As listed: `b3.note` of a variable-slide carousel is `note`, on every slide and in every format of a Creator post. */
const listed = (templateId: string, key: string) => `${isCreator(templateId) ? templateId.replace(/-(feed45|status916|reel916)$/, '') : templateId}.${fieldOfKey(key).replace(/^b\d+\./, '')}`;
export const isPlaceLocked = (templateId: string, key: string) => PLACE_LOCKED.has(listed(templateId, key)) || (isCreator(templateId) && listed(templateId, key).endsWith('.price'));
const perFrameOf = (input: Pick<RenderInput, 'template' | 'creator'>) => Math.max(1, input.creator?.perFrame ?? input.template.seq?.perPage ?? 1);
/** Words the print frame writes by hand as well (`printCaption` in doc/draw.ts, a photo layer with `caption`), as template.field: one drag would move both. */
const ON_PRINT = new Set(['cr-newin.label']);
/**
 * Is the post drawn on the print, and are these words on it too? Full bleed and garland fall back to the kit's own frame for a soft photo (`autoFrameDoc`;
 * cr-newin offers every frame). The place is one for all slides, so one soft photo is enough.
 */
export const isOnPrint = (input: Pick<RenderInput, 'template' | 'creator'>, key: string) => {
  const c = input.creator;
  if (!c || !ON_PRINT.has(listed(input.template.id, key))) return false;
  const soft = NEEDS_SHARP.includes(c.look.frame) && (!c.sharp.length || c.sharp.includes(false));
  return (soft ? (NEEDS_SHARP.includes(c.kit.signature) ? 'print' : c.kit.signature) : c.look.frame) === 'print';
};
/** Locked as the post is now: also words that are on the print too, and an item's words with two or more items per frame (after a reorder they would lie on another item's photo). Their places wait. */
export const isLockedNow = (input: Pick<RenderInput, 'template' | 'creator'>, key: string) =>
  isPlaceLocked(input.template.id, key) || isOnPrint(input, key) || (isCreator(input.template.id) && /^b\d+\./.test(key) && perFrameOf(input) > 1);

const KINDS = ['head', 'body', 'tail'] as const;
const every = new WeakMap<Template, Map<string, Field>>();
/** Every field a post of this template can have: with its most slides in a variable-slide carousel (`t.fields` holds only the default number). */
function fieldsOf(t: Template): Map<string, Field> {
  if (!t.seq && !isCreator(t.id)) return new Map(t.fields.map((f) => [f.key, f]));
  let m = every.get(t);
  if (m) return m;
  const list = t.seq ? seqFields(t, seqOfLength(t.seq, t.seq.max)) : t.fields;
  // Creator: a field that is not an item's is shown on several slides, one place per kind of slide
  m = new Map(list.flatMap((f): [string, Field][] => (isCreator(t.id) && !f.key.includes('.') ? KINDS.map((k) => [`${f.key}@${k}`, f]) : [[f.key, f]])));
  every.set(t, m);
  return m;
}

/** Do this field's words get side handles (a wrap width)? */
export function hasSides(t: Template, key: string) {
  const f = fieldsOf(t).get(key);
  return !!f && takesPlaces(t) && !isPlaceLocked(t.id, key) && !SIDE_LOCKED.has(listed(t.id, key)) && takesEnter(t.id, f);
}

/** Can words be dragged on this template at all? For the screen; stories, single posts, the `defineSeq` carousels, Creator posts and Statuses; no puzzle, Creator Reel, older carousel or beat reel. */
export const canPlace = (t: Template) => takesPlaces(t);
/** Does the engine move words here? The above and the variable-slide carousels (`defineSeq`, Creator posts and Statuses), not Creator Reels and the older carousels. */
export const takesPlaces = (t: Template) => (!isCarousel(t) || !!t.seq) && !isPuzzle(t) && !t.beat && (!isCreator(t.id) || !!t.seq);

/** The area dragged words stay in: clear of the edges and of the app buttons (safezones.ts, `SHARES.story`). */
export const PLACE_AREA: Box = { x: 12, y: STORY_H * 0.13, w: SLIDE_W - 24, h: STORY_H * 0.74 };

/** The frame words are placed on: one slide of a carousel, else the whole picture. Places, boxes and snap lines count from its corner. */
export const placeFrame = (t: Template): Box => ({ x: 0, y: 0, w: SLIDE_W, h: isCarousel(t) ? (t.seq?.slideH ?? SLIDE_H) : STORY_H });
/** The area dragged words stay in on this template: a 4:5 slide has no app buttons on it, only its edges are kept clear. */
export function placeArea(t: Template): Box {
  const { h } = placeFrame(t);
  return h === STORY_H ? PLACE_AREA : { x: 12, y: 12, w: SLIDE_W - 24, h: h - 24 };
}

/** `r` moved so all of it is inside the area `a`; centred on an axis it is too big for. */
export function clampBox(r: Box, a: Box = PLACE_AREA): Box {
  const fit = (at: number, size: number, from: number, room: number) => (size > room ? from + (room - size) / 2 : Math.min(Math.max(at, from), from + room - size));
  return { ...r, x: fit(r.x, r.w, a.x, a.w), y: fit(r.y, r.h, a.y, a.h) };
}

/* ---------- Turned words ----------
   A turned block is handled as its straight box and an angle, turned round the middle of the box. */

type Point = { x: number; y: number };
/** (x, y) turned by `r` degrees, clockwise on the picture. */
export function turnBy(x: number, y: number, r: number): Point {
  const a = (r * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { x: x * c - y * s, y: x * s + y * c };
}
/** Whole degrees from -179 to 180. */
export function turnOf(r: number): number {
  const d = ((Math.round(r) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}
/** The straight box round `b` once it is turned by `r` degrees. */
export function boundsOf(b: Box, r = 0): Box {
  if (!r) return b;
  const a = (r * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  const w = b.w * c + b.h * s;
  const h = b.w * s + b.h * c;
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
}
/** `clampBox` for a box that is drawn turned by `r` degrees. */
export function clampTurned(b: Box, r = 0, a: Box = PLACE_AREA): Box {
  if (!r) return clampBox(b, a);
  const o = boundsOf(b, r);
  const to = clampBox(o, a);
  return { ...b, x: b.x + to.x - o.x, y: b.y + to.y - o.y };
}
/** The point of the picture seen from a box turned by `r`: where it would lie if the box were straight. */
export function unturn(p: Point, b: Box, r = 0): Point {
  if (!r) return p;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const q = turnBy(p.x - cx, p.y - cy, -r);
  return { x: cx + q.x, y: cy + q.y };
}

const share = { left: 0, center: 0.5, right: 1 };
/**
 * How much larger than at home a field's words are drawn: the person's own size, but no larger than fits the area. The stored `s`
 * stays, so words that got too long for it (no line breaks there: a field without side handles) grow back when some are deleted.
 */
function scaleOf(b: WordBox, p?: Placed): number {
  const k = straightScale(b, p);
  if (!p?.r) return k;
  // turned words may reach out of the area where straight ones do not
  const o = boundsOf({ x: 0, y: 0, w: b.w * k, h: b.h * k }, p.r);
  return k * Math.min(1, Math.max(b.area.w, b.w * k) / o.w, Math.max(b.area.h, b.h * k) / o.h);
}
function straightScale(b: WordBox, p?: Placed): number {
  if (!p?.s) return 1;
  const k = p.s / b.size;
  const a = b.area;
  const fits = Math.min(a.w / b.w, a.h / b.h);
  // a wrapped line may be up to one unit too wide (`wrapOf`): its letters stay as asked
  return b.w * k > a.w + 1 || b.h * k > a.h + 1 ? Math.min(k, fits) : k;
}
/** Where a field's words are drawn now: at home without a place, else where the person put them, inside the limits. Turned words: their straight box, to be turned by `p.r` round its middle. */
export function placedBox(b: WordBox, p?: Placed): Box {
  if (!p) return { x: b.x, y: b.y, w: b.w, h: b.h };
  const k = scaleOf(b, p);
  const w = b.w * k;
  const at = share[p.a ?? b.align];
  if (p.r) {
    const h = b.h * k;
    const c = turnBy(w * (0.5 - at), h / 2, p.r);
    return clampTurned({ x: p.x + c.x - w / 2, y: p.y + c.y - h / 2, w, h }, p.r, b.area);
  }
  return clampBox({ x: p.x - w * at, y: p.y, w, h: b.h * k }, b.area);
}
/** The place that puts the box's top left corner at (left, top), inside the limits. `old` keeps its size, width, rows and turn. */
export function placeAt(b: WordBox, left: number, top: number, old?: Placed): Placed {
  const k = scaleOf(b, old);
  const w = b.w * k;
  const h = b.h * k;
  if (old?.r) {
    const r = clampTurned({ x: left, y: top, w, h }, old.r, b.area);
    const c = turnBy(w * (share[b.align] - 0.5), -h / 2, old.r);
    return { ...old, x: r.x + w / 2 + c.x, y: r.y + h / 2 + c.y, ...(b.creator ? { a: b.align } : {}) };
  }
  const r = clampBox({ x: left, y: top, w, h }, b.area);
  return { ...old, x: r.x + w * share[b.align], y: r.y, ...(b.creator ? { a: b.align } : {}) };
}

/** The rows of a block: strings side by side (or one over the other, a shadow) are one row. Top to bottom. */
export function rowsOf(b: WordBox): WordPiece[][] {
  const rows: WordPiece[][] = [];
  for (const p of [...b.pieces].sort((q, r) => q.y + q.h / 2 - r.y - r.h / 2)) {
    const last = rows[rows.length - 1]?.[0];
    if (last && Math.abs(last.y + last.h / 2 - p.y - p.h / 2) < 0.4 * Math.min(last.size, p.size)) rows[rows.length - 1].push(p);
    else rows.push([p]);
  }
  return rows;
}
/** How far each string goes sideways, at home size, so the rows line up as asked. */
function rowShifts(b: WordBox, al?: WordAlign): Map<WordPiece, number> {
  const out = new Map<WordPiece, number>();
  if (al)
    for (const row of rowsOf(b)) {
      const x = Math.min(...row.map((q) => q.x));
      const w = Math.max(...row.map((q) => q.x + q.w)) - x;
      for (const q of row) out.set(q, b.x + (b.w - w) * share[al] - x);
    }
  return out;
}

/** The strings of a field where they are drawn now (turned words: as they lie in the straight box). */
export function placedPieces(b: WordBox, p?: Placed): Box[] {
  const shift = rowShifts(b, p?.al);
  const r = placedBox(b, p);
  const k = b.w > 0 ? r.w / b.w : 1;
  return b.pieces.map((q) => ({ x: r.x + (q.x + (shift.get(q) ?? 0) - b.x) * k, y: r.y + (q.y - b.y) * k, w: q.w * k, h: q.h * k }));
}

/** The spaces between neighbours in a row: a widely spaced title is one thing, not its letters. Never wider than two letter heights. */
function spaces(rs: Box[]): Box[] {
  const s = [...rs].sort((a, b) => a.x - b.x);
  return s.flatMap((a) => {
    const b = s.find((q) => q.x > a.x && Math.abs(q.y - a.y) < a.h / 2);
    const w = b ? b.x - a.x - a.w : 0;
    return w > 0 && w <= 2 * a.h ? [{ x: a.x + a.w, y: a.y, w, h: a.h }] : [];
  });
}

/**
 * The field whose words are under a point: the nearest string, then the smallest (a tall title reaches over a small date).
 * `picked`: the selected field, which also answers between its lines, where its ring shows.
 */
export function wordAt(boxes: WordBox[], place: (key: string) => Placed | undefined, x: number, y: number, picked?: string | null, pad = 6): WordBox | undefined {
  const away = (r: Box, q: Point) => Math.hypot(Math.max(r.x - q.x, 0, q.x - r.x - r.w), Math.max(r.y - q.y, 0, q.y - r.y - r.h));
  const near = (r: Box, q: Point) => q.x >= r.x - pad && q.x <= r.x + r.w + pad && q.y >= r.y - pad && q.y <= r.y + r.h + pad;
  const seen = boxes.map((b) => {
    const p = place(b.key);
    const box = placedBox(b, p);
    return { b, p, box, at: unturn({ x, y }, box, p?.r) };
  });
  const hits = seen.flatMap(({ b, p, at }) => placedPieces(b, p).filter((r) => near(r, at)).map((r) => ({ b, away: away(r, at), area: r.w * r.h })));
  hits.sort((p, q) => p.away - q.away || p.area - q.area);
  // Only where no words answer, so a word lying in another field's space keeps its tap.
  const between = () => seen.find(({ b, p, at }) => spaces(placedPieces(b, p)).some((r) => near(r, at)))?.b;
  return hits[0]?.b ?? between() ?? seen.find((o) => o.b.key === picked && near(o.box, o.at))?.b;
}

/** Do these words now lie over those of another field, where the template itself keeps them apart? */
export function liesOnWords(b: WordBox, boxes: WordBox[], place: (key: string) => Placed | undefined): boolean {
  const cover = (a: Box[], c: Box[]) =>
    Math.max(0, ...a.flatMap((p) => c.map((q) => (Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y))) / Math.min(p.w * p.h, q.w * q.h))));
  const mine = placedPieces(b, place(b.key));
  const turn = place(b.key)?.r;
  const box = placedBox(b, place(b.key));
  const over = (o: WordBox) => {
    const p = place(o.key);
    const its = placedPieces(o, p);
    if (!turn && !p?.r) return cover(mine, its);
    // how much of the smaller string lies in the other, by points spread over it
    const [A, B] = [{ box, r: turn }, { box: placedBox(o, p), r: p?.r }];
    const part = (a: Box, from: typeof A, c: Box, to: typeof A) => {
      let n = 0;
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 5; j++) {
          const q = unturn(unturn({ x: a.x + (a.w * (i + 0.5)) / 12, y: a.y + (a.h * (j + 0.5)) / 5 }, from.box, -(from.r ?? 0)), to.box, to.r);
          if (q.x > c.x && q.x < c.x + c.w && q.y > c.y && q.y < c.y + c.h) n++;
        }
      return n / 60;
    };
    return Math.max(0, ...mine.flatMap((a) => its.map((c) => (a.w * a.h <= c.w * c.h ? part(a, A, c, B) : part(c, B, a, A)))));
  };
  return boxes.some((o) => o !== b && over(o) > 0.2 && cover(b.own ?? b.pieces, o.own ?? o.pieces) <= 0.2);
}

/* ---------- Snapping ---------- */

/** How near, in design units, an edge or middle must come to snap. */
const SNAP = 6;
/** A line to show while words are snapped: `x` stands at x = `at`, `y` lies at y = `at`. */
export type SnapLine = { axis: 'x' | 'y'; at: number; from: number; to: number };
/** Which parts of a box may snap on an axis: 0 its start, 0.5 its middle, 1 its end. A drag uses all, a side handle only its own side. */
export type SnapParts = { x: number[]; y: number[] };
const ALL_PARTS: SnapParts = { x: [0, 0.5, 1], y: [0, 0.5, 1] };

/** How far to shift `r` on each axis so it snaps to the canvas middle, its own `home` or `others`, and the lines that show it. Never out of the area. `t`: the template (missing: a story). */
export function snapBox(r: Box, home: Box, others: Box[], parts: SnapParts = ALL_PARTS, t?: Template): { dx: number; dy: number; lines: SnapLine[] } {
  const frame = t ? placeFrame(t) : { x: 0, y: 0, w: SLIDE_W, h: STORY_H };
  const area = t ? placeArea(t) : PLACE_AREA;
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
          if (Math.abs(clampBox(there, area)[axis] - there[axis]) > 0.01) continue;
          best = { by, line: { axis, at, from: Math.min(r[cross], to[cross]), to: Math.max(r[cross] + r[depth], to[cross] + to[depth]) } };
        }
    };
    look(frame, [0.5], [0.5]);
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

type HasLayout = { grid?: { layout?: string }; creator?: { fmt: string } };
/** The formats of a Creator post, each with places of its own. */
const CREATOR_AT = ['feed45', 'status916'];
/** The key of `edit.place` for a draft or an input: its layout, or the format of a Creator post. */
export const placeLayout = (d: HasLayout) => (d.creator ? (d.creator.fmt === 'story916' ? 'status916' : d.creator.fmt) : (d.grid?.layout ?? ''));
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

/** `edit` without the places of body slide `id`, in every layout: the slide was taken out, and "+" gives its id again to a new one. */
export function withoutSlide(edit: Edit | undefined, id: string): Edit | undefined {
  if (!edit) return undefined;
  const place = Object.fromEntries(
    Object.entries(edit.place).flatMap(([at, mine]) => {
      const left = Object.entries(mine).filter(([k]) => !k.startsWith(id + '.'));
      return left.length ? [[at, Object.fromEntries(left)]] : [];
    }),
  );
  return Object.keys(place).length ? { v: 1, place } : undefined;
}

/** The places of a saved draft that this template still understands. Anything else (another version, field or layout, a non-number) is dropped. */
export function readEdit(raw: unknown, t: Template): Edit | undefined {
  const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const e = obj(raw);
  // a Creator Reel moves nothing itself, but keeps the places of the post it came from
  const from = e?.v === 1 && (takesPlaces(t) || isCreator(t.id)) ? obj(e.place) : null;
  if (!from) return undefined;
  const place: Edit['place'] = {};
  for (const at of isCreator(t.id) ? CREATOR_AT : ['', ...(t.layouts ?? []).map((l) => l.id)]) {
    const fields = Object.hasOwn(from, at) ? obj(from[at]) : null;
    if (!fields) continue;
    const mine: Record<string, Placed> = {};
    // a Creator Reel lacks some words of its post: any well-formed key waits there for the way back
    const known = isCreator(t.id) && !t.seq ? Object.keys(fields).filter((k) => /^(b\d+\.\w+|\w+@(head|body|tail))$/.test(k)) : fieldsOf(t).keys();
    for (const key of known) {
      const p = Object.hasOwn(fields, key) ? obj(fields[key]) : null;
      if (!p || !num(p.x) || !num(p.y)) continue;
      mine[key] = {
        x: p.x,
        y: p.y,
        ...(num(p.s) && p.s > 0 ? { s: p.s } : {}),
        ...(num(p.w) && p.w > 0 && num(p.s) && p.s > 0 ? { w: p.w } : {}),
        ...(num(p.r) && turnOf(p.r) ? { r: turnOf(p.r) } : {}),
        ...(p.al === 'left' || p.al === 'center' || p.al === 'right' ? { al: p.al } : {}),
        ...(isCreator(t.id) && (p.a === 'left' || p.a === 'center' || p.a === 'right') ? { a: p.a } : {}),
      };
    }
    if (Object.keys(mine).length) place[at] = mine;
  }
  return Object.keys(place).length ? { v: 1, place } : undefined;
}

/**
 * The app changed the layout itself (it follows the photos): the person's places come along, for every field with no place of
 * its own in the new one. Copies, so moving words in one layout leaves the other. Locks are per template, so none differ.
 */
export function carryPlaces(e: Edit | undefined, from: string, to: string): Edit | undefined {
  const old = e?.place[from];
  if (!e || !old) return e;
  return { ...e, place: { ...e.place, [to]: { ...structuredClone(old), ...e.place[to] } } };
}

/** The places with the item ids `from` (in display order) renamed to b1, b2 …, as a Creator post's words are on the way to a Reel. Places of other items go. */
export function renumberPlaces(e: Edit | undefined, from: string[]): Edit | undefined {
  if (!e) return undefined;
  const to = new Map(from.map((id, i) => [id, `b${i + 1}`]));
  const place = Object.fromEntries(
    Object.entries(e.place).flatMap(([at, mine]) => {
      const left = Object.entries(mine).flatMap(([k, p]): [string, Placed][] => {
        const id = /^b\d+(?=\.)/.exec(k)?.[0];
        return !id ? [[k, p]] : to.has(id) ? [[to.get(id)! + k.slice(id.length), p]] : [];
      });
      return left.length ? [[at, Object.fromEntries(left)]] : [];
    }),
  );
  return Object.keys(place).length ? { v: 1, place } : undefined;
}

/** The same places, whatever the order they were made in? */
export function sameEdit(a?: Edit, b?: Edit) {
  if (a === b) return true;
  const list = (e?: Edit) =>
    Object.entries(e?.place ?? {})
      .flatMap(([at, fields]) => Object.entries(fields).map(([key, p]) => JSON.stringify([at, key, p.x, p.y, p.s ?? null, p.w ?? null, p.al ?? null, p.a ?? null, p.r ?? null])))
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

/* One slide of a carousel is looked at alone (`slide`, its place in the post): only it is drawn, only its own fields are changed, and
   everything found is in the slide's own units. The strip position is added in `homePieces`, for drawing. */
type On = number | undefined;
const seqOf = (input: RenderInput) => input.seq ?? defaultSeq(input.template.seq!);
/** The fields whose words each slide shows. Creator: the shared ones first, so a joined line belongs to them. */
function keysBySlide(input: RenderInput): string[][] {
  const t = input.template;
  const per = perFrameOf(input);
  const cr = isCreator(t.id);
  const tpl = !cr || per === (t.seq!.perPage ?? 1) ? t : { ...t, seq: Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(t.seq!), perPage: { value: per } }) as NonNullable<Template['seq']> };
  return slidesOf(tpl, seqOf(input), input.wrapped?.text ?? input.text).map((ps) => [
    ...(cr ? (t.seq!.shared ?? []).map((f) => `${f.key}@${ps[0].kind}`) : []),
    ...ps.flatMap((p) => p.slide.fields.map((f) => (p.id ? `${p.id}.${f.key}` : f.key))),
  ]);
}
const keysOn = (input: RenderInput, i: number) => keysBySlide(input)[i] ?? [];
/** The slides a key is on: one, or for `head@body` every body slide. */
export const slidesOfKey = (input: RenderInput, key: string) => keysBySlide(input).flatMap((ks, i) => (ks.includes(key) ? [i] : []));
const kitIds = new WeakMap<object, number>();
let kitSeq = 0;
/** What a Creator post's look depends on, for cache keys (without the clock of a motion frame: words are looked up on the settled one). */
export function creatorKey(c: RenderInput['creator']) {
  if (!c) return null;
  const { kit, mo: _, ...rest } = c;
  return [kitIds.get(kit) ?? (kitIds.set(kit, ++kitSeq), kitSeq), rest];
}
/** The input of the settled frame. */
export const settled = (input: RenderInput): RenderInput => (input.creator?.mo ? { ...input, creator: { ...input.creator, mo: undefined } } : input);
/** The slide a field is on. Undefined: this template has no slides, or not this one now (its slide was taken out). */
const slideOn = (input: RenderInput, key: string): On => {
  if (!input.template.seq) return undefined;
  if (isCreator(input.template.id)) return slidesOfKey(input, key)[0];
  const i = slideOfKey(input.template, seqOf(input), key);
  return i < 0 ? undefined : i;
};
/** The slides with a place (no slides: `undefined`, the whole picture); with `view`, only those it shows. */
function slidesWith(input: RenderInput, mine: Record<string, Placed>, view?: View): On[] {
  if (!input.template.seq) return [undefined];
  const at = isCreator(input.template.id)
    ? new Set(keysBySlide(input).flatMap((ks, i) => (ks.some((k) => Object.hasOwn(mine, k)) ? [i] : [])))
    : new Set(Object.keys(mine).map((k) => slideOn(input, k)).filter((i) => i !== undefined));
  return [...at].filter((i) => !view || ((i + 1) * SLIDE_W > view.x && i * SLIDE_W < view.x + view.w)).sort((a, b) => a - b);
}
/** The input as slide `i` needs it: our line breaks only in its own words, so nothing done on another slide asks for a new look. */
export function forSlide(input: RenderInput, i: On): RenderInput {
  const w = input.wrapped;
  if (i === undefined || !w) return input;
  const own = keysOn(input, i).filter((k) => w.keys.includes(k));
  return { ...input, text: { ...w.text, ...Object.fromEntries(own.map((k) => [k, input.text[k]])) }, wrapped: own.length ? { keys: own, text: w.text } : undefined };
}

function find(whole: RenderInput, slide?: On): Found {
  const input = settled(forSlide(whole, slide));
  const text = cleanText(input.text, input.wrapped?.keys);
  const id = JSON.stringify([input.template.id, text, input.wrapped?.keys, input.grid, input.type, input.accent, slide, input.seq, creatorKey(input.creator), input.photos.map((p) => p && [Math.round((p.w / p.h) * 100), !!p.ph]), printKey(input)]);
  const old = found.get(id);
  if (old) return old;
  placeStats.finds++;
  const here = slide === undefined ? Object.keys(text) : keysOn(input, slide);
  const keys = here.filter((k) => textOf(text, k).trim());
  const all = here.map((k) => textOf(text, k)).join(' ');
  const runs = wordRuns(
    { ...input, text },
    ['', ...keys].map((key) => {
      if (!key) return { text, swap: (s: string) => s };
      const words = textOf(text, key);
      const swap = swapper(words, all);
      const other = swap(words);
      // nothing to swap (an emoji, a dash): a letter instead
      return { text: { ...text, [key]: other === words ? 'x' : other }, swap };
    }),
    slide,
  );
  const a = runs[0];
  const owner = new Map<LoggedBox, string>();
  keys.forEach((key, i) => {
    for (const b of goneFrom(a, runs[i + 1])) if (!b.decor && b.text.trim() && !owner.has(b)) owner.set(b, key);
  });
  // the same words again inside a fixed line ("THANK YOU, 2026" below recap's big year) stay with that line
  const plain = (v: string) => v.replace(/[^\p{L}\p{M}\p{N}]+/gu, '').toLowerCase();
  // (a Creator line joined from several fields stays one block, moved by its first field)
  for (const key of isCreator(input.template.id) ? [] : keys) {
    const mine = a.filter((b) => owner.get(b) === key);
    const own = plain(text[key]);
    if (own && mine.some((b) => plain(b.text) === own)) for (const b of mine) if (plain(b.text) !== own && plain(b.text).includes(own)) owner.delete(b);
  }
  const pieces = a.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, text: b.text, size: b.size ?? 0, align: b.align ?? 'left', font: b.font, fw: b.fw, key: owner.get(b) }));
  const boxes = keys.flatMap((key): WordBox[] => {
    const mine = pieces.filter((p) => p.key === key).map(({ key: _, ...p }) => p);
    if (!mine.length) return [];
    const x = Math.min(...mine.map((p) => p.x));
    const y = Math.min(...mine.map((p) => p.y));
    return [{ key, ...(isCreator(input.template.id) ? { creator: true as const } : {}), area: placeArea(input.template), x, y, w: Math.max(...mine.map((p) => p.x + p.w)) - x, h: Math.max(...mine.map((p) => p.y + p.h)) - y, align: mine[0].align, size: Math.max(...mine.map((p) => p.size)), pieces: mine }];
  });
  const out = { boxes, all: pieces };
  if (found.size > 80) found.clear();
  found.set(id, out);
  return out;
}

/* ---------- Wrap width ---------- */

let pen: CanvasRenderingContext2D | null = null;
/** Measures a string as the template draws this piece (its font, case and letter spacing), in design units at letter size `s`. */
function ruler(q: WordPiece, s: number) {
  const g = (pen ??= document.createElement('canvas').getContext('2d')!);
  const upper = q.text !== q.text.toLowerCase() && q.text === q.text.toUpperCase();
  const parts = (v: string) => (DEVA.test(v) ? words(v) : graphemes(v)).length - 1;
  const raw = (v: string) => ((g.font = q.font ?? ''), g.measureText(v).width);
  const n = parts(q.text);
  const gap = n > 0 && q.fw ? (q.fw - raw(q.text)) / n : 0;
  const k = s / fontPx(q.font ?? '');
  return (v: string) => {
    const x = upper ? v.toUpperCase() : v;
    return (raw(x) + gap * parts(x)) * k;
  };
}
const HAS_LETTER = /[\p{L}\p{N}]/u;
/** Breaks at spaces only; the person's own breaks stay. */
function breakAt(text: string, width: number, of: (s: string) => number) {
  return text
    .split('\n')
    .flatMap((para) => {
      const out: string[] = [];
      for (const w of oneSpaced(para).split(' ')) {
        const last = out[out.length - 1];
        // a mark ("&", an emoji) never stands on a line of its own: it could not be told from the template's own marks
        if (last !== undefined && (of(`${last} ${w}`) <= width || !HAS_LETTER.test(w) || !HAS_LETTER.test(last))) out[out.length - 1] = `${last} ${w}`;
        else out.push(w);
      }
      return out;
    })
    .join('\n');
}

const biggest = (b: WordBox) => b.pieces.reduce((a, q) => (q.size > a.size ? q : a));
const withText = (input: RenderInput, text: Record<string, string>, key: string, v: string): RenderInput => {
  const old = input.wrapped;
  return { ...input, text: { ...input.text, [key]: v }, wrapped: { keys: [...(old?.keys ?? []), key], text: old?.text ?? text } };
};
const wraps = new Map<string, string | null>();
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => wraps.clear());

/** The words of a field with our breaks for its size and wrap width; null when the template's own lines stay. */
function wrapOf(base: RenderInput, b: WordBox, p: Placed, slide: On): string | null {
  const area = b.area;
  if (!p.s || !hasSides(base.template, b.key)) return null;
  // sized words without a width of their own still never run out of the picture
  if (!p.w && b.w * (p.s / b.size) <= area.w + 1) return null;
  const width = Math.min(p.w ?? area.w, area.w);
  const text = textOf(base.text, b.key);
  const q = biggest(b);
  const id = JSON.stringify([base.template.id, base.grid, base.type, slide, base.seq, creatorKey(base.creator), b.key, text, q.font, q.fw, q.text, q.size, p.s, width]);
  const old = wraps.get(id);
  if (old !== undefined) return old;
  const of = ruler(q, p.s);
  let out = breakAt(text, width + 0.5, of);
  // what the template really draws has the last word: a template may set the lines in another font or add marks
  for (let i = 0, aim = width; i < 4; i++) {
    const now = find(withText(base, base.wrapped?.text ?? base.text, b.key, out), slide).boxes.find((x) => x.key === b.key);
    const w = now ? now.w * (p.s / now.size) : 0;
    if (w <= width + 1) break;
    aim *= Math.min(0.97, width / w);
    const next = breakAt(text, aim, of);
    if (next === out && !out.split('\n').some((l) => l.includes(' '))) break;
    out = next;
  }
  if (wraps.size > 300) wraps.clear();
  wraps.set(id, out);
  return out;
}

/** The places that count now: in this layout or format, without those of locked words. */
function placesNow(input: RenderInput): Record<string, Placed> | undefined {
  const mine = input.edit?.place[placeLayout(input)];
  return mine && isCreator(input.template.id) ? Object.fromEntries(Object.entries(mine).filter(([k]) => !isLockedNow(input, k))) : mine;
}
/** The input with line breaks put into the words of every field that has a wrap width. The same input when there is none. `view`: only of the slides it shows. */
export function withWraps(input: RenderInput, view?: View): RenderInput {
  const mine = placesNow(input);
  if (!mine || input.wrapped || !takesPlaces(input.template) || !Object.values(mine).some((p) => p.s)) return input;
  const base = { ...input, text: cleanText(input.text) };
  let out = input;
  for (const i of slidesWith(input, mine, view))
    for (const b of find(base, i).boxes) {
      const p = Object.hasOwn(mine, b.key) && !out.wrapped?.keys.includes(b.key) ? mine[b.key] : undefined;
      const v = p ? wrapOf(base, b, p, i) : null;
      if (v !== null) out = withText(out, input.text, b.key, v);
    }
  return out;
}

/** The boxes as drawn with the wraps of `input.edit`, and where the template puts the words without any. */
function homes(input: RenderInput, slide: On): { base: Found; now: Found; wrapped: string[] } {
  const w = forSlide(withWraps(input, slide === undefined ? undefined : slideView(input.template, slide)), slide);
  const base = find({ ...w, text: w.wrapped?.text ?? w.text, wrapped: undefined }, slide);
  return { base, now: w.wrapped ? find(w, slide) : base, wrapped: w.wrapped?.keys ?? [] };
}

/**
 * The boxes of every field with words on the settled frame, where the template puts them. Cached; a dragged place never changes them.
 * A field with a wrap width is given with its own lines, so pass the input with the `edit` that `placedBox` is asked about.
 * Carousels: the boxes of slide `slide` (0 = the cover), in that slide's own units. Always pass it there: one slide is quick, a strip is not.
 */
export function wordBoxes(input: RenderInput, slide?: number): WordBox[] {
  if (!takesPlaces(input.template) || (input.template.seq && slide === undefined)) return [];
  const { base, now, wrapped } = homes(input, input.template.seq ? slide : undefined);
  return base.boxes.map((b) => {
    const mine = wrapped.includes(b.key) && now.boxes.find((x) => x.key === b.key);
    return mine ? { ...mine, own: b.pieces } : b;
  });
}

/** For `renderFrame`: every string of the frame with the move of its field. Null when no word of this layout was dragged. Carousels: of the slides with a place that `view` shows. */
export function homePieces(input: RenderInput, view?: View): HomePiece[] | null {
  const mine = placesNow(input);
  if (!mine || !takesPlaces(input.template)) return null;
  const keys = Object.keys(mine).filter((k) => !isPlaceLocked(input.template.id, k));
  if (!keys.length) return null;
  const all = slidesWith(input, Object.fromEntries(keys.map((k) => [k, mine[k]])), view).flatMap((slide) => {
    const found = piecesOn(input, mine, keys, slide) ?? [];
    if (slide === undefined) return found;
    const X = slide * SLIDE_W;
    return found.map((p) => ({ ...p, slide, x: p.x + X, move: p.move && { ...p.move, ...slideMove(p.move, X) } }));
  });
  return all.length ? all : null;
}
/** A move worked out in a slide's own units, for the slide that starts at `X` on the strip. */
function slideMove(m: Move, X: number): { x: number; y: number } {
  if (!m.r) return { x: m.x + X - m.k * X, y: m.y };
  const q = turnBy(m.k * X, 0, m.r);
  return { x: m.x + X - q.x, y: m.y - q.y };
}
function piecesOn(input: RenderInput, mine: Record<string, Placed>, keys: string[], slide: On): HomePiece[] | null {
  const { base, now, wrapped } = homes(input, slide);
  const moves = new Map<string, (p: WordPiece) => Move>();
  for (const b of now.boxes) {
    const own = keys.includes(b.key);
    // more lines in one field make some templates shift another: that one stays where it was
    const was = wrapped.includes(b.key) ? b : (base.boxes.find((x) => x.key === b.key) ?? b);
    if (!own && (was === b || isPlaceLocked(input.template.id, b.key) || was.pieces.length !== b.pieces.length)) continue;
    const r = own ? placedBox(was, mine[b.key]) : was;
    const k = b.w > 0 ? r.w / b.w : 1;
    if (!own && Math.abs(r.x - b.x) + Math.abs(r.y - b.y) + Math.abs(k - 1) < 0.05) continue;
    const shift = rowShifts(b, own ? mine[b.key].al : undefined);
    const turn = own ? mine[b.key].r : undefined;
    if (turn) {
      // straight first, then turned round the middle of the box
      const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
      moves.set(b.key, (p) => {
        const q = turnBy(r.x + k * ((shift.get(p) ?? 0) - b.x) - cx, r.y - k * b.y - cy, turn);
        return { k, x: cx + q.x, y: cy + q.y, r: turn, key: b.key };
      });
      continue;
    }
    moves.set(b.key, (p) => ({ k, x: r.x + k * ((shift.get(p) ?? 0) - b.x), y: r.y - k * b.y, ...(own ? { key: b.key } : {}) }));
  }
  if (!moves.size) return null;
  // the pieces of `all` are copies: find each one's twin in its box
  return now.all.map((p) => {
    const twin = p.key ? now.boxes.find((b) => b.key === p.key)?.pieces.find((q) => q.x === p.x && q.y === p.y && q.text === p.text) : undefined;
    return { ...p, move: p.key ? moves.get(p.key)?.(twin ?? p) : undefined };
  });
}

/* ---------- For the screen: size, side handles, line up ---------- */

const fieldBox = (input: RenderInput, key: string, p: Placed | undefined) => {
  const at = { ...input, edit: withPlace(input, key, p) };
  if (!isCreator(input.template.id)) return wordBoxes(at, slideOn(input, key)).find((b) => b.key === key);
  // a repeated word: the first slide that draws it
  for (const i of slidesOfKey(input, key)) {
    const b = wordBoxes(at, i).find((x) => x.key === key);
    if (b) return b;
  }
  return undefined;
};
/** The smallest letter: 26 px in the saved file (1080 px across). */
export const MIN_LETTER = (26 * SLIDE_W) / 1080 + 0.01;

/** The letter size a field is drawn with now (smaller than its `s` when the words no longer fit at that size). */
export const sizeNow = (b: WordBox, p?: Placed) => b.size * scaleOf(b, p);

/** Smallest and largest letter size of a field, with the wrap width it has now. Looks a few times: ask once, when a pinch or drag of a corner starts. */
export function sizeRange(input: RenderInput, key: string): { min: number; max: number } | null {
  const p = placeOf(input, key);
  const home = fieldBox(input, key, undefined);
  if (!home) return null;
  const area = home.area;
  const small = Math.min(...home.pieces.map((q) => q.size));
  const min = (MIN_LETTER * home.size) / small;
  const room = Math.min((area.w * home.size) / home.w, (area.h * home.size) / home.h);
  let max = Math.min(home.size * 6, p?.w ? home.size * 6 : room);
  // turned words: up to where their corners reach the end of the area
  const inside = (w: number, h: number, by: number) => {
    const o = boundsOf({ x: 0, y: 0, w, h }, p?.r);
    return o.w <= area.w + by && o.h <= area.h + by;
  };
  if (p?.r && !p.w) {
    const o = boundsOf({ x: 0, y: 0, w: home.w, h: home.h }, p.r);
    max = Math.min(max, (area.w * home.size) / o.w, (area.h * home.size) / o.h);
  }
  if (p?.w) {
    const fits = (s: number) => {
      const at = { ...p, s };
      const b = fieldBox(input, key, at);
      return !!b && b.w * (s / b.size) <= area.w + 0.5 && b.h * (s / b.size) <= area.h + 0.5 && (!p.r || inside(b.w * (s / b.size), b.h * (s / b.size), 0.5));
    };
    if (!fits(max)) {
      let lo = min;
      for (let i = 0; i < 9; i++) {
        const mid = (lo + max) / 2;
        if (fits(mid)) lo = mid;
        else max = mid;
      }
      max = lo;
    }
  }
  return { min, max: Math.max(min, max) };
}

/** The place of a field at letter size `s`, grown or shrunk around the middle of its box. Pass the `range` asked at the start of the gesture. */
export function resized(input: RenderInput, key: string, s: number, range = sizeRange(input, key)): Placed | undefined {
  const p = placeOf(input, key);
  const b = fieldBox(input, key, p);
  if (!b || !range) return p;
  const from = placedBox(b, p);
  const mid = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  const next: Placed = { ...(p ?? { x: 0, y: 0 }), s: Math.min(Math.max(s, range.min), range.max) };
  const to = fieldBox(input, key, next) ?? b;
  const r = placedBox(to, next);
  return placeAt(to, mid.x - r.w / 2, mid.y - r.h / 2, next);
}

/**
 * Narrowest and widest wrap width of a field at the size it has now. Narrowest is the longest word, or where the rows would be
 * higher than the whole area. Null: no side handles.
 */
export function widthRange(input: RenderInput, key: string): { min: number; max: number; room: Room } | null {
  const p = placeOf(input, key);
  const b = hasSides(input.template, key) ? fieldBox(input, key, p) : undefined;
  if (!b) return null;
  // as drawn: quote marks and a tilt make the block wider than its longest word
  const thin: Placed = { ...(p ?? { x: 0, y: 0 }), s: p?.s ?? b.size, w: 1 };
  const least = fieldBox(input, key, thin);
  let min = Math.min(b.area.w, least ? least.w * (thin.s! / least.size) : b.w);
  const from = placedBox(b, p);
  const room = Math.max(from.h, b.area.h) + 0.5;
  const now = boundsOf(from, p?.r);
  const fits = (w: number) => {
    const to = fieldBox(input, key, { ...thin, w });
    if (!to || !p?.r) return !to || to.h * (thin.s! / to.size) <= room;
    const o = boundsOf({ x: 0, y: 0, w: to.w * (thin.s! / to.size), h: to.h * (thin.s! / to.size) }, p.r);
    return o.w <= Math.max(now.w, b.area.w) + 0.5 && o.h <= Math.max(now.h, b.area.h) + 0.5;
  };
  if (min < from.w && !fits(min)) {
    let hi = from.w;
    for (let i = 0; i < 7; i++) {
      const mid = (min + hi) / 2;
      if (fits(mid)) hi = mid;
      else min = mid;
    }
    min = hi;
  }
  // turned words keep their first row and grow along their own way down
  return { min, max: b.area.w, room: p?.r ? { up: 0, down: Infinity } : roomRound(input, key, from) };
}

/** How far a block can grow up and down before it reaches other words or the end of its area. */
type Room = { up: number; down: number };
/** Kept free between a block that grows and other words, where there is that much. */
const WORD_GAP = 8;
/** The room above and below `box`, where a field's words are now: to the nearest string over or under it, of another field or fixed. */
function roomRound(input: RenderInput, key: string, box: Box): Room {
  const area = placeArea(input.template);
  const out: Room = { up: box.y - area.y, down: area.y + area.h - box.y - box.h };
  const mine = placesNow(input) ?? {};
  // words shown on several slides have one place: they mind their neighbours on each
  for (const slide of !input.template.seq ? [undefined] : isCreator(input.template.id) ? slidesOfKey(input, key) : [slideOn(input, key)]) {
    const boxes = wordBoxes(input, slide);
    if (!boxes.some((b) => b.key === key)) continue;
    const others = [
      ...boxes.filter((b) => b.key !== key).flatMap((b) => {
        const p = isPlaceLocked(input.template.id, b.key) ? undefined : mine[b.key];
        return p?.r ? [boundsOf(placedBox(b, p), p.r)] : placedPieces(b, p);
      }),
      ...homes(input, slide).now.all.filter((q) => !q.key && HAS_LETTER.test(q.text)),
    ];
    for (const o of others) {
      if (Math.min(o.x + o.w, box.x + box.w) <= Math.max(o.x, box.x)) continue;
      const above = o.y + o.h / 2 < box.y + box.h / 2;
      const gap = above ? box.y - o.y - o.h : o.y - box.y - box.h;
      // these already lie on each other: no side to keep clear
      if (gap < -0.5 * Math.min(o.h, box.h)) continue;
      const side = above ? 'up' : 'down';
      out[side] = Math.min(out[side], gap - WORD_GAP);
    }
  }
  return out;
}
/**
 * How far the top of a block goes up when it becomes `more` higher: away from what is nearest, and past the room there is on that
 * side the rest goes to the other. Always the same for the same `more`, so nothing jumps while a finger drags.
 */
function growUp({ up, down }: Room, more: number): number {
  if (more <= 0) return down < up ? more : 0;
  const [far, near] = [Math.max(0, up, down), Math.max(0, Math.min(up, down))];
  const away = more <= far ? more : Math.max(far, more - near);
  return down < up ? away : more - away;
}

/**
 * The place of a field after its `side` was pulled so the wrap width is `w`: the letters keep their size, the other side stays.
 * More rows grow away from the nearest other words or edge (`growUp`), fewer give the room back the same way. `range`: as asked when
 * the drag started. Only the place that comes out is kept, so drafts made before look as they did.
 */
export function pulled(input: RenderInput, key: string, side: 'left' | 'right', w: number, range = widthRange(input, key)): Placed | undefined {
  const p = placeOf(input, key);
  const b = fieldBox(input, key, p);
  if (!b || !range) return p;
  const from = placedBox(b, p);
  const next: Placed = { ...(p ?? { x: 0, y: 0 }), s: p?.s ?? b.size, w: Math.min(Math.max(w, range.min), range.max) };
  const to = fieldBox(input, key, next) ?? b;
  const r = placedBox(to, next);
  const at = { x: side === 'right' ? from.x : from.x + from.w - r.w, y: from.y - growUp(range.room, r.h - from.h) };
  if (p?.r) {
    // the same step, seen along the turned rows
    const [dx, dy] = [at.x + r.w / 2 - from.x - from.w / 2, at.y + r.h / 2 - from.y - from.h / 2];
    const q = turnBy(dx, dy, p.r);
    return placeAt(to, at.x + q.x - dx, at.y + q.y - dy, next);
  }
  return placeAt(to, at.x, at.y, next);
}
/** How wide a turned block can be pulled at one side before a corner leaves its area. */
export function roomAlong(b: WordBox, from: Box, side: 'left' | 'right', r: number): number {
  const ends = (w: number) => {
    const d = turnBy(((side === 'right' ? 1 : -1) * (w - from.w)) / 2, 0, r);
    const box = { x: from.x + from.w / 2 + d.x - w / 2, y: from.y + d.y, w, h: from.h };
    const to = clampTurned(box, r, b.area);
    return Math.hypot(to.x - box.x, to.y - box.y) < 0.01;
  };
  let [lo, hi] = [from.w, Math.max(from.w, b.area.w)];
  for (let i = 0; i < 12; i++) {
    const w = (lo + hi) / 2;
    if (ends(w)) lo = w;
    else hi = w;
  }
  return lo;
}

/** Angles words like to stop at: straight and upright from a little further away than the slanted ones. */
export function snapTurn(r: number): { r: number; on: boolean } {
  const near = (step: number, pad: number) => {
    const to = Math.round(r / step) * step;
    return Math.abs(r - to) <= pad ? { r: turnOf(to), on: true } : null;
  };
  return near(90, 4) ?? near(45, 2.5) ?? { r: turnOf(r), on: false };
}
/** The place of a field turned to `r` degrees round the middle of its box. Straight again at its own place: undefined, as if never moved. */
export function turned(b: WordBox, p: Placed | undefined, r: number): Placed | undefined {
  const from = placedBox(b, p);
  const { r: _, ...rest } = p ?? { x: 0, y: 0 };
  const next: Placed = turnOf(r) ? { ...rest, r: turnOf(r) } : rest;
  const to = placedBox(b, next);
  const [x, y] = [from.x + (from.w - to.w) / 2, from.y + (from.h - to.h) / 2];
  if (!next.r && !next.s && !next.w && !next.al && Math.hypot(x - b.x, y - b.y) < 0.01) return undefined;
  return placeAt(b, x, y, next);
}

/** Can the rows of this block be lined up (two or more)? */
export const hasRows = (b: WordBox) => rowsOf(b).length > 1;
/** The place of a field with its rows lined up; the box stays. */
export function linedUp(b: WordBox, p: Placed | undefined, al: WordAlign): Placed {
  const r = placedBox(b, p);
  return placeAt(b, r.x, r.y, { ...(p ?? { x: 0, y: 0 }), al });
}
