#!/usr/bin/env node
/* R1 fix-2 S3.4 shots: Personal story editor + Creator restock/newin, View pills, both sizes, EN + HI. node qa/r1f2-view-shots.mjs OUT */
import './shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator, url } from './b1/open.mjs';
const OUT = process.argv[2] || 'qa-shots/r1f2-view';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };
const b = await launch();
for (const [w, h] of [[360, 640], [390, 844]]) for (const lang of ['en', 'hi']) {
  const tag = `${w}x${h}-${lang}`;
  let ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  let page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.locator('.grid .card').nth(13).tap();
  await page.waitForSelector('.editor.v2 .v2-bar');
  await sleep(1200);
  await page.screenshot({ path: `${OUT}/${tag}-personal-plain.jpg`, type: 'jpeg', quality: 78 });
  await page.locator('.vp-b').nth(2).tap();
  await sleep(600);
  await page.screenshot({ path: `${OUT}/${tag}-personal-status.jpg`, type: 'jpeg', quality: 78 });
  await ctx.close();
  for (const [job, fmt] of [['cr-restock', 'status916'], ['cr-newin', 'feed45']]) {
    ({ ctx, page } = await openCreator(b, { w, h, lang, job, fmt, kit: lang === 'hi' ? HIKIT : undefined }));
    await page.locator('.dc-open').first().tap();
    await page.waitForSelector('.editor.v2 .v2-bar');
    await sleep(1200);
    await page.screenshot({ path: `${OUT}/${tag}-${job}-${fmt}.jpg`, type: 'jpeg', quality: 78 });
    const pills = await page.locator('.vp.cr .vp-b').count();
    if (pills > 1) {
      await page.locator('.vp.cr .vp-b').nth(fmt === 'feed45' ? 1 : 1).tap();
      await sleep(900);
      await page.screenshot({ path: `${OUT}/${tag}-${job}-switched.jpg`, type: 'jpeg', quality: 78 });
    }
    await ctx.close();
  }
}
await b.close();
