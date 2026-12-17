/**
 * The slow path in the Android app (B-042b): turns the WebM the page made into an H.264 + AAC MP4 on the phone's own encoders. Loaded on demand
 * from export.ts, inside `__NATIVE_BUILD__ && isNative` only, so the website never ships it or names the plugin.
 *
 * The files cross the bridge the way the gallery save's do (nativeSave.ts: 1 MB slices into Cache/out/<batch>/); the frames never do.
 * The plugin is feature-detected twice (B2): Capacitor must have it AND the APK must say transcodeVersion >= 1. An APK without it
 * (or a plugin that fails to answer) simply means "no slow path": the page behaves as before.
 */
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Native } from './nativeInfo';
import { CHUNK, newBatch, removeBatch, ROOT, writeBlob } from './nativeSave';
import { TranscodeError, type TranscodeBackend, type TranscodeCode, type TranscodeResult, type TranscodeSession } from './transcodeApi';

type Plugin = {
  transcode(o: { webmPath: string; wavPath: string | null; bitrate: number; outPath: string; fault?: string }): Promise<TranscodeResult & { uri: string }>;
  cancel(): Promise<void>;
  addListener(event: 'progress', cb: (e: { p: number }) => void): Promise<PluginListenerHandle>;
};
const VideoTranscode = registerPlugin<Plugin>('VideoTranscode');

/** CI only (the PQ_TEST build): a fault the next transcode call asks the plugin to inject. */
const testFault = () => (__PQ_TEST__ ? (window as { __pqFault?: string }).__pqFault : undefined);

const CODES: TranscodeCode[] = ['unsupported', 'io', 'disk', 'cancelled', 'internal'];
function toError(e: unknown): TranscodeError {
  if (e instanceof TranscodeError) return e;
  const code = (e as { code?: string }).code as TranscodeCode;
  return new TranscodeError(CODES.includes(code) ? code : 'internal', (e as Error)?.message ?? String(e), (e as { data?: { audio?: boolean } }).data?.audio === true);
}

/** The finished MP4 as a Blob. The WebView serves app files itself (no base64 of the whole file); if that fails, it is read in slices. */
async function readBlob(uri: string, path: string, size: number): Promise<Blob> {
  try {
    const r = await fetch(Capacitor.convertFileSrc(uri));
    if (r.ok) {
      const blob = (await r.blob()).slice(0, undefined, 'video/mp4');
      if (blob.size === size) return blob;
      console.warn(`[postique] transcode result read back as ${blob.size} bytes, want ${size}; reading it in slices`);
    }
  } catch (e) {
    console.warn('[postique] could not fetch the transcode result, reading it in slices', e);
  }
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let off = 0; off < size; off += CHUNK) {
    const { data } = await Filesystem.readFile({ path, directory: Directory.Cache, offset: off, length: Math.min(CHUNK, size - off) });
    const bin = atob(data as string);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    parts.push(bytes);
  }
  const blob = new Blob(parts, { type: 'video/mp4' });
  if (blob.size !== size) throw new TranscodeError('io', `The finished video read back as ${blob.size} bytes, want ${size}`);
  return blob;
}

class Session implements TranscodeSession {
  private readonly batch = newBatch();
  private readonly dir = `${ROOT}/${this.batch}`;
  private webm = '';
  private wav = '';
  private runs = 0;
  private cancelled = false;

  async stage(webm: Blob, wav: Blob | null, onProgress: (p: number) => void) {
    const total = webm.size + (wav?.size ?? 0) || 1;
    let done = 0;
    const slice = (n: number) => {
      if (this.cancelled) throw new TranscodeError('cancelled', 'Cancelled');
      onProgress(Math.min(1, (done += n) / total));
    };
    try {
      this.webm = await writeBlob(webm, `${this.dir}/video.webm`, slice);
      this.wav = wav ? await writeBlob(wav, `${this.dir}/song.wav`, slice) : '';
    } catch (e) {
      // A full disk or a missing cache folder shows up here: say which, so the page can tell "disk" from the rest.
      throw /ENOSPC|space/i.test(String((e as Error)?.message)) ? new TranscodeError('disk', (e as Error).message) : toError(e);
    }
  }

  async run({ bitrate, audio, onProgress }: { bitrate: number; audio: boolean; onProgress: (p: number) => void }) {
    if (this.cancelled) throw new TranscodeError('cancelled', 'Cancelled');
    const name = `reel-${++this.runs}.mp4`;
    const path = `${this.dir}/${name}`;
    const listener = await VideoTranscode.addListener('progress', (e) => onProgress(e.p));
    try {
      const outUri = (await Filesystem.getUri({ path, directory: Directory.Cache })).uri;
      let r: TranscodeResult & { uri: string };
      // A Cancel that landed while the listener and the path were being set up has nothing to stop yet: look again right before starting.
      if (this.cancelled) throw new TranscodeError('cancelled', 'Cancelled');
      try {
        const started = VideoTranscode.transcode({ webmPath: this.webm, wavPath: audio && this.wav ? this.wav : null, bitrate: Math.round(bitrate), outPath: outUri, fault: testFault() });
        // The native side orders a cancel after the start it was sent behind: one that lands during this very call still finds the job.
        if (this.cancelled) void VideoTranscode.cancel().catch(() => {});
        r = await started;
      } catch (e) {
        throw toError(e);
      }
      try {
        const blob = await readBlob(r.uri, path, r.size);
        return { ...r, blob };
      } finally {
        // The Blob holds the bytes now; the cache copy is not needed (the next run writes its own file).
        await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {});
      }
    } finally {
      await listener.remove().catch(() => {});
    }
  }

  cancel() {
    this.cancelled = true;
    void VideoTranscode.cancel().catch(() => {});
  }

  close() {
    return removeBatch(this.batch);
  }
}

let cached: Promise<TranscodeBackend | null> | undefined;

/** The slow path's backend, or null when this APK does not have the plugin (or it does not answer). Asked once. */
export function backend(): Promise<TranscodeBackend | null> {
  return (cached ??= (async () => {
    if (!Capacitor.isPluginAvailable('VideoTranscode')) return null;
    try {
      const info = await Native.getTranscodeInfo();
      if (!(info?.transcodeVersion >= 1)) return null;
      return { info: { version: info.transcodeVersion, encoders: info.encoders ?? [] }, open: () => new Session() };
    } catch (e) {
      console.warn('[postique] the transcode plugin did not answer, no slow path', e);
      return null;
    }
  })());
}
