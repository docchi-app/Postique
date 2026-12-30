/*
 * "Start with your photos": from the design that was chosen for the photos to a draft, and from one design to another in an open draft.
 * Plain functions; the screens call them (docs/team/features/start-with-photos-logic.md, sections 1, 3 and 4).
 */
import { seqFields, seqText } from '../engine/seq';
import type { Choice } from '../engine/design/choose';
import type { Img } from '../engine/types';
import { newDraft, type Draft } from './Editor';
import { countedSpots } from './seqEdit';

/** What of a `Choice` a draft needs. `order` and `unused` are numbers into the photos given beside it. */
export type Chosen = Pick<Choice, 'design' | 'seq' | 'order' | 'unused'>;
/** What the draft remembers without saving it: the line under the strip, and where "Arrange again" is. */
export type Memory = Pick<Draft, 'line' | 'again'>;

/** The photos of a draft in picking order, spares included, each once: what `chooseDesigns` is asked with, and what its numbers then mean. */
export function photosOf(d: Draft): Img[] {
  const by = new Map<File, Img>();
  // The photo behind the whole post was picked for that: it takes no part in the slides.
  for (const im of [...d.raw.slice(0, countedSpots(d)), ...(d.spare ?? []).map((s) => s.img)]) if (im?.src && !by.has(im.src)) by.set(im.src, im);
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
    raw: [...c.order.map((i) => photos[i] ?? null), ...(c.design.seq?.ground ? [null] : [])],
    crop: [...c.order.map(() => 'auto' as const), ...(c.design.seq?.ground ? ['auto' as const] : [])],
    spare: spares(photos, c.unused),
    pick: photos.flatMap((im, i) => (im?.src && inIt.has(i) ? [im.src] : [])),
    line: memory.line,
    again: memory.again,
  };
}

/** What of a post goes along to another design, in the same draft or in a new one. */
export const goesAlong = (d: Draft): Partial<Draft> => ({ filter: d.filter, strength: d.strength, watermark: d.watermark, ...(d.reel ? { reel: d.reel } : {}) });

/**
 * The words the person has typed, by field key, across designs that do not all have the same fields: those remembered with the post `d`, and what
 * `d` shows wins for each of its own fields: the word typed there (`typed`), or none where nothing typed is on screen (Undo, or the design's own put back).
 */
export function wordsAlong(d: Draft & Came, typed: Record<string, string> | null): Record<string, string> {
  const out = { ...d.remembered };
  for (const f of d.tpl.seq && d.seq ? seqFields(d.tpl, d.seq) : d.tpl.fields) delete out[f.key];
  return { ...out, ...typed };
}

/**
 * Carried by a draft that has a `pick`, by field key. `came`, saved: the words a press of "Another design" put on the post from a design before;
 * while a word is still as noted it is not one typed on this post. It goes with any change (`settle`). Older drafts have none.
 * `remembered`, never saved: the typed words of the designs before (`wordsAlong`). It is on the draft so that Undo takes it back with the post.
 */
export type Came = { came?: Record<string, string>; remembered?: Record<string, string> };

/** `made` (another design, `d` as it comes) with those of the words `along` that it has a field for, noted as come along; all of them remembered. */
export function worded(d: Draft, along: Record<string, string>): Draft & Came {
  const came = Object.fromEntries(Object.entries(along).filter(([k]) => k in d.text));
  return { ...d, text: { ...d.text, ...came }, ...(Object.keys(came).length ? { came } : {}), remembered: along };
}

/** Is every word in `words` (those typed on `d`) still one that came along? False for none at all: then something else was changed. */
export const allCame = (d: Draft & Came, words: Record<string, string>) => Object.keys(words).length > 0 && Object.entries(words).every(([k, v]) => d.came?.[k] === v);

/** `made` (another design) with the photo behind the post `d`: in its own place there, else waiting with the unused ones. */
export function groundAlong(d: Draft, made: Draft): Draft {
  const n = countedSpots(d);
  const img = d.raw[n];
  if (!img) return made;
  const crop = d.crop[n] ?? 'auto';
  const to = countedSpots(made);
  return to < made.raw.length ? { ...made, raw: [...made.raw.slice(0, to), img], crop: [...made.crop.slice(0, to), crop], held: [to] } : { ...made, spare: [...(made.spare ?? []), { img, crop }] };
}

/**
 * The photos of `d` in the order a list of choices was made with (`files`), which its numbers count. `left`: the ones the list does not know,
 * a photo that was behind the post then and waits with the unused ones now. Null: a photo of the list is no longer among them, so the list is stale.
 */
export function photosFor(files: File[], d: Draft): { photos: Img[]; left: File[] } | null {
  const by = new Map(photosOf(d).map((p) => [p.src!, p]));
  if (files.some((f) => !by.has(f))) return null;
  return { photos: files.map((f) => by.get(f)!), left: [...by.keys()].filter((f) => !files.includes(f)) };
}

/** `made` with the waiting photos `left` of `d`: the first behind the post when that place is there and empty, the others still waiting. None is lost. */
export function leftAlong(d: Draft, made: Draft, left: File[]): Draft {
  return left.reduce((m, f) => {
    const sp = d.spare?.find((x) => x.img.src === f);
    if (!sp) return m;
    const to = countedSpots(m);
    const free = to < m.raw.length && !m.raw[to];
    return free ? { ...m, raw: [...m.raw.slice(0, to), sp.img], crop: [...m.crop.slice(0, to), sp.crop], held: [to] } : { ...m, spare: [...(m.spare ?? []), sp] };
  }, made);
}

/**
 * The open draft with this choice in it, for one `set(() => ...)`: that is one Undo step, also when the design changes.
 * Another design: its own words, colour and type style, no holds; the filter, its strength, the watermark and the song stay.
 * The design already on screen ("Arrange again", "Check again"): only photos move, and held slots keep theirs, whatever `order` says there.
 */
export function replaceChoice(d: Draft, photos: (Img | null)[], c: Chosen, memory: Memory = {}): Draft {
  const pick = d.pick;
  const n = countedSpots(d);
  if (c.design.id !== d.tpl.id || c.order.length !== n) {
    return groundAlong(d, { ...openChoice(photos, c, memory), ...goesAlong(d), ...(pick ? { pick } : {}) });
  }
  const stays = (s: number) => !!d.held?.includes(s) || (!!d.raw[s]?.src && d.raw[s]!.src === photos[c.order[s]]?.src);
  const { came } = d as Draft & Came;
  return {
    ...d,
    // Moving photos changes no words: a fresh object is a note this change brought itself (`settle`).
    ...(came ? { came: { ...came } } : {}),
    raw: [...c.order.map((i, s) => (stays(s) ? d.raw[s] : (photos[i] ?? null))), ...d.raw.slice(n)],
    crop: [...c.order.map((_, s) => (stays(s) ? d.crop[s] : 'auto')), ...d.crop.slice(n)],
    spare: spares(photos, c.unused),
    line: memory.line,
    again: memory.again,
  };
}
