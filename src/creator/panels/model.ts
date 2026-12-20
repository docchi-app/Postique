import { useSyncExternalStore } from 'react';
import type { Draft } from '../../ui/Editor';
import { slotMap } from '../../engine/seq';
import type { Img } from '../../engine/types';
import type { TemplateDoc } from '../../engine/doc/types';
import type { Template } from '../../engine/types';

/** The doc of a template, once S1 attaches it (`tpl.doc`); until then the panels read the template's own seq spec. */
export const docOf = (d: Draft): TemplateDoc | undefined => (d.tpl as Template & { doc?: TemplateDoc }).doc;

export type CrItem = { id: string; n: number; slot: number | null; img: Img | null };

/** The post's items in reading order: the seq bodies (one photo each), or the one item of a template without a seq. */
export function crItems(d: Draft): CrItem[] {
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
