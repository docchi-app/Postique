/*
 * The buttons of a post begun with "Start with your photos": Arrange again, Another design, Check again
 * (docs/team/features/start-with-photos-logic.md, sections 3 to 5). A post without a `pick` gets none of it.
 */
import { useEffect, useRef, useState } from 'react';
import { arrangeAgain, chooseDesigns, type Choice, type Choosing } from '../engine/design/choose';
import { freeOf } from '../engine/design/again';
import { lineOf, type Line } from '../engine/design/line';
import { forAny, seqFor } from '../engine/design/rank';
import { slotMap } from '../engine/seq';
import { countedSpots } from './seqEdit';
import type { Img } from '../engine/types';
import { OFFERED } from '../templates/designs';
import * as db from '../drafts/db';
import { newId } from '../drafts/store';
import { saver } from '../drafts/queue';
import { filesOf, photoIdOf } from '../drafts/codec';
import { draftsChanged } from '../drafts/bus';
import type { Draft } from './Editor';
import { sameEdits, samePlaces } from './draftEdits';
import { goesAlong, groundAlong, leftAlong, openChoice, photosFor, photosOf, replaceChoice } from './fromPhotos';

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

/** Rows 1 and 2 are about the pick, so they stay true whatever design it is in. */
const lineFor = (c: Choice, job: Choosing, before?: Draft['line']): Draft['line'] =>
  before && before.row <= 2 ? { ...before } : (lineOf({ ...c, lost: job.lost, nulls: 0, over: 0, took: job.took }) ?? undefined);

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
    if (document.visibilityState !== 'hidden') used += Math.min(t - last, 4 * BEAT_MS);
    last = t;
    if (used >= ms) { clearInterval(beat); over(); }
  }, BEAT_MS);
  return () => clearInterval(beat);
}

/** A photo as the person made it. Its picture and what is known about it may be swapped by the app: that is no edit. */
const madeOf = (i: Img | null) => (i ? [i.src ?? i.el, i.pan, i.bias, i.cut, i.covers] : [null]);
/** Did the person leave the post as it was? */
const unchanged = (a: Draft, b: Draft) => sameEdits({ ...a, raw: b.raw }, b) && samePlaces(a, b) && a.raw.every((x, k) => madeOf(x).every((v, n) => v === madeOf(b.raw[k])[n]));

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

/**
 * Keeps the post as it is as a draft of its own; the open record then goes on as the new one. Its photos are new File objects: stored photos
 * belong to one draft and are deleted with it, so two drafts must never share a File. Null: not saved, and nothing may be replaced.
 * `undo` takes back this copy and nothing else.
 */
async function keepCopy(d: Draft, off: () => boolean, onOff: (undo: () => void) => void): Promise<{ undo(): Promise<void> } | 'full' | null> {
  // The open record as it is now: its state goes with the copy, so a post already saved to the phone gets no reminder as unfinished.
  await saver.flush();
  if (off()) return null;
  const recs = await db.listDrafts();
  // Given up on meanwhile: nothing is written for a press that was already answered.
  if (off()) return null;
  const mine = new Set(filesOf(d).map(photoIdOf));
  const open = recs.find((r) => r.photoIds.some((p) => mine.has(p)));
  if (db.isFull(db.usageOf(recs), open?.bytes)) return 'full';
  const own = new Map<File, File>();
  const file = (f: File) => own.get(f) ?? (own.set(f, new File([f], f.name, { type: f.type, lastModified: f.lastModified })), own.get(f)!);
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
    saver.save(id, copy, open?.ui, open?.status ?? 'draft');
    // At once when the press is given up, so nothing of the copy waits to be written; and again below, for what was being written just then.
    onOff(() => void undo().catch(() => undefined));
    await saver.flush();
    kept = !off() && !!(await db.getDraft(id));
  } finally {
    saver.forget(id);
    // Photos of a copy that was not finished would only take room.
    if (!kept) await undo().catch(() => undefined);
  }
  return kept ? { undo } : null;
}

export function useAgain(d: Draft, set: (fn: (d: Draft) => Draft) => void, typed: (d: Draft) => Record<string, string> | null, fresh: () => void, told: Told) {
  const [busy, setBusy] = useState<AgainJob | null>(null);
  /** The number of the press that is being worked on, 0 for none. */
  const working = useRef(0);
  const presses = useRef(0);
  const now = useRef(d);
  now.current = d;
  const stop = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  const ring = useRef<Ring | null>(null);
  const [none, setNone] = useState<Draft | null>(null);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; stop.current?.(); dropRing(ring.current); ring.current = null; };
  }, []);

  const on = !!d.pick?.length && !!d.seq;
  const m = d.pick?.length ?? 0;
  const photos = on ? photosOf(d) : [];
  const free = on && photos.length ? freeOf(d.tpl, d.seq!, photos.length, d.held ?? [], nowOf(d, photos)) : null;
  const again: 'on' | 'placed' | 'none' | 'hidden' = m < 2 || !free ? 'hidden' : !free.slots.length || !free.photos.length ? 'placed' : none && samePlaces(none, d) ? 'none' : 'on';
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
    const keep = at.line && at.line.row <= 3 ? { ...at.line } : undefined;
    const line: Line | null | undefined = first ? mem.line && ({ ...mem.line } as Line) : ((keep as Line) ?? lineOf({ order, unused, was: [], left: [], doubt: [0, 0, 0], moved: 0, lost: [], nulls: 0, over: 0, took: { late: 0 }, again: true }));
    const next = got === 'first' ? { ...mem, k: 1, shown: [order] } : { ...mem, k: got.k, shown: [...mem.shown, order] };
    set((x) => replaceChoice(x, ph, { design: x.tpl, seq: x.seq!, order, unused }, { line: line ?? undefined, again: next }));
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
    const { photos: ph, left } = have;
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
    // The photo behind the post goes along (`groundAlong`): placing it alone is no reason to keep a copy.
    if (!at.held?.some((h) => h < countedSpots(at)) && !words) {
      set((x) => leftAlong(x, replaceChoice(x, ph, c, memory), left));
      return told.design(c, i === r.list.length - 1);
    }
    const copy = await keepCopy(at, off, (undo) => (stop.current = undo));
    if (copy === 'full') return ok() ? told.full() : no();
    if (!copy) throw new Error('The first draft was not saved');
    // Edited meanwhile, or left: the open post goes on with its edit, and the copy without it goes. Opening the new design here would lose the edit.
    if (!ok()) {
      no();
      return copy.undo();
    }
    const made = leftAlong(at, groundAlong(at, { ...openChoice(ph, c, memory), ...goesAlong(at) }), left);
    fresh();
    set(() => ({ ...made, text: { ...made.text, ...Object.fromEntries(Object.entries(words ?? {}).filter(([k]) => k in made.text)) } }));
    told.copied(c);
  });

  const check = () => run('check', async (at, ok, no) => {
    const ph = photosOf(at);
    const job = chooseDesigns(ph, [at.tpl]);
    stop.current = job.cancel;
    const c = await job.first;
    // Still no answer about the faces: the post and its line stay, and the press says so.
    if (!ok() || !c || c.order.length !== countedSpots(at) || job.took.late) return no();
    dropRing(ring.current);
    ring.current = null;
    set((x) => replaceChoice(x, ph, c, { line: lineFor(c, job), again: undefined }));
  });

  return { on, busy, again, another, arrange, other, check };
}
