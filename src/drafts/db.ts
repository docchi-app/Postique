/**
 * Drafts on the device: one IndexedDB database, two stores.
 *   drafts: one record per post   { id, v, tplId, json, ui?, updated, status, bytes, snap?, photoIds }
 *   photos: a copy of every picked photo  { id, draftId, blob, name, type, modified }
 * A photo belongs to exactly one draft (its id starts with the draft's), so deleting a draft deletes its photos in one transaction.
 * Writes go photos first, then the record: a kill in between leaves photos no record points at, and `sweep()` removes those.
 * Nothing here ever touches the network.
 */

import { cancelDrafts } from '../notify/cancel';
import { dropLast, goneAt, lastIds, markGone, readLast, roomGone, unmarkGone } from './last';
import { noteRow, rowNote } from './rowNote';

const DB_NAME = 'postique-drafts';
const DB_VERSION = 1;

export type DraftStatus = 'draft' | 'saved';

export type DraftRecord = {
  id: string;
  /** Format version of `json` (see codec.ts). */
  v: number;
  tplId: string;
  /** Started from photos (the design's `plain` words and name). */
  plain?: true;
  /** The encoded draft (codec.ts). A string, so a record is always written whole or not at all. */
  json: string;
  /** The editor's own state (tool, slide, sheet), opaque here. */
  ui?: unknown;
  updated: number;
  status: DraftStatus;
  /** What this draft takes on the device: its photos, text and snapshot. */
  bytes: number;
  /** A small JPEG of the post for Home and Settings. */
  snap?: Blob;
  /** The `updated` of the state `snap` was made from. Older than `updated`, or missing: the picture may be an old one. */
  snapAt?: number;
  /** Photos this record uses (the others of this draft are orphans). */
  photoIds: string[];
  /** Photos made / filled, for the "4 of 6 photos" line. */
  have?: number;
  total?: number;
};

export type PhotoRecord = { id: string; draftId: string; blob: Blob; name: string; type: string; modified: number };

/** Why a write did not happen: the phone is out of room, or the browser does not allow it (private window, blocked, broken). */
type DbFail = 'quota' | 'unavailable';

export class DbError extends Error {
  constructor(
    public reason: DbFail,
    cause?: unknown,
  ) {
    super(reason);
    this.cause = cause;
  }
}

const asError = (e: unknown) => {
  const n = (e as { name?: string } | null)?.name;
  return e instanceof DbError ? e : new DbError(n === 'QuotaExceededError' ? 'quota' : 'unavailable', e);
};

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no indexedDB');
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (e) {
      reject(asError(e));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' }).createIndex('draft', 'draftId');
    };
    req.onsuccess = () => {
      const db = req.result;
      // Another tab upgrading or the browser closing the store: reopen on the next call.
      db.onclose = () => (opening = null);
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      // What the last visit could not finish comes first: nobody reads a draft before it is done.
      void finishLast(db).then(() => resolve(db));
    };
    req.onerror = () => reject(asError(req.error));
    req.onblocked = () => reject(new DbError('unavailable'));
  }).catch((e) => {
    // A failed open is tried again next time (the person may have left the private window, freed space ...).
    opening = null;
    throw asError(e);
  });
  return opening;
}

/** Drafts this page has seen in the database: one of these that is missing later was deleted, not "not written yet". */
const seen = new Set<string>();
export const wasStored = (id: string) => seen.has(id);
/** The database has opened in this visit (it never does in some private windows). */
export const isOpen = () => finished;

let tellMadeRoom: () => void;
/** A "Saved ✓" draft gave way for room while the database was opening. That can be before the app is drawn: asked late, it still answers. */
export const madeRoom = new Promise<void>((resolve) => (tellMadeRoom = resolve));

/**
 * Once per visit: finishes the removals and the writes that were cut off when the page went away (see last.ts), in one transaction.
 * A write is put back only over an older record, or as a new draft that had never been stored: a deleted draft stays deleted,
 * unless another tab went on with it after the removal had started: those words are newer than the removal, so the draft is kept.
 */
let finished = false;
async function finishLast(db: IDBDatabase): Promise<void> {
  if (finished) return;
  finished = true;
  const gone = [...goneAt().keys()];
  // A post waiting for room is looked at last: a "Saved ✓" draft with newer words of its own is unfinished again by then, and stays.
  const waits = (id: string) => Number(!!readLast(id)?.waits);
  const ids = lastIds().sort((a, b) => waits(a) - waits(b));
  if (!gone.length && !ids.length) return;
  const looked = new Map<string, number>();
  const marks = new Map<string, number>();
  const removed: string[] = [];
  let gaveWay = false;
  const ok = await new Promise<boolean>((resolve) => {
    try {
      const t = db.transaction(['drafts', 'photos'], 'readwrite');
      t.oncomplete = () => resolve(true);
      t.onabort = () => resolve(false);
      const drafts = t.objectStore('drafts');
      const photos = t.objectStore('photos');
      void (async () => {
        for (const id of gone) {
          const old = (await wrap(drafts.get(id))) as DraftRecord | undefined;
          // Read again now, with the database held: another tab may have finished this removal, or given it up.
          const at = goneAt().get(id);
          if (at === undefined) continue;
          marks.set(id, at);
          if (Math.max(old?.updated ?? 0, readLast(id)?.rec.updated ?? 0) > at) continue;
          await removeIn(t, id);
          removed.push(id);
          // Room was being made when the page went away, and its words were never seen.
          if (old && roomGone().includes(id)) gaveWay = true;
        }
        for (const id of ids) {
          const old = (await wrap(drafts.get(id))) as DraftRecord | undefined;
          const count = await wrap(drafts.count());
          const has = new Set((await wrap(photos.index('draft').getAllKeys(id))).map(String));
          // Read only now, with the database held: another tab may have written or deleted this draft since the page started.
          const l = readLast(id);
          looked.set(id, l?.rec.updated ?? 0);
          if (!l || l.rec.updated <= (goneAt().get(id) ?? 0) || !l.need.every((p) => has.has(p))) continue;
          if (old ? old.updated >= l.rec.updated : !l.fresh) continue;
          if (!old && count >= MAX_DRAFTS) {
            // The page ended before room was made: the oldest "Saved ✓" draft gives way now, as it would have then. An unfinished one never does.
            if (!l.waits || count > MAX_DRAFTS) continue;
            const saved = ((await wrap(drafts.getAll())) as DraftRecord[]).filter((r) => r.status === 'saved').sort((a, b) => a.updated - b.updated)[0];
            if (!saved) continue;
            await removeIn(t, saved.id);
            removed.push(saved.id);
            gaveWay = true;
          }
          drafts.put(old?.snap ? { ...l.rec, snap: old.snap, snapAt: old.snapAt, bytes: l.rec.bytes + old.snap.size } : l.rec);
        }
      })().catch(() => {
        try {
          t.abort();
        } catch {
          resolve(false);
        }
      });
    } catch {
      resolve(false);
    }
  });
  // Not done (no room, say): it stays for the next visit.
  if (!ok) return;
  if (gaveWay) tellMadeRoom();
  looked.forEach((at, id) => dropLast(id, at));
  unmarkGone([...marks.keys()], marks);
  if (removed.length) void cancelDrafts(removed);
}

/** Runs one transaction and resolves when it has committed (not just when its requests are done). */
async function tx<T>(stores: ('drafts' | 'photos')[], mode: IDBTransactionMode, run: (t: IDBTransaction) => T | Promise<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    let out: T;
    let t: IDBTransaction;
    try {
      t = db.transaction(stores, mode);
    } catch (e) {
      opening = null;
      reject(asError(e));
      return;
    }
    t.oncomplete = () => resolve(out);
    // A failing request aborts the transaction (nobody prevents the default), and `onabort` then has the reason in `t.error`.
    t.onabort = () => reject(asError(t.error));
    let ran: T | Promise<T>;
    try {
      ran = run(t);
    } catch (e) {
      ran = Promise.reject(e);
    }
    Promise.resolve(ran).then(
      (v) => (out = v),
      (e) => {
        try {
          t.abort();
        } catch {
          // already finished
        }
        reject(asError(e));
      },
    );
  });
}

const wrap = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export const putPhoto = (p: PhotoRecord) => tx(['photos'], 'readwrite', (t) => void t.objectStore('photos').put(p));

/**
 * Writes the record, and in the same transaction drops this draft's photos that the record no longer uses
 * (an orphan from a killed write, or a photo the person removed), so a draft never keeps more than it shows.
 * The ids of the dropped ones are returned. `photos`: the files the caller holds for the record; one the database does not have is put in with it.
 * `onlyIfThere`: nothing is written (false) when the draft was deleted meanwhile.
 */
export const putDraft = (r: DraftRecord, onlyIfThere = false, photos: PhotoRecord[] = []) =>
  tx(['drafts', 'photos'], 'readwrite', async (t) => {
    // The snapshot is written apart from the draft (see setSnap): a write of the draft keeps the one that is there.
    const old = (await wrap(t.objectStore('drafts').get(r.id))) as DraftRecord | undefined;
    if (onlyIfThere && !old) return false;
    const had = r.snap ? undefined : old?.snap;
    // A picture of a state newer than the one written here (another tab's) is not of these words: it counts as an old one.
    const hadAt = old?.snapAt !== undefined && old.snapAt <= r.updated ? old.snapAt : undefined;
    t.objectStore('drafts').put(had ? { ...r, snap: had, snapAt: hadAt, bytes: r.bytes + had.size } : r);
    const keep = new Set(r.photoIds);
    const keys = (await wrap(t.objectStore('photos').index('draft').getAllKeys(r.id))).map(String);
    const gone = keys.filter((k) => !keep.has(k));
    for (const k of gone) t.objectStore('photos').delete(k);
    // Copied before and gone since (another tab's write, a removed draft made again): the record never goes in without a file the caller has.
    for (const p of photos) if (!keys.includes(p.id)) t.objectStore('photos').put(p);
    return gone;
  }).then((there) => {
    if (there) {
      seen.add(r.id);
      // Written with no list on screen (the editor): the next start still knows there is a row (see rowNote.ts).
      if (r.status !== 'saved') noteRow('1');
      else if (rowNote() !== '1') noteRow('2');
    }
    return there;
  });

export const getDraft = (id: string) => tx(['drafts'], 'readonly', (t) => wrap(t.objectStore('drafts').get(id)) as Promise<DraftRecord | undefined>).then((r) => (r && seen.add(id), r));

export const listDrafts = () => tx(['drafts'], 'readonly', (t) => wrap(t.objectStore('drafts').getAll()) as Promise<DraftRecord[]>).then((all) => (all.forEach((r) => seen.add(r.id)), all));

/**
 * The newest unfinished draft of a template that holds none of the person's photos: opening the template again continues it,
 * so one template does not pile up drafts. Null when there is none, or the drafts cannot be read.
 */
export async function unfinishedOf(tplId: string, plain = false): Promise<string | null> {
  try {
    const mine = (await listDrafts()).filter((r) => r.tplId === tplId && !!r.plain === plain && r.status === 'draft' && !r.photoIds.length);
    return mine.sort((a, b) => b.updated - a.updated)[0]?.id ?? null;
  } catch {
    return null;
  }
}

export const getPhotos = (ids: string[]) =>
  tx(['photos'], 'readonly', (t) => Promise.all(ids.map((id) => wrap(t.objectStore('photos').get(id)) as Promise<PhotoRecord | undefined>)));

async function removeIn(t: IDBTransaction, id: string) {
  t.objectStore('drafts').delete(id);
  const keys = await wrap(t.objectStore('photos').index('draft').getAllKeys(id));
  for (const k of keys) t.objectStore('photos').delete(k);
}

export const deleteDrafts = (ids: string[], forRoom = false) => {
  // Noted at once: a page that ends before the transaction does finishes the removal on the next visit.
  markGone(ids, forRoom);
  return tx(['drafts', 'photos'], 'readwrite', async (t) => {
    for (const id of ids) await removeIn(t, id);
    return wrap(t.objectStore('drafts').count());
  })
    .finally(() => unmarkGone(ids))
    .then((left) => {
      if (!left) noteRow('0');
      return cancelDrafts(ids);
    });
};

/** Stores a fresh snapshot on a record without rewriting the draft (and keeps `bytes` right). Only on the very state it was made from: another tab may have written an older or a newer one. */
export const setSnap = (id: string, snap: Blob, snapAt: number) =>
  tx(['drafts'], 'readwrite', async (t) => {
    const r = (await wrap(t.objectStore('drafts').get(id))) as DraftRecord | undefined;
    if (r && r.updated === snapAt) t.objectStore('drafts').put({ ...r, snap, snapAt, bytes: r.bytes - (r.snap?.size ?? 0) + snap.size });
  });

/**
 * Housekeeping at start: photos whose draft record is missing (the app was killed after the photos were written and before
 * the first record) and records' stray photos are removed. Cheap: keys only.
 */
export async function sweep(): Promise<void> {
  await tx(['drafts', 'photos'], 'readwrite', async (t) => {
    const recs = (await wrap(t.objectStore('drafts').getAll())) as DraftRecord[];
    const used = new Set(recs.flatMap((r) => r.photoIds));
    const keys = await wrap(t.objectStore('photos').getAllKeys());
    for (const k of keys) if (!used.has(String(k))) t.objectStore('photos').delete(k);
  });
}

/** Asks the browser not to clear the drafts under storage pressure. Best effort; the answer is not needed. */
export function persist() {
  try {
    void navigator.storage?.persist?.();
  } catch {
    // not supported
  }
}

/** Limits: at most this many drafts and about this many bytes (photos dominate). */
export const MAX_DRAFTS = 10;
export const MAX_BYTES = 400 * 1024 * 1024;

/**
 * The shop kit database (src/creator/kitDb.ts) shares the 400 MB cap: its bytes count in every usage, and its "Recent" rows are
 * dropped before any draft is (`reclaimExternal`). Both stay 0 / unset while Creator is off.
 */
let externalBytes = 0;
let externalFree: ((need: number) => Promise<number>) | null = null;
export const setExternalBytes = (n: number) => void (externalBytes = n);
export const setExternalFree = (f: (need: number) => Promise<number>) => void (externalFree = f);
/** Before a draft is evicted: frees Recent rows if `recs` + `extra` + the kit would pass the cap. */
export async function reclaimExternal(recs: { bytes: number }[], extra = 0): Promise<void> {
  const over = recs.reduce((n, r) => n + r.bytes, 0) + externalBytes + extra - MAX_BYTES;
  if (over > 0 && externalFree) await externalFree(over);
}

type Usage = { count: number; bytes: number };
export const usageOf = (recs: { bytes: number }[]): Usage => ({ count: recs.length, bytes: recs.reduce((n, r) => n + r.bytes, 0) + externalBytes });
export const isFull = (u: Usage, extra = 0) => u.count >= MAX_DRAFTS || u.bytes + extra > MAX_BYTES;
