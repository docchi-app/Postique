// Review probe: what "+ Add" does with photos that do not fit, do not open, or are picked while others load.
// URL=<server> node qa/rv-add.mjs [case]
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, photos, readDb, URL_ } from './drafts-lib.mjs';
const bad = path.join(os.tmpdir(), 'rv-bad.jpg');
fs.writeFileSync(bad, 'not a picture');
const all = [...photos, ...photos, ...photos];
const P = (a, n) => all.slice(a, a + n);
const only = process.argv.slice(2);
const L = await launch({ w: 412, h: 915, dpr: 1 });
const { page } = L;
page.setDefaultTimeout(8000);
// Photos of a phone's camera take seconds to open on a slow phone: each one takes DELAY ms more here.
await page.addInitScript((ms) => {
  const real = window.createImageBitmap;
  window.createImageBitmap = async (...a) => (window.__slow && a[0] instanceof Blob && (await new Promise((r) => setTimeout(r, ms))), real(...a));
  const dec = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function () { if (window.__slow) await new Promise((r) => setTimeout(r, ms)); return dec.call(this); };
}, 1500);
await page.addInitScript(() => {
  window.__t = [];
  new MutationObserver(() => {
    for (const e of document.querySelectorAll('[class*=toast], [class*=undo], .v2-say, [role=status], [role=alert]')) {
      const x = e.textContent.trim();
      if (x && x.length < 140 && !window.__t.includes(x)) window.__t.push(x);
    }
  }).observe(document, { childList: true, subtree: true, characterData: true });
});
async function open(name, side = 'personal') {
  await page.goto(URL_);
  await page.evaluate(async (s) => { localStorage.setItem('postique.homeSide', s); }, side);
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('postique-drafts'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
  await page.reload();
  await page.waitForSelector('.grid .card');
  const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first();
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1200);
  await page.evaluate(() => (window.__t = []));
}
const add = (f) => page.locator('input[type=file][multiple]').first().setInputFiles(f);
async function tell(what) {
  await page.waitForTimeout(2600);
  const tile = await page.locator('.h-add, .pg-add').first().textContent().catch(() => '-');
  const said = await page.evaluate(() => window.__t.splice(0));
  const db = await readDb(page);
  const r = db.drafts?.[0];
  const j = typeof r?.json === 'string' ? JSON.parse(r.json) : (r?.json ?? r?.state ?? r?.d ?? r);
  console.log(`${what}\n   tile "${tile}" | in places ${(j?.raw ?? []).filter(Boolean).length}/${(j?.raw ?? []).length} | spare ${(j?.spare ?? []).length} | said ${JSON.stringify(said)}`);
  return j;
}
const cases = {
  async plain() {
    await open('Birthday');
    await add(P(0, 1)); await tell('Birthday: 1 photo');
    await add(P(1, 9)); await tell('Birthday: 9 more (more than fit)');
    await add(P(10, 2)); await tell('Birthday: 2 on a full post');
  },
  async bad() {
    await open('Birthday');
    await add([bad, ...P(0, 9)]); await tell('Birthday: 1 that does not open + 9 good');
  },
  async twice() {
    await open('Birthday');
    await page.evaluate(() => (window.__slow = true));
    await add(P(0, 3)); await page.waitForTimeout(500); await add(P(3, 3));
    await page.waitForTimeout(3000);
    await page.evaluate(() => (window.__slow = false));
    await tell('Birthday: 3, then 3 others while the first load');
  },
  async place() {
    await open('Birthday');
    await add(P(0, 1)); await tell('Birthday: 1 photo');
    await page.evaluate(() => (window.__slow = true));
    await add(P(1, 4)); await page.waitForTimeout(500);
    await page.locator('input[type=file]:not([multiple])').first().setInputFiles(P(7, 1));
    await page.waitForTimeout(6000);
    await page.evaluate(() => (window.__slow = false));
    await tell('Birthday: 4 more, and one through its own box while they load');
  },
  async tips() {
    await open('(Tips carousel|Carousel)', 'creator');
    await add(P(0, 3)); await tell('Tips: 3 photos');
    await add(P(3, 2)); await tell('Tips: 2 more');
  },
  async creator() {
    await open('Sold by noon', 'creator');
    await add([bad, ...P(0, 24)]); await tell('Creator: 1 bad + 24');
    await add(P(5, 2)); await tell('Creator: 2 more on full');
  },
  async creatorTwice() {
    await open('Sold by noon', 'creator');
    await page.evaluate(() => (window.__slow = true));
    await add(P(0, 6)); await page.waitForTimeout(500); await add(P(6, 6));
    await page.waitForTimeout(3500);
    await page.evaluate(() => (window.__slow = false));
    await tell('Creator: 6, then 6 others while the first load');
  },
};
for (const [k, f] of Object.entries(cases)) if (!only.length || only.includes(k)) await f().catch((e) => console.log(k, 'ERR', String(e).slice(0, 200)));
console.log('errors', L.errors);
await L.close();
