/*
 * A person's photos in, the designs that suit them out, best first. Faces and ranking are worked out in workers; a small part of the
 * reading (two tiny canvases a photo) is done on the page, one photo at a time. Nothing in the live app calls this yet.
 */
import { DESIGNS } from '../../templates/designs';
import type { Img, SeqSlide, Template } from '../types';
import type { Shot } from './arrange';
import { warmFinder } from '../focus';
import { BEST, forAny, rankSteps, type Ranked } from './rank';
import { readPhoto, type Reading } from './read';

/** `order[slot]`: the photo in that slot, a number into the photos given. `unused`: those left for the tray. */
export type Choice = { design: Template; seq: SeqSlide[]; order: number[]; unused: number[] };
type Plain = Omit<Choice, 'design'> & { id: string };
export type Ask = { job: number; ids: string[]; shots: unknown[]; few: number } | { stop: number };
export type Told = { ready: true } | { job: number; first: Plain } | { job: number; list?: Plain[]; error?: string };
export type Choosing = {
  /** The one to show, as soon as it is known; the others are ranked behind it. It never changes afterwards. Null: there is none. */
  first: Promise<Choice | null>;
  /** All that hold the photos, best first, starting with `first`. Empty once cancelled. */
  list: Promise<Choice[]>;
  /** `first`, then the next each time; after the last, the first again. Null: there is none. */
  next(): Promise<Choice | null>;
  cancel(): void;
  /** Milliseconds from the call, for the tests. `late`: photos the finder had not answered about when `first` was given: judged without faces. `again`: times it began again because faces came in. */
  took: { read: number; first: number; rank: number; worker: boolean; late: number; again: number };
};

/** How long the worker may take to load before the page does the work. */
const START_MS = 5000;
let worker: Promise<Worker | null> | null = null;
type Job = { first(c: Plain): void; done(list: Plain[] | null): void };
const jobs = new Map<number, Job>();
let last = 0;

/** Null: no worker here. It is asked for again next time. */
function start(): Promise<Worker | null> {
  return (worker ??= new Promise<Worker | null>((ok) => {
    let w: Worker | null = null;
    const fail = () => {
      w?.terminate();
      worker = null;
      ok(null);
      for (const j of [...jobs.values()]) j.done(null);
    };
    const wait = setTimeout(fail, START_MS);
    try {
      w = new Worker(new URL('./choose.worker.ts', import.meta.url), { type: 'module' });
      w.onerror = () => { clearTimeout(wait); fail(); };
      w.onmessage = ({ data }: MessageEvent<Told>) => {
        if ('ready' in data) { clearTimeout(wait); ok(w); }
        else if ('first' in data) jobs.get(data.job)?.first(data.first);
        else jobs.get(data.job)?.done(data.list ?? null);
      };
    } catch {
      clearTimeout(wait);
      // After `worker` is set, so that it can be cleared.
      setTimeout(fail);
    }
  }));
}

/** How long a ranking worker started ahead of time stays without work. */
const IDLE_MS = 120_000;
let idle = 0;
function restLater() {
  clearTimeout(idle);
  idle = window.setTimeout(() => {
    if (jobs.size) return restLater();
    const w = worker;
    worker = null;
    void w?.then((q) => q?.terminate());
  }, IDLE_MS);
}

/**
 * For the tap that opens the photo picker: starts what needs no photo (the ranking worker with its designs, the face finder), after the tap
 * itself is done. Safe to call again, harmless when the person cancels: all of it goes after two minutes without a photo.
 */
export function prepare(): void {
  setTimeout(() => { void start(); restLater(); });
  setTimeout(warmFinder);
}

const breath = () => new Promise<void>((r) => setTimeout(r));
const readings = new WeakMap<Img, Promise<Reading>>();
let line: Promise<unknown> = Promise.resolve();
/** Reads a photo as soon as it is open, for `loadFiles`: the finder then works while the next ones are opened. The page's own part goes one photo at a time. */
export function readAhead(img: Img): Promise<Reading> {
  let r = readings.get(img);
  if (!r) {
    r = line.then(() => readPhoto(img));
    line = line.then(breath);
    readings.set(img, r);
    // A failure is not kept.
    r.catch(() => readings.delete(img));
  }
  return r;
}
const pending = (img: Img) => img.info?.refine === 'queued';

export function chooseDesigns(photos: Img[], from: Template[] = forAny(DESIGNS), few = BEST): Choosing {
  let off = false;
  let stop = () => {};
  const took = { read: 0, first: 0, rank: 0, worker: false, late: 0, again: 0 };
  const t0 = performance.now();
  let shown: Choice | null = null;
  let tell: (c: Choice | null) => void;
  const first = new Promise<Choice | null>((r) => (tell = r));
  const give = (c: Choice) => {
    if (off || shown) return;
    shown = c;
    took.first = performance.now() - t0;
    // As a save does (settleFaces, focus.ts): an answer that comes after this is dropped, so nothing on screen moves by itself.
    for (const p of photos) if (pending(p)) { p.info!.refine = 'late'; took.late++; }
    tell(c);
  };
  const work = async (): Promise<Choice[]> => {
    if (!photos.length || !from.length) return [];
    const ready = start();
    if (idle) restLater();
    let shots: Shot[] = await Promise.all(photos.map(async (img) => { const r = await readAhead(img); return { img, r: r.faces || img.info?.refine !== 'done' ? r : { ...r, faces: img.info.faces } }; }));
    took.read = performance.now() - t0;
    const w = off ? null : await ready;
    for (;;) {
      if (off) return [];
      const open = photos.filter(pending);
      /** Faces came in after the 3 seconds, and nothing is shown yet: they count. */
      const news = () => !shown && open.some((p) => p.info!.refine === 'done');
      const got = w && worker ? await inWorker(w, shots, news) : null;
      if (off) return [];
      if (got && got !== 'news') { took.worker = true; return got; }
      const out = got ?? (await onPage(shots, news));
      if (out !== 'news') return out;
      took.again++;
      shots = shots.map((s) => (open.includes(s.img) && !pending(s.img) ? { ...s, r: { ...s.r, faces: s.img.info!.faces } } : s));
    }
  };
  const full = ({ id, ...c }: Plain): Choice => ({ design: from.find((t) => t.id === id)!, ...c });
  const inWorker = async (w: Worker, shots: Shot[], news: () => boolean): Promise<Choice[] | 'news' | null> => {
    // The same object stays the same object over there: that is how a repeat is known. A picture cannot be sent, and is not needed.
    const stand = new Map<unknown, object>();
    const as = (o: object) => stand.get(o) ?? (stand.set(o, {}), stand.get(o)!);
    const infos = new Map(photos.map((p) => [p.info, p.info && { ...p.info, ease: undefined }]));
    const plain = shots.map(({ img, r }) => ({ r, img: { el: as(img.el as object), w: img.w, h: img.h, info: infos.get(img.info), bias: img.bias, pan: img.pan } }));
    const job = ++last;
    const got = await new Promise<Plain[] | 'news' | null>((done) => {
      const end = (v: Plain[] | 'news') => { w.postMessage({ stop: job } satisfies Ask); done(v); };
      jobs.set(job, { done: (l) => done(l && news() ? 'news' : l), first: (c) => (news() ? end('news') : give(full(c))) });
      stop = () => end([]);
      w.postMessage({ job, ids: from.map((t) => t.id), shots: plain, few } satisfies Ask);
    });
    jobs.delete(job);
    return Array.isArray(got) ? got.map((c) => (shown?.design.id === c.id ? shown : full(c))) : got;
  };
  const onPage = async (shots: Shot[], news: () => boolean): Promise<Choice[] | 'news'> => {
    const of = ({ tpl, seq, made }: Ranked): Choice => ({ design: tpl, seq, order: made.order, unused: made.unused });
    let found: Ranked | null = null;
    // A first design already on screen stays first, whatever the page finds after a worker that broke off.
    const steps = rankSteps(from, shots, few, (r) => (found = r));
    for (let s = steps.next(); !off; s = steps.next()) {
      if (news()) return 'news';
      if (found) give(of(found));
      if (s.done) { const out = s.value.map(of); return shown ? [shown, ...out.filter((c) => c.design !== shown!.design)] : out; }
      await breath();
    }
    return [];
  };
  const list = work().then((all) => { took.rank = performance.now() - t0 - took.read; return off ? [] : all; }).finally(() => { if (!shown) tell(null); });
  let at = 0;
  return { first, list, took, next: async () => { const k = at++; if (!k) { const c = await first; return off ? null : c; } const all = await list; return off || !all.length ? null : all[k % all.length]; }, cancel: () => { off = true; stop(); tell(null); } };
}
