import type { Draft } from '../ui/Editor';
import { visibleSlots } from '../ui/Editor';
import * as db from './db';
import { encode, filesOf, isStored, markStored, photoIdOf, rememberPhoto } from './codec';
import { snapshot } from './snap';
import { draftsChanged } from './bus';

/**
 * The save queue: the only thing that writes drafts.
 *
 * - One writer. Everything (a photo copy, a record, a snapshot) runs one after the other in a single lane, so at most one write is in flight.
 * - Coalescing. Each draft id has one pending job holding its LATEST state; a burst of edits is one write.
 * - Debounce 800 ms after the last change, and chunked: a step waits for an idle moment between photos and the record.
 * - Photos are copied into the database once, as soon as they show up in a draft (before the debounce), then only referenced.
 * - Never blocks input: `save()` only stores a reference and arms a timer; all work is async and off the typing path.
 * - Flush now (`flush()`) on leaving, on the app going to the background and before the photo picker opens.
 */

export type SaveState = { status: 'idle' | 'saving' | 'saved' | 'error'; error?: 'quota' | 'unavailable' };

type Job = { id: string; draft: Draft; ui?: unknown; status: db.DraftStatus; dirty: boolean; snapDue: boolean; files?: File[] };

const DEBOUNCE = 800;
const SNAP_AFTER = 3000;

/** Waits for an idle moment (a frame or two on a busy page), at most `ms`. Safari has no requestIdleCallback: a short timeout stands in. */
const idle = (ms = 120) =>
  new Promise<void>((r) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => r(), { timeout: ms });
    else setTimeout(r, 0);
  });

const rand = () => Math.random().toString(36).slice(2, 8);

/** Counters for the QA scripts (writes, the most writes ever in flight). No content. */
export const stats = { writes: 0, inflight: 0, maxInflight: 0, lastMs: 0 };

class Saver {
  private jobs = new Map<string, Job>();
  private timer = 0;
  private snapTimer = 0;
  private lane: Promise<unknown> = Promise.resolve();
  private drainP: Promise<void> | null = null;
  private copies = new WeakMap<File, Promise<void>>();
  private queued = new WeakSet<File>();
  private listeners = new Set<(s: SaveState) => void>();
  state: SaveState = { status: 'idle' };
  /** Told when the oldest "Saved ✓" draft was removed to make room (App shows the toast). */
  onEvict?: () => void;

  subscribe(fn: (s: SaveState) => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  private emit(state: SaveState) {
    this.state = state;
    this.listeners.forEach((l) => l(state));
  }

  /** The newest state of a draft to keep. Cheap: nothing is written here. */
  save(id: string, draft: Draft, ui: unknown, status: db.DraftStatus) {
    const j = this.jobs.get(id);
    if (j) Object.assign(j, { draft, ui, status, dirty: true, snapDue: false });
    // `files` starts as the photos the draft has now: a restored draft's photos are already on the device, so one removed later is noticed.
    else this.jobs.set(id, { id, draft, ui, status, dirty: true, snapDue: false, files: filesOf(draft) });
    // Photos are copied now, not at the debounce, so a draft whose photos are on the device is never far behind.
    for (const f of filesOf(draft)) {
      if (!photoIdOf(f)) rememberPhoto(f, id + '.' + rand());
      if (isStored(f) || this.copies.has(f) || this.queued.has(f)) continue;
      this.queued.add(f);
      void this.run(() => this.copy(f, id))
        .catch(() => undefined)
        .finally(() => this.queued.delete(f));
    }
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.drain(), DEBOUNCE);
  }

  /** A new post opens: whatever the last one reported is not about this one. */
  clearState() {
    if (!this.pending) this.emit({ status: 'idle' });
  }

  /** Stops saving a draft (it was deleted). */
  forget(id: string) {
    this.jobs.delete(id);
  }
  has(id: string) {
    return this.jobs.has(id);
  }
  /** Is anything waiting to be written? */
  get pending() {
    return [...this.jobs.values()].some((j) => j.dirty);
  }

  /** Writes everything that is waiting, now. True when nothing is left unsaved. */
  async flush(): Promise<boolean> {
    clearTimeout(this.timer);
    await this.drain();
    if (this.pending) return false;
    // A fresh snapshot of each draft that has changed, so Home shows what the person just left.
    await Promise.all([...this.jobs.values()].filter((j) => j.snapDue).map((j) => this.run(() => this.snap(j))));
    return true;
  }
  /** Fire and forget: the page may be about to go away (hidden, paused, picker opening). */
  flushSoon() {
    if (this.jobs.size) void this.flush();
  }

  /** Tries again after the person freed space. */
  retry() {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.drain(), 0);
  }

  private run<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.lane.then(fn, fn);
    this.lane = p.catch(() => undefined);
    return p;
  }

  private copy(f: File, draftId: string): Promise<void> {
    if (isStored(f)) return Promise.resolve();
    let p = this.copies.get(f);
    if (!p) {
      p = db.putPhoto({ id: photoIdOf(f)!, draftId, blob: f, name: f.name, type: f.type, modified: f.lastModified }).then(() => markStored(f));
      this.copies.set(f, p);
      // Settled either way: a failed copy is tried again next time it is needed.
      p.then(
        () => this.copies.delete(f),
        () => this.copies.delete(f),
      );
    }
    return p;
  }

  private drain(): Promise<void> {
    if (!this.drainP) {
      const p = this.run(async () => {
        for (let j = this.next(); j; j = this.next()) {
          if (!(await this.write(j))) break;
          await idle();
        }
      }).finally(() => {
        if (this.drainP === p) this.drainP = null;
      });
      this.drainP = p;
    }
    return this.drainP;
  }
  private next() {
    return [...this.jobs.values()].find((j) => j.dirty);
  }

  /** One draft: its photos (already there, or copied now), then the record. */
  private async write(j: Job): Promise<boolean> {
    const { draft, ui, status } = j;
    j.dirty = false;
    const t0 = performance.now();
    stats.inflight++;
    stats.maxInflight = Math.max(stats.maxInflight, stats.inflight);
    this.emit({ status: 'saving' });
    try {
      const files = filesOf(draft);
      for (const f of files) {
        if (!photoIdOf(f)) rememberPhoto(f, j.id + '.' + rand());
        await this.copy(f, j.id);
        await idle();
      }
      const json = encode(draft, (f) => photoIdOf(f)!);
      const bytes = files.reduce((n, f) => n + f.size, 0) + json.length * 2;
      await this.makeRoom(j.id, bytes);
      if (!this.jobs.has(j.id)) return true; // deleted while it waited
      await db.putDraft({
        id: j.id,
        v: 1,
        tplId: draft.tpl.id,
        json,
        ui,
        updated: Date.now(),
        status,
        bytes,
        photoIds: files.map((f) => photoIdOf(f)!),
        have: draft.raw.filter((r) => r?.src).length,
        total: visibleSlots(draft),
      });
      // The write dropped the copies of photos this draft no longer shows; if one comes back (Undo), it is copied again.
      j.files?.filter((f) => !files.includes(f)).forEach((f) => markStored(f, false));
      j.files = files;
      j.snapDue = !j.dirty;
      stats.writes++;
      stats.lastMs = performance.now() - t0;
      draftsChanged();
      if (!this.pending) {
        this.emit({ status: 'saved' });
        clearTimeout(this.snapTimer);
        this.snapTimer = window.setTimeout(() => void this.snapAll(), SNAP_AFTER);
      }
      return true;
    } catch (e) {
      j.dirty = true;
      this.emit({ status: 'error', error: (e as db.DbError).reason ?? 'unavailable' });
      return false;
    } finally {
      stats.inflight--;
    }
  }

  /**
   * Keeps the library inside its limits: when this draft would not fit, the oldest "Saved ✓" draft goes first, quietly.
   * An unfinished draft is never removed here (App asks the person at the first edit); with nothing left to remove it is out of space.
   */
  private async makeRoom(id: string, bytes: number) {
    const all = await db.listDrafts();
    const others = all.filter((r) => r.id !== id);
    const isNew = all.length === others.length;
    const over = () => db.usageOf(others).bytes + bytes > db.MAX_BYTES || (isNew && others.length >= db.MAX_DRAFTS);
    const gone: string[] = [];
    while (over()) {
      const old = others.filter((r) => r.status === 'saved').sort((a, b) => a.updated - b.updated)[0];
      if (!old) throw new db.DbError('quota');
      others.splice(others.indexOf(old), 1);
      gone.push(old.id);
    }
    if (gone.length) {
      await db.deleteDrafts(gone);
      this.onEvict?.();
    }
  }

  private async snapAll() {
    for (const j of [...this.jobs.values()]) if (j.snapDue && !j.dirty) await this.run(() => this.snap(j));
  }
  private async snap(j: Job) {
    if (!j.snapDue || j.dirty || !this.jobs.has(j.id)) return;
    j.snapDue = false;
    try {
      const b = await snapshot(j.draft);
      if (b && this.jobs.has(j.id) && !j.dirty) {
        await db.setSnap(j.id, b);
        draftsChanged();
      }
    } catch {
      // The card just has no picture.
    }
  }

  /** Moves a draft's status only ("Saved ✓" after an export). Rides the next write if one is waiting. */
  async mark(id: string, status: db.DraftStatus) {
    const j = this.jobs.get(id);
    if (j) {
      j.status = status;
      j.dirty = true;
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => void this.drain(), 0);
    } else await this.run(() => db.setStatus(id, status)).catch(() => undefined);
  }
}

export const saver = new Saver();
