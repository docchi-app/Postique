/**
 * Which templates this phone has shown on screen (pq.seen.v1). A card counts as seen once at least half of it has been on screen for a second.
 * The first time this runs on a phone (new install, cleared data, or the first launch of the build that has this), every template there already is
 * counts as seen without a word: nobody gets a "new design" notification for what existed before. Written on every launch, whatever the switches say.
 * "Unseen" = templates on Home now that are not in the list; templates that are hidden or retired never count.
 */
import { useSyncExternalStore } from 'react';
import { afterOpening } from '../brand/opening';
import { REPLACED } from '../templates/retired';
import { SPLIT } from '../ui/homeSplit';

export const SEEN_KEY = 'pq.seen.v1';

/** Every template id on Home, in the order Home shows them (Personal first), once each. */
export const HOME_IDS: string[] = [...new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id))];

let seen: Set<string> | null = null;
let unseenNow: ReadonlySet<string> = new Set();
let unseenList: string[] = [];
const subs = new Set<() => void>();

function write() {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen!]));
  } catch {
    // Storage blocked: the list lives for this session only.
  }
}

/** Unseen ids in Home order (a new array each time the list changes, so the hook's snapshot is stable in between). */
function refresh() {
  const s = getSeen();
  unseenList = HOME_IDS.filter((id) => !s.has(id));
  unseenNow = new Set(unseenList);
  subs.forEach((f) => f());
}

export function getSeen(): Set<string> {
  if (seen) return seen;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SEEN_KEY);
  } catch {
    // blocked: treated as first run, for this session
  }
  let list: unknown;
  try {
    list = raw == null ? null : JSON.parse(raw);
  } catch {
    list = null;
  }
  if (Array.isArray(list)) {
    seen = new Set(list.filter((x): x is string => typeof x === 'string'));
    // A fixed copy of a carousel the person has already seen is not a new design to them.
    for (const [id, was] of Object.entries(REPLACED)) if (seen.has(was)) seen.add(id);
  } else {
    // First run: the baseline. Everything that is on Home now is already "seen".
    seen = new Set(HOME_IDS);
    write();
  }
  unseenList = HOME_IDS.filter((id) => !seen!.has(id));
  unseenNow = new Set(unseenList);
  return seen;
}

/** Unseen template ids in Home order. */
/** Unseen ids in Home order (a mark made a moment ago is counted: leaving the app must not plan a notification for a card just seen). */
export const unseenIds = (): string[] => (getSeen(), flush(), unseenList);

export function markSeen(ids: string[]) {
  const s = getSeen();
  let changed = false;
  for (const id of ids) if (!s.has(id)) (s.add(id), (changed = true));
  if (!changed) return;
  // Several cards often pass the one-second mark together while scrolling: one write and one re-render for the burst.
  clearTimeout(flushTimer);
  dirty = true;
  flushTimer = window.setTimeout(flush, 200);
}
let flushTimer = 0;
let dirty = false;
function flush() {
  clearTimeout(flushTimer);
  if (!dirty) return;
  dirty = false;
  write();
  refresh();
}
/** Forgets that `id` was seen, as if it were a template added by an update (CI test hook; takes effect at the next start). */
export function forgetSeen(id: string) {
  getSeen().delete(id);
  write();
}

const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
/** The unseen ids, kept up to date (Home's "New" badges). */
export function useUnseen(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => (getSeen(), unseenNow));
}

/* One observer for every card: half of it on screen for a second = seen. */
const timers = new WeakMap<Element, number>();
let io: IntersectionObserver | undefined;

/** Starts watching a card (returns the cleanup). Cards of templates already seen are not watched at all. */
export function observeSeen(el: Element, id: string): () => void {
  if (getSeen().has(id) || typeof IntersectionObserver === 'undefined') return () => undefined;
  io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const old = timers.get(e.target);
        if (old) clearTimeout(old);
        timers.delete(e.target);
        const tid = (e.target as HTMLElement).dataset.tid;
        if (!tid) continue;
        if (e.isIntersecting && e.intersectionRatio >= 0.5) {
          timers.set(
            e.target,
            window.setTimeout(() => {
              timers.delete(e.target);
              markSeen([tid]);
              io?.unobserve(e.target);
            }, 1000),
          );
        }
      }
    },
    { threshold: [0, 0.5] },
  );
  // A card under the opening has not been on screen yet.
  let live = true;
  afterOpening(() => live && io!.observe(el));
  return () => {
    live = false;
    const t = timers.get(el);
    if (t) clearTimeout(t);
    timers.delete(el);
    io?.unobserve(el);
  };
}
