// New in: 4 slides with no WhatsApp number in the kit, 5 with one.
import { launch, openCreator } from './open.mjs';
const b = await launch();
for (const kit of [undefined, { wa: { number: '98765 43210', app: 'wa' } }]) {
  const { page } = await openCreator(b, { w: 390, h: 844, job: 'cr-newin', fmt: 'feed45', kit });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2', { timeout: 10000 });
  await page.waitForTimeout(1200);
  console.log(kit ? 'with number' : 'no number', '→ slide chips:', await page.locator('.v2-stage button.round, .a-chips button, [class*=chips] button').count(), await page.evaluate(() => [...document.querySelectorAll('button')].filter((e) => /^[1-9]$/.test(e.textContent.trim())).length));
}
await b.close();
