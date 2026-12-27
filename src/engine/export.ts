import { easeInOut, soft, cover, grain, watermark } from './draw';
import { inputLayout, inputPages, inputSeconds, isLightInput, renderFrame, STILL_TIME, type RenderInput } from './render';
import { renderSlide } from './design/slide';
import { release as releaseTransitions } from './beat/transitions';
import { FPS } from './beat/types';
import { isCarousel, isPuzzle, SLIDE_H, SLIDE_W, TILE_H, TILE_W } from './types';
import { isNative } from '../platform';
import { noteLadder, noteRecording, noteTranscodeInfo } from '../platform/measure';
import type { TranscodeBackend, TranscodeSession } from '../platform/transcodeApi';
import { frameIn, mixWindow, motionLevel, motionSchedule, type MoClock, type MotionBeat } from './doc/motion';
import type { Schedule } from './trans/types';
import { AUDIO_BITRATE, MAX_VIDEO_BYTES, retryBitrate, rungBitrate, VIDEO_BITRATE, videoBitrate } from './videoBudget';
import type { AudioPath, AudioWhy, Music, PreparedAudio } from './audioExport';

export type { AudioPath, AudioWhy, Music };

/** Video size. Phones record 1080p reliably; Instagram and WhatsApp show 1080p. */
export const OUT_W = 1080;
export const OUT_H = 1920;
/** A 4:5 feed clip (M1.3): the post's own size. */
export const FEED_H = 1350;
/** Images are saved at twice that: 4K for stories, 2160×2700 for carousel slides. */
const IMG_SCALE = 2;

/** `encoder` says which path made a video (the QA scripts check it). */
/** 'transcode' is the slow path (B-042b): frames encoded as VP8, finished into H.264 + AAC by the phone's own encoders. */
export type Exported = { blob: Blob; name: string; type: string; encoder?: 'webcodecs' | 'mediarecorder' | 'transcode'; audio?: AudioPath; audioWhy?: AudioWhy };
/** `bitrate` is the video bitrate the encoder was really given (the size retry takes its share of it). */
type Recorded = { ms?: number; blob: Blob; ext: string; type: string; encoder: 'webcodecs' | 'mediarecorder' | 'transcode'; audio?: AudioPath; audioWhy?: AudioWhy; bitrate?: number };

/** The audio track could not be encoded or muxed: the video is fine, so it is taken again without sound (not by the real-time recorder). */
class AudioError extends Error {}

/** The person cancelled the save (the Save sheet offers Cancel on the slow path, B-042b): nothing is kept and nothing is tried instead. */
export class CancelledError extends Error {
  constructor() {
    super('Cancelled');
  }
}

/** The video encoder (or the muxer behind it) failed: configure() refused, the encoder errored or stopped answering. Only these move the ladder down. */
class CodecError extends Error {
  /** The page was hidden at some point during the take (app or tab in the background). */
  hidden = false;
  readonly quota: boolean;
  /** configure() itself threw: a refusal of the config is the config's fault whether or not the page was in the background. */
  readonly atConfigure: boolean;
  constructor(cause: unknown, atConfigure = false) {
    super(String(cause));
    this.quota = (cause as { name?: string } | null)?.name === 'QuotaExceededError';
    this.atConfigure = atConfigure;
  }
  /** Not the config's fault: a backgrounded page loses its codec (QuotaExceededError) or wakes up with the stall timer expired. Never counted against a rung. */
  get transient() {
    return this.quota || (this.hidden && !this.atConfigure);
  }
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'postique';
}

function toJpeg(c: HTMLCanvasElement) {
  return new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error('Could not make the image'))), 'image/jpeg', 0.97),
  );
}

/** Profile tile size: 1080×1440 is Instagram's 3:4 post, saved at twice that. */
export const TILE_OUT_W = 1080 * IMG_SCALE;
export const TILE_OUT_H = 1440 * IMG_SCALE;

/**
 * A story becomes one 4K image. A carousel becomes one 2160×2700 image per slide. A puzzle becomes
 * one 2160×2880 image per tile, listed in posting order: post 1 is the bottom-right tile, because
 * the last post lands top-left on a profile. `signal`: Cancel stops a carousel after the slide being made (CancelledError).
 */
export async function exportImages(input: RenderInput, onProgress: (p: number) => void = () => {}, signal?: AbortSignal): Promise<Exported[]> {
  // Every way of saving comes through here: a design's own faces are in, or no file is made.
  await input.template.ready?.(input.text);
  const base = `postique-${slug(input.template.name)}`;
  if (isPuzzle(input.template)) {
    const cols = input.template.puzzle?.cols ?? 3;
    const rows = inputLayout(input)?.rows ?? 3;
    const total = cols * rows;
    const out: Exported[] = [];
    for (let post = 1; post <= total; post++) {
      // Position on the profile, counted from the top-left, where the newest post sits.
      const pos = total - post;
      const c = document.createElement('canvas');
      c.width = TILE_OUT_W;
      c.height = TILE_OUT_H;
      renderFrame(c, input, STILL_TIME, { x: (pos % cols) * TILE_W, y: Math.floor(pos / cols) * TILE_H, w: TILE_W, h: TILE_H });
      out.push({ blob: await toJpeg(c), name: `${base}-post-${post}-of-${total}.jpg`, type: 'image/jpeg' });
      c.width = 0;
      onProgress(post / total);
      await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  }
  if (!isCarousel(input.template)) {
    const c = document.createElement('canvas');
    c.width = OUT_W * IMG_SCALE;
    c.height = OUT_H * IMG_SCALE;
    renderFrame(c, input, STILL_TIME);
    const blob = await toJpeg(c);
    onProgress(1);
    return [{ blob, name: `${base}.jpg`, type: 'image/jpeg' }];
  }
  const pages = inputPages(input);
  const out: Exported[] = [];
  // One canvas for every slide (renderFrame clears it), freed at the end: ten 2160×2700 canvases at once would be about 230 MB.
  const c = document.createElement('canvas');
  c.width = 1080 * IMG_SCALE;
  c.height = Math.round(((input.template.seq?.slideH ?? SLIDE_H) / SLIDE_H) * 1350) * IMG_SCALE;
  // A post that can reach ten slides numbers its files 01…10, so a gallery or a share sheet lists them in order.
  const pad = input.template.seq ? 2 : 1;
  try {
    for (let i = 0; i < pages; i++) {
      if (signal?.aborted) throw new CancelledError();
      renderSlide(c, input, i);
      out.push({ blob: await toJpeg(c), name: `${base}-${String(i + 1).padStart(pad, '0')}.jpg`, type: 'image/jpeg' });
      onProgress((i + 1) / pages);
      // Let the page breathe between slides, so the progress bar keeps moving.
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    c.width = 0;
  }
  return out;
}

/** Best format MediaRecorder can record. MP4 first: WhatsApp and Instagram do not take WebM. */
function recorderFormat(): { mime: string; ext: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const options: [string, 'mp4' | 'webm'][] = [
    ['video/mp4;codecs=avc1.640028', 'mp4'],
    ['video/mp4;codecs=avc1.42E01F', 'mp4'],
    ['video/mp4;codecs=avc1', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm;codecs=vp8', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [mime, ext] of options) if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
  return null;
}

/** What the Save sheet will make: frame-by-frame encoding always gives MP4, whatever MediaRecorder offers. */
export function videoFormat(): { mime: string; ext: 'mp4' | 'webm' } | null {
  const rec = recorderFormat();
  if (taken && rec?.ext !== 'mp4') return { mime: mimeOf(taken), ext: 'mp4' };
  // Rung B always gives MP4 too (in the app, where MediaRecorder offers WebM on exactly these phones).
  if (!taken && rungBReady && rec?.ext !== 'mp4') return { mime: 'video/mp4', ext: 'mp4' };
  return rec;
}

/* ---------- Frame-by-frame export: WebCodecs H.264 into an MP4, no real-time wait ---------- */

const KEY_EVERY = 2 * FPS;
/** Frames waiting in the encoder before the loop pauses. */
const MAX_QUEUE = 4;
/** An encoder with frames in it that gives nothing back for this long is stuck: give up and record in real time. */
const STALL_MS = 5000;
/** Frames drawn between pauses that let the page paint the progress bar. */
const YIELD_EVERY = 8;
/**
 * The H.264 ladder (B-042a, D-051 slow path). Cheap encoders often refuse High profile or the 1080×1920 portrait size, so the probe walks down
 * these rungs and keeps the first the browser says it can encode. Every rung makes the same file: MP4, H.264, 30 fps, PTS = i/30, the same AAC.
 *   1-3  1080×1920 portrait, High / Main / Baseline (rung 1 is the one this app always used)
 *   4    1920×1080 landscape with the first profile that passes: frames are drawn turned 90° and the MP4 says "rotate 90°", so players show portrait
 *   5    720×1280 portrait with the first profile that passes (smaller bitrate)
 * Rung B (B-042b, the app only) is for phones where none of these passes: the frames are encoded as VP8 into a WebM, which the phone's own
 * H.264 + AAC encoders turn into the same MP4 (src/platform/transcode.ts, android/.../VideoTranscodePlugin.java).
 */
export type VideoRung = { rung: 1 | 2 | 3 | 4 | 5 | 'B'; codec: string; width: number; height: number; rotated: boolean };
/** The slow path's intermediate: VP8 (libvpx inside Chrome, there wherever WebCodecs is) at the full 1080×1920. */
const RUNG_B: VideoRung = { rung: 'B', codec: 'vp8', width: OUT_W, height: OUT_H, rotated: false };

/** Level 4.0 in every profile: 1080×1920 (and 1920×1080) at 30 fps is 8160 macroblocks, under its 8192 limit. */
const PROFILES = [
  { codec: 'avc1.640028', name: 'High' },
  { codec: 'avc1.4D0028', name: 'Main' },
  { codec: 'avc1.42E028', name: 'Baseline' },
] as const;
const RUNGS = [1, 2, 3, 4, 5] as const;
type H264Rung = (typeof RUNGS)[number];

/** The configs one rung tries, in order (rungs 4 and 5 try the three profiles). */
function rungConfigs(rung: H264Rung): VideoRung[] {
  if (rung <= 3) return [{ rung, codec: PROFILES[rung - 1].codec, width: OUT_W, height: OUT_H, rotated: false }];
  const rotated = rung === 4;
  return PROFILES.map(({ codec }) => ({ rung, codec, width: rotated ? OUT_H : 720, height: rotated ? OUT_W : 1280, rotated }));
}

/** M1.3: a rung of the (1080×1920-probed) ladder, sized for another canvas. 1080×1920 maps to itself, so Personal and 9:16 saves are unchanged. */
function fitRung(r: VideoRung, W: number, H: number): VideoRung {
  if (W === OUT_W && H === OUT_H) return r;
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  if (r.rung === 4) return { ...r, width: H, height: W };
  if (r.rung === 5) return { ...r, width: 720, height: even((720 * H) / W) };
  return { ...r, width: W, height: H };
}

const rungLabel = (r: VideoRung) => `${r.rung} ${PROFILES.find((p) => p.codec === r.codec)?.name ?? r.codec} ${r.width}x${r.height}${r.rotated ? ' rotated' : ''}`;
const mimeOf = (r: VideoRung) => (r.rung === 'B' ? 'video/webm;codecs=vp8' : `video/mp4;codecs=${r.codec}`);

/** The bitrate a rung really gets from a clip's 1080p budget (videoBudget.ts): scaled to the rung's picture size. */
const rungBps = (r: VideoRung, budget: number) => rungBitrate(budget, r.width * r.height);

/** `bitrate` is what the encoder is given; the support probe uses the rung's share of the 12 Mbps top. */
const encoderConfig = (r: VideoRung, bitrate = rungBps(r, VIDEO_BITRATE)): VideoEncoderConfig => ({
  codec: r.codec,
  width: r.width,
  height: r.height,
  bitrate,
  framerate: FPS,
  latencyMode: 'quality',
  ...(r.rung === 'B' ? {} : { avc: { format: 'avc' as const } }),
});

/**
 * Chromium (browsers and the Android WebView) and Safari 26 or newer. Firefox stays on MediaRecorder: its H.264
 * encoder has a bug (D-022). Everything else too, until it is tested.
 */
function webCodecsBrowser() {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/Firefox\/|FxiOS\//.test(ua)) return false;
  if (/Chrome\/|Chromium\//.test(ua)) return true;
  const safari = /Version\/(\d+)[\d.]* .*Safari\//.exec(ua);
  return !!safari && +safari[1] >= 26;
}

/**
 * The rung `?vrung=1..5|none|b` forces (dev builds and the CI test build only: a production build never reads the address). In the app, the measure panel's
 * "slow path test" switch (`slowForcedByHand`, only ever set from that panel) forces `b`, so the owner can try rung B on a phone that does not need it.
 */
let forced: string | null | undefined;
const forcedRung = (): H264Rung | 'none' | 'b' | undefined => {
  let v: string | null | undefined;
  if (import.meta.env.DEV || __PQ_TEST__) v = forced !== undefined ? forced : new URLSearchParams(location.search).get('vrung');
  else if (slowForcedByHand()) v = 'b';
  return v === 'none' || v === 'b' ? v : RUNGS.find((r) => String(r) === v);
};

/** The measure panel's "slow path test" switch (app only; the key and the code are compiled out of the website). */
export function slowForcedByHand(): boolean {
  if (!(__NATIVE_BUILD__ && isNative)) return false;
  try {
    return localStorage.getItem('pq-slow-test') === '1';
  } catch {
    return false; // no storage: not forced
  }
}
export function forceSlowByHand(on: boolean) {
  if (!__NATIVE_BUILD__) return;
  try {
    if (on) localStorage.setItem('pq-slow-test', '1');
    else localStorage.removeItem('pq-slow-test');
  } catch {
    /* storage may be blocked */
  }
  // The Save sheet asks again: the ladder and the slow path are probed from scratch.
  forceRung(null);
}

/**
 * Configs that said "supported" but then failed while encoding (configure error, stalled encoder, error mid-encode). Within the session the ladder
 * skips one at once. In localStorage (per browser build + user agent) a failure is only counted: from the second one the config is skipped for good,
 * so one unlucky take (a backgrounded tab that stalls) cannot lock a phone out of a rung that works.
 */
const BAD_KEY = 'pq-bad-h264';
const BAD_AFTER = 2;
const badConfigs = new Set<string>();
let badLoaded = false;
/** Runtime failures this session, newest last, for the measure panel and the Audio check. */
const runtimeFails: string[] = [];
const badId = () => `${__APP_BUILD__} ${navigator.userAgent}`;
const cfgKey = (r: VideoRung) => `${r.codec} ${r.width}x${r.height}`;
const storedFails = (): Record<string, number> => {
  try {
    const o = JSON.parse(localStorage.getItem(BAD_KEY) || 'null');
    return o?.id === badId() && o.fails && typeof o.fails === 'object' ? o.fails : {};
  } catch {
    return {}; // no storage: the session list is enough
  }
};
function bad() {
  if (!badLoaded) {
    badLoaded = true;
    for (const [k, n] of Object.entries(storedFails())) if (n >= BAD_AFTER) badConfigs.add(k);
  }
  return badConfigs;
}
function markBad(r: VideoRung) {
  bad().add(cfgKey(r));
  try {
    const fails = storedFails();
    fails[cfgKey(r)] = (fails[cfgKey(r)] ?? 0) + 1;
    localStorage.setItem(BAD_KEY, JSON.stringify({ id: badId(), fails }));
  } catch {
    /* ignore */
  }
}

/** The rung the Save sheet's probe settled on (null: none works, or not probed yet). */
let taken: VideoRung | null = null;
let ladder: Promise<VideoRung | null> | undefined;
/** Bumped by forceRung(): a probe that was still asking when the rung was forced must not overwrite the newer answer. */
let ladderGen = 0;

/**
 * Forces a rung (1..5), `none`, or `null` for the real probe again. Dev and test builds only (the QA harness and the CI hook call it);
 * a production build ignores it. The next probe starts over.
 */
export function forceRung(v: string | null) {
  forced = v;
  // A fresh start for the QA: no remembered failures either (the list lives in localStorage). Dev and test builds only: it never wipes a user's list.
  if (import.meta.env.DEV || __PQ_TEST__) {
    badConfigs.clear();
    badLoaded = true;
    runtimeFails.length = 0;
    try {
      localStorage.removeItem(BAD_KEY);
    } catch {
      /* ignore */
    }
  }
  ladderGen++;
  taken = null;
  ladder = undefined;
  rungB = undefined;
  rungBReady = false;
  if (import.meta.env.DEV || __PQ_TEST__) slowFails = 0;
}

/** Asks the browser which rung it can encode, once; later calls share the answer. Logs every config tried (measure panel, audio check). */
export function probeLadder(): Promise<VideoRung | null> {
  return (ladder ??= (async () => {
    const gen = ladderGen;
    const t0 = performance.now();
    const tried: { label: string; supported: boolean | string }[] = [];
    let found: VideoRung | null = null;
    const force = forcedRung();
    const skipped: string[] = [];
    if (webCodecsBrowser() && force !== 'none' && force !== 'b') {
      for (const cfg of (force ? [force] : RUNGS).flatMap(rungConfigs)) {
        // A forced rung is always asked (the QA forces rungs on purpose); otherwise a config that failed while encoding is not tried again.
        if (!force && bad().has(cfgKey(cfg))) {
          skipped.push(rungLabel(cfg));
          continue;
        }
        let supported: boolean | string;
        try {
          supported = !!(await VideoEncoder.isConfigSupported(encoderConfig(cfg))).supported;
        } catch (e) {
          supported = `error ${String(e).slice(0, 60)}`;
        }
        tried.push({ label: rungLabel(cfg), supported });
        if (supported === true) {
          found = cfg;
          break;
        }
      }
    }
    const ms = performance.now() - t0;
    const answers = tried.map((t) => `${t.label} ${t.supported}`);
    if (gen === ladderGen) {
      taken = found;
      noteLadder({ tried: answers, taken: found ? rungLabel(found) : '', ms, skipped, fails: [...runtimeFails] });
    }
    console.info(`[postique] H.264 ladder: ${found ? rungLabel(found) : 'none'} in ${ms.toFixed(0)} ms; tried ${answers.join(', ') || 'nothing'}${skipped.length ? `; skipped (failed before) ${skipped.join(', ')}` : ''}`);
    return found;
  })());
}

/**
 * A rung that passed `isConfigSupported` failed while encoding: remember it as bad and probe again, so the next take (and every later Save) starts
 * on the next rung. Returns the rung now taken (null: none left).
 */
function demote(r: VideoRung, e: unknown): Promise<VideoRung | null> {
  runtimeFails.push(`runtime fail ${rungLabel(r)}: ${String(e).slice(0, 80)}`);
  console.warn(`[postique] runtime fail ${rungLabel(r)}:`, e);
  markBad(r);
  ladderGen++;
  ladder = undefined;
  return probeLadder();
}

/** The rung in use (null until `probeLadder()` has settled, and when no rung works). */
export const currentRung = () => taken;

/**
 * The slow path's native half. The CI test build (and `npm run dev`) can put a stand-in on `window.__pqTranscode` (an object: used as the backend; null:
 * "this APK has no plugin"); otherwise only the app has one. Never in the website's build.
 */
async function transcodeBackend(): Promise<TranscodeBackend | null> {
  if (import.meta.env.DEV || __PQ_TEST__) {
    const stub = (window as { __pqTranscode?: TranscodeBackend | null }).__pqTranscode;
    if (stub !== undefined) return stub;
  }
  if (!(__NATIVE_BUILD__ && isNative)) return null;
  return (await import('../platform/transcode')).backend();
}

/** Rung B can run: WebCodecs VP8 works here and the app's transcode plugin is there. Asked once per probe; the answer is logged for the measure panel. */
let rungB: Promise<TranscodeBackend | null> | undefined;
/** Set once the slow path has been probed and works (the Save sheet reads `videoFormat()` after `probeWebCodecs()` settled). */
let rungBReady = false;
/**
 * Takes on the slow path that failed for a reason of its own (not a cancel, not a full disk) this session. From the second one rung B is given up for the
 * session: the next probe says no, so the Save sheet stops promising music and the save goes the way it did before rung B existed.
 */
const MAX_SLOW_FAILS = 2;
let slowFails = 0;
function probeRungB(): Promise<TranscodeBackend | null> {
  return (rungB ??= (async () => {
    const gen = ladderGen;
    // Only where H.264 is out of reach (or forced): a phone that has a rung never asks.
    const f = forcedRung();
    if (slowFails >= MAX_SLOW_FAILS || !webCodecsBrowser() || f === 'none' || (f && f !== 'b')) return null;
    // VP8 is only asked where the plugin is (a phone without it never needs the answer).
    const be = await transcodeBackend();
    const vp8: boolean | string = be
      ? await VideoEncoder.isConfigSupported(encoderConfig(RUNG_B, 20_000_000)).then(
          (r) => !!r.supported,
          (e) => `error ${String(e).slice(0, 60)}`,
        )
      : false;
    noteTranscodeInfo({ plugin: be ? `v${be.info.version}` : 'none', vp8, encoders: be?.info.encoders ?? [] });
    console.info(`[postique] slow path (rung B): plugin ${be ? 'v' + be.info.version : 'none'}, VP8 ${vp8}`);
    const ready = !!be && vp8 === true;
    // A probe that was still asking when forceRung() started over must not overwrite the newer answer.
    if (gen === ladderGen) rungBReady = ready;
    return ready ? be : null;
  })());
}

/**
 * Whether rung B is the way to save: no H.264 rung works (or rung B is forced) and the app can finish a WebM. `probeLadder()` first, so a phone that
 * has a rung never loads the plugin. Resolves the backend, or null.
 */
async function slowPath(): Promise<TranscodeBackend | null> {
  return (await probeLadder()) ? null : probeRungB();
}

/**
 * Whether this phone can save a Reel with its music inside: some H.264 rung works, or the app's slow path (rung B) does. What the Save sheet's
 * "with music" words depend on. Boolean view of the probes.
 */
export async function probeWebCodecs(): Promise<boolean> {
  return !!(await probeLadder()) || !!(await slowPath());
}

/**
 * Draws and encodes every frame at an exact 30 fps timestamp, so the file is smooth however slowly the phone draws.
 * `draw(t)` paints the frame at `t` seconds on `c`. Mediabunny (loaded only now) packs the encoded frames into the MP4.
 */
async function recordFrames(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  bitrate: number,
  rung0: VideoRung,
  audio?: PreparedAudio,
  exact = false,
  signal?: AbortSignal,
): Promise<Recorded> {
  const rung = fitRung(rung0, c.width, c.height);
  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, EncodedVideoPacketSource, EncodedPacket } = await import('mediabunny');
  const total = Math.max(1, Math.round(seconds * FPS));
  const target = new BufferTarget();
  // Rung B makes a video-only WebM with VP8 (no audio, no rotation: the phone's transcoder does the rest); every other rung an MP4 with H.264.
  const webm = rung.rung === 'B';
  const output = new Output({ format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new EncodedVideoPacketSource(webm ? 'vp8' : 'avc');
  // The turned rung (4) draws landscape frames; the track says "rotate 90°" so every player shows the portrait picture.
  output.addVideoTrack(source, { frameRate: FPS, ...(rung.rotated ? { rotation: 90 as const } : {}) });
  // The rotation and the scaling below assume a 1080-wide portrait canvas (1920 high, or 1350 for a 4:5 clip, M1.3); anything else falls back to the real-time recorder (encodeOnce catches this).
  if (c.width !== OUT_W || (c.height !== OUT_H && c.height !== FEED_H)) throw new Error(`The frame canvas is ${c.width}x${c.height}, the ladder expects ${OUT_W}x${OUT_H} or ${OUT_W}x${FEED_H}`);
  // Rungs whose picture size is not the canvas's (4: turned, 5: smaller) copy each frame onto their own canvas first.
  const stage = rung.rotated || rung.width !== c.width ? document.createElement('canvas') : undefined;
  const stageGc = stage && Object.assign(stage, { width: rung.width, height: rung.height }).getContext('2d', { alpha: false })!;
  // Set once: drawImage leaves the transform alone. (0,-1,1,0,0,H) maps the portrait point (x, y) to (y, H - x): turned 90° counter-clockwise, which a "rotate 90° clockwise" track undoes. Exact, no resampling.
  // The turned copy moves whole pixels, so smoothing is off (nearest-neighbour: exact, 2.5x cheaper). The 720p copy keeps the default quality: 'medium' and 'high' came out pixel-identical and 2.5x slower here.
  if (stageGc && rung.rotated) {
    stageGc.setTransform(0, -1, 1, 0, 0, rung.height);
    stageGc.imageSmoothingEnabled = false;
  }
  const toStage = () => (rung.rotated ? stageGc?.drawImage(c, 0, 0) : stageGc?.drawImage(c, 0, 0, rung.width, rung.height));
  // The soundtrack (music R1, W3b): decoded, faded and scaled already (`audio`); Mediabunny encodes it to AAC as a second track of the MP4.
  const audioSrc = audio ? (await import('./audioExport')).aacSource() : undefined;
  if (audioSrc) output.addAudioTrack(audioSrc);

  // Was the page in the background during the take? Then a failure says nothing about the rung (see CodecError.transient).
  let wasHidden = document.hidden;
  const onVisibility = () => void (document.hidden && (wasHidden = true));
  document.addEventListener('visibilitychange', onVisibility);

  let failure: unknown;
  // Ends whatever the loop is waiting for (a free slot in the encoder, the final flush) when something goes wrong.
  let wake: (() => void) | undefined;
  let stopWaiting!: (e: unknown) => void;
  const failed = new Promise<never>((_, reject) => (stopWaiting = reject));
  failed.catch(() => {});
  const fail = (e: unknown) => {
    if (failure !== undefined) return;
    failure = e instanceof AudioError ? e : new CodecError(e);
    stopWaiting(failure);
    wake?.();
  };
  let encoded = 0;
  let submitted = 0;
  let outputs = 0;
  let lastOutput = performance.now();
  let muxing = Promise.resolve();
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      outputs++;
      lastOutput = performance.now();
      muxing = muxing
        .then(() => source.add(EncodedPacket.fromEncodedChunk(chunk), meta))
        .then(() => onProgress(Math.min(1, ++encoded / total)))
        .catch(fail);
    },
    error: fail,
  });
  // The encoder sometimes just stops (a hardware encoder that hangs). Frames went in, nothing came out for STALL_MS: fail.
  const watchdog = setInterval(() => {
    if (submitted > outputs && performance.now() - lastOutput > STALL_MS) fail(new Error('The video encoder stopped answering'));
  }, 500);
  try {
    await output.start();
    const config = encoderConfig(rung, exact ? bitrate : rungBps(rung, bitrate));
    try {
      encoder.configure(config);
    } catch (e) {
      throw new CodecError(e, true);
    }
    const start = performance.now();
    // The audio goes in alongside the video loop (not awaited here): the muxer holds a track back until the other one has caught up.
    const audioDone = audioSrc && audio ? audioSrc.add(audio.buffer).then(() => audioSrc.close()).catch((e) => Promise.reject(new AudioError(String(e)))) : Promise.resolve();
    audioDone.catch(fail);
    for (let i = 0; i < total; i++) {
      if (failure) throw failure;
      if (signal?.aborted) throw new CancelledError();
      // Wait while the encoder is behind, so frames do not pile up in memory.
      while (encoder.encodeQueueSize > MAX_QUEUE) {
        await new Promise<void>((r) => {
          wake = r;
          encoder.addEventListener('dequeue', () => r(), { once: true });
        });
        if (failure) throw failure;
        if (signal?.aborted) throw new CancelledError();
      }
      draw(i / FPS);
      toStage();
      const frame = new VideoFrame(stage ?? c, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      try {
        // The clock for "no output" starts when the encoder gets its first frame after being empty.
        if (submitted === outputs) lastOutput = performance.now();
        submitted++;
        try {
          encoder.encode(frame, { keyFrame: i % KEY_EVERY === 0 });
        } catch (e) {
          throw new CodecError(e);
        }
      } finally {
        frame.close();
      }
      // Let the page paint the progress bar and the encoder hand back its output.
      if (i % YIELD_EVERY === YIELD_EVERY - 1) await new Promise((r) => setTimeout(r, 0));
    }
    await Promise.race([encoder.flush().catch((e) => Promise.reject(new CodecError(e))), failed]);
    await Promise.race([Promise.all([muxing, audioDone]), failed]);
    if (failure) throw failure;
    await output.finalize();
    const ms = performance.now() - start;
    const type = webm ? 'video/webm' : 'video/mp4';
    const blob = new Blob([target.buffer!], { type });
    // The slow path reports the whole save (with the transcode) itself.
    if (!webm) noteRecording({ path: 'webcodecs', mime: mimeOf(rung), rung: rungLabel(rung), seconds, frames: total, bitrate: config.bitrate!, bytes: blob.size, encodeFps: (total * 1000) / ms });
    onProgress(1);
    return { blob, ext: webm ? 'webm' : 'mp4', type, encoder: 'webcodecs', audio: audio ? audio.path : 'none', bitrate: config.bitrate, ms };
  } catch (e) {
    await output.cancel().catch(() => {});
    if (e instanceof CodecError) e.hidden = wasHidden;
    throw e;
  } finally {
    document.removeEventListener('visibilitychange', onVisibility);
    clearInterval(watchdog);
    if (encoder.state !== 'closed') encoder.close();
    if (stage) stage.width = 0;
  }
}

/** How many rungs one save (both its takes) may give up on and move down from before it falls back to the real-time recorder. */
const MAX_DEMOTIONS = 2;
/**
 * What one save has used up or holds so far: shared by its first take and its size retry, so the retry cannot demote twice more, and on the slow path
 * (B-042b) cannot render again (it re-runs the staged WebM at a lower bitrate).
 */
type SaveCtx = {
  demotions: number;
  /** The slow path's files in the app cache, kept until the save ends (`record` closes them, whatever happens). */
  tc?: TranscodeSession;
  /** The song is staged for the transcode and has not failed yet. */
  tcAudio?: boolean;
  signal?: AbortSignal;
  /** Called when the slow path starts, so the Save sheet can say "this phone takes a little longer" and offer Cancel. */
  onSlow?: () => void;
};

/** The slow path's progress: the frames are 0..60 %, copying the files to the app cache up to 65 %, the transcode the rest. */
const FRAMES_END = 0.6;
const STAGE_END = 0.65;
/** The VP8 WebM is held in memory and copied once: kept to this size (long clips get a lower bitrate, which the final 15 MB cap makes lossless in practice). */
const WEBM_MAX_BYTES = 48_000_000;
const webmBitrate = (seconds: number) => Math.max(6_000_000, Math.min(20_000_000, Math.floor((WEBM_MAX_BYTES * 8) / Math.max(seconds, 0.001))));

/**
 * One take on the slow path (rung B, B-042b): the frames go through WebCodecs VP8 into a WebM (exact timestamps, high bitrate, video only), which with
 * the song as WAV is handed to the phone's transcoder: H.264 + AAC on the platform encoders, an MP4 back. A second take (the size retry) reuses the
 * staged files, so nothing is drawn again. If the song makes the transcode fail, the same WebM is finished without it ("encoder"): the picture is kept.
 */
async function recordViaTranscode(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  bitrate: number,
  audio: PreparedAudio | undefined,
  be: TranscodeBackend,
  ctx: SaveCtx,
): Promise<Recorded> {
  ctx.onSlow?.();
  // A Cancel pressed between two takes (the size retry) has no listener to hear it.
  if (ctx.signal?.aborted) throw new CancelledError();
  const frames = Math.max(1, Math.round(seconds * FPS));
  // Cancel ends whatever is running (the frame loop checks the signal itself).
  const onAbort = () => ctx.tc?.cancel();
  ctx.signal?.addEventListener('abort', onAbort);
  // The backend's errors carry a `code` (transcodeApi.ts): checked by that, not by class, so a stand-in backend needs no import from the app.
  const codeOf = (e: unknown) => (e as { code?: string } | null)?.code;
  const asCancel = (e: unknown) => (codeOf(e) === 'cancelled' ? new CancelledError() : e);
  try {
    let frameMs = 0;
    let webmBytes = 0;
    if (!ctx.tc) {
      const webm = await recordFrames(c, seconds, draw, (p) => onProgress(FRAMES_END * p), webmBitrate(seconds), RUNG_B, undefined, true, ctx.signal);
      frameMs = webm.ms ?? 0;
      webmBytes = webm.blob.size;
      const wav = audio ? (await import('./audioExport')).wavOf(audio.buffer) : null;
      const session = be.open();
      ctx.tc = session;
      ctx.tcAudio = !!wav;
      if (ctx.signal?.aborted) throw new CancelledError();
      await session.stage(webm.blob, wav, (p) => onProgress(FRAMES_END + (STAGE_END - FRAMES_END) * p));
    } else {
      onProgress(STAGE_END);
    }
    const session = ctx.tc;
    const run = (withAudio: boolean) => session.run({ bitrate, audio: withAudio, onProgress: (p) => onProgress(STAGE_END + (1 - STAGE_END) * p) });
    let out: Awaited<ReturnType<typeof run>>;
    let audioWhy: AudioWhy | undefined = audio && !ctx.tcAudio ? 'encoder' : undefined;
    try {
      out = await run(!!ctx.tcAudio);
    } catch (e) {
      // A full disk or a cancel is the same without the song.
      if (codeOf(e) === 'cancelled' || codeOf(e) === 'disk') throw e;
      if (ctx.tcAudio && (e as { audio?: boolean }).audio === true) {
        // The song is what the transcoder cannot take (an odd WAV, an encoder without AAC): the picture is still good, so it is finished without it, and the result says so.
        console.warn('[postique] the song could not be transcoded, finishing the Reel without it', e);
        ctx.tcAudio = false;
        audioWhy = 'encoder';
        out = await run(false);
      } else {
        // Anything else may be a hiccup (the codec busy, the app in the background): once more, with the song. A Reel never loses its music unless the song itself is the problem.
        console.warn('[postique] the transcode failed, trying once more', e);
        out = await run(!!ctx.tcAudio);
      }
    }
    if (ctx.signal?.aborted) throw new CancelledError();
    if (out.frames && out.frames !== frames) console.warn(`[postique] the transcode wrote ${out.frames} frames, the clip has ${frames}`);
    const picture = `${out.width}x${out.height}${out.rotation ? ` turned ${out.rotation}°` : ''}${out.fallbacks ? ` (changed by the transcoder: ${out.fallbacks})` : ''}`;
    if (out.fallbacks || out.rotation || out.width !== c.width || out.height !== c.height) console.warn(`[postique] the transcoder changed the picture: ${picture}`);
    noteRecording({
      path: 'transcode',
      mime: 'video/mp4',
      rung: 'B vp8 → h264',
      seconds,
      frames: out.frames || frames,
      bitrate,
      bytes: out.blob.size,
      encodeFps: frameMs ? (frames * 1000) / frameMs : 0,
      webmBytes,
      transcodeMs: out.ms,
      encoder: `${out.encoderName} + ${out.audioEncoderName || 'no audio'}`,
      picture,
    });
    onProgress(1);
    return { blob: out.blob, ext: 'mp4', type: 'video/mp4', encoder: 'transcode', audio: ctx.tcAudio ? 'native' : 'none', ...(audioWhy ? { audioWhy } : {}), bitrate };
  } catch (e) {
    throw asCancel(e);
  } finally {
    ctx.signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * One take on rung B, or null when rung B is not available. A page that went to the background while the frames were drawn (or a codec the OS took back)
 * is not rung B's fault: that take is tried once more. Any other failure counts against rung B (MAX_SLOW_FAILS), except a full disk.
 */
async function slowTake(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  bitrate: number,
  audio: PreparedAudio | undefined,
  ctx: SaveCtx,
): Promise<Recorded | null> {
  const be = await probeRungB();
  if (!be) return null;
  for (let again = false; ; again = true) {
    try {
      return await recordViaTranscode(c, seconds, draw, onProgress, bitrate, audio, be, ctx);
    } catch (e) {
      if (e instanceof CancelledError) throw e;
      if (e instanceof CodecError && e.transient && !again) {
        console.warn('[postique] the slow path was interrupted (page in the background or codec reclaimed), trying it once more', e);
        onProgress(0);
        continue;
      }
      console.warn('[postique] the slow path failed', e);
      if ((e as { code?: string }).code !== 'disk' && ++slowFails >= MAX_SLOW_FAILS) {
        // Given up for this session: the next probe says no (the Save sheet stops promising music).
        rungB = undefined;
        rungBReady = false;
      }
      throw e;
    }
  }
}

/**
 * One take at `bitrate` (the clip's 1080p budget; `exact`: the encoder's own bitrate, used as is): frame by frame where the browser can, otherwise
 * (or if that fails part-way) in real time. A rung that passed the probe but fails while encoding (configure error, stalled encoder, error mid-encode)
 * is remembered as bad and the take starts again on the next rung, twice at most per save; then the real-time recorder takes over. A forced rung never moves.
 * A failure while the page was in the background (or a QuotaExceededError: the OS took the codec back) is not the rung's fault: it is not remembered, and the
 * take is tried once more on the same rung before the real-time recorder takes over.
 * The real-time recorder's file is silent: with music asked for, the reason is "no-h264" only when no rung is left; if a rung is left (the take just gave up, or
 * the failure was not the rung's) it is "encoder", which offers Try again.
 */
async function encodeOnce(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  bitrate: number,
  audio?: PreparedAudio,
  exact = false,
  ctx: SaveCtx = { demotions: 0 },
): Promise<Recorded> {
  // The size retry of a slow-path save re-runs the staged files: no H.264 re-render first (a failure here is the caller's to catch: the first take stays).
  if (ctx.tc) {
    const r = await slowTake(c, seconds, draw, onProgress, bitrate, audio, ctx);
    if (r) return r;
  }
  let rung = await probeLadder();
  // A background failure is tried once more on the same rung (per take, and again after a move down a rung).
  let sameRungRetried = false;
  let withAudio = audio;
  let audioWhy: AudioWhy | undefined;
  let lastError: unknown;
  while (rung) {
    try {
      return { ...(await recordFrames(c, seconds, draw, onProgress, bitrate, rung, withAudio, exact, ctx.signal)), ...(audioWhy ? { audioWhy } : {}) };
    } catch (e) {
      if (e instanceof CancelledError) throw e;
      if (e instanceof AudioError && withAudio) {
        // The sound could not be made: the picture is still taken frame by frame, without it, and the result says so.
        console.warn('[postique] the music could not be encoded, saving the Reel without it', e);
        withAudio = undefined;
        audioWhy = 'encoder';
        onProgress(0);
        continue;
      }
      lastError = e;
      onProgress(0);
      // Only the encoder's own failures say anything about the rung (not a drawing error, nor a forced rung, which is a test tool).
      if (forcedRung() || !(e instanceof CodecError)) {
        console.warn('WebCodecs export failed, recording in real time instead', e);
        break;
      }
      if (e.transient) {
        runtimeFails.push(`runtime fail ${rungLabel(rung)} (page in the background or codec reclaimed, not counted): ${String(e).slice(0, 60)}`);
        if (!sameRungRetried) {
          sameRungRetried = true;
          console.warn(`[postique] ${rungLabel(rung)} failed while the page was in the background, trying it once more`, e);
          continue;
        }
        console.warn('WebCodecs export failed again, recording in real time instead', e);
        break;
      }
      // This config does not work on this phone. Past the save's budget the take gives up (and marks nothing more); otherwise it is remembered
      // as bad and the take starts again one rung down, so later saves do not repeat it either.
      if (ctx.demotions >= MAX_DEMOTIONS) {
        console.warn('WebCodecs export failed, recording in real time instead', e);
        break;
      }
      ctx.demotions++;
      rung = await demote(rung, e);
      sameRungRetried = false;
      if (rung) console.warn(`[postique] trying the next rung: ${rungLabel(rung)}`);
      else console.warn('WebCodecs export failed and no rung is left, recording in real time instead', e);
    }
  }
  // Rung B (B-042b, the app only): no H.264 rung works (or the ones that did gave up), so the frames are encoded as VP8 and finished by the phone's own
  // H.264 + AAC encoders. A drawing error is not the codec's: it would fail the same way here.
  let slowTried = false;
  if (lastError === undefined || lastError instanceof CodecError) {
    try {
      const r = await slowTake(c, seconds, draw, onProgress, bitrate, audio, ctx);
      slowTried = !!r;
      if (r) return r;
    } catch (e) {
      if (e instanceof CancelledError) throw e;
      slowTried = true;
      lastError = e;
      onProgress(0);
      // A WebM never reaches the app's gallery (WhatsApp and Instagram refuse it): only a recorder that makes an MP4 may take over; otherwise "Try again".
      if (recorderFormat()?.ext !== 'mp4') throw e;
    }
  }
  if (lastError !== undefined && !recorderFormat()) throw lastError;
  // The real-time recorder makes a silent file: music needs the frame-by-frame path (spike S2: a mixed MediaRecorder track breaks the sync).
  const why = audioWhy ?? (audio ? (rung || slowTried ? 'encoder' : 'no-h264') : undefined);
  return { ...(await recordRealtime(c, seconds, draw, onProgress, bitrate, ctx.signal)), audio: 'none', ...(why ? { audioWhy: why } : {}) };
}

/**
 * Saves the video, kept to MAX_VIDEO_BYTES (WhatsApp's media limit, D-045): the bitrate is picked from the clip's length first, and a file
 * that still comes out too big is encoded once more at 80% of that. The size never fails an export: if the second take fails, the first stays.
 */
async function record(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  music?: Music,
  opts: SaveOpts = {},
): Promise<Recorded> {
  const ctx: SaveCtx = { demotions: 0, ...opts };
  try {
    return await recordTakes(c, seconds, draw, onProgress, music, ctx);
  } finally {
    // The slow path's files (WebM, WAV, MP4) in the app cache: gone whether the save worked, failed or was cancelled.
    await ctx.tc?.close();
  }
}

/** What a caller of exportVideo / exportSwipeVideo can add: a way to cancel, and a call when the slow path starts. */
export type SaveOpts = { signal?: AbortSignal; onSlow?: () => void };

async function recordTakes(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  music: Music | undefined,
  ctx: SaveCtx,
): Promise<Recorded> {
  // The song's section is decoded once, for both takes. A song that cannot be read or encoded saves the Reel silent, and the result says why.
  let audio: PreparedAudio | undefined;
  let audioWhy: AudioWhy | undefined;
  if (music) {
    if (music.vol <= 0) audioWhy = 'muted';
    else {
      try {
        // On the slow path the phone encodes the AAC: the song is only decoded (no AAC encoder to load, probe or fail offline).
        const ae = await import('./audioExport');
        audio = (await slowPath()) ? await ae.prepareDecoded(music, seconds) : await ae.prepareAudio(music, seconds);
      } catch (e) {
        console.warn('[postique] the music could not be prepared, saving the Reel silent', e);
        audioWhy = 'encoder';
      }
    }
  }
  const mark = (r: Recorded): Recorded => (audioWhy && !r.audioWhy ? { ...r, audio: 'none', audioWhy } : r);
  // The audio track's bytes are part of the 15 MB: its bitrate comes off the video's budget.
  const bitrate = videoBitrate(seconds, audio ? AUDIO_BITRATE : 0);
  const first = mark(await encodeOnce(c, seconds, draw, onProgress, bitrate, audio, false, ctx));
  // The bitrate the encoder really got (a smaller rung scales the budget down), not the 1080p budget.
  const used = first.bitrate ?? bitrate;
  console.info(`[postique] video ${first.encoder}${first.encoder === 'webcodecs' && taken ? ` rung ${taken.rung}` : first.encoder === 'transcode' ? ' rung B' : ''} ${seconds.toFixed(1)} s at ${used} bps${audio ? ' + ' + first.audio : ''}: ${first.blob.size} bytes`);
  if (first.blob.size <= MAX_VIDEO_BYTES) return first;
  // 80% of what the first take really used, with no floor (the 720p rung's 3 Mbps floor would make a retry as big as the first take).
  const lower = retryBitrate(used);
  try {
    onProgress(0);
    const second = mark(await encodeOnce(c, seconds, draw, onProgress, lower, first.audioWhy ? undefined : audio, true, ctx));
    console.info(`[postique] video over ${MAX_VIDEO_BYTES} bytes, re-encoded at ${lower} bps: ${second.blob.size} bytes`);
    // The cap is what keeps WhatsApp Status and shares from failing: the take within it wins, even if its song was lost (the first take is over it, so a
    // second one within it always wins). Then, if neither fits, the smaller one (as always). A song lost in the retry is the retry's own failure ("encoder"), never
    // "this phone can't", because the first take just had it.
    const pick = second.blob.size <= MAX_VIDEO_BYTES || second.blob.size < first.blob.size ? second : first;
    return pick === second && audio && first.audio !== 'none' && second.audio === 'none' ? { ...second, audioWhy: 'encoder' } : pick;
  } catch (e) {
    if (e instanceof CancelledError) throw e;
    console.warn('[postique] video re-encode failed, keeping the first take', e);
    return first;
  }
}

/**
 * Records frames in real time (the fallback path). A hidden canvas is drawn every frame and captured as a video
 * stream. `draw(t)` paints the frame at `t` seconds; the take lasts `seconds` and takes as long.
 */
async function recordRealtime(
  c: HTMLCanvasElement,
  seconds: number,
  draw: (t: number) => void,
  onProgress: (p: number) => void,
  bitrate: number,
  signal?: AbortSignal,
): Promise<Recorded> {
  const fmt = recorderFormat();
  if (!fmt) throw new Error('This browser cannot record video. Try Chrome or Safari.');
  // Some browsers only capture canvases that are in the page.
  c.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:18px;opacity:0;pointer-events:none';
  document.body.appendChild(c);
  draw(0);

  const stream = c.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: bitrate });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((res) => (rec.onstop = () => res()));

  rec.start(250);
  const start = performance.now();
  // Frames that came more than 50 ms after the one before: the phone could not keep up with real time.
  let prev = 0;
  let frames = 0;
  let late = 0;
  await new Promise<void>((resolve) => {
    const tick = () => {
      const now = performance.now();
      if (prev && now - prev > 50) late++;
      prev = now;
      frames++;
      const t = (now - start) / 1000;
      draw(Math.min(t, seconds));
      onProgress(Math.min(1, t / seconds));
      if (t >= seconds + 0.15 || signal?.aborted) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  c.remove();
  if (signal?.aborted) throw new CancelledError();
  const type = fmt.mime.split(';')[0];
  const blob = new Blob(chunks, { type });
  noteRecording({ path: 'mediarecorder', mime: fmt.mime, seconds, frames, bitrate, bytes: blob.size, late });
  return { blob, ext: fmt.ext, type, encoder: 'mediarecorder', bitrate };
}

/** Records the template playing in real time. Takes as long as the video itself. */
/** `music`: a song, where to start and its volume; the Reel is saved with that section as sound (`Exported.audio` says what the file really holds). */
export async function exportVideo(input: RenderInput, onProgress: (p: number) => void, music?: Music, opts?: SaveOpts): Promise<Exported> {
  // Every way of saving comes through here: a design's own faces are in, or no file is made.
  await input.template.ready?.(input.text);
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  // A beat template's length comes from its plan (Short or Long, 240 to 600 frames), the others' from the template.
  const dur = inputSeconds(input);
  let r: Recorded;
  try {
    r = await record(c, dur, (t) => renderFrame(c, input, t, undefined, undefined, true), onProgress, music, opts);
  } finally {
    releaseTransitions(c);
  }
  return { blob: r.blob, name: `postique-${slug(input.template.name)}.${r.ext}`, type: r.type, encoder: r.encoder, ...(music ? { audio: r.audio ?? 'none', ...(r.audioWhy ? { audioWhy: r.audioWhy } : {}) } : {}) };
}

/**
 * Motion video of a Creator doc post (M1, D-077..D-080). 9:16 (Status / Story): ONE clip of every frame, n × T(n) s ≤ 24 s (M1.2). 4:5: one clip per
 * slide at T(1) = 5 s, never stitched. A clip starts and ends on the settle pose (= the still), frame to frame is a 0.3 s cross-cut, the last frame
 * dissolves into frame 0, so the loop is seamless. Silent unless `exportMotion` is given a song (9:16 only). `Look.motion` 'none' = no video.
 */
export type MotionClip = Exported & { seconds: number; webm: boolean };
export type MotionMusic = { beat: MotionBeat; src: Blob | ArrayBuffer; start: number; vol: number };
/** `music` = the song's beats (9:16 only; 4:5 clips stay silent and untimed). Every clip has its Schedule: preview, export and QA read the same one. */
export function motionPlan(input: RenderInput, music?: MotionBeat) {
  const cr = input.creator;
  const pages = inputPages(input);
  const feed = cr?.fmt === 'feed45';
  const H = feed ? FEED_H : OUT_H;
  const clips: number[][] = feed ? Array.from({ length: pages }, (_, i) => [i]) : [Array.from({ length: pages }, (_, i) => i)];
  const lvl = cr ? motionLevel(cr.look) : 'lively';
  const sched: Schedule[] = clips.map((l) => motionSchedule(l.length, lvl === 'none' ? 'lively' : lvl, feed ? undefined : music));
  return { H, clips, sched, seconds: sched.map((x) => x.frames / 30) };
}

/** The painter of one clip: `list` = the page numbers of its frames, in order, `sched` its Schedule (default: no song). `b` is the helper canvas of a cross-cut. Exported for the loop QA. */
export function motionPainter(input: RenderInput, c: HTMLCanvasElement, list: number[], sched?: Schedule) {
  const n = list.length;
  const level = motionLevel(input.creator!.look);
  const sch = sched ?? motionSchedule(n, level === 'none' ? 'lively' : level);
  const b = document.createElement('canvas');
  b.width = c.width;
  b.height = c.height;
  let a: HTMLCanvasElement | undefined; // the outgoing side of a slide / zoom (a dissolve draws over the canvas itself)
  const paint = (cv: HTMLCanvasElement, page: number, mo: MoClock | undefined, lt: number) =>
    renderFrame(cv, { ...input, creator: { ...input.creator!, ...(mo ? { mo } : {}) } }, lt, { x: page * SLIDE_W, w: SLIDE_W });
  const draw = (t: number) => {
    if (n > 1 && t >= sch.frames / 30 - 1e-6) return paint(c, list[0], undefined, 0); // the loop's last frame IS frame 0's settle pose
    const { i, lt, T, end, ch } = frameIn(sch, n, t);
    paint(c, list[i], { lt, T, first: i === 0, level }, lt);
    if (n < 2 || !ch || ch.len <= 0 || t < (end - ch.len) / 30 - 1e-9) return;
    // the cut: the next frame (or, after the last, frame 0 at rest) mixes in over the window, which ends exactly on `land`
    const u = (t - (end - ch.len) / 30) / (ch.len / 30);
    const next = i < n - 1 ? i + 1 : 0;
    const nt = frameIn(sch, n, i < n - 1 ? end / 30 : 0);
    paint(b, list[next], i < n - 1 ? { lt: t - end / 30, T: nt.T, first: false, level } : undefined, i < n - 1 ? t - end / 30 : 0);
    const g = c.getContext('2d')!;
    if (ch.type === 'fade' || ch.type === 'flash' || ch.type === 'glitch') return mixWindow(g, c.width, c.height, 'fade', undefined, u, c, b);
    if (!a) ((a = document.createElement('canvas')), (a.width = c.width), (a.height = c.height));
    a.getContext('2d')!.drawImage(c, 0, 0);
    mixWindow(g, c.width, c.height, ch.type, ch.dir, u, a, b);
  };
  return { draw, free: () => ((b.width = 0), a && (a.width = 0)) };
}

/** The motion video of a Creator post. With `music` the 9:16 clip carries the song (audio from its start, faded out at the end); a song that cannot be decoded or muxed gives a silent video, never a failed share. */
export async function exportMotion(input: RenderInput, onProgress: (p: number) => void, opts?: SaveOpts, music?: MotionMusic): Promise<MotionClip[]> {
  const { H, clips, seconds, sched } = motionPlan(input, music?.beat);
  const base = `postique-${slug(input.template.name)}`;
  const out: MotionClip[] = [];
  const total = seconds.reduce((a, b) => a + b, 0);
  let done = 0;
  for (let k = 0; k < clips.length; k++) {
    const c = document.createElement('canvas');
    c.width = OUT_W;
    c.height = H;
    const painter = motionPainter(input, c, clips[k], sched[k]);
    try {
      const r = await record(c, seconds[k], painter.draw, (p) => onProgress((done + p * seconds[k]) / total), music && sched[k].music ? { src: music.src, start: music.start, vol: music.vol } : undefined, opts);
      done += seconds[k];
      out.push({ blob: r.blob, name: `${base}${clips.length > 1 ? `-${String(k + 1).padStart(2, '0')}` : ''}.${r.ext}`, type: r.type, encoder: r.encoder, seconds: seconds[k], webm: r.ext === 'webm', ...(r.audio ? { audio: r.audio } : {}), ...(r.audioWhy ? { audioWhy: r.audioWhy } : {}) });
    } finally {
      painter.free();
      c.width = 0;
    }
  }
  return out;
}

/** Any drawing as a video (the audio QA draws its own flash frames with this). */
export const recordClip = record;

/* ---------- Swipe video: a carousel panning slide by slide inside a plain feed-post mock ---------- */

const SWIPE_HOLD = 1.2;
const SWIPE_PAN = 0.6;
const SWIPE_END = 1.4;
/** A variable-slide post of up to ten slides keeps its swipe video to this long: the hold on each slide shrinks (never below SWIPE_HOLD_MIN). */
const SWIPE_MAX = 15;
const SWIPE_HOLD_MIN = 0.6;
/** From this many slides a variable-slide post pans faster and starts sooner, so a slide still gets about a second (0.65 s was too short to read). */
const SWIPE_LONG = 8;
const SWIPE_LONG_PAN = 0.45;
const SWIPE_LONG_INTRO = 1.8;

/** The swipe video's timing: how long the first slide plays before the first pan, each pan, and the hold on each slide after it. */
function swipeTiming(input: RenderInput, pages: number) {
  // A variable-slide carousel, or any other carousel of SWIPE_LONG slides or more (the 8-slide Wrapped), fits its video into SWIPE_MAX by shortening the holds.
  const fit = !!input.template.seq || pages >= SWIPE_LONG;
  const long = fit && pages >= SWIPE_LONG;
  const intro = long ? SWIPE_LONG_INTRO : Math.min(3, Math.max(1.8, input.template.duration));
  const pan = long ? SWIPE_LONG_PAN : SWIPE_PAN;
  if (!fit || pages < 3) return { intro, pan, hold: SWIPE_HOLD };
  const left = SWIPE_MAX - intro - (pages - 1) * pan - SWIPE_END;
  return { intro, pan, hold: Math.max(SWIPE_HOLD_MIN, Math.min(SWIPE_HOLD, left / (pages - 2))) };
}

/** Length of the swipe video in seconds: the intro, then a pan and a hold for each further slide. */
export function swipeSeconds(input: RenderInput) {
  const pages = inputPages(input);
  const { intro, pan, hold } = swipeTiming(input, pages);
  return intro + (pages - 1) * pan + Math.max(0, pages - 2) * hold + SWIPE_END;
}

/**
 * Paints the swipe video: a neutral feed post (a handle line, the carousel at 4:5 across the width,
 * slide dots) on a background that matches the template. No app branding. `draw(t)` paints the frame at
 * `t` seconds on `c`; `free()` releases the helper canvases.
 */
export function swipePainter(input: RenderInput) {
  const pages = inputPages(input);
  const { intro, pan, hold } = swipeTiming(input, pages);
  const dur = input.template.duration;
  const light = isLightInput(input);

  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  const g = c.getContext('2d')!;
  // The carousel is drawn here at 4:5, then centred on the 9:16 backdrop.
  const slideCv = document.createElement('canvas');
  slideCv.width = OUT_W;
  slideCv.height = 1350;
  const clean: RenderInput = { ...input, watermark: false, strip: undefined, guides: false };

  // A fixed backdrop, drawn once: paper, or the first photo blurred.
  const bg = document.createElement('canvas');
  bg.width = OUT_W;
  bg.height = OUT_H;
  const bgc = bg.getContext('2d')!;
  if (light) {
    bgc.fillStyle = '#EFEBE3';
    bgc.fillRect(0, 0, OUT_W, OUT_H);
    grain(bgc, 0.18, OUT_W, OUT_H);
  } else {
    bgc.fillStyle = '#141417';
    bgc.fillRect(0, 0, OUT_W, OUT_H);
    const sf = soft(input.photos[0]);
    if (sf) {
      cover(bgc, sf, 0, 0, OUT_W, OUT_H, 1.3, 0.5);
      bgc.fillStyle = 'rgba(0,0,0,0.5)';
      bgc.fillRect(0, 0, OUT_W, OUT_H);
    }
  }

  // Only the slides, centred on the backdrop: no mock post (no handle, dots or caption bars). Owner pick "C", 2026-12-15.
  const imgY = Math.round((OUT_H - 1350) / 2);

  const draw = (time: number) => {
    // Where the pan is, in slides: the intro first, then an eased pan and a hold per slide.
    let pos = 0;
    let u = time - intro;
    for (let i = 0; i < pages - 1 && u > 0; i++) {
      pos = i + easeInOut(u / pan);
      if (u < pan) break;
      pos = i + 1;
      u -= pan + hold;
    }
    renderFrame(slideCv, clean, Math.min(time, dur), { x: pos * SLIDE_W, w: SLIDE_W });
    g.clearRect(0, 0, OUT_W, OUT_H);
    g.drawImage(bg, 0, 0);
    g.save();
    if (light) {
      g.shadowColor = 'rgba(40,30,15,0.16)';
      g.shadowBlur = 44;
      g.shadowOffsetY = 10;
      // A paper card under the carousel, so the first frame (before the intro) is not a white box.
      g.fillStyle = '#F7F4EE';
      g.fillRect(0, imgY, OUT_W, 1350);
      g.shadowColor = 'transparent';
    }
    g.drawImage(slideCv, 0, imgY);
    g.restore();
    if (input.watermark && !input.creator) {
      g.save();
      g.scale(3, 3);
      watermark(g, light, OUT_W / 3, OUT_H / 3);
      g.restore();
    }
  };

  return {
    c,
    draw,
    free: () => {
      slideCv.width = bg.width = 0;
    },
  };
}

/** Records the swipe video in real time. */
export async function exportSwipeVideo(input: RenderInput, onProgress: (p: number) => void, opts?: SaveOpts): Promise<Exported> {
  const p = swipePainter(input);
  try {
    const r = await record(p.c, swipeSeconds(input), p.draw, onProgress, undefined, opts);
    return { blob: r.blob, name: `postique-${slug(input.template.name)}-swipe.${r.ext}`, type: r.type, encoder: r.encoder };
  } finally {
    p.free();
  }
}


/** Opens the phone's share sheet when it can take files, otherwise downloads. In the app the files go to the system share sheet. */
export async function shareOrDownload(outs: Exported[], onProgress: (p: number) => void = () => {}, opts: { /** The share list was not asked for by a tap just now: never download instead, answer 'blocked'. */ noDownload?: boolean } = {}): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed' | 'blocked'> {
  if (__NATIVE_BUILD__ && isNative) {
    // The WebView has no navigator.share and ignores <a download>: never fall back to those in the app.
    return (await import('../platform/nativeSave')).shareFiles(outs, onProgress);
  }
  const files = outs.map((o) => new File([o.blob], o.name, { type: o.type }));
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files })) {
    try {
      await nav.share({ files });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  if (opts.noDownload) return 'blocked';
  await downloadAll(outs);
  return 'downloaded';
}

/** Cancel stops a save before the next file; files already written stay, and `onWritten` has counted them. */
export type DownloadOpts = { signal?: AbortSignal; onWritten?: () => void };

/**
 * Website: browsers block many downloads at once, so they go one after another. App: the files go to the gallery (DCIM/Postique).
 * 'denied' is only possible on Android 9 and older, when the person refuses the storage permission.
 */
export async function downloadAll(outs: Exported[], onProgress: (p: number) => void = () => {}, opts: DownloadOpts = {}): Promise<'saved' | 'denied' | 'failed' | 'cancelled'> {
  if (__NATIVE_BUILD__ && isNative) {
    return (await import('../platform/nativeSave')).saveToGallery(outs, onProgress, opts);
  }
  for (const [i, o] of outs.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 350));
    if (opts.signal?.aborted) return 'cancelled';
    download(o);
    opts.onWritten?.();
  }
  return 'saved';
}

/** Removes export leftovers more than an hour old (app only). Called when a new export starts (and at app start, see main.tsx), never right after a share. */
export async function cleanOldExports() {
  if (__NATIVE_BUILD__ && isNative) await (await import('../platform/nativeSave')).cleanOldBatches();
}

export function download(out: Exported) {
  const url = URL.createObjectURL(out.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = out.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function canShareFiles() {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try {
    return !!nav.share && !!nav.canShare?.({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] });
  } catch {
    return false;
  }
}
