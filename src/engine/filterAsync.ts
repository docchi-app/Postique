import { filterMatrix, type FilterId } from './photo';
import { forget } from './resize';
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
const jobs = new Map<number, { ok: (b: ImageBitmap) => void; fail: (e: Error) => void }>();
/** Photos the worker holds, by the Img object they came from. */
const ids = new WeakMap<Img, Promise<number>>();
const sent = new Map<Img, number>();
const dropped = new WeakSet<Img>();

export const filterWorkerSupported = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';

function get(): Worker | null {
  if (worker !== undefined) return worker;
  worker = null;
  if (!filterWorkerSupported()) return null;
  try {
    const w = new Worker(new URL('./filter.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ job: number; bmp?: ImageBitmap; error?: string }>) => {
      const j = jobs.get(e.data.job);
      jobs.delete(e.data.job);
      if (e.data.bmp) j?.ok(e.data.bmp);
      else j?.fail(new Error(e.data.error ?? 'filter failed'));
    };
    w.onerror = () => {
      // The worker could not start (old browser, blocked): callers fall back to the synchronous filter.
      worker = null;
      for (const j of jobs.values()) j.fail(new Error('filter worker failed'));
      jobs.clear();
      sent.clear();
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

function source(w: Worker, img: Img): Promise<number> {
  let p = ids.get(img);
  if (!p) {
    // Used again after being dropped (strength went to 0 and came back): it is wanted once more.
    dropped.delete(img);
    p = createImageBitmap(img.el as ImageBitmapSource).then((bmp) => {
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

/** A filtered copy of `img` as an ImageBitmap. Rejects if the worker is unavailable. */
export async function filterBitmap(img: Img, id: FilterId, strength: number): Promise<Img> {
  const w = get();
  if (!w) throw new Error('no filter worker');
  const sid = await source(w, img);
  const m = filterMatrix(id, strength);
  const job = nextJob++;
  const bmp = await new Promise<ImageBitmap>((ok, fail) => {
    jobs.set(job, { ok, fail });
    w.postMessage({ t: 'run', job, id: sid, m });
  });
  return { el: bmp, w: bmp.width, h: bmp.height, src: img.src, sample: img.sample, info: img.info, bias: img.bias };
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
