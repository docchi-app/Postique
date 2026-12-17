/*
 * `postique-music`: the songs' own IndexedDB (features/music-w3.md §3.2, Plan DA point 1). Separate from `postique-drafts` on purpose: a second
 * version of the drafts database would make every older bundle fail to open it. Version 1, three stores:
 *   tracks  {id, hash, bytes, map, peaks, used}   a Postique beat, kept after its first download
 *   mine    {id, ...}                             My songs (W3b writes it; created here so there is one version)
 *   meta    {key, value}                          `index` (the last good library index) and `indexAt`
 */
import type { BeatMap } from './types';

export const DB_NAME = 'postique-music';
export const DB_VERSION = 1;

/** `mapHash`: the hash8 of the map file `map` was read from; older records have none (B-048: a map that gained `hits` is fetched again, the song is not). */
export type TrackRecord = { id: string; hash: string; mapHash?: string; bytes: ArrayBuffer; map: BeatMap; peaks: Float32Array; used: number };
export type StoreName = 'tracks' | 'mine' | 'meta';

let opening: Promise<IDBDatabase> | null = null;

export function openMusicDb(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no indexedDB');
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (e) {
      reject(e);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('mine')) db.createObjectStore('mine', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => (opening = null);
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
  }).catch((e) => {
    // A failed open is tried again next time.
    opening = null;
    throw e;
  });
  return opening;
}

const wrap = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** One transaction, resolved when it has committed (a QuotaExceededError surfaces here as a rejection). */
export async function tx<T>(store: StoreName[], mode: IDBTransactionMode, run: (t: IDBTransaction) => Promise<T> | T): Promise<T> {
  const db = await openMusicDb();
  return new Promise<T>((resolve, reject) => {
    let out: T;
    let t: IDBTransaction;
    try {
      t = db.transaction(store, mode);
    } catch (e) {
      opening = null;
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(out);
    t.onabort = () => reject(t.error ?? new Error('aborted'));
    Promise.resolve()
      .then(() => run(t))
      .then(
        (v) => (out = v),
        (e) => {
          try {
            t.abort();
          } catch {
            // already finished
          }
          reject(e);
        },
      );
  });
}

export const getMeta = <T>(key: string) => tx(['meta'], 'readonly', async (t) => (await wrap(t.objectStore('meta').get(key)) as { value: T } | undefined)?.value);
export const setMeta = (key: string, value: unknown) => tx(['meta'], 'readwrite', (t) => void t.objectStore('meta').put({ key, value }));

export const getTrack = (id: string) => tx(['tracks'], 'readonly', (t) => wrap(t.objectStore('tracks').get(id)) as Promise<TrackRecord | undefined>);
export const putTrack = (r: TrackRecord) => tx(['tracks'], 'readwrite', (t) => void t.objectStore('tracks').put(r));
export const deleteTrack = (id: string) => tx(['tracks'], 'readwrite', (t) => void t.objectStore('tracks').delete(id));

/** What each cached track costs, without keeping the bytes: one record at a time through a cursor. */
export const trackInfos = () =>
  tx(['tracks'], 'readonly', (t) =>
    new Promise<{ id: string; hash: string; size: number; used: number }[]>((resolve, reject) => {
      const out: { id: string; hash: string; size: number; used: number }[] = [];
      const req = t.objectStore('tracks').openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (!c) return resolve(out);
        const v = c.value as TrackRecord;
        out.push({ id: v.id, hash: v.hash, size: v.bytes.byteLength, used: v.used });
        c.continue();
      };
      req.onerror = () => reject(req.error);
    }),
  );

/** Marks a track as used now (the LRU order). A failed write is not worth a message. */
export async function touchTrack(id: string): Promise<void> {
  try {
    await tx(['tracks'], 'readwrite', async (t) => {
      const s = t.objectStore('tracks');
      const r = (await wrap(s.get(id))) as TrackRecord | undefined;
      if (r) s.put({ ...r, used: Date.now() });
    });
  } catch {
    // The order only matters for eviction.
  }
}
