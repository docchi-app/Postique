/**
 * The shop kit on the device (Creator R1, AC-A4): its own IndexedDB `postique-kit`, apart from the drafts database, so the drafts
 * `sweep()` (which deletes every photo no draft record points at) can never touch it.
 *   kit     the one kit record (key 'kit'; the shape is src/creator/contract.ts `Kit`, opaque here)
 *   photos  the shop photos { id, blob (2048 px long side, JPEG q85), w, h, ow, oh (the original's size) }
 *   recent  { id (a photo id), side, ts }: the photos the person put into posts, per side (a Creator post feeds Creator Recent only)
 *   star    { id (a photo id), ts }: photos kept for good; at most 12
 * Bytes: the kit's total is told to drafts/db.ts (`setExternalBytes`), so the 400 MB cap counts it. Recent goes first when space is needed;
 * the kit and Star never. Recent is per side (a Creator post feeds Creator Recent only), 30 days, at most 60.
 * Nothing here touches the network (D-042).
 */
import { setExternalBytes, setExternalFree } from '../drafts/db';

const DB_NAME = 'postique-kit';
const DB_VERSION = 1;

export type KitPhoto = { id: string; blob: Blob; w: number; h: number; ow: number; oh: number; added: number };
export type RecentSide = 'creator' | 'personal';
type RecentRow = { id: string; side: RecentSide; ts: number };
type StarRow = { id: string; ts: number };

const RECENT_DAYS = 30;
const RECENT_MAX = 60;
const STAR_MAX = 12;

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
export const writeKitRaw = (k: object) => tx(['kit'], 'readwrite', (t) => void t.objectStore('kit').put(k, 'kit'));

/** Deletes the kit, its photos, Recent and Star (the Kit delete in Settings). */
export const clearKit = () =>
  tx(['kit', 'photos', 'recent', 'star'], 'readwrite', (t) => {
    for (const n of ['kit', 'photos', 'recent', 'star'] as const) t.objectStore(n).clear();
  }).then(() => recount());

// --- photos, recent, star ----------------------------------------------------------------------------------------------------------------
// A photo lives in `photos` once; `recent` says which side used it last and when, `star` keeps it for good, the kit's own `photoIds` keep it too.

export const getPhoto = (id: string) => tx(['photos'], 'readonly', (t) => wrap(t.objectStore('photos').get(id)) as Promise<KitPhoto | undefined>);

/** Stores a photo and makes it the newest Recent of its side, then trims that side to 30 days / 60 photos. */
export async function putPhoto(p: KitPhoto, side: RecentSide): Promise<void> {
  await tx(['photos', 'recent', 'kit', 'star'], 'readwrite', async (t) => {
    t.objectStore('photos').put(p);
    t.objectStore('recent').put({ id: p.id, side, ts: Date.now() } satisfies RecentRow);
    await trim(t, side);
  });
}

/** Marks existing photos as just used on a side (a photo picked from Recent goes to the top). */
export async function touchRecent(ids: string[], side: RecentSide): Promise<void> {
  await tx(['photos', 'recent', 'kit', 'star'], 'readwrite', async (t) => {
    const ts = Date.now();
    for (const id of ids) if ((await wrap(t.objectStore('photos').getKey(id))) !== undefined) t.objectStore('recent').put({ id, side, ts } satisfies RecentRow);
    await trim(t, side);
  });
}

/** What may never be dropped: the kit's own photos and the starred ones. */
async function kept(t: IDBTransaction): Promise<Set<string>> {
  const kit = (await wrap(t.objectStore('kit').get('kit'))) as { photoIds?: string[]; logoId?: string } | undefined;
  const stars = (await wrap(t.objectStore('star').getAllKeys())) as string[];
  return new Set([...(kit?.photoIds ?? []), ...(kit?.logoId ? [kit.logoId] : []), ...stars]);
}

/** Drops a side's Recent rows past 30 days or past 60, and the photos nothing refers to any more. */
async function trim(t: IDBTransaction, side: RecentSide) {
  const st = t.objectStore('recent');
  const mine = ((await wrap(st.index('side').getAll(side))) as RecentRow[]).sort((a, b) => b.ts - a.ts);
  const from = Date.now() - RECENT_DAYS * 864e5;
  const drop = mine.filter((r, i) => i >= RECENT_MAX || r.ts < from);
  if (!drop.length) return;
  const keep = await kept(t);
  const gone = new Set(drop.map((r) => r.id));
  const other = new Set(((await wrap(st.getAll())) as RecentRow[]).filter((r) => !gone.has(r.id)).map((r) => r.id));
  for (const r of drop) {
    st.delete(r.id);
    if (!keep.has(r.id) && !other.has(r.id)) t.objectStore('photos').delete(r.id);
  }
}

/** A phone screenshot (a chat): much taller than any camera photo. Such a picture stored as Recent by an earlier build is never offered again. */
const isScreenshot = (p: KitPhoto | undefined) => !!p && p.oh / p.ow >= 1.9;

export const listRecentIds = (side: RecentSide) =>
  tx(['recent', 'photos'], 'readonly', async (t) => {
    const all = (await wrap(t.objectStore('recent').index('side').getAll(side))) as RecentRow[];
    const from = Date.now() - RECENT_DAYS * 864e5;
    const live = all.filter((r) => r.ts >= from).sort((a, b) => b.ts - a.ts);
    const shot = await Promise.all(live.map(async (r) => isScreenshot((await wrap(t.objectStore('photos').get(r.id))) as KitPhoto | undefined)));
    return live.filter((_, i) => !shot[i]);
  });

export const listStarIds = () => tx(['star'], 'readonly', async (t) => ((await wrap(t.objectStore('star').getAll())) as StarRow[]).sort((a, b) => b.ts - a.ts));

/** Stars or un-stars a photo. False when 12 are starred already. */
export async function setStar(id: string, on: boolean): Promise<boolean> {
  return tx(['star'], 'readwrite', async (t) => {
    const st = t.objectStore('star');
    if (!on) {
      st.delete(id);
      return true;
    }
    if ((await wrap(st.getKey(id))) !== undefined) return true;
    if ((await wrap(st.count())) >= STAR_MAX) return false;
    st.put({ id, ts: Date.now() } satisfies StarRow);
    return true;
  });
}

export const deletePhotos = (ids: string[]) =>
  tx(['photos', 'recent', 'star'], 'readwrite', (t) =>
    ids.forEach((id) => {
      t.objectStore('photos').delete(id);
      t.objectStore('recent').delete(id);
      t.objectStore('star').delete(id);
    }),
  ).then(() => recount());

// --- bytes -------------------------------------------------------------------------------------------------------------------------------

/** What the kit database holds, for the shared 400 MB cap. */
export async function kitBytes(): Promise<number> {
  return tx(['photos'], 'readonly', async (t) => {
    let n = 4096;
    for (const p of (await wrap(t.objectStore('photos').getAll())) as KitPhoto[]) n += p.blob.size + 64;
    return n;
  });
}

export async function recount() {
  try {
    setExternalBytes(await kitBytes());
  } catch {
    // No kit database (private window): nothing to count.
  }
}

/** Frees at least `need` bytes by dropping the oldest Recent photos (never the kit's own, a logo or a starred one). Returns what it freed. */
export async function freeRecent(need: number): Promise<number> {
  let freed = 0;
  await tx(['photos', 'recent', 'kit', 'star'], 'readwrite', async (t) => {
    const keep = await kept(t);
    const rows = ((await wrap(t.objectStore('recent').getAll())) as RecentRow[]).sort((a, b) => a.ts - b.ts);
    for (const r of rows) {
      if (freed >= need) break;
      if (keep.has(r.id)) continue;
      const ph = (await wrap(t.objectStore('photos').get(r.id))) as KitPhoto | undefined;
      t.objectStore('recent').delete(r.id);
      t.objectStore('photos').delete(r.id);
      freed += (ph?.blob.size ?? 0) + 64;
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
