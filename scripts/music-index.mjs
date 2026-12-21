#!/usr/bin/env node
/*
 * Postique beats library (features/music-w3.md §3.1). `music/v1/` holds the songs the app downloads on first play:
 *   <id>.<hash8>.m4a   the song (hash8 = first 8 hex digits of its SHA-256)
 *   <id>.<hash8>.json  its beat map
 *   index.json         { schema: 1, rev, updated, tracks[] }, what the app lists
 *   meta.json          id -> { title, titleHi, vibe, tags, isNew, hidden } (written by hand)
 * Append-only within v1: a published file is never changed or deleted. A dropped song gets "hidden": true in meta.json (old drafts still
 * find it); a re-rendered song gets a new hash and the index points at the new file.
 *
 *   node scripts/music-index.mjs --from <dir> [--dir music/v1]   add / refresh from a folder of <id>.m4a + <id>.json (the generator's out/)
 *   node scripts/music-index.mjs --check [--dir music/v1]        verify the folder (CI): files, hashes, whole bars, ascending beats
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
};
const dir = resolve(opt('dir') || 'music/v1');
const VIBES = ['desi', 'lofi', 'edm', 'dev'];

const sha8 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

/** The start of the highest-energy section that still has at least 16 beats after it (the drop), else 0. */
function hookOf(map) {
  const beats = map.beats ?? [];
  let best = null;
  for (const s of map.sections ?? []) {
    const after = beats.filter((b) => b >= s.start - 1e-6).length;
    if (after >= 16 && (!best || s.energy > best.energy)) best = s;
  }
  return best ? round(best.start) : 0;
}

/** Problems with one beat map, as strings (empty = fine). */
export function mapProblems(map) {
  const bad = [];
  const { beats, downbeats, bars } = map;
  if (!Array.isArray(beats) || beats.length < 4) return ['beats missing'];
  if (!Number.isInteger(bars) || bars < 1) bad.push('bars is not a whole number');
  if (beats.length % 4 !== 0) bad.push(`${beats.length} beats is not whole bars`);
  else if (Number.isInteger(bars) && beats.length !== bars * 4) bad.push(`${beats.length} beats for ${bars} bars`);
  for (let i = 1; i < beats.length; i++) if (!(beats[i] > beats[i - 1])) return [...bad, `beats not ascending at ${i}`];
  if (!Array.isArray(downbeats) || downbeats.length === 0) bad.push('downbeats missing');
  else for (let i = 0; i < downbeats.length; i++) if (Math.abs(downbeats[i] - (beats[i * 4] ?? NaN)) > 1e-3) return [...bad, `downbeat ${i} is not a bar's first beat`];
  return bad;
}

function check() {
  const bad = [];
  const fail = (m) => bad.push(m);
  const idx = existsSync(join(dir, 'index.json')) ? readJson(join(dir, 'index.json')) : null;
  if (!idx) fail('index.json missing');
  else {
    if (idx.schema !== 1) fail('schema is not 1');
    if (!Array.isArray(idx.tracks) || !idx.tracks.length) fail('no tracks');
    const seen = new Set();
    for (const t of idx.tracks ?? []) {
      const at = t.id || '?';
      if (seen.has(t.id)) fail(`${at}: listed twice`);
      seen.add(t.id);
      for (const k of ['id', 'title', 'vibe', 'bpm', 'length', 'bars', 'file', 'bytes', 'map', 'hook', 'tags']) if (t[k] === undefined) fail(`${at}: no ${k}`);
      if (!VIBES.includes(t.vibe)) fail(`${at}: unknown vibe ${t.vibe}`);
      for (const [k, ext] of [['file', 'm4a'], ['map', 'json']]) {
        const name = t[k];
        const m = typeof name === 'string' && name.match(new RegExp(`^${t.id}\\.([0-9a-f]{8})\\.${ext}$`));
        if (!m) {
          fail(`${at}: ${k} "${name}" is not <id>.<hash8>.${ext}`);
          continue;
        }
        const p = join(dir, name);
        if (!existsSync(p)) {
          fail(`${at}: ${name} is missing`);
          continue;
        }
        if (sha8(p) !== m[1]) fail(`${at}: ${name} does not match its hash`);
        if (k === 'file' && readFileSync(p).length !== t.bytes) fail(`${at}: ${name} is ${readFileSync(p).length} bytes, the index says ${t.bytes}`);
        if (k === 'map') for (const p2 of mapProblems(readJson(p))) fail(`${at}: map ${p2}`);
      }
    }
  }
  if (bad.length) {
    console.error('music-index --check FAILED\n - ' + bad.join('\n - '));
    process.exit(1);
  }
  console.log(`music-index --check ok: ${idx.tracks.length} tracks, rev ${idx.rev}, ${dir}`);
}

function build(from) {
  const src = resolve(from);
  const metaFile = join(dir, 'meta.json');
  const meta = existsSync(metaFile) ? readJson(metaFile) : {};
  const old = existsSync(join(dir, 'index.json')) ? readJson(join(dir, 'index.json')) : null;
  mkdirSync(dir, { recursive: true });
  const tracks = [];
  for (const [id, m] of Object.entries(meta)) {
    if (!VIBES.includes(m.vibe) || !m.title) throw new Error(`meta.json: ${id} needs a title and a vibe (${VIBES.join('/')})`);
    const audio = join(src, id + '.m4a');
    const mapSrc = join(src, id + '.json');
    // Nothing new in the source for this id: keep its published entry as it is (append-only).
    if (!existsSync(audio) || !existsSync(mapSrc)) {
      const kept = old?.tracks.find((t) => t.id === id);
      if (!kept) throw new Error(`meta.json lists ${id}, but there is no ${id}.m4a / ${id}.json in ${src} and none published`);
      tracks.push(withMeta(kept, m));
      continue;
    }
    const map = readJson(mapSrc);
    const problems = mapProblems(map);
    if (problems.length) throw new Error(`${id}: ${problems.join('; ')}`);
    const file = `${id}.${sha8(audio)}.m4a`;
    const mapName = `${id}.${sha8(mapSrc)}.json`;
    if (!existsSync(join(dir, file))) copyFileSync(audio, join(dir, file));
    if (!existsSync(join(dir, mapName))) copyFileSync(mapSrc, join(dir, mapName));
    tracks.push(
      withMeta(
        {
          id,
          title: m.title,
          vibe: m.vibe,
          bpm: Math.round(map.bpm),
          length: round(map.length),
          bars: map.bars,
          file,
          bytes: readFileSync(join(dir, file)).length,
          map: mapName,
          // The generator's own hook (the owner-approved start, D-052) wins; the rule above is the fallback.
          hook: typeof map.hook === 'number' ? round(map.hook) : hookOf(map),
          tags: [],
        },
        m,
      ),
    );
  }
  tracks.sort((a, b) => VIBES.indexOf(a.vibe) - VIBES.indexOf(b.vibe) || a.title.localeCompare(b.title));
  const sameTracks = old && JSON.stringify(old.tracks) === JSON.stringify(tracks);
  const index = { schema: 1, rev: old ? (sameTracks ? old.rev : old.rev + 1) : 1, updated: sameTracks ? old.updated : new Date().toISOString().slice(0, 10), tracks };
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  console.log(`music-index: ${tracks.length} tracks, rev ${index.rev}${sameTracks ? ' (unchanged)' : ''}`);
}

/** meta.json's words and flags on top of a track's file facts; key order is fixed so a rebuild is byte-identical. */
function withMeta(t, m) {
  const { id, vibe, bpm, length, bars, file, bytes, map, hook } = t;
  const out = { id, title: m.title, ...(m.titleHi ? { titleHi: m.titleHi } : {}), vibe: m.vibe ?? vibe, bpm, length, bars, file, bytes, map, hook, tags: m.tags ?? t.tags ?? [] };
  if (t.motion) out.motion = t.motion; // written by scripts/music-tags.py; kept across rebuilds
  if (m.hidden) out.hidden = true;
  if (m.isNew) out.isNew = true;
  return out;
}

if (args.includes('--check')) check();
else if (opt('from')) build(opt('from'));
else {
  console.error('usage: music-index.mjs --check [--dir D] | --from <folder of <id>.m4a + <id>.json> [--dir D]');
  process.exit(2);
}
