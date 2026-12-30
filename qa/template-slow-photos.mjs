#!/usr/bin/env node
/*
 * Slow photos: open a page, Back while its full photos still load, open it again, Use. Every full photo asked for the second time must be fetched
 * again (or kept): if the count stays at the first round's, the editor is left on cartoon stand-ins. Also saves a picture to look at.
 *   URL=http://localhost:5199/ W=360 OUT=slow.png node qa/template-slow-photos.mjs
 */
import { launch, URL_ } from './drafts-lib.mjs';

const w = +(process.env.W || 360);
const { page, close } = await launch({ w, h: w < 400 ? 800 : 915 });
const names = [];
await page.route('**/samples/full/**', async (r) => {
  names.push(r.request().url().split('/').pop());
  await new Promise((x) => setTimeout(x, 3000));
  await r.continue().catch(() => 0);
});
const card = page.locator('.card[data-tid="d-everyone-stayed"]');
const open = async () => {
  await card.scrollIntoViewIfNeeded();
  await card.tap();
  await page.waitForTimeout(700);
};
await page.goto(URL_);
await card.waitFor();
await page.waitForTimeout(1000);
await open();
const first = names.length;
await page.goBack();
await page.waitForTimeout(600);
await open();
await page.locator('.tp-use').tap();
await page.waitForTimeout(6500);
if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
const ok = first > 0 && names.length > first;
console.log(`${ok ? 'ok  ' : 'FAIL'} full photos come again after a quick Back (${first} asked first, ${names.length} in all)`);
await close();
process.exit(ok ? 0 : 1);
