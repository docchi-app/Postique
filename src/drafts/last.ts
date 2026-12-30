import type { DraftRecord } from './db';

/**
 * What the page could not finish when it went away, in localStorage because only that is written before the page is gone
 * (a database write that has just started is thrown away with it).
 *
 * - `pq.last.<draft id>`: the newest state of a draft that was still waiting to be written, without its picture and photos.
 * - `pq.gone`: drafts whose removal had started, each with the time of it: { id: ms }. What another tab wrote after that time is kept.
 * - `pq.room`: those of them that were being removed to make room, [id]: when the next start finishes one, the person is told.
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
  /** A new post that room was still being made for: with the list full, a "Saved ✓" draft gives way to it. */
  waits?: true;
};

const KEY = 'pq.last.';
const GONE = 'pq.gone';
const ROOM = 'pq.room';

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

/** Draft id → when its removal started. One without a time (a plain list of ids) counts as removed whatever was written later. */
export const goneAt = (): Map<string, number> =>
  quiet(() => {
    const a = JSON.parse(localStorage.getItem(GONE) ?? '{}') as Record<string, unknown> | unknown[] | null;
    const all: [unknown, unknown][] = Array.isArray(a) ? a.map((id) => [id, null]) : Object.entries(a ?? {});
    return new Map(all.flatMap(([id, at]) => (typeof id === 'string' ? [[id, typeof at === 'number' ? at : Infinity] as const] : [])));
  }) ?? new Map();

const setGone = (m: Map<string, number>) => void quiet(() => (m.size ? localStorage.setItem(GONE, JSON.stringify(Object.fromEntries(m))) : localStorage.removeItem(GONE)));

export const roomGone = (): string[] => quiet(() => (JSON.parse(localStorage.getItem(ROOM) ?? '[]') as string[]).filter((id) => typeof id === 'string')) ?? [];
const setRoom = (ids: string[]) => void quiet(() => (ids.length ? localStorage.setItem(ROOM, JSON.stringify(ids)) : localStorage.removeItem(ROOM)));

/** These drafts are being removed: whatever was left for them goes too, and the removal is finished later if the page ends first. */
export const markGone = (ids: string[], forRoom = false) => {
  ids.forEach((id) => dropLast(id));
  const now = goneAt();
  ids.forEach((id) => now.set(id, Date.now()));
  setGone(now);
  if (forRoom) setRoom([...new Set([...roomGone(), ...ids])]);
};
/** The removal is done (or failed while the page is still here, and the drafts stay). With `upTo`, a removal started after that time is not touched. */
export const unmarkGone = (ids: string[], upTo?: Map<string, number>) => {
  const now = goneAt();
  const done = ids.filter((id) => now.has(id) && now.get(id)! <= (upTo?.get(id) ?? Infinity));
  done.forEach((id) => now.delete(id));
  if (done.length) setGone(now);
  const room = roomGone();
  if (room.some((id) => !now.has(id))) setRoom(room.filter((id) => now.has(id)));
};
