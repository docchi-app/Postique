import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { Strings } from '../i18n';
import { cardOf } from '../ui/homeSplit';
import * as db from './db';
import { bus, draftsChanged } from './bus';
import { saver } from './queue';
import { noteRow } from './rowNote';
import { undoToast } from '../ui/undoToast';
import { templateOf, VERSION } from './codec';
import { plainOf } from '../engine/design/compile';

/** One draft as the lists show it. `bytes` is its size on the device. */
export type DraftItem = {
  id: string;
  tplId: string;
  plain?: true;
  status: db.DraftStatus;
  updated: number;
  bytes: number;
  have: number;
  total: number;
  /** blob: URL of the snapshot (revoked when the list reloads). */
  snap?: string;
  /** False when this build cannot open it: a newer format or a template that is gone. */
  openable: boolean;
  /** Why it cannot be opened, for the card's second line. */
  why?: 'newer' | 'old';
};

/**
 * Delete with Undo: the drafts vanish from every list at once and are really removed 5 s later (or when the page goes to the
 * background, or when the next delete starts). Undo within that time brings them back untouched.
 */
const hidden = new Set<string>();
let commitTimer = 0;
/** Takes away the offer to undo a delete: once the drafts are removed for good it would bring nothing back. */
let endOffer: (() => void) | undefined;
export async function commitDeletes() {
  clearTimeout(commitTimer);
  const ids = [...hidden];
  if (!ids.length) return;
  endOffer?.();
  endOffer = undefined;
  ids.forEach((id) => saver.forget(id));
  try {
    await db.deleteDrafts(ids);
  } catch {
    // They come back on the next list; nothing was lost.
  }
  ids.forEach((id) => hidden.delete(id));
  draftsChanged();
  // Room was made: a save that failed for lack of space tries again.
  saver.retry();
}
export function softDelete(ids: string[]) {
  void commitDeletes();
  ids.forEach((id) => hidden.add(id));
  draftsChanged();
  commitTimer = window.setTimeout(() => void commitDeletes(), 5000);
  return () => {
    // Already removed for good (a later delete committed it): nothing to bring back.
    if (!ids.every((id) => hidden.has(id))) return;
    ids.forEach((id) => hidden.delete(id));
    if (!hidden.size) clearTimeout(commitTimer);
    draftsChanged();
  };
}

/** Drafts that turned out to be unreadable when opened (damaged JSON ...): they show as "can't open" from then on. */
const broken = new Set<string>();
export const markBroken = (id: string) => {
  broken.add(id);
  draftsChanged();
};

const toItem = (r: db.DraftRecord): DraftItem => {
  const known = !!templateOf(r.tplId) && !broken.has(r.id);
  const newer = r.v > VERSION;
  return {
    id: r.id,
    tplId: r.tplId,
    plain: r.plain,
    status: r.status,
    updated: r.updated,
    bytes: r.bytes,
    have: r.have ?? 0,
    total: r.total ?? 0,
    snap: r.snap ? URL.createObjectURL(r.snap) : undefined,
    openable: known && !newer,
    why: newer ? 'newer' : known ? undefined : 'old',
  };
};

/**
 * The stored drafts, newest first, kept up to date. One shared list for every screen that shows it, loaded once per change: Home
 * comes back from the editor with the row already there (no jump of the cards below it), and the snapshot URLs are shared too.
 */
/** `read`: a read has ended (well or not), so `items` is the answer and not just "nothing yet". */
type Listing = { items: DraftItem[]; read: boolean };
let listing: Listing = { items: [], read: false };
let urls: string[] = [];
const subs = new Set<() => void>();
let loading: Promise<void> | null = null;
let again = false;
async function load(): Promise<void> {
  if (loading) {
    again = true;
    return loading;
  }
  loading = (async () => {
    do {
      again = false;
      let next: Listing;
      try {
        const recs = (await db.listDrafts()).filter((r) => !hidden.has(r.id));
        next = { items: recs.sort((a, b) => b.updated - a.updated).map(toItem), read: true };
        noteRow(!next.items.length ? '0' : next.items.some((i) => i.openable && i.status !== 'saved') ? '1' : '2');
      } catch {
        // The note is left as it is: the drafts may well be there the next time.
        next = { items: [], read: true };
      }
      const old = urls;
      urls = next.items.flatMap((i) => (i.snap ? [i.snap] : []));
      listing = next;
      subs.forEach((f) => f());
      // The old pictures are released after the screens have switched to the new ones.
      setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 1000);
    } while (again);
  })().finally(() => (loading = null));
  return loading;
}
// While no list is on screen (editing) a save does not reload the drafts; the next screen that shows them does.
bus.addEventListener('change', (e) => {
  early = false;
  if (subs.size || (e as CustomEvent<boolean>).detail) void load();
});
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const snapshot = () => listing;

/** The list is read, or being read, for the first screen that shows it: that screen does not read it again. */
let early = false;
/** Reads the list before any screen asks for it (the opening, at a cold start). Resolves with the number of drafts. */
export function readDraftsEarly(): Promise<number> {
  early = true;
  return load().then(() => listing.items.length);
}

export function useDrafts() {
  const l = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    if (early) early = false;
    else void load();
  }, []);
  const usage = useMemo(() => ({ count: l.items.length, bytes: l.items.reduce((n, i) => n + i.bytes, 0) }), [l.items]);
  return { items: l.items, read: l.read, usage };
}

/** Deletes drafts with an Undo toast (`message` overrides the default "Draft deleted" / "N drafts deleted"). */
export function deleteWithUndo(ids: string[], s: Strings, message?: string) {
  const undo = softDelete(ids);
  endOffer = undoToast(message ?? (ids.length === 1 ? s.toastDeleted : s.toastDeletedN(ids.length)), s.undo, undo);
}

/**
 * A design's name, wherever one is shown (the editor's title, the draft lists, messages): Home's name where it has a card, else the template's own.
 * `plain` is a post begun from photos, which goes by the design's plain name.
 */
export function templateName(tplId: string, hi: boolean, plain?: boolean) {
  const own = plain ? templateOf(tplId) : undefined;
  if (own) return hi ? plainOf(own).nameHi : plainOf(own).name;
  const c = cardOf(tplId);
  if (c) return c.name[hi ? 1 : 0];
  const t = templateOf(tplId);
  return t ? (hi ? t.nameHi : t.name) : tplId;
}

/** "Just now", "12 min ago", "3 h ago", "Yesterday", "5 days ago", "3 weeks ago". */
export function ago(ms: number, s: Strings) {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 2) return s.agoNow;
  if (m < 60) return s.agoMin(m);
  if (m < 1440) return s.agoHour(Math.round(m / 60));
  if (m < 2880) return s.agoYesterday;
  const d = Math.round(m / 1440);
  return d >= 14 ? s.agoWeeks(Math.round(d / 7)) : s.agoDays(d);
}

/** "42 MB", "1.3 GB", "8 KB". */
export function sizeText(bytes: number) {
  const mb = bytes / 1048576;
  if (mb >= 1000) return (mb / 1024).toFixed(1) + ' GB';
  if (mb >= 10) return Math.round(mb) + ' MB';
  if (mb >= 0.95) return mb.toFixed(1) + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
