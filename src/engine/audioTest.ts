/**
 * QA routines for music in the saved Reel, run inside a page (the QA harness on desktop; the Audio check card on a phone). Not used by the app's
 * normal screens. `audioSync` exports a clip whose video flashes white on the beat frames and whose audio is the click-track song the caller sends;
 * qa/audio-sync.mjs then demuxes the file and measures how far each click is from its flash.
 */
import { CancelledError, currentRung, OUT_H, OUT_W, probeLadder, recordClip } from './export';
import { nativeAac } from './audioExport';

const FPS = 30;

export type SyncArgs = {
  /** The song's bytes (base64): a click track with a click on every beat, at section time k × 60/bpm. */
  fileB64: string;
  /** Where the section starts in the song (seconds). */
  start: number;
  /** The Reel's length (seconds); also the section's length. */
  seconds: number;
  bpm: number;
  /** Export without music (the baseline for size and time). */
  silent?: boolean;
  vol?: number;
  /** B-042b: cancel the save once its progress reaches this (0..1): the slow path must stop and clean up. */
  cancelAt?: number;
};

const heap = () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;

function toBase64(blob: Blob): Promise<string> {
  return blob.arrayBuffer().then((buf) => {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  });
}

/** A busy picture that flashes white on the frame nearest each beat (the frame the engine's beat plan would cut on). */
export function flashClip(bpm: number, seconds: number) {
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  const g = c.getContext('2d')!;
  const beatFrames = (FPS * 60) / bpm;
  const flash = new Set<number>();
  for (let k = 0; k * beatFrames < seconds * FPS - 0.5; k++) flash.add(Math.round(k * beatFrames));
  // Smoothed random pixels, scaled up 20 times, new every 3rd frame: the encoder spends its bitrate like on photo motion, so the file size is a fair test of the 15 MB guard.
  const nw = 54;
  const nh = 96;
  const noise = document.createElement('canvas');
  noise.width = nw;
  noise.height = nh;
  const ng = noise.getContext('2d')!;
  const img = ng.createImageData(nw, nh);
  let fresh = false;
  const draw = (t: number) => {
    const i = Math.round(t * FPS);
    if (flash.has(i)) {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, OUT_W, OUT_H);
      return;
    }
    if (i % 3 === 0 || !fresh) {
      const d = img.data;
      for (let p = 0; p < d.length; p += 4) (d[p] = d[p + 1] = d[p + 2] = 30 + ((Math.random() * 170) | 0)), (d[p + 3] = 255);
      ng.putImageData(img, 0, 0);
      fresh = true;
    }
    g.imageSmoothingEnabled = true;
    g.drawImage(noise, 0, 0, OUT_W, OUT_H);
  };
  return { c, draw, flash: [...flash].sort((x, y) => x - y), done: () => (c.width = noise.width = 0) };
}

/** `onBlob`: the Android test build saves the finished file to the gallery and reports what it did (its answer comes back as `extra`). */
export async function audioSync(a: SyncArgs, onBlob?: (blob: Blob) => Promise<unknown>) {
  await probeLadder();
  const src = Uint8Array.from(atob(a.fileB64), (ch) => ch.charCodeAt(0)).buffer;
  const clip = flashClip(a.bpm, a.seconds);
  const heap0 = heap();
  let peak = heap0;
  const timer = setInterval(() => (peak = Math.max(peak, heap())), 100);
  const t0 = performance.now();
  const ac = new AbortController();
  const progress = (p: number) => a.cancelAt !== undefined && p >= a.cancelAt && ac.abort();
  try {
    let r: Awaited<ReturnType<typeof recordClip>>;
    try {
      r = await recordClip(clip.c, a.seconds, clip.draw, progress, a.silent ? undefined : { src, start: a.start, vol: a.vol ?? 1 }, { signal: ac.signal });
    } catch (e) {
      if (e instanceof CancelledError) return { cancelled: true, ms: performance.now() - t0 };
      throw e;
    }
    return {
      ...(onBlob ? { extra: await onBlob(r.blob) } : {}),
      bytes: r.blob.size,
      ms: performance.now() - t0,
      encoder: r.encoder,
      rung: currentRung(),
      audio: r.audio ?? 'none',
      audioWhy: r.audioWhy,
      flashFrames: clip.flash,
      peakHeapMB: (peak - heap0) / 1048576,
      b64: await toBase64(r.blob),
    };
  } finally {
    clearInterval(timer);
    clip.done();
  }
}

/** What this WebView / browser can do for music: the answers the report needs. */
export async function audioProbe() {
  const out: Record<string, unknown> = { ua: navigator.userAgent, AudioEncoder: typeof AudioEncoder, AudioDecoder: typeof AudioDecoder, OfflineAudioContext: typeof OfflineAudioContext };
  try {
    out.aacNative = (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48_000, numberOfChannels: 2, bitrate: 128_000 } as AudioEncoderConfig)).supported;
    out.aacDecoder = (await AudioDecoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48_000, numberOfChannels: 2 })).supported;
    out.mp3Decoder = (await AudioDecoder.isConfigSupported({ codec: 'mp3', sampleRate: 44_100, numberOfChannels: 2 })).supported;
  } catch (e) {
    out.audioEncoderError = String(e);
  }
  out.mediabunnyCanEncodeAac = await nativeAac();
  out.h264Rung = (await probeLadder())?.rung ?? 'none';
  try {
    out.h264 = (await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 12e6, framerate: 30, avc: { format: 'avc' } })).supported;
  } catch (e) {
    out.h264 = String(e);
  }
  return out;
}
