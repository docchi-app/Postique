import { useSyncExternalStore } from 'react';
import type { Kit, KitStore } from './contract';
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
      // The byte count is not needed to paint Home: it follows.
      void kdb.initKitBytes();
    } catch {
      // No storage: the kit lives in memory this session.
    }
    loaded = true;
    emit();
  })());
}

const subscribeKit = (fn: () => void) => (subs.add(fn), () => void subs.delete(fn));
/** React: has the kit been read from the device yet? `on` = Creator is on (off: always ready, nothing is read). Wakes the read itself. */
export function useKitReady(on: boolean): boolean {
  if (on) void initKit();
  return useSyncExternalStore(subscribeKit, () => !on || loaded);
}

export const kitStore: KitStore = {
  get: async () => {
    await initKit();
    return current;
  },
  peek: () => current,
  async put(k) {
    // Nothing changed (a blur without an edit): no write, no repaint of every subscriber.
    if (current && JSON.stringify(current) === JSON.stringify(k)) return;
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
    // The shared byte count is taken once per batch, not once per photo.
    await kdb.recount();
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

export const deleteKitPhotos = (ids: string[]) => kdb.deletePhotos(ids).catch(() => undefined);
