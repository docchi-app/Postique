import { launch, openCreator } from './open.mjs';
const b = await launch();
for (const [w, h, lang] of [[360, 640, 'hi'], [360, 640, 'en'], [390, 844, 'en']]) {
  const { page } = await openCreator(b, { w, h, lang, job: 'cr-newin', fmt: 'status916' });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2', { timeout: 10000 });
  await page.waitForTimeout(1200);
  await page.locator('.v2-tool').nth(2).tap();
  await page.waitForTimeout(900);
  for (let s = 0; s < 4; s++) {
    await page.locator('.a-sheet > .a-scroll .hrow.subs .chip').nth(s).tap();
    await page.waitForTimeout(300);
    console.log(w, h, lang, s, await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(); const sh = R(document.querySelector('.a-sheet')); const bar = R(document.querySelector('.v2-bar')); const sc = document.querySelector('.a-sheet > .a-scroll'); const els = [...sc.querySelectorAll('button')].filter((e) => R(e).width); return { sheetH: Math.round(sh.height), top: Math.round(sh.top), bar: Math.round(bar.top), lastBottom: Math.round(Math.max(...els.map((e) => R(e).bottom))), firstTop: Math.round(Math.min(...els.map((e) => R(e).top))), fit: getComputedStyle(document.querySelector('.a-sheet')).getPropertyValue('--a-fit') }; }));
  }
}
await b.close();
