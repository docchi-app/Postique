/**
 * Which templates this phone has shown on screen (pq.seen.v1). A card counts as seen once at least half of it has been on screen for a second.
 * The first time this runs on a phone (new install, cleared data, or the first launch of the build that has this), every template there already is
 * counts as seen without a word: nobody gets a "new design" notification for what existed before. Written on every launch, whatever the switches say.
 * "Unseen" = templates on Home now that are not in the list; templates that are hidden or retired never count.
 */
import { useSyncExternalStore } from 'react';
import { SPLIT } from '../ui/homeSplit';

const KEY = 'pq.seen.v1';

/** Every template id on Home, in the order Home shows them (Personal first), once each. */
export function homeIds(): string[] {
  return [...new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id))];
}

let seen: Set<string> | null = null;
let unseenNow: ReadonlySet<string> = new Set();
const subs = new Set<() => void>();

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen!]));
  } catch {
    // Storage blocked: the list lives for this session only.
  }
}

function refresh() {
  const s = getSeen();
  unseenNow = new Set(homeIds().filter((id) => !s.has(id)));
  subs.forEach((f) => f());
}

export function getSeen(): Set<string> {
  if (seen) return seen;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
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
  } else {
    // First run: the baseline. Everything that is on Home now is already "seen".
    seen = new Set(homeIds());
    write();
  }
  unseenNow = new Set(homeIds().filter((id) => !seen!.has(id)));
  return seen;
}

/** Unseen template ids in Home order. */
export const unseenIds = (): string[] => {
  getSeen();
  return homeIds().filter((id) => unseenNow.has(id));
};

export function markSeen(ids: string[]) {
  const s = getSeen();
  let changed = false;
  for (const id of ids) if (!s.has(id)) (s.add(id), (changed = true));
  if (!changed) return;
  write();
  refresh();
}

const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
/** The unseen ids, kept up to date (Home's "New" badges). */
export function useUnseen(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => (getSeen(), unseenNow));
}

/* One observer for every card: half of it on screen for a second = seen. */
const ids = new WeakMap<Element, string>();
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
        const tid = ids.get(e.target);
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
  ids.set(el, id);
  io.observe(el);
  return () => {
    const t = timers.get(el);
    if (t) clearTimeout(t);
    timers.delete(el);
    ids.delete(el);
    io?.unobserve(el);
  };
}
