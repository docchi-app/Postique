/*
 * A person's photos in, the designs that suit them out, best first. Faces and ranking are worked out in workers; a small part of the
 * reading (two tiny canvases a photo) is done on the page, one photo at a time. Nothing in the live app calls this yet.
 */
import { DESIGNS } from '../../templates/designs';
import type { Img, SeqSlide, Template } from '../types';
import type { Shot } from './arrange';
import { BEST, forAny, rankSteps } from './rank';
import { readPhoto } from './read';

/** `order[slot]`: the photo in that slot, a number into the photos given. `unused`: those left for the tray. */
export type Choice = { design: Template; seq: SeqSlide[]; order: number[]; unused: number[] };
type Plain = Omit<Choice, 'design'> & { id: string };
export type Ask = { job: number; ids: string[]; shots: unknown[]; few: number } | { stop: number };
export type Told = { ready: true } | { job: number; list?: Plain[]; error?: string };
export type Choosing = {
  /** All that hold the photos, best first. Empty once cancelled. */
  list: Promise<Choice[]>;
  /** The best one, then the next each time; after the last, the first again. Null: there is none. */
  next(): Promise<Choice | null>;
  cancel(): void;
  /** Milliseconds, for the tests. */
  took: { read: number; rank: number; worker: boolean };
};

/** How long the worker may take to load before the page does the work. */
const START_MS = 5000;
let worker: Promise<Worker | null> | null = null;
const jobs = new Map<number, (list: Plain[] | null) => void>();
let last = 0;

/** Null: no worker here. It is asked for again next time. */
function start(): Promise<Worker | null> {
  return (worker ??= new Promise<Worker | null>((ok) => {
    let w: Worker | null = null;
    const fail = () => {
      w?.terminate();
      worker = null;
      ok(null);
      for (const done of [...jobs.values()]) done(null);
    };
    const wait = setTimeout(fail, START_MS);
    try {
      w = new Worker(new URL('./choose.worker.ts', import.meta.url), { type: 'module' });
      w.onerror = () => { clearTimeout(wait); fail(); };
      w.onmessage = ({ data }: MessageEvent<Told>) => {
        if ('ready' in data) { clearTimeout(wait); ok(w); }
        else jobs.get(data.job)?.(data.list ?? null);
      };
    } catch {
      clearTimeout(wait);
      // After `worker` is set, so that it can be cleared.
      setTimeout(fail);
    }
  }));
}

const breath = () => new Promise<void>((r) => setTimeout(r));

export function chooseDesigns(photos: Img[], from: Template[] = forAny(DESIGNS), few = BEST): Choosing {
  let off = false;
  let stop = () => {};
  const took = { read: 0, rank: 0, worker: false };
  const work = async (): Promise<Choice[]> => {
    if (!photos.length || !from.length) return [];
    const t0 = performance.now();
    const ready = start();
    const shots: Shot[] = await Promise.all(photos.map(async (img, i) => {
      for (let k = 0; k < i; k++) await breath();
      return { img, r: await readPhoto(img) };
    }));
    const t1 = performance.now();
    took.read = t1 - t0;
    const w = off ? null : await ready;
    if (off) return [];
    let got: Plain[] | null = null;
    if (w) {
      // The same object stays the same object over there: that is how a repeat is known. A picture cannot be sent, and is not needed.
      const stand = new Map<unknown, object>();
      const as = (o: object) => stand.get(o) ?? (stand.set(o, {}), stand.get(o)!);
      const infos = new Map(photos.map((p) => [p.info, p.info && { ...p.info, ease: undefined }]));
      const plain = shots.map(({ img, r }) => ({ r, img: { el: as(img.el as object), w: img.w, h: img.h, info: infos.get(img.info), bias: img.bias, pan: img.pan } }));
      const job = ++last;
      got = await new Promise<Plain[] | null>((done) => {
        jobs.set(job, done);
        stop = () => { w.postMessage({ stop: job } satisfies Ask); done([]); };
        w.postMessage({ job, ids: from.map((t) => t.id), shots: plain, few } satisfies Ask);
      });
      jobs.delete(job);
      took.worker = !!got;
    }
    let out: Choice[] = [];
    if (got) out = got.map(({ id, ...c }) => ({ design: from.find((t) => t.id === id)!, ...c }));
    else {
      const steps = rankSteps(from, shots, few);
      for (let s = steps.next(); !off; s = steps.next()) {
        if (s.done) { out = s.value.map(({ tpl, seq, made }) => ({ design: tpl, seq, order: made.order, unused: made.unused })); break; }
        await breath();
      }
    }
    took.rank = performance.now() - t1;
    return off ? [] : out;
  };
  const list = work();
  let at = 0;
  return { list, took, next: async () => { const all = await list; return off || !all.length ? null : all[at++ % all.length]; }, cancel: () => { off = true; stop(); } };
}
