#!/usr/bin/env node
/*
 * Taps in the editor's Words tool land where the finger went, against a built site (npm run build && npm run preview).
 *   - after slides were added, a slide chip stays on its slide (words were measured on the default strip and pulled the chip back)
 *   - a tap on words drawn on the picture opens the box of those words, also where a big title's box covers a small line, and
 *     where two slides hold the same words
 * Where the words are comes from what the preview canvas really draws, not from the editor's own hit-test.
 *
 *   node qa/editor-taps.mjs      (env URL, default http://localhost:4173; TPL="Photo dump,Trip" card names; PHOTOS=n to pick n photos; JOBS=n)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const names = (process.env.TPL || 'Photo dump,Birthday').split(',');
const nPhotos = +(process.env.PHOTOS || 0);
const dir = path.resolve(import.meta.dirname, '../public/samples/full');
const photos = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort().slice(0, nPhotos).map((f) => path.join(dir, f));
let bad = 0;
let n = 0;
const browser = await chromium.launch({ args: ['--no-sandbox'] });

async function run(name) {
  const log = [];
  const check = (what, ok, extra = '') => {
    n++;
    if (!ok) bad++;
    log.push(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${what}${extra ? ' (' + extra + ')' : ''}`);
  };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  try {
    await ctx.addInitScript(() => {
      // The words of the preview's latest frame, each with its place on the canvas (0..1).
      window.drawn = [];
      const P = CanvasRenderingContext2D.prototype;
      const { clearRect, fillText } = P;
      const live = (c) => c.canvas.isConnected && !!c.canvas.closest?.('.v2 .preview-canvas') && !c.canvas.classList.contains('ghost');
      P.clearRect = function (...a) {
        if (live(this)) window.drawn = [];
        return clearRect.apply(this, a);
      };
      P.fillText = function (s, x, y, ...r) {
        if (live(this)) {
          const m = this.getTransform();
          const w = this.measureText(s).width;
          const cx = this.textAlign === 'center' ? x : x + (/right|end/.test(this.textAlign) ? -w / 2 : w / 2);
          const cy = y - parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.3;
          window.drawn.push({ s, x: (m.a * cx + m.c * cy + m.e) / this.canvas.width, y: (m.b * cx + m.d * cy + m.f) / this.canvas.height });
        }
        return fillText.call(this, s, x, y, ...r);
      };
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check('no page error', false, String(e)));
    await page.goto(url);
    await page.evaluate(() => (localStorage.setItem('postique.lang', 'en'), localStorage.setItem('postique.homeSide', 'personal'), localStorage.setItem('postique.guide.skip', '1')));
    await page.reload();
    await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await page.waitForTimeout(900);
    const chip = page.locator('.a-row .nums .pchip');
    const before = await chip.count();
    if (photos.length) {
      await page.locator('input[type=file][multiple]').first().setInputFiles(photos);
      await page.waitForTimeout(1500 + photos.length * 200);
    }
    const add = page.locator('.a-row .pchip.add:not(.rm)');
    if (await add.count()) for (let i = 0; i < 3 && (await add.getAttribute('aria-disabled')) !== 'true'; i++) await add.click().then(() => page.waitForTimeout(400));
    const slides = await chip.count();
    if (await add.count()) check('slides were added', slides > before, `${before} to ${slides}`);
    await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
    await page.waitForTimeout(700);
    // A slide's heading comes before its boxes.
    const fields = () =>
      page.$$eval('.v2 [data-slide], .v2 [data-key]', (els) => {
        let slide = 0;
        return els.flatMap((e) => (e.dataset.key ? [{ key: e.dataset.key, val: e.value ?? '', slide }] : ((slide = +e.dataset.slide), [])));
      });
    // Two slides with the same words: the last body slide says what the first one does.
    const bodies = (await fields()).filter((f) => /^b\d+\./.test(f.key) && f.val.trim());
    const twin = bodies.filter((f) => f.key.split('.')[1] === bodies[0].key.split('.')[1]).at(-1);
    if (twin && twin.key !== bodies[0].key) {
      await page.locator(`.v2 [data-key="${twin.key}"]`).fill(bodies[0].val);
      await page.waitForTimeout(1500);
    }
    const list = await fields();
    const on = () => page.$$eval('.a-row .nums .pchip', (els) => els.findIndex((e) => e.classList.contains('on')));
    const stray = [];
    const wrong = [];
    const unseen = [];
    let hit = 0;
    for (let i = 0; i < Math.max(1, slides); i++) {
      const go = async (ms) => {
        await page.evaluate(() => document.activeElement?.blur());
        if (slides) await chip.nth(i).click();
        await page.waitForTimeout(ms);
      };
      await go(1100);
      if (slides && (await on()) !== i) stray.push(`${i + 1} went to ${(await on()) + 1}`);
      for (const f of list.filter((x) => x.slide === i && x.val.trim())) {
        await go(500);
        const at = await page.evaluate(async (val) => {
          const norm = (x) => x.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();
          const v = norm(val);
          const c = document.querySelector('.v2 .preview-canvas canvas');
          for (let k = 0; k < 12; k++) {
            const r = c.getBoundingClientRect();
            const see = window.drawn.map((d) => ({ s: norm(d.s), x: r.left + d.x * r.width, y: r.top + d.y * r.height })).filter((d) => d.s && document.elementFromPoint(d.x, d.y)?.closest('.preview-canvas'));
            const t = see.find((d) => d.s === v) ?? see.filter((d) => d.s.length > 2 && v.includes(d.s)).sort((a, b) => b.s.length - a.s.length)[0];
            if (t) return t;
            await new Promise((s) => setTimeout(s, 100));
          }
          return null;
        }, f.val);
        // Words that two boxes of one slide share could be either's (without slide headings every box counts as slide 1).
        const shared = at && list.some((o) => o.key !== f.key && o.slide === i && o.val.toLowerCase().replace(/\s+/g, ' ').includes(at.s));
        if (!at || shared) {
          unseen.push(f.key);
          continue;
        }
        await page.touchscreen.tap(at.x, at.y);
        await page.waitForTimeout(450);
        const got = await page.evaluate(() => document.activeElement?.dataset?.key ?? 'nothing');
        if (got === f.key) hit++;
        else wrong.push(`${f.key} "${at.s}" opened ${got}`);
      }
    }
    if (slides) check(`every chip stays on its slide, ${slides} slides`, !stray.length, stray.join(', '));
    check(`a tap on the words opens their box, ${hit + wrong.length} tapped`, hit > 0 && !wrong.length, wrong.join(', '));
    if (unseen.length) log.push(`note ${name}: not on the picture, or shared with another box, so not tapped: ${unseen.join(', ')}`);
  } catch (e) {
    check('finished', false, String(e).split('\n')[0]);
  }
  await ctx.close();
  console.log(log.join('\n'));
}
await Promise.all(Array.from({ length: +(process.env.JOBS || 3) }, async () => {
  while (names.length) await run(names.shift().trim());
}));
await browser.close();
console.log(`\n${n - bad} of ${n} checks passed`);
process.exit(bad ? 1 : 0);
