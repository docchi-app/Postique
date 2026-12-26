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

/**
 * Keeps the post as it is as a draft of its own; the open record then goes on as the new one. Its photos are new File objects: stored photos
 * belong to one draft and are deleted with it, so two drafts must never share a File. Null: not saved, and nothing may be replaced.
 * `undo` takes back this copy and nothing else.
 */
async function keepCopy(d: Draft): Promise<{ undo(): Promise<void> } | 'full' | null> {
  // The open record as it is now: its state goes with the copy, so a post already saved to the phone gets no reminder as unfinished.
  await saver.flush();
  const recs = await db.listDrafts();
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
    await saver.flush();
    kept = !!(await db.getDraft(id));
  } finally {
    saver.forget(id);
    // Photos of a copy that was not finished would only take room.
    if (!kept) await undo().catch(() => undefined);
  }
  return kept ? { undo } : null;
}

export function useAgain(d: Draft, set: (fn: (d: Draft) => Draft) => void, typed: (d: Draft) => Record<string, string> | null, fresh: () => void, told: Told) {
  const [busy, setBusy] = useState<AgainJob | null>(null);
  const working = useRef(false);
  const now = useRef(d);
  now.current = d;
  const stop = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  /** The designs for one pick, the one that was on screen first. `files`: the photos the numbers of `list` count. */
  const ring = useRef<{ pick: File[]; files: File[]; job: Choosing; list: Choice[] } | null>(null);
  const [none, setNone] = useState<Draft | null>(null);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; stop.current?.(); };
  }, []);

  const on = !!d.pick?.length && !!d.seq;
  const m = d.pick?.length ?? 0;
  const photos = on ? photosOf(d) : [];
  const free = on && photos.length ? freeOf(d.tpl, d.seq!, photos.length, d.held ?? [], nowOf(d, photos)) : null;
  const again: 'on' | 'placed' | 'none' | 'hidden' = m < 2 || !free ? 'hidden' : !free.slots.length || !free.photos.length ? 'placed' : none && samePlaces(none, d) ? 'none' : 'on';
  const another = on && forAny(OFFERED).some((t) => t.id !== d.tpl.id && !!seqFor(t, m));

  /** One job at a time. `ok()`: the draft is still the one the job was asked for. */
  const run = async (kind: AgainJob, work: (at: Draft, ok: () => boolean) => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(kind);
    const at = now.current;
    const ok = () => alive.current && sameEdits(at, now.current) && samePlaces(at, now.current);
    try {
      await work(at, ok);
    } catch {
      if (ok()) told.failed();
    } finally {
      working.current = false;
      stop.current = null;
      if (alive.current) setBusy(null);
    }
  };

  const arrange = () => again === 'on' && run('again', async (at, ok) => {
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
    if (!got || !ok()) return;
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

  const other = () => another && run('another', async (at, ok) => {
    let r = ring.current;
    let have = r && photosFor(r.files, at);
    if (!r || !have || String(r.pick.length) !== String(at.pick!.length) || r.pick.some((f, i) => f !== at.pick![i])) {
      const ph = photosOf(at);
      const job = chooseDesigns(ph);
      stop.current = job.cancel;
      const all = await job.list;
      if (!ok()) return;
      const here = all.filter((c) => c.design.id === at.tpl.id);
      r = ring.current = { pick: at.pick!, files: ph.map((p) => p.src!), job, list: [...here, ...all.filter((c) => !here.includes(c))] };
      have = { photos: ph, left: [] };
    }
    const i = r.list.findIndex((c) => c.design.id === at.tpl.id);
    const to = (i + 1) % r.list.length;
    let c = r.list[to];
    if (!c || c.design.id === at.tpl.id) return told.failed();
    const { photos: ph, left } = have;
    // The list arranges its best ten; the photos of a later design are arranged when it is reached, so nobody waits for the ones never seen.
    if (c.was.length && !c.moved) {
      const job = chooseDesigns(ph, [c.design]);
      stop.current = job.cancel;
      c = (await job.first) ?? c;
      if (!ok()) return;
      r.list[to] = c;
    }
    const memory = { line: lineFor(c, r.job, at.line), again: undefined };
    const words = typed(at);
    // The photo behind the post goes along (`groundAlong`): placing it alone is no reason to keep a copy.
    if (!at.held?.some((h) => h < countedSpots(at)) && !words) {
      set((x) => leftAlong(x, replaceChoice(x, ph, c, memory), left));
      return told.design(c, i === r.list.length - 1);
    }
    const copy = await keepCopy(at);
    if (copy === 'full') return ok() ? told.full() : undefined;
    if (!copy) throw new Error('The first draft was not saved');
    // Edited meanwhile, or left: the open post goes on with its edit, and the copy without it goes. Opening the new design here would lose the edit.
    if (!ok()) return copy.undo();
    const made = leftAlong(at, groundAlong(at, { ...openChoice(ph, c, memory), ...goesAlong(at) }), left);
    fresh();
    set(() => ({ ...made, text: { ...made.text, ...Object.fromEntries(Object.entries(words ?? {}).filter(([k]) => k in made.text)) } }));
    told.copied(c);
  });

  const check = () => run('check', async (at, ok) => {
    const ph = photosOf(at);
    const job = chooseDesigns(ph, [at.tpl]);
    stop.current = job.cancel;
    const c = await job.first;
    if (!ok()) return;
    if (!c || c.order.length !== countedSpots(at)) return told.failed();
    // Still no answer: the line stays.
    if (job.took.late) return;
    ring.current = null;
    set((x) => replaceChoice(x, ph, c, { line: lineFor(c, job), again: undefined }));
  });

  return { on, busy, again, another, arrange, other, check };
}
