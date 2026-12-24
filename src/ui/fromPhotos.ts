/*
 * "Start with your photos": from the design that was chosen for the photos to a draft, and from one design to another in an open draft.
 * Plain functions; the screens call them (docs/team/features/start-with-photos-logic.md, sections 1, 3 and 4).
 */
import { seqText } from '../engine/seq';
import type { Choice } from '../engine/design/choose';
import type { Img } from '../engine/types';
import { newDraft, type Draft } from './Editor';

/** What of a `Choice` a draft needs. `order` and `unused` are numbers into the photos given beside it. */
export type Chosen = Pick<Choice, 'design' | 'seq' | 'order' | 'unused'>;
/** What the draft remembers without saving it: the line under the strip, and where "Arrange again" is. */
export type Memory = Pick<Draft, 'line' | 'again'>;

/** The photos of a draft in picking order, spares included, each once: what `chooseDesigns` is asked with, and what its numbers then mean. */
export function photosOf(d: Draft): Img[] {
  const by = new Map<File, Img>();
  for (const im of [...d.raw, ...(d.spare ?? []).map((s) => s.img)]) if (im?.src && !by.has(im.src)) by.set(im.src, im);
  // A cut and the covered lines belong to the spot the photo was in.
  const plain = (im: Img): Img => (im.cut === undefined && !im.covers ? im : (({ cut: _, covers: __, ...rest }) => rest)(im));
  return (d.pick ?? []).flatMap((f) => by.get(f) ?? []).map(plain);
}

const spares = (photos: (Img | null)[], unused: number[]) => unused.flatMap((i) => (photos[i] ? [{ img: photos[i]!, crop: 'auto' as const }] : []));

/** A new draft of the chosen design with the photos in it. `photos` as they were given to `chooseDesigns`; one that did not open is left out. */
export function openChoice(photos: (Img | null)[], c: Chosen, memory: Memory = {}): Draft {
  const base = newDraft(c.design);
  const inIt = new Set([...c.order, ...c.unused]);
  return {
    ...base,
    ...(c.design.seq ? { seq: c.seq, text: seqText(c.design, c.seq, 'en') } : {}),
    raw: c.order.map((i) => photos[i] ?? null),
    crop: c.order.map(() => 'auto' as const),
    spare: spares(photos, c.unused),
    pick: photos.flatMap((im, i) => (im?.src && inIt.has(i) ? [im.src] : [])),
    line: memory.line,
    again: memory.again,
  };
}

/** What of a post goes along to another design, in the same draft or in a new one. */
export const goesAlong = (d: Draft): Partial<Draft> => ({ filter: d.filter, strength: d.strength, watermark: d.watermark, ...(d.reel ? { reel: d.reel } : {}) });

/**
 * The open draft with this choice in it, for one `set(() => ...)`: that is one Undo step, also when the design changes.
 * Another design: its own words, colour and type style, no holds; the filter, its strength, the watermark and the song stay.
 * The design already on screen ("Arrange again", "Check again"): only photos move, and held slots keep theirs, whatever `order` says there.
 */
export function replaceChoice(d: Draft, photos: (Img | null)[], c: Chosen, memory: Memory = {}): Draft {
  const pick = d.pick;
  if (c.design.id !== d.tpl.id || c.order.length !== d.raw.length)
    return { ...openChoice(photos, c, memory), ...goesAlong(d), ...(pick ? { pick } : {}) };
  const stays = (s: number) => !!d.held?.includes(s) || (!!d.raw[s]?.src && d.raw[s]!.src === photos[c.order[s]]?.src);
  return {
    ...d,
    raw: c.order.map((i, s) => (stays(s) ? d.raw[s] : (photos[i] ?? null))),
    crop: c.order.map((_, s) => (stays(s) ? d.crop[s] : 'auto')),
    spare: spares(photos, c.unused),
    line: memory.line,
    again: memory.again,
  };
}
