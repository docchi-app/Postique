import { useSyncExternalStore } from 'react';
import type { Draft } from '../../ui/Editor';
import { slotMap } from '../../engine/seq';
import { withPerFrame } from '../../engine/doc/compile';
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
/** `n` if the doc allows it as items-per-frame, else the doc's default. */
export const perFrameFor = (doc: TemplateDoc | undefined, n: number | undefined) => (doc ? (n !== undefined && doc.items.perPage.allowed.includes(n) ? n : doc.items.perPage.default) : (n ?? 1));

export type CrItem = { id: string; n: number; slot: number | null; img: Img | null };

/** The post's items in reading order: the seq bodies (one photo each), or the one item of a template without a seq. */
export function crItems(d: Draft): CrItem[] {
  const doc = docOf(d);
  if (!d.tpl.seq && doc && doc.format === 'reel916') {
    // A Reel has no pages: its items are the fixed photo spots after the post's own (b1..bN).
    const fixed = doc.items.fixed ?? 0;
    return Array.from({ length: doc.items.max }, (_, i) => ({ id: `b${i + 1}`, n: i + 1, slot: fixed + i, img: d.raw[fixed + i] ?? null }));
  }
  if (d.tpl.seq && d.seq) {
    return slotMap(d.tpl, d.seq).bodies.map((b, i) => ({ id: b.id, n: i + 1, slot: b.count ? b.start : null, img: b.count ? (d.raw[b.start] ?? null) : null }));
  }
  return [{ id: 'b1', n: 1, slot: d.tpl.slots ? 0 : null, img: d.raw[0] ?? null }];
}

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

/** Swaps item `i` with its neighbour (`dir` ±1): the photo and crop go with it; its words follow its id. Only for one-photo items. */
export function moveItem(d: Draft, i: number, dir: -1 | 1): Draft {
  if (!d.seq || !d.tpl.seq) return d;
  const j = i + dir;
  if (j < 0 || j >= d.seq.length) return d;
  const m = slotMap(d.tpl, d.seq).bodies;
  if (m[i].count !== 1 || m[j].count !== 1) return d;
  const seq = [...d.seq];
  [seq[i], seq[j]] = [seq[j], seq[i]];
  const raw = [...d.raw];
  const crop = [...d.crop];
  [raw[m[i].start], raw[m[j].start]] = [raw[m[j].start], raw[m[i].start]];
  [crop[m[i].start], crop[m[j].start]] = [crop[m[j].start], crop[m[i].start]];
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
