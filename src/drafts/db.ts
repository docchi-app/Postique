/**
 * Drafts on the device: one IndexedDB database, two stores.
 *   drafts: one record per post   { id, v, tplId, json, ui?, updated, status, bytes, snap?, photoIds }
 *   photos: a copy of every picked photo  { id, draftId, blob, name, type, modified }
 * A photo belongs to exactly one draft (its id starts with the draft's), so deleting a draft deletes its photos in one transaction.
 * Writes go photos first, then the record: a kill in between leaves photos no record points at, and `sweep()` removes those.
 * Nothing here ever touches the network.
 */

export const DB_NAME = 'postique-drafts';
const DB_VERSION = 1;

export type DraftStatus = 'draft' | 'saved';

export type DraftRecord = {
  id: string;
  /** Format version of `json` (see codec.ts). */
  v: number;
  tplId: string;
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
  /** Photos this record uses (the others of this draft are orphans). */
  photoIds: string[];
  /** Photos made / filled, for the "4 of 6 photos" line. */
  have?: number;
  total?: number;
};

export type PhotoRecord = { id: string; draftId: string; blob: Blob; name: string; type: string; modified: number };

/** Why a write did not happen: the phone is out of room, or the browser does not allow it (private window, blocked, broken). */
export type DbFail = 'quota' | 'unavailable';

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
      resolve(db);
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
    t.onerror = () => reject(asError(t.error));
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

/** True when drafts can be kept at all in this browser window. */
export async function available(): Promise<boolean> {
  try {
    await open();
    return true;
  } catch {
    return false;
  }
}

export const putPhoto = (p: PhotoRecord) => tx(['photos'], 'readwrite', (t) => void t.objectStore('photos').put(p));

/**
 * Writes the record, and in the same transaction drops this draft's photos that the record no longer uses
 * (an orphan from a killed write, or a photo the person removed), so a draft never keeps more than it shows.
 */
export const putDraft = (r: DraftRecord) =>
  tx(['drafts', 'photos'], 'readwrite', async (t) => {
    // The snapshot is written apart from the draft (see setSnap): a write of the draft keeps the one that is there.
    const had = r.snap ? undefined : ((await wrap(t.objectStore('drafts').get(r.id))) as DraftRecord | undefined)?.snap;
    t.objectStore('drafts').put(had ? { ...r, snap: had, bytes: r.bytes + had.size } : r);
    const keep = new Set(r.photoIds);
    const keys = await wrap(t.objectStore('photos').index('draft').getAllKeys(r.id));
    for (const k of keys) if (!keep.has(String(k))) t.objectStore('photos').delete(k);
  });

export const getDraft = (id: string) => tx(['drafts'], 'readonly', (t) => wrap(t.objectStore('drafts').get(id)) as Promise<DraftRecord | undefined>);

export const listDrafts = () => tx(['drafts'], 'readonly', (t) => wrap(t.objectStore('drafts').getAll()) as Promise<DraftRecord[]>);

export const getPhotos = (ids: string[]) =>
  tx(['photos'], 'readonly', (t) => Promise.all(ids.map((id) => wrap(t.objectStore('photos').get(id)) as Promise<PhotoRecord | undefined>)));

/** Photos of this draft already on the device (id → size), so a restored draft does not copy them again. */
export const photoIdsOf = (draftId: string) => tx(['photos'], 'readonly', async (t) => (await wrap(t.objectStore('photos').index('draft').getAllKeys(draftId))).map(String));

export const deleteDrafts = (ids: string[]) =>
  tx(['drafts', 'photos'], 'readwrite', async (t) => {
    for (const id of ids) {
      t.objectStore('drafts').delete(id);
      const keys = await wrap(t.objectStore('photos').index('draft').getAllKeys(id));
      for (const k of keys) t.objectStore('photos').delete(k);
    }
  });

export const clearAll = () =>
  tx(['drafts', 'photos'], 'readwrite', (t) => {
    t.objectStore('drafts').clear();
    t.objectStore('photos').clear();
  });

/** Moves only the status of a record (Saved ✓ after an export), without rewriting the draft. */
export const setStatus = (id: string, status: DraftStatus) =>
  tx(['drafts'], 'readwrite', async (t) => {
    const r = (await wrap(t.objectStore('drafts').get(id))) as DraftRecord | undefined;
    if (r && r.status !== status) t.objectStore('drafts').put({ ...r, status });
  });

/** Stores a fresh snapshot on a record without rewriting the draft (and keeps `bytes` right). */
export const setSnap = (id: string, snap: Blob) =>
  tx(['drafts'], 'readwrite', async (t) => {
    const r = (await wrap(t.objectStore('drafts').get(id))) as DraftRecord | undefined;
    if (r) t.objectStore('drafts').put({ ...r, snap, bytes: r.bytes - (r.snap?.size ?? 0) + snap.size });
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

/** Storage the browser reports for this site: what is used and the room it says is left. Missing in some browsers. */
export async function estimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && typeof e.quota === 'number' ? { usage: e.usage ?? 0, quota: e.quota } : null;
  } catch {
    return null;
  }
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

export type Usage = { count: number; bytes: number };
export const usageOf = (recs: DraftRecord[]): Usage => ({ count: recs.length, bytes: recs.reduce((n, r) => n + r.bytes, 0) });
export const isFull = (u: Usage, extra = 0) => u.count >= MAX_DRAFTS || u.bytes + extra > MAX_BYTES;
