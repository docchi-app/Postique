// Words states (screens 27-32): list at half + full, keyboard up. node qa/b1/words.mjs OUT
import '../shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator } from './open.mjs';
const OUT = process.argv[2] || 'qa-shots/b1-r2/words';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo', wa: { number: '94150 67890', app: 'wa' } };
const ENKIT = { name: 'Gulmohar Bakes', lang: 'hinglish', kind: 'food', signature: 'scallop', wa: { number: '98765 43210', app: 'wa' } };
const TEXT = { en: ['Dark Chocolate Truffle Cake', 'Eggless Dark Chocolate Truffle Cake'], hi: ['राजस्थानी दुल्हन मेहंदी', 'राजस्थानी दुल्हन मेहंदी, हाथ और पैर दोनों'] };
const b = await launch();
for (const [w, h] of [[390, 844], [360, 640]]) for (const lang of ['en', 'hi']) {
  const { ctx, page } = await openCreator(b, { w, h, lang, job: 'cr-newin', fmt: 'feed45', kit: lang === 'hi' ? HIKIT : ENKIT });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2', { timeout: 10000 });
  await sleep(1000);
  await page.locator('.v2-tool').nth(1).tap();
  await sleep(800);
  const tag = `${w}x${h}-${lang}`;
  await page.screenshot({ path: `${OUT}/${tag}-list-half-empty.jpg`, type: 'jpeg', quality: 78 });
  // type a name, then the full list
  const name = page.locator('.a-sheet > .a-scroll .field').nth(1).locator('input, textarea');
  await name.fill(TEXT[lang][0]);
  await page.locator('.a-head .a-exp:not(.a-q)').first().tap();
  await sleep(900);
  await page.screenshot({ path: `${OUT}/${tag}-list-full.jpg`, type: 'jpeg', quality: 78 });
  await page.locator('.a-head .a-exp:not(.a-q)').first().tap();
  await sleep(600);
  await name.tap();
  await name.fill(TEXT[lang][1]);
  await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
  await sleep(900);
  await page.screenshot({ path: `${OUT}/${tag}-kb.jpg`, type: 'jpeg', quality: 78 });
  await ctx.close();
}
await b.close();
