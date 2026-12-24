import type { Draft } from '../ui/Editor';
import { visibleSlots } from '../ui/Editor';
import { countedSpots } from '../ui/seqEdit';
import * as db from './db';
import { versionOf, encode, filesOf, keptPhotoIds, isStored, markStored, photoIdOf, rememberPhoto } from './codec';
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

type Job = { id: string; draft: Draft; ui?: unknown; status: db.DraftStatus; dirty: boolean; snapDue: boolean; files?: File[]; scanned?: File[]; since: number; onlyIfThere?: boolean };

const DEBOUNCE = 800;
const SNAP_AFTER = 3000;
const MAX_WAIT = 5000;

/** Waits for an idle moment (a frame or two on a busy page), at most `ms`. Safari has no requestIdleCallback: a short timeout stands in. */
const idle = (ms = 120) =>
  new Promise<void>((r) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => r(), { timeout: ms });
    else setTimeout(r, 0);
  });

const rand = () => Math.random().toString(36).slice(2, 8);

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

  /** The newest state of a draft to keep. Cheap: nothing is written here. `onlyIfThere`: a draft deleted before the write is not made again. */
  save(id: string, draft: Draft, ui: unknown, status: db.DraftStatus, onlyIfThere = false) {
    const files = filesOf(draft);
    let j = this.jobs.get(id);
    // `files` starts as the photos the draft has now: a restored draft's photos are already on the device, so one removed later is noticed.
    if (!j) this.jobs.set(id, (j = { id, draft, ui, status, dirty: true, snapDue: false, files, since: Date.now(), onlyIfThere }));
    else {
      Object.assign(j, { draft, ui, status, snapDue: false });
      if (!j.dirty) [j.dirty, j.since] = [true, Date.now()];
    }
    // Photos are copied now, not at the debounce, so a draft whose photos are on the device is never far behind. Typing changes no photo: skip the scan.
    if (j.scanned !== files) {
      j.scanned = files;
      for (const f of files) {
        if (!photoIdOf(f)) rememberPhoto(f, id + '.' + rand());
        if (isStored(f) || this.copies.has(f) || this.queued.has(f)) continue;
        this.queued.add(f);
        void this.run(() => this.copy(f, id))
          .catch(() => undefined)
          .finally(() => this.queued.delete(f));
      }
    }
    // 800 ms after the last change, but never later than 5 s after the first unsaved one: a long burst of typing still saves on the way.
    this.arm(Math.max(0, Math.min(DEBOUNCE, MAX_WAIT - (Date.now() - j.since))));
  }

  /** A new post opens: whatever the last one reported is not about this one. */
  clearState() {
    if (!this.pending) this.emit({ status: 'idle' });
  }

  /** Stops saving a draft (it was deleted). */
  forget(id: string) {
    this.jobs.delete(id);
  }
  /** Is anything waiting to be written? */
  get pending() {
    return [...this.jobs.values()].some((j) => j.dirty);
  }

  /** Is this draft still waiting to be written? */
  waiting(id: string) {
    return !!this.jobs.get(id)?.dirty;
  }

  /** Writes everything that is waiting, now. True when nothing is left unsaved. */
  async flush(): Promise<boolean> {
    clearTimeout(this.timer);
    // A timer pass may be running (it writes each draft once): go round again until nothing is dirty or a write failed.
    for (let i = 0; i < 6; i++) {
      await this.drain();
      if (!this.pending || this.state.status === 'error') break;
    }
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
    this.arm(0);
  }

  private arm(ms: number) {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.tick(), ms);
  }
  /** The timer: each draft that is waiting is written once; edits that came in meanwhile wait for the next round. */
  private async tick() {
    await this.drain(false);
    // After a failed write nothing is retried on a timer: the next edit, a flush, or `retry()` (space freed) tries again.
    if (this.pending && this.state.status !== 'error') this.arm(DEBOUNCE);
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

  /** `all`: keep writing until nothing is dirty (flush). Otherwise one pass over what is dirty now. */
  private drain(all = true): Promise<void> {
    if (!this.drainP) {
      const p = this.run(async () => {
        const round = [...this.jobs.values()].filter((j) => j.dirty);
        for (let j = all ? this.next() : round.shift(); j; j = all ? this.next() : round.shift()) {
          if (!(await this.write(j))) break;
          if (all ? this.next() : round.length) await idle();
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
    this.emit({ status: 'saving' });
    try {
      const files = filesOf(draft);
      for (const f of files) {
        if (!photoIdOf(f)) rememberPhoto(f, j.id + '.' + rand());
        const real = !isStored(f);
        await this.copy(f, j.id);
        if (real) await idle();
      }
      const json = encode(draft, (f) => photoIdOf(f)!);
      const bytes = files.reduce((n, f) => n + f.size, 0) + json.length * 2;
      await this.makeRoom(j.id, bytes);
      if (!this.jobs.has(j.id)) return true; // deleted while it waited
      const there = await db.putDraft({
        id: j.id,
        v: versionOf(draft),
        tplId: draft.tpl.id,
        ...(draft.tpl.design?.isPlain ? { plain: true as const } : {}),
        json,
        ui,
        updated: Date.now(),
        status,
        bytes,
        photoIds: [...files.map((f) => photoIdOf(f)!), ...keptPhotoIds(j.id)],
        have: draft.raw.filter((r, i) => r?.src && (!draft.tpl.seq?.ground || i < countedSpots(draft))).length,
        total: draft.seq ? countedSpots(draft) : visibleSlots(draft),
      }, j.onlyIfThere);
      if (!there) return this.jobs.delete(j.id), true;
      // The write dropped the copies of photos this draft no longer shows; if one comes back (Undo), it is copied again.
      // Photos the write dropped from the database are no longer "stored": if one comes back (Undo), it is copied again.
      new Set([...(j.files ?? []), ...(j.scanned ?? [])]).forEach((f) => files.includes(f) || markStored(f, false));
      j.files = files;
      j.snapDue = !j.dirty;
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
    await db.reclaimExternal(others, bytes);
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
}

export const saver = new Saver();
