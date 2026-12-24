// Look sequence at full (screens 21-25): M → L → L + 2nd frame → + deep → Bold, one tap each, state kept. node qa/b1/lookseq.mjs OUT
import '../shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator } from './open.mjs';
const OUT = process.argv[2] || 'qa-shots/b1-r2/lookseq';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };
const b = await launch();
for (const [w, h] of [[390, 844], [360, 640]]) for (const lang of ['en', 'hi']) for (const [job, fmt] of [['cr-newin', 'status916'], ['cr-restock', 'status916']]) {
  const { ctx, page } = await openCreator(b, { w, h, lang, job, fmt, kit: lang === 'hi' ? HIKIT : undefined });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2', { timeout: 10000 });
  await sleep(1000);
  await page.locator('.v2-tool').nth(2).tap();
  await sleep(500);
  await page.locator('.a-head .a-exp:not(.a-q)').first().tap();
  await sleep(800);
  const tag = `${w}x${h}-${lang}-${job}`;
  const shot = (n) => page.screenshot({ path: `${OUT}/${tag}-${n}.jpg`, type: 'jpeg', quality: 76 });
  const row = (i) => page.locator('.cr-look .lk-row').nth(i).locator('button');
  await shot('1-M');
  await row(1).nth(2).tap(); await sleep(500); await shot('2-L');
  await row(2).nth(1).tap(); await sleep(500); await shot('3-L-frame');
  await row(3).nth(2).tap(); await sleep(500); await shot('4-deep');
  await row(0).nth(1).tap(); await sleep(500); await shot('5-bold');
  await ctx.close();
}
await b.close();
