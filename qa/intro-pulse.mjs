/* First open of the editor: the dashed pulse shows on the photos, not only on the words. Needs a vite dev server (URL). */
import { openPage } from './creator-lib.mjs';
const { browser, page, errors } = await openPage();
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(process.env.URL || 'http://127.0.0.1:5173');
await page.locator('.grid .card').first().click();
const ok = await page.waitForSelector('.v2-intro.photo', { timeout: 8000 }).then(() => true, () => false);
if (ok && process.env.SHOT) await page.waitForTimeout(500), await page.screenshot({ path: process.env.SHOT });
await browser.close();
console.log((ok ? 'ok  ' : 'FAIL') + ' photo pulse shows on first open');
process.exit(ok && !errors.length ? 0 : 1);
