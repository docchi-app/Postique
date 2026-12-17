/*
 * The text report of the measurement panel (loaded only when the panel opens, so the website never carries it).
 */
import { flags } from './flags';
import { jankData, loafSupported, setRefresh, type Frame, type Loaf } from './jank';
import { S } from './measure';

type Kind = 'image' | 'video';
type Mem = { usedJSHeapSize: number; jsHeapSizeLimit: number };
const { gaps, renders, takes } = S;
const heap = () => (performance as Performance & { memory?: Mem }).memory;
const mb = (n: number) => (n / 1048576).toFixed(0) + ' MB';
const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
const at = (a: number[], q: number) => a[Math.min(a.length - 1, Math.floor(a.length * q))];

function block(label: string, fr: Frame[], lf: Loaf[], refresh: number): string[] {
  if (fr.length < 5) return [`${label}: no frames yet`];
  const s = fr.map((f) => f.dt).sort((a, b) => a - b);
  const limit = 1.5 * refresh;
  const janky = (100 * s.filter((d) => d > limit).length) / s.length;
  const out = [
    `${label}: ${fr.length} frames · p50 ${at(s, 0.5).toFixed(1)} · p95 ${at(s, 0.95).toFixed(1)} · p99 ${at(s, 0.99).toFixed(1)} · max ${s[s.length - 1].toFixed(1)} ms`,
    `  janky ${janky.toFixed(1)}% (gap > ${limit.toFixed(1)} ms) · stalls > 50 ms: ${s.filter((d) => d > 50).length}`,
  ];
  if (loafSupported()) {
    const worst = [...lf].sort((a, b) => b.dur - a.dur).slice(0, 3);
    out.push(`  long animation frames: ${lf.length}${worst.length ? ' · worst ' + worst.map((l) => `${Math.round(l.dur)} ms [${l.top}]`).join('; ') : ''}`);
  }
  return out;
}

/** The meter's lines of the report. `refresh` is the screen's frame interval in ms. */
function jankReport(refresh: number): string[] {
  const { frames, loafs, openAt, openFrames, openLoafs, home } = jankData();
  return [
    ...block(`Home scroll, last fling (${home.flingStart ? `${Math.round(home.flingMs)} ms; ${home.flings} this session` : 'none yet: fling the list'})`, home.flingFrames, home.flingLoafs, refresh),
    ...block('Home, last 10 s', home.frames, home.loafs, refresh),
    ...block('Jank, last 10 s', frames, loafs, refresh),
    ...(openAt ? block('First 2 s after the last template open', openFrames, openLoafs, refresh) : ['First 2 s after open: open a template first']),
  ];
}

function fps(): { fps: number | null; slowFps: number | null; frames: number } {
  if (gaps.length < 10) return { fps: null, slowFps: null, frames: gaps.length };
  const s = sorted(gaps);
  return { fps: 1000 / at(s, 0.5), slowFps: 1000 / at(s, 0.9), frames: gaps.length };
}

/** Screens run at a few fixed refresh rates; the fastest frames in the sample show which one. */
function nearHz(): number {
  if (gaps.length < 30) return 0;
  const hz = 1000 / at(sorted(gaps), 0.05);
  return [30, 48, 50, 60, 72, 90, 120, 144].reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a));
}
function refreshHz(): string {
  const n = nearHz();
  return n ? `≈ ${n} Hz` : 'no sample';
}

function renderTimes(): string {
  if (renders.length < 10) return 'no sample';
  const s = sorted(renders);
  return `${at(s, 0.5).toFixed(1)} ms median · ${at(s, 0.9).toFixed(1)} ms slowest 10% · ${renders.length} frames`;
}

const lastTake = (k: Kind) => [...takes].reverse().find((t) => t.kind === k);

/** Device lines never change, so they are worked out once (the panel refreshes the report every second). */
let deviceText: Promise<string> | undefined;
const device = () => (deviceText ??= describeDevice());

async function describeDevice(): Promise<string> {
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
    `Screen: ${window.screen.width}×${window.screen.height} @${window.devicePixelRatio}x`,
  ].join('\n');
}

function videoDetail(): string {
  const t = lastTake('video');
  if (!t || !S.lastRec) return '  (no video recording yet)';
  const r = S.lastRec;
  // Real time takes the clip's length plus some overhead; frame by frame has no such figure (it can be faster than the clip).
  const how =
    r.path === 'webcodecs'
      ? `encoded at ${r.encodeFps.toFixed(0)} fps, frame by frame, none late`
      : r.path === 'transcode'
        ? `slow path: frames at ${r.encodeFps.toFixed(0)} fps into a ${(r.webmBytes / 1e6).toFixed(1)} MB WebM, then ${(r.transcodeMs / 1000).toFixed(1)} s in ${r.encoder} · picture ${r.picture}`
        : `overhead beyond clip ${Math.round(t.ms - r.seconds * 1000)} ms · late frames ${r.late} of ${r.frames} (gap >50 ms)`;
  return `  encoder ${r.path} ${r.mime}${r.path !== 'mediarecorder' && r.rung ? ` (rung ${r.rung})` : ''} · clip ${r.seconds.toFixed(1)} s · ${(r.bitrate / 1e6).toFixed(1)} Mbps → ${(r.bytes / 1e6).toFixed(1)} MB · ${how}`;
}

/** The H.264 ladder: which rung the phone took and the answer for every config tried (B-042a). */
function ladderDetail(): string {
  const l = S.ladder;
  if (!l) return '  H.264 ladder: not probed yet (opens with the Save sheet)';
  const extra = `${l.skipped?.length ? ` · skipped (failed while encoding before): ${l.skipped.join(', ')}` : ''}${l.fails?.length ? ` · ${l.fails.join(' · ')}` : ''}`;
  return `  H.264 ladder: ${l.taken ? `took ${l.taken}` : 'no rung works (Reels save without music)'} · ${l.ms.toFixed(0)} ms · tried: ${l.tried.join(', ') || 'nothing (no WebCodecs)'}${extra}`;
}

/** The slow path (B-042b): the transcode plugin, WebCodecs VP8 and the phone's own H.264 / AAC encoders, as the page was told. */
function transcodeDetail(): string {
  const t = S.transcode;
  if (!t) return '  Slow path (rung B): not probed (only when no H.264 rung works, or forced)';
  const enc = t.encoders.map((e) => `${e.name}${e.hardware ? ' (hw)' : ' (sw)'}${e.type === 'video/avc' ? ` ≤${e.maxWidth}x${e.maxHeight}${e.portrait1080x1920 ? '' : ' no 1080x1920'}` : ' aac'}`).join(', ');
  return `  Slow path (rung B): plugin ${t.plugin} · VP8 ${t.vp8} · encoders: ${enc || 'none listed'}`;
}

/** Which web bundle is running and what the update check did (app only). */
async function otaLine(): Promise<string> {
  try {
    const o = await (await import('./ota')).otaState();
    return `Web bundle: ${o.plugin} · native API ${o.nativeApi}${o.updated ? ` · ${o.updated}` : ''}${o.pending ? ` · pending ${o.pending}` : ''} · last: ${o.log.at(-1) ?? 'none'}`;
  } catch (e) {
    return `Web bundle: unknown (${e instanceof Error ? e.message : e})`;
  }
}

/** The text the owner copies and pastes back. */
export async function report(): Promise<string> {
  const f = fps();
  const fcp = Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0);
  const h = heap();
  const take = (k: Kind) => {
    const t = lastTake(k);
    return t ? `${t.ms} ms (${t.what})` : 'not run yet';
  };
  const hz = nearHz();
  if (hz) setRefresh(1000 / hz);
  return [
    `Postique measurement report · build ${__APP_BUILD__}`,
    new Date().toISOString(),
    await device(),
    `Start: first paint ${fcp || '?'} ms · Home on screen ${S.homeReadyMs || '?'} ms after page load`,
    `Editor fps (page frame rate while the editor is open): ${f.fps ? `${f.fps.toFixed(0)} median, ${f.slowFps!.toFixed(0)} slowest 10%` : 'no sample (open a template and let it play)'} · ${f.frames} frames · display ${refreshHz()}`,
    `Editor renderFrame CPU time: ${renderTimes()}`,
    ...jankReport(hz ? 1000 / hz : 16.7),
    ...(__NATIVE_BUILD__ ? [await otaLine()] : []),
    `Switches: ${(Object.keys(flags) as (keyof typeof flags)[]).map((k) => `${k} ${flags[k] ? 'on' : 'off'}`).join(' · ')}`,
    `Last image export: ${take('image')}`,
    `Last video export: ${take('video')}`,
    videoDetail(),
    ladderDetail(),
    transcodeDetail(),
    `Face finder: ${S.faceError ? `failed: ${S.faceError}${S.faceRuns ? ` (after ${S.faceRuns} ok runs)` : ''}` : S.faceRuns ? `ok (${S.faceRuns} runs)` : 'not used yet (needs a portrait or square photo)'}`,
    `JS heap: ${h ? `${mb(h.usedJSHeapSize)} now · ${mb(S.peakHeap)} peak · limit ${mb(h.jsHeapSizeLimit)}` : 'not reported'}`,
  ].join('\n');
}
