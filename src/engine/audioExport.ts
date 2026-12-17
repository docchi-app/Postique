/**
 * Music in the saved Reel (music R1, W3b §4.7; ported from spike S2). The song's section is decoded by src/music/section.ts (never the whole
 * song), faded over its last 300 ms, scaled by the volume, and given to Mediabunny, which encodes AAC-LC 128 kbps / 48 kHz stereo and muxes it
 * next to the H.264 track (see recordFrames in export.ts).
 *
 * AAC encoding: the browser's WebCodecs AudioEncoder where it has one. Where it has none, the WASM encoder from @mediabunny/aac-encoder is loaded on
 * demand: its own chunk (an LGPL requirement: it must stay a separate, replaceable file), run in a worker, registered with Mediabunny: same
 * code path, same output.
 */
import { AudioBufferSource, canEncodeAudio } from 'mediabunny';
import { cutSection, decodeRange, RATE } from '../music/section';
import { AUDIO_BITRATE } from './videoBudget';

export { AUDIO_BITRATE };
export const AUDIO_RATE = RATE;
export const AUDIO_CHANNELS = 2;
/** The last part of the section fades to silence, so the Reel does not end on a cut-off note. */
export const FADE_SECONDS = 0.3;

/** A song and where to start in it (seconds). `src` is the audio file's bytes (MP3, AAC/M4A, WAV: anything Mediabunny or the browser decodes). */
export type Music = { src: Blob | ArrayBuffer; start: number; vol: number };
/** Which AAC encoder made the track: the browser's own, the WASM one, or none (the video was saved silent). */
export type AudioPath = 'native' | 'wasm' | 'none';
/** Why a Reel has no sound. 'offline' is decided before the export (an own track not on the phone), the others by it. */
export type AudioWhy = 'no-h264' | 'encoder' | 'offline' | 'muted';
export type PreparedAudio = { buffer: AudioBuffer; path: AudioPath };

/** Linear fade to silence over the last `fade` seconds of every channel, in place. */
export function fadeOut(channels: Float32Array[], rate: number, fade = FADE_SECONDS) {
  for (const ch of channels) {
    const n = Math.min(ch.length, Math.round(fade * rate));
    for (let i = 0; i < n; i++) ch[ch.length - n + i] *= 1 - (i + 1) / n;
  }
}

/** The song section for a Reel of `seconds`: cut exactly, padded with silence if the song ends early, faded, at the volume. */
export async function decodeSection(src: Blob | ArrayBuffer, start: number, seconds: number, vol = 1): Promise<AudioBuffer> {
  const cut = cutSection(await decodeRange(src, start, seconds), start, seconds);
  const chans = [0, 1].map((c) => cut.getChannelData(c));
  fadeOut(chans, AUDIO_RATE);
  if (vol !== 1) for (const ch of chans) for (let i = 0; i < ch.length; i++) ch[i] *= vol;
  return cut;
}

let nativeProbe: Promise<boolean> | undefined;
/**
 * Whether the browser can encode AAC-LC (128 kbps stereo, 48 kHz) with its own WebCodecs AudioEncoder. Asked once: after the WASM
 * encoder is registered Mediabunny answers "yes" for it too, and a later take (the size retry) must not mistake that for a native one.
 */
export function nativeAac(): Promise<boolean> {
  return (nativeProbe ??= canEncodeAudio('aac', { numberOfChannels: AUDIO_CHANNELS, sampleRate: AUDIO_RATE, bitrate: AUDIO_BITRATE }).catch(() => false));
}

let wasmRegistered = false;
/** Loads and registers the WASM AAC encoder (its own chunk). Also called at idle once a song is set in the editor, so an offline save finds it. */
export async function loadWasmAac(): Promise<void> {
  if (wasmRegistered) return;
  (await import('@mediabunny/aac-encoder')).registerAacEncoder();
  wasmRegistered = true;
}

/** Warms the encoder chunk when it will be needed (no native AAC). Never throws. */
export async function prefetchAac(): Promise<void> {
  try {
    if (!(await nativeAac())) await import('@mediabunny/aac-encoder');
  } catch {
    // Offline and never fetched: the save says so then.
  }
}

/** Decodes the section and makes sure an AAC encoder exists. */
export async function prepareAudio(music: Music, seconds: number): Promise<PreparedAudio> {
  const [buffer, native] = await Promise.all([decodeSection(music.src, music.start, seconds, music.vol), nativeAac()]);
  if (native) return { buffer, path: 'native' };
  await loadWasmAac();
  return { buffer, path: 'wasm' };
}

/**
 * The prepared section as a 16-bit PCM WAV (stereo, the buffer's own rate: 48 kHz), for the slow path: the phone's Transformer reads it and encodes the AAC
 * (B-042b). About 11.5 MB for 60 s. Built as a Blob of one header and one sample array, so it is never a huge string.
 */
export function wavOf(buffer: AudioBuffer): Blob {
  const ch = Math.min(AUDIO_CHANNELS, buffer.numberOfChannels);
  const n = buffer.length;
  const pcm = new Int16Array(n * AUDIO_CHANNELS);
  for (let c = 0; c < AUDIO_CHANNELS; c++) {
    // A mono buffer feeds both sides.
    const x = buffer.getChannelData(Math.min(c, ch - 1));
    for (let i = 0; i < n; i++) pcm[i * AUDIO_CHANNELS + c] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
  }
  const head = new DataView(new ArrayBuffer(44));
  const text = (at: number, s: string) => [...s].forEach((k, i) => head.setUint8(at + i, k.charCodeAt(0)));
  const bytes = pcm.byteLength;
  text(0, 'RIFF');
  head.setUint32(4, 36 + bytes, true);
  text(8, 'WAVEfmt ');
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true); // PCM
  head.setUint16(22, AUDIO_CHANNELS, true);
  head.setUint32(24, buffer.sampleRate, true);
  head.setUint32(28, buffer.sampleRate * AUDIO_CHANNELS * 2, true);
  head.setUint16(32, AUDIO_CHANNELS * 2, true);
  head.setUint16(34, 16, true);
  text(36, 'data');
  head.setUint32(40, bytes, true);
  return new Blob([head, pcm], { type: 'audio/wav' });
}

/** The song's section decoded and faded, nothing more: on the slow path the phone's own AAC encoder does the rest, so no AAC encoder is loaded or probed here. */
export async function prepareDecoded(music: Music, seconds: number): Promise<PreparedAudio> {
  return { buffer: await decodeSection(music.src, music.start, seconds, music.vol), path: 'native' };
}

/** The output's audio track source: Mediabunny encodes what is added to AAC at 128 kbps. */
export const aacSource = () => new AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
