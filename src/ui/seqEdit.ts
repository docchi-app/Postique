/*
 * Adding and removing slides of a variable-slide carousel, as plain functions from one Draft to the next.
 *
 * Nothing here ever drops a photo: a removed slide's photos go to `Draft.spare` (shown in the Photos tab as "Not in your post"),
 * a new slide fills its spots from the spare ones first, and saving ignores spare. The editor keeps the Draft from before a change,
 * so "Undo" is just putting it back.
 */
import { bankText, bodyEdited, followCounts, groundAt, nextSlide, samplesOf, seqSlots, slideList, slotMap, type SetId } from '../engine/seq';
import { withoutSlide } from '../engine/placed';
import type { CropPick, Img, SeqSlide } from '../engine/types';
import { isDevanagari } from '../engine/text';
import { heldWithout } from './draftEdits';
import type { Draft } from './Editor';

export type Spare = { img: Img; crop: CropPick };

/** Which word set new slides take their words from: the one the post is on (Hinglish), Hindi when the cover is in Devanagari, else English. */
export function setOf(d: Draft, hinglish: boolean): SetId {
  if (hinglish) return 'hinglish';
  // No cover (a design's single post): its first middle slide, whose words are stored under the slide's id.
  const head = d.tpl.seq?.head[0];
  const fields = (head ?? d.tpl.seq?.body[0])?.fields;
  const key = fields?.find((f) => f.key === 'title')?.key ?? fields?.[0]?.key ?? '';
  const cover = head ? key : `${d.seq?.[0]?.id}.${key}`;
  return isDevanagari(d.text[cover] ?? '') ? 'hindi' : 'en';
}

/** The sample photo of every slot of this draft (a draft's own count, not the template's default). */
export const draftSamples = (d: Draft) => (d.tpl.seq && d.seq ? samplesOf(d.tpl, d.seq) : d.tpl.samples);

/** How many photos the post counts: every spot but the optional one behind all slides. */
export const countedSpots = (d: Draft) => (d.tpl.seq?.ground && d.seq ? seqSlots(d.tpl, d.seq) : d.raw.length);

export const canAdd = (d: Draft) => !!d.tpl.seq && !!d.seq && d.seq.length < d.tpl.seq.max;
export const canRemove = (d: Draft) => !!d.tpl.seq && !!d.seq && d.seq.length > d.tpl.seq.min;

/** Appends a body slide. Its photo spots take the spare photos first, in the order they were set aside. */
export function addSlide(d: Draft, set: SetId): Draft {
  if (!canAdd(d)) return d;
  const spec = d.tpl.seq!;
  const seq = d.seq!;
  const made = nextSlide(spec, seq);
  const after = [...seq, made];
  const raw = [...d.raw];
  const crop = [...d.crop];
  const spare = [...(d.spare ?? [])];
  // The ground photo stays last.
  const g = groundAt(d.tpl, seq);
  const back = g < 0 ? null : { img: raw.splice(g)[0] ?? null, crop: crop.splice(g)[0] ?? 'auto' };
  const room = seqSlots(d.tpl, after) - raw.length;
  for (let j = 0; j < room; j++) {
    const sp = spare.shift();
    raw.push(sp?.img ?? null);
    crop.push(sp?.crop ?? 'auto');
  }
  if (back) {
    raw.push(back.img);
    crop.push(back.crop);
  }
  const own = bankText(spec, set, made.id);
  const text = { ...followCounts(d.tpl, seq, after, d.text) };
  const placed = slideList(d.tpl, after).find((p) => p.id === made.id)!;
  // A slide that comes back under the id of a removed one finds its words still there (if they were the person's); only a slide with none takes the bank's.
  for (const f of placed.slide.fields) text[`${made.id}.${f.key}`] ??= own[f.key] ?? '';
  const held = back && d.held?.includes(g) ? { held: d.held.map((s) => (s === g ? g + room : s)) } : {};
  return { ...d, seq: after, raw, crop, text, spare, ...held };
}

/** Takes a body slide out. Its photos are kept as spare; its words stay in `text` (under its id) until a slide with that id comes back. */
export const removeSlide = (d: Draft, id: string): Draft => (canRemove(d) ? takeOut(d, id) : d);

/** `removeSlide` without the minimum: a saved post may be just the cover and the end. */
function takeOut(d: Draft, id: string): Draft {
  const seq = d.seq!;
  const map = slotMap(d.tpl, seq);
  const at = map.bodies.find((b) => b.id === id);
  if (!at) return d;
  const raw = [...d.raw];
  const crop = [...d.crop];
  const spare = [...(d.spare ?? [])];
  for (let j = at.start; j < at.start + at.count; j++) if (raw[j]) spare.push({ img: raw[j]!, crop: crop[j] ?? 'auto' });
  raw.splice(at.start, at.count);
  crop.splice(at.start, at.count);
  const after = seq.filter((b) => b.id !== id);
  // The words stay under the slide's id for a "+" that brings it back, but only if the person wrote them: words that are still a copy set's
  // own (what "+" would give again, in whatever language the post is in by then) are dropped.
  const text = bodyEdited(d.tpl, at, d.text) ? d.text : Object.fromEntries(Object.entries(d.text).filter(([k]) => !k.startsWith(id + '.')));
  // The places of its words go the same way: kept with words of the person's, else the next slide with this id starts clean.
  const edit = text === d.text ? d.edit : withoutSlide(d.edit, id);
  return { ...d, seq: after, raw, crop, spare, text: followCounts(d.tpl, seq, after, text), ...(edit === d.edit ? {} : { edit }), ...(d.held ? { held: heldWithout(d.held, at.start, at.count) } : {}) };
}

/**
 * The draft as it is saved. In a template with `seq.own`, body slides with no photo of the person's are left out (unless they wrote words
 * there), and every spot still empty repeats one of their photos: the one whose nearest use is furthest away, then the least used, then the
 * earliest. Any other template, and a draft with no photo at all, comes back as it is. `d` itself never changes.
 */
export function savedDraft(d: Draft): Draft {
  const g = groundAt(d.tpl, d.seq);
  if (!d.tpl.seq?.own || !d.seq || !d.raw.some((r, i) => r && i !== g)) return d;
  let out = d;
  for (const b of slotMap(d.tpl, d.seq).bodies) {
    const empty = b.count > 0 && !d.raw.slice(b.start, b.start + b.count).some(Boolean);
    if (empty && !ownWords(d, b)) out = takeOut(out, b.id);
  }
  if (out.raw.every(Boolean)) return out;
  const raw = [...out.raw];
  const crop = [...out.crop];
  const order = slotMap(out.tpl, out.seq!).reading;
  /** Each photo, the crop picked for it, and where in the reading order it is used. */
  const uses = new Map<Img, { crop: CropPick; at: number[] }>();
  order.forEach((s, i) => {
    const img = raw[s];
    if (!img) return;
    const u = uses.get(img);
    if (u) u.at.push(i);
    else uses.set(img, { crop: crop[s] ?? 'auto', at: [i] });
  });
  order.forEach((s, i) => {
    if (raw[s]) return;
    const near = (at: number[]) => Math.min(...at.map((x) => Math.abs(x - i)));
    const [img, u] = [...uses].reduce((a, b) => (near(b[1].at) - near(a[1].at) || a[1].at.length - b[1].at.length) > 0 ? b : a);
    raw[s] = img;
    crop[s] = u.crop;
    u.at.push(i);
  });
  return { ...out, raw, crop };
}

/** Did the person write words on this body slide? (Clearing the template's words is not writing.) */
const ownWords = (d: Draft, b: SeqSlide) => bodyEdited(d.tpl, b, d.text) && Object.entries(d.text).some(([k, v]) => k.startsWith(b.id + '.') && !!v.trim());

/** Empty photo spots across the whole post. */
export const emptySpots = (d: Draft) => d.raw.filter((r, i) => !r && i !== groundAt(d.tpl, d.seq)).length;

/** Adds slides until there are at least `photos` empty spots (or the post is full). Returns the draft and how many slides were added. */
export function growFor(d: Draft, photos: number, set: SetId): { d: Draft; added: number; ids: string[] } {
  let cur = d;
  let added = 0;
  const ids: string[] = [];
  while (emptySpots(cur) < photos && canAdd(cur)) {
    const next = addSlide(cur, set);
    // A slide with no photo spots (a tip) cannot make room for a photo: stop rather than fill the post with them.
    if (next.raw.length === cur.raw.length) break;
    cur = next;
    added++;
    ids.push(next.seq![next.seq!.length - 1].id);
  }
  return { d: cur, added, ids };
}

/** Photo spots the post would have at its most slides (variants in turn), to cap a multi-pick. */
export function maxSlots(d: Draft) {
  const spec = d.tpl.seq!;
  const seq: SeqSlide[] = [...d.seq!];
  while (seq.length < spec.max) seq.push(nextSlide(spec, seq));
  return seqSlots(d.tpl, seq);
}

/**
 * Puts spare photo `i` in the first empty spot (reading order). With no empty spot and room for a slide, a slide is added for it.
 * Returns null when there is nowhere to put it: no slide left, or a new slide would bring no photo place (a tip).
 */
export function placeSpare(d: Draft, i: number, set: SetId): Draft | null {
  const spare = d.spare ?? [];
  const pick = spare[i];
  if (!pick) return d;
  const rest = spare.filter((_, k) => k !== i);
  const order = slotMap(d.tpl, d.seq!).reading;
  const slot = order.find((s) => !d.raw[s]);
  if (slot !== undefined) {
    const raw = [...d.raw];
    const crop = [...d.crop];
    raw[slot] = pick.img;
    crop[slot] = pick.crop;
    return { ...d, raw, crop, spare: rest };
  }
  if (!canAdd(d)) return null;
  // The slide takes the spare photos in turn; the chosen one goes first.
  const next = addSlide({ ...d, spare: [pick, ...rest] }, set);
  return next.raw.length === d.raw.length ? null : next;
}

/** The words of the slides the post has: a removed slide's words stay in `Draft.text` but are not part of what the post says. */
export function liveText(d: Draft): Record<string, string> {
  if (!d.seq) return d.text;
  const ids = new Set(d.seq.map((s) => s.id));
  return Object.fromEntries(Object.entries(d.text).filter(([k]) => !k.includes('.') || ids.has(k.slice(0, k.indexOf('.')))));
}

/** The same slides, photos and spare ones? (For the discard prompt.) */
export function sameSeq(a: Draft, b: Draft) {
  const x = a.seq ?? [];
  const y = b.seq ?? [];
  const sa = a.spare ?? [];
  const sb = b.spare ?? [];
  return x.length === y.length && x.every((s, i) => s.id === y[i].id && s.v === y[i].v) && sa.length === sb.length && sa.every((s, i) => s.img === sb[i].img && s.crop === sb[i].crop);
}
