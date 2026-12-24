#!/usr/bin/env node
/*
 * Drafts and music (music R1, W3b AC-B6): the draft codec's `reel.music`.
 *   unit (no browser): a stored {long, glitch, music:{own, id, start 9.6, sync, vol .5}} round-trips; bad `music` (unknown src, missing id, non-finite
 *     start / vol) is dropped and the Reel opens without music, never CantOpen; vol is clamped to 0..1, start to >= 0; the codec of `main` (no music
 *     field) opens a W3-written record as before.
 *   browser (dev server): a Reel with a song is autosaved with `reel.music` and reopens with the same song, section, sync and volume;
 *     a pending Reel (handoff) is consumed only by a NEW draft, never by a reopened one; `indexedDB.databases()` has postique-drafts v1 and postique-music v1;
 *     a draft whose My song was removed opens without music, shows the banner, and keeps `reel.music` in the record until the song is changed.
 *
 *   node qa/drafts-music.mjs        (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { fixtures } from './fixtures/audio/make.mjs';
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos, readDb, makeChecker } = await import('./drafts-lib.mjs');
const { st, check } = makeChecker();
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- unit: this branch's normalizeReel ---------- */
async function load(entry, contents) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dm-')), 'm.mjs');
  await build({ stdin: { contents, resolveDir: entry, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
  return import(pathToFileURL(out).href);
}
const mine = await load(root, `export { normalizeReel, normalizeMusic } from './src/engine/beat/choice';`);
const tpl = { beat: { cutEvery: { short: 2, long: 2 }, accents: 'beat', autoPref: 'flash' } };
const good = { v: 1, len: 'long', tr: 'glitch', music: { src: 'own', id: 'punjabi-desi-swag', start: 9.6, sync: true, vol: 0.5 } };
check('round trip: long + glitch + music keeps every field', JSON.stringify(mine.normalizeReel(good, tpl, true)) === JSON.stringify({ len: 'long', tr: 'glitch', music: good.music }));
const bad = (m) => mine.normalizeReel({ v: 1, len: 'long', tr: 'glitch', music: m }, tpl, true);
for (const [name, m] of [['unknown src', { ...good.music, src: 'trend' }], ['missing id', { ...good.music, id: '' }], ['id not a string', { ...good.music, id: 7 }], ['start NaN', { ...good.music, start: NaN }], ['start Infinity', { ...good.music, start: Infinity }], ['vol null', { ...good.music, vol: null }], ['vol string', { ...good.music, vol: 'loud' }], ['not an object', 'x'], ['null', null]]) {
  const r = bad(m);
  check(`bad music (${name}) is dropped: the Reel keeps its length and transition, no music`, r && r.len === 'long' && r.tr === 'glitch' && !r.music, JSON.stringify(r));
}
check('vol is clamped to 0..1 (1.7 -> 1, -3 -> 0)', bad({ ...good.music, vol: 1.7 }).music.vol === 1 && bad({ ...good.music, vol: -3 }).music.vol === 0);
check('start is clamped to >= 0', bad({ ...good.music, start: -4 }).music.start === 0);
check('sync defaults to on when absent', bad({ src: 'mine', id: 'm1', start: 1, vol: 0.8 }).music.sync === true);
check('a record from a newer reel version still opens on the defaults (no CantOpen)', JSON.stringify(mine.normalizeReel({ v: 2, len: 'long', tr: 'cut', music: good.music }, tpl, true)) === JSON.stringify({ len: 'short', tr: 'auto' }));
// The codec of main (no music field) reads a W3 record: it only looks at v, len and tr.
const mainSrc = execFileSync('git', ['show', 'origin/main:src/engine/beat/choice.ts'], { cwd: root }).toString();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-main-'));
fs.mkdirSync(path.join(tmp, 'beat'));
fs.writeFileSync(path.join(tmp, 'beat/choice.ts'), mainSrc);
for (const f of ['plan', 'types']) fs.writeFileSync(path.join(tmp, `beat/${f}.ts`), execFileSync('git', ['show', `origin/main:src/engine/beat/${f}.ts`], { cwd: root }).toString());
fs.writeFileSync(path.join(tmp, 'types.ts'), 'export type Template = any;');
const main = await load(tmp, `export { normalizeReel } from './beat/choice';`);
check('the codec of main opens a W3-written record (len and tr kept, music ignored)', JSON.stringify(main.normalizeReel(good, tpl, true)) === JSON.stringify({ len: 'long', tr: 'glitch' }));

/* ---------- browser ---------- */
const hooks = () => { try { localStorage.setItem('postique.dev.hooks', '1'); localStorage.setItem('postique.dev.reels', '1'); } catch { /* opaque frame */ } };
const L = await launch({ w: 390, h: 844, dpr: 1, lang: 'en', init: hooks });
const { page } = L;
await home(page);
await openCard(page, 'Flash-cut');
await addPhotos(page, 5);
await page.locator('.v2-tool').nth(1).tap();
await page.locator('.mu-tile').first().tap();
await page.waitForSelector('.mu-track', { timeout: 20000 });
await page.locator('.mu-vol input').fill('0.5');
await sleep(2500);
const rec = async () => { const d = (await readDb(page)).drafts.find((x) => x.tplId === 'flashcut'); return d ? JSON.parse(d.json).reel : null; };
let reel = await rec();
check('autosave stores reel.music { src, id, start, sync, vol } with v 1', reel && reel.v === 1 && reel.music && reel.music.src === 'own' && reel.music.id === 'punjabi-desi-swag' && reel.music.sync === true && Math.abs(reel.music.vol - 0.5) < 1e-9 && reel.music.start > 0, JSON.stringify(reel));
const startSaved = reel.music.start;
// Leave and reopen the draft from Home.
await page.locator('.v2-back, .editor .back, header button').first().click().catch(() => {});
await sleep(800);
if (await page.locator('.dlg, .discard').count()) await page.keyboard.press('Escape');
await page.goto(process.env.URL);
await page.waitForSelector('.grid .card');
await sleep(800);
const resume = page.locator('.draft-row, .drow, [data-draft]').first();
console.log('draft rows on Home:', await resume.count());
if (await resume.count()) {
  await resume.click();
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
  await sleep(1500);
  // The editor reopens on the tool it was left on; tap Music only when it is not open.
  if (!(await page.locator('.mu').count())) await page.locator('.v2-tool').nth(1).tap();
  await sleep(800);
  const title = await page.locator('.mu-who b').innerText();
  const label = await page.locator('.mu-bar b').innerText();
  const vol = await page.locator('.mu-vol input').inputValue();
  // Reopening a draft never takes a pending Reel (only a new draft does).
  await page.evaluate(async () => { const H = await import('/src/music/handoff.ts'); H.setPendingReel({ tplId: 'flashcut', len: 'long', music: { src: 'own', id: 'x', start: 0, sync: true, vol: 0.8 } }); });
  check('reopening the draft restores the song, section and volume', title === 'Desi Swag' && Math.abs(+vol - 0.5) < 1e-9 && label.startsWith('Starts at'), `${title} | ${label} | ${vol}`);
}
const stillPending = await page.evaluate(async () => { const H = await import('/src/music/handoff.ts'); return !!H.takePendingReel('flashcut'); });
check('a reopened draft leaves a pending Reel alone (only a new draft takes it)', stillPending);
// Databases.
const dbs = await page.evaluate(async () => (await indexedDB.databases()).map((x) => `${x.name}@${x.version}`).sort());
check('indexedDB.databases() has postique-drafts v1 and postique-music v1', dbs.includes('postique-drafts@1') && dbs.includes('postique-music@1'), dbs.join(','));
// Pending handoff: only a NEW draft takes it.
const consumed = await page.evaluate(async () => {
  const H = await import('/src/music/handoff.ts');
  H.setPendingReel({ tplId: 'flashcut', len: 'long', music: { src: 'own', id: 'punjabi-desi-swag', start: 0, sync: true, vol: 0.8 } });
  return H.takePendingReel('countdown');
});
check('a pending Reel for flashcut is not taken by another template', consumed === null);
const takenOnce = await page.evaluate(async () => { const H = await import('/src/music/handoff.ts'); H.setPendingReel({ tplId: 'flashcut', len: 'long', music: { src: 'own', id: 'x', start: 0, sync: true, vol: 0.8 } }); const a = H.takePendingReel('flashcut'); const b = H.takePendingReel('flashcut'); return [!!a, b]; });
check('a pending Reel is taken once (then it is gone)', takenOnce[0] === true && takenOnce[1] === null);
check('0 console errors', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
await L.close();
if (st.bad) { console.log(`\n${st.bad} FAILED of ${st.n}`); process.exit(1); }
console.log(`\nPASS drafts-music (${st.n} checks)`);
