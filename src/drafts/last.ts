import type { DraftRecord } from './db';

/**
 * What the page could not finish when it went away, in localStorage because only that is written before the page is gone
 * (a database write that has just started is thrown away with it).
 *
 * - `pq.last.<draft id>`: the newest state of a draft that was still waiting to be written, without its picture and photos.
 * - `pq.gone`: drafts whose removal had started.
 *
 * Both are finished by db.ts the next time the database opens, before anything reads a draft, and then removed.
 * Written only when the page may be going away, never while typing. A full or blocked localStorage changes nothing: the usual save goes on.
 */
export type Last = {
  rec: DraftRecord;
  /** Photos the draft cannot be shown without. */
  need: string[];
  /** This draft had never been in the database: when it is not there, it was not deleted, it is new. */
  fresh: boolean;
};

const KEY = 'pq.last.';
const GONE = 'pq.gone';

const quiet = <T>(fn: () => T): T | undefined => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};

export const readLast = (id: string): Last | undefined =>
  quiet(() => {
    const l = JSON.parse(localStorage.getItem(KEY + id) ?? 'null') as Last | null;
    return l && l.rec?.id === id && typeof l.rec.json === 'string' && typeof l.rec.updated === 'number' && Array.isArray(l.need) ? l : undefined;
  });

export const lastIds = (): string[] => quiet(() => Object.keys(localStorage).flatMap((k) => (k.startsWith(KEY) ? [k.slice(KEY.length)] : []))) ?? [];

/** Kept unless another tab left something newer. True when it is there. */
export const putLast = (l: Last): boolean =>
  !!quiet(() => {
    const there = readLast(l.rec.id);
    if (there && there.rec.updated > l.rec.updated) return false;
    localStorage.setItem(KEY + l.rec.id, JSON.stringify(l));
    return true;
  });

/** Removes it; with `upTo`, only when it is not newer than that. */
export const dropLast = (id: string, upTo = Infinity) =>
  void quiet(() => {
    if (upTo === Infinity || (readLast(id)?.rec.updated ?? 0) <= upTo) localStorage.removeItem(KEY + id);
  });

export const goneIds = (): string[] =>
  quiet(() => {
    const a = JSON.parse(localStorage.getItem(GONE) ?? '[]') as unknown;
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  }) ?? [];

const setGone = (ids: string[]) => void quiet(() => (ids.length ? localStorage.setItem(GONE, JSON.stringify(ids)) : localStorage.removeItem(GONE)));

/** These drafts are being removed: whatever was left for them goes too, and the removal is finished later if the page ends first. */
export const markGone = (ids: string[]) => {
  ids.forEach((id) => dropLast(id));
  setGone([...new Set([...goneIds(), ...ids])]);
};
/** The removal is done (or failed while the page is still here, and the drafts stay). */
export const unmarkGone = (ids: string[]) => {
  const now = goneIds();
  if (now.length) setGone(now.filter((id) => !ids.includes(id)));
};
