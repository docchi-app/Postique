#!/usr/bin/env node
/*
 * Editor v2 fit audit (AC9): for 390x844, 360x640 and 412x915, English and Hindi, a story and a carousel template, every tool at half and full:
 *   - interactive elements smaller than 44 px (width or height) that are on screen
 *   - labels clipped (text wider than its box, ellipsis excluded on the title)
 *   - horizontal page scroll
 *   node qa/editor-audit.mjs      (env URL, default http://localhost:4173; needs a built site)
 */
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
const SAMPLES = new URL('../public/samples/full/', import.meta.url).pathname;
const files = fs.readdirSync(SAMPLES).filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + f);
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let bad = 0;
const errors = [];
const probe = () =>
  page_eval();
let page;
const page_eval = () =>
  page.evaluate(() => {
    const vis = (e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') return false;
      if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) return false;
      const sc = e.closest('.a-scroll, .hrow, .strip, .nums');
      if (sc && sc !== e) {
        const pr = sc.getBoundingClientRect();
        if (r.bottom <= pr.top + 1 || r.top >= pr.bottom - 1 || r.right <= pr.left + 1 || r.left >= pr.right - 1) return false;
      }
      return true;
    };
    const name = (e) => (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ').slice(0, 2).join('.') : e.tagName) + '[' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + ']';
    const small = [...document.querySelectorAll('.editor.v2 button, .editor.v2 input, .editor.v2 textarea, .editor.v2 [role=tab]')].filter((e) => vis(e) && !e.closest('.h-panel[style*="display: none"]') && (e.getBoundingClientRect().width < 43.5 || e.getBoundingClientRect().height < 43.5) && !e.matches('.pchip.add[disabled]')).map(name);
    const clipped = [...document.querySelectorAll('.editor.v2 .lbl, .editor.v2 .chip, .editor.v2 .fmt-b, .editor.v2 .fmt-l, .editor.v2 .a-title, .editor.v2 .v2-preview, .editor.v2 .a-all, .editor.v2 .h-add span, .editor.v2 .seg button, .editor.v2 .tchip span')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').map((e) => name(e) + ' ' + (e.textContent || '').trim().slice(0, 18));
    return { small, clipped, hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
  });
for (const [w, h] of [[390, 844], [360, 640], [412, 915]]) {
  for (const lang of ['en', 'hi']) {
    for (const idx of [8, 0]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
      await page.goto(url);
      await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
      await page.reload();
      await page.waitForSelector('.grid .card');
      await page.waitForTimeout(900);
      await page.locator('.grid .card').nth(idx).click();
      await page.waitForSelector('.editor.v2 .a-sheet');
      await page.waitForTimeout(1500);
      await page.setInputFiles('input[type=file][multiple]', files);
      await page.waitForTimeout(2500);
      const found = new Set();
      const note = async (tag) => {
        const r = await probe();
        r.small.forEach((x) => found.add(`${tag}: small ${x}`));
        r.clipped.forEach((x) => found.add(`${tag}: clipped ${x}`));
        if (r.hscroll) found.add(`${tag}: horizontal page scroll`);
      };
      for (const [i, t] of ['Photos', 'Words', 'Look', 'Colour', 'Type'].entries()) {
        if (i > 0) await page.locator('.v2-tool').nth(i).tap();
        await page.waitForTimeout(700);
        await note(`${t} half`);
        const exp = page.locator('.a-head .a-exp:not(.a-q)');
        if (await exp.count()) {
          await exp.tap();
          await page.waitForTimeout(900);
          await note(`${t} full`);
          await exp.tap();
          await page.waitForTimeout(600);
        }
      }
      const tag = `${w}x${h} ${lang} ${idx === 8 ? 'story' : 'carousel'}`;
      console.log(`${found.size ? 'FAIL' : 'ok  '} ${tag}${found.size ? '\n   ' + [...found].join('\n   ') : ''}`);
      if (found.size) bad++;
      await ctx.close();
    }
  }
}
console.log(`${errors.length ? 'FAIL' : 'ok  '} console errors: ${errors.length}${errors[0] ? ' ' + errors[0].slice(0, 100) : ''}`);
if (errors.length) bad++;
await browser.close();
process.exit(bad ? 1 : 0);
