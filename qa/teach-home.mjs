#!/usr/bin/env node
/*
 * Creator Home, by real taps at 390x844: a card with a started post asks Continue / Start new (Back closes only the sheet; both posts survive);
 * Skip on Today loops and never leaves a card without the person's photo. Needs a vite dev server (URL=..., default 5199). OUT=dir writes shots.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const URL = process.env.URL || 'http://127.0.0.1:5199';
const OUT = process.env.OUT || '';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra !== '' ? '  (' + extra + ')' : '')); if (!cond) fails++; };

async function open(lang = 'en', width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript((lang) => { localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.homeSide', 'creator'); if (!localStorage.getItem('postique.lang')) localStorage.setItem('postique.lang', lang); }, lang);
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForSelector('.grid .card');
  await page.evaluate(async () => {
    const { kitStore } = await import('/src/creator/kitStore.ts');
    const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const files = await Promise.all(['#b33', '#3b3', '#33b'].map(async (col, i) => {
      const c = Object.assign(document.createElement('canvas'), { width: 1500, height: 2000 });
      const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1500, 2000);
      return new File([await new Promise((r) => c.toBlob(r, 'image/jpeg'))], `p${i}.jpg`, { type: 'image/jpeg' });
    }));
    const photoIds = await kitStore.addPhotos(files, 'creator');
    await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Bakes', kind: 'food', lang: 'en', photoIds });
  });
  await page.reload();
  await page.waitForSelector('.cr-grid .card');
  await page.waitForTimeout(800);
  return { ctx, page };
}
const CARD = '.cr-grid .card[data-tid^="cr-newin"]';
const drafts = (page) => page.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).map((r) => r.json));
async function step(name, run) {
  try { await run(); } catch (e) { ok(name + ': could be done', false, String(e.message).split('\n')[0]); }
  for (const c of browser.contexts()) await c.close();
}
const inEditor = async (page) => { await page.waitForSelector('.v2-top', { timeout: 8000 }); await page.waitForTimeout(1200); };
const name = async (page, text) => {
  const b = page.locator('.v2-tool', { hasText: 'Words' });
  if ((await b.getAttribute('aria-pressed')) !== 'true') await b.tap();
  const box = page.locator('.v2 .words [data-key="name"], .v2 .words [data-key="b1.name"]').first();
  await box.tap({ timeout: 6000 });
  await page.keyboard.type(text);
  await page.waitForTimeout(1500);
};
const home = async (page) => {
  for (let i = 0; i < 4 && (await page.locator('.v2-top').count()); i++) { await page.goBack(); await page.waitForTimeout(900); }
  await page.waitForSelector(CARD);
  await page.waitForTimeout(500);
};
const sheet = '.act-sheet';

await step('1', async () => {
  const { page } = await open();
  await page.locator(CARD).tap();
  await inEditor(page);
  await home(page);
  await page.locator(CARD).tap();
  await inEditor(page);
  ok('1 an unchanged post opens without a question', (await page.locator(sheet).count()) === 0 && (await drafts(page)).length === 0);
  await name(page, 'Plum Cake');
  await home(page);
  await page.locator(CARD).scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await page.locator(CARD).tap();
  await page.waitForTimeout(600);
  ok('1 a started post: the card asks', (await page.locator(sheet).count()) === 1 && (await page.locator('.v2-top').count()) === 0);
  if (OUT) await page.screenshot({ path: `${OUT}/en390.png` });
  await page.goBack();
  await page.waitForTimeout(600);
  const y2 = await page.evaluate(() => scrollY);
  ok('1 Back closes the sheet only', (await page.locator(sheet).count()) === 0 && (await page.locator(CARD).count()) === 1 && Math.abs(y2 - y) < 3, `${y} -> ${y2}`);
  await page.locator(CARD).tap();
  await page.locator(sheet).getByRole('menuitem', { name: 'Start new' }).tap();
  await inEditor(page);
  await name(page, 'Mango Tart');
  await home(page);
  await page.reload();
  await page.waitForSelector(CARD);
  const all = await drafts(page);
  ok('1 both posts are there after a reload, each with its own words', all.length === 2 && all.filter((j) => j.includes('Plum Cake') && !j.includes('Mango Tart')).length === 1 && all.filter((j) => j.includes('Mango Tart') && !j.includes('Plum Cake')).length === 1, String(all.length));
  await page.waitForTimeout(800);
  await page.locator(CARD).tap();
  await page.locator(sheet).getByRole('menuitem', { name: 'Continue your post' }).tap();
  await inEditor(page);
  ok('1 Continue opens the newest post, no third one', (await drafts(page)).length === 2);
});

await step('2', async () => {
  const { page } = await open();
  const pic = () => page.locator('.cr-today-pic img').getAttribute('src', { timeout: 6000 });
  const words = () => page.locator('.cr-today-tx b').textContent();
  await page.waitForTimeout(800);
  const first = [await words(), await pic()];
  const seen = [];
  for (let i = 0; i < 6; i++) {
    await page.locator('.cr-pill.ghost').tap({ timeout: 4000 });
    await page.waitForTimeout(900);
    seen.push([await words(), await pic()]);
    if ((await page.locator('.cr-share').count()) !== 1) break;
  }
  ok('2 six skips: Skip stays and every card has a photo', seen.length === 6 && (await page.locator('.cr-pill.ghost').count()) === 1, String(seen.length));
  ok('2 the third skip is back at the first suggestion', String(seen[2]) === String(first) && String(seen[5]) === String(first));
  await page.reload();
  await page.waitForSelector('.cr-share', { timeout: 6000 });
  ok('2 after a reload Skip is still there', (await page.locator('.cr-pill.ghost').count()) === 1);
});

await step('shots', async () => {
  if (!OUT) return;
  for (const [lang, w] of [['en', 360], ['hi', 360], ['hi', 390]]) {
    const { page } = await open('en', w);
    await page.locator(CARD).tap();
    await inEditor(page);
    await name(page, 'Cake');
    await home(page);
    await page.evaluate((l) => localStorage.setItem('postique.lang', l), lang);
    await page.reload();
    await page.waitForSelector(CARD);
    await page.waitForTimeout(800);
    if (lang === 'hi') await page.screenshot({ path: `${OUT}/today-hi${w}.png` });
    await page.locator(CARD).tap();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${lang}${w}.png` });
  }
});
await browser.close();
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
