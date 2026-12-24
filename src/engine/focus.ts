import { mainFaces, maybeFaces } from './crop';
import { isNative } from '../platform';
import { noteFaceFinder } from '../platform/measure';
import { notifyInfo } from './quality';
import { resize } from './resize';
import type { Face, Img, PhotoInfo, Template } from './types';

/*
 * Where are the faces in a photo? Looked up once, when the photo is added, on a small copy:
 *  1. the browser's own FaceDetector (Shape Detection API), where it exists;
 *  2. otherwise a small on-device face finder (MediaPipe BlazeFace) in a Web Worker, fetched only when
 *     the first photo is added. Its files live in public/vendor/mediapipe (see README.txt there);
 *  3. otherwise the busiest part of the picture, which only nudges the crop (see crop.ts).
 * The photo shows at once; the result lands on `img.info` a moment later and the crop eases to it.
 */

/** Long edge of the copy the detectors look at. */
export const SIDE = 1024;
/** How long to wait for the worker before giving up on it. The first run also fetches the runtime. */
const WORKER_MS = 20_000;

type Native = { detect: (src: CanvasImageSource) => Promise<{ boundingBox: DOMRectReadOnly }[]> };
let native: Native | null | undefined;

function nativeDetector(): Native | null {
  if (native !== undefined) return native;
  try {
    const C = (window as unknown as { FaceDetector?: new (o: object) => Native }).FaceDetector;
    native = C ? new C({ fastMode: true, maxDetectedFaces: 12 }) : null;
  } catch {
    native = null;
  }
  return native;
}

let worker: Worker | null = null;
/** A second finder, only after `warmFinder`: two photos at a time. */
let helper: Worker | null = null;
/** Photos each finder still has to answer about. */
const load = new Map<Worker, number>();
/** What the second finder is busy with. */
const helping = new Set<number>();
let workerFailed = false;
/** A photo has been sent to a finder, not only the blank of `warmFinder`. */
let asked = false;
let nextId = 1;
const waiting = new Map<number, (r: Face[] | null) => void>();

const openWorker = () => new Worker(new URL('vendor/mediapipe/face-worker.js' + (isNative ? '?wasm=local' : ''), document.baseURI));

function startWorker(): Worker | null {
  if (workerFailed) return null;
  if (worker) return worker;
  try {
    const w = openWorker();
    w.onmessage = (e: MessageEvent<{ id: number; faces?: Face[]; error?: string }>) => {
      const done = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      noteFaceFinder(e.data.error);
      done?.(e.data.faces ?? null);
    };
    w.onerror = (e) => {
      noteFaceFinder(e.message || 'the worker could not start (files missing or blocked)');
      // The files could not be loaded (offline, blocked): every waiting photo falls back.
      // Nobody asked yet (a warm start while offline): the first photo tries again.
      workerFailed = asked;
      worker = null;
      dropHelper();
      for (const done of waiting.values()) done(null);
      waiting.clear();
    };
    worker = w;
  } catch {
    workerFailed = true;
  }
  return worker;
}

function dropHelper() {
  helper?.terminate();
  helper = null;
  // The first finder is asked about these instead (viaWorker).
  for (const id of helping) {
    waiting.get(id)?.(null);
    waiting.delete(id);
  }
  helping.clear();
}

/** How long finders started ahead of time stay without a photo. */
const IDLE_MS = 120_000;
let idle = 0;
function restLater() {
  clearTimeout(idle);
  idle = window.setTimeout(() => {
    if (waiting.size) return restLater();
    dropHelper();
    worker?.terminate();
    worker = null;
    load.clear();
    idle = 0;
  }, IDLE_MS);
}

/**
 * Loads the bigger finder before there is a photo, and runs it once on a blank. Safe to call again. A phone with cores and memory to spare
 * gets a second one. Both go after two minutes without a photo; the next photo then starts one as usual.
 */
export function warmFinder(): void {
  if (nativeDetector() || !dataOk()) return;
  const fresh = !worker;
  const w = startWorker();
  if (!w) return;
  restLater();
  const blank = (to: Worker) => {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    c.getContext('2d');
    // Id 0 is nobody's: the answer is dropped.
    void createImageBitmap(c).then((bitmap) => to.postMessage({ id: 0, bitmap }, [bitmap])).catch(() => {});
  };
  if (fresh) blank(w);
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (helper || (navigator.hardwareConcurrency ?? 1) < 4 || memory < 4) return;
  try {
    const h = openWorker();
    h.onmessage = (e: MessageEvent<{ id: number; faces?: Face[]; error?: string }>) => {
      const done = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      helping.delete(e.data.id);
      // A helper that cannot work is not used again: the first finder goes on alone.
      if (e.data.error && helper === h) dropHelper();
      done?.(e.data.faces ?? null);
    };
    h.onerror = () => {
      if (helper === h) dropHelper();
    };
    helper = h;
    blank(h);
  } catch {
    // One finder is enough.
  }
}

async function viaWorker(small: Img): Promise<Face[] | null> {
  asked = true;
  const first = startWorker();
  if (!first) return null;
  if (idle) restLater();
  // The one with less to do.
  const w = helper && (load.get(helper) ?? 0) < (load.get(first) ?? 0) ? helper : first;
  load.set(w, (load.get(w) ?? 0) + 1);
  try {
    return (await askWorker(w, small)) ?? (w === first ? null : await askWorker(first, small));
  } finally {
    load.set(w, Math.max(0, (load.get(w) ?? 0) - 1));
  }
}

async function askWorker(w: Worker, small: Img): Promise<Face[] | null> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(small.el as ImageBitmapSource);
  } catch {
    return null;
  }
  const id = nextId++;
  if (w === helper) helping.add(id);
  return new Promise<Face[] | null>((res) => {
    const timer = window.setTimeout(() => {
      noteFaceFinder(`no answer within ${WORKER_MS / 1000} s`);
      waiting.delete(id);
      res(null);
    }, WORKER_MS);
    waiting.set(id, (r) => {
      clearTimeout(timer);
      res(r);
    });
    w.postMessage({ id, bitmap: bmp }, [bmp]);
  });
}

async function viaNative(small: Img): Promise<Face[] | null> {
  const d = nativeDetector();
  if (!d) return null;
  try {
    const r = await d.detect(small.el);
    return r.map((f) => ({ x: f.boundingBox.x / small.w, y: f.boundingBox.y / small.h, w: f.boundingBox.width / small.w, h: f.boundingBox.height / small.h }));
  } catch {
    native = null;
    return null;
  }
}

const GRID_W = 16;

/**
 * The busiest part of the picture: where edges are densest, averaged over a coarse grid, with the
 * middle favoured a little. Returns null when nothing stands out, so a flat or evenly busy picture is
 * left alone.
 */
export function saliencyFocus(small: Img): { x: number; y: number } | null {
  try {
    const s = resize(small.el, small.w, small.h, 96);
    const c = document.createElement('canvas');
    c.width = s.w;
    c.height = s.h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(s.el, 0, 0);
    const d = g.getImageData(0, 0, s.w, s.h).data;
    c.width = 0;
    if (s.el !== small.el && s.el instanceof HTMLCanvasElement) s.el.width = 0;
    const w = s.w;
    const h = s.h;
    const lum = (i: number) => 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const gw = GRID_W;
    const gh = Math.max(2, Math.round((GRID_W * h) / w));
    const cell = new Float64Array(gw * gh);
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const e = Math.abs(lum(i + 1) - lum(i - 1)) + Math.abs(lum(i + w) - lum(i - w));
        cell[Math.min(gh - 1, Math.floor((y * gh) / h)) * gw + Math.min(gw - 1, Math.floor((x * gw) / w))] += e;
      }
    let mean = 0;
    for (const v of cell) mean += v;
    mean /= cell.length;
    if (mean < 1) return null;
    let best = -1;
    let at = 0;
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const dx = (i + 0.5) / gw - 0.5;
        const dy = (j + 0.5) / gh - 0.5;
        const v = cell[j * gw + i] * (1 - 0.35 * Math.hypot(dx, dy));
        if (v > best) {
          best = v;
          at = j * gw + i;
        }
      }
    // Only a clear peak counts.
    if (best < mean * 2.6) return null;
    return { x: ((at % gw) + 0.5) / gw, y: (Math.floor(at / gw) + 0.5) / gh };
  } catch {
    return null;
  }
}

/** The point the faces are centred on, bigger faces counting more. */
function centre(faces: Face[]) {
  let sx = 0;
  let sy = 0;
  let sw = 0;
  for (const f of faces) {
    const a = f.w * f.h;
    sx += (f.x + f.w / 2) * a;
    sy += (f.y + f.h / 2) * a;
    sw += a;
  }
  return sw > 0 ? { x: sx / sw, y: sy / sw } : null;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function setFaces(info: PhotoInfo, faces: Face[]) {
  const all = faces
    .map((f) => ({ ...f, x: clamp01(f.x), y: clamp01(f.y), w: Math.min(f.w, 1), h: Math.min(f.h, 1) }))
    .filter((f) => f.w > 0.01 && f.h > 0.01);
  const clean = mainFaces(all);
  info.faces = clean;
  info.maybe = maybeFaces(all, clean);
  info.focus = centre(clean);
  info.kind = clean.length ? 'face' : 'none';
}

/**
 * The first look, right when a photo is added: the browser's own face finder if there is one (free),
 * otherwise the busiest part of the picture (cheap, and only nudges a photo sideways). Never throws.
 * Without a browser finder the photo can ask for the bigger one later, see `refineFaces`.
 */
export async function analyse(info: PhotoInfo, img: Img, copy?: Img): Promise<void> {
  let small: Img | null = null;
  try {
    // `copy` is a ready-made small version (the caller shares it with the sharpness measure).
    small = copy ?? resize(img.el, img.w, img.h, SIDE);
    const faces = await viaNative(small);
    if (faces) {
      setFaces(info, faces);
      info.refine = 'none';
    } else {
      info.faces = [];
      info.focus = saliencyFocus(small);
      info.kind = info.focus ? 'saliency' : 'none';
      info.refine = 'idle';
    }
  } catch {
    info.faces = [];
    info.focus = null;
    info.kind = 'none';
  } finally {
    if (small && small.el !== img.el && small.el instanceof HTMLCanvasElement) small.el.width = 0;
    info.state = 'done';
    notifyInfo();
  }
}

/** Is it fine to download the bigger face finder (about 2 MB)? Not on Data Saver, nor on a slow connection. */
export function dataOk(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return true;
  if (c.saveData === true) return false;
  return !['slow-2g', '2g', '3g'].includes(c.effectiveType ?? '');
}

/** Spots that cut away more than this share of a photo's height can cut a head off. */
export const VCROP_MIN = 0.15;

/** Would the bigger finder help this photo? A portrait or square photo whose spot crops away a good part of its height. */
export const wouldBenefit = (info: PhotoInfo, vcrop: number) => info.oh > 0 && info.ow / info.oh <= 1.05 && vcrop > VCROP_MIN;

/** A design cuts its photos at joins, at print edges and under other prints: it needs the faces of every photo, wide ones too. */
export const wantsFaces = (t: Template, info: PhotoInfo, vcrop: number) => !!t.seq?.passes || wouldBenefit(info, vcrop);

/** Told when the bigger finder has answered about a photo: a draft written before that must be written again. */
const answered = new Set<(info: PhotoInfo) => void>();
export function onFaces(fn: (info: PhotoInfo) => void) {
  answered.add(fn);
  return () => void answered.delete(fn);
}

/** How long a save waits for the finder. */
const SAVE_WAIT_MS = 1500;

/**
 * Before a save draws anything: waits a short time for the photos the finder is still busy with, then goes on without it. An answer that
 * comes later is dropped, so all slides (and the video) of one save use the same faces, and the editor keeps showing what was saved.
 */
export async function settleFaces(photos: (Img | null | undefined)[]): Promise<void> {
  const open = () => photos.filter((p) => p?.info?.refine === 'queued');
  for (const end = performance.now() + SAVE_WAIT_MS; open().length && performance.now() < end; ) await new Promise((r) => setTimeout(r, 50));
  for (const p of open()) p!.info!.refine = 'late';
}

/**
 * Asks the bigger finder (MediaPipe, in a worker) about a photo. Only when the first look had no browser finder,
 * the connection allows it, and the caller has seen that the photo would benefit. The work starts when the
 * browser is idle (at the latest after 1.5 s), so the photo and the preview are already on screen.
 * `now`: nothing is on screen yet, the person waits for the answer.
 */
export function refineFaces(info: PhotoInfo, img: Img, now = false): void {
  if (info.refine !== 'idle' || info.state !== 'done' || !dataOk()) return;
  info.refine = 'queued';
  const go = async () => {
    let small: Img | null = null;
    try {
      small = resize(img.el, img.w, img.h, SIDE);
      const faces = await viaWorker(small);
      // A failed load leaves the first look as it was.
      // An answer a save did not wait for is dropped (see settleFaces), so the screen stays as it was saved.
      if (faces && info.refine === 'queued') {
        setFaces(info, faces);
        info.refine = 'done';
        for (const fn of answered) fn(info);
      }
    } catch {
      // keep the first look
    } finally {
      if (small && small.el !== img.el && small.el instanceof HTMLCanvasElement) small.el.width = 0;
      if (info.refine === 'queued') info.refine = 'late';
    }
  };
  const w = window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number };
  if (now) void go();
  else if (w.requestIdleCallback) w.requestIdleCallback(() => void go(), { timeout: 1500 });
  else setTimeout(() => void go(), 1500);
}
