#!/usr/bin/env node
/*
 * Owner shots of the Reel controls (music R1 W2), for the UI polish check (qa.md): 390x844 and 360x800 at 2x, dark, English and Hindi.
 *   - Flash-cut reel, Look > Reel at the half detent with Short and with Long selected; the Transitions row at its start and its end;
 *     each of the 8 transitions selected; the full detent with the hint line; the Save sheet showing the new length;
 *   - the same row with reduced motion (every tile a still at its peak frame);
 *   - the Announcement (countdown) editor; a template without a beat plan (its Look panel is unchanged).
 *   node qa/reels-shots.mjs OUT      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { anyway } from './anyway.mjs';
// drafts-lib reads URL when it loads, so the default is set first.
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos } = await import('./drafts-lib.mjs');
const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node qa/reels-shots.mjs OUT');
fs.mkdirSync(OUT, { recursive: true });
const TRS = ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];
let n = 0;
for (const [w, h] of [[390, 844], [360, 800]]) {
  for (const lang of ['en', 'hi']) {
    const name = (s) => `${OUT}/${w}x${h}-${lang}-${s}.png`;
    const tag = (s) => (n++, name(s));
    // Flash-cut reel.
    let L = await launch({ w, h, dpr: 2, lang });
    let page = L.page;
    await home(page);
    await openCard(page, lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
    await addPhotos(page, 5);
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: tag('flashcut-look-half-short') });
    await page.locator('.rl-tiles').evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await page.waitForTimeout(300);
    await page.screenshot({ path: tag('flashcut-transitions-end') });
    await page.locator('.rl-tiles').evaluate((el) => (el.scrollLeft = 0));
    await page.locator('.rl-split button').nth(1).tap();
    await page.waitForTimeout(900);
    await page.screenshot({ path: tag('flashcut-look-half-long') });
    for (const [i, tr] of TRS.entries()) {
      const tile = page.locator('.rl-tile').nth(i);
      await tile.scrollIntoViewIfNeeded();
      await tile.tap();
      await page.waitForTimeout(700);
      await page.screenshot({ path: tag(`flashcut-transition-${i + 1}-${tr}`) });
    }
    await page.locator('.rl-tile').nth(0).tap();
    await page.locator('.rl-tiles').evaluate((el) => (el.scrollLeft = 0));
    await page.locator('.a-sheet .a-head').first().tap().catch(() => undefined);
    await page.waitForTimeout(900);
    await page.screenshot({ path: tag('flashcut-look-full-long') });
    await page.getByRole('button', { name: lang === 'hi' ? 'प्रीव्यू' : 'Preview' }).first().tap();
    await page.waitForSelector('.pv');
    await page.waitForTimeout(900);
    await page.screenshot({ path: tag('flashcut-preview') });
    await page.locator('.pv-actions .primary').tap();
    await anyway(page);
    await page.waitForSelector('.sheet .result video', { timeout: 120000 }); // the sheet starts by itself
    await page.waitForTimeout(700);
    await page.screenshot({ path: tag('flashcut-save-sheet-long') });
    await L.close();
    // The same row with reduced motion: every tile is a still at its effect's peak frame, so one shot shows all eight effects.
    L = await launch({ w, h, dpr: 2, lang, reduce: true });
    page = L.page;
    await home(page);
    await openCard(page, lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
    await addPhotos(page, 5);
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: tag('flashcut-look-half-peak') });
    await page.locator('.rl-tiles').evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await page.waitForTimeout(300);
    await page.screenshot({ path: tag('flashcut-transitions-end-peak') });
    await L.close();
    // Announcement (countdown).
    L = await launch({ w, h, dpr: 2, lang });
    page = L.page;
    await home(page);
    await page.locator('.split button').nth(1).tap();
    await page.waitForTimeout(700);
    await openCard(page, lang === 'hi' ? 'ऐलान' : 'Announcement');
    await addPhotos(page, 1);
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: tag('countdown-look-half') });
    await L.close();
    // A template without a beat plan.
    L = await launch({ w, h, dpr: 2, lang });
    page = L.page;
    await home(page);
    await openCard(page, 0);
    await addPhotos(page, 4);
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: tag('nonbeat-look-half') });
    await L.close();
  }
}
console.log(`${n} shots in ${OUT}`);
