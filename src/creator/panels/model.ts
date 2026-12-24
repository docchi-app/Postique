import { useSyncExternalStore } from 'react';
import type { Draft } from '../../ui/Editor';
import { JOBS } from '../jobs';
import type { FrameId, JobId } from '../contract';
import { offeredFrames } from '../../engine/doc/frames';
import { slotMap } from '../../engine/seq';
import { withPerFrame } from '../../engine/doc/compile';
import { hasProductSwitch } from '../../engine/doc/productwords';
import type { Img } from '../../engine/types';
import type { TemplateDoc } from '../../engine/doc/types';
import { DOCS as ALL_DOCS } from '../../templates/creator/docs/all';
import type { Template } from '../../engine/types';

/** Every Creator doc by template id (read-only; the engine compiles the same JSON). The panels read items/frames/type options from here. */
const DOCS = new Map(ALL_DOCS.map((x) => [x.id, x]));
/** The doc behind a Creator draft's template (`tpl.doc` if the engine ever attaches it, else the registry above). */
export const docOf = (d: Draft): TemplateDoc | undefined => (d.tpl as Template & { doc?: TemplateDoc }).doc ?? DOCS.get(d.tpl.id);

/** The doc of a Creator template id (the share and View switch read the sibling's doc). */
export const docById = (id: string) => DOCS.get(id);
/** The frames Look offers for a post: the one list for the panel and for the draft reader, so a frame that can be picked is a frame that opens again. */
export const framesOf = (doc: TemplateDoc | undefined, job: JobId): FrameId[] => (doc ? offeredFrames(doc) : JOBS[job].options.frames);
/** Jobs whose photos are the person's own or nothing: they start empty, and their pictures (chat screenshots, a client's before / after) never enter Recent. */
export const ownPhotosOnly = (job: string | undefined) => job === 'cr-love' || job === 'cr-ba';

/**
 * A Words box the post does not use (Product Reel's One / Several products): per-product name and price with one product; the shared name and price
 * (and an empty shared benefit word) with several. A benefit word that is already filled stays: it is on the post.
 */
export function wordHidden(d: Draft, key: string): boolean {
  const doc = d.creator && docOf(d);
  if (!doc || !hasProductSwitch(doc)) return false;
  const several = d.creator!.show.several === true;
  const dot = key.indexOf('.');
  if (dot >= 0) return !several && /^(name|price)$/.test(key.slice(dot + 1));
  return several && (/^(name|price)$/.test(key) || (/^w[123]$/.test(key) && !d.text[key]?.trim()));
}

/** Does the Words panel switch between items? Not on a one-product Reel: every photo wears the same words there. */
export function wordItems(d: Draft): CrItem[] {
  const doc = docOf(d);
  return doc && hasProductSwitch(doc) && d.creator?.show.several !== true ? [] : crItems(d);
}

/** `n` if the doc allows it as items-per-frame, else the doc's default. */
export const perFrameFor = (doc: TemplateDoc | undefined, n: number | undefined) => (doc ? (n !== undefined && doc.items.perPage.allowed.includes(n) ? n : doc.items.perPage.default) : (n ?? 1));

/** `slot2` / `img2`: the second photo of a before/after PAIR item (`items.photo: 2`); absent for a one-photo item. */
export type CrItem = { id: string; n: number; slot: number | null; img: Img | null; slot2?: number | null; img2?: Img | null };

/** The post's items in reading order: the seq bodies (one photo each), or the one item of a template without a seq. */
export function crItems(d: Draft): CrItem[] {
  const doc = docOf(d);
  if (!d.tpl.seq && doc && doc.format === 'reel916') {
    // A Reel has no pages: its items are the fixed photo spots after the post's own (b1..bN).
    const fixed = doc.items.fixed ?? 0;
    const st = doc.items.photo === 2 ? 2 : 1; // photo slots per item
    return Array.from({ length: doc.items.max }, (_, i) => ({ id: `b${i + 1}`, n: i + 1, slot: fixed + i * st, img: d.raw[fixed + i * st] ?? null, ...(st === 2 ? { slot2: fixed + i * 2 + 1, img2: d.raw[fixed + i * 2 + 1] ?? null } : {}) }));
  }
  if (d.tpl.seq && d.seq) {
    return slotMap(d.tpl, d.seq).bodies.map((b, i) => ({ id: b.id, n: i + 1, slot: b.count ? b.start : null, img: b.count ? (d.raw[b.start] ?? null) : null, ...(b.count === 2 ? { slot2: b.start + 1, img2: d.raw[b.start + 1] ?? null } : {}) }));
  }
  return [{ id: 'b1', n: 1, slot: d.tpl.slots ? 0 : null, img: d.raw[0] ?? null }];
}

/** The boxes on screen. A Reel's spare spots are optional: only up to the last one with a photo (or the one chosen), so none appear by changing the format. */
export function shownItems(d: Draft, items: CrItem[], cur = 0): CrItem[] {
  if (d.tpl.seq || items.length < 2) return items;
  const last = items.reduce((n, it, i) => (it.img || it.img2 ? i : n), 0);
  return items.slice(0, Math.max(last, cur) + 1);
}

/** "One product" is on: the boxes are that product's photos, not items. */
export const onePhotoSet = (d: Draft) => {
  const doc = docOf(d);
  return !!doc && hasProductSwitch(doc) && d.creator?.show.several !== true;
};

/** How many items the post takes and which "per frame" numbers it offers. */
export function itemsRange(d: Draft): { min: number; max: number; allowed: number[] } {
  const doc = docOf(d);
  if (doc) return { min: doc.items.min, max: doc.items.max, allowed: doc.items.perPage.allowed };
  const q = d.tpl.seq;
  return { min: q?.min ?? 1, max: q?.max ?? 1, allowed: [1] };
}

/** Sets items-per-frame: the template copy carries the number (it decides the slide count) and the draft remembers it. Undo-able as one edit. */
export function setPerFrame(d: Draft, n: number): Draft {
  return d.creator ? { ...d, tpl: withPerFrame(d.tpl, n), creator: { ...d.creator, perFrame: n } } : d;
}

/** Remembers the layout id for `n` photos per frame (each count keeps its own; the default id is stored as absent). */
export function setLayout(d: Draft, n: number, id: string, def: string): Draft {
  if (!d.creator) return d;
  const layout = { ...(d.creator.layout ?? {}) };
  if (id === def) delete layout[n];
  else layout[n] = id;
  const { layout: _old, ...rest } = d.creator;
  return { ...d, creator: { ...rest, ...(Object.keys(layout).length ? { layout } : {}) } };
}

/** Frames the post makes out of its items: ceil(items / perFrame). */
export const frameCount = (items: number, perFrame: number) => Math.ceil(items / Math.max(1, perFrame));

/** Swaps item `i` with its neighbour (`dir` ±1): the photo(s) and crop go with it; its words follow its id. */
export function moveItem(d: Draft, i: number, dir: -1 | 1): Draft {
  if (!d.seq || !d.tpl.seq) return d;
  const j = i + dir;
  if (j < 0 || j >= d.seq.length) return d;
  const m = slotMap(d.tpl, d.seq).bodies;
  if (m[i].count !== m[j].count || m[i].count < 1 || m[i].count > 2) return d;
  const seq = [...d.seq];
  [seq[i], seq[j]] = [seq[j], seq[i]];
  const raw = [...d.raw];
  const crop = [...d.crop];
  // a pair (2 photos) swaps both its photos, in order
  for (let k = 0; k < m[i].count; k++) {
    [raw[m[i].start + k], raw[m[j].start + k]] = [raw[m[j].start + k], raw[m[i].start + k]];
    [crop[m[i].start + k], crop[m[j].start + k]] = [crop[m[j].start + k], crop[m[i].start + k]];
  }
  return { ...d, seq, raw, crop };
}

/** The item the Words panel and the picture are on (0-based): a tiny shared store, so Items and Words agree. */
let cur = 0;
const subs = new Set<() => void>();
export const setCrItem = (i: number) => {
  if (i === cur) return;
  cur = i;
  subs.forEach((f) => f());
};
export const useCrItem = (count: number) => Math.min(useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => cur), Math.max(0, count - 1));
