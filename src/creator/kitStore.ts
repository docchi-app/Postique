import type { Kit, KitStore, Side } from './contract';
import * as kdb from './kitDb';
import { normalisePhoto } from './kitPhotos';
import type { CreatorPhoto } from './draft';

/*
 * The kit store (AC-A4): the contract's `KitStore` on the own IndexedDB `postique-kit` (kitDb.ts), outside the drafts database and its `sweep()`.
 * `peek()` is synchronous (a draw never awaits): it holds the kit as last read or written. `init()` reads it once at start (CreatorFirstRun).
 * A storage that is not there (private window) keeps the kit in memory for the session: the app works, nothing persists.
 */
let current: Kit | null = null;
let loaded = false;
const subs = new Set<(k: Kit | null) => void>();
const emit = () => subs.forEach((f) => f(current));
let starting: Promise<void> | null = null;

/** Reads the kit from the device once, and counts the kit database into the shared cap. */
export function initKit(): Promise<void> {
  return (starting ??= (async () => {
    try {
      current = ((await kdb.readKitRaw()) as Kit | undefined) ?? null;
      await kdb.initKitBytes();
    } catch {
      // No storage: the kit lives in memory this session.
    }
    loaded = true;
    emit();
  })());
}

/** True once `initKit` has read the device (before that `peek()` is null even when a kit is stored). */
export const kitLoaded = () => loaded;

export const kitStore: KitStore = {
  get: async () => {
    await initKit();
    return current;
  },
  peek: () => current,
  async put(k) {
    current = k;
    emit();
    try {
      await kdb.writeKitRaw(k);
    } catch {
      // Kept in memory; the person's next change tries again.
    }
  },
  async del() {
    current = null;
    emit();
    try {
      await kdb.clearKit();
    } catch {
      // Nothing stored to delete.
    }
  },
  async addPhotos(f, side) {
    const ids: string[] = [];
    for (const b of f) {
      try {
        const p = await normalisePhoto(b instanceof File ? b : new File([b], 'photo', { type: b.type }));
        await kdb.putPhoto(p, side);
        ids.push(p.id);
      } catch {
        // A photo that cannot be opened or stored is skipped; the caller compares counts.
      }
    }
    return ids;
  },
  async photo(id) {
    return (await kdb.getPhoto(id).catch(() => undefined))?.blob ?? null;
  },
  async recent(side) {
    return (await kdb.listRecentIds(side).catch(() => [])).map((r) => r.id);
  },
  async star(id, on) {
    await kdb.setStar(id, on).catch(() => false);
  },
  usage: () => kdb.kitBytes().catch(() => 0),
  subscribe(fn) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
};

/** A stored photo as `createCreatorDraft` wants it: the blob and the ORIGINAL's size (so `sharp` is judged on the original). */
export async function kitPhoto(id: string): Promise<CreatorPhoto | null> {
  const p = await kdb.getPhoto(id).catch(() => undefined);
  return p ? { blob: p.blob, ow: p.ow, oh: p.oh } : null;
}

/** Photos from Recent were used again: they go to the top of that side's list. */
export const touchPhotos = (ids: string[], side: Side) => kdb.touchRecent(ids, side).catch(() => undefined);
export const deleteKitPhotos = (ids: string[]) => kdb.deletePhotos(ids).catch(() => undefined);
export const starredIds = () => kdb.listStarIds().then((r) => r.map((x) => x.id)).catch(() => [] as string[]);
