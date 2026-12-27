#!/usr/bin/env node
/*
 * The font stylesheet late (8 s; draft 14 s), against the same thing with the fonts at once (see font-wait.mjs for the carousel and for a dead or hanging host):
 *   still    a still design saved as a picture during the wait: the same file
 *   creator  a Creator post rendered for a share during the wait: the same files (needs the dev server, it loads modules from /src)
 *   draft    a draft's stored picture: made with the stand-in first, once more when the fonts are in and then not again; words changed around that moment are stored as fast as ever
 *   URL=http://localhost:4173 node qa/font-late.mjs still|draft      URL=http://localhost:5173 node qa/font-late.mjs creator
 */
import { launch, openCard, addPhotos, makeChecker, URL_ } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';
const { st, check } = makeChecker();
const part = process.argv[2];
// A draft's first picture comes about 8 s after the start, so its fonts must be later than that.
const LATE = +(process.env.LATE || (part === 'draft' ? 14 : 8));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const init = () => {
  if (location.protocol === 'about:') return;
  localStorage.setItem('postique.dev.creator', '1');
  window.__sha = async (blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
  // Every write of a draft record: when, its words, and which picture it carries.
  window.__puts = [];
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v, ...a) {
    if (this.name === 'drafts') {
      const e = { at: Date.now(), json: v.json, snap: null };
      window.__puts.push(e);
      if (v.snap) void window.__sha(v.snap).then((h) => (e.snap = h));
    }
    return put.call(this, v, ...a);
  };
};
async function start(late) {
  const L = await launch({ init, reduce: true });
  const t0 = Date.now();
  L.css = new Promise((done) =>
    L.page.route('**://fonts.googleapis.com/**', async (r) => {
      await sleep(Math.max(0, late * 1000 - (Date.now() - t0)));
      await r.continue().catch(() => undefined);
      done(Date.now());
    }));
  await L.page.goto(URL_, { waitUntil: 'commit' });
  await L.page.waitForSelector('.grid .card');
  return L;
}
const waiting = (page) => page.evaluate(() => document.getElementById('webfonts').media === 'print');

const PARTS = {
  async still(late) {
    const L = await start(late), { page } = L;
    await openCard(page, 'Solo cover');
    await addPhotos(page, 1);
    await page.click('.v2-top .v2-preview');
    await page.click('.pv-actions .primary');
    await anyway(page);
    await page.locator('.sheet .kinds button', { hasText: /^\W*Image/ }).click();
    const early = await waiting(page);
    await page.click('.sheet .primary.wide');
    await page.waitForSelector('.sheet .result img', { timeout: 60000 });
    const files = await page.evaluate(() => Promise.all([...document.querySelectorAll('.sheet .result img')].map(async (i) => window.__sha(await (await fetch(i.src)).blob()))));
    return { L, early, files };
  },
  async creator(late) {
    const L = await start(late), { page } = L;
    const early = await waiting(page);
    const files = await page.evaluate(async () => {
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      const { shareRender } = await import('/src/creator/share/render.ts');
      await kitStore.put({ ...NEUTRAL_KIT, name: 'Gulmohar Bakes', kind: 'food', lang: 'en', colour: KIND_COLOUR.food, signature: KIND_SIGNATURE.food, priceLists: [{ id: 'a', title: 'Menu', items: [{ name: 'Double Choc Cookies', price: '₹480' }] }] });
      const cv = Object.assign(document.createElement('canvas'), { width: 1800, height: 2400 }), g = cv.getContext('2d');
      g.fillStyle = '#8a5a30';
      g.fillRect(0, 0, 1800, 2400);
      g.fillStyle = '#e8c79a';
      g.fillRect(400, 700, 1000, 1000);
      const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
      const id = await createCreatorDraft({ job: 'cr-newin', fmt: 'feed45', photos: [{ blob, ow: 1800, oh: 2400 }] });
      return Promise.all((await shareRender(id, 'feed45')).map(window.__sha));
    });
    return { L, early, files };
  },
  async draft(late) {
    const L = await start(late), { page } = L;
    const edit = async (words) => {
      const at = Date.now();
      await page.locator('.a-sheet .fields [data-key]').first().fill(words);
      await page.waitForFunction((w) => window.__puts.some((p) => p.json?.includes(w)), words, { polling: 20, timeout: 15000 });
      return (await page.evaluate((w) => window.__puts.find((p) => p.json?.includes(w)).at, words)) - at;
    };
    await openCard(page, 'Solo cover');
    await addPhotos(page, 1);
    if (!(await page.locator('.a-sheet .fields [data-key]').count())) await page.getByRole('button', { name: /^(Words|Text)$/ }).first().click();
    const saved = [await edit('first words')];
    const early = await waiting(page);
    // The picture is made about 3 s after the last change.
    const pic = () => page.evaluate(() => window.__puts.at(-1)?.snap ?? null);
    await page.waitForFunction(() => window.__puts.at(-1)?.snap, null, { timeout: 12000 });
    const before = await pic(), stillWaiting = await waiting(page);
    const cssAt = await L.css;
    await sleep(6000);
    const after = await pic();
    const redone = await page.evaluate((t) => window.__puts.filter((p) => p.at > t).length, cssAt);
    await sleep(6000);
    const more = (await page.evaluate((t) => window.__puts.filter((p) => p.at > t).length, cssAt)) - redone;
    saved.push(await edit('last words'));
    return { L, early, files: [after], before, stillWaiting, redone, more, saved };
  },
};
const run = PARTS[part];
if (!run) throw new Error('which part? still | creator | draft');
const [a, b] = await Promise.all([run(0), run(LATE)]);
console.log(JSON.stringify({ ...a, L: 0 }), '\n' + JSON.stringify({ ...b, L: 0 }));
check(`${part}: it was asked for while the stylesheet was still out`, b.early && !a.early);
check(`${part}: the same picture as with the fonts at once`, a.files.length > 0 && a.files.every(Boolean) && a.files.join() === b.files.join(), `${a.files} ${b.files}`);
if (part === 'draft') {
  check('draft: it had a picture before the fonts, drawn with the stand-in', b.stillWaiting && !!b.before && b.before !== a.files[0], String(b.before));
  check('draft: the picture is made once more, and no further', b.redone === 1 && b.more === 0, `${b.redone} then ${b.more}`);
  check('draft: changes are stored as fast as with the fonts at once', b.saved.every((t, i) => t < a.saved[i] + 400), `${b.saved} against ${a.saved} ms`);
}
for (const r of [a, b]) check(`${part}: no errors`, !r.L.errors.length, r.L.errors.slice(0, 2).join(' | ').slice(0, 200));
await Promise.all([a.L.close(), b.L.close()]);
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
