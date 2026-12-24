#!/usr/bin/env node
/*
 * R1 UX fixes 1, 2, 3, 4, 6 (research/r1-ux-review.md), by real taps and typing at 360x740; the keyboard is stood in for by a 435 px high window.
 * Needs a vite dev server (URL=http://127.0.0.1:5199, default). OUT=dir writes a shot of each step.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const URL = process.env.URL || 'http://127.0.0.1:5199';
const OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let fails = 0;
const ok = (name, cond, extra = '') => {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra !== '' ? '  (' + extra + ')' : ''));
  if (!cond) fails++;
};
const errors = [];

/** Every word any canvas draws, with where it landed on the page: what the preview shows and what a save renders. */
const spy = () => {
  window.__words = [];
  const f = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, x, y, ...r) {
    const m = this.getTransform();
    window.__words.push({ s: String(s), cv: this.canvas, x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
    if (window.__words.length > 6000) window.__words.splice(0, 3000);
    return f.call(this, s, x, y, ...r);
  };
};

const picture = (page, w, h, label) =>
  page.evaluate(([w, h, label]) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = h / w > 2 ? '#e5ddd5' : '#b9773f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#222';
    g.font = 'bold 60px sans-serif';
    if (h / w > 2) {
      g.fillStyle = '#075e54';
      g.fillRect(0, 0, w, h * 0.11);
      g.fillStyle = '#fff';
      g.fillText('Priya Sharma', 180, h * 0.075);
      ['Best chocolate cake in Pune!', 'Thank you Priya ji', 'Will order again'].forEach((t, i) => {
        g.fillStyle = i ? '#fff' : '#ff20ff';
        g.fillRect(60, h * (0.14 + i * 0.22), w - 160, 140);
        g.fillStyle = '#111';
        g.fillText(t, 90, h * (0.14 + i * 0.22) + 90);
      });
    } else {
      g.beginPath();
      g.arc(w / 2, h / 2, w / 3, 0, 7);
      g.fillStyle = '#f1d3a3';
      g.fill();
      g.fillStyle = '#222';
      g.fillText(label, 80, 120);
    }
    return c.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [w, h, label]);
const file = async (page, label, w = 1500, h = 2000) => ({ name: label + '.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await picture(page, w, h, label), 'base64') });

/** A fresh phone with a shop kit and 3 shop photos, on Home's Creator side. */
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('postique.dev.creator', '1');
    localStorage.setItem('postique.homeSide', 'creator');
    localStorage.setItem('postique.lang', 'en');
  });
  await ctx.addInitScript(spy);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.waitForSelector('.grid .card');
  const shop = [await file(page, 'shop1'), await file(page, 'shop2'), await file(page, 'shop3')];
  await page.evaluate(async (b64) => {
    const { kitStore } = await import('/src/creator/kitStore.ts');
    const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const files = b64.map((s, i) => new File([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], `shop${i}.jpg`, { type: 'image/jpeg' }));
    const ids = await kitStore.addPhotos(files, 'creator');
    await kitStore.put({ ...NEUTRAL_KIT, name: 'Gulmohar Bakes', kind: 'food', lang: 'en', photoIds: ids });
  }, shop.map((f) => f.buffer.toString('base64')));
  await page.reload();
  await page.waitForSelector('.cr-grid .card');
  return { ctx, page };
}

let shots = 0;
const shot = async (page, name) => OUT && (await page.screenshot({ path: `${OUT}/${String(++shots).padStart(2, '0')}-${name}.png` }));
const pause = (page, ms = 700) => page.waitForTimeout(ms);
/** Each step is its own check: one that cannot be done (the box or button is not there) fails and the script goes on. */
async function step(name, run) {
  const ctxs = browser.contexts().length;
  try {
    await run();
  } catch (e) {
    ok(name + ': could be done', false, String(e.message).split('\n')[0]);
  }
  for (const c of browser.contexts().slice(ctxs)) await c.close();
}
const tap = (loc) => loc.tap({ timeout: 6000 });
const job = async (page, tid) => {
  await tap(page.locator(`.cr-grid .card[data-tid="${tid}"]`));
  await page.waitForSelector('.v2-top');
  await pause(page, 1500);
};
const tool = async (page, name) => {
  const b = page.locator('.v2-tool', { hasText: name });
  // tapping the open tool closes its sheet
  if ((await b.getAttribute('aria-pressed')) !== 'true') await tap(b);
  await pause(page);
};
const box = (page, key) => page.locator(`.v2 .words [data-key="${key}"]`);
/** Opens the file picker by a tap and gives it the files; false if the tap opened none. */
async function pick(page, loc, files) {
  const chooser = page.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null);
  await tap(loc);
  const c = await chooser;
  if (!c) return false;
  await c.setFiles(files);
  await pause(page, 2500);
  return true;
}
const boxKeys = (page) => page.locator('.v2 .words [data-key]').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.dataset.key));
const drawn = (page) => page.evaluate(() => window.__words.map((w) => w.s).join(' | '));
const forget = (page) => page.evaluate(() => (window.__words.length = 0));
const recent = (page) => page.evaluate(async () => (await (await import('/src/creator/kitStore.ts')).kitStore.recent('creator')).length);

/* 3 + 4: Words opens on the words; keyboard; placeholder tap */
await step('3', async () => {
  const { page } = await open();
  await job(page, 'cr-reel');
  // the placeholder in the picture, tapped from the Items panel
  // the name box of the Product reel: 72,980 780x220 of the 1080x1920 picture; a one-line name sits at its foot
  ok('3 the picture shows a grey "Product name"', /Product/.test(await drawn(page)));
  const r = await page.locator('.preview-canvas').first().boundingBox();
  await page.touchscreen.tap(r.x + (200 / 1080) * r.width, r.y + (1160 / 1920) * r.height);
  await pause(page, 900);
  ok('3 tapping it opens its box', (await page.evaluate(() => document.activeElement?.dataset?.key)) === 'name');
  await page.evaluate(() => document.activeElement?.blur());
  await tool(page, 'Items');
  await tool(page, 'Words');
  await pause(page);
  await shot(page, 'words-half');
  const first = await page.evaluate(() => {
    const i = [...document.querySelectorAll('.v2 .words [data-key]')].find((e) => e.offsetParent);
    const bar = document.querySelector('.v2-tool').getBoundingClientRect();
    const r = i?.getBoundingClientRect();
    return r && { key: i.dataset.key, bottom: Math.round(r.bottom), bar: Math.round(bar.top), hit: document.elementFromPoint(r.left + 20, r.top + r.height / 2) === i };
  });
  ok('3 the first text box is visible at the half sheet', !!first && first.hit && first.bottom <= first.bar, JSON.stringify(first));
  ok('1 one product: no per-item boxes or item chips', !(await boxKeys(page)).some((k) => k.startsWith('b')) && (await page.locator('.v2 .cr-wi').count()) === 0, (await boxKeys(page)).join());

  await tap(box(page, 'name'));
  await page.setViewportSize({ width: 360, height: 435 });
  await pause(page, 900);
  await page.keyboard.type('Chocolate Truffle Cake');
  await pause(page);
  await shot(page, 'keyboard');
  const w = await box(page, 'name').evaluate((e) => Math.round(e.getBoundingClientRect().width));
  ok('4 keyboard up: the box uses the row (>= 220 px)', w >= 220, String(w));
  const focused = () => page.evaluate(() => document.activeElement?.dataset?.key ?? '');
  for (const [dir, label] of [['wnext', '›'], ['wnext', '› again'], ['wprev', '‹']]) {
    const was = await focused();
    await tap(page.locator('.' + dir));
    await pause(page);
    const now = await focused();
    ok(`4 ${label} moves to another box and keeps the bar`, !!now && now !== was && (await page.locator('.words.solo').count()) === 1, `${was} -> ${now}`);
  }
});

/* 1: several products */
await step('1', async () => {
  const { page } = await open();
  await job(page, 'cr-reel');
  await tool(page, 'Words');
  await tap(box(page, 'name'));
  await page.keyboard.type('Plum Cake');
  await tool(page, 'Items');
  await tap(page.getByRole('button', { name: 'Several products' }));
  await pause(page);
  await tool(page, 'Words');
  const keys = await boxKeys(page);
  ok('1 several: only that item’s Name and Price', keys.join() === 'b1.name,b1.price', keys.join());
  await shot(page, 'several-words');
  const fits = await box(page, 'b1.name').evaluate((e) => [Math.round(e.getBoundingClientRect().bottom), Math.round(document.querySelector('.v2-tool').getBoundingClientRect().top)]);
  ok('3 several products: the Name box is visible at the half sheet', fits[0] <= fits[1], fits.join(' / '));
  ok('1 the name typed before the switch is product 1’s', (await box(page, 'b1.name').inputValue({ timeout: 3000 })) === 'Plum Cake');
  await box(page, 'b1.price').fill('₹450');
  await tap(page.getByRole('tab', { name: 'Item 2' }));
  await pause(page);
  ok('1 item 2 has its own empty boxes', (await box(page, 'b2.name').inputValue({ timeout: 3000 })) === '');
  await tap(box(page, 'b2.name'));
  await page.keyboard.type('Rose Barfi');
  await box(page, 'b2.price').fill('₹300');
  await tap(page.getByRole('tab', { name: 'Item 1' }));
  await pause(page);
  ok('1 item 1 is untouched', (await box(page, 'b1.name').inputValue()) === 'Plum Cake' && (await box(page, 'b1.price').inputValue()) === '₹450');
  await page.evaluate(() => document.activeElement?.blur());
  await forget(page);
  await pause(page, 9000); // one loop of the reel
  const seen = await drawn(page);
  ok('1 the preview draws both typed names', /Plum/.test(seen) && /Barfi/.test(seen));
  await shot(page, 'several-preview');
  // the saved video
  await tap(page.locator('.v2-preview'));
  await page.waitForSelector('.shd');
  await pause(page, 2500);
  await forget(page);
  const dl = page.waitForEvent('download', { timeout: 120000 }).catch(() => null);
  await tap(page.locator('.shd-tile', { hasText: 'Save' }));
  const got = await dl;
  const video = await drawn(page);
  ok('1 the saved file draws both typed names', !!got && /Plum/.test(video) && /Barfi/.test(video), got?.suggestedFilename() ?? 'no download');
});

/* 2 + 6: before / after */
await step('2 before/after', async () => {
  const { page } = await open();
  const before = await recent(page);
  await job(page, 'cr-ba');
  await tool(page, 'Items');
  await shot(page, 'ba-empty');
  ok('2 before/after opens with two empty boxes', (await page.locator('.ci-thumb.empty:visible').count()) === 2 && (await page.locator('.ci-thumb:not(.add):visible').count()) === 2);
  ok('2 an empty box goes to the picker', await pick(page, page.locator('.ci-thumb:visible').nth(0), await file(page, 'own-before')));
  ok('2 … and the other', await pick(page, page.locator('.ci-thumb:visible').nth(1), await file(page, 'own-after')));
  await tap(page.locator('.ci-thumb:visible').nth(0));
  await pause(page);
  ok('2 a selected photo shows Replace', (await page.locator('.ci-photo:visible').getByRole('button', { name: 'Replace' }).count()) === 1);
  await shot(page, 'ba-replace');
  ok('2 Replace opens the picker', await pick(page, page.locator('.ci-photo:visible').getByRole('button', { name: 'Replace' }), await file(page, 'own-before2')));
  ok('2 Add item opens the picker', await pick(page, page.locator('.ci-thumb.add:visible'), [await file(page, 'b2'), await file(page, 'a2')]));
  ok('2 … and both new photos land in the new item', (await page.locator('.ci-thumb:not(.add):not(.empty):visible').count()) === 4);
  await tool(page, 'Words');
  const head = await box(page, 'head').inputValue({ timeout: 3000 });
  ok('2 the heading claims nothing', head === 'Before and after', head);
  await pause(page, 6000);
  ok('6 before/after photos never enter Recent', (await recent(page)) === before, `${before} -> ${await recent(page)}`);
});

/* 2 + 6: customer love */
await step('2 love', async () => {
  const { page } = await open();
  const before = await recent(page);
  await job(page, 'cr-love');
  await tool(page, 'Items');
  ok('2 customer love opens with an empty box, not shop photos', (await page.locator('.ci-thumb:not(.add):visible').count()) === 1 && (await page.locator('.ci-thumb.empty:visible').count()) === 1);
  await shot(page, 'love-empty');
  const chat = () => file(page, 'chat', 1080, 2340);
  await pick(page, page.locator('.ci-thumb:visible').nth(0), await chat());
  ok('6 the chat crop starts at the top of the chat, shown on a button', (await page.locator('.ci-photo:visible button[aria-pressed="true"]', { hasText: 'Top' }).count()) === 1);
  ok('6 the hint says names inside messages are not hidden', (await page.getByText('Names inside messages are not hidden').filter({ visible: true }).count()) >= 1);
  await shot(page, 'love-chat');
  // the first bubble of the fake chat is magenta: is it on the post?
  ok('6 the first praise in the chat is on the post', await page.evaluate(() => {
    const el = document.querySelector('.preview-canvas');
    const c = el.getContext ? el : el.querySelector('canvas');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 220 && d[i + 1] < 80 && d[i + 2] > 220) n++;
    return n > 100;
  }));
  await tap(page.getByRole('switch', { name: 'Blur the first line' }));
  await pause(page);
  await shot(page, 'love-chat-hidden');
  ok('2 Add item opens the picker', await pick(page, page.locator('.ci-thumb.add:visible'), await chat()));
  await pause(page, 6000);
  ok('6 chat screenshots never enter Recent', (await recent(page)) === before, `${before} -> ${await recent(page)}`);
});

/* 6: a screenshot an earlier build already put in Recent */
await step('6 old', async () => {
  const { page } = await open();
  const before = await recent(page);
  const b64 = (await file(page, 'old-chat', 1080, 2340)).buffer.toString('base64');
  await page.evaluate(async (s) => {
    const { kitStore } = await import('/src/creator/kitStore.ts');
    await kitStore.addPhotos([new File([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], 'old.jpg', { type: 'image/jpeg' })], 'creator');
  }, b64);
  ok('6 a screenshot already stored is no longer offered', (await recent(page)) === before, `${before} -> ${await recent(page)}`);
});

ok('no page errors', !errors.length, errors.slice(0, 3).join(' ; '));
await browser.close();
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
