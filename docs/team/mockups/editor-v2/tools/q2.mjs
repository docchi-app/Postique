import { launch } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:4173';
const mk = async (W, H, tpl, lang) => { const c = await launch({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); await c.page.goto(`${URL}/#mock=1&dir=a&tpl=${tpl}&lang=${lang}`); await c.page.waitForSelector('.editor.v2'); await c.page.waitForTimeout(1500); return c; };
const snap = async (page, n, w = 900) => { await page.waitForTimeout(w); await page.screenshot({ path: `${OUT}/${n}.png` }); };
{ // keyboard 360x640
  const { browser, page } = await mk(360, 640, 'dump', 'en');
  await page.locator('.h-add').click(); await page.waitForTimeout(2200);
  await page.locator('.v2-tool', { hasText: /^Words/ }).click(); await page.waitForTimeout(600);
  await page.locator('.field input, .field textarea').first().focus(); await snap(page, 'kb1', 1400);
  await page.locator('.wnext').click(); await snap(page, 'kb2', 1400);
  await browser.close();
}
{ // carousel 390
  const { browser, page } = await mk(390, 844, 'w0-dump', 'en');
  await page.locator('.h-add').click(); await page.waitForTimeout(2500);
  await snap(page, 'car1', 600);
  await page.locator('.nums .pchip').nth(1).click(); await snap(page, 'car2', 800);
  await page.locator('.a-all').click(); await snap(page, 'car3-full', 800);
  await browser.close();
}
{ // hindi
  const { browser, page } = await mk(360, 640, 'dump', 'hi');
  await page.locator('.h-add').click(); await page.waitForTimeout(2200);
  await snap(page, 'hi1', 600);
  await page.locator('.v2-hbtn.q').click(); await snap(page, 'hi2-how', 600);
  await browser.close();
}
