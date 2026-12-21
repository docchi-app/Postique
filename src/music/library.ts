/*
 * The Postique beats library (features/music-w3.md §3.2): the index on Pages, the songs downloaded on first use, and what is kept on the phone.
 *   index   music/v1/index.json, read at most once per 6 h, the last good copy kept; a bad, newer or missing one never breaks the list
 *   songs   a track is fetched on its first preview / use / draft, checked against the index (length), decoded once for its waveform, stored
 *           in `postique-music` as {bytes, map, peaks}; at most 2 downloads at a time
 *   cache   LRU on `used`, 40 MB of track bytes; a song that any draft uses is never evicted
 * Hidden tracks are not listed but still resolve (`getOwnSong`), so a draft made with a song that was later dropped still opens with it.
 */
import { isNative } from '../platform';
import { SITE_BASE } from '../platform/site';
import { toast } from '../platform/toast';
import { listDrafts } from '../drafts/db';
import * as db from './db';
import { ms } from './strings';
import { VIBES } from './vibes';
import type { BeatMap, LibraryIndex, Song, TrackEntry } from './types';

export const LIBRARY_BASE = isNative ? SITE_BASE + 'music/v1/' : new URL('music/v1/', document.baseURI).href;
const FRESH_MS = 6 * 3600_000;
const FETCH_TIMEOUT_MS = 8000;
const CAP_BYTES = 40 * 1024 * 1024;
const PEAKS = 480;

/** QA: `localStorage['postique.dev.musiccap']` = a smaller cap in bytes, to exercise the LRU with a few songs. */
const capBytes = () => {
  try {
    const v = Number(localStorage.getItem('postique.dev.musiccap'));
    if (v > 0) return v;
  } catch {
    // blocked
  }
  return CAP_BYTES;
};

type Info = { hash: string; size: number; used: number };

let all: TrackEntry[] = [];
let indexAt = 0;
let state: 'loading' | 'ready' | 'offline' = 'loading';
const cached = new Map<string, Info>();
/** Tracks that could not be stored (full phone) but play from memory this session. */
const mem = new Map<string, db.TrackRecord>();
const progress = new Map<string, number>();
const listeners = new Set<() => void>();
let restored: Promise<void> | null = null;
/** The last network try failed (or the phone says it is offline): "Needs internet" tags show, ▶ of an uncached song is off. */
let netFail = false;
const setNet = (down: boolean) => {
  if (netFail === down) return;
  netFail = down;
  emit();
};
export const netDown = (): boolean => netFail || (typeof navigator !== 'undefined' && navigator.onLine === false);
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => setNet(false));
  window.addEventListener('offline', () => emit());
}
let inflightIndex: Promise<TrackEntry[]> | null = null;

const emit = () => listeners.forEach((cb) => cb());
export const onLibrary = (cb: () => void): (() => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

const hashOf = (file: string) => file.split('.').at(-2) ?? '';

/** What the Music screens need to know: 'loading' until the first answer, 'offline' = no index at all (never fetched, and now failing). */
export const indexState = () => state;

/** Entries a person sees (not hidden). */
const listed = () => all.filter((t) => !t.hidden);

/** One index entry, valid or not: bad ones are skipped, never thrown on. */
function goodEntry(t: unknown): TrackEntry | null {
  const e = t as Partial<TrackEntry> | null;
  if (!e || typeof e !== 'object') return null;
  const str = (v: unknown) => typeof v === 'string' && v.length > 0;
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  if (!str(e.id) || !str(e.title) || !VIBES.some((v) => v.id === e.vibe) || !num(e.bpm) || !num(e.length) || !num(e.bars)) return null;
  if (!str(e.file) || !num(e.bytes) || !str(e.map) || !num(e.hook) || !Array.isArray(e.tags)) return null;
  if (!/^[\w-]+\.[0-9a-f]{8}\.m4a$/.test(e.file!) || !/^[\w-]+\.[0-9a-f]{8}\.json$/.test(e.map!)) return null;
  return {
    id: e.id!,
    title: e.title!,
    ...(str(e.titleHi) ? { titleHi: e.titleHi } : {}),
    vibe: e.vibe!,
    bpm: e.bpm!,
    length: e.length!,
    bars: e.bars!,
    file: e.file!,
    bytes: e.bytes!,
    map: e.map!,
    hook: e.hook!,
    tags: e.tags!.filter((x): x is string => typeof x === 'string'),
    ...(e.hidden ? { hidden: true } : {}),
    ...(e.isNew ? { isNew: true } : {}),
  };
}

/** The entries of an index file, or null when the file cannot be used at all (not JSON, not schema 1). */
export function parseIndex(o: unknown): TrackEntry[] | null {
  const f = o as Partial<LibraryIndex> | null;
  if (!f || f.schema !== 1 || !Array.isArray(f.tracks)) return null;
  const seen = new Set<string>();
  const out: TrackEntry[] = [];
  for (const t of f.tracks) {
    const g = goodEntry(t);
    if (g && !seen.has(g.id)) {
      seen.add(g.id);
      out.push(g);
    }
  }
  return out;
}

/** What the phone kept from earlier sessions: the last good index and the songs it holds. Once. */
function restore(): Promise<void> {
  return (restored ??= (async () => {
    try {
      const [idx, at, infos] = await Promise.all([db.getMeta<unknown>('index'), db.getMeta<number>('indexAt'), db.trackInfos()]);
      const entries = idx ? parseIndex(idx) : null;
      if (entries) {
        all = entries;
        indexAt = typeof at === 'number' ? at : 0;
      }
      for (const i of infos) cached.set(i.id, { hash: i.hash, size: i.size, used: i.used });
    } catch {
      // No storage (private window): the library works for this session only.
    }
  })());
}

/**
 * The songs to list. Reads the index from the phone first, then from the site when the phone's copy is older than 6 hours (or there is none).
 * Never rejects: with no index at all the list is empty and `indexState()` says 'offline'.
 */
export function loadIndex(force = false): Promise<TrackEntry[]> {
  if (inflightIndex) return inflightIndex;
  inflightIndex = (async () => {
    await restore();
    const fresh = all.length > 0 && Date.now() - indexAt < FRESH_MS;
    if (fresh && !force) {
      state = 'ready';
      emit();
      return listed();
    }
    state = all.length ? 'ready' : 'loading';
    try {
      const res = await fetch(LIBRARY_BASE + 'index.json', { cache: 'no-cache', credentials: 'omit', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (!res.ok) throw new Error('index ' + res.status);
      const body: unknown = await res.json();
      const entries = parseIndex(body);
      if (!entries) throw new Error('index not usable');
      all = entries;
      indexAt = Date.now();
      state = 'ready';
      setNet(false);
      void db.setMeta('index', body).then(() => db.setMeta('indexAt', indexAt)).catch(() => undefined);
    } catch {
      // Offline, slow, broken or newer than this app understands: the last good index stays.
      state = all.length ? 'ready' : 'offline';
      setNet(true);
    }
    emit();
    return listed();
  })().finally(() => {
    inflightIndex = null;
  });
  return inflightIndex;
}

/** The listed songs as every screen sees them (no network). */
export function ownSongs(): Song[] {
  return listed().map((e) => songOf(e));
}

export const entryOf = (id: string) => all.find((t) => t.id === id);

function songOf(e: TrackEntry, rec?: { map: BeatMap; peaks: Float32Array }): Song {
  const have = cached.get(e.id);
  const ok = mem.has(e.id) || (!!have && have.hash === hashOf(e.file));
  return {
    src: 'own',
    id: e.id,
    title: e.title,
    sub: `Postique beat · ${Math.floor(e.length / 60)}:${String(Math.round(e.length % 60)).padStart(2, '0')}`,
    vibe: e.vibe,
    bpm: rec ? rec.map.bpm : e.bpm,
    length: e.length,
    status: ok ? 'ready' : 'remote',
    hook: e.hook,
    ...(rec ? { beats: rec.map.beats, downbeats: rec.map.downbeats, ...(goodHits(rec.map.hits) ? { hits: rec.map.hits } : {}), peaks: rec.peaks } : {}),
  };
}

/** A map's `hits` is used only when it is a list of { t, kind } (an older map has none, a broken one is ignored, never thrown on). */
const goodHits = (h: unknown): h is NonNullable<BeatMap['hits']> =>
  Array.isArray(h) && h.every((x) => x && typeof x.t === 'number' && Number.isFinite(x.t) && (x.kind === 'roll' || x.kind === 'accent' || x.kind === 'drop' || x.kind === 'fill'));

/** Is this song's current file on the phone? */
export async function isCached(id: string): Promise<boolean> {
  await restore();
  const e = entryOf(id);
  if (mem.has(id)) return true;
  const have = cached.get(id);
  return !!have && (!e || have.hash === hashOf(e.file));
}

export const downloadProgress = (id: string): number | null => progress.get(id) ?? null;

/* ----------------------------------------------------------------------------------------------------------- download */

let active = 0;
const waiting: (() => void)[] = [];
const slot = () =>
  new Promise<void>((resolve) => {
    if (active < 2) {
      active++;
      resolve();
    } else waiting.push(() => (active++, resolve()));
  });
const release = () => {
  active--;
  waiting.shift()?.();
};

const fetching = new Map<string, Promise<db.TrackRecord>>();
/** `<id>:<map file>` of the map refreshes already tried this session. */
const mapTried = new Set<string>();

async function fetchBytes(e: TrackEntry): Promise<ArrayBuffer> {
  const res = await fetch(LIBRARY_BASE + e.file, { credentials: 'omit' });
  if (!res.ok) throw new Error('song ' + res.status);
  const total = Number(res.headers.get('content-length')) || e.bytes;
  const reader = res.body?.getReader();
  if (!reader) return await res.arrayBuffer();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    progress.set(e.id, Math.min(0.99, got / total));
    emit();
  }
  const out = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out.buffer;
}

/** 480 loudness values (0..1) over the whole song, for the song sheet's waveform. Decodes once, off the realtime context. */
async function peaksOf(bytes: ArrayBuffer): Promise<Float32Array> {
  const C = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!C) throw new Error('no audio');
  const buf = await new C(1, 1, 44100).decodeAudioData(bytes.slice(0));
  const ch = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const per = Math.max(1, Math.floor(buf.length / PEAKS));
  const out = new Float32Array(PEAKS);
  let top = 0;
  for (let p = 0; p < PEAKS; p++) {
    let m = 0;
    for (let i = p * per, end = Math.min(buf.length, i + per); i < end; i += 8) for (const c of ch) m = Math.max(m, Math.abs(c[i]));
    out[p] = m;
    top = Math.max(top, m);
  }
  if (top > 0) for (let p = 0; p < PEAKS; p++) out[p] /= top;
  return out;
}

/** The beat map file the index names for a track, checked for the fields the plan needs. */
async function fetchMap(e: TrackEntry): Promise<BeatMap> {
  const res = await fetch(LIBRARY_BASE + e.map, { credentials: 'omit' });
  if (!res.ok) throw new Error('map ' + res.status);
  const map = (await res.json()) as BeatMap;
  if (!Array.isArray(map.beats) || !Array.isArray(map.downbeats) || typeof map.bpm !== 'number') throw new Error('beat map not usable');
  return map;
}

async function download(e: TrackEntry): Promise<db.TrackRecord> {
  await slot();
  progress.set(e.id, 0);
  emit();
  try {
    const [bytes, map] = await Promise.all([fetchBytes(e), fetchMap(e)]);
    if (bytes.byteLength !== e.bytes) throw new Error(`song is ${bytes.byteLength} bytes, expected ${e.bytes}`);
    const rec: db.TrackRecord = { id: e.id, hash: hashOf(e.file), mapHash: hashOf(e.map), bytes, map, peaks: await peaksOf(bytes), used: Date.now() };
    try {
      await db.putTrack(rec);
      mem.delete(e.id);
      cached.set(e.id, { hash: rec.hash, size: bytes.byteLength, used: rec.used });
      void evict(e.id);
    } catch (err) {
      // A full phone (or no storage): the song still plays this session.
      mem.set(e.id, rec);
      if ((err as { name?: string })?.name === 'QuotaExceededError') toast(ms().quota);
    }
    setNet(false);
    return rec;
  } catch (err) {
    setNet(true);
    throw err;
  } finally {
    progress.delete(e.id);
    release();
    emit();
  }
}

/**
 * A song on the phone whose index entry now names another map (the same audio): the new map is fetched and stored, the song is not downloaded again.
 * Offline or a bad map: the record as it is (its old map still works, the plan just has no hits).
 */
async function refreshMap(e: TrackEntry, rec: db.TrackRecord): Promise<db.TrackRecord> {
  // One try per map per session: offline, the next call must not wait on the network again.
  const key = e.id + ':' + e.map;
  if (mapTried.has(key)) return rec;
  mapTried.add(key);
  try {
    const next: db.TrackRecord = { ...rec, map: await fetchMap(e), mapHash: hashOf(e.map), used: Date.now() };
    try {
      await db.putTrack(next);
    } catch {
      mem.set(e.id, next); // a full phone: the new map still serves this session
    }
    return next;
  } catch {
    return rec;
  }
}

/** The song's record: from memory or the phone, else downloaded now. Rejects when the song is unknown, or not on the phone and not reachable. */
async function record(id: string): Promise<db.TrackRecord> {
  await restore();
  if (!all.length) await loadIndex();
  const e = entryOf(id);
  if (!e) throw new Error('unknown song ' + id);
  const m = mem.get(id);
  if (m && m.hash === hashOf(e.file)) return m;
  const have = cached.get(id);
  let stale: db.TrackRecord | undefined;
  if (have && have.hash === hashOf(e.file)) {
    const rec = await db.getTrack(id).catch(() => undefined);
    if (rec && rec.hash === hashOf(e.file)) {
      have.used = Date.now();
      void db.touchTrack(id);
      if (rec.mapHash === hashOf(e.map)) return rec;
      stale = rec;
    } else cached.delete(id);
  }
  let p = fetching.get(id);
  if (!p) {
    p = (stale ? refreshMap(e, stale) : download(e)).finally(() => fetching.delete(id));
    fetching.set(id, p);
  }
  const rec = await p;
  emit();
  return rec;
}

export async function trackBytes(id: string): Promise<ArrayBuffer> {
  return (await record(id)).bytes;
}
export async function trackMap(id: string): Promise<BeatMap> {
  return (await record(id)).map;
}
export async function trackPeaks(id: string): Promise<Float32Array> {
  return (await record(id)).peaks;
}

/** Downloads the song if it is not on the phone (the first ▶ or Use). Resolves with the song, filled in with its beats and waveform. */
export async function fetchOwnSong(id: string): Promise<Song> {
  const rec = await record(id);
  return songOf(entryOf(id)!, rec);
}

/**
 * A song by id for drafts and the editor, including hidden ones. Without `download` (or offline and not kept) the song comes back as
 * 'remote' with no beats; null when the id is not in the library at all.
 */
export async function getOwnSong(id: string, download = true): Promise<Song | null> {
  await restore();
  if (!all.length) await loadIndex();
  const e = entryOf(id);
  if (!e) return null;
  if (download || (await isCached(id))) {
    try {
      return await fetchOwnSong(id);
    } catch {
      // Not on the phone and not reachable: 'remote'.
    }
  }
  return songOf(e);
}

/* ---------------------------------------------------------------------------------------------------------- keeping */

/** Song ids that any draft uses (read only). null when the drafts cannot be read: nothing is evicted then. */
async function pinned(): Promise<Set<string> | null> {
  try {
    const ids = new Set<string>();
    for (const r of await listDrafts()) {
      try {
        const m = (JSON.parse(r.json) as { reel?: { music?: { src?: string; id?: string } } }).reel?.music;
        if (m && m.src === 'own' && typeof m.id === 'string') ids.add(m.id);
      } catch {
        // A record that is not JSON pins nothing.
      }
    }
    return ids;
  } catch {
    return null;
  }
}

/** Keeps the cache under its cap: the oldest song no draft uses goes first, never `keep` (the one just stored). */
export async function evict(keep?: string): Promise<void> {
  const cap = capBytes();
  let total = [...cached.values()].reduce((n, i) => n + i.size, 0);
  if (total <= cap) return;
  const pins = await pinned();
  if (!pins) return;
  const order = [...cached.entries()].filter(([id]) => id !== keep && !pins.has(id)).sort((a, b) => a[1].used - b[1].used);
  for (const [id, info] of order) {
    if (total <= cap) break;
    try {
      await db.deleteTrack(id);
    } catch {
      continue;
    }
    cached.delete(id);
    total -= info.size;
  }
  emit();
}

/** How many drafts use this song (the "Used in N drafts" question before removing a My song). 0 when the drafts cannot be read. */
export async function draftsUsing(src: 'own' | 'mine', id: string): Promise<number> {
  try {
    let n = 0;
    for (const r of await listDrafts()) {
      try {
        const m = (JSON.parse(r.json) as { reel?: { music?: { src?: string; id?: string } } }).reel?.music;
        if (m && m.src === src && m.id === id) n++;
      } catch {
        // not JSON
      }
    }
    return n;
  } catch {
    return 0;
  }
}

/** Songs the phone holds (id, bytes, last use): for QA and for the cache note. */
export const cachedInfo = () => [...cached.entries()].map(([id, i]) => ({ id, ...i }));
