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
import type { Exported } from '../engine/export';

type GallerySaverPlugin = {
  save(o: { path: string; mime: string; name: string }): Promise<{ uri: string; size: number }>;
};
const GallerySaver = registerPlugin<GallerySaverPlugin>('GallerySaver');

const CHUNK = 1024 * 1024;
const ROOT = 'out';
const MAX_AGE_MS = 60 * 60 * 1000;
/** How much of the progress bar the copy to the cache takes; the rest is the copy into the gallery. */
const STAGE_SHARE = 0.9;

export type SaveResult = 'saved' | 'denied' | 'failed';
export type ShareResult = 'shared' | 'cancelled' | 'failed';

/** `<time in ms>-<random>`: the time is what the cleanup reads, so it needs no file dates. */
const newBatch = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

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

/** Writes every file into Cache/out/<batch>/, one 1 MB slice at a time. `onProgress` gets 0..1. */
async function stage(outs: Exported[], batch: string, onProgress: (p: number) => void): Promise<string[]> {
  const total = outs.reduce((n, o) => n + o.blob.size, 0) || 1;
  let done = 0;
  const uris: string[] = [];
  for (const o of outs) {
    const path = `${ROOT}/${batch}/${o.name}`;
    let off = 0;
    do {
      const part = o.blob.slice(off, off + CHUNK);
      const data = await base64(part);
      if (off === 0) await Filesystem.writeFile({ path, directory: Directory.Cache, data, recursive: true });
      else await Filesystem.appendFile({ path, directory: Directory.Cache, data });
      off += part.size;
      done += part.size;
      onProgress(done / total);
    } while (off < o.blob.size);
    uris.push((await Filesystem.getUri({ path, directory: Directory.Cache })).uri);
  }
  return uris;
}

const removeBatch = (batch: string) => Filesystem.rmdir({ path: `${ROOT}/${batch}`, directory: Directory.Cache, recursive: true }).catch(() => {});

/**
 * Files of a save that stopped halfway. A retry of the same batch skips them, so a carousel is never saved twice;
 * once the whole batch has gone through they are forgotten (saving the same files again later makes copies, as asked).
 */
const savedSoFar = new WeakSet<Blob>();

/** Puts the files in DCIM/Postique (one album for photos and videos). */
export async function saveToGallery(outs: Exported[], onProgress: (p: number) => void = () => {}): Promise<SaveResult> {
  const batch = newBatch();
  const todo = outs.filter((o) => !savedSoFar.has(o.blob));
  try {
    const uris = await stage(todo, batch, (p) => onProgress(p * STAGE_SHARE));
    for (const [i, o] of todo.entries()) {
      await GallerySaver.save({ path: uris[i], mime: o.type, name: o.name });
      savedSoFar.add(o.blob);
      onProgress(STAGE_SHARE + (1 - STAGE_SHARE) * ((i + 1) / todo.length));
    }
    for (const o of outs) savedSoFar.delete(o.blob);
    return 'saved';
  } catch (e) {
    console.warn('[postique] save failed', e);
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
