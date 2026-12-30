import type { Draft } from './Editor';
import type { Came } from './fromPhotos';
import { sameEdit } from '../engine/placed';
import { liveText, sameSeq } from './seqEdit';

const shallow = (a?: object, b?: object) => a === b || (!!a && !!b && Object.keys({ ...a, ...b }).every((k) => (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k]));
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The Creator choices (look, layout, per-frame count, shown items, format, type): a Look-only change is an edit too. */
const sameCreator = (a?: Draft['creator'], b?: Draft['creator']) => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * True when two drafts hold the same choices. `set()` makes a new draft object for any tap, even one that changes nothing
 * (the filter that is already on, a reset of unchanged text), so "edited" has to look at the values, not the object.
 */
export function sameEdits(a: Draft, b: Draft) {
  return (
    a === b ||
    // by id: a Creator post gets a new template object when its items per frame change (that number is in `creator`)
    (a.tpl.id === b.tpl.id &&
      a.filter === b.filter &&
      a.strength === b.strength &&
      a.accent === b.accent &&
      a.watermark === b.watermark &&
      a.reel?.len === b.reel?.len &&
      a.reel?.tr === b.reel?.tr &&
      a.reel?.music?.src === b.reel?.music?.src &&
      a.reel?.music?.id === b.reel?.music?.id &&
      a.reel?.music?.start === b.reel?.music?.start &&
      a.reel?.music?.sync === b.reel?.music?.sync &&
      a.reel?.music?.vol === b.reel?.music?.vol &&
      (a.text === b.text || shallow(liveText(a), liveText(b))) &&
      shallow(a.type, b.type) &&
      shallow(a.grid, b.grid) &&
      sameList(a.raw, b.raw) &&
      sameList(a.crop, b.crop) &&
      sameList(a.held ?? [], b.held ?? []) &&
      sameEdit(a.edit, b.edit) &&
      sameCreator(a.creator, b.creator) &&
      sameSeq(a, b))
  );
}

/*
 * Posts begun with "Start with your photos" (they have a `pick`): which slots the person placed a photo in, and the order of the photos.
 * Any other draft passes through all of these as the same object.
 */

/** Marks slots as held: "Arrange again" leaves their photos where they are. */
export function hold(d: Draft, ...slots: number[]): Draft {
  if (!d.pick) return d;
  const fresh = slots.filter((s) => s >= 0 && s < d.raw.length && !d.held?.includes(s));
  return fresh.length ? { ...d, held: [...new Set([...(d.held ?? []), ...fresh])].sort((a, b) => a - b) } : d;
}

/** The marks after `count` slots from `start` on are gone: theirs go, those behind move up. */
export const heldWithout = (held: number[], start: number, count: number) => held.flatMap((s) => (s < start ? [s] : s < start + count ? [] : [s - count]));

const files = (d: Draft) => [...d.raw, ...(d.spare ?? []).map((s) => s.img)].flatMap((im) => (im?.src ? [im.src] : []));

/**
 * The draft after any change, as it is kept. Photos no longer in it leave the `pick` and new ones go to its end, a slot without a photo is
 * not held, and the line and the "Arrange again" count go once photos, crops, holds or slides changed, unless the change brought its own.
 * The note of the words that came along (`came`, fromPhotos.ts) goes once anything changed: the post is then the person's, closed and opened or not.
 */
export function settle(before: Draft, d: Draft): Draft {
  if (!d.pick || before === d) return d;
  let out = d;
  const here = new Set(files(d));
  const pick = [...new Set([...d.pick.filter((f) => here.has(f)), ...here])];
  if (!sameList(pick, d.pick)) out = { ...out, pick };
  if (out.held?.some((s) => !out.raw[s])) out = { ...out, held: out.held.filter((s) => out.raw[s]) };
  if ((out.line || out.again) && out.line === before.line && out.again === before.again && !samePlaces(before, out)) out = { ...out, line: undefined, again: undefined };
  const was = (before as Draft & Came).came;
  if (was && was === (out as Draft & Came).came && !(samePlaces(before, out) && sameEdits(before, { ...out, raw: before.raw }))) out = { ...out, came: undefined } as Draft;
  return out;
}

/** The same photos in the same slots, framed and held alike? By file: a photo's object changes when its face check arrives. */
export const samePlaces = (a: Draft, b: Draft) =>
  sameList(files(a), files(b)) && sameList(a.raw.map((i) => i?.src), b.raw.map((i) => i?.src)) && sameList(a.crop, b.crop) && sameList(a.held ?? [], b.held ?? []) && sameList((a.seq ?? []).map((s) => s.id), (b.seq ?? []).map((s) => s.id));
