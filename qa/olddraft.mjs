#!/usr/bin/env node
/*
 * A draft with a song made by the build on main still opens and saves on this branch (same origin, same browser profile).
 *   Build both, then: node qa/olddraft.mjs <path to the main checkout, built> (serves each on port 4177 in turn; SHOTS=dir for pictures).
 */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { anyway } from './anyway.mjs';
process.env.URL = 'http://localhost:4177';
const { launch, home, openCard, addPhotos, readDb, makeChecker, tmpProfile, URL_ } = await import('./drafts-lib.mjs');
const mainDir = process.argv[2];
const shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const root = path.join(import.meta.dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { st, check } = makeChecker();
const serve = async (cwd) => {
  const p = spawn('node_modules/.bin/vite', ['preview', '--port', '4177', '--strictPort'], { cwd, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    if (await fetch(URL_).then((r) => r.ok, () => false)) return p;
    await sleep(200);
  }
  throw new Error('no server');
};
const stop = async (p) => (p.kill(), await new Promise((r) => p.on('exit', r)));
const dir = tmpProfile('old');
// The song library is downloaded at run time: served here from the committed folder.
const songs = async (ctx) =>
  ctx.route('**/music/v1/**', (r) => {
    const f = path.join(root, 'music/v1', r.request().url().split('/music/v1/')[1].split('?')[0]);
    return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.m4a') ? 'audio/mp4' : 'application/json' }) : r.fulfill({ status: 404 });
  });
const draft = async (page) => (await readDb(page)).drafts.find((x) => x.tplId === 'flashcut');

let server = await serve(mainDir);
let L = await launch({ dir });
await songs(L.ctx);
await home(L.page);
await openCard(L.page, 'Flash-cut');
await addPhotos(L.page, 5);
await L.page.locator('.v2-tool').nth(1).tap();
await L.page.locator('.a-sheet button', { hasText: 'Add music' }).tap();
await L.page.locator('.ms-sheet .ms-hit').first().tap();
await sleep(2000);
await L.page.locator('.ms-sheet button', { hasText: /^Use$/ }).first().tap();
await L.page.waitForSelector('.mu-track', { timeout: 20000 });
await sleep(2500);
const before = JSON.parse((await draft(L.page)).json).reel;
check('main: the draft has a song', !!before?.music?.id, JSON.stringify(before?.music));
await L.ctx.close();
await stop(server);

server = await serve(root);
L = await launch({ dir });
await songs(L.ctx);
const { page } = L;
await page.goto(URL_);
await page.waitForSelector('[data-draft] .dc-open', { timeout: 20000 });
check('branch: the old draft is on Home', true);
await page.locator('[data-draft] .dc-open').first().tap();
await page.waitForSelector('.editor.v2 .a-sheet');
await sleep(2000);
if (shots) await page.screenshot({ path: `${shots}/olddraft-editor.png` });
await page.locator('.v2-top .v2-preview').click();
await sleep(1200);
await page.locator('.pv-actions .primary').click();
await anyway(page);
await sleep(600);
await page.locator('.sheet .primary.wide').click();
await page.waitForSelector('.result video', { timeout: 240000 });
const downloads = [];
page.on('download', (d) => downloads.push(d));
await page.locator('.sheet .row button').nth(1).click();
for (let i = 0; i < 40 && !downloads.length; i++) await sleep(250);
check('branch: the video was saved', downloads.length === 1);
if (downloads[0]) {
  const file = path.join(dir, 'out.mp4');
  await downloads[0].saveAs(file);
  const info = await page.evaluate(async (b64) => {
    const buf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const a = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(buf.buffer).catch(() => null);
    let peak = 0;
    if (a) for (const x of a.getChannelData(0)) peak = Math.max(peak, Math.abs(x));
    return { bytes: b64.length, seconds: a?.duration ?? 0, peak };
  }, fs.readFileSync(file).toString('base64'));
  check('branch: the saved video has sound', info.seconds > 3 && info.peak > 0.02, JSON.stringify(info));
}
await sleep(2000);
const d = await draft(page);
const after = JSON.parse(d.json).reel;
check('branch: the song, section and volume are kept in the draft', JSON.stringify(after?.music) === JSON.stringify(before?.music), JSON.stringify(after?.music));
check('branch: the draft now counts as saved', d.status === 'saved', d.status);
check('no page errors', L.errors.length === 0, L.errors.slice(0, 3).join(' | '));
await L.ctx.close();
await stop(server);
fs.rmSync(dir, { recursive: true, force: true });
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} checks passed`);
process.exit(st.bad ? 1 : 0);
