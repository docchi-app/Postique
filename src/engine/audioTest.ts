/**
 * Spike S2 test routines, run inside a page (the QA harness on desktop, window.__pqTest in the CI APK) and driven by qa/audio-sync.mjs.
 * Not used by the app. `audioSync` exports a clip whose video flashes white on the beat frames and whose audio is the click track
 * the caller sends; the caller then demuxes the file and measures how far each click is from its flash.
 */
import { OUT_H, OUT_W, probeWebCodecs, recordClip, setTestVideoCodec } from './export';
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
  /** 'vp9': the frame-by-frame path encodes VP9 (for the CI emulator, whose WebView has no H.264 encoder). */
  codec?: 'vp9';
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

export async function audioSync(a: SyncArgs) {
  await probeWebCodecs();
  setTestVideoCodec(a.codec);
  const file = Uint8Array.from(atob(a.fileB64), (ch) => ch.charCodeAt(0)).buffer;
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  const g = c.getContext('2d')!;
  // Frame of beat k: the nearest frame to k × 60/bpm × 30 (what the engine's beat plan will do).
  const beatFrames = (FPS * 60) / a.bpm;
  const flash = new Set<number>();
  for (let k = 0; k * beatFrames < a.seconds * FPS - 0.5; k++) flash.add(Math.round(k * beatFrames));
  // A busy picture (smoothed random pixels, scaled up 20 times, new every frame) so the encoder spends its bitrate and the file size is a
  // fair test of the 15 MB guard. Pure per-pixel noise (tried first) is far harder than any photo and overshoots even a 12 Mbps target.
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
    // Random grays in 30..200, so a normal frame is never mistaken for the flash. New noise every 3rd frame, like photo motion (not every frame).
    if (i % 3 === 0 || !fresh) {
      const d = img.data;
      for (let p = 0; p < d.length; p += 4) (d[p] = d[p + 1] = d[p + 2] = 30 + ((Math.random() * 170) | 0)), (d[p + 3] = 255);
      ng.putImageData(img, 0, 0);
      fresh = true;
    }
    g.imageSmoothingEnabled = true;
    g.drawImage(noise, 0, 0, OUT_W, OUT_H);
  };
  const heap0 = heap();
  let peak = heap0;
  const timer = setInterval(() => (peak = Math.max(peak, heap())), 100);
  const t0 = performance.now();
  try {
    const r = await recordClip(c, a.seconds, draw, () => {}, a.silent ? undefined : { file, start: a.start });
    const ms = performance.now() - t0;
    return {
      bytes: r.blob.size,
      ms,
      encoder: r.encoder,
      audio: r.audio ?? 'none',
      flashFrames: [...flash].sort((x, y) => x - y),
      peakHeapMB: (peak - heap0) / 1048576,
      b64: await toBase64(r.blob),
    };
  } finally {
    setTestVideoCodec(undefined);
    clearInterval(timer);
    c.width = noise.width = 0;
  }
}

/** What this WebView / browser can do for music: the answers the report needs. */
export async function audioProbe() {
  const out: Record<string, unknown> = { ua: navigator.userAgent, AudioEncoder: typeof AudioEncoder, AudioDecoder: typeof AudioDecoder, OfflineAudioContext: typeof OfflineAudioContext };
  const cfg = (codec: string, sampleRate: number, extra: object = {}) => ({ codec, sampleRate, numberOfChannels: 2, bitrate: 128_000, ...extra });
  try {
    for (const sr of [44_100, 48_000]) {
      out[`aac@${sr}`] = (await AudioEncoder.isConfigSupported(cfg('mp4a.40.2', sr, { aac: { format: 'aac' } }))).supported;
      out[`opus@${sr}`] = (await AudioEncoder.isConfigSupported(cfg('opus', sr))).supported;
    }
    out.aacDecoder = (await AudioDecoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48_000, numberOfChannels: 2 })).supported;
  } catch (e) {
    out.audioEncoderError = String(e);
  }
  out.mediabunnyCanEncodeAac = await nativeAac();
  try {
    out.h264 = (await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 12e6, framerate: 30 })).supported;
  } catch (e) {
    out.h264 = String(e);
  }
  if (typeof MediaRecorder !== 'undefined') {
    for (const m of ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'audio/mp4;codecs=mp4a.40.2']) out[`MediaRecorder ${m}`] = MediaRecorder.isTypeSupported(m);
  }
  return out;
}

/** Decoding a long song: time and memory of decodeAudioData for a `minutes`-long 44.1 kHz stereo WAV made here (the worst case for the PCM it expands to). */
export async function decodeBench(a: { minutes?: number } = {}) {
  const minutes = a.minutes ?? 4;
  const rate = 44_100;
  const n = Math.round(minutes * 60 * rate);
  const wav = new ArrayBuffer(44 + n * 4);
  const dv = new DataView(wav);
  const w = (o: number, s: string) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'), dv.setUint32(4, 36 + n * 4, true), w(8, 'WAVEfmt '), dv.setUint32(16, 16, true), dv.setUint16(20, 1, true), dv.setUint16(22, 2, true);
  dv.setUint32(24, rate, true), dv.setUint32(28, rate * 4, true), dv.setUint16(32, 4, true), dv.setUint16(34, 16, true), w(36, 'data'), dv.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    const v = Math.round(Math.sin(i * 0.05) * 8000);
    dv.setInt16(44 + i * 4, v, true);
    dv.setInt16(46 + i * 4, v, true);
  }
  const { decodeSection } = await import('./audioExport');
  const h0 = heap();
  const t0 = performance.now();
  const section = await decodeSection(wav, 30, 20);
  return { minutes, fileMB: wav.byteLength / 1048576, ms: performance.now() - t0, heapDeltaMB: (heap() - h0) / 1048576, sectionSeconds: section.duration };
}

/**
 * The audio half alone, for a WebView that cannot encode H.264: decode the section, fade it, encode AAC and mux an audio-only MP4, with the
 * same code the export uses. The caller measures the clicks against their beats (no video to compare with).
 */
export async function audioOnly(a: SyncArgs) {
  const { Output, Mp4OutputFormat, BufferTarget } = await import('mediabunny');
  const { prepareAudio, aacSource } = await import('./audioExport');
  const file = Uint8Array.from(atob(a.fileB64), (ch) => ch.charCodeAt(0)).buffer;
  const t0 = performance.now();
  const prepared = await prepareAudio({ file, start: a.start }, a.seconds);
  const t1 = performance.now();
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const src = aacSource();
  output.addAudioTrack(src);
  await output.start();
  await src.add(prepared.buffer);
  src.close();
  await output.finalize();
  const blob = new Blob([target.buffer!], { type: 'audio/mp4' });
  return { bytes: blob.size, ms: performance.now() - t0, decodeMs: t1 - t0, audio: prepared.path, encoder: 'audio-only', flashFrames: [] as number[], peakHeapMB: 0, b64: await toBase64(blob) };
}
