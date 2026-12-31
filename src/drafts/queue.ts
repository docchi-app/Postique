import type { Draft } from '../ui/Editor';
import { visibleSlots } from '../ui/Editor';
import { countedSpots } from '../ui/seqEdit';
import * as db from './db';
import { versionOf, encode, filesOf, keptPhotoIds, isStored, markStored, dropStored, photoIdOf, nameFor, originOf } from './codec';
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
 * - A photo whose file can no longer be read, with no copy in the database, is left out of the write: the words and the other photos are saved.
 *   It may be unreadable only for a moment: a flush waits about a second for it, once, and while the draft's job is there it is looked at a few more times.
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
  /** The last write left these files out, and `draft` is what it stored. */
  without?: { files: File[]; draft: Draft };
  /** The looks still to come at those files, for the state made at `at`. */
  watch?: { at: number; timers: number[] };
};

const DEBOUNCE = 800;
const SNAP_AFTER = 3000;
/** How long the lane waits for a picture. A design's own faces can take 15 s on a slow line, and every save, and "Another design", would wait behind it. */
const SNAP_WAIT = 1500;
const MAX_WAIT = 5000;
/** A file that was left out is looked at again this long after the write, and then no more. */
const LOOKS = [2000, 5000, 15000, 30000];
/** The pauses between the tries of a flush before it accepts that a file is lost: about a second together. */
const TRIES = [100, 200, 300, 400];

/** Waits for an idle moment (a frame or two on a busy page), at most `ms`. Safari has no requestIdleCallback: a short timeout stands in. */
const idle = (ms = 120) =>
  new Promise<void>((r) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => r(), { timeout: ms });
    else setTimeout(r, 0);
  });

/** A picked photo that was deleted from the gallery, say, cannot be read any more: a byte of it is refused, or it has none. */
const readable = (f: Blob) => f.slice(0, 1).arrayBuffer().then((b) => b.byteLength > 0, () => false);

/** The draft as it is stored when these files are gone: an empty spot, or one spare less. */
const without = (d: Draft, gone: Set<File>): Draft =>
  gone.size ? { ...d, raw: d.raw.map((i) => (i?.src && gone.has(i.src) ? null : i)), spare: d.spare?.filter((s) => !s.img.src || !gone.has(s.img.src)) } : d;

/** The copy of a picked file as it is stored. The file has its id by now. */
const photoOf = (f: File, draftId: string): db.PhotoRecord => ({ id: photoIdOf(f)!, draftId, blob: f, name: f.name, type: f.type, modified: f.lastModified });

class Saver {
  private jobs = new Map<string, Job>();
  private timer = 0;
  private snapTimer = 0;
  private lane: Promise<unknown> = Promise.resolve();
  private drainP: Promise<void> | null = null;
  private copies = new WeakMap<File, Promise<void>>();
  /** Files that could not be read when last tried, with no copy in the database. */
  private unread = new WeakSet<File>();
  /** Per picked file (`originOf`), an id it or a copy of it was stored under. */
  private copiedAs = new WeakMap<File, string>();
  /** Picked files the person was told are lost. */
  private told = new WeakSet<File>();
  /** The one wait each unreadable file gets from a flush. */
  private waited = new WeakMap<File, Promise<void>>();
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
  /** Told the name of a photo that was left out of a draft because it cannot be read any more. `lost`: is that still so? */
  onGone?: (name: string, lost: () => boolean) => void;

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
    if (!j) this.jobs.set(id, (j = { id, draft, ui, status, dirty: true, snapDue: false, since: Date.now(), onlyIfThere, spare, at }));
    else {
      Object.assign(j, { draft, ui, status, snapDue: false, at });
      if (!j.dirty) [j.dirty, j.since] = [true, Date.now()];
    }
    // Photos are copied now, not at the debounce, so a draft whose photos are on the device is never far behind. Typing changes no photo: skip the scan.
    if (j.scanned !== files) {
      j.scanned = files;
      for (const f of files) {
        nameFor(f, id);
        if (isStored(f) || this.copies.has(f) || this.queued.has(f)) continue;
        this.queued.add(f);
        // A file that cannot be read is noted at once: the copy left in localStorage does not wait for the write.
        void this.run(() => this.copy(f, id).catch(() => this.look([f], new Set(), id)))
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
    this.jobs.set(id, { id, draft, status: 'draft', dirty: false, snapDue: true, since: 0, at, wrote: at, once: true });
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
    this.unwatch(this.jobs.get(id));
    this.jobs.delete(id);
    this.unleave(id);
  }
  /** A new draft there was no room for: it is not tried again, and what was copied for it goes. */
  refuse(id: string) {
    this.forget(id);
    return this.run(() => db.deleteDrafts([id])).catch(() => undefined);
  }
  /** Is anything waiting to be written? */
  get pending() {
    return [...this.jobs.values()].some((j) => j.dirty);
  }

  /** Is this draft still waiting to be written? */
  waiting(id: string) {
    return !!this.jobs.get(id)?.dirty;
  }

  /** Writes everything that is waiting, now. True when nothing is left unsaved. `patient`: a file about to be left out is given a moment first. */
  async flush(patient = true): Promise<boolean> {
    clearTimeout(this.timer);
    // A file the last write left out can be read after all (a slow cloud photo): it is written now.
    await this.takeBack();
    await this.drainAll();
    // Not in the lane: other writes go on meanwhile.
    if (patient && (await this.giveTime())) {
      await this.takeBack();
      if (this.pending) await this.drainAll();
    }
    if (this.pending) return false;
    // A fresh snapshot of each draft that has changed, so Home shows what the person just left.
    await Promise.all([...this.jobs.values()].filter((j) => j.snapDue).map((j) => this.run(() => this.snap(j))));
    return true;
  }
  /** Fire and forget: the page may be about to go away (hidden, paused, picker opening). */
  flushSoon() {
    for (const j of this.jobs.values()) if (j.at !== j.wrote) this.leave(j);
    if (this.jobs.size) void this.flush(false);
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
      // A photo known to be gone does not hold the words back.
      const gone = new Set(filesOf(j.draft).filter((f) => this.unread.has(f) && !isStored(f)));
      const files = filesOf(j.draft).filter((f) => !gone.has(f));
      if (!files.every((f) => photoIdOf(f) && isStored(f))) return;
      if (putLast({ rec: this.record({ ...j, draft: without(j.draft, gone) }, files), need: files.map((f) => photoIdOf(f)!), fresh: !j.onlyIfThere && !db.wasStored(j.id), waits })) this.left.set(j.id, j.at);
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
      const rec = photoOf(f, draftId);
      // A deleted file can also pass for an empty one, and the database would take that.
      p = (f.size ? db.putPhoto(rec) : Promise.reject(new db.DbError('unavailable'))).then(() => {
        this.unread.delete(f);
        // Stored after all: should it be lost later, that is said again.
        this.told.delete(originOf(f));
        this.copiedAs.set(originOf(f), rec.id);
        markStored(f);
      });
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
  /** A timer pass may be running (it writes each draft once): go round again until nothing is dirty or a write failed. */
  private async drainAll() {
    for (let i = 0; i < 6; i++) {
      await this.drain();
      if (!this.pending || this.state.status === 'error') break;
    }
  }

  /** Can any file the last write of `j` left out be read now? */
  private async canRead(j: Job) {
    return (await Promise.all((j.without?.files ?? []).map(readable))).includes(true);
  }
  /** Marks for writing every draft that can have a left-out file back. */
  private async takeBack() {
    for (const j of this.jobs.values()) {
      if (j.dirty || !(await this.canRead(j))) continue;
      // Only over what this page wrote, as in `peek`: a draft deleted meanwhile, or written by another tab, is left as it is.
      if ((await db.getDraft(j.id).catch(() => undefined))?.updated === j.wrote && !j.dirty && this.jobs.get(j.id) === j) j.dirty = true;
    }
  }
  /** Tries the left-out files for a moment, each File only once, ever. True when there was one. */
  private async giveTime() {
    const files = [...this.jobs.values()].flatMap((j) => j.without?.files ?? []);
    await Promise.all(
      files.map((f) => {
        let p = this.waited.get(f);
        if (!p) {
          p = (async () => {
            for (const ms of TRIES) {
              await new Promise((r) => setTimeout(r, ms));
              if (await readable(f)) return;
            }
          })();
          this.waited.set(f, p);
        }
        return p;
      }),
    );
    return files.length > 0;
  }

  /** After a write: sets the later looks at what it left out. A write of the same state (a retry, a flush) does not start them again. */
  private watch(j: Job) {
    if (j.watch && j.without && j.watch.at === j.wrote) return;
    this.unwatch(j);
    if (j.without) j.watch = { at: j.wrote!, timers: LOOKS.map((ms) => window.setTimeout(() => void this.peek(j).catch(() => undefined), ms)) };
  }
  private unwatch(j?: Job) {
    j?.watch?.timers.forEach(clearTimeout);
    if (j) j.watch = undefined;
  }
  /** One later look. Nothing is written, and nothing is said about saving, unless a file can be read again. */
  private async peek(j: Job) {
    // An edit that is waiting, or a failed write, brings its own next try.
    const free = () => this.jobs.get(j.id) === j && !j.dirty && this.state.status !== 'error';
    if (!free() || !(await this.canRead(j))) return;
    await this.run(async () => {
      // Only over what this page wrote: a draft deleted meanwhile, or written by another tab, is left as it is.
      if ((await db.getDraft(j.id))?.updated !== j.wrote || !free()) return;
      j.dirty = true;
      await this.write(j);
    });
  }

  /**
   * A copy or a write has failed: looks at the files themselves. One that cannot be read and has no copy in the database
   * (its own, or one made for another draft of the same picked file) goes into `gone`. A full disk or a refused database
   * leaves every file readable. True when another try may go differently.
   */
  private async look(files: File[], gone: Set<File>, draftId: string): Promise<boolean> {
    let news = false;
    for (const f of files) {
      if (gone.has(f) || (await readable(f))) continue;
      const id = photoIdOf(f)!;
      const [own, other] = await db.getPhotos([id, this.copiedAs.get(originOf(f)) ?? id]);
      const twin = !own && other && (await readable(other.blob)) ? other : undefined;
      if (own || twin) {
        // The database has a copy: the record keeps the photo.
        if (twin) await db.putPhoto({ ...twin, id, draftId });
        if (twin || !isStored(f)) (markStored(f), (news = true));
      } else {
        dropStored([id]);
        this.unread.add(f);
        gone.add(f);
        news = true;
      }
    }
    return news;
  }

  private tell(f: File) {
    if (this.told.has(originOf(f))) return;
    this.told.add(originOf(f));
    this.onGone?.(f.name, () => this.told.has(originOf(f)));
  }

  /** One draft: its photos (already there, or copied now), then the record. */
  private async write(j: Job): Promise<boolean> {
    const { draft, ui, status, at } = j;
    j.dirty = false;
    this.emit({ status: 'saving' });
    try {
      const files = filesOf(draft);
      files.forEach((f) => nameFor(f, j.id));
      /** Left out of this write only: the next one tries them again. */
      const gone = new Set<File>();
      let shown = draft;
      let there: false | string[];
      let again = true;
      for (;;) {
        try {
          const kept = files.filter((f) => !gone.has(f));
          for (const f of kept) {
            const real = !isStored(f);
            await this.copy(f, j.id);
            if (real) await idle();
          }
          shown = without(draft, gone);
          const rec = this.record({ id: j.id, draft: shown, ui, status, at }, kept);
          await this.makeRoom(j.id, rec.bytes, j.spare);
          if (!this.jobs.has(j.id)) return true; // deleted while it waited
          there = await db.putDraft(rec, j.onlyIfThere, kept.map((f) => photoOf(f, j.id)));
          break;
        } catch (e) {
          // A file that cannot be read is worth another try without it. A borrowed copy that finds no room says so itself.
          // With nothing new to see, one more try (a file refused at the copy may read again by the time it is looked at), then it fails.
          if (!(await this.look(files, gone, j.id))) {
            if (!again || (e as db.DbError).reason === 'quota') throw e;
            again = false;
          }
        }
      }
      j.without = gone.size ? { files: [...gone], draft: shown } : undefined;
      if (there) gone.forEach((f) => this.tell(f));
      if (there) j.wrote = at;
      this.unleave(j.id, there ? at : Infinity);
      if (!there) return this.unwatch(j), this.jobs.delete(j.id), true;
      // Not for a job forgotten while it was written.
      if (this.jobs.get(j.id) === j) this.watch(j);
      // The copies this write dropped are not "stored" any more: a photo that comes back (Undo, Redo) is copied again.
      dropStored(there);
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
      // The card shows what is stored: a photo left out is not on it.
      const made = snapshot(j.without?.draft ?? j.draft);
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
