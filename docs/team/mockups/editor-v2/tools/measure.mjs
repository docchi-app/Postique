import { launch, openTemplate, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + '/full/' + f);
const res = {};
for (const [vw, vh] of [[390, 844], [360, 640]]) {
  for (const dir of ['0', 'a', 'b', 'c']) {
    const { browser, page } = await launch({ viewport: { width: vw, height: vh } });
    await openTemplate(page, dir, 'Photo dump story');
    await page.setInputFiles('input[type=file][multiple]', files);
    await page.waitForTimeout(1500);
    const m = async () => page.evaluate(() => { const r = document.querySelector('.preview .live').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
    const key = `${vw}x${vh} ${dir}`;
    res[key] = { photos: await m() };
    if (dir !== '0') {
      await page.locator('.v2-tool', { hasText: /^Look/ }).click(); await page.waitForTimeout(700);
      res[key].look = await m();
      await page.locator('.v2-tool', { hasText: /^Look/ }).click(); await page.waitForTimeout(700);
      res[key].closed = await m();
      await page.locator('.v2-tool', { hasText: /^Words/ }).click(); await page.waitForTimeout(500);
      await page.locator('.field input, .field textarea').first().focus();
      await page.setViewportSize({ width: vw, height: vh - (vw === 360 ? 240 : 300) }); await page.waitForTimeout(900);
      res[key].kb = await m();
    } else {
      // today: is the preview still visible after scrolling to the Colour tab?
      await page.getByRole('tab', { name: /^Text$/ }).click(); await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollTo(0, 400)); await page.waitForTimeout(300);
      res[key].scrolled = await m();
    }
    await browser.close();
  }
}
for (const [k, v] of Object.entries(res)) console.log(k, JSON.stringify(v));
