/* A design (data) → an ordinary variable-slide Template. */
import { grain } from '../draw';
import { defineSeq, repeats, slideList, variantOf } from '../seq';
import { isDevanagari } from '../text';
import type { Field, Img, Slide, SlideArgs, SeqSlide, SeqSpec, Template } from '../types';
import type { SampleId } from '../samples.data';
import { UNIT } from '../../templates/wave5/strip-b';
import { STILL_TIME } from '../render';
import { hindiReady } from './hindi';
import { ownReady } from './latin';
import { PASSES, colour, drawLine, drawPhoto, drawSheet, drawTape, drawWord, expand, paperOn, passOf, waitOf, widened } from './parts';
import { drawJoins } from './join';
import { drawGround, endCol, inkOn } from './ground';
import { clearJoins, nearOf } from './clear';
import { areaOf, meet, pullBack, roomOf, type Neighbour } from './pull';
import { KEEP_TOP, WIDE, isSmall, type Design, type FreePart, type PhotoPart, type Three, type WordPart } from './types';

/** A post is at most 10 slides. */
const MOST = 10;
/** Photos of people for slides the person adds, after the design's own spare ones. */
const MORE: SampleId[] = ['friends-dhaba', 'dupatta-turned', 'friends-roadtrip', 'hands-linked', 'friends-beach-backs', 'silhouette-window', 'friends-two-now', 'friends-citylights', 'concert-crowd', 'bangles-hands', 'sand-feet', 'friends-sunset-backs', 'mehendi-hands', 'vintage-then'];

/** Room for a print's shadow. */
const SHADOW = 24;

/** How far a part reaches past the slide's left and right edges, its turn and shadow included. */
function reachOf(p: FreePart) {
  if (p.kind === 'word') return 0;
  if (p.kind === 'line') return Math.max(-Math.min(p.x1, p.x2), Math.max(p.x1, p.x2) - 360) + p.width;
  const r = p.rot ?? 0;
  const half = (Math.abs(Math.cos(r)) * p.w + Math.abs(Math.sin(r)) * p.h) / 2;
  const mid = p.x + p.w / 2;
  return Math.max(half - mid, mid + half - 360) + SHADOW;
}

type Settle = (a: Pick<SlideArgs, 'i' | 'n' | 'photos' | 'blur' | 'prev' | 'next'>) => ReturnType<typeof clearJoins>;
type Made = { slide: Omit<Slide, 'fixed' | 'slots'>; settle: Settle; photos: number; words: WordPart[]; reach: number };
/** Each slide of the spec → its place in the design and its parts, to know a slide's neighbours after an add or a remove. */
const placed = new WeakMap<Slide, Neighbour>();
/** The ground photo of the post being drawn: `before` runs right before its slides. */
const grounds = new WeakMap<Design, Img | null | undefined>();
/** The ink of a word that lies on the ground photo and nothing else. */
function inkFor(d: Design, a: SlideArgs, w: WordPart, parts: FreePart[]) {
  if (d.ground?.kind !== 'photo' || !d.ground.inks) return undefined;
  const r = roomOf(w);
  if (parts.some((p) => (p.kind === 'photo' || p.kind === 'sheet') && meet(areaOf(p), r) > (r.x1 - r.x0) * (r.y1 - r.y0) * 0.25)) return undefined;
  return inkOn(d.ground, grounds.get(d), a.n * 360, 450, { ...r, x0: r.x0 + a.x, x1: r.x1 + a.x }, colour(w.col ?? 'ink', d, a));
}
/** Each slide of the spec → where its parts are in a post: pulled back for new neighbours, moved to keep faces off a join. */
const settled = new WeakMap<Slide, Settle>();

function makeSlide(d: Design, at: number, group?: Field['group']): Made {
  const parts = expand(d.slides[at].parts).map((p) => (d.keepTop && p.kind === 'photo' && p.fy === undefined ? { ...p, top0: KEEP_TOP } : p));
  const bad = (why: string): never => {
    throw new Error(`${d.id}, slide ${at + 1}: ${why}`);
  };
  // Only a single post: slides of a carousel lean on their neighbours' places.
  const wide = d.slides.length === 1 ? widened(parts) : parts;
  const shots = parts.filter((p): p is PhotoPart => p.kind === 'photo');
  const words = parts.filter((p): p is WordPart => p.kind === 'word');
  if (new Set(words.map((w) => w.key)).size < words.length) bad('two words have the same key');
  // Which of the slide's photos each spot shows.
  let photos = 0;
  const slot = shots.map((p) => (p.same === undefined ? photos++ : -1));
  shots.forEach((p, i) => {
    if (p.same === undefined) return;
    if (shots[p.same]?.same !== undefined || !shots[p.same]) bad(`photo ${i} has same: ${p.same}, which is not a photo with its own picture`);
    slot[i] = slot[p.same];
  });
  // Paint order: by pass, then `z`, then the order in the list.
  const jobs = parts.map((p, i) => ({ p, i, pass: passOf(p), z: ('z' in p && p.z) || 0, shot: p.kind === 'photo' ? shots.indexOf(p) : -1 }));
  const byPass = Array.from({ length: PASSES }, (_, k) => jobs.filter((j) => j.pass === k).sort((a, b) => a.z - b.z || a.i - b.i));
  const reach = Math.max(0, ...parts.map(reachOf));
  if (reach > 360 + SHADOW) bad('a part reaches more than one slide away');

  const self: Neighbour = { at, parts, clear: d.pulledClear };
  const settle: Settle = (a) => {
    const [prev, next] = [a.prev && placed.get(a.prev), a.next && placed.get(a.next)];
    const shown = shots.map((p, i) => (p.blur || a.blur?.[i] ? undefined : a.photos[slot[i]]));
    const first = a.photos[0];
    const now = first && first.w >= first.h * WIDE ? wide : parts;
    return clearJoins(a, pullBack(at, now, prev, next), shown, prev, next, { id: `${d.id}/${at}`, drawn: now, self });
  };
  const slide: Made['slide'] = {
    fields: words.map((w, i): Field => ({ key: w.key, label: w.label?.[0] ?? 'Words', labelHi: w.label?.[1] ?? 'शब्द', value: w.text.en, ...(group && !i ? { group } : {}) })),
    // A blurred spot is a ground: it does not count as showing the photo big.
    spots: shots.map((p, i) => ({ photo: slot[i], small: !!p.blur || isSmall(p) })),
    draw(now: SlideArgs) {
      // A saved picture shows everything in its place, whatever a type style's own motion still had to do.
      const a = now.t >= STILL_TIME ? { ...now, t: 99 } : now;
      const { parts: moved, moves } = settle(a);
      const near = nearOf(a, moved, a.prev && placed.get(a.prev), a.next && placed.get(a.next), moves, self);
      const jobs = byPass[a.pass ?? 0];
      if (d.join && a.pass === PASSES - 1) drawJoins(a, d.join);
      jobs.forEach(({ i, shot }, order) => {
        const p = moved[i];
        const wait = waitOf(p, order, jobs.length);
        if (p.kind === 'photo') drawPhoto(a, p, a.photos[slot[shot]], !!a.blur?.[shot], wait, near(i));
        else if (p.kind === 'sheet') drawSheet(a, p, d);
        else if (p.kind === 'tape') drawTape(a, p, d, i + 1);
        else if (p.kind === 'line') drawLine(a, p, d);
        else drawWord(a, p, d, wait, moved, inkFor(d, a, p, moved));
      });
    },
  };
  return { slide, settle, photos, words, reach };
}

/** Slide `i` of this post as it is drawn: its parts after `pullBack` and `clearJoins`, in the design's order, which photos are blurred as repeats, and what lies round each. */
export function slideNow(tpl: Template, seq: SeqSlide[], photos: Img[], i: number) {
  const list = slideList(tpl, seq);
  const settle = list[i] && settled.get(list[i].slide);
  if (!settle) return null;
  const a = { i, n: list.length, photos: list[i].slots.map((s) => photos[s]), blur: repeats(list, photos)[i], prev: list[i - 1]?.slide, next: list[i + 1]?.slide };
  const { parts, moves } = settle(a);
  return { parts, blur: a.blur, near: nearOf(a, parts, a.prev && placed.get(a.prev), a.next && placed.get(a.next), moves, placed.get(list[i].slide)) };
}
/** Where the parts of slide `i` are in this post, `overhang` and the tests ask. */
export const partsNow = (tpl: Template, seq: SeqSlide[], photos: Img[], i: number): FreePart[] => slideNow(tpl, seq, photos, i)?.parts ?? [];
/** How far (design units) the parts seen on slide `i` run past its right edge, for drawing it alone without cutting one (slide.ts). */
export function overhang(tpl: Template, seq: SeqSlide[], photos: Img[], i: number): number {
  let right = 0;
  for (const j of [i - 2, i - 1, i, i + 1, i + 2])
    for (const p of partsNow(tpl, seq, photos, j)) {
      if (p.kind === 'word') continue;
      const a = areaOf(p);
      const [x0, x1] = [a.x0 - SHADOW + (j - i) * 360, a.x1 + SHADOW + (j - i) * 360];
      if (x1 <= 0 || x0 >= 360) continue;
      right = Math.max(right, x1 - 360);
    }
  return right;
}

const bright = (hex: string) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  return m ? (parseInt(m[1], 16) * 0.299 + parseInt(m[2], 16) * 0.587 + parseInt(m[3], 16) * 0.114) / 255 : 1;
};
const SETS = ['en', 'hinglish', 'hindi'] as const;
const setOf = (words: WordPart[], set: keyof Three) => Object.fromEntries(words.map((w) => [w.key, w.text[set]]));

const NONE = { en: '', hinglish: '', hindi: '' };
/** The design with each word's `plain` text as its text; null when a word has none. */
export function plainDesign(d: Design): Design | null {
  const words = d.slides.flatMap((s) => s.parts.filter((p) => p.kind === 'word'));
  if (!words.length || words.some((w) => !w.plain)) return null;
  const added = d.added?.flatMap((l) => (l.plain ? [{ text: l.plain, ...(l.also ? { also: l.also.map((a) => ({ text: a.plain ?? NONE })) } : {}) }] : []));
  return { ...d, ...(added ? { added } : {}), name: d.plainName?.en ?? d.name, nameHi: d.plainName?.hi ?? d.nameHi, slides: d.slides.map((s) => ({ ...s, parts: s.parts.map((p) => (p.kind === 'word' ? { ...p, text: p.plain! } : p)) })) };
}
/** The template for a post started from photos: same id, layout and word keys, other default words. Itself when it has no such words. */
export const plainOf = (t: Template): Template => t.design?.plain?.() ?? t;

const asPlain = (t: Template): Template => Object.defineProperty(t, 'design', { value: { ...t.design, about: 'any', plain: undefined, isPlain: true }, enumerable: true });

export function compileDesign(d: Design): Template {
  const n = d.slides.length;
  const single = n === 1;
  if (d.schema !== 1) throw new Error(`${d.id}: schema must be 1`);
  if (!single && (n < 3 || n > MOST)) throw new Error(`${d.id}: a design has 1 slide, or 3 to ${MOST}`);
  const made = d.slides.map((_, i) => makeSlide(d, i, single ? undefined : i === 0 ? ['Cover', 'कवर'] : i === n - 1 ? ['Last slide', 'आख़िरी स्लाइड'] : undefined));
  const total = made.reduce((s, m) => s + m.photos, 0);
  if (d.samples.length < total) throw new Error(`${d.id}: ${total} photo spots but ${d.samples.length} samples`);

  // A single post is one middle slide with no cover or end, and nothing to add.
  const head = single ? [] : [made[0]];
  const tail = single ? [] : [made[n - 1]];
  const body = single ? made : made.slice(1, -1);
  const headN = head[0]?.photos ?? 0;
  const tailN = tail[0]?.photos ?? 0;
  const back = d.ground?.kind === 'photo' ? d.ground : undefined;
  if (single && back) throw new Error(`${d.id}: a single post has no ground photo`);
  const ends = [...head, ...tail].flatMap((m) => m.words);
  if (new Set(ends.map((w) => w.key)).size < ends.length) throw new Error(`${d.id}: a cover word and an end word have the same key`);

  const spec = {
    head: head.map((m) => ({ ...m.slide, fixed: Array.from({ length: m.photos }, (_, i) => i) })),
    body: body.map((m, k) => ({ ...m.slide, slots: m.photos, ...(d.slides[k + 1]?.once ? { once: true } : {}) })),
    tail: tail.map((m) => ({ ...m.slide, fixed: Array.from({ length: m.photos }, (_, i) => headN + i) })),
  };
  const settles = [...head, ...body, ...tail].map((m) => m.settle);
  [...spec.head, ...spec.body, ...spec.tail].forEach((s, at) => {
    placed.set(s, { at, parts: expand(d.slides[at].parts), clear: d.pulledClear });
    settled.set(s, settles[at]);
  });

  const max = single ? 1 : MOST - 2;
  // One row of words per middle slide. An added slide repeats a layout: it starts with that layout's words, or with the design's next line for added slides.
  const rows = Array.from({ length: max }, (_, i) => body[variantOf({ body: spec.body, photosFirst: true }, i + 1)].words);
  const lineAt = (i: number) => d.added?.[rows.slice(body.length, i).filter((r) => r.length).length];
  const rowOf = (r: WordPart[], i: number, set: keyof Three) => (d.added && i >= body.length ? Object.fromEntries(r.map((w, k) => [w.key, (k ? lineAt(i)?.also?.[k - 1] : lineAt(i))?.text[set] ?? ''])) : setOf(r, set));
  const bank = Object.fromEntries(SETS.map((set) => [set, rows.map((r, i) => rowOf(r, i, set))])) as SeqSpec['bank'];
  const spare = d.samples.slice(total);
  // Photos the design already shows big would come out blurred on an added slide.
  let first = 0;
  const big = new Set(made.flatMap((m) => {
    const from = first;
    first += m.photos;
    return m.slide.spots!.filter((s) => !s.small).map((s) => d.samples[from + s.photo]);
  }));
  const last = expand(d.slides[n - 1].parts);
  const darkEnd = last.some((p) => p.kind === 'photo' && p.frame === 'full' && p.x + p.w >= 350 && p.y + p.h >= 440);
  const light = bright(d.paper) > 0.55;
  const foot = d.ground && endCol(d.ground);
  const lightFoot = back && ((back.dim ?? 0) >= 0.3 || back.shade === 'foot') ? false : foot ? bright(colour(foot, d, d)) > 0.55 : light;

  const words = made.flatMap((m) => m.words);
  const t = defineSeq({
    id: d.id,
    name: d.name,
    nameHi: d.nameHi,
    categories: ['carousel'],
    light,
    endLight: lightFoot && !darkEnd,
    duration: 4,
    accents: [d.accent],
    seq: {
      own: true,
      photosFirst: true,
      passes: PASSES,
      reach: Math.max(48, ...made.map((m) => m.reach)),
      ...spec,
      min: 1,
      max,
      def: body.length,
      fixed: headN + tailN,
      ...(back ? { ground: back.sample } : {}),
      fixedSamples: single ? [] : [...d.samples.slice(0, headN), ...d.samples.slice(total - tailN, total)],
      // In reading order, so an added slide walks on to the spare ones.
      samplePool: [...d.samples.slice(headN, total - tailN), ...spare, ...MORE.filter((s) => !big.has(s) && !spare.includes(s))],
      unit: UNIT,
      badge: single ? { en: '1 slide', hi: '1 स्लाइड' } : { en: `3–${MOST} slides`, hi: `3–${MOST} स्लाइड` },
      bank,
      copy: { hinglish: setOf(ends, 'hinglish'), hindi: setOf(ends, 'hindi') },
      before: (ctx, w, h, accent, photo) => {
        ctx.fillStyle = d.surface || d.fibres !== false ? paperOn(ctx, d.paper, d.surface) : d.paper;
        ctx.fillRect(0, 0, w, h);
        if (d.ground?.kind === 'photo' && d.ground.inks) grounds.set(d, photo);
        if (d.ground) drawGround(ctx, d.ground, w, h, d, accent, photo);
      },
      after: d.fibres === false ? undefined : (ctx, w, h) => grain(ctx, 0.08, w, h),
    },
  });
  const needs = Object.fromEntries(d.slides.flatMap((s, i) => (s.needs ? [[i - 1, s.needs.map((k) => k - 1)]] : [])));
  const other = plainDesign(d);
  let plainTpl: Template | undefined;
  const plain = other ? () => (plainTpl ??= asPlain(compileDesign(other))) : undefined;
  return { ...t, design: { about: d.about, paper: d.paper, needs, ...(plain ? { plain } : {}) }, ready: (text) => Promise.all([ownReady(words), Object.values(text).some(isDevanagari) ? hindiReady(words) : undefined]) };
}
