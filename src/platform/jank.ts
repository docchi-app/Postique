/*
 * Jank meter: what the owner feels as "jerky" is a few late frames, which a median hides. This keeps the last 10 seconds of frame
 * gaps (page frame callbacks) and Long Animation Frames (the browser's own list of slow frames, with the script that caused each),
 * plus a separate block for the first 2 seconds after the last template open. Used by the measurement panel (app) and on the
 * website only with `?perf` in the address; otherwise nothing here runs.
 */
import { isNative } from './index';

export const jankEnabled = isNative || (typeof location !== 'undefined' && /[?&]perf\b/.test(location.search));

export type Frame = { t: number; dt: number };
export type Loaf = { t: number; dur: number; block: number; top: string; home: boolean };
export type Screen = 'home' | 'editor' | 'other';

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
// Home: every frame while Home is the screen, and the frames of the last fling (a run of scroll events with gaps under FLING_GAP, plus
// SETTLE ms after the last one).
const FLING_GAP = 250;
const SETTLE = 150;
let homeFrames: Frame[] = [];
let homeLoafs: Loaf[] = [];
let flingFrames: Frame[] = [];
let flingLoafs: Loaf[] = [];
let flingStart = 0;
let flingLast = 0;
let flings = 0;
let screen: Screen = 'other';
export const setJankScreen = (s: Screen) => (screen = s);

/** Called from the page's frame callback with its time and the gap since the previous one. */
export function jankFrame(t: number, dt: number) {
  if (dt <= 0 || dt >= 500) return; // a pause (background, a sheet opening) is not a slow frame
  const cut = t - WINDOW;
  if (screen === 'home') {
    homeFrames.push({ t, dt });
    if (flingStart && t >= flingStart && t - flingLast <= SETTLE) flingFrames.push({ t, dt });
    if (homeFrames[0].t < cut - 1000) homeFrames = homeFrames.filter((f) => f.t >= cut);
    return;
  }
  frames.push({ t, dt });
  if (openAt && t - openAt <= OPEN_MS) openFrames.push({ t, dt });
  // Drop what fell out of the window in one go every so often, not a copy of the array on every frame.
  if (frames.length > 0 && frames[0].t < cut - 1000) frames = frames.filter((f) => f.t >= cut);
  stripHook?.(dt);
}

/** A scroll event on Home: starts a new fling when the last one is over, and keeps the current one going. */
export function markScroll() {
  if (screen !== 'home') return;
  const t = performance.now();
  if (!flingStart || t - flingLast > FLING_GAP) {
    flingStart = t;
    flingFrames = [];
    flingLoafs = [];
    flings++;
  }
  flingLast = t;
}

let scrollWatched = false;
/** Home only: scroll events feed the fling window. One passive listener, kept for the life of the page. */
export function watchHomeScroll() {
  if (!jankEnabled || scrollWatched) return;
  scrollWatched = true;
  window.addEventListener('scroll', markScroll, { passive: true });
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
        const home = screen === 'home';
        const l: Loaf = { t: e.startTime, dur: e.duration, block: e.blockingDuration ?? 0, top, home };
        if (home) {
          homeLoafs.push(l);
          if (homeLoafs.length > 100) homeLoafs.shift();
          if (flingStart && e.startTime >= flingStart - 50 && e.startTime - flingLast <= SETTLE) flingLoafs.push(l);
          return;
        }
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

export const jankData = () => {
  const cut = performance.now() - WINDOW;
  return {
    frames: frames.filter((f) => f.t >= cut),
    loafs: loafs.filter((l) => l.t >= cut),
    openAt,
    openFrames,
    openLoafs,
    home: { frames: homeFrames.filter((f) => f.t >= cut), loafs: homeLoafs.filter((l) => l.t >= cut), flingFrames, flingLoafs, flingStart, flingMs: flingLast - flingStart + SETTLE, flings },
  };
};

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
