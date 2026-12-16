/**
 * Spike S2: music in the saved Reel. Decode a song, cut the chosen section, fade its last 300 ms, encode it to AAC (128 kbps, 48 kHz stereo)
 * and hand it to Mediabunny, which muxes it next to the H.264 track (see recordFrames in export.ts).
 *
 * AAC encoding: the browser's WebCodecs AudioEncoder where it has one (Mediabunny's AudioBufferSource drives it). Where it has none
 * (desktop Linux Chrome, Firefox, maybe some WebViews) the WASM encoder from @mediabunny/aac-encoder is loaded on demand (its own chunk,
 * about 1 MB, runs in a worker) and registered: the same code path, same output.
 */
import { AudioBufferSource, canEncodeAudio } from 'mediabunny';
import { AUDIO_BITRATE } from './videoBudget';

export { AUDIO_BITRATE };
export const AUDIO_RATE = 48_000;
export const AUDIO_CHANNELS = 2;
/** The last part of the section fades to silence, so the Reel does not end on a cut-off note. */
export const FADE_SECONDS = 0.3;

/**
 * A song and where to start in it (seconds). `file` is the audio file's bytes (MP3, AAC/M4A, WAV, anything the browser decodes).
 * The section is as long as the Reel (8–20 s), so the video's length is the section's length.
 */
export type Music = { file: Blob | ArrayBuffer; start: number };
/** Which AAC encoder made the track: the browser's own, the WASM one, or none (the video was saved silent). */
export type AudioPath = 'native' | 'wasm' | 'none';
export type PreparedAudio = { buffer: AudioBuffer; path: AudioPath };

/** Linear fade to silence over the last `fade` seconds of every channel, in place. */
export function fadeOut(channels: Float32Array[], rate: number, fade = FADE_SECONDS) {
  for (const ch of channels) {
    const n = Math.min(ch.length, Math.round(fade * rate));
    for (let i = 0; i < n; i++) ch[ch.length - n + i] *= 1 - (i + 1) / n;
  }
}

/**
 * Decodes `file` (resampled to 48 kHz by the decoder), cuts `length` seconds from `start` as stereo, fades the end.
 * A song that ends before start+length is padded with silence, so the audio is always exactly as long as the video.
 */
export async function decodeSection(file: Blob | ArrayBuffer, start: number, length: number): Promise<AudioBuffer> {
  const bytes = file instanceof Blob ? await file.arrayBuffer() : file.slice(0);
  // An OfflineAudioContext decodes to its own rate, so a 44.1 kHz song comes out at 48 kHz.
  const song = await new OfflineAudioContext(1, 1, AUDIO_RATE).decodeAudioData(bytes);
  const n = Math.round(length * AUDIO_RATE);
  const from = Math.round(start * AUDIO_RATE);
  const out = new AudioBuffer({ length: n, sampleRate: AUDIO_RATE, numberOfChannels: AUDIO_CHANNELS });
  const chans: Float32Array[] = [];
  for (let c = 0; c < AUDIO_CHANNELS; c++) {
    // Mono songs play on both sides; more than two channels: the first two (a plain stereo cut).
    const src = song.getChannelData(Math.min(c, song.numberOfChannels - 1));
    const part = new Float32Array(n);
    if (from < src.length) part.set(src.subarray(from, Math.min(src.length, from + n)));
    chans.push(part);
  }
  fadeOut(chans, AUDIO_RATE);
  chans.forEach((p, c) => out.copyToChannel(p as Float32Array<ArrayBuffer>, c));
  return out;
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
/** Decodes the section (`seconds` long) and makes sure an AAC encoder exists (registering the WASM one when the browser has none). */
export async function prepareAudio(music: Music, seconds: number): Promise<PreparedAudio> {
  const [buffer, native] = await Promise.all([decodeSection(music.file, music.start, seconds), nativeAac()]);
  if (native) return { buffer, path: 'native' };
  if (!wasmRegistered) {
    (await import('@mediabunny/aac-encoder')).registerAacEncoder();
    wasmRegistered = true;
  }
  return { buffer, path: 'wasm' };
}

/** The output's audio track source: Mediabunny encodes what is added to AAC at 128 kbps. */
export const aacSource = () => new AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
