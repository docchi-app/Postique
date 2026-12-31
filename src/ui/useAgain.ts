/*
 * The buttons of a post begun with "Start with your photos": Arrange again, Another design, Check again
 * (docs/team/features/start-with-photos-logic.md, sections 3 to 5). A post without a `pick` gets none of it.
 */
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { arrangeAgain, chooseDesigns, type Choice, type Choosing } from '../engine/design/choose';
import { freeOf } from '../engine/design/again';
import { lineAgain, lineOf, stays, type Line } from '../engine/design/line';
import { forAny, seqFor } from '../engine/design/rank';
import { slotMap } from '../engine/seq';
import { countedSpots } from './seqEdit';
import type { Img } from '../engine/types';
import { OFFERED } from '../templates/designs';
import * as db from '../drafts/db';
import { newId } from '../drafts/store';
import { saver } from '../drafts/queue';
import { copyFile, filesOf, photoIdOf, photoIdsIn } from '../drafts/codec';
import { draftsChanged } from '../drafts/bus';
import type { Draft } from './Editor';
import { sameEdits, samePlaces } from './draftEdits';
import { allCame, goesAlong, groundAlong, leftAlong, openChoice, photosFor, photosOf, replaceChoice, worded, wordsAlong } from './fromPhotos';
import { sameEdit } from '../engine/placed';

type Told = { moved(): void; first(): void; design(c: Choice, wrapped: boolean): void; copied(c: Choice): void; failed(): void; full(): void };
export type AgainJob = 'again' | 'another' | 'check';

/** The photo in each slot, as numbers into `photos`. An empty slot counts as holding a waiting photo, or else the one its place would get. */
function nowOf(d: Draft, photos: Img[]): number[] {
  const at = new Map(photos.map((p, i) => [p.src, i]));
  const now = d.raw.slice(0, countedSpots(d)).map((im) => (im?.src ? (at.get(im.src) ?? -1) : -1));
  const wait = photos.map((_, i) => i).filter((i) => !now.includes(i));
  slotMap(d.tpl, d.seq!).reading.forEach((s, v) => { if (now[s] < 0) now[s] = wait.shift() ?? v % photos.length; });
  return now;
}

/** Rows 1 and 2 are about the pick, so they stay true whatever design it is in; whether faces were checked is this job's answer. */
const lineFor = (c: Choice, job: Choosing, before?: Draft['line']): Draft['line'] =>
  before && before.row <= 2 ? stays(before as Line, c.unused.length, job.took.late) : (lineOf({ ...c, lost: job.lost, nulls: 0, over: 0, took: job.took }) ?? undefined);

/** How long a press may stay unanswered, in time the page is on screen: after it the button says so and works again. */
const END_MS = 7500;
const BEAT_MS = 250;
/** The designs of a pick that are still not there after this are asked for anew. */
const LOST_MS = 30_000;

/** Calls `over` after `ms` on screen. A page in the background or standing still does not use the time up. Returns the cancel. */
function deadline(ms: number, over: () => void): () => void {
  let last = performance.now(), used = 0;
  const beat = window.setInterval(() => {
    const t = performance.now();
    if (document.visibilityState !== 'hidden') used += Math.min(t - last, 8 * BEAT_MS);
    last = t;
    if (used >= ms) { clearInterval(beat); over(); }
  }, BEAT_MS);
  return () => clearInterval(beat);
}

/** A photo as the person made it. Its picture and what is known about it may be swapped by the app: that is no edit. */
const madeOf = (i: Img | null) => (i ? [i.src ?? i.el, i.pan, i.bias, i.cut, i.covers] : [null]);
/** Did the person leave the post as it was? */
const unchanged = (a: Draft, b: Draft) => sameEdits({ ...a, raw: b.raw }, b) && samePlaces(a, b) && a.raw.every((x, k) => madeOf(x).every((v, n) => v === madeOf(b.raw[k])[n]));

/**
 * `made`, unless the post was edited between `ok()` and this change being applied (an edit not yet redrawn): `made` was worked out without it, and a
 * photo placed by hand in that moment would leave another one nowhere.
 */
const untouched = (at: Draft, x: Draft, made: Draft) => (unchanged(at, x) ? made : x);

/**
 * The words on `d` all came from a design before and a draft other than the open one still holds each of them: changing the design where the post is
 * loses nothing. Words moved or resized are the person's own.
 */
async function keptElsewhere(d: Draft, words: Record<string, string>) {
  if (!allCame(d, words) || !sameEdit(d.edit, undefined)) return false;
  await saver.flush();
  const mine = new Set(filesOf(d).map(photoIdOf));
  const texts = (await db.listDrafts()).filter((r) => !r.photoIds.some((p) => mine.has(p))).map((r) => {
    try {
      return (JSON.parse(r.json) as { text?: Record<string, string> }).text;
    } catch {
      return undefined;
    }
  });
  return Object.entries(words).every(([k, v]) => texts.some((t) => t?.[k] === v));
}

/** A job whose answer is kept: a press that gave up on it leaves it running, and the next one finds it. */
type Kept<T> = { got: Promise<T>; cancel(): void; since: number; done: boolean };
function keeping<T>(job: Choosing, answer: Promise<T>, failed: () => void): Kept<T> {
  const k: Kept<T> = { got: answer, cancel: job.cancel, since: performance.now(), done: false };
  answer.then(() => (k.done = true), failed);
  return k;
}
const lost = (k: Kept<unknown>) => !k.done && performance.now() - k.since > LOST_MS;
/** The designs for one pick, the one that was on screen first. `files`: the photos the numbers of `list` count. */
type Ring = { pick: File[]; files: File[]; job: Choosing; all: Kept<Choice[]>; list?: Choice[]; later: Map<string, Kept<Choice | null>> };
const dropRing = (r: Ring | null) => { r?.all.cancel(); r?.later.forEach((k) => k.cancel()); };

/** A copy of the open post: its record, the open one's (`from`), the copy's photo ids beside those they are copies of, and what takes it back. */
type Twin = { id: string; from?: string; photos: [string, string][]; undo(): Promise<void> };

/** Editors on screen now. */
let editors = 0;

/**
 * For a post left as it was when the copy was made (Undo): the copy goes, so the post is not in Drafts twice. Only when both are stored alike
 * in all but the photos' ids and every photo is there: any doubt keeps both. The open post is never removed.
 */
async function dropTwin(t: Twin) {
  if (!t.from || !(await saver.flush())) return;
  const [open, copy] = await Promise.all([db.getDraft(t.from), db.getDraft(t.id)]);
  if (!open || !copy || open.v !== copy.v || open.tplId !== copy.tplId) return;
  const json = t.photos.reduce((j, [mine, theirs]) => j.split(`"${mine}"`).join(`"${theirs}"`), copy.json);
  if (json !== open.json || (await db.getPhotos(photoIdsIn(open.json))).some((p) => !p)) return;
  // An editor is up again: the copy may be what it shows.
  if (editors) return;
  // A post saved to the phone keeps that mark.
  if (copy.status === 'saved' && open.status !== 'saved') await db.putDraft({ ...open, status: 'saved' }, true);
  await t.undo();
}

/**
 * Keeps the post as it is as a draft of its own; the open record then goes on as the new one. Its photos are new File objects: stored photos
 * belong to one draft and are deleted with it, so two drafts must never share a File. Null: not saved, and nothing may be replaced.
 * `off()`: the copy is not wanted any more. `onUndo` gets what takes back this copy and nothing else, before anything is written.
 */
async function keepCopy(d: Draft, off: () => boolean, onUndo: (undo: () => Promise<void>) => void): Promise<Twin | 'full' | null> {
  // The open record as it is now: its state goes with the copy, so a post already saved to the phone gets no reminder as unfinished.
  await saver.flush();
  if (off()) return null;
  const recs = await db.listDrafts();
  // Given up on meanwhile: nothing is written.
  if (off()) return null;
  const mine = new Set(filesOf(d).map(photoIdOf));
  const open = recs.find((r) => r.photoIds.some((p) => mine.has(p)));
  // As in App: "Saved" drafts give way by themselves (the save queue sees to it), unfinished ones never do. The open one stays, whatever it is.
  if (db.isFull(db.usageOf(recs.filter((r) => r.status !== 'saved' || r === open)), open?.bytes)) return 'full';
  const own = new Map<File, File>();
  const file = (f: File) => own.get(f) ?? (own.set(f, copyFile(f)), own.get(f)!);
  const img = (im: Img): Img => (im.src ? { ...im, src: file(im.src) } : im);
  const copy: Draft = { ...d, raw: d.raw.map((im) => im && img(im)), spare: d.spare?.map((x) => ({ ...x, img: img(x.img) })), pick: d.pick?.map(file) };
  const id = newId();
  const undo = async () => {
    saver.forget(id);
    await db.deleteDrafts([id]);
    draftsChanged();
  };
  let kept = false;
  try {
    saver.save(id, copy, open?.ui, open?.status ?? 'draft', false, open?.id);
    onUndo(undo);
    await saver.flush();
    kept = !off() && !!(await db.getDraft(id));
  } finally {
    saver.forget(id);
    // Photos of a copy that was not finished would only take room.
    if (!kept) await undo().catch(() => undefined);
  }
  const photos = [...own].map(([f, c]) => [photoIdOf(c), photoIdOf(f)]).filter((x): x is [string, string] => !!x[0] && !!x[1]);
  return kept ? { id, from: open?.id, photos, undo } : null;
}

/** A copy being written, or written and not used yet: it outlives its press, and the next one finds it. `at`: the post it is a copy of. */
type Copying = Kept<Awaited<ReturnType<typeof keepCopy>>> & { at: Draft };
function copying(at: Draft, gone: () => boolean): Copying {
  let off = false, undo: (() => Promise<void>) | undefined;
  // At once, so nothing of the copy waits to be written; keepCopy does it again for what was being written just then.
  const cancel = () => { off = true; void undo?.().catch(() => undefined); };
  const got = keepCopy(at, () => off || gone(), (u) => (undo = u));
  const k: Copying = { at, got, cancel, since: performance.now(), done: false };
  got.then(() => (k.done = true), () => (k.done = true));
  return k;
}

export function useAgain(d: Draft, set: (fn: (d: Draft) => Draft) => void, typed: (d: Draft) => Record<string, string> | null, told: Told) {
  const [busy, setBusy] = useState<AgainJob | null>(null);
  /** The number of the press that is being worked on, 0 for none. */
  const working = useRef(0);
  const presses = useRef(0);
  const now = useRef(d);
  now.current = d;
  const stop = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  const ring = useRef<Ring | null>(null);
  const copy = useRef<Copying | null>(null);
  /** The posts as presses left them: one of these again holds nothing that needs a copy of its own. */
  const put = useRef<Draft[]>([]);
  const left = (made: Draft) => ((put.current = [...put.current.slice(-39), made]), made);
  const dropCopy = () => { copy.current?.cancel(); copy.current = null; };
  /** The post as this editor opened it: nothing has been done to it yet, so its `came` words are still as a press left them. */
  const opened = useRef(d);
  /** The copies that presses made and used, each with the post it was made of. */
  const twins = useRef<(Twin & { at: Draft })[]>([]);
  // An edit: the copy is of a post that is no more.
  useEffect(() => { if (copy.current && !unchanged(copy.current.at, d)) dropCopy(); }, [d]);
  const [none, setNone] = useState<Draft | null>(null);
  useEffect(() => {
    alive.current = true;
    editors++;
    return () => {
      alive.current = false;
      editors--;
      stop.current?.(); dropCopy(); dropRing(ring.current); ring.current = null;
      // Left: a copy of the post just as it is left has nothing more to keep.
      const same = twins.current.filter((t) => unchanged(t.at, now.current));
      twins.current = [];
      same.reduce((p, t) => p.then(() => dropTwin(t)), Promise.resolve()).catch(() => undefined);
    };
  }, []);

  const on = !!d.pick?.length && !!d.seq;
  const m = d.pick?.length ?? 0;
  const photos = on ? photosOf(d) : [];
  const free = on && photos.length ? freeOf(d.tpl, d.seq!, photos.length, d.held ?? [], nowOf(d, photos)) : null;
  // With a photo spot left empty (a photo was removed) another order would fill it with a photo that is in the post already.
  const empty = on && d.raw.slice(0, countedSpots(d)).includes(null);
  const again: 'on' | 'placed' | 'empty' | 'none' | 'hidden' =
    m < 2 || !free ? 'hidden' : !free.slots.length || !free.photos.length ? 'placed' : empty ? 'empty' : none && samePlaces(none, d) ? 'none' : 'on';
  const another = on && forAny(OFFERED).some((t) => t.id !== d.tpl.id && !!seqFor(t, m));

  /**
   * One job at a time, and every press is answered: the new design, or a message, within END_MS. `ok()`: this press is still waited for and the
   * person has not changed the post, so its answer may be used. When it may not, `no()` says so; after leaving, or once answered, it says nothing.
   */
  const run = async (kind: AgainJob, work: (at: Draft, ok: () => boolean, no: () => void, off: () => boolean) => Promise<unknown>) => {
    if (working.current) return;
    const n = (working.current = ++presses.current);
    setBusy(kind);
    const at = now.current;
    const off = () => !alive.current || working.current !== n;
    const ok = () => !off() && unchanged(at, now.current);
    const no = () => { if (!off()) told.failed(); };
    const end = () => {
      if (working.current !== n) return;
      working.current = 0;
      stop.current = null;
      if (alive.current) setBusy(null);
    };
    const over = deadline(END_MS, () => {
      no();
      const quit = stop.current;
      end();
      quit?.();
    });
    try {
      await work(at, ok, no, off);
    } catch {
      no();
    } finally {
      over();
      end();
    }
  };

  /** Puts `made` on the post it was worked out for (`untouched`), at once, so that it is known whether it did: false, and the press says it did not work. */
  const apply = (at: Draft, made: (x: Draft) => Draft) => {
    let applied = false;
    flushSync(() => set((x) => {
      const to = untouched(at, x, made(x));
      applied = to !== x;
      return to;
    }));
    return applied;
  };

  const arrange = () => again === 'on' && run('again', async (at, ok, no) => {
    const ph = photosOf(at);
    const cur = nowOf(at, ph);
    let mem = at.again ?? { k: 1, shown: [cur], line: at.line };
    const ask = async () => {
      const p = arrangeAgain(at.tpl, at.seq!, ph, at.held ?? [], cur, mem.shown, mem.k);
      stop.current = p.cancel;
      return p.done;
    };
    let got = await ask();
    // After Undo the first can already be on screen: begin anew instead of a press that shows nothing.
    if (got === 'first' && String(mem.shown[0]) === String(cur)) {
      mem = { ...mem, k: 1, shown: [cur] };
      got = await ask();
    }
    if (!got || !ok()) return no();
    if (got === 'none' || (got === 'first' && String(mem.shown[0]) === String(cur))) return setNone(at);
    const first = got === 'first';
    const order = got === 'first' ? mem.shown[0] : got.order;
    const unused = got === 'first' ? ph.map((_, i) => i).filter((i) => !order.includes(i)) : got.unused;
    // Rows 1 and 2 stay. Faces still not checked stay so (row 3, or `late`), and what did not fit is counted anew beside them.
    const line = lineAgain({ first, own: mem.line as Line | undefined, before: at.line as Line | undefined, order, unused });
    const next = got === 'first' ? { ...mem, k: 1, shown: [order] } : { ...mem, k: got.k, shown: [...mem.shown, order] };
    // "Photos moved around" only if they were: its Undo would otherwise take back the person's edit.
    if (!apply(at, (x) => replaceChoice(x, ph, { design: x.tpl, seq: x.seq!, order, unused }, { line, again: next }))) return no();
    if (first) told.first(); else told.moved();
  });

  const other = () => another && run('another', async (at, ok, no, off) => {
    let r = ring.current;
    let have = r && photosFor(r.files, at);
    if (!r || !have || lost(r.all) || String(r.pick.length) !== String(at.pick!.length) || r.pick.some((f, i) => f !== at.pick![i])) {
      dropRing(r);
      const ph = photosOf(at);
      const job = chooseDesigns(ph);
      const made: Ring = (r = ring.current = { pick: at.pick!, files: ph.map((p) => p.src!), job, later: new Map(), all: keeping(job, job.list, () => { if (ring.current === made) ring.current = null; }) });
      have = { photos: ph, left: [] };
    }
    if (!r.list) {
      const all = await r.all.got;
      if (!ok()) return no();
      const here = all.filter((c) => c.design.id === at.tpl.id);
      r.list ??= [...here, ...all.filter((c) => !here.includes(c))];
    }
    const i = r.list.findIndex((c) => c.design.id === at.tpl.id);
    const to = (i + 1) % r.list.length;
    let c = r.list[to];
    if (!c || c.design.id === at.tpl.id) return no();
    const { photos: ph, left: behind } = have;
    // The list arranges its best ten; the photos of a later design are arranged when it is reached, so nobody waits for the ones never seen.
    if (c.was.length && !c.moved) {
      const { later } = r;
      const id = c.design.id;
      let k = later.get(id);
      if (!k || lost(k)) {
        k?.cancel();
        const job = chooseDesigns(ph, [c.design]);
        later.set(id, (k = keeping(job, job.first, () => later.delete(id))));
      }
      c = (await k.got) ?? c;
      if (!ok()) return no();
      r.list[to] = c;
    }
    const memory = { line: lineFor(c, r.job, at.line), again: undefined };
    const words = typed(at);
    const along = wordsAlong(at, words);
    // The photo behind the post goes along (`groundAlong`): placing it alone is no reason to keep a copy.
    // Nor are words that only came along from a design before, while nothing has changed since a press put this post here. After the post is
    // closed and opened again, the draft says which words came along (`came`).
    const held = !!at.held?.some((h) => h < countedSpots(at));
    if ((!held && !words) || put.current.some((x) => unchanged(x, at)) || (!held && unchanged(opened.current, at) && (await keptElsewhere(at, words!)))) {
      if (!ok()) return no();
      let made = at;
      if (!apply(at, (x) => (made = worded(leftAlong(x, replaceChoice(x, ph, c, memory), behind), along)))) return no();
      left(made);
      return told.design(c, i === r.list.length - 1);
    }
    let k = copy.current;
    if (!k || !unchanged(k.at, at) || lost(k)) {
      dropCopy();
      k = copy.current = copying(at, () => !alive.current);
    }
    let kept: Awaited<Copying['got']>;
    try {
      kept = await k.got;
    } catch (e) {
      if (copy.current === k) copy.current = null;
      throw e;
    }
    // Given up on: the copy waits for the next press.
    if (off() && alive.current) return;
    // Edited meanwhile, or left: the open post goes on with its edit, and the copy without it goes. Opening the new design here would lose the edit.
    if (!ok()) {
      no();
      return dropCopy();
    }
    copy.current = null;
    if (kept === 'full') return told.full();
    if (!kept) throw new Error('The first draft was not saved');
    const made = worded(leftAlong(at, groundAlong(at, { ...openChoice(ph, c, memory), ...goesAlong(at) }), behind), along);
    // One step like any other: Undo brings the design before back, typed words and all. Edited in the same moment: as above, the copy goes.
    if (!apply(at, () => made)) {
      no();
      return kept.undo().catch(() => undefined);
    }
    twins.current.push({ ...kept, at });
    // This post is in Drafts now as it stands: after Undo, the next press needs no second copy of it.
    left(at);
    left(made);
    told.copied(c);
  });

  // "Check again" arranges as if nothing were held, and a held slot keeps its photo: the one meant for it would be nowhere. So not while one is held.
  const checkable = !d.held?.length;
  const check = () => !now.current.held?.length && run('check', async (at, ok, no) => {
    const ph = photosOf(at);
    const job = chooseDesigns(ph, [at.tpl]);
    stop.current = job.cancel;
    const c = await job.first;
    // Still no answer about the faces: the post and its line stay, and the press says so.
    if (!ok() || !c || c.order.length !== countedSpots(at) || job.took.late) return no();
    dropRing(ring.current);
    ring.current = null;
    if (!apply(at, (x) => replaceChoice(x, ph, c, { line: lineFor(c, job, at.line), again: undefined }))) no();
  });

  return { on, busy, again, another, checkable, arrange, other, check };
}
