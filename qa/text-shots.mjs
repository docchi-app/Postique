#!/usr/bin/env node
/*
 * Text editing without zoom: before/after shots at 390x844 @2x with the keyboard up (a single post, a carousel jumping to slide 3, a Hindi field) and 360x640 (small card: the line n of m · Fits/Shrinking readout).
 *   ONLY=after re-shoots just the after set.
 *   URL_BEFORE=http://localhost:4174 URL_AFTER=http://localhost:4173 node qa/text-shots.mjs [OUT]   (both need a built site)
 * The soft keyboard is simulated the way Chrome does it: the viewport shrinks to 844 - 344 and a keyboard-grey band is added under the shot.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const OUT = process.argv[2] || 'qa-shots/text-no-zoom';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const SCENES = [
  { name: 'single', lang: 'en', card: 8, field: 0 },
  { name: 'carousel-slide3', lang: 'en', card: 0, field: 4, slide3: true },
  { name: 'hindi', lang: 'hi', card: 8, field: 0, type: 'नमस्ते दोस्तों' },
  // the smallest phone: the card is small, so the words input carries the fit info (line n of m, Fits / Shrinking)
  { name: 'phone360-single', lang: 'en', card: 8, field: 0, w: 360, h: 640, kb: 290, type: 'the group chat, irl' },
  { name: 'phone360-shrinking', lang: 'en', card: 0, field: 0, w: 360, h: 640, kb: 290, type: 'Four seasons of the long monsoon trip' },
  { name: 'phone360-hindi', lang: 'hi', card: 8, field: 0, w: 360, h: 640, kb: 290, type: 'नमस्ते दोस्तों आज कैसे हैं आप सब' },
];
for (const [tag, url] of [['before', process.env.URL_BEFORE || 'http://localhost:4174'], ['after', process.env.URL_AFTER || 'http://localhost:4173']].filter(([t]) => !process.env.ONLY || process.env.ONLY === t)) {
  for (const sc of SCENES) {
    const ctx = await browser.newContext({ viewport: { width: sc.w ?? 390, height: sc.h ?? 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(url);
    await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), sc.lang);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(900);
    const c = typeof sc.card === 'number' ? page.locator('.grid .card').nth(sc.card) : page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: sc.card }) }).first();
    await c.scrollIntoViewIfNeeded();
    await c.click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await page.waitForTimeout(1500);
    await page.click('.v2-tool:nth-child(2)');
    await page.waitForTimeout(800);
    const inputs = page.locator('.a-sheet input, .a-sheet textarea');
    const n = await inputs.count();
    let f = inputs.nth(Math.min(sc.field, n - 1));
    if (sc.slide3) {
      // the first field whose words sit on slide 3: focusing it scrolls the strip there
      for (let i = 0; i < n; i++) {
        await inputs.nth(i).focus();
        await page.waitForTimeout(500);
        if (await page.evaluate(() => document.querySelector('.v2-prev')?.dataset.slide === '2')) {
          f = inputs.nth(i);
          break;
        }
      }
      if (!(await page.evaluate(() => document.querySelector('.v2-prev')?.dataset.slide === '2'))) {
        // a build whose fields do not move the strip (before the change): the person swipes to slide 3 and edits words there
        await page.locator('.v2-pager .nums > *').nth(2).tap();
        f = inputs.nth(10);
      }
      await page.waitForTimeout(900);
      await page.evaluate(() => document.activeElement.blur());
      await page.waitForTimeout(300);
    }
    await f.focus();
    const KB = sc.kb ?? 344;
    await page.setViewportSize({ width: sc.w ?? 390, height: (sc.h ?? 844) - KB });
    await page.waitForTimeout(1600);
    if (sc.type) {
      await f.fill('');
      await page.keyboard.type(sc.type);
      await page.waitForTimeout(900);
    }
    const png = `${OUT}/${sc.name}-${tag}.png`;
    await page.screenshot({ path: png });
    // add the keyboard band so the shot is 390x844 like the phone
    execFileSync('python3', ['-c', `from PIL import Image,ImageDraw;im=Image.open("${png}");w,h=im.size;o=Image.new("RGB",(w,h+${KB}*2),(28,28,30));o.paste(im,(0,0));d=ImageDraw.Draw(o);d.rounded_rectangle((16,h+24,w-16,h+${KB}*2-24),24,outline=(70,70,74),width=3);o.convert("RGB").save("${png.replace('.png', '.jpg')}",quality=80)`]);
    fs.rmSync(png);
    await ctx.close();
    console.log('shot', tag, sc.name);
  }
}
await browser.close();
