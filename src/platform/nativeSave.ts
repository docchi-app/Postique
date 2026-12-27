/**
 * Save to the phone's gallery and share, in the Android app. Loaded on demand (see export.ts), so the website never ships it.
 *
 * A finished file is a Blob in the page. It crosses the bridge in 1 MB slices, each as one small base64 string, into
 * Cache/out/<batch>/<name>; never as one big string (a 20 MB video would be a 27 MB string on both sides).
 *  - Save: the GallerySaver plugin (android/.../GallerySaverPlugin.java) copies the file into DCIM/Postique through MediaStore, then deletes it.
 *  - Share: the files stay in the cache, as content:// URIs from the FileProvider, for the share sheet to read. A batch is only removed
 *    once it is an hour old (at app start and whenever a new export starts), because the other app may still be reading it.
 */
import { registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { Exported, DownloadOpts } from '../engine/export';

type GallerySaverPlugin = {
  save(o: { path: string; mime: string; name: string; takenAt?: number }): Promise<{ uri: string; size: number }>;
  delete(o: { uri: string }): Promise<void>;
};
const GallerySaver = registerPlugin<GallerySaverPlugin>('GallerySaver');

export const CHUNK = 1024 * 1024;
export const ROOT = 'out';
const MAX_AGE_MS = 60 * 60 * 1000;
/** How much of the progress bar the copy to the cache takes; the rest is the copy into the gallery. */
const STAGE_SHARE = 0.9;

export type SaveResult = 'saved' | 'denied' | 'failed' | 'cancelled';
export type ShareResult = 'shared' | 'cancelled' | 'failed';

/** `<time in ms>-<random>`: the time is what the cleanup reads, so it needs no file dates. */
export const newBatch = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function base64(part: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const s = r.result as string;
      res(s.slice(s.indexOf(',') + 1));
    };
    r.onerror = () => rej(r.error ?? new Error('Could not read the file'));
    r.readAsDataURL(part);
  });
}

/** Writes one Blob to Cache/<path>, one 1 MB slice at a time (never one big string). `onSlice` gets the bytes of each slice as it lands. */
export async function writeBlob(blob: Blob, path: string, onSlice: (bytes: number) => void = () => {}): Promise<string> {
  let off = 0;
  do {
    const part = blob.slice(off, off + CHUNK);
    const data = await base64(part);
    if (off === 0) await Filesystem.writeFile({ path, directory: Directory.Cache, data, recursive: true });
    else await Filesystem.appendFile({ path, directory: Directory.Cache, data });
    off += part.size;
    onSlice(part.size);
  } while (off < blob.size);
  return (await Filesystem.getUri({ path, directory: Directory.Cache })).uri;
}

/** Writes every file into Cache/out/<batch>/. `onProgress` gets 0..1. */
export async function stage(outs: Exported[], batch: string, onProgress: (p: number) => void): Promise<string[]> {
  const total = outs.reduce((n, o) => n + o.blob.size, 0) || 1;
  let done = 0;
  const uris: string[] = [];
  for (const o of outs) {
    uris.push(
      await writeBlob(o.blob, `${ROOT}/${batch}/${o.name}`, (n) => {
        done += n;
        onProgress(done / total);
      }),
    );
  }
  return uris;
}

export const removeBatch = (batch: string) => Filesystem.rmdir({ path: `${ROOT}/${batch}`, directory: Directory.Cache, recursive: true }).catch(() => {});

/**
 * Puts the files in DCIM/Postique (one album for photos and videos). All or nothing: if file k fails, the k-1 files already
 * saved are removed again, so a failure leaves nothing behind and a retry never makes duplicates.
 */
export async function saveToGallery(outs: Exported[], onProgress: (p: number) => void = () => {}, opts: DownloadOpts = {}): Promise<SaveResult> {
  const batch = newBatch();
  const saved: string[] = [];
  try {
    const uris = await stage(outs, batch, (p) => onProgress(p * STAGE_SHARE));
    // Galleries list newest first: slide 1 gets the newest time (1 s apart) and is saved last, so a carousel reads 1, 2, 3.
    const base = Date.now();
    for (let n = 0, i = outs.length - 1; i >= 0; i--, n++) {
      // Cancel: what is in the gallery stays (the sheet says how many), nothing more is written.
      if (opts.signal?.aborted) return 'cancelled';
      const o = outs[i];
      saved.push((await GallerySaver.save({ path: uris[i], mime: o.type, name: o.name, takenAt: base - i * 1000 })).uri);
      opts.onWritten?.();
      onProgress(STAGE_SHARE + (1 - STAGE_SHARE) * ((n + 1) / outs.length));
    }
    return 'saved';
  } catch (e) {
    console.warn('[postique] save failed', e);
    await Promise.all(saved.map((uri) => GallerySaver.delete({ uri }).catch(() => {})));
    return (e as { code?: string }).code === 'PERMISSION_DENIED' ? 'denied' : 'failed';
  } finally {
    await removeBatch(batch);
  }
}

/** Opens the system share sheet with all the files. */
export async function shareFiles(outs: Exported[], onProgress: (p: number) => void = () => {}): Promise<ShareResult> {
  const batch = newBatch();
  let uris: string[];
  try {
    uris = await stage(outs, batch, onProgress);
  } catch (e) {
    console.warn('[postique] share failed', e);
    await removeBatch(batch);
    return 'failed';
  }
  try {
    await Share.share({ files: uris });
    return 'shared';
  } catch (e) {
    // The plugin rejects "Share canceled" when the sheet is dismissed without picking an app.
    if (/cancel/i.test((e as Error).message ?? '')) return 'cancelled';
    console.warn('[postique] share failed', e);
    await removeBatch(batch);
    return 'failed';
  }
}

/** Removes export batches more than an hour old (what is left of shares, or of a save that was cut off). */
export async function cleanOldBatches() {
  try {
    const { files } = await Filesystem.readdir({ path: ROOT, directory: Directory.Cache });
    const cutoff = Date.now() - MAX_AGE_MS;
    await Promise.all(
      files.filter((f) => !(Number.parseInt(f.name, 10) > cutoff)).map((f) => removeBatch(f.name)),
    );
  } catch {
    /* nothing exported yet */
  }
}
