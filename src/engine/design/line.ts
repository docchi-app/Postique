/*
 * The one line under a post begun with "Start with your photos" (docs/team/features/start-with-photos-logic.md, section 5).
 * Values in; the number of the first true row and its N out. The words are in i18n.ts (`swp.line`).
 */
import type { Kind } from './arrange';

export type LineRow = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
/**
 * `late`: only on a row 10 or a row 2 line, the photos whose faces were not checked. It is said beside the ones left out, or after the first 20.
 * `out`: only on a row 2 line, those of the first 20 that did not fit. "Only the first 20 are used" alone would be untrue.
 */
export type Line = { row: LineRow; n: number; late?: number; out?: number };
const firstTwenty = (n: number, out: number, late = 0): Line => ({ row: 2, n, ...(out ? { out } : {}), ...(late ? { late } : {}) });
/** Rows 1 and 2 stay with "Arrange again" and "Another design". What did not fit of the first 20 is counted for what is now on screen. */
export const stays = (before: Line, out: number, late = before.late): Line => (before.row === 2 ? firstTwenty(before.n, out, late) : { ...before });

type Found = { kind: Kind }[];
export type LineIn = {
  /** `order[slot]`: the photo in that slot. */
  order: number[];
  /** Usable photos left for the tray. */
  unused: number[];
  /** Faults of the pick's own order, and those still there now. */
  was: Found;
  left: Found;
  /** Boxes that may be no face, still cut, joined or under words. */
  doubt: [number, number, number];
  /** Photos used whose first view place is not the one the pick's order gives. */
  moved: number;
  /** See Arranged: false, and "a clearer one is shown big" would not be true. */
  clearer?: boolean;
  /** Photos that cannot be read, and files that did not open. */
  lost: number[];
  nulls: number;
  /** Files beyond the first 20. */
  over: number;
  took: { late: number };
  /** After "Arrange again" the order is no longer the person's, so it is not spoken about. */
  again?: boolean;
};

type Family = 'face' | 'join' | 'word' | 'poor' | 'same' | 'alike';
const FAMILY: Record<Kind, Family> = { cut: 'face', hid: 'face', join: 'join', word: 'word', cover: 'poor', large: 'poor', twice: 'same', blur: 'same', next: 'same', twins: 'alike' };

/** Rows 4 to 9: why the photos moved. A reason is named only when it is the one reason and nothing of its kind is left. */
function movedRow({ was, left, doubt, clearer = true }: LineIn): LineRow {
  const still = new Set(left.map((f) => f.kind));
  const gone = new Set(was.filter((f) => !still.has(f.kind)).map((f) => FAMILY[f.kind]));
  const remains = (...families: Family[]) => left.some((f) => families.includes(FAMILY[f.kind]));
  const only = (...families: Family[]) => gone.size > 0 && [...gone].every((f) => families.includes(f)) && !remains(...families);
  if (only('face') && !doubt[0]) return 4;
  if (only('join') && !doubt[1]) return 5;
  if (only('word') && !doubt[2]) return 6;
  if (only('poor') && clearer) return 7;
  if (only('same', 'alike')) return 8;
  return 9;
}

/** The first true row, in the order 1, 2, 3, 10, 11, 4 to 9, 12, or null: no line. Rows 3 and 10 both true: one row 10 line with `late`. */
export function lineOf(v: LineIn): Line | null {
  const failed = v.lost.length + v.nulls;
  if (failed > 0) return { row: 1, n: failed };
  if (v.over > 0) return firstTwenty(v.over, v.unused.length, v.took.late);
  // Not checked must not hide left out: one line says both.
  if (v.took.late > 0) return v.unused.length > 0 ? { row: 10, n: v.unused.length, late: v.took.late } : { row: 3, n: v.took.late };
  // Before the moves: a photo that is not in the post, or is in it twice, matters more than one that changed its place.
  if (v.unused.length > 0) return { row: 10, n: v.unused.length };
  const times = new Map<number, number>();
  for (const p of v.order) times.set(p, (times.get(p) ?? 0) + 1);
  const repeated = [...times.values()].filter((t) => t > 1).length;
  if (repeated > 0) return { row: 11, n: repeated };
  if (!v.again && v.moved > 0) return { row: movedRow(v), n: v.moved };
  if (!v.again && times.size > 1) return { row: 12, n: 0 };
  return null;
}

/**
 * The line after "Arrange again". `first`: the first arrangement is back, with its `own` line. `before`: the line on screen at the press.
 * A photo placed by hand takes the line away (and the first arrangement is then one that has none): what is left out, or used twice, is counted
 * from what is on screen. The faces not checked are only carried from a line on screen, never counted anew.
 */
export function lineAgain(v: { first: boolean; own?: Line; before?: Line; order: number[]; unused: number[] }): Line | undefined {
  if (v.first && v.own) return { ...v.own };
  if (!v.first && v.before && v.before.row <= 2) return stays(v.before, v.unused.length);
  const late = v.before?.row === 3 ? v.before.n : (v.before?.late ?? 0);
  return lineOf({ order: v.order, unused: v.unused, was: [], left: [], doubt: [0, 0, 0], moved: 0, lost: [], nulls: 0, over: 0, took: { late }, again: true }) ?? undefined;
}
