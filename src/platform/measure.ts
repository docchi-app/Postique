/*
 * Numbers for the P0 measurement build (app only): editor frame rate, export times, memory. Everything here is
 * cheap and in memory; nothing leaves the phone. The panel (MeasurePanel.tsx) shows it and copies a text report.
 */

type Kind = 'image' | 'video';
type Take = { kind: Kind; ms: number; what: string };
type Mem = { usedJSHeapSize: number; jsHeapSizeLimit: number };

/** Frame gaps kept for the median (about 10 s at 30 fps). */
const KEEP = 300;
const gaps: number[] = [];
let screen: 'editor' | 'other' = 'other';
let started = false;
let homeReadyMs = 0;
let peakHeap = 0;
const takes: Take[] = [];

const heap = () => (performance as Performance & { memory?: Mem }).memory;
const mb = (n: number) => (n / 1048576).toFixed(0) + ' MB';
const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
const at = (a: number[], q: number) => a[Math.min(a.length - 1, Math.floor(a.length * q))];

/** Starts the frame sampler. Only the gaps between frames while the editor is open and visible count. */
export function startSampling() {
  if (started) return;
  started = true;
  let last = 0;
  const tick = (now: number) => {
    if (last && screen === 'editor' && !document.hidden) {
      const dt = now - last;
      // A pause (app in the background, a sheet opening) is not a slow frame.
      if (dt < 500) {
        gaps.push(dt);
        if (gaps.length > KEEP) gaps.shift();
      }
    }
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.setInterval(() => {
    const m = heap();
    if (m && m.usedJSHeapSize > peakHeap) peakHeap = m.usedJSHeapSize;
  }, 500);
}

/** The editor counts only while it is the screen and no export is running. */
export function setScreen(s: 'editor' | 'other') {
  if (s === screen) return;
  screen = s;
  // Each visit to the editor starts a fresh sample.
  if (s === 'editor') gaps.length = 0;
}

/** Records the first time Home was on screen, as ms since the page started loading. */
export function markHomeReady() {
  if (homeReadyMs) return;
  homeReadyMs = Math.round(performance.now());
  // The emulator smoke test (android/ci/smoke.sh) waits for this line in logcat.
  console.log('[postique] home ready');
}

export function recordTake(kind: Kind, ms: number, what: string) {
  takes.push({ kind, ms: Math.round(ms), what });
  if (takes.length > 20) takes.shift();
}

export type Snapshot = { fps: number | null; slowFps: number | null; frames: number };
export function fps(): Snapshot {
  if (gaps.length < 10) return { fps: null, slowFps: null, frames: gaps.length };
  const s = sorted(gaps);
  return { fps: 1000 / at(s, 0.5), slowFps: 1000 / at(s, 0.9), frames: gaps.length };
}

const lastTake = (k: Kind) => [...takes].reverse().find((t) => t.kind === k);

async function device(): Promise<string> {
  const ua = navigator.userAgent;
  const chrome = /Chrome\/([\d.]+)/.exec(ua)?.[1] ?? 'unknown';
  const android = /Android ([\d.]+)/.exec(ua)?.[1] ?? 'unknown';
  let model = '';
  try {
    const hv = await Promise.race([
      (navigator as Navigator & { userAgentData?: { getHighEntropyValues(h: string[]): Promise<{ model?: string }> } }).userAgentData?.getHighEntropyValues(['model']),
      new Promise<undefined>((r) => setTimeout(r, 300)),
    ]);
    model = hv?.model ?? '';
  } catch {
    /* not available */
  }
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return [
    `Device: ${model || 'model hidden'} · Android ${android}`,
    `WebView: Chrome ${chrome}`,
    `RAM: ${mem ? `${mem} GB (browser rounds down, max 8)` : 'not reported'} · cores: ${navigator.hardwareConcurrency ?? '?'}`,
    `Screen: ${screen_()} @${window.devicePixelRatio}x`,
  ].join('\n');
}
const screen_ = () => `${window.screen.width}×${window.screen.height}`;

/** The text the owner copies and pastes back. */
export async function report(): Promise<string> {
  const f = fps();
  const fcp = Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0);
  const h = heap();
  const take = (k: Kind) => {
    const t = lastTake(k);
    return t ? `${t.ms} ms (${t.what})` : 'not run yet';
  };
  return [
    `Postique measurement report · build ${__APP_BUILD__}`,
    new Date().toISOString(),
    await device(),
    `Start: first paint ${fcp || '?'} ms · Home on screen ${homeReadyMs || '?'} ms after page load`,
    `Editor fps: ${f.fps ? `${f.fps.toFixed(0)} median, ${f.slowFps!.toFixed(0)} slowest 10%` : 'no sample (open a template and let it play)'} · ${f.frames} frames`,
    `Last image export: ${take('image')}`,
    `Last video export: ${take('video')}`,
    `JS heap: ${h ? `${mb(h.usedJSHeapSize)} now · ${mb(peakHeap)} peak · limit ${mb(h.jsHeapSizeLimit)}` : 'not reported'}`,
  ].join('\n');
}
