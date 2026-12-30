/*
 * A person's photos in, the designs that suit them out, best first. Faces and ranking are worked out in workers; a small part of the
 * reading (two tiny canvases a photo) is done on the page, one photo at a time. Nothing in the live app calls this yet.
 */
import { OFFERED } from '../../templates/designs';
import type { Img, PhotoInfo, SeqSlide, Template } from '../types';
import { dataOk, refineFaces, warmFinder } from '../focus';
import { againSteps, type Again } from './again';
import type { Arranged, Shot } from './arrange';
import { bare, BEST, forAny, rankSteps, type Ranked } from './rank';
import { readPhoto, type Reading } from './read';

/** `order[slot]`: the photo in that slot, a number into the photos given. `unused`: those left for the tray. The rest: see Arranged; `was` goes by the order the photos were picked in, its slots and those of `left` are slot numbers. */
export type Choice = { design: Template; seq: SeqSlide[] } & Omit<Arranged, 'imgs'>;
type Plain = ReturnType<typeof bare>;
/** What a worker is asked: to rank designs, or to arrange the photos of one again (again.ts). `plain`: which of the designs come with their plain words. */
export type Work = { ids: string[]; plain: string[]; shots: unknown[] } & ({ few: number } | { seq: SeqSlide[]; held: number[]; now: number[]; shown: number[][]; k: number });
export type Ask = ({ job: number } & Work) | { stop: number };
export type Told = { ready: true } | { job: number; step: true } | { job: number; first: Plain } | { job: number; again: Again } | { job: number; list?: Plain[]; error?: string };
export type Choosing = {
  /**
   * The one to show, as soon as it is known; the others are ranked behind it. It never changes afterwards. Null: there is none.
   * `first`, `list` and `next()` are refused when ranking broke down twice; the photos are fine, so the same call may be made again.
   */
  first: Promise<Choice | null>;
  /** All that hold the photos, best first, starting with `first`. Empty once cancelled. */
  list: Promise<Choice[]>;
  /** `first`, then the next each time; after the last, the first again. Null: there is none. */
  next(): Promise<Choice | null>;
  cancel(): void;
  /** Photos left out because they cannot be read, as numbers into the photos given. Complete once `first` is answered. */
  lost: number[];
  /** No photo can be used. With one or more, `first` can still be null: no design holds that many. Known once `first` is answered. */
  few: boolean;
  /** Milliseconds from the call, for the tests. `late`: photos judged without faces when `first` was given, whatever the reason (finder too slow, not loaded, slow line). `again`: times it began again because faces came in. */
  took: { read: number; first: number; rank: number; worker: boolean; late: number; again: number };
};

/** How long the worker may take to load before the page does the work. */
const START_MS = 5000;
/**
 * How long the worker may say nothing before it is taken for dead. It speaks after every design: at most 0.35 s here, about 2 s on a
 * phone six times slower. Counted in short beats, so that a page that stood still or was in the background does not use the time up.
 */
const BEATS = 5;
const BEAT_MS = 2000;
let worker: Promise<Worker | null> | null = null;
/** The one that can be asked now. */
let live: Worker | null = null;
type Job = { w: Worker; first(c: Plain): void; step(): void; done(got: Plain[] | { again: Again } | 'silent' | null): void };
const jobs = new Map<number, Job>();
let last = 0;

/** Ends a worker with the runs that wait for it, and no others. */
function drop(w: Worker, why: 'silent' | null) {
  w.terminate();
  if (live === w) live = worker = null;
  for (const j of [...jobs.values()]) if (j.w === w) j.done(why);
}

/** Null: no worker here. It is asked for again next time. */
function start(): Promise<Worker | null> {
  if (worker) return worker;
  const mine = new Promise<Worker | null>((ok) => {
    let w: Worker | null = null;
    const fail = () => {
      clearTimeout(wait);
      if (worker === mine) worker = null;
      if (w) drop(w, null);
      ok(null);
    };
    const wait = setTimeout(fail, START_MS);
    try {
      w = new Worker(new URL('./choose.worker.ts', import.meta.url), { type: 'module' });
      w.onerror = fail;
      w.onmessage = ({ data }: MessageEvent<Told>) => {
        if ('ready' in data) {
          clearTimeout(wait);
          if (worker === mine) live = w;
          return ok(w);
        }
        const j = jobs.get(data.job);
        j?.step();
        if ('first' in data) j?.first(data.first);
        else if ('again' in data) j?.done(data);
        else if (!('step' in data)) j?.done(data.list ?? null);
      };
    } catch {
      // After `worker` is set, so that it can be cleared.
      setTimeout(fail);
    }
  });
  return (worker = mine);
}

/** Gives a worker one job. 'silent': it stopped answering. Null: it broke down. `open` gets the way to end the job early, with the answer to give instead. */
function talk<T>(w: Worker, work: Work, open: (end: (v: T) => void) => Pick<Job, 'first'> & { done(got: Parameters<Job['done']>[0]): T | 'silent' | null }): Promise<T | 'silent' | null> {
  const job = ++last;
  let quiet = 0;
  const beat = setInterval(() => { if (++quiet >= BEATS) drop(w, 'silent'); }, BEAT_MS);
  return new Promise<T | 'silent' | null>((ok) => {
    const { first, done } = open((v) => { w.postMessage({ stop: job } satisfies Ask); ok(v); });
    jobs.set(job, { w, step: () => (quiet = 0), first, done: (got) => ok(done(got)) });
    w.postMessage({ job, ...work } satisfies Ask);
  }).finally(() => { clearInterval(beat); jobs.delete(job); });
}
/** The designs and photos of a job as they are sent. The same object stays the same object over there: that is how a repeat is known. A picture cannot be sent, and is not needed. */
function parcel(from: Template[], shots: Shot[]) {
  const stand = new Map<unknown, object>();
  const as = (o: object) => stand.get(o) ?? (stand.set(o, {}), stand.get(o)!);
  const infos = new Map(shots.map(({ img }) => [img.info, img.info && { ...img.info, ease: undefined }]));
  return {
    ids: from.map((t) => t.id), plain: from.filter((t) => t.design?.isPlain).map((t) => t.id),
    shots: shots.map(({ img, r }) => ({ r, img: { el: as(img.el as object), w: img.w, h: img.h, info: infos.get(img.info), bias: img.bias, pan: img.pan } })),
  };
}

/** How long a ranking worker started ahead of time stays without work. */
const IDLE_MS = 120_000;
let idle = 0;
function restLater() {
  clearTimeout(idle);
  idle = window.setTimeout(() => {
    if (jobs.size) return restLater();
    const w = worker;
    worker = live = null;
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
/** By what all copies of a photo share, so one the person dragged is not read again. */
const readings = new WeakMap<object, Promise<Reading>>();
let line: Promise<unknown> = Promise.resolve();
/** Reads a photo as soon as it is open, for `loadFiles`: the finder then works while the next ones are opened. The page's own part goes one photo at a time. */
export function readAhead(img: Img): Promise<Reading> {
  const of = img.info ?? img;
  let r = readings.get(of);
  if (!r) {
    r = line.then(() => readPhoto(img));
    line = line.then(breath);
    readings.set(of, r);
    // A failure is not kept.
    r.catch(() => readings.delete(of));
  }
  return r;
}
const pending = (i?: PhotoInfo) => i?.refine === 'queued';
/** Is there an answer about the faces in this photo? */
export const known = (i?: PhotoInfo) => i?.state === 'done' && (i.refine === 'done' || i.refine === 'none');
/** A second question about faces is asked on a copy, because the photo itself may be on screen: the answer reaches it with the next post (`give`). */
const second = new WeakMap<Img, PhotoInfo>();
/** The info a request goes by. A photo without an answer about faces is asked about again. */
async function infoFor(img: Img): Promise<PhotoInfo | undefined> {
  let i = second.get(img) ?? img.info;
  if (i?.state === 'done' && (i.refine === 'late' || i.refine === 'idle') && dataOk()) {
    second.set(img, (i = { ...i, refine: 'idle' }));
    refineFaces(i, img, true);
    for (const end = performance.now() + FACES_MS; pending(i) && performance.now() < end; ) await new Promise((r) => setTimeout(r, 20));
  }
  return i;
}
/** As long as `readPhoto` waits. */
const FACES_MS = 3000;

/** `r` may be from before the finder answered. */
const shotOf = (img: Img, r: Reading, info: PhotoInfo | undefined): Shot => ({ img: { ...img, info }, r: !r.faces && known(info) ? { ...r, faces: info!.faces } : r });

/** `photos` as `loadFiles` gives them: null is a file that did not open. */
export function chooseDesigns(photos: (Img | null)[], from: Template[] = forAny(OFFERED), few = BEST): Choosing {
  let off = false;
  let stop = () => {};
  const took = { read: 0, first: 0, rank: 0, worker: false, late: 0, again: 0 };
  const t0 = performance.now();
  let shown: Choice | null = null;
  let shots: Shot[] = [];
  /** `use[k]`: the photo given that is shot k. */
  let use: number[] = [];
  let tell: (c: Choice | null) => void;
  let refuse: (e: unknown) => void;
  const first = new Promise<Choice | null>((r, no) => { tell = r; refuse = no; });
  const give = (c: Choice) => {
    if (off || shown) return;
    shown = c;
    took.first = performance.now() - t0;
    took.late = shots.filter((s) => !s.r.faces).length;
    use.forEach((n, k) => {
      const real = photos[n]!.info;
      const i = shots[k].img.info;
      // As a save does (settleFaces, focus.ts): an answer that comes after this is dropped, so nothing on screen moves by itself.
      if (i && (pending(i) || i.refine === 'idle')) i.refine = 'late';
      if (real && i && real !== i) Object.assign(real, known(i) ? { faces: i.faces, maybe: i.maybe, focus: i.focus, kind: i.kind, refine: i.refine } : { refine: i.refine });
      if (known(i)) second.delete(photos[n]!);
    });
    tell(c);
  };
  const work = async (): Promise<Choice[]> => {
    if (!from.length) return [];
    const ready = start();
    if (idle) restLater();
    const read = await Promise.all(photos.map(async (img): Promise<Shot | null> => {
      if (!img) return null;
      try {
        const r = await readAhead(img);
        return shotOf(img, r, await infoFor(img));
      } catch {
        // The file is gone: it could not be saved either.
        return null;
      }
    }));
    use = read.flatMap((s, n) => (s ? [n] : []));
    shots = read.filter((s) => s !== null);
    out.lost = read.flatMap((s, n) => (s ? [] : [n]));
    out.few = !shots.length;
    took.read = performance.now() - t0;
    if (out.few) return [];
    let w = off ? null : await ready;
    for (let silent = 0; ; ) {
      if (off) return [];
      // It may have ended while the photos were read, or in the run before.
      if (w && w !== live) w = await start();
      if (off) return [];
      const open = shots.filter((s) => pending(s.img.info));
      /** Faces came in after the 3 seconds, and nothing is shown yet: they count. */
      const news = () => !shown && open.some((s) => known(s.img.info));
      let got = w && (await inWorker(w, news));
      if (off) return [];
      if (got === 'silent') {
        if (silent++) throw new Error('Ranking the designs stopped twice without an answer');
        continue;
      }
      if (got && got !== 'news') { took.worker = true; return got; }
      got ??= await onPage(news);
      if (got !== 'news') return got;
      took.again++;
      shots = shots.map((s) => (open.includes(s) && known(s.img.info) ? { ...s, r: { ...s.r, faces: s.img.info!.faces } } : s));
    }
  };
  const full = ({ id, order, unused, ...c }: Plain): Choice => ({ design: from.find((t) => t.id === id)!, ...c, order: order.map((k) => use[k]), unused: unused.map((k) => use[k]) });
  /** A first design already on screen stays first, whatever a second try finds. */
  const lead = (all: Choice[]) => (shown ? [shown, ...all.filter((c) => c.design.id !== shown!.design.id)] : all);
  const inWorker = async (w: Worker, news: () => boolean): Promise<Choice[] | 'news' | 'silent' | null> => {
    const got = await talk<Plain[] | 'news'>(w, { ...parcel(from, shots), few }, (end) => {
      stop = () => end([]);
      return { first: (c) => (news() ? end('news') : give(full(c))), done: (l) => (Array.isArray(l) ? (news() ? 'news' : l) : l === 'silent' ? l : null) };
    });
    return Array.isArray(got) ? lead(got.map(full)) : got;
  };
  const onPage = async (news: () => boolean): Promise<Choice[] | 'news'> => {
    const of = (r: Ranked): Choice => full(bare(r));
    let found: Ranked | null = null;
    const steps = rankSteps(from, shots, few, (r) => (found = r));
    for (let s = steps.next(); !off; s = steps.next()) {
      if (news()) return 'news';
      if (found) give(of(found));
      if (s.done) return lead(s.value.map(of));
      await breath();
    }
    return [];
  };
  let at = 0;
  const out: Choosing = {
    first,
    list: Promise.resolve([]),
    took,
    lost: [],
    few: false,
    next: async () => {
      const k = at++;
      if (!k) { const c = await first; return off ? null : c; }
      const all = await out.list;
      return off || !all.length ? null : all[k % all.length];
    },
    cancel: () => { off = true; stop(); tell(null); },
  };
  out.list = work().then(
    (all) => { took.rank = performance.now() - t0 - took.read; tell(null); return off ? [] : all; },
    (e) => { if (off) return []; refuse(e); throw e; },
  );
  // A screen that only looks at one of the two is not told of the other as an error nobody caught.
  first.catch(() => {});
  out.list.catch(() => {});
  return out;
}

/**
 * "Arrange again" for a post begun with photos; the arguments are those of `againSteps` (again.ts), `photos` the pick as it is now, all of them
 * readable. `done` is null once cancelled. It is refused when the work broke down twice or a photo cannot be read: nothing has changed then, and the
 * same call may be made again. The photos are judged with the faces known now; the finder is not asked a second time.
 */
export function arrangeAgain(tpl: Template, seq: SeqSlide[], photos: Img[], held: number[], now: number[], shown: number[][], k: number): { done: Promise<Again | null>; cancel(): void } {
  let off = false;
  let stop = () => {};
  const work = async (): Promise<Again | null> => {
    const ready = start();
    if (idle) restLater();
    const shots = await Promise.all(photos.map(async (img) => shotOf(img, await readAhead(img), img.info)));
    let w = off ? null : await ready;
    for (let silent = 0; !off; ) {
      if (w && w !== live) w = await start();
      if (off) break;
      const got = w && (await talk<{ again: Again } | 'off'>(w, { ...parcel([tpl], shots), seq, held, now, shown, k }, (end) => {
        stop = () => end('off');
        return { first: () => {}, done: (a) => (Array.isArray(a) ? null : a) };
      }));
      if (off || got === 'off') break;
      if (got === 'silent') {
        if (silent++) throw new Error('Arranging again stopped twice without an answer');
        continue;
      }
      if (got) return got.again;
      const steps = againSteps(tpl, seq, shots, held, now, shown, k);
      for (let s = steps.next(); !off; s = steps.next()) {
        if (s.done) return s.value;
        await breath();
      }
    }
    return null;
  };
  let end: (v: null) => void;
  const done = Promise.race([work(), new Promise<null>((r) => (end = r))]);
  done.catch(() => {});
  return { done, cancel: () => { off = true; stop(); end(null); } };
}
