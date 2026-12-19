/*
 * One render queue for the Creator feed's cards (AC-A5). Each card is a still of "this template, in this shop's kit, with these photos":
 * drawn once, kept as a small JPEG, shown as an <img>. Cache key = (kit hash, photo id, template, look), so the same card is never drawn
 * twice and a new colour or name makes new keys. One job at a time, never while the page scrolls, so the feed-scroll budget holds with
 * real photos in ~10 cards. Cards that scroll away before their turn are dropped from the queue (`cancel`).
 */
import { isScrolling, onScrollEnd } from '../ui/scrolling';

const MAX_KEPT = 60;
const urls = new Map<string, string>();

/** Every card asking for a key is a waiter (`owner`); cancelling one card's wait leaves the others' (a card on the same key keeps its thumb). */
type Job = { key: string; make: () => Promise<Blob | null>; waiters: Map<unknown, (u: string | null) => void>; prio: number };
let queue: Job[] = [];
let running = false;

const keep = (key: string, url: string) => {
  urls.delete(key);
  urls.set(key, url);
  while (urls.size > MAX_KEPT) {
    const [k, u] = urls.entries().next().value as [string, string];
    urls.delete(k);
    URL.revokeObjectURL(u);
  }
};

const idle = () => new Promise<void>((r) => ((window as { requestIdleCallback?: (f: () => void, o?: object) => void }).requestIdleCallback ? (window as unknown as { requestIdleCallback: (f: () => void, o: object) => void }).requestIdleCallback(r, { timeout: 200 }) : setTimeout(r, 16)));

async function pump() {
  if (running) return;
  running = true;
  try {
    while (queue.length) {
      if (isScrolling())
        await new Promise<void>((r) => {
          const off = onScrollEnd(() => (off(), r()));
        });
      await idle();
      // A card may have left while we waited (cancelThumb): nothing to draw then.
      if (!queue.length) break;
      // Lowest prio number first (cards nearest the top of the screen), then first come.
      queue.sort((a, b) => a.prio - b.prio);
      const j = queue.shift()!;
      const done = (u: string | null) => j.waiters.forEach((r) => r(u));
      const hit = urls.get(j.key);
      if (hit) {
        done(hit);
        continue;
      }
      try {
        const b = await j.make();
        if (b) {
          const u = URL.createObjectURL(b);
          keep(j.key, u);
          done(u);
        } else done(null);
      } catch {
        done(null);
      }
    }
  } finally {
    running = false;
  }
}

/** The cached URL for a key, if it is there already (no queueing). */
export const cachedThumb = (key: string): string | null => urls.get(key) ?? null;

/** Asks for a thumb; resolves with an object URL (or null when it could not be drawn). `prio`: smaller first. `owner`: who is asking (a card), for `cancelThumb`. */
export function thumb(key: string, make: () => Promise<Blob | null>, prio = 0, owner: unknown = {}): Promise<string | null> {
  const hit = urls.get(key);
  if (hit) {
    keep(key, hit);
    return Promise.resolve(hit);
  }
  return new Promise((resolve) => {
    const same = queue.find((j) => j.key === key);
    if (same) {
      same.prio = Math.min(same.prio, prio);
      same.waiters.get(owner)?.(null); // the same card asking again: its earlier ask is over
      same.waiters.set(owner, resolve);
      return;
    }
    queue.push({ key, make, waiters: new Map([[owner, resolve]]), prio });
    void pump();
  });
}

/** A card left the screen before its turn: its wait ends (null) and, when no other card waits on the key, it is not drawn (a card back in view asks again). */
export function cancelThumb(key: string, owner: unknown) {
  const i = queue.findIndex((j) => j.key === key);
  if (i < 0) return;
  const j = queue[i];
  j.waiters.get(owner)?.(null);
  j.waiters.delete(owner);
  if (!j.waiters.size) queue.splice(i, 1);
}

/** A small stable hash of anything JSON-able (the kit's drawing-relevant fields). */
export function hashOf(v: unknown): string {
  const s = JSON.stringify(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
