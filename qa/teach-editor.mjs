#!/usr/bin/env node
/*
 * Teach review fixes A-F (price off, example-word chips, preview place, "+", words order, Reel photo count), by real taps at 390x844.
 * Needs a vite dev server (URL=...).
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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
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
    await kitStore.put({ ...NEUTRAL_KIT, priceLists: [{ id: 'l1', name: 'Cakes', items: [{ name: 'Mango', price: '₹450' }, { name: 'Plum', price: '₹300' }] }], name: 'Gulmohar Bakes', kind: 'food', lang: 'en', photoIds: ids });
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
    ok(name + ': could be done', false, (String(e.message).split('\n')[0] + ' ' + (/waiting for [^\n]*/.exec(e.message)?.[0] ?? '')));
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

const lit = (page) => page.locator('.v2-pager .pchip.on').innerText().catch(() => '-');
const addBtn = (page) => page.locator('.ci-thumb.add:visible').first();
const words = (page) => tool(page, 'Words');
/** Saves every format of the open post with renderDraft and returns what the canvases drew. */
const saved = (page) =>
  page.evaluate(async () => {
    const el = document.querySelector('.editor.v2');
    let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))];
    let d;
    for (; f && !d; f = f.return) for (const v of Object.values(f.memoizedProps ?? {})) if (v?.tpl && v?.creator) d = v;
    const { renderDraft } = await import('/src/creator/share/render.ts');
    window.__words.length = 0;
    let done = 0;
    for (const fmt of ['feed45', 'status916'])
      try {
        await renderDraft(d, fmt);
        done++;
      } catch {}
    return { done, text: window.__words.map((w) => w.s).join('').replace(/\s/g, '').toLowerCase() };
  });

await step('A', async () => {
  const first = await open();
  const tids = await first.page.locator('.cr-grid .card[data-tid]').evaluateAll((els) => els.map((e) => e.dataset.tid));
  const bad = [];
  let switches = 0;
  for (const tid of tids) {
    const { ctx, page } = await open();
    try {
      await job(page, tid);
      await words(page);
      const keys = await page.locator('.v2 .words label.field:has([role=switch]) [data-key]').evaluateAll((els) => els.map((e) => e.dataset.key));
      const marks = keys.map((k, i) => [k, /price$/.test(k) ? '97' + (31 + i) : 'zq' + 'abcdefgh'[i]]);
      for (const [k, m] of marks) await box(page, k).fill(m);
      for (const [, m] of marks) await tap(page.locator('.v2 .words label.field', { has: page.locator('[role=switch]') }).nth(marks.findIndex((x) => x[1] === m)).locator('[role=switch]'));
      await pause(page);
      switches += keys.length;
      if (keys.length) {
        const s = await saved(page);
        const left = marks.filter(([, m]) => s.text.includes(m)).map(([k]) => k);
        if (left.length || !s.done) bad.push(`${tid}: ${left.join(',')} saved=${s.done}`);
      }
    } catch (e) {
      bad.push(tid + ': ' + String(e.message).split('\n')[0]);
    }
    await ctx.close();
  }
  ok('A: a line switched off is not in the saved file', switches > 0 && !bad.length, `${tids.length} jobs, ${switches} switches; ${bad.join(' / ')}`);
});

await step('B', async () => {
  const { page } = await open();
  await job(page, 'cr-newin');
  await words(page);
  const hinglish = await page.locator('.v2 .copyset button', { hasText: 'Hinglish' }).count();
  await box(page, 'b1.name').fill('Mango cake');
  await pause(page);
  const chips = await page.locator('.v2 .copyset button', { hasText: /English|Hinglish/ }).count();
  ok('B: no Hinglish button without Hinglish words, and no chip takes typed words off', !hinglish && !chips, `hinglish=${hinglish} chips=${chips}`);
});

await step('C', async () => {
  const { page } = await open();
  await job(page, 'cr-newin');
  await tool(page, 'Items');
  await pick(page, addBtn(page), await file(page, 'extra'));
  const added = await lit(page);
  await words(page);
  await tool(page, 'Look');
  const look = await lit(page);
  await tap(page.locator('.vp-b', { hasText: 'Status' }));
  await pause(page);
  await tap(page.locator('.vp-b', { hasText: 'Post' }));
  await pause(page, 1500);
  const back = await lit(page);
  ok('C: the preview shows the added item and stays on it across tools and formats', added !== '1' && added !== '-' && look === added && back === added, `added=${added} look=${look} back=${back}`);
});

await step('D', async () => {
  const { page } = await open();
  await job(page, 'cr-newin');
  await tool(page, 'Items');
  await pick(page, addBtn(page), await file(page, 'extra'));
  await tap(page.locator('.ci-rm:visible').first());
  await pause(page);
  await words(page);
  const opened = await pick(page, page.locator('.pchip.add:visible').first(), await file(page, 'again'));
  ok('D: the + beside the slide numbers opens the photo picker', opened);
});

await step('E', async () => {
  const { page } = await open();
  await job(page, 'cr-newin');
  await words(page);
  const keys = await boxKeys(page);
  ok('E: Name and Price first, no order boxes without an order slide', keys[0] === 'b1.name' && keys[1] === 'b1.price' && !keys.some((k) => /^(ot|o\d)/.test(k)), keys.join(' '));
});

await step('F', async () => {
  const { page } = await open();
  await job(page, 'cr-ba');
  await tool(page, 'Items');
  const inputs = page.locator('input[type=file]');
  await inputs.first().setInputFiles([await file(page, 'before'), await file(page, 'after')]);
  await pause(page, 3000);
  await tap(page.locator('.vp-b', { hasText: 'Reel' }));
  await pause(page, 2000);
  const line = (await page.locator('b[aria-live="polite"]').allInnerTexts()).join(' | ');
  ok('F: Before/after on Reel counts 2 of 2', /2 of 2/.test(line), line);
});

ok('no page errors', !errors.length, errors.slice(0, 2).join(' / '));
await browser.close();
process.exit(fails ? 1 : 0);
