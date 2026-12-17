/**
 * The slow path's native half, as the page sees it (B-042b). Types and one error class only, so the website's code can name them without
 * pulling in the plugin: the plugin itself (transcode.ts) is only ever imported inside `__NATIVE_BUILD__ && isNative`.
 *
 * A session is one Reel being finished: the WebM the page made (and the song as WAV) are copied into the app cache once, then turned into an MP4
 * as often as needed (the size retry re-runs the same files at a lower bitrate), and everything is deleted when the session closes.
 */
import type { EncoderInfo } from './nativeInfo';

export type TranscodeCode = 'unsupported' | 'io' | 'disk' | 'cancelled' | 'internal';
export class TranscodeError extends Error {
  constructor(
    readonly code: TranscodeCode,
    message: string,
    /** The failure is the song's, not the picture's: the page may finish the Reel without it (and say so). */
    readonly audio = false,
  ) {
    super(message);
  }
}

/** What the phone's transcoder reported for one run (the measure panel and the CI read it). */
export type TranscodeResult = {
  width: number;
  height: number;
  /** Degrees the player turns the picture (0 when the encoder took the portrait size as it is). */
  rotation: number;
  encoderName: string;
  audioEncoderName: string;
  frames: number;
  size: number;
  /** Milliseconds the transcode itself took. */
  ms: number;
  /** What the Transformer had to change on its own (a smaller or turned picture): empty when nothing. */
  fallbacks: string;
};

export interface TranscodeSession {
  /** Copies the WebM (and the song's WAV) into the app cache. `onProgress` gets 0..1. */
  stage(webm: Blob, wav: Blob | null, onProgress: (p: number) => void): Promise<void>;
  /** One transcode of the staged files: H.264 at `bitrate`, with the song (`audio`) or without. Resolves with the finished MP4. */
  run(o: { bitrate: number; audio: boolean; onProgress: (p: number) => void }): Promise<{ blob: Blob } & TranscodeResult>;
  /** Ends staging or the running transcode; the pending call rejects with code 'cancelled'. */
  cancel(): void;
  /** Deletes every file of the session. Safe to call twice. */
  close(): Promise<void>;
}

export interface TranscodeBackend {
  info: { version: number; encoders: EncoderInfo[] };
  open(): TranscodeSession;
}
