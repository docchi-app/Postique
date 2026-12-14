/*
 * Numbers for the P0 measurement build (read only by the app's panel): editor frame rate, export times, memory. Everything here is
 * cheap and in memory; nothing leaves the phone. The panel (MeasurePanel.tsx) shows it and copies a text report.
 */

import { isNative } from './index';
import { jankEnabled, jankFrame, markOpen, showStrip, startLoaf, stripWanted } from './jank';

type Kind = 'image' | 'video';
type Take = { kind: Kind; ms: number; what: string };
type Mem = { usedJSHeapSize: number; jsHeapSizeLimit: number };

/** The last 300 frames are kept for the medians (5 s at 60 fps, 10 s at 30 fps). */
const KEEP = 300;
const gaps: number[] = [];
/** CPU time of each editor renderFrame call, same window as `gaps`. */
const renders: number[] = [];
let editor = false;
let started = false;
const takes: Take[] = [];
/** Everything the report (measureReport.ts, loaded only when the panel opens) reads. */
export const S = {
  gaps,
  renders,
  takes,
  lastRec: undefined as { mime: string; seconds: number; frames: number; late: number } | undefined,
  faceRuns: 0,
  faceError: '',
  homeReadyMs: 0,
  peakHeap: 0,
};

const heap = () => (performance as Performance & { memory?: Mem }).memory;

let raf = 0;
let last = 0;
function tick(now: number) {
  if (last && !document.hidden) {
    const dt = now - last;
    // A pause (app in the background, a sheet opening) is not a slow frame.
    if (dt < 500) {
      gaps.push(dt);
      if (gaps.length > KEEP) gaps.shift();
    }
    jankFrame(now, dt);
  }
  last = now;
  raf = requestAnimationFrame(tick);
}

/** Peak JS heap, sampled twice a second for the life of the app (a property read; cheap). */
export function startSampling() {
  if (started) return;
  started = true;
  window.setInterval(() => {
    const m = heap();
    if (m && m.usedJSHeapSize > S.peakHeap) S.peakHeap = m.usedJSHeapSize;
  }, 500);
}

/** Frames count only while the editor is the screen and no export runs; the frame loop runs only then. */
export function setScreen(s: 'editor' | 'other') {
  if (!jankEnabled) return; // the website has no panel to show it (unless the address has ?perf): nothing runs
  const was = editor;
  editor = s === 'editor';
  if (editor && !was) {
    markOpen();
    startLoaf();
    if (stripWanted()) showStrip(true);
  }
  if (s === 'editor' && !raf) {
    last = 0;
    raf = requestAnimationFrame(tick);
  } else if (s === 'other' && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
    showStrip(false);
  }
}

/** How long one editor renderFrame call took (CPU side; the GPU may still be drawing). Home's small cards are ignored. */
export function noteRender(ms: number) {
  if (!editor) return;
  renders.push(ms);
  if (renders.length > KEEP) renders.shift();
}

/** What the last video recording used: recorder type, clip length, frames drawn and how many came more than 50 ms after the last. */
export function noteRecording(r: NonNullable<typeof S.lastRec>) {
  if (isNative) S.lastRec = r;
}

/** The face finder: one call per finished run, or with the error when it fails. */
export function noteFaceFinder(error?: string) {
  if (!isNative) return;
  if (error) S.faceError = error;
  else S.faceRuns++;
}

/** Records the first time Home was on screen, as ms since the page started loading. */
export function markHomeReady() {
  if (S.homeReadyMs) return;
  S.homeReadyMs = Math.round(performance.now());
  // The emulator smoke test (android/ci/smoke.sh) waits for this line in logcat.
  console.log('[postique] home ready');
}

export function recordTake(kind: Kind, ms: number, what: string) {
  takes.push({ kind, ms: Math.round(ms), what });
  if (takes.length > 20) takes.shift();
}
