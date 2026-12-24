#!/usr/bin/env node
/*
 * B-050 (hits found automatically), the phone part: src/music/mine.ts + beat.worker.ts + analyse.ts in a real browser (the dev server,
 * `npx vite --port 5173`). Fixtures: the eight Postique beats as WAV/MP3 (qa/fixtures/audio/make.mjs) and qa/fixtures/hits/neg-*.m4a as WAV.
 *
 *   node qa/hits-mine.mjs     (env URL, default http://localhost:5173; CHROME_CHANNEL=chrome)
 *
 * AC6  a song added now gets `hits` and `hitsV: 1` in its record and in the Song; Neon Drop's drop is there within 1 beat; a clip with no drop
 *      gets `hits: []` (looked, found none), not a missing field.
 * AC7  a record from before B-050 (no hitsV) is analysed again at idle time, one at a time, with no song opened; afterwards ONLY hits and hitsV
 *      changed (beats, bpm, hook, downbeats, length, conf, energy, peaks, name, size, added: byte for byte); a record whose file is junk still
 *      gets `hits: []` + hitsV and stays 'ready' (never an error row); nothing is re-analysed once it has hitsV.
 * AC8  the decodeAudioData fallback (analyseBuffer, shares the feeder) gives the same hits as the Worker.
 * S2   (review fix) the look at an old song writes hitsV only when it has a verdict: a Worker that DIES leaves hitsV unset and counts a try (3 starts,
 *      then `hits: []` + hitsV on the 4th, no hitsTry left); a Worker that says "cannot decode here" is followed by the whole-file decode (hits, hitsV).
 * S3   (review fix) an editor that holds a song (holdSong, what useReelMusic does) sees no new hits mid-edit: they are on disk at once, in the Song only
 *      after the hold is released (the next open).
 * Also: 0 network requests while all of this runs; the Worker's drop time is within 20 ms of the Node run (same code, other decoder).
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixtures } from './fixtures/audio/make.mjs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const url = process.env.URL || 'http://localhost:5173';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fixtures();
const tmp = mkdtempSync(path.join(tmpdir(), 'hits-mine-'));
const neon = path.join(dir, 's3/edm-neon-drop.wav');
const baraat = path.join(dir, 's3/edm-baraat-trap.wav');
const flat = path.join(tmp, 'neg-no-drop.wav');
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(here, 'fixtures/hits/neg-no-drop.m4a'), '-ac', '2', '-ar', '44100', flat]);
if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr);
if (!existsSync(neon) || !existsSync(baraat)) throw new Error('fixtures missing: ' + neon);

let bad = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? ' (' + extra + ')' : ''}`); if (!ok) bad++; };

const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}) });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
const requests = [];
let marking = false;
page.on('request', (rq) => {
  const u = rq.url();
  if (!marking || u.startsWith('blob:') || u.startsWith('data:')) return;
  if (new globalThis.URL(u).origin === new globalThis.URL(url).origin && rq.resourceType() === 'script') return;
  requests.push(`${rq.method()} ${rq.resourceType()} ${u}`);
});

/** A fresh page: the harness, a file input, mine.ts loaded (idle migration is scheduled by its first read). */
async function boot() {
  await page.goto(url + '/qa/harness.html');
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); });
  await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); window.A = await import('/src/music/analyse.ts'); });
}
await boot();
const rawRecs = () => page.evaluate(() => new Promise((res, rej) => {
  const o = indexedDB.open('postique-music', 1);
  o.onsuccess = () => { const q = o.result.transaction('mine').objectStore('mine').getAll(); q.onsuccess = () => { o.result.close(); res(q.result.map((x) => ({ ...x, blob: x.blob ? x.blob.size : 0, peaks: x.peaks ? Array.from(x.peaks) : null }))); }; q.onerror = () => rej(q.error); };
  o.onerror = () => rej(o.error);
}));
async function pick(file) {
  await page.evaluate(() => { if (!document.querySelector('#pick')) { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); } });
  await page.setInputFiles('#pick', file);
  return page.evaluate(async () => window.M.addMine(document.querySelector('#pick').files[0]));
}
const settle = (id, ms = 60000) => page.evaluate(async ({ id, ms }) => {
  const t0 = performance.now();
  for (;;) {
    const s = (await window.M.listMine()).find((x) => x.id === id);
    if (s && s.status !== 'finding') return s;
    if (performance.now() - t0 > ms) return { status: 'timeout' };
    await new Promise((r) => setTimeout(r, 50));
  }
}, { id, ms });
const clear = () => page.evaluate(async () => { for (const s of await window.M.listMine()) await window.M.removeMine(s.id); });
await clear();

/* ---------- AC6 ---------- */
marking = true;
const beat = 60 / 126;
let s = await pick(neon);
let d = await settle(s.id);
const rec = (await rawRecs()).find((x) => x.id === s.id);
check('AC6 Neon Drop: ready, hitsV 2, hits in the record', d.status === 'ready' && rec?.hitsV === 2 && Array.isArray(rec.hits) && rec.hits.length > 0, `${d.status} v${rec?.hitsV} ${rec?.hits?.length}`);
check('AC6 the Song carries the hits (toSong)', Array.isArray(d.hits) && d.hits.length === rec.hits.length);
const drop = d.hits?.find((h) => h.kind === 'drop');
check('AC6 the drop is at 15.25 s within 1 beat', !!drop && Math.abs(drop.t - 15.25) <= beat, drop ? drop.t.toFixed(3) : 'none');
const rolls = (d.hits ?? []).filter((h) => h.kind === 'roll');
check('AC6 a roll ends within 1 beat before it', rolls.length >= 4 && drop.t - rolls[rolls.length - 1].t <= beat && drop.t - rolls[rolls.length - 1].t > 0, `${rolls.length} roll hits`);
check('AC6 hits are sorted, inside the song, kinds roll/drop', d.hits.every((h, i) => (h.kind === 'roll' || h.kind === 'drop') && h.t >= 0 && h.t <= d.length && (i === 0 || h.t >= d.hits[i - 1].t)));
const s2 = await pick(flat);
const d2 = await settle(s2.id);
const rec2 = (await rawRecs()).find((x) => x.id === s2.id);
check("AC6 a clip with no drop: hits [] (looked, found none), hitsV 2", d2.status === 'ready' && Array.isArray(rec2.hits) && rec2.hits.length === 0 && rec2.hitsV === 2 && Array.isArray(d2.hits) && d2.hits.length === 0, JSON.stringify([d2.status, rec2.hits, rec2.hitsV]));

/* ---------- AC8: the fallback ---------- */
await page.setInputFiles('#pick', neon);
const fb = await page.evaluate(async () => { const f = document.querySelector('#pick').files[0]; const a = await window.A.analyseBuffer(f, () => {}); return { hits: a.hits, bpm: a.bpm, length: a.length }; });
const fbDrop = fb.hits.find((h) => h.kind === 'drop');
check('AC8 analyseBuffer (decodeAudioData) gives hits with the drop', !!fbDrop && Math.abs(fbDrop.t - 15.25) <= beat && fb.hits.length > 20, `${fb.hits.length} hits, drop ${fbDrop?.t.toFixed(3)}`);
check('AC8 the same hits as the Worker (count within 10%, drop within 20 ms)', Math.abs(fb.hits.length - d.hits.length) <= 0.1 * d.hits.length && Math.abs(fbDrop.t - drop.t) <= 0.02, `${fb.hits.length} vs ${d.hits.length}, ${(Math.abs(fbDrop.t - drop.t) * 1000).toFixed(1)} ms`);
check('no network request while adding, analysing and falling back', requests.length === 0, requests.slice(0, 3).join(' '));
marking = false;

/* ---------- AC7: records from before B-050 ---------- */
const strip = (x) => { const { hits, hitsV, ...rest } = x; return rest; };
// Three old records: Neon and Baraat as a phone before B-050 stored them (a fresh analysis, then hits and hitsV taken away), and one 'ready' row whose
// file is junk (decoded once, long ago; it cannot be decoded now).
await clear();
await page.evaluate(() => {
  window.idb = (fn, mode = 'readwrite') => new Promise((res, rej) => { const o = indexedDB.open('postique-music', 1); o.onsuccess = () => { const t = o.result.transaction('mine', mode); const out = fn(t.objectStore('mine')); t.oncomplete = () => { o.result.close(); res(out); }; t.onerror = () => rej(t.error); }; });
  window.getRec = (id) => new Promise((res) => { const o = indexedDB.open('postique-music', 1); o.onsuccess = () => { const q = o.result.transaction('mine').objectStore('mine').get(id); q.onsuccess = () => { o.result.close(); res(q.result); }; }; });
});
for (const [id, f] of [['mold1', neon], ['mold2', baraat]]) {
  const fresh = await pick(f);
  await settle(fresh.id);
  await page.evaluate(async ({ from, id }) => { const r = await window.getRec(from); await window.M.removeMine(from); const o = { ...r, id }; delete o.hits; delete o.hitsV; await window.idb((st) => void st.put(o)); }, { from: fresh.id, id });
}
await page.evaluate(async () => {
  const r = await window.getRec('mold1');
  const o = { ...r, id: 'mold3', name: 'junk', blob: new Blob([new Uint8Array([0xff, 0xfb, 0x90, 0x64, ...new Array(100000).fill(1)])], { type: 'audio/mpeg' }) };
  await window.idb((st) => void st.put(o));
});
const olds = (await rawRecs()).filter((x) => x.id.startsWith('mold'));
check('AC7 set-up: three records without hitsV', olds.length === 3 && olds.every((x) => x.hitsV === undefined && x.hits === undefined), olds.map((x) => x.id).join(','));
const snap = Object.fromEntries(olds.map((x) => [x.id, JSON.stringify(strip(x))]));

// A new page = the app starting again. The first read (what the Music tab or an editor does) must not wait for the analysis.
await page.goto(url + '/qa/harness.html');
await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); });
marking = true;
const t0 = Date.now();
const first = await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); const t = performance.now(); const l = await window.M.listMine(); return { ms: performance.now() - t, rows: l.map((x) => ({ id: x.id, status: x.status, hits: x.hits === undefined ? 'none' : x.hits.length, bpm: x.bpm })) }; });
check('AC7 the first read returns at once, rows ready, no hits yet (analysis is in the background)', first.ms < 500 && first.rows.length === 3 && first.rows.every((x) => x.status === 'ready' && x.hits === 'none'), `${Math.round(first.ms)} ms ${JSON.stringify(first.rows.map((x) => x.hits))}`);
// wait for the one-at-a-time migration (idle callback, then the Worker, three records)
let after;
for (let i = 0; i < 400; i++) {
  after = (await rawRecs()).filter((x) => x.id.startsWith('mold'));
  if (after.every((x) => x.hitsV === 2)) break;
  await page.waitForTimeout(100);
}
check(`AC7 all three records got hitsV 2 (${Math.round((Date.now() - t0) / 100) / 10} s after start)`, after.every((x) => x.hitsV === 2), after.map((x) => x.hitsV).join(','));
check('AC7 Neon and Baraat have hits, with a drop', ['mold1', 'mold2'].every((id) => { const x = after.find((y) => y.id === id); return x.hits.some((h) => h.kind === 'drop'); }), after.map((x) => `${x.id}:${x.hits?.length}`).join(' '));
check('AC7 the junk file: hits [] and still ready (no error row)', (() => { const x = after.find((y) => y.id === 'mold3'); return x.status === 'ready' && Array.isArray(x.hits) && x.hits.length === 0 && !x.err; })());
check('AC7 ONLY hits and hitsV changed (beats, bpm, hook, downbeats, length, conf, energy, peaks, blob, name: identical)', after.every((x) => JSON.stringify(strip(x)) === snap[x.id]), after.filter((x) => JSON.stringify(strip(x)) !== snap[x.id]).map((x) => x.id).join(','));
const n1 = after.find((x) => x.id === 'mold1');
check('AC7 the migrated Neon hits equal the ones a new add gave (same drop)', Math.abs(n1.hits.find((h) => h.kind === 'drop').t - drop.t) < 0.02);
// nothing is analysed again once it has hitsV: a third start leaves the records as they are
const done1 = JSON.stringify((await rawRecs()).filter((x) => x.id.startsWith('mold')));
marking = false;
await page.goto(url + '/qa/harness.html');
marking = true;
await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); await window.M.listMine(); });
await page.waitForTimeout(4000);
check('AC7 a later start leaves the records alone', JSON.stringify((await rawRecs()).filter((x) => x.id.startsWith('mold'))) === done1);
check('no network request during the migration', requests.length === 0, requests.slice(0, 3).join(' '));
/* ---------- S2: no verdict without a verdict (review fix) ---------- */
marking = false; // (the pages this section loads fetch the harness and its fonts; the network check above covers what the app does)
// A Worker stub chosen by localStorage.wm: 'crash' (onerror: out of memory) or 'fallback' (the file cannot be decoded in a Worker).
await ctx.addInitScript(() => {
  const Real = window.Worker;
  window.Worker = function (...a) {
    const m = localStorage.getItem('wm');
    if (!m) return new Real(...a);
    const o = { onmessage: null, onerror: null, postMessage() { setTimeout(() => (m === 'crash' ? o.onerror?.({ message: 'boom' }) : o.onmessage?.({ data: { error: 'fallback', why: 'stub' } })), 20); }, terminate() {} };
    return o;
  };
});
const start = async (wm, hold) => {
  await page.goto(url + '/qa/harness.html');
  await page.evaluate((wm) => (wm ? localStorage.setItem('wm', wm) : localStorage.removeItem('wm')), wm);
  return page.evaluate(async (hold) => {
    window.M = await import('/src/music/mine.ts');
    const l = await window.M.listMine();
    window.release = hold ? window.M.holdSong(hold) : null;
    return l.length;
  }, hold ?? null);
};
const recOf = async (id) => (await rawRecs()).find((x) => x.id === id);
const until = async (fn, ms = 20000) => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
await clear();
const oldNeon = async (id) => {
  await page.goto(url + '/qa/harness.html');
  await page.evaluate(async () => {
    window.M = await import('/src/music/mine.ts');
    window.idb = (fn, mode = 'readwrite') => new Promise((res, rej) => { const o = indexedDB.open('postique-music', 1); o.onsuccess = () => { const t = o.result.transaction('mine', mode); const out = fn(t.objectStore('mine')); t.oncomplete = () => { o.result.close(); res(out); }; t.onerror = () => rej(t.error); }; });
    window.getRec = (id) => new Promise((res) => { const o = indexedDB.open('postique-music', 1); o.onsuccess = () => { const q = o.result.transaction('mine').objectStore('mine').get(id); q.onsuccess = () => { o.result.close(); res(q.result); }; }; });
  });
  const fresh = await pick(neon);
  await settle(fresh.id);
  await page.evaluate(async ({ from, id }) => { const r = await window.getRec(from); await window.M.removeMine(from); const o = { ...r, id }; delete o.hits; delete o.hitsV; await window.idb((st) => void st.put(o)); }, { from: fresh.id, id });
};
await oldNeon('mcrash');
for (let n = 1; n <= 3; n++) {
  await start('crash');
  await until(async () => (await recOf('mcrash')).hitsTry === n);
  await page.waitForTimeout(500);
  const x = await recOf('mcrash');
  check(`S2 a Worker that dies (start ${n}): hitsV stays unset, hitsTry ${n}, no hits written`, x.hitsV === undefined && x.hitsTry === n && x.hits === undefined, JSON.stringify([x.hitsV, x.hitsTry, x.hits]));
}
await start('crash');
await until(async () => (await recOf('mcrash')).hitsV === 2);
{
  const x = await recOf('mcrash');
  check('S2 after 3 tries: hits [] + hitsV 2, hitsTry gone', x.hitsV === 2 && Array.isArray(x.hits) && x.hits.length === 0 && x.hitsTry === undefined, JSON.stringify([x.hitsV, x.hitsTry, x.hits]));
}
await clear();
await oldNeon('mfall');
{
  const size = (await recOf('mfall')).blob;
  await start('fallback');
  const ok = await until(async () => (await recOf('mfall')).hitsV === 2);
  const x = await recOf('mfall');
  const dr = x.hits?.find((h) => h.kind === 'drop');
  check(`S2 "cannot decode in a Worker" (${Math.round(size / 1024)} KB file): the whole-file decode gives the hits, with the drop`, ok && !!dr && Math.abs(dr.t - 15.25) <= beat && x.hitsTry === undefined, `${x.hits?.length} hits, drop ${dr?.t.toFixed(2)}`);
}

/* ---------- S3: an open editor's song keeps its hits until the next open (review fix) ---------- */
await clear();
await oldNeon('mheld');
await start(null, 'mheld');
const onDisk = await until(async () => (await recOf('mheld')).hitsV === 2, 40000);
const shown = await page.evaluate(async () => (await window.M.listMine()).find((x) => x.id === 'mheld'));
check('S3 held: the hits are on disk (hitsV 2) at once', onDisk);
check('S3 held: the Song the editor reads has no new hits', shown.hits === undefined, String(shown.hits?.length));
await page.evaluate(() => window.release());
const released = await page.evaluate(async () => (await window.M.listMine()).find((x) => x.id === 'mheld'));
check('S3 released (next open): the Song carries the hits', Array.isArray(released.hits) && released.hits.some((h) => h.kind === 'drop'), String(released.hits?.length));
await clear();
await page.evaluate(() => localStorage.removeItem('wm'));
await clear();
check('no console or page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
