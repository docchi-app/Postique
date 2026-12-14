/*
 * Jank meter: what the owner feels as "jerky" is a few late frames, which a median hides. This keeps the last 10 seconds of frame
 * gaps (page frame callbacks) and Long Animation Frames (the browser's own list of slow frames, with the script that caused each),
 * plus a separate block for the first 2 seconds after the last template open. Used by the measurement panel (app) and on the
 * website only with `?perf` in the address; otherwise nothing here runs.
 */
import { isNative } from './index';

export const jankEnabled = isNative || /[?&]perf\b/.test(location.search);

export type Frame = { t: number; dt: number };
export type Loaf = { t: number; dur: number; block: number; top: string };

/** Set by the frame-time strip (jankStrip.ts, loaded only when it is switched on). */
let stripHook: ((dt: number) => void) | null = null;
export const setStripHook = (f: ((dt: number) => void) | null) => (stripHook = f);
let refreshMs = 16.7;
export const setRefresh = (ms: number) => (refreshMs = ms);
export const getRefresh = () => refreshMs;

const WINDOW = 10_000;
const OPEN_MS = 2_000;
let frames: Frame[] = [];
let loafs: Loaf[] = [];
let openAt = 0;
let openFrames: Frame[] = [];
let openLoafs: Loaf[] = [];
let observer: PerformanceObserver | null = null;

/** Called from the page's frame callback with its time and the gap since the previous one. */
export function jankFrame(t: number, dt: number) {
  if (dt <= 0 || dt >= 500) return; // a pause (background, a sheet opening) is not a slow frame
  frames.push({ t, dt });
  if (openAt && t - openAt <= OPEN_MS) openFrames.push({ t, dt });
  // Drop what fell out of the window in one go every so often, not a copy of the array on every frame.
  const cut = t - WINDOW;
  if (frames.length > 0 && frames[0].t < cut - 1000) frames = frames.filter((f) => f.t >= cut);
  stripHook?.(dt);
}

/** A template was just opened: the next 2 seconds are reported on their own. */
export function markOpen() {
  if (!jankEnabled) return;
  openAt = performance.now();
  openFrames = [];
  openLoafs = [];
}

export function startLoaf() {
  if (!jankEnabled || observer) return;
  try {
    observer = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { startTime: number; duration: number; blockingDuration?: number; scripts?: { sourceFunctionName?: string; invoker?: string; sourceURL?: string; sourceCharPosition?: number; duration: number }[] }[]) {
        const s = [...(e.scripts ?? [])].sort((a, b) => b.duration - a.duration)[0];
        const top = s ? `${s.sourceFunctionName || s.invoker || 'script'} ${(s.sourceURL ?? '').split('/').pop() ?? ''}:${s.sourceCharPosition ?? '?'} ${Math.round(s.duration)} ms` : 'no script (style, layout or paint)';
        const l: Loaf = { t: e.startTime, dur: e.duration, block: e.blockingDuration ?? 0, top };
        loafs.push(l);
        if (loafs.length > 50) loafs.shift();
        if (openAt && e.startTime >= openAt && e.startTime - openAt <= OPEN_MS) openLoafs.push(l);
      }
    });
    observer.observe({ type: 'long-animation-frame', buffered: false });
  } catch {
    observer = null; // not supported by this WebView: the report leaves the line out
  }
}

export const loafSupported = () => !!(window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes ?? []).includes('long-animation-frame'));

export const jankData = () => ({ frames: frames.filter((f) => f.t >= performance.now() - WINDOW), loafs: loafs.filter((l) => l.t >= performance.now() - WINDOW), openAt, openFrames, openLoafs });

const KEY = 'postique.strip';
export const stripWanted = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

/** Remembers the choice (the panel's switch) and shows or hides the strip. */
export function setStrip(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* storage may be blocked */
  }
  showStrip(on);
}

/** Shows or hides the strip without changing the remembered choice (it is hidden while Home is the screen). */
export function showStrip(on: boolean) {
  if (!jankEnabled) return;
  void import('./jankStrip').then((m) => m.show(on));
}

/** The report builder is loaded only when the panel opens. */
export const loadReport = () => import('./measureReport').then((m) => m.report);
