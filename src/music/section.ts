/**
 * Decoding a part of a song (music R1, W3b §4.3). `decodeRange(src, from, seconds)` returns the song from `from - 1 s` to `from + seconds + 1 s`
 * (clipped to the song) as 48 kHz stereo, so the preview and the export never hold a whole 4 minute song (92 MB of PCM).
 *
 * Normal path: Mediabunny demuxes the file and the browser's AudioDecoder decodes only the packets of the range. Without WebCodecs AudioDecoder
 * (or a codec it lacks) the fallback is `decodeAudioData` on the whole file, allowed up to 12 MB only (the larger ones are refused with 'big').
 */
import type { Decoded } from './types';

export const RATE = 48_000;
/** The extra audio decoded on each side of the asked range (the player and the export cut it back). */
export const MARGIN = 1;
export const FALLBACK_BYTES = 12 * 1024 * 1024;

/** The file is too big for the fallback decode on a phone without WebCodecs AudioDecoder. */
export class TooBig extends Error {}

const toBlob = (src: Blob | ArrayBuffer) => (src instanceof Blob ? src : new Blob([src]));

/** Linear-quality resampling is audible on music; the browser's own resampler (an OfflineAudioContext) is the one the export used in spike S2. */
async function to48k(chans: Float32Array[], rate: number): Promise<AudioBuffer> {
  const n = chans[0].length;
  if (rate === RATE) {
    const out = new AudioBuffer({ length: n, sampleRate: RATE, numberOfChannels: 2 });
    out.copyToChannel(chans[0] as Float32Array<ArrayBuffer>, 0);
    out.copyToChannel(chans[1] as Float32Array<ArrayBuffer>, 1);
    return out;
  }
  const src = new AudioBuffer({ length: n, sampleRate: rate, numberOfChannels: 2 });
  src.copyToChannel(chans[0] as Float32Array<ArrayBuffer>, 0);
  src.copyToChannel(chans[1] as Float32Array<ArrayBuffer>, 1);
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.round((n * RATE) / rate)), RATE);
  const node = ctx.createBufferSource();
  node.buffer = src;
  node.connect(ctx.destination);
  node.start();
  return ctx.startRendering();
}

async function viaStream(blob: Blob, from: number, seconds: number): Promise<Decoded> {
  const { ALL_FORMATS, AudioSampleSink, BlobSource, Input } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track || !(await track.canDecode())) throw new Error('cannot decode');
    const [rate, channels] = await Promise.all([track.getSampleRate(), track.getNumberOfChannels()]);
    const a = Math.max(0, from - MARGIN);
    const b = from + seconds + MARGIN;
    const parts: { t: number; ch: Float32Array[] }[] = [];
    let end = 0;
    for await (const s of new AudioSampleSink(track).samples(a, b)) {
      const frames = s.numberOfFrames;
      const ch: Float32Array[] = [];
      for (let c = 0; c < Math.min(2, channels, s.numberOfChannels); c++) {
        const plane = new Float32Array(frames);
        s.copyTo(plane, { planeIndex: c, format: 'f32-planar' });
        ch.push(plane);
      }
      parts.push({ t: s.timestamp, ch });
      end = Math.max(end, s.timestamp + frames / s.sampleRate);
      s.close();
    }
    if (!parts.length) return { buffer: new AudioBuffer({ length: 1, sampleRate: RATE, numberOfChannels: 2 }), from: Math.min(from, a) };
    // The buffer starts where the first decoded sample does (never before 0): that is the time every caller counts from.
    const t0 = Math.max(0, parts[0].t);
    const total = Math.max(1, Math.round((Math.min(end, b + 0.2) - t0) * rate));
    const out = [new Float32Array(total), new Float32Array(total)];
    for (const p of parts) {
      const at = Math.round((p.t - t0) * rate);
      for (let c = 0; c < 2; c++) {
        // Mono doubles; more than two channels keep the first two.
        const src = p.ch[Math.min(c, p.ch.length - 1)];
        for (let i = Math.max(0, -at); i < src.length && at + i < total; i++) out[c][at + i] = src[i];
      }
    }
    return { buffer: await to48k(out, rate), from: t0 };
  } finally {
    input.dispose();
  }
}

async function viaWhole(blob: Blob, from: number, seconds: number): Promise<Decoded> {
  if (blob.size > FALLBACK_BYTES) throw new TooBig('file over 12 MB without AudioDecoder');
  const song = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await blob.arrayBuffer());
  const a = Math.max(0, from - MARGIN);
  const i0 = Math.min(song.length - 1, Math.round(a * RATE));
  const i1 = Math.min(song.length, Math.round((from + seconds + MARGIN) * RATE));
  const n = Math.max(1, i1 - i0);
  const out = new AudioBuffer({ length: n, sampleRate: RATE, numberOfChannels: 2 });
  for (let c = 0; c < 2; c++) out.copyToChannel(song.getChannelData(Math.min(c, song.numberOfChannels - 1)).slice(i0, i0 + n) as Float32Array<ArrayBuffer>, c);
  return { buffer: out, from: i0 / RATE };
}

/**
 * The song from `from - 1` to `from + seconds + 1` (clipped to the song), 48 kHz stereo. `from` of the result is the song time of the buffer's
 * first frame: a caller finds the frame of song time t at `round((t - from) * 48000)`.
 */
export async function decodeRange(src: Blob | ArrayBuffer, from: number, seconds: number): Promise<Decoded> {
  const blob = toBlob(src);
  if (typeof AudioDecoder !== 'undefined') {
    try {
      return await viaStream(blob, from, seconds);
    } catch (e) {
      console.warn('[postique] streaming decode failed, trying the whole file', e);
    }
  }
  return viaWhole(blob, from, seconds);
}

/**
 * `seconds` of the song from song time `start`, exactly: the margin cut off, silence padded where the song ends early. 48 kHz stereo.
 * What the export encodes and the preview plays.
 */
export function cutSection(d: Decoded, start: number, seconds: number): AudioBuffer {
  const n = Math.round(seconds * RATE);
  const out = new AudioBuffer({ length: n, sampleRate: RATE, numberOfChannels: 2 });
  const off = Math.round((start - d.from) * RATE);
  for (let c = 0; c < 2; c++) {
    const src = d.buffer.getChannelData(Math.min(c, d.buffer.numberOfChannels - 1));
    const part = new Float32Array(n);
    const s0 = Math.max(0, off);
    const dst0 = Math.max(0, -off);
    if (s0 < src.length) part.set(src.subarray(s0, Math.min(src.length, s0 + n - dst0)), dst0);
    out.copyToChannel(part as Float32Array<ArrayBuffer>, c);
  }
  return out;
}
