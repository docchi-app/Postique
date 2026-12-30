import type { Draft } from '../ui/Editor';
import { visibleSlots } from '../ui/Editor';
import { countedSpots } from '../ui/seqEdit';
import * as db from './db';
import { versionOf, encode, filesOf, keptPhotoIds, isStored, markStored, photoIdOf, rememberPhoto } from './codec';
import { snapshot } from './snap';
import { fontsPending } from '../engine/fonts';
import { draftsChanged } from './bus';
import { dropLast, putLast } from './last';

/**
 * The save queue: the only thing that writes drafts.
 *
 * - One writer. Everything (a photo copy, a record, a snapshot) runs one after the other in a single lane, so at most one write is in flight.
 * - Coalescing. Each draft id has one pending job holding its LATEST state; a burst of edits is one write.
 * - Debounce 800 ms after the last change, and chunked: a step waits for an idle moment between photos and the record.
 * - Photos are copied into the database once, as soon as they show up in a draft (before the debounce), then only referenced.
 * - Never blocks input: `save()` only stores a reference and arms a timer; all work is async and off the typing path.
 * - Before the page may go away, what is not written yet is also left in localStorage at once (last.ts): the database is too slow for that moment.
 * - Flush now (`flush()`) on leaving, on the app going to the background and before the photo picker opens.
 */

export type SaveState = { status: 'idle' | 'saving' | 'saved' | 'error'; error?: 'quota' | 'unavailable' };

type Job = {
  id: string;
  draft: Draft;
  ui?: unknown;
  status: db.DraftStatus;
  dirty: boolean;
  snapDue: boolean;
  files?: File[];
  scanned?: File[];
  since: number;
  onlyIfThere?: boolean;
  /** A draft that never gives way to this one. */
  spare?: string;
  /** When the newest state was made, and when the one in the database was. */
  at: number;
  wrote?: number;
  /** Made only for a new picture: it goes, and the draft with it, once that picture is settled. */
  once?: boolean;
  /** Pictures of this job still being made. */
  making?: number;
};

const DEBOUNCE = 800;
const SNAP_AFTER = 3000;
/** How long the lane waits for a picture. A design's own faces can take 15 s on a slow line, and every save, and "Another design", would wait behind it. */
const SNAP_WAIT = 1500;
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
  /** Per draft, the state its newest picture was begun from. */
  private pictured = new Map<string, number>();
  /** Drafts whose picture was made before the fonts were in. */
  private again = new WeakSet<Job>();
  private clock = 0;
  /** What this page left in localStorage: draft id → its time. */
  private left = new Map<string, number>();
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
  save(id: string, draft: Draft, ui: unknown, status: db.DraftStatus, onlyIfThere = false, spare?: string) {
    const files = filesOf(draft);
    const at = this.now();
    let j = this.jobs.get(id);
    // Opened again and edited while only its picture was on the way: the edit gets a job of its own.
    if (j?.once) j = undefined;
    // `files` starts as the photos the draft has now: a restored draft's photos are already on the device, so one removed later is noticed.
    if (!j) this.jobs.set(id, (j = { id, draft, ui, status, dirty: true, snapDue: false, files, since: Date.now(), onlyIfThere, spare, at }));
    else {
      Object.assign(j, { draft, ui, status, snapDue: false, at });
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

  /**
   * A draft left unchanged whose picture is older than its words (the page was closed while typing): a new picture, made
   * after the person has gone on. `at` is the record's `updated`; nothing but the picture is written.
   */
  repicture(id: string, draft: Draft, at: number) {
    if (this.jobs.has(id)) return;
    this.jobs.set(id, { id, draft, status: 'draft', dirty: false, snapDue: true, files: filesOf(draft), since: 0, at, wrote: at, once: true });
    void this.snapAll();
  }

  /** A picture of `j` was written, refused or not made. A job that was only for the picture lets the draft go. */
  private settled(j: Job) {
    j.making!--;
    // Still to come: another picture on its way, or one for when the fonts are in.
    if (!j.once || j.making || j.snapDue || this.again.has(j) || this.jobs.get(j.id) !== j) return;
    this.jobs.delete(j.id);
    this.pictured.delete(j.id);
  }

  /** A new post opens: whatever the last one reported is not about this one. */
  clearState() {
    if (!this.pending) this.emit({ status: 'idle' });
  }

  /** Stops saving a draft (it was deleted). */
  forget(id: string) {
    this.jobs.delete(id);
    this.unleave(id);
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
    for (const j of this.jobs.values()) if (j.at !== j.wrote) this.leave(j);
    if (this.jobs.size) void this.flush();
  }
  /** Leaves a post that is only just becoming a draft (it has an id, but room for it is still being looked for). */
  leaveNew(id: string, draft: Draft, ui: unknown) {
    this.leave({ id, draft, ui, status: 'draft', at: this.now() }, true);
  }
  /** What `leaveNew` left is not wanted, or everything up to `at` is in the database. */
  unleave(id: string, at = Infinity) {
    const mine = this.left.get(id);
    if (mine === undefined || mine > at) return;
    this.left.delete(id);
    dropLast(id, mine);
  }
  /** One draft into localStorage, in this very tick. Not while a photo of it is still being copied: it would come back without it. */
  private leave(j: Pick<Job, 'id' | 'draft' | 'ui' | 'status' | 'at' | 'onlyIfThere'>, waits?: true) {
    if (!db.isOpen() || this.left.get(j.id) === j.at) return;
    try {
      const files = filesOf(j.draft);
      if (!files.every((f) => photoIdOf(f) && isStored(f))) return;
      if (putLast({ rec: this.record(j, files), need: files.map((f) => photoIdOf(f)!), fresh: !j.onlyIfThere && !db.wasStored(j.id), waits })) this.left.set(j.id, j.at);
    } catch {
      // The usual save is still under way.
    }
  }
  /** The time of a change; two changes never share one, so the newer state always wins. */
  private now() {
    return (this.clock = Math.max(Date.now(), this.clock + 1));
  }
  /** The draft as it is stored. Every photo of it has its id by now. */
  private record({ id, draft, ui, status, at }: Pick<Job, 'id' | 'draft' | 'ui' | 'status' | 'at'>, files: File[]): db.DraftRecord {
    const json = encode(draft, (f) => photoIdOf(f)!);
    return {
      id,
      v: versionOf(draft),
      tplId: draft.tpl.id,
      ...(draft.tpl.design?.isPlain ? { plain: true as const } : {}),
      json,
      ui,
      updated: at,
      status,
      bytes: files.reduce((n, f) => n + f.size, 0) + json.length * 2,
      photoIds: [...files.map((f) => photoIdOf(f)!), ...keptPhotoIds(id)],
      have: draft.raw.filter((r, i) => r?.src && (!draft.tpl.seq?.ground || i < countedSpots(draft))).length,
      total: draft.seq ? countedSpots(draft) : visibleSlots(draft),
    };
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
    const { draft, ui, status, at } = j;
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
      const rec = this.record({ id: j.id, draft, ui, status, at }, files);
      await this.makeRoom(j.id, rec.bytes, j.spare);
      if (!this.jobs.has(j.id)) return true; // deleted while it waited
      const there = await db.putDraft(rec, j.onlyIfThere);
      if (there) j.wrote = at;
      this.unleave(j.id, there ? at : Infinity);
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
  private async makeRoom(id: string, bytes: number, spare?: string) {
    const all = await db.listDrafts();
    const others = all.filter((r) => r.id !== id);
    const isNew = all.length === others.length;
    await db.reclaimExternal(others, bytes);
    const over = () => db.usageOf(others).bytes + bytes > db.MAX_BYTES || (isNew && others.length >= db.MAX_DRAFTS);
    const gone: string[] = [];
    while (over()) {
      const old = others.filter((r) => r.status === 'saved' && r.id !== spare).sort((a, b) => a.updated - b.updated)[0];
      if (!old) throw new db.DbError('quota');
      others.splice(others.indexOf(old), 1);
      gone.push(old.id);
    }
    // Not for a draft that was dropped while the list was read (a copy nobody waits for any more).
    if (gone.length && this.jobs.has(id)) {
      await db.deleteDrafts(gone, true);
      this.onEvict?.();
    }
  }

  private async snapAll() {
    for (const j of [...this.jobs.values()]) if (j.snapDue && !j.dirty) await this.run(() => this.snap(j));
  }
  private async snap(j: Job) {
    // Not for a job that another one has replaced: its state would pass for the newest.
    if (!j.snapDue || j.dirty || this.jobs.get(j.id) !== j) return;
    j.snapDue = false;
    j.making = (j.making ?? 0) + 1;
    // Not a wait: this is the lane every draft is written in, and Home would have no picture for as long. The picture is made again once the fonts are in.
    const late = fontsPending();
    if (late && !this.again.has(j)) {
      this.again.add(j);
      void late.then(() => (this.again.delete(j), (j.snapDue ||= !j.dirty), this.snapAll()));
    }
    let later = false;
    try {
      const { id, at } = j;
      this.pictured.set(id, at);
      const made = snapshot(j.draft);
      const b = await Promise.race([made, new Promise<'late'>((r) => setTimeout(r, SNAP_WAIT, 'late'))]);
      // It is put in when it comes, also for a copy that is finished by then: `setSnap` writes only into a record that is there.
      if (b === 'late') {
        later = true;
        void made
          .then((x) => this.run(() => this.picture(id, at, x)))
          .catch(() => undefined)
          .finally(() => this.settled(j));
      } else if (this.jobs.has(id)) await this.picture(id, at, b);
    } catch {
      // The card just has no picture.
    } finally {
      if (!later) this.settled(j);
    }
  }
  /** Not when a newer state has its own picture coming. */
  private async picture(id: string, at: number, b: Blob | null) {
    const j = this.jobs.get(id);
    if (!b || this.pictured.get(id) !== at || (j && (j.dirty || j.at !== at))) return;
    await db.setSnap(id, b, at);
    draftsChanged();
  }
}

export const saver = new Saver();
