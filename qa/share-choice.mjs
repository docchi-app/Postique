#!/usr/bin/env node
/*
 * Share sheet, Video / Photo (leftovers A5): before a chip is tapped each target keeps its default; a tapped choice counts for every
 * target that can be a clip; a button that will give the other one says so. Needs a vite dev server (URL=http://127.0.0.1:5199).
 * OUT=dir (outside the repo) writes shots.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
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
let n = 0;
const ok = (name, cond, extra = '') => {
  n++;
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra !== '' ? '  (' + extra + ')' : ''));
  if (!cond) fails++;
};
const errors = [];

async function open({ w = 390, h = 844, lang = 'en', installed = 'wa,wab,ig', mem = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(([lang, installed, mem]) => {
    try {
      if (sessionStorage.getItem('pq-seeded')) return;
      sessionStorage.setItem('pq-seeded', '1');
    } catch {
      return; // about:blank
    }
    localStorage.setItem('postique.dev.creator', '1');
    localStorage.setItem('postique.lang', lang);
    if (installed) localStorage.setItem('postique.dev.installed', installed);
    if (mem) localStorage.setItem('postique.creator.share', mem);
  }, [lang, installed, mem]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(URL);
  await page.waitForSelector('.grid .card');
  return { ctx, page };
}

/** A kit and one Creator draft (job/fmt) with a generated photo; returns the draft id. */
async function seed(page, { job = 'cr-newin', fmt = 'feed45', name = 'Gulmohar Bakes', lang = 'en', kind = 'food', text, items = 1, handle } = {}) {
  return page.evaluate(
    async ([job, fmt, name, lang, kind, text, items, handle]) => {
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
      await kitStore.put({
        ...NEUTRAL_KIT,
        name,
        kind,
        lang,
        ...(handle ? { handle } : {}),
        colour: KIND_COLOUR[kind],
        signature: KIND_SIGNATURE[kind],
        priceLists: [{ id: 'a', title: 'Menu', items: Array.from({ length: items }, (_, i) => ({ name: i ? 'Item ' + (i + 1) : 'Double Choc Cookies', price: '₹' + (480 + i) })) }],
      });
      const cv = document.createElement('canvas');
      cv.width = 1800;
      cv.height = 2400;
      const g = cv.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 1800, 2400);
      gr.addColorStop(0, '#c98a4b');
      gr.addColorStop(1, '#5a3417');
      g.fillStyle = gr;
      g.fillRect(0, 0, 1800, 2400);
      g.fillStyle = '#e8c79a';
      g.beginPath();
      g.arc(900, 1100, 600, 0, 7);
      g.fill();
      const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      return createCreatorDraft({ job, fmt, photos: [{ blob, ow: 3000, oh: 4000 }], ...(text ? { text } : job === 'cr-offer' ? { text: { big: '15' } } : {}) });
    },
    [job, fmt, name, lang, kind, text ?? null, items, handle ?? null],
  );
}
const openEditor = async (page) => {
  await page.locator('.dc[data-draft]').first().click();
  await page.waitForSelector('.v2-top');
  await page.waitForTimeout(900);
};
const shot = async (page, name) => {
  if (!OUT) return;
  await page.screenshot({ path: `${OUT}/${name}.png` });
};
const calls = (page) => page.evaluate(() => (window.__pqShareCalls ?? []).map((c) => ({ ...c })));
const waitCalls = async (page, n, ms = 60000) => {
  for (let t = 0; t < ms && (await calls(page)).length < n; t += 500) await page.waitForTimeout(500);
  await page.waitForTimeout(300);
};

const kindOf = (name) => (/\.(mp4|webm)$/.test(name) ? 'video' : 'photo');
const button = (page, word) => page.locator('.shd-lead, .shd-row, .shd-tile').filter({ has: page.locator('b', { hasText: new RegExp('^' + word) }) });
/** What a button says it gives when that differs from the chips: 'video', 'photo' or ''. */
const says = async (page, word) => {
  const s = (await button(page, word).locator('small').textContent()).trim();
  return /^Photo instead ·/.test(s) ? 'photo' : /^Video ·/.test(s) ? 'video' : '';
};
const chip = async (page) => ((await page.locator('.shd-mode button[aria-pressed=true]').textContent()) === 'Video' ? 'video' : 'photo');
async function sheet(job) {
  const { ctx, page } = await open();
  await seed(page, { job, fmt: 'status916' });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd-mode');
  if (await page.locator('.shd-later').count()) await page.locator('.shd-later').click();
  await page.waitForTimeout(1500);
  return { ctx, page };
}
/** Taps one button and returns the kind of what it sent or saved. */
async function give(page, word) {
  if (word === 'Save') {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), button(page, word).click()]);
    await page.waitForSelector('.shd-busy', { state: 'detached', timeout: 60000 });
    return kindOf(dl.suggestedFilename());
  }
  const n = (await calls(page)).length;
  await button(page, word).click();
  await waitCalls(page, n + 1, 120000);
  const c = (await calls(page))[n];
  await page.waitForSelector('.shd-busy', { state: 'detached', timeout: 60000 });
  return c ? kindOf(c.names[0]) : 'nothing';
}

for (const tap of [null, 'Photo', 'Video']) {
  if (process.env.TAP && process.env.TAP !== (tap ?? 'none')) continue;
  const { ctx, page } = await sheet('cr-newin');
  const name = tap ? `after ${tap}` : 'no tap';
  if (tap === 'Video') await page.locator('.shd-mode button').nth(1).click(); // there and back: a tapped Video is a choice too
  if (tap) await page.locator('.shd-mode button', { hasText: tap }).click();
  const want = tap ? { Story: tap.toLowerCase(), Post: tap.toLowerCase(), Save: tap.toLowerCase() } : { Story: 'video', Post: 'photo', Save: 'video' };
  await shot(page, `choice-${tap ?? 'none'}`);
  for (const word of ['Post', 'Story', 'Save']) {
    const shown = await chip(page);
    const label = await says(page, word);
    const got = await give(page, word);
    ok(`${name}: ${word} gives a ${want[word]}`, got === want[word], got);
    ok(`${name}: ${word} says what it gives`, label === (want[word] === shown ? '' : want[word]), `chip ${shown}, label "${label}"`);
  }
  await ctx.close();
}

/* a Reel stays a Reel */
if (!process.env.TAP) {
  const { ctx, page } = await sheet('cr-offer');
  await page.locator('.shd-mode button', { hasText: 'Photo' }).click();
  ok('after Photo: the Reel button names no other kind', (await says(page, 'Reel')) === '');
  ok('after Photo: Reel still gives a video', (await give(page, 'Reel')) === 'video');
  await ctx.close();
}

ok('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(`${n - fails}/${n}`);
process.exit(fails ? 1 : 0);
