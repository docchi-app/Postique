import { launch } from './lib.mjs';
const URL = 'http://127.0.0.1:4173'; const OUT = process.argv[2];
const mk = async (lang) => { const c = await launch({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 }); await c.page.goto(`${URL}/#mock=1&dir=a&tpl=dump&lang=${lang}`); await c.page.waitForSelector('.editor.v2'); await c.page.waitForTimeout(1200); await c.page.locator('.h-add').click(); await c.page.waitForTimeout(2000); return c; };
for (const lang of ['hi', 'en']) {
  const { browser, page } = await mk(lang);
  const tools = page.locator('.v2-tool');
  await tools.nth(2).click(); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/${lang}-look.png` });
  await page.locator('.subs .chip').nth(1).click(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${lang}-filter.png` });
  await tools.nth(3).click(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${lang}-colour.png` });
  await tools.nth(4).click(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${lang}-type.png` });
  await browser.close();
}
