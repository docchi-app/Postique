import { filterMatrix, type FilterId } from './photo';
import { forget, seed } from './resize';
import { forgetDerived } from './draw';
import { forgetLuma } from './luma';
import type { Img } from './types';

/*
 * Live-preview filters. applyFilter() (photo.ts) stays for saving: it is synchronous and exact. Here the same maths runs in a worker
 * and the answer is an ImageBitmap, so a slider step costs the page almost nothing, and the picture is not kept in a canvas that
 * lives in system memory (which the graphics chip would have to copy again every frame).
 */

let worker: Worker | null | undefined;
let nextId = 1;
let nextJob = 1;
let users = 0;
const jobs = new Map<number, { ok: (r: { bmp: ImageBitmap; rungs: ImageBitmap[] }) => void; fail: (e: Error) => void }>();
/** Photos the worker holds, by the Img object they came from. */
const ids = new Map<Img, Promise<number>>();
const sent = new Map<Img, number>();
const dropped = new WeakSet<Img>();
const JOB_TIMEOUT_MS = 10_000;

/** The worker died, did not start or hung: the caller should use the synchronous filter from now on. Any other error is just this round. */
export class WorkerCrash extends Error {}

export const filterWorkerSupported = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';

/** Ends the worker and fails everything waiting on it. */
function kill(why: string) {
  worker?.terminate();
  worker = undefined;
  ids.clear();
  for (const j of jobs.values()) j.fail(new WorkerCrash(why));
  jobs.clear();
  sent.clear();
}

function get(): Worker {
  if (worker) return worker;
  if (!filterWorkerSupported()) throw new WorkerCrash('not supported');
  let w: Worker;
  try {
    w = new Worker(new URL('./filter.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    throw new WorkerCrash('could not start');
  }
  w.onmessage = (e: MessageEvent<{ job: number; bmp?: ImageBitmap; rungs?: ImageBitmap[]; error?: string }>) => {
    const j = jobs.get(e.data.job);
    jobs.delete(e.data.job);
    if (e.data.bmp) j?.ok({ bmp: e.data.bmp, rungs: e.data.rungs ?? [] });
    else j?.fail(new Error(e.data.error ?? 'filter failed'));
  };
  w.onerror = () => {
    if (worker === w) kill('worker error');
  };
  worker = w;
  return w;
}

function source(w: Worker, img: Img): Promise<number> {
  let p = ids.get(img);
  if (!p) {
    // Used again after being dropped (strength went to 0 and came back): it is wanted once more.
    dropped.delete(img);
    p = createImageBitmap(img.el as ImageBitmapSource).then((bmp) => {
      // The worker died while the copy was being made: posting to it would never be answered.
      if (worker !== w) {
        bmp.close();
        throw new WorkerCrash('worker gone');
      }
      const id = nextId++;
      w.postMessage({ t: 'src', id, bmp }, [bmp]);
      // Dropped while the copy was being made: the worker gets it and lets it go at once.
      if (dropped.has(img)) w.postMessage({ t: 'drop', id });
      else sent.set(img, id);
      return id;
    });
    // A failed copy is not remembered, so the next request tries again.
    p.catch(() => {
      if (ids.get(img) === p) ids.delete(img);
    });
    ids.set(img, p);
  }
  return p;
}

function run(w: Worker, id: number, m: number[]) {
  return new Promise<{ bmp: ImageBitmap; rungs: ImageBitmap[] }>((ok, fail) => {
    const job = nextJob++;
    const t = window.setTimeout(() => {
      // A worker that does not answer is as good as dead.
      if (worker === w) kill('timeout');
      else fail(new WorkerCrash('timeout'));
    }, JOB_TIMEOUT_MS);
    jobs.set(job, {
      ok: (r) => (clearTimeout(t), ok(r)),
      fail: (e) => (clearTimeout(t), fail(e)),
    });
    w.postMessage({ t: 'run', job, id, m });
  });
}

/** A filtered copy of `img` as an ImageBitmap. Throws WorkerCrash if the worker is unavailable. */
export async function filterBitmap(img: Img, id: FilterId, strength: number): Promise<Img> {
  const w = get();
  const m = filterMatrix(id, strength);
  let r;
  try {
    r = await run(w, await source(w, img), m);
  } catch (e) {
    if (e instanceof WorkerCrash) throw e;
    // The worker no longer had the source (it was dropped while this round was on its way): send it again, once.
    dropSources([img]);
    r = await run(w, await source(w, img), m);
  }
  const out: Img = { ...img, el: r.bmp, w: r.bmp.width, h: r.bmp.height };
  for (const bm of r.rungs) seed(out, { el: bm, w: bm.width, h: bm.height });
  return out;
}

/** An editor started or stopped using the filter worker. When the last one stops, its pictures go and the worker ends. */
export function holdWorker(on: boolean) {
  users += on ? 1 : -1;
  if (users <= 0) {
    users = 0;
    kill('no editor open');
  }
}

/** The worker no longer needs these source photos (they were replaced). */
export function dropSources(list: Img[]) {
  for (const img of list) {
    const id = sent.get(img);
    dropped.add(img);
    ids.delete(img);
    if (id !== undefined) {
      sent.delete(img);
      worker?.postMessage({ t: 'drop', id });
    }
  }
}

/** Frees a filtered picture made by filterBitmap(), and every shrunk copy and note made from it. */
export function disposeBitmap(img: Img) {
  forget(img);
  forgetDerived(img.el as object);
  forgetLuma(img.el as object);
  if (img.el instanceof ImageBitmap) img.el.close();
}
