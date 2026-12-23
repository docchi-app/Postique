import type { Draft } from './Editor';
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
      sameEdit(a.edit, b.edit) &&
      sameCreator(a.creator, b.creator) &&
      sameSeq(a, b))
  );
}
