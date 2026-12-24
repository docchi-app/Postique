#!/usr/bin/env node
/*
 * Editor v2 screenshots for the owner: phone 390 and 360 (en + hi, a story and a carousel, every tool at half), one 360 keyboard shot per language,
 * a carousel with spare photos and the Undo offer, the full-screen Preview (Plain / Story / Status / Reels) and the 1280 desktop.
 *   node qa/editor-shots.mjs [OUT]      (env URL, default http://localhost:4173; needs a built site; OUT default qa-shots/editor-v2)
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
const url = process.env.URL || 'http://localhost:4173';
const OUT = process.argv[2] || 'qa-shots/editor-v2';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const SAMPLES = new URL('../public/samples/full/', import.meta.url).pathname;
const names = fs.readdirSync(SAMPLES).filter((f) => f.endsWith('.jpg'));
const pics = (n) => Array.from({ length: n }, (_, i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(SAMPLES + names[i % names.length]) }));
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const TOOLS = ['photos', 'words', 'look', 'colour', 'type'];
const CARDS = { story: 8, carousel: 0 };

async function open(w, h, idx, lang, photos = 4) {
  const desk = w >= 900;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  const c = page.locator('.grid .card').nth(idx);
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet, .editor.v2');
  await page.waitForTimeout(1200);
  if (photos) {
    await page.setInputFiles('input[type=file][multiple]', pics(photos));
    await page.waitForTimeout(2500);
  }
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 72 });
const tap = (page, loc) => (loc.tap ? loc.tap() : loc.click());

for (const w of [390, 360]) {
  const h = w === 390 ? 844 : 640;
  for (const lang of ['en', 'hi']) {
    for (const [kind, idx] of Object.entries(CARDS)) {
      const { ctx, page } = await open(w, h, idx, lang);
      for (const [i, t] of TOOLS.entries()) {
        if (i > 0) await page.locator('.v2-tool').nth(i).tap();
        await page.waitForTimeout(900);
        await shot(page, `${w}-${lang}-${kind}-${t}-half`);
      }
      await ctx.close();
    }
  }
}
// keyboard mode at 360x640 (the visual viewport shrinks to what is left above a 290 px keyboard)
for (const lang of ['en', 'hi']) {
  const { ctx, page } = await open(360, 640, 8, lang);
  await page.locator('.v2-tool').nth(1).tap();
  await page.waitForTimeout(700);
  await page.locator('.a-sheet input, .a-sheet textarea').first().focus();
  await page.setViewportSize({ width: 360, height: 350 });
  await page.waitForTimeout(1200);
  await shot(page, `360-${lang}-story-keyboard`);
  await ctx.close();
}
// a carousel with spare photos and the Undo offer
for (const lang of ['en', 'hi']) {
  const { ctx, page } = await open(360, 640, 0, lang, 8);
  await page.locator('.a-row .nums .pchip').nth(1).tap();
  await page.waitForTimeout(600);
  await page.locator('.a-row .pchip.add.rm').tap();
  await page.waitForTimeout(700);
  await shot(page, `360-${lang}-carousel-spares-undo`);
  await ctx.close();
}
// full-screen Preview: Plain / Story / Status / Reels
for (const lang of ['en', 'hi']) {
  const { ctx, page } = await open(390, 844, 8, lang);
  await page.locator('.v2-preview').tap();
  await page.waitForSelector('.pv');
  await page.waitForTimeout(1500);
  const n = await page.locator('.pv-fmt .fmt-b').count();
  for (let i = 0; i < n; i++) {
    await page.locator('.pv-fmt .fmt-b').nth(i).tap();
    await page.waitForTimeout(1200);
    await shot(page, `390-${lang}-preview-${['plain', 'story', 'status', 'reels'][i] ?? i}`);
  }
  await ctx.close();
}
// desktop
for (const lang of ['en', 'hi']) {
  for (const [kind, idx] of Object.entries(CARDS)) {
    const { ctx, page } = await open(1280, 800, idx, lang);
    await page.waitForTimeout(600);
    await shot(page, `1280-${lang}-${kind}`);
    await ctx.close();
  }
}
await browser.close();
console.log(fs.readdirSync(OUT).length + ' shots in ' + OUT);
