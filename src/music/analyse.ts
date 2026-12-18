/**
 * Beat finding for a My song file (music R1, W3b §4.1): the pipeline around detect.ts. The streaming path (Mediabunny + AudioDecoder, in
 * beat.worker.ts) never holds the song: each chunk of PCM becomes mono at 48 kHz, goes to the envelope and the peak counters, and is dropped.
 * This file (no Mediabunny, so it is cheap to import on the main thread) holds the shared feeder and the fallback for phones whose WebCodecs
 * cannot decode the file: `decodeAudioData` on the main thread, files up to 12 MB only.
 */
import type { Hit } from '../engine/beat/types';
import { RATE, downbeatsOf, type Detected, type Env, detect, envOf, envelope, extendBeats, feedPeaks, finishPeaks, hookOf, newEnvState, newPeakState } from './detect';
import { findHits } from './hits';

export type Analysis = {
  length: number;
  bpm: number;
  beats: number[];
  downbeats: number[];
  down: number;
  conf: number;
  peaks: Float32Array;
  /** Loudness of each second, 0..1. */
  energy: Float32Array;
  hook: number;
  /** The rolls and drops (hits.ts), on the song file's clock, over the analysed first 240 s. `[]` = looked, found none. */
  hits: Hit[];
};

/** The file cannot be decoded by this path (no AudioDecoder, a codec the phone lacks): try the main-thread fallback. */
export class NeedFallback extends Error {}
/** The file has no readable audio. */
export class Unreadable extends Error {}

/** Streaming linear resampler, one channel: carries the fractional position and the last sample across chunks. */
class Lin {
  private prev = 0;
  private t = 0;
  constructor(private readonly step: number) {}
  run(x: Float32Array): Float32Array {
    if (this.step === 1) return x;
    const n = x.length;
    if (!n) return x;
    const count = Math.max(0, Math.floor((n - 1 - this.t) / this.step) + 1);
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const pos = this.t + i * this.step;
      const idx = Math.floor(pos);
      const fr = pos - idx;
      const a = idx < 0 ? this.prev : x[idx];
      const b = idx + 1 < n ? x[idx + 1] : a;
      out[i] = a + (b - a) * fr;
    }
    this.t = this.t + count * this.step - n;
    this.prev = x[n - 1];
    return out;
  }
}

/** The hits are a bonus on top of the beat: if the finder ever throws, the song keeps its beat and its cuts follow the grid. */
function safeHits(env: Env, d: Detected): Hit[] {
  try {
    return findHits(env, d);
  } catch {
    return [];
  }
}

/** What both paths do with each chunk of mono PCM at the song's own rate. */
export function feeder(rate: number, seconds: number) {
  const st = newEnvState();
  const ps = newPeakState(RATE, seconds);
  const lin = new Lin(rate / RATE);
  return {
    push(mono: Float32Array) {
      const m = lin.run(mono);
      envelope(m, null, st);
      feedPeaks(ps, m);
    },
    done(): Analysis {
      const length = ps.frames / RATE;
      const env = envOf(st);
      const d = detect(env);
      if (!d) throw new Unreadable('no beat');
      const beats = extendBeats(d.beats, d.bpm, length);
      const downbeats = downbeatsOf(beats, d.down);
      const { peaks, energy } = finishPeaks(ps);
      const hook = hookOf(downbeats, d.bpm, length, energy);
      return { length, bpm: d.bpm, beats, downbeats, down: d.down, conf: d.conf, peaks, energy, hook, hits: safeHits(env, d) };
    },
  };
}

/** Fallback: the whole file through `decodeAudioData` (files up to FALLBACK_BYTES only; the caller checks), then the same pipeline in 1 s slices. */
export const FALLBACK_BYTES = 12 * 1024 * 1024;
export async function analyseBuffer(blob: Blob, onProgress: (p: number) => void): Promise<Analysis> {
  const bytes = await blob.arrayBuffer();
  let buf: AudioBuffer;
  try {
    buf = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);
  } catch {
    throw new Unreadable('decodeAudioData failed');
  }
  const f = feeder(buf.sampleRate, buf.duration);
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
  const slice = buf.sampleRate;
  for (let i = 0; i < L.length; i += slice) {
    const n = Math.min(slice, L.length - i);
    const mono = new Float32Array(n);
    for (let j = 0; j < n; j++) mono[j] = R ? (L[i + j] + R[i + j]) * 0.5 : L[i + j];
    f.push(mono);
    if (i % (slice * 10) === 0) onProgress(i / L.length);
  }
  onProgress(1);
  return f.done();
}
