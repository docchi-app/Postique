#!/usr/bin/env node
/*
 * Editor v2 fit audit (AC9): for 390x844, 360x640 and 412x915, English and Hindi, a story and a carousel template, every tool at half and full:
 *   - interactive elements smaller than 44 px (width or height) that are on screen
 *   - labels clipped (text wider than its box, ellipsis excluded on the title)
 *   - horizontal page scroll
 *   node qa/editor-audit.mjs      (env URL, default http://localhost:4173; needs a built site)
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
const SAMPLES = new URL('../public/samples/full/', import.meta.url).pathname;
const files = fs.readdirSync(SAMPLES).filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + f);
/** A 120 px picture: too small for a big spot, so the amber "may look soft" mark shows on it. */
const TINY = Buffer.from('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', 'base64');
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
    // The hit area is the box, or its ::before/::after when that is a bigger positioned box (a small mark with an invisible 44 px pad).
    const hit = (e) => {
      const r = e.getBoundingClientRect();
      let w = r.width;
      let h = r.height;
      for (const ps of ['::before', '::after']) {
        const c = getComputedStyle(e, ps);
        if (c.content === 'none' || c.position !== 'absolute') continue;
        w = Math.max(w, parseFloat(c.width) || 0);
        h = Math.max(h, parseFloat(c.height) || 0);
      }
      return { w, h };
    };
    const small = [...document.querySelectorAll('.editor.v2 button, .editor.v2 input, .editor.v2 textarea, .editor.v2 [role=tab], .editor.v2 [role=button], .editor.v2 a, .editor.v2 .link, .editor.v2 .slot-soft')].filter((e) => vis(e) && !e.closest('.h-panel[style*="display: none"]') && ((b) => b.w < 43.5 || b.h < 43.5)(hit(e)) && !e.matches('.pchip.add[disabled]')).map(name);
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
      await page.setInputFiles('input[type=file][multiple]', [...files.map((f) => ({ name: f.split('/').pop(), mimeType: 'image/jpeg', buffer: fs.readFileSync(f) })), { name: 'tiny.jpg', mimeType: 'image/jpeg', buffer: TINY }]);
      await page.waitForTimeout(2500);
      const found = new Set();
      const note = async (tag) => {
        // Every part of the sheet body: scroll it down in steps, so what sits below the fold is measured too.
        for (let y = 0; y < 6; y++) {
          const more = await page.evaluate((k) => {
            const sc = document.querySelector('.a-scroll');
            if (!sc) return false;
            sc.scrollTop = k * Math.max(80, sc.clientHeight - 40);
            return sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2;
          }, y);
          const r = await probe();
          r.small.forEach((x) => found.add(`${tag}: small ${x}`));
          r.clipped.forEach((x) => found.add(`${tag}: clipped ${x}`));
          if (r.hscroll) found.add(`${tag}: horizontal page scroll`);
          if (!more) break;
        }
        await page.evaluate(() => document.querySelector('.a-scroll') && (document.querySelector('.a-scroll').scrollTop = 0));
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
