// Pull-down at scrollTop 0 with real touch events (CDP): the sheet should go full -> half.
import { launch } from './lib.mjs';
const { browser, page } = await launch({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:4173/#mock=1&dir=a&tpl=dump'); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
await page.locator('.h-add').click(); await page.waitForTimeout(2200); await page.locator('.a-all').click(); await page.waitForTimeout(800);
const cdp = await page.context().newCDPSession(page);
const st = () => page.evaluate(() => document.querySelector('.a-sheet')?.className.split(' ')[1] ?? 'closed');
const b = await page.locator('.a-scroll').boundingBox(); const x = b.x + 200, y0 = b.y + 30;
const t = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
console.log('before', await st());
await t('touchStart', y0); for (let i = 1; i <= 10; i++) { await t('touchMove', y0 + i * 12); await page.waitForTimeout(20); } await t('touchEnd'); await page.waitForTimeout(900);
console.log('after 120 px pull on the body:', await st());
await browser.close();
