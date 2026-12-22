/**
 * My songs (music R1, W3b §4.2): the user's own audio files, kept in `postique-music.mine`, beat-found on the phone, never uploaded.
 * `addMine(file)` resolves at once with a 'finding' row; the Worker (beat.worker.ts) streams the file and the row turns 'ready' (or an error).
 * A record that has no beat result when the app starts again (the phone killed the tab mid-analysis) is analysed again: 'finding' never sticks.
 */
import { tx } from './db';
import { analyseBuffer, FALLBACK_BYTES, Unreadable, type Analysis } from './analyse';
import { ms } from './strings';
import type { Hit } from '../engine/beat/types';
import type { Song } from './types';

/**
 * Version of the hit finder (hits.ts) that wrote a record's `hits`. A record without it has not been looked at yet and is analysed again, once, in the
 * background (see `migrateHits`); `hits: []` with the version means "looked, found none" and is never looked at again. Bump it to look again at every song.
 */
const HITS_V = 2;
/** A look at a song that did not end (the Worker died, the tab was killed) is tried again in the next session, this many times, then the song counts as "found none". */
const HITS_TRIES = 3;
let migrationScheduled = false;

/** A phone's songs may be big; 60 MB is the most one file may be. */
export const MAX_FILE_BYTES = 60 * 1024 * 1024;
/** A Reel needs at least 8 s of song (Short is up to 10 s; with the 1 s lead-in a song shorter than this cannot fill even that). */
export const MIN_SECONDS = 8.5;

type Err = NonNullable<Song['err']>;
type Rec = {
  id: string;
  name: string;
  type: string;
  size: number;
  added: number;
  /** The file; dropped for rows that failed (nothing to play). */
  blob?: Blob;
  status: 'finding' | 'ready' | 'error';
  err?: Err;
  length?: number;
  bpm?: number;
  beats?: number[];
  downbeats?: number[];
  peaks?: Float32Array;
  energy?: number;
  conf?: number;
  hook?: number;
  hits?: Hit[];
  hitsV?: number;
  /** Looks at this song for hits that were started (counted before each one, so a tab the phone killed counts too); gone once hitsV is written. */
  hitsTry?: number;
};

/** First bytes of the file against the signatures of the formats the app reads (not only the MIME type, which a phone may leave empty or wrong). */
export function sniffAudio(b: Uint8Array): boolean {
  const s = (o: number, t: string) => t.split('').every((c, i) => b[o + i] === c.charCodeAt(0));
  return (
    s(0, 'ID3') ||
    (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || // MPEG audio frame or ADTS AAC
    s(4, 'ftyp') ||
    (s(0, 'RIFF') && s(8, 'WAVE')) ||
    s(0, 'OggS') ||
    s(0, 'fLaC')
  );
}

let cache: Rec[] | null = null;
/** Rows that cannot be stored (the phone is out of space): shown for this session only. */
const loose: Rec[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((cb) => cb());
export const onMine = (cb: () => void): (() => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

const all = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

async function load(): Promise<Rec[]> {
  if (cache) return cache;
  const rows = await tx(['mine'], 'readonly', (t) => all(t.objectStore('mine').getAll()) as Promise<Rec[]>);
  cache = rows.sort((a, b) => b.added - a.added);
  // Kill safety: a row without a beat result starts over.
  for (const r of cache) if (r.status === 'finding' || (r.status === 'ready' && !r.beats)) void analyse(r.id);
  if (!migrationScheduled) {
    migrationScheduled = true;
    idle(() => void migrateHits());
  }
  return cache;
}

const put = (r: Rec) => tx(['mine'], 'readwrite', (t) => void t.objectStore('mine').put(r));
const meanEnergy = (e?: Float32Array) => (e && e.length ? e.reduce((a, b) => a + b, 0) / e.length : undefined);

function toSong(r: Rec): Song {
  const len = r.length ?? 0;
  return {
    src: 'mine',
    id: r.id,
    title: r.name,
    sub: ms().subMine(len),
    bpm: r.bpm ? Math.round(r.bpm) : 0,
    length: len,
    status: r.status,
    ...(r.err ? { err: r.err } : {}),
    ...(r.beats ? { beats: r.beats, downbeats: r.downbeats } : {}),
    hook: r.hook ?? 0,
    ...(r.hits ? { hits: r.hits } : {}),
    ...(r.peaks ? { peaks: r.peaks } : {}),
    ...(r.energy !== undefined ? { energy: r.energy } : {}),
    ...(r.conf !== undefined ? { conf: r.conf } : {}),
  };
}

export async function listMine(): Promise<Song[]> {
  const rows = await load();
  return [...loose, ...rows].map(toSong);
}

export async function mineBytes(id: string): Promise<Blob> {
  const r = (await load()).find((x) => x.id === id);
  if (!r?.blob) throw new Error('this song is not on this phone');
  return r.blob;
}

export async function removeMine(id: string): Promise<void> {
  const li = loose.findIndex((x) => x.id === id);
  if (li >= 0) loose.splice(li, 1);
  const rows = await load().catch(() => [] as Rec[]);
  const i = rows.findIndex((x) => x.id === id);
  if (i >= 0) rows.splice(i, 1);
  await tx(['mine'], 'readwrite', (t) => void t.objectStore('mine').delete(id)).catch(() => {});
  emit();
}

/** One analysis at a time: the Worker is cheap but a phone is not (and each one decodes a whole song). */
let queue: Promise<unknown> = Promise.resolve();
const running = new Set<string>();

function analyse(id: string, job: (id: string) => Promise<void> = run): Promise<void> {
  if (running.has(id)) return Promise.resolve();
  running.add(id);
  const next = queue.then(async () => {
    try {
      await job(id);
    } finally {
      running.delete(id);
    }
  });
  queue = next.catch(() => {});
  return next;
}

/** A row the person removed while its beat was being found must not come back when the analysis ends. */
const alive = (r: Rec) => cache?.includes(r) || loose.includes(r);

async function fail(r: Rec, err: Err) {
  if (!alive(r)) return;
  r.status = 'error';
  r.err = err;
  delete r.blob;
  await put(r).catch(() => {});
  emit();
}

async function viaWorker(blob: Blob): Promise<Analysis> {
  const w = new Worker(new URL('./beat.worker.ts', import.meta.url), { type: 'module' });
  try {
    return await new Promise<Analysis>((resolve, reject) => {
      w.onmessage = (e: MessageEvent) => {
        if (e.data.error) reject(e.data.error === 'unreadable' ? new Unreadable(e.data.why) : new Error('fallback: ' + e.data.why));
        else if (e.data.result) resolve(e.data.result as Analysis);
      };
      w.onerror = (e) => reject(new Crash(e.message || 'worker failed'));
      w.postMessage({ id: 1, blob });
    });
  } finally {
    w.terminate();
  }
}

/** The Worker itself died (out of memory, a crash): not "this phone cannot decode the file", so no fallback and no verdict about the song. */
class Crash extends Error {}

/** The file is too big for the whole-file fallback decode. */
class TooBig extends Error {}

/** The Worker, then (when this phone's WebCodecs cannot decode it there) the whole-file decode, small files only. */
async function decode(blob: Blob): Promise<Analysis> {
  try {
    return await viaWorker(blob);
  } catch (e) {
    if (e instanceof Unreadable) throw e;
    if (blob.size > FALLBACK_BYTES) throw new TooBig();
    return analyseBuffer(blob, () => {});
  }
}

async function run(id: string) {
  const r = (await load()).find((x) => x.id === id) ?? loose.find((x) => x.id === id);
  if (!r) return;
  // A 'finding' row that has lost its file (evicted, unreadable) can never finish: it says so instead of spinning for ever.
  if (!r.blob) return fail(r, 'decode');
  let a: Analysis;
  try {
    a = await decode(r.blob);
  } catch (e) {
    return fail(r, e instanceof TooBig ? 'big' : 'decode');
  }
  if (!alive(r)) return;
  if (a.length < MIN_SECONDS) {
    r.length = a.length;
    return fail(r, 'short');
  }
  Object.assign(r, { status: 'ready', length: a.length, bpm: a.bpm, beats: a.beats, downbeats: a.downbeats, peaks: a.peaks, energy: meanEnergy(a.energy), conf: a.conf, hook: a.hook, hits: a.hits, hitsV: HITS_V });
  delete r.err;
  await put(r).catch(() => {});
  emit();
}

/**
 * The later look at a song that was found before hits existed (B-050): the row is `ready` and stays so whatever happens, and only `hits` / `hitsV`
 * are written (never beats, bpm, hook, downbeats), so a saved reel keeps its beat grid. `hitsV` is the verdict "looked": written when the Worker
 * answered, when the file is unreadable, or when this phone cannot decode it at all. Where the Worker cannot decode a file it is decoded whole
 * (files up to FALLBACK_BYTES, at idle: that is main-thread work); where the Worker dies the song is left unlooked and tried in the next session,
 * HITS_TRIES times at most, and then it is "found none".
 */
async function runHits(id: string) {
  const r = (await load()).find((x) => x.id === id);
  if (!r?.blob) return;
  const tries = r.hitsTry ?? 0;
  let hits: Hit[] | null = null;
  if (tries >= HITS_TRIES) hits = [];
  else {
    // Counted before the look: an out-of-memory tab never gets to say it failed.
    r.hitsTry = tries + 1;
    await put(r).catch(() => {});
    try {
      hits = (await viaWorker(r.blob)).hits;
    } catch (e) {
      if (e instanceof Unreadable) hits = [];
      else if (e instanceof Crash) hits = null;
      else if (r.blob.size > FALLBACK_BYTES) hits = [];
      else {
        await idlePromise();
        hits = await analyseBuffer(r.blob, () => {}).then(
          (a) => a.hits,
          (e2) => (e2 instanceof Unreadable ? [] : null),
        );
      }
    }
  }
  if (!hits || !alive(r)) return;
  // The record on disk gets the hits now; the one the app shows waits while an editor is planning this song's cuts (see holdSong).
  const saved: Rec = { ...r, hits, hitsV: HITS_V };
  delete saved.hitsTry;
  await put(saved).catch(() => {});
  if (held.has(id)) deferred.set(id, hits);
  else apply(r, hits);
}

function apply(r: Rec, hits: Hit[]) {
  if (!alive(r)) return;
  r.hits = hits;
  r.hitsV = HITS_V;
  delete r.hitsTry;
  emit();
}

/** Song ids an open editor is cutting a Reel to, and hits found for them meanwhile: they would re-plan the cuts under the person's hands, so they are shown from the next open. */
const held = new Map<string, number>();
const deferred = new Map<string, Hit[]>();
export function holdSong(id: string): () => void {
  held.set(id, (held.get(id) ?? 0) + 1);
  return () => {
    const n = (held.get(id) ?? 1) - 1;
    if (n > 0) {
      held.set(id, n);
      return;
    }
    held.delete(id);
    const hits = deferred.get(id);
    deferred.delete(id);
    const r = cache?.find((x) => x.id === id);
    if (hits && r) apply(r, hits);
  };
}

/** When the phone is not busy (a few seconds at the latest), so background work never competes with the editor. */
const idle = (fn: () => void) => {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 8000 });
  else setTimeout(fn, 3000);
};
const idlePromise = () => (typeof window === 'undefined' ? Promise.resolve() : new Promise<void>((done) => idle(done)));

/** Songs found before hits existed: looked at once each, in the same one-at-a-time queue; the next is queued only when the one before is done, and each waits for the phone to be idle. */
async function migrateHits() {
  for (const r of (await load()).filter((x) => x.status === 'ready' && x.beats && x.blob && (x.hitsV ?? 0) < HITS_V)) {
    await idlePromise();
    await analyse(r.id, runHits);
  }
}

const idOf = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const nameOf = (f: File) => (f.name || 'My song').replace(/\.[^.]+$/, '').trim() || 'My song';

/** Adds a song file. Resolves at once with the row ('finding', or an error row for a file that cannot be used); the beat result follows through `onMine`. */
export async function addMine(file: File): Promise<Song> {
  const rows = await load().catch(() => [] as Rec[]);
  const r: Rec = { id: idOf(), name: nameOf(file), type: file.type, size: file.size, added: Date.now(), blob: file, status: 'finding' };
  let err: Err | undefined;
  if (file.size > MAX_FILE_BYTES) err = 'big';
  else if (!sniffAudio(new Uint8Array(await file.slice(0, 16).arrayBuffer()))) err = 'decode';
  if (err) {
    // Nothing to keep: the row says why, and Remove clears it.
    r.status = 'error';
    r.err = err;
    delete r.blob;
  }
  try {
    await put(r);
    rows.unshift(r);
  } catch (e) {
    // QuotaExceededError (or a database that will not open): the row lives for this session, with the reason.
    r.status = 'error';
    r.err = 'quota';
    delete r.blob;
    loose.unshift(r);
    emit();
    void e;
    return toSong(r);
  }
  emit();
  if (!err) void analyse(r.id);
  return toSong(r);
}
