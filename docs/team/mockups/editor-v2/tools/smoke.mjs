import { launch } from './lib.mjs';
for (const dir of ['b', 'c', 'a']) {
  const { browser, page } = await launch({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:4173/#mock=1&dir=${dir}&tpl=dump`); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
  await page.locator('.h-add').click(); await page.waitForTimeout(2200);
  await page.locator('.v2-tool', { hasText: /^Words/ }).click(); await page.waitForTimeout(500);
  await page.locator('.field input').first().focus(); await page.waitForTimeout(800); await page.locator('.mk-top button').click().catch(() => {}); await page.waitForTimeout(400);
  await page.locator('.v2-tool', { hasText: /^Look/ }).click(); await page.waitForTimeout(500);
  const ticks = await page.evaluate(() => [...document.querySelectorAll('.v2-prog i')].map((i) => (i.classList.contains('on') ? 1 : 0)).join(''));
  console.log(dir, 'ok, pips', ticks);
  await browser.close();
}
