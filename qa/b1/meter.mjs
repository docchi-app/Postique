// Words fit meter shots (screens 28-32): Fits / Smaller text / Too long, EN + HI, 390x844 and 360x640 with the keyboard up.
import '../shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator } from './open.mjs';
const OUT = process.argv[2] || 'qa-shots/b1/meter';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };
const CASES = [
  ['en', 'fits', 'Dark Chocolate Truffle Cake'],
  ['en', 'smaller', 'Eggless Dark Chocolate Truffle Cake'],
  ['en', 'long', 'Eggless Dark Chocolate Truffle Cake with Fresh Strawberries, Cream and a Handwritten Name Tag'],
  ['hi', 'fits', 'राजस्थानी दुल्हन मेहंदी'],
  ['hi', 'smaller', 'राजस्थानी दुल्हन मेहंदी, हाथ और पैर दोनों'],
  ['hi', 'long', 'राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर, पूरे हाथ और पैर में बारीक जाल, घर आकर भी लगाते हैं'],
];
const b = await launch();
const got = [];
for (const [w, h] of [[390, 844], [360, 640]]) for (const [lang, want, text] of CASES) {
  const { ctx, page } = await openCreator(b, { w, h, lang, job: 'cr-newin', fmt: 'feed45', kit: lang === 'hi' ? HIKIT : undefined });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2', { timeout: 10000 });
  await sleep(1000);
  await page.locator('.v2-tool').nth(1).tap();
  await sleep(600);
  const name = page.locator('.a-sheet .field').nth(1).locator('input, textarea');
  await name.tap();
  await name.fill(text);
  await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
  await sleep(900);
  const m = await page.evaluate(() => ({ t: document.querySelector('.wmeter')?.textContent, s: document.querySelector('.wmeter')?.dataset.state }));
  got.push({ w, lang, want, ...m });
  await page.screenshot({ path: `${OUT}/${w}-${lang}-${want}.jpg`, type: 'jpeg', quality: 75 });
  await ctx.close();
}
await b.close();
for (const g of got) console.log(g.w, g.lang, g.want, '→', g.s, JSON.stringify(g.t), g.s === g.want ? '' : 'MISMATCH');
