#!/usr/bin/env node
/*
 * A slow, dead or hanging font host: a card is opened and saved at once; every word of the file must be drawn with its font in (host answers), and Save must
 * still end with a file (host dead or hanging). Also: Cancel during the wait, and the card on screen once late fonts are in = the card with fonts from the start.
 *   npm run build && npx vite preview --port 4173;   URL=http://localhost:4173 node qa/font-wait.mjs [0|8|abort|never]
 */
import { createHash } from 'node:crypto';
import { launch, openCard, addPhotos, makeChecker, URL_ } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';
const { st, check } = makeChecker();
const only = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const init = () => {
  const real = CanvasRenderingContext2D.prototype.fillText;
  window.__words = null;
  CanvasRenderingContext2D.prototype.fillText = function (s, ...a) {
    const w = window.__words;
    // Files only (1080 px and up): the strip's and the draft's small pictures may be drawn before the wait, they are made again once fonts are in.
    if (w && String(s).trim() && !this.canvas.isConnected && this.canvas.width >= 1000) {
      // Only the first family: the ones after it are its stand-ins. Not in the page's list at all = the stylesheet is not in.
      const first = /px\s+("[^"]+"|[^,]+)/.exec(this.font)?.[1].replace(/"/g, '');
      const known = [...document.fonts].some((f) => f.family.replace(/"/g, '') === first);
      w.all++;
      if (!known || !document.fonts.check(this.font, String(s))) w.bad[this.font.replace(/[\d.]+px/, '')] = (w.bad[this.font.replace(/[\d.]+px/, '')] ?? 0) + 1;
    }
    return real.call(this, s, ...a);
  };
};
/** The card on screen, all its canvases, once two looks a second apart are the same. */
async function screen(page) {
  let last = '';
  for (let i = 0; i < 15; i++) {
    const now = createHash('sha256').update(await page.locator('.editor.v2 canvas').first().evaluate((c) => c.toDataURL())).digest('hex').slice(0, 16);
    if (now === last) return now;
    last = now;
    await sleep(1000);
  }
  return 'moving ' + last;
}
async function open(mode) {
  const L = await launch({ init, reduce: true });
  L.t0 = Date.now();
  L.css = new Promise((r) => (L.cssIn = r));
  await L.page.route('**://fonts.googleapis.com/**', async (r) => {
    if (mode === 'abort') return r.abort();
    if (mode === 'never') return;
    await sleep(Math.max(0, +mode * 1000 - (Date.now() - L.t0)));
    await r.continue().catch(() => undefined);
    L.cssIn();
  });
  await L.page.goto(URL_, { waitUntil: 'commit' });
  await L.page.waitForSelector('.grid .card');
  await openCard(L.page, 2);
  await addPhotos(L.page, 7);
  return L;
}
/** Up to the last tap before a save: "Save to phone" in the preview starts it. */
async function toSheet(page) {
  await page.click('.v2-top .v2-preview');
  await page.waitForSelector('.pv-actions .primary');
}
/** Starts a save: from the preview, or (after a Cancel) with the sheet's one button. Pictures: what the sheet makes by itself. */
async function save(page) {
  if (await page.locator('.sheet').count()) return page.click('.sheet .primary.wide');
  await page.click('.pv-actions .primary');
  await anyway(page);
}
const shots = {};
for (const mode of ['0', '8', 'abort', 'never'].filter((m) => !only || m === only)) {
  const L = await open(mode);
  const { page } = L;
  await toSheet(page);
  // Pictures only: a swipe video is recorded in real time here, which says nothing about the wait.
  if (mode === 'never') {
    await save(page);
    await sleep(1000);
    check(`${mode}: the progress shows during the wait`, await page.locator('.sheet .bl-mk.making').isVisible());
    const t = Date.now();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.waitForSelector('.sheet .primary.wide', { timeout: 20000 });
    check(`${mode}: Cancel during the wait`, Date.now() - t < 1500, `${Date.now() - t} ms`);
  }
  await page.evaluate(() => (window.__words = { all: 0, bad: {} }));
  const at = Date.now();
  await save(page);
  await page.waitForSelector('.sheet .result img, .sheet .result video, .sheet .warn', { timeout: 90000 }).catch(() => undefined);
  const w = await page.evaluate(() => window.__words);
  const files = await page.locator('.sheet .result img, .sheet .result video').count();
  const took = ((Date.now() - at) / 1000).toFixed(1);
  console.log(`${mode}: Save tapped at ${((at - L.t0) / 1000).toFixed(1)} s, ${files} files after ${took} s, ${w.all} words, stand-in: ${JSON.stringify(w.bad).slice(0, 300)}`);
  if (mode === '0' || mode === '8') {
    check(`${mode}: files made, every word with its font in`, files > 0 && w.all > 0 && !Object.keys(w.bad).length);
  } else check(`${mode}: a file within about 15 s`, files > 0 && +took < 16.5, `${took} s`);
  check(`${mode}: no errors`, !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 200));
  await L.close();
  if (mode === '0' || mode === '8') {
    // Not saved: here the card is on screen with the stand-in font when the late one comes.
    const S = await open(mode);
    if (mode === '8') shots.before = await S.page.evaluate(() => document.getElementById('webfonts').media);
    await S.css;
    await sleep(4000);
    shots[mode] = await screen(S.page);
    await S.close();
  }
}
if (shots[0] && shots[8]) {
  check('the card was open before the late fonts', shots.before === 'print', shots.before);
  check('late fonts: the card on screen is the same as with fonts from the start', shots[0] === shots[8], `${shots[0]} ${shots[8]}`);
}
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
