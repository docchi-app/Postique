import type { Kit, KitStore, Side } from './contract';

/*
 * B0 STUB of the kit store (builder A replaces the body, keeps the exports `kitStore`, `peek`): in memory only, nothing persists.
 * A's version = own IndexedDB `postique-kit` (kit, photos, recent, star), outside the drafts `sweep()` (AC-A4).
 */
let current: Kit | null = null;
const photos = new Map<string, Blob>();
const recentIds: Record<Side, string[]> = { creator: [], personal: [] };
const starred = new Set<string>();
const subs = new Set<(k: Kit | null) => void>();
const emit = () => subs.forEach((f) => f(current));
let seq = 0;

export const kitStore: KitStore = {
  get: async () => current,
  peek: () => current,
  async put(k) {
    current = k;
    emit();
  },
  async del() {
    current = null;
    photos.clear();
    recentIds.creator = [];
    recentIds.personal = [];
    starred.clear();
    emit();
  },
  async addPhotos(f, side) {
    const ids = f.map((b) => {
      const id = 'k' + ++seq;
      photos.set(id, b);
      return id;
    });
    recentIds[side] = [...ids, ...recentIds[side]];
    return ids;
  },
  photo: async (id) => photos.get(id) ?? null,
  recent: async (side) => recentIds[side],
  async star(id, on) {
    if (on) starred.add(id);
    else starred.delete(id);
  },
  usage: async () => [...photos.values()].reduce((n, b) => n + b.size, 0),
  subscribe(fn) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
};
