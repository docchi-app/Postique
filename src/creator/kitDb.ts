/**
 * The shop kit on the device (Creator R1, AC-A4): its own IndexedDB `postique-kit`, apart from the drafts database, so the drafts
 * `sweep()` (which deletes every photo no draft record points at) can never touch it.
 *   kit     the one kit record (key 'kit'; the shape is src/creator/contract.ts `Kit`, opaque here)
 *   photos  the shop photos { id, blob (2048 px long side, JPEG q85), w, h, ow, oh (the original's size) }
 *   recent  posts the person made or shared { id (draft id), side, tplId, ts, snap?, brand?, bytes }
 *   star    posts kept for good { id, ts, snap?, bytes }; at most 12
 * Bytes: the kit's total is told to drafts/db.ts (`setExternalBytes`), so the 400 MB cap counts it. Recent goes first when space is needed;
 * the kit and Star never. Recent is per side (a Creator post feeds Creator Recent only), 30 days, at most 60.
 * Nothing here touches the network (D-042).
 */
import { setExternalBytes, setExternalFree } from '../drafts/db';

const DB_NAME = 'postique-kit';
const DB_VERSION = 1;

export type KitPhoto = { id: string; blob: Blob; w: number; h: number; ow: number; oh: number; added: number };
export type RecentSide = 'creator' | 'personal';
export type RecentRow = { id: string; side: RecentSide; tplId: string; ts: number; snap?: Blob; brand?: string; bytes: number };
export type StarRow = { id: string; tplId: string; ts: number; snap?: Blob; bytes: number };

export const RECENT_DAYS = 30;
export const RECENT_MAX = 60;
export const STAR_MAX = 12;

type StoreName = 'kit' | 'photos' | 'recent' | 'star';

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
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
      if (!db.objectStoreNames.contains('kit')) db.createObjectStore('kit');
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('recent')) db.createObjectStore('recent', { keyPath: 'id' }).createIndex('side', 'side');
      if (!db.objectStoreNames.contains('star')) db.createObjectStore('star', { keyPath: 'id' });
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

/** One transaction; resolves once it has committed. */
async function tx<T>(stores: StoreName[], mode: IDBTransactionMode, run: (t: IDBTransaction) => Promise<T> | T): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    let out: T;
    let t: IDBTransaction;
    try {
      t = db.transaction(stores, mode);
    } catch (e) {
      opening = null;
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(out);
    t.onabort = () => reject(t.error);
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

// --- kit ---------------------------------------------------------------------------------------------------------------------------------

export const readKitRaw = () => tx(['kit'], 'readonly', (t) => wrap(t.objectStore('kit').get('kit')) as Promise<object | undefined>);
export const writeKitRaw = (k: object) => tx(['kit'], 'readwrite', (t) => void t.objectStore('kit').put(k, 'kit')).then(() => void recount());

/** Deletes the kit, its photos and Recent; Star goes too (the kit's posts are about this shop). */
export const clearKit = () =>
  tx(['kit', 'photos', 'recent', 'star'], 'readwrite', (t) => {
    for (const n of ['kit', 'photos', 'recent', 'star'] as const) t.objectStore(n).clear();
  }).then(() => void recount());

// --- photos ------------------------------------------------------------------------------------------------------------------------------

export const putKitPhoto = (p: KitPhoto) => tx(['photos'], 'readwrite', (t) => void t.objectStore('photos').put(p)).then(() => void recount());
export const getKitPhotos = (ids: string[]) =>
  tx(['photos'], 'readonly', (t) => Promise.all(ids.map((id) => wrap(t.objectStore('photos').get(id)) as Promise<KitPhoto | undefined>)));
export const deleteKitPhotos = (ids: string[]) =>
  tx(['photos'], 'readwrite', (t) => void ids.forEach((id) => t.objectStore('photos').delete(id))).then(() => void recount());
export const listKitPhotos = () => tx(['photos'], 'readonly', (t) => wrap(t.objectStore('photos').getAll()) as Promise<KitPhoto[]>);

// --- recent / star -----------------------------------------------------------------------------------------------------------------------

export const listRecent = (side: RecentSide) =>
  tx(['recent'], 'readonly', async (t) => {
    const all = (await wrap(t.objectStore('recent').index('side').getAll(side))) as RecentRow[];
    const from = Date.now() - RECENT_DAYS * 864e5;
    return all.filter((r) => r.ts >= from).sort((a, b) => b.ts - a.ts);
  });

/** Adds (or refreshes) a Recent row, then trims that side to 30 days / 60 rows. */
export async function addRecent(row: Omit<RecentRow, 'bytes'> & { bytes?: number }): Promise<void> {
  const r: RecentRow = { ...row, bytes: row.bytes ?? row.snap?.size ?? 0 };
  await tx(['recent'], 'readwrite', async (t) => {
    const st = t.objectStore('recent');
    st.put(r);
    const mine = ((await wrap(st.index('side').getAll(r.side))) as RecentRow[]).sort((a, b) => b.ts - a.ts);
    const from = Date.now() - RECENT_DAYS * 864e5;
    mine.forEach((x, i) => (i >= RECENT_MAX || x.ts < from) && st.delete(x.id));
  });
  void recount();
}
export const removeRecent = (id: string) => tx(['recent'], 'readwrite', (t) => void t.objectStore('recent').delete(id)).then(() => void recount());

export const listStar = () => tx(['star'], 'readonly', async (t) => ((await wrap(t.objectStore('star').getAll())) as StarRow[]).sort((a, b) => b.ts - a.ts));

/** Stars a post. Returns false when 12 are already starred (the caller says so). */
export async function addStar(row: Omit<StarRow, 'bytes'>): Promise<boolean> {
  const ok = await tx(['star'], 'readwrite', async (t) => {
    const st = t.objectStore('star');
    const has = (await wrap(st.getKey(row.id))) !== undefined;
    if (!has && (await wrap(st.count())) >= STAR_MAX) return false;
    st.put({ ...row, bytes: row.snap?.size ?? 0 });
    return true;
  });
  void recount();
  return ok;
}
export const removeStar = (id: string) => tx(['star'], 'readwrite', (t) => void t.objectStore('star').delete(id)).then(() => void recount());

// --- bytes -------------------------------------------------------------------------------------------------------------------------------

const sizeOf = (v: unknown): number => (v instanceof Blob ? v.size : 0);

/** What the kit database holds, for the shared 400 MB cap. */
export async function kitBytes(): Promise<number> {
  return tx(['kit', 'photos', 'recent', 'star'], 'readonly', async (t) => {
    let n = 0;
    const photos = (await wrap(t.objectStore('photos').getAll())) as KitPhoto[];
    for (const p of photos) n += sizeOf(p.blob);
    for (const r of (await wrap(t.objectStore('recent').getAll())) as RecentRow[]) n += r.bytes;
    for (const r of (await wrap(t.objectStore('star').getAll())) as StarRow[]) n += r.bytes;
    return n + 4096;
  });
}

async function recount() {
  try {
    setExternalBytes(await kitBytes());
  } catch {
    // No kit database (private window): nothing to count.
  }
}

/** Frees at least `need` bytes by dropping the oldest Recent rows (never the kit, its photos or Star). Returns what it freed. */
export async function freeRecent(need: number): Promise<number> {
  let freed = 0;
  await tx(['recent'], 'readwrite', async (t) => {
    const st = t.objectStore('recent');
    const all = ((await wrap(st.getAll())) as RecentRow[]).sort((a, b) => a.ts - b.ts);
    for (const r of all) {
      if (freed >= need) break;
      st.delete(r.id);
      freed += r.bytes;
    }
  });
  await recount();
  return freed;
}

/** Called once at start: counts the kit database into the shared cap and lets drafts ask for room. */
export function initKitBytes() {
  setExternalFree(freeRecent);
  return recount();
}
