/*
 * Numbers for the P0 measurement build (read only by the app's panel): editor frame rate, export times, memory. Everything here is
 * cheap and in memory; nothing leaves the phone. The panel (MeasurePanel.tsx) shows it and copies a text report.
 */

import { isNative } from './index';
import type { EncoderInfo } from './nativeInfo';
import { jankEnabled, jankFrame, markOpen, setJankScreen, showStrip, startLoaf, stripWanted, watchHomeScroll } from './jank';

type Kind = 'image' | 'video';
type Take = { kind: Kind; ms: number; what: string };
type Mem = { usedJSHeapSize: number; jsHeapSizeLimit: number };

/** The last 300 frames are kept for the medians (5 s at 60 fps, 10 s at 30 fps). */
const KEEP = 300;
const gaps: number[] = [];
/** CPU time of each editor renderFrame call, same window as `gaps`. */
const renders: number[] = [];
let editor = false;
type RecBase = { mime: string; seconds: number; frames: number; bitrate: number; bytes: number };
/** The last video: frame by frame (WebCodecs, with its encode speed) or real time (MediaRecorder, with its late frames). */
export type Rec = RecBase &
  (
    | { path: 'webcodecs'; encodeFps: number; rung?: string }
    | { path: 'mediarecorder'; late: number }
    /** The slow path (B-042b): the VP8 WebM's size, how long the phone's transcoder took, the encoders it used and the picture it made. */
    | { path: 'transcode'; encodeFps: number; rung: string; webmBytes: number; transcodeMs: number; encoder: string; picture: string }
  );
/** What the app's slow path has to work with (B-042b): the transcode plugin, WebCodecs VP8 and the phone's H.264 / AAC encoders. */
export type TranscodeNote = { plugin: string; vp8: boolean | string; encoders: EncoderInfo[] };
/** The H.264 ladder's last probe (B-042a): every config tried with the browser's answer, the one taken ('' = none) and how long the probe took. */
export type LadderNote = { tried: string[]; taken: string; ms: number; /** configs left out because they failed while encoding before */ skipped?: string[]; /** "runtime fail <rung>: <error>" lines of this session */ fails?: string[] };
let started = false;
const takes: Take[] = [];
/** Everything the report (measureReport.ts, loaded only when the panel opens) reads. */
export const S = {
  gaps,
  renders,
  takes,
  lastRec: undefined as Rec | undefined,
  ladder: undefined as LadderNote | undefined,
  transcode: undefined as TranscodeNote | undefined,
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
    if (dt < 500 && editor) {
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

/**
 * The editor's frames count only while the editor is the screen and no export runs. Home's frames (and its scroll flings) are kept
 * apart for the jank meter; the editor's rate figures ignore them.
 */
export function setScreen(s: 'home' | 'editor' | 'other') {
  if (!jankEnabled) return; // the website has no panel to show it (unless the address has ?perf): nothing runs
  const was = editor;
  editor = s === 'editor';
  setJankScreen(s);
  if (editor && !was) {
    markOpen();
    startLoaf();
    if (stripWanted()) showStrip(true);
  }
  if (s === 'home') {
    startLoaf();
    watchHomeScroll();
  }
  if (!editor) showStrip(false);
  if (s !== 'other' && !raf) {
    last = 0;
    raf = requestAnimationFrame(tick);
  } else if (s === 'other' && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}

/** How long one editor renderFrame call took (CPU side; the GPU may still be drawing). Home's small cards are ignored. */
export function noteRender(ms: number) {
  if (!editor) return;
  renders.push(ms);
  if (renders.length > KEEP) renders.shift();
}

/** What the last video used: path (webcodecs or mediarecorder), type, clip length, frames drawn, late frames (real-time path) and encode speed (webcodecs). */
export function noteRecording(r: NonNullable<typeof S.lastRec>) {
  if (isNative) S.lastRec = r;
}

/** The H.264 ladder's probe result, for the report (local only, never sent anywhere). */
export function noteLadder(n: LadderNote) {
  S.ladder = n;
}

/** The slow path's probe result (B-042b), for the report. */
export function noteTranscodeInfo(n: TranscodeNote) {
  S.transcode = n;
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
  // The over-the-air update module (platform/ota.ts, app only) tells the updater plugin that this bundle works.
  window.dispatchEvent(new Event('pq-home-ready'));
}

export function recordTake(kind: Kind, ms: number, what: string) {
  takes.push({ kind, ms: Math.round(ms), what });
  if (takes.length > 20) takes.shift();
}
