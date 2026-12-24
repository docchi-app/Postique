#!/usr/bin/env node
/*
 * My songs (music R1, W3b AC-B2): src/music/mine.ts + beat.worker.ts in a real browser (the dev server, `npx vite --port 5173`).
 *   - an MP3 / M4A / WAV fixture adds a 'finding' row, then a ready row with a BPM close to the truth;
 *   - a 6 s file -> 'short'; a PNG renamed .mp3 -> 'decode'; a 70 MB file -> 'big' (no analysis is even started);
 *   - a reload while a row is 'finding' -> analysed again, not stuck; the record persists across reload;
 *   - 0 network requests while adding and finding the beat (request log, after the page is loaded);
 *   - removeMine deletes the record; the sniffing accepts MP3/M4A/WAV/OGG/FLAC signatures and rejects a PNG.
 *
 *   node qa/music-mine.mjs     (env URL, default http://localhost:5173; CHROME_CHANNEL=chrome)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fixtures } from './fixtures/audio/make.mjs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const url = process.env.URL || 'http://localhost:5173';
const dir = fixtures();
let bad = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? ' (' + extra + ')' : ''}`); if (!ok) bad++; };

const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}) });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
let marking = false;
const requests = [];
// The app's own code (dev server modules, the Worker script) is not traffic about the song: anything else is, and so is any other host.
page.on('request', (r) => {
  const u = r.url();
  if (!marking || u.startsWith('blob:') || u.startsWith('data:')) return;
  if (new globalThis.URL(u).origin === new globalThis.URL(url).origin && r.resourceType() === 'script') return;
  requests.push(`${r.method()} ${r.resourceType()} ${u}`);
});

await page.goto(url + '/qa/harness.html');
await page.evaluate(() => {
  const i = document.createElement('input');
  i.type = 'file'; i.id = 'pick';
  document.body.appendChild(i);
});
// Warm the modules (dev server) before the request log starts: only requests during add + detect count.
await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); await window.M.listMine(); });
await page.evaluate(async () => { await new Promise((r) => { const q = indexedDB.deleteDatabase('x'); q.onsuccess = q.onerror = r; }); });

async function pick(file) {
  await page.setInputFiles('#pick', file);
  return page.evaluate(async () => { const f = document.querySelector('#pick').files[0]; const s = await window.M.addMine(f); return s; });
}
async function settle(id, ms = 60000) {
  return page.evaluate(async ({ id, ms }) => {
    const t0 = performance.now();
    for (;;) {
      const s = (await window.M.listMine()).find((x) => x.id === id);
      if (s && s.status !== 'finding') return { ...s, peaks: s.peaks ? s.peaks.length : 0, beats: s.beats ? s.beats.length : 0, beatTimes: s.beats ?? [], downbeats: s.downbeats ? s.downbeats.length : 0, ms: performance.now() - t0 };
      if (performance.now() - t0 > ms) return { status: 'timeout' };
      await new Promise((r) => setTimeout(r, 50));
    }
  }, { id, ms });
}
const clear = () => page.evaluate(async () => { for (const s of await window.M.listMine()) await window.M.removeMine(s.id); });

// Sniffing
const sn = await page.evaluate(() => {
  const t = (...b) => window.M.sniffAudio(new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  const A = (s) => [...s].map((c) => c.charCodeAt(0));
  return { id3: t(...A('ID3')), mpeg: t(0xff, 0xfb, 0x90), adts: t(0xff, 0xf1), m4a: t(0, 0, 0, 0x20, ...A('ftyp')), wav: t(...A('RIFF'), 0, 0, 0, 0, ...A('WAVE')), ogg: t(...A('OggS')), flac: t(...A('fLaC')), png: t(0x89, 0x50, 0x4e, 0x47), txt: t(...A('hello world')) };
});
check('sniff: MP3, ADTS, M4A, WAV, OGG, FLAC accepted', sn.id3 && sn.mpeg && sn.adts && sn.m4a && sn.wav && sn.ogg && sn.flac, JSON.stringify(sn));
check('sniff: PNG and text rejected', !sn.png && !sn.txt);

// Real files: finding row at once, then ready with a BPM (no network while it happens)
marking = true;
for (const [file, bpm] of [['click-128.mp3', 128], ['click-120.m4a', 120], ['click-128.wav', 128]]) {
  const first = await pick(path.join(dir, file));
  check(`${file}: add returns a 'finding' row at once`, first.status === 'finding' && first.title === file.replace(/\.[^.]+$/, ''), first.status);
  const done = await settle(first.id);
  check(`${file}: ready with a BPM near ${bpm}`, done.status === 'ready' && Math.abs(done.bpm / bpm - 1) < 0.005, `${done.status} ${done.bpm}`);
  // The streamed timeline matches the song's own (the AAC priming and the MP3 delay are not counted): beats against the true click times.
  const truth = (k) => 0.137 + (k * 60) / bpm;
  const errs = done.beatTimes.filter((b) => b > 1 && b < 34).map((b) => Math.abs(b - truth(Math.round((b - 0.137) / (60 / bpm))))).sort((a, b) => a - b);
  check(`${file}: beats land on the clicks (median error <= 12 ms)`, errs[Math.floor(errs.length / 2)] * 1000 <= 12, `${(errs[Math.floor(errs.length / 2)] * 1000).toFixed(1)} ms`);
  check(`${file}: length, beats, downbeats, peaks, hook`, Math.abs(done.length - 36) < 0.2 && done.beats > 60 && done.downbeats > 15 && done.peaks === 480 && done.hook >= 0, `len ${done.length?.toFixed(2)} beats ${done.beats} peaks ${done.peaks} ${Math.round(done.ms)} ms`);
}
check('no network request during add + detect', requests.length === 0, requests.slice(0, 3).join(' '));
marking = false;
await clear();

// Section decode: only the part asked for, on the song's timeline (clicks of the 128 BPM song sit where the maths says)
await page.evaluate(async () => { window.S = await import('/src/music/section.ts'); });
for (const file of ['click-128.mp3', 'click-128.m4a', 'click-128.wav']) {
  const src = file.endsWith('m4a') ? 'click-120.m4a' : file;
  const bpm = file.endsWith('m4a') ? 120 : 128;
  await page.setInputFiles('#pick', path.join(dir, src));
  const r = await page.evaluate(async ({ bpm }) => {
    const f = document.querySelector('#pick').files[0];
    const t0 = performance.now();
    const d = await window.S.decodeRange(f, 12, 10);
    const ms = performance.now() - t0;
    const ch = d.buffer.getChannelData(0);
    // The loudest sample of every burst of the 2 kHz click (above 0.5), as seconds on the song's timeline.
    const hits = [];
    let last = -1;
    for (let i = 0; i < ch.length; i++) if (Math.abs(ch[i]) > 0.5 && (last < 0 || i - last > 4800)) { hits.push(d.from + i / d.buffer.sampleRate); last = i; }
    return { from: d.from, dur: d.buffer.duration, rate: d.buffer.sampleRate, chans: d.buffer.numberOfChannels, hits, ms };
  }, { bpm });
  const beat = 60 / bpm;
  const err = Math.max(...r.hits.map((h) => { const k = Math.round((h - 0.137) / beat); return Math.abs(h - (0.137 + k * beat)); }));
  check(`${file}: decodeRange(12, 10) = 48 kHz stereo, 11 to 12 s from about 11 s`, r.rate === 48000 && r.chans === 2 && r.dur > 11 && r.dur < 12.5 && r.from > 10.5 && r.from < 11.2, `from ${r.from.toFixed(3)} dur ${r.dur.toFixed(3)} ${Math.round(r.ms)} ms`);
  check(`${file}: every click in it within 1 ms of its beat time`, r.hits.length > 15 && err < 0.001, `${r.hits.length} clicks, worst ${(err * 1000).toFixed(2)} ms`);
}

// Errors
let s = await pick(path.join(dir, 'short-6s.wav'));
let d = await settle(s.id);
check('a 6 s file -> short', d.status === 'error' && d.err === 'short', JSON.stringify([d.status, d.err]));
s = await pick(path.join(dir, 'not-audio.mp3'));
check('a PNG renamed .mp3 -> decode, at once', s.status === 'error' && s.err === 'decode', JSON.stringify([s.status, s.err]));
s = await pick(path.join(dir, 'big.mp3'));
check('a 70 MB file -> big, at once', s.status === 'error' && s.err === 'big', JSON.stringify([s.status, s.err]));
// A file that passes the sniff but is garbage: the worker and the fallback both fail -> decode
await page.evaluate(() => { window.junk = new File([new Uint8Array([0xff, 0xfb, 0x90, 0x64, ...new Array(200000).fill(1)])], 'junk.mp3', { type: 'audio/mpeg' }); });
s = await page.evaluate(async () => window.M.addMine(window.junk));
d = await settle(s.id);
check('an MP3-looking file of junk -> decode', d.status === 'error' && d.err === 'decode', JSON.stringify([d.status, d.err]));
await clear();

// Kill safety: a reload while the analysis runs (the long 4 min WAV takes a few seconds)
s = await pick(path.join(dir, 'long-4min.wav'));
await page.waitForTimeout(300);
await page.reload();
await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); });
await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); });
const rows = await page.evaluate(async () => (await window.M.listMine()).map((x) => ({ id: x.id, status: x.status })));
check('after a reload the row is there (finding or ready)', rows.length === 1 && rows[0].id === s.id, JSON.stringify(rows));
d = await settle(s.id, 90000);
check('the 4 min file is analysed after the reload, not stuck', d.status === 'ready' && Math.abs(d.bpm / 100 - 1) < 0.01 && Math.abs(d.length - 240) < 0.5, `${d.status} ${d.bpm?.toFixed(2)} ${d.length?.toFixed(1)}`);
// Persists across reload
await page.reload();
await page.evaluate(async () => { window.M = await import('/src/music/mine.ts'); });
const again = await page.evaluate(async () => (await window.M.listMine()).map((x) => ({ id: x.id, status: x.status, bpm: x.bpm, peaks: x.peaks?.length })));
check('the record persists across a reload (ready, peaks kept)', again.length === 1 && again[0].status === 'ready' && again[0].peaks === 480, JSON.stringify(again));
const bytes = await page.evaluate(async (id) => (await window.M.mineBytes(id)).size, s.id);
check('mineBytes returns the file', bytes > 40_000_000, String(bytes));
await clear();
const left = await page.evaluate(async () => (await window.M.listMine()).length);
check('removeMine deletes the record', left === 0);
const dbs = await page.evaluate(async () => (await indexedDB.databases()).map((x) => `${x.name}@${x.version}`).sort());
check('postique-music is version 1 (and the drafts database is untouched)', dbs.includes('postique-music@1') && !dbs.some((x) => x.startsWith('postique-drafts') && x !== 'postique-drafts@1'), dbs.join(','));
check('0 console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close();
if (bad) { console.log(`\n${bad} FAILED`); process.exit(1); }
console.log('\nPASS music-mine');
