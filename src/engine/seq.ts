/*
 * Variable-slide carousels: a cover, N body slides the person can add and remove, and an end slide.
 *
 * A template made by `defineSeq` is a normal `Template` (it fills `pages`, `slots`, `samples` and `fields` for its default count, so Home,
 * thumbnails, the probe and the QA harness work unchanged). What changes with the draft is `Draft.seq`: the body slides, each with a stable
 * id and the variant it was made with. Everything slide-shaped is worked out from that list in one place (`slideList`), so no other code
 * has to know where a slide's photos or words live:
 *
 *   photo slots   [shared (cover + end) …, body 1's, body 2's …]     adding or removing a body only touches the end of the list
 *   words         cover and end keep their keys; a body's are `${id}.${key}`
 *   numbers       shown from position (the counter, the tip number), never stored
 */
import type { Field, Img, Slide, SlideArgs, SeqSlide, Template, SeqSpec } from './types';
import { closeStrip, openStrip } from './crop';
import { drawing } from './moved';
import { showOnce } from './design/photos';
import { SLIDE_H, SLIDE_W } from './types';
import type { SampleId } from './samples.data';
import { byDate } from '../templates/datecopy';

export type SetId = 'en' | 'hinglish' | 'hindi';
export const SETS: readonly SetId[] = ['en', 'hinglish', 'hindi'];

/** One slide of the post as it stands: which slide, which photo slots (indices into `Draft.raw`) and which words it owns. */
type Placed = {
  slide: Slide;
  kind: 'head' | 'body' | 'tail';
  /** Body slides: the instance id. */
  id?: string;
  /** Raw photo slot indices this slide draws, in the order its draw() expects. */
  slots: number[];
  /** Position among the bodies (0-based), -1 for the cover and the end. */
  k: number;
};

const bodyOf = (spec: SeqSpec, v: number) => spec.body[((v % spec.body.length) + spec.body.length) % spec.body.length];
const slotsOfBody = (spec: SeqSpec, v: number) => bodyOf(spec, v).slots ?? 0;

/**
 * A body slide's variant is a function of its id (b1 → A, b2 → B, b3 → A …), so the same id always makes the same kind of slide.
 * With `photosFirst`, ids after the first round take the variants with a photo spot only.
 */
export function variantOf(spec: Pick<SeqSpec, 'body' | 'photosFirst'>, num: number) {
  const at = Math.max(0, num - 1);
  const n = spec.body.length;
  const shots = at >= n && spec.photosFirst ? spec.body.flatMap((b, v) => (b.slots && !b.once ? [v] : [])) : [];
  return shots.length ? shots[(at - n) % shots.length] : at % n;
}

/** The body slides a new draft starts with: ids b1…, variants A, B, A… */
export function defaultSeq(spec: SeqSpec): SeqSlide[] {
  return Array.from({ length: spec.def }, (_, i) => ({ id: 'b' + (i + 1), v: variantOf(spec, i + 1) }));
}

const idNum = (id: string) => parseInt(id.replace(/\D/g, ''), 10) || 0;

/**
 * The slide "+" adds: the lowest id number not in use (a slide removed from the middle comes back as itself, with its words and its
 * bank entry, and the ids never pass the number of slides the template allows), with the variant that id was made with.
 */
export function nextSlide(spec: SeqSpec, seq: SeqSlide[]): SeqSlide {
  const used = new Set(seq.map((s) => idNum(s.id)));
  const free = (ok: (num: number) => boolean) => {
    let num = 1;
    while (used.has(num) || !ok(num)) num++;
    return num;
  };
  let num = free(() => true);
  if (spec.photosFirst && !bodyOf(spec, variantOf(spec, num)).slots) {
    // Ids stay within the most slides a post can have: words moved by the person are kept for those only (placed.ts).
    const shot = free((k) => k > spec.max || !!bodyOf(spec, variantOf(spec, k)).slots);
    if (shot <= spec.max) num = shot;
  }
  return { id: 'b' + num, v: variantOf(spec, num) };
}

/** Bodies per page: `perPage` (undefined = 1, today). */
const perPageOf = (spec: SeqSpec) => Math.max(1, spec.perPage ?? 1);
/** Pages the bodies make: ceil(bodies / perPage). */
const bodyPages = (spec: SeqSpec, bodies: number) => Math.ceil(bodies / perPageOf(spec));

/**
 * The bodies `per` at a time. With `isHead` (keep-with-next) a heading that would end a page starts the next one instead, so a page never ends on a
 * heading (unless it is the last body of the post: nothing follows it). A page of one body is left alone.
 */
export function chunkBodies<T>(items: T[], per: number, isHead?: (x: T) => boolean, fits?: (g: T[]) => boolean): T[][] {
  if (fits && items.length) return chunkFitting(items, isHead, fits);
  const out: T[][] = [];
  let g: T[] = [];
  for (const x of items) {
    g.push(x);
    if (g.length < per) continue;
    if (isHead && g.length > 1 && isHead(x)) {
      g.pop();
      out.push(g);
      g = [x];
      if (g.length < per) continue;
    }
    out.push(g);
    g = [];
  }
  if (g.length) out.push(g);
  return out;
}

/** Pages by what FITS (a measured page, not a count): fill greedily, spread the bodies evenly over those pages, then keep every heading with its rows. */
function chunkFitting<T>(items: T[], isHead: ((x: T) => boolean) | undefined, fits: (g: T[]) => boolean): T[][] {
  let out: T[][] = [];
  let g: T[] = [];
  for (const x of items) {
    if (g.length && !fits([...g, x])) {
      out.push(g);
      g = [];
    }
    g.push(x);
  }
  out.push(g);
  const P = out.length;
  if (P > 1) {
    const even: T[][] = [];
    const base = Math.floor(items.length / P);
    const rem = items.length % P;
    let at = 0;
    for (let i = 0; i < P; i++) {
      const n = base + (i < rem ? 1 : 0);
      even.push(items.slice(at, at + n));
      at += n;
    }
    if (even.every((p) => fits(p))) out = even;
  }
  if (isHead)
    for (let i = 0; i < out.length - 1; i++) {
      const last = out[i][out[i].length - 1];
      if (out[i].length > 1 && isHead(last)) {
        out[i] = out[i].slice(0, -1);
        out[i + 1] = [last, ...out[i + 1]];
      }
    }
  return out;
}
const chunkOf = (spec: SeqSpec, seq: SeqSlide[], text?: Record<string, string>) =>
  chunkBodies(seq, perPageOf(spec), text && spec.heading ? (b) => spec.heading!(text, b.id) : undefined, text && spec.fits ? (g) => spec.fits!(text, g.map((b) => b.id)) : undefined);

/** The last pages for these words (`SeqSpec.tailFor`). */
export const tailOf = (spec: SeqSpec, text?: Record<string, string>) => (text && spec.tailFor ? spec.tailFor(text) : spec.tail);

/** How many slides (pages) the post has. `text` (the draft's words) matters only to a template with keep-with-next headings or a conditional last page. */
export const seqPages = (spec: SeqSpec, seq: SeqSlide[], text?: Record<string, string>) =>
  spec.head.length + ((text && spec.heading) || (text && spec.fits) ? chunkOf(spec, seq, text).length : bodyPages(spec, seq.length)) + tailOf(spec, text).length;

/**
 * The post page by page: the head and tail slides alone, the bodies grouped `perPage` at a time (the last page may hold fewer). With `perPage`
 * undefined every body is its own page, the same list `slideList` gives.
 */
export function slidesOf(tpl: Template, seq: SeqSlide[], text?: Record<string, string>): Placed[][] {
  const spec = tpl.seq!;
  const list = slideList(tpl, seq);
  const body = new Map(list.filter((p) => p.kind === 'body').map((p) => [p.id!, p]));
  const groups = chunkOf(spec, seq, text).map((g) => g.map((b) => body.get(b.id)!));
  return [...list.filter((p) => p.kind === 'head').map((p) => [p]), ...groups, ...tailPlaced(spec, text).map((p) => [p])];
}

export const tailPlaced = (spec: SeqSpec, text?: Record<string, string>): Placed[] => tailOf(spec, text).map((slide) => ({ slide, kind: 'tail', slots: slide.fixed ?? [], k: -1 }));

/** Every slide in reading order, with the photo slots it uses. Cached per `seq` array. */
const placedCache = new WeakMap<SeqSlide[], Placed[]>();
export function slideList(tpl: Template, seq: SeqSlide[]): Placed[] {
  const hit = placedCache.get(seq);
  if (hit) return hit;
  const spec = tpl.seq!;
  const out: Placed[] = [];
  for (const slide of spec.head) out.push({ slide, kind: 'head', slots: slide.fixed ?? [], k: -1 });
  let at = spec.fixed;
  seq.forEach((b, k) => {
    const slide = bodyOf(spec, b.v);
    const n = slotsOfBody(spec, b.v);
    out.push({ slide, kind: 'body', id: b.id, slots: Array.from({ length: n }, (_, j) => at + j), k });
    at += n;
  });
  out.push(...tailPlaced(spec));
  placedCache.set(seq, out);
  return out;
}

/** Total photo slots of a draft with this `seq`, the optional ground photo not counted. */
export function seqSlots(tpl: Template, seq: SeqSlide[]) {
  const spec = tpl.seq!;
  return spec.fixed + seq.reduce((n, b) => n + slotsOfBody(spec, b.v), 0);
}

/** Where the optional photo behind the whole post sits in `Draft.raw`: after all others, so no slide's photo moves for it. -1: this template has none. */
export const groundAt = (tpl: Template, seq?: SeqSlide[]) => (tpl.seq?.ground && seq ? seqSlots(tpl, seq) : -1);

/** Where each body's photos sit in `Draft.raw` (`start`, `count`) and the slots in reading order. */
export function slotMap(tpl: Template, seq: SeqSlide[]) {
  const spec = tpl.seq!;
  let at = spec.fixed;
  const bodies = seq.map((b) => {
    const count = slotsOfBody(spec, b.v);
    const m = { id: b.id, v: b.v, start: at, count };
    at += count;
    return m;
  });
  const seen = new Set<number>();
  const reading: number[] = [];
  for (const p of slideList(tpl, seq)) for (const s of p.slots) if (!seen.has(s)) (seen.add(s), reading.push(s));
  return { fixed: spec.fixed, bodies, total: at, reading };
}

/** Prints the post shows (what "1 to {photos}" counts): the photos its slides print, shared ones once. */
function printCount(tpl: Template, seq: SeqSlide[]) {
  return slideList(tpl, seq).reduce((n, p) => n + (p.slide.prints ?? p.slots.length), 0);
}

type Counts = { n: number; photos: number };
const countsOf = (tpl: Template, seq: SeqSlide[]): Counts => ({ n: seq.length, photos: printCount(tpl, seq) });

/** Fills `{n}` and `{photos}` in a word template; `{n|mistake|mistakes}` picks the singular for 1 and the plural otherwise. */
const fillCounts = (s: string, c: Counts) =>
  s
    .replace(/\{(n|photos)\|([^|}]*)\|([^}]*)\}/g, (_, k: 'n' | 'photos', one: string, many: string) => (c[k] === 1 ? one : many))
    .replace(/\{n\}/g, String(c.n))
    .replace(/\{photos\}/g, String(c.photos));

/** How many of a variant's photo spots take their sample from the shared pool (the others have one of their own). */
const pooledSlots = (spec: SeqSpec, v: number) => {
  const own = bodyOf(spec, v).samples;
  let n = 0;
  for (let j = 0; j < slotsOfBody(spec, v); j++) if (own?.[j] === undefined) n++;
  return n;
};

/**
 * The sample photo for each slot: the cover and end's own, then the pool in turn for the bodies. Where a body starts in the pool comes
 * from its id (the pooled spots of the slides before it, as if none was removed), not from how many slides are in front of it, so
 * taking a slide out never changes the pictures of the others. The ground's sample, if there is one, is last.
 */
export function samplesOf(tpl: Template, seq: SeqSlide[]): SampleId[] {
  const spec = tpl.seq!;
  const out: SampleId[] = [...spec.fixedSamples];
  // `start[n]`: where body n starts in the pool, counting the pooled spots of bodies 1 … n-1.
  const start = [0, 0];
  for (const b of seq) for (let n = start.length; n <= idNum(b.id); n++) start[n] = start[n - 1] + pooledSlots(spec, variantOf(spec, n - 1));
  for (const b of seq) {
    const own = bodyOf(spec, b.v).samples;
    let next = start[idNum(b.id)] ?? 0;
    for (let j = 0; j < slotsOfBody(spec, b.v); j++) out.push(own?.[j] ?? spec.samplePool[next++ % spec.samplePool.length]);
  }
  if (spec.ground) out.push(spec.ground);
  return out;
}

const bankIndex = (id: string) => Math.max(0, idNum(id) - 1);

/** A body slide's words for a copy set: its bank entry (new slides walk down the bank; a slide that follows the last entry starts again). */
export function bankText(spec: SeqSpec, set: SetId, id: string): Record<string, string> {
  const bank = spec.bank[set];
  return bank[bankIndex(id) % bank.length];
}

/** Does body `id`'s text in `text` differ from what the bank gives for every copy set, i.e. did the person write it? */
export function bodyEdited(tpl: Template, { id, v }: SeqSlide, text: Record<string, string>): boolean {
  const spec = tpl.seq!;
  const keys = bodyOf(spec, v).fields.map((f) => f.key);
  return SETS.every((set) => keys.some((k) => (text[`${id}.${k}`] ?? '') !== (bankText(spec, set, id)[k] ?? bankText(spec, 'en', id)[k] ?? '')));
}

/** Every field of the post in reading order, with a body's keys namespaced and a heading above each slide's group. */
export function seqFields(tpl: Template, seq: SeqSlide[]): Field[] {
  const spec = tpl.seq!;
  const out: Field[] = [...(spec.shared ?? [])];
  const list = slideList(tpl, seq);
  const counts = countsOf(tpl, seq);
  list.forEach((p, i) => {
    p.slide.fields.forEach((f, j) => {
      // The cover and end keep their keys; a field that counts ("{n} mistakes") carries the number the post has now.
      if (p.kind !== 'body') return void out.push(spec.counted?.[f.key] ? { ...f, value: fillCounts(spec.counted[f.key].en, counts) } : f);
      const own = bankText(spec, 'en', p.id!)[f.key] ?? f.value;
      const field: Field = { ...f, key: `${p.id}.${f.key}`, value: own };
      // The heading carries the slide's current number, so it is worked out here, from position.
      if (j === 0) field.group = [`Slide ${i + 1} · ${spec.unit.en[0]}`, `स्लाइड ${i + 1} · ${spec.unit.hi[0]}`];
      else delete field.group;
      out.push(field);
    });
  });
  return out;
}

/** Which slide (0-based) a field key belongs to. -1 when none. */
export function slideOfKey(tpl: Template, seq: SeqSlide[], key: string) {
  const id = key.includes('.') ? key.slice(0, key.indexOf('.')) : '';
  const list = slideList(tpl, seq);
  if (id) return list.findIndex((p) => p.id === id);
  return list.findIndex((p) => p.kind !== 'body' && p.slide.fields.some((f) => f.key === key));
}

/** The words of a copy set for a post of this shape: every field's default, the set's own words over it, the counted ones filled in. */
export function seqText(tpl: Template, seq: SeqSlide[], set: SetId): Record<string, string> {
  const spec = tpl.seq!;
  const c = countsOf(tpl, seq);
  const out: Record<string, string> = {};
  for (const f of spec.shared ?? []) out[f.key] = set === 'en' ? f.value : (spec.copy[set][f.key] ?? f.value);
  for (const p of slideList(tpl, seq)) {
    for (const f of p.slide.fields) {
      if (p.kind === 'body') out[`${p.id}.${f.key}`] = bankText(spec, set, p.id!)[f.key] ?? bankText(spec, 'en', p.id!)[f.key] ?? '';
      else out[f.key] = set === 'en' ? f.value : (spec.copy[set][f.key] ?? f.value);
      const counted = p.kind !== 'body' ? spec.counted?.[f.key] : undefined;
      if (counted) out[f.key] = fillCounts(counted[set], c);
    }
  }
  return out;
}

/**
 * The count changed. A counted field that still holds one of the template's own sentences (for the old count) follows the new
 * count; one the person edited keeps their words. Returns the text with that done.
 */
export function followCounts(tpl: Template, before: SeqSlide[], after: SeqSlide[], text: Record<string, string>): Record<string, string> {
  const counted = tpl.seq!.counted;
  if (!counted) return text;
  const was = countsOf(tpl, before);
  const now = countsOf(tpl, after);
  if (was.n === now.n && was.photos === now.photos) return text;
  let out = text;
  for (const [key, sets] of Object.entries(counted)) {
    for (const set of SETS) {
      if (text[key] === fillCounts(sets[set], was)) {
        if (out === text) out = { ...text };
        out[key] = fillCounts(sets[set], now);
        break;
      }
    }
  }
  return out;
}

/** An edited counted field that names a number that is not the post's count ("Your cover says 3; you have 4 tips"). */
export type CountWarn = { key: string; said: number; have: number; noun: 'photos' | 'slides' };
export function countWarnings(tpl: Template, seq: SeqSlide[], text: Record<string, string>): CountWarn[] {
  const counted = tpl.seq!.counted;
  if (!counted) return [];
  const c = countsOf(tpl, seq);
  const out: CountWarn[] = [];
  for (const [key, sets] of Object.entries(counted)) {
    const v = text[key] ?? '';
    if (SETS.some((set) => v === fillCounts(sets[set], c))) continue;
    // Which number does the template's sentence count? `{n}` (slides) or `{photos}`.
    const noun = /\{photos[}|]/.test(sets.en) ? 'photos' : 'slides';
    const have = noun === 'photos' ? c.photos : c.n;
    // The number the sentence counts: "1 to {photos}" ends on it, "{n} mistakes" starts with it. Devanagari digits count too.
    const nums = [...v.replace(/[०-९]/g, (ch) => String('०१२३४५६७८९'.indexOf(ch))).matchAll(/(?<!\d)\d{1,2}(?!\d)/g)].map((m) => +m[0]);
    const said = noun === 'photos' ? nums[nums.length - 1] : nums[0];
    if (said !== undefined && said !== have) out.push({ key, said, have, noun });
  }
  return out;
}

/** Is slide `i` of a strip close enough to the canvas to matter? (A slide far off the canvas is skipped; `pad` keeps shadows and tape that reach across a seam.) */
function onScreen(ctx: CanvasRenderingContext2D, i: number, pad = 48) {
  const m = ctx.getTransform();
  const a = m.a * (i * SLIDE_W - pad) + m.e;
  const b = m.a * ((i + 1) * SLIDE_W + pad) + m.e;
  return b > 0 && a < ctx.canvas.width;
}

/** The spots of each slide that show their photo blurred, for slides that name their `spots`. The same photo is the same file, however it was resized or filtered. */
export function repeats(list: Placed[], photos: (Img | undefined)[]): (boolean[] | undefined)[] {
  if (!list.some((p) => p.slide.spots)) return [];
  const spots = list.flatMap((p) => p.slide.spots ?? []);
  const ids = list.flatMap((p) => (p.slide.spots ?? []).map((s) => {
    const img = photos[p.slots[s.photo]];
    return !img || img.ph || img.fill ? undefined : (img.info ?? img.sample?.id ?? img.el);
  }));
  const shown = showOnce(spots, ids);
  let at = 0;
  return list.map((p) => p.slide.spots?.map(() => shown[at++].blur));
}

type SeqTemplate = Omit<Template, 'draw' | 'slots' | 'samples' | 'fields' | 'pages' | 'seq' | 'copy'> & { seq: SeqSpec };

/**
 * Makes the template. Its `draw` draws every slide of `a.seq` (the default body slides when the caller gives none), each in strip
 * coordinates, so a slide drawn alone (the editor, a saved slide) is the same picture as that slide of the whole strip.
 */
export function defineSeq(base: SeqTemplate): Template {
  const spec = base.seq;
  const def = defaultSeq(spec);
  const tpl: Template = {
    ...base,
    format: 'carousel',
    pages: seqPages(spec, def),
    slots: 0,
    samples: [],
    fields: [],
    draw({ ctx, t, photos, text, accent, grid, seq }) {
      const list = slideList(tpl, seq ?? def);
      const n = list.length;
      const bodies = n - spec.head.length - spec.tail.length;
      const total = printCount(tpl, seq ?? def);
      const blur = repeats(list, photos);
      let num0 = 0;
      spec.before?.(ctx, n * SLIDE_W, spec.slideH ?? SLIDE_H, accent, photos[groundAt(tpl, seq ?? def)]);
      if (spec.own) openStrip(ctx, n);
      try {
        for (let q = 0; q < (spec.passes ?? 1) * n; q++) {
          const i = q % n;
          if (!i) num0 = 0;
          const p = list[i];
          const before = num0;
          num0 += p.slide.prints ?? p.slots.length;
          if (drawing.only !== undefined ? drawing.only !== i : !onScreen(ctx, i, spec.reach)) continue;
          let local = text;
          if (p.kind === 'body') {
            local = {};
            for (const f of p.slide.fields) local[f.key] = text[`${p.id}.${f.key}`] ?? '';
          }
          ctx.save();
          const a: SlideArgs = { ctx, t, accent, grid, photos: p.slots.map((s) => photos[s]), text: local, all: text, x: i * SLIDE_W, i, n, k: p.k, bodies, photoTotal: total, num0: before, prev: list[i - 1]?.slide, next: list[i + 1]?.slide, pass: Math.floor(q / n), blur: blur[i] };
          drawing.slide = i;
          p.slide.draw(a);
          ctx.restore();
        }
      } finally {
        drawing.slide = undefined;
        closeStrip();
      }
      spec.after?.(ctx, n * SLIDE_W, spec.slideH ?? SLIDE_H);
    },
  };
  tpl.slots = seqSlots(tpl, def);
  tpl.samples = samplesOf(tpl, def);
  // Cover and end words can follow the date (a slide's `fields` may be a getter, see datecopy.ts), so these are read through it too.
  const dated = byDate(() => ({ fields: seqFields(tpl, def), copy: { hinglish: seqText(tpl, def, 'hinglish') } }));
  Object.defineProperties(tpl, { fields: { get: () => dated().fields, enumerable: true }, copy: { get: () => dated().copy, enumerable: true } });
  return tpl;
}

/** The body slides of a post with `n` bodies, made the way "+" makes them (ids b1…, variants in turn). */
export function seqOfLength(spec: SeqSpec, n: number): SeqSlide[] {
  const seq = defaultSeq(spec).slice(0, n);
  while (seq.length < n) seq.push(nextSlide(spec, seq));
  return seq;
}

/** The fewest and most photo spots a variable-slide post can have (for Home's "6–23 photos"). */
export const photoRange = (tpl: Template) => ({ min: seqSlots(tpl, seqOfLength(tpl.seq!, tpl.seq!.min)), max: seqSlots(tpl, seqOfLength(tpl.seq!, tpl.seq!.max)) });

/** The Hindi example copy of a template's default post (QA sheets). */
export const hindiCopy = (tpl: Template) => seqText(tpl, defaultSeq(tpl.seq!), 'hindi');

/** The number of slides a post can have: bodies + cover + end. */
export const seqRange = (spec: SeqSpec) => ({ min: spec.head.length + bodyPages(spec, spec.min) + spec.tail.length, max: spec.head.length + bodyPages(spec, spec.max) + spec.tail.length });
