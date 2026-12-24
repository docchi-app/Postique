#!/usr/bin/env node
/* R1 fix-2 S3.1-3.3 shots: Items / Words / Look at half + full, both sizes, EN + HI. node qa/r1f2-panels-shots.mjs OUT */
import './shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator } from './b1/open.mjs';
const OUT = process.argv[2] || 'qa-shots/r1f2-panels';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };
const b = await launch();
for (const [w, h] of [[360, 640], [390, 844]]) for (const lang of ['en', 'hi']) for (const [job, fmt] of [['cr-restock', 'status916'], ['cr-newin', 'feed45']]) {
  const { ctx, page } = await openCreator(b, { w, h, lang, job, fmt, kit: lang === 'hi' ? HIKIT : undefined });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2 .v2-bar');
  await sleep(1200);
  const tag = `${w}x${h}-${lang}-${job}`;
  const n = await page.locator('.v2-tool').count();
  for (let t = 0; t < n; t++) {
    if (!(await page.locator('.v2-tool').nth(t).evaluate((e) => e.classList.contains('on')))) await page.locator('.v2-tool').nth(t).tap();
    await sleep(600);
    for (const det of ['half', 'full']) {
      const cur = await page.evaluate(() => (/full/.test(document.querySelector('.a-sheet')?.className ?? '') ? 'full' : 'half'));
      if (cur !== det) { await page.locator('.a-head .a-exp:not(.a-q)').first().tap().catch(() => {}); await sleep(800); }
      await page.screenshot({ path: `${OUT}/${tag}-t${t}-${det}.jpg`, type: 'jpeg', quality: 72 });
    }
  }
  await ctx.close();
}
await b.close();
