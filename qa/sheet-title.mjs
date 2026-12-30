#!/usr/bin/env node
/*
 * Photo sheet header at 320, 360 and 390 (leftovers B1): the whole title, and every button 44 px or more.
 * Against the dev server: URL=http://localhost:5199 node qa/sheet-title.mjs   (OUT=<dir outside the repo> writes shots)
 */
import { addPhotos, launch, makeChecker, openCard, photos, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const measure = (page) =>
  page.evaluate(() => {
    const head = document.querySelector('.a-head');
    const t = head.querySelector('.a-title');
    const cut = [t, ...t.children].filter((e) => e.scrollWidth > e.clientWidth).map((e) => `${e.textContent}: ${e.clientWidth}/${e.scrollWidth}`);
    const buttons = [...head.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    return {
      title: t.textContent,
      cut,
      n: buttons.length,
      small: buttons.filter((r) => r.width < 43.9 || r.height < 43.9).map((r) => `${r.width}x${r.height}`),
      out: buttons.filter((r) => r.right > innerWidth + 0.5 || r.left < -0.5).length,
    };
  });

for (const w of process.env.ONLY === 'start' ? [] : [320, 360, 390])
  for (const lang of ['en', 'hi'])
    for (const kind of ['story', 'carousel']) {
      const { page, errors, close } = await launch({ w, h: w === 390 ? 844 : 640, lang, dpr: process.env.OUT ? 2 : 1 });
      const tag = `${w} ${lang} ${kind}`;
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      // the first Personal card of each kind: a carousel's says how many slides it has
      const n = await page.evaluate((kind) => {
        localStorage.setItem('postique.homeSide', 'personal');
        return [...document.querySelectorAll('.grid .card')].findIndex((c) => /carousel|कैरोसेल|slides|स्लाइड/i.test(c.textContent) === (kind === 'carousel'));
      }, kind);
      await openCard(page, n);
      await addPhotos(page, 5);
      await page.waitForTimeout(1200);
      const tool = page.locator('.v2-bar .v2-tool').first();
      if (!(await page.locator('.v2-tool.on').count()) || !(await tool.evaluate((e) => e.classList.contains('on')))) await tool.click();
      await page.waitForTimeout(900);
      await page.waitForFunction(() => !document.querySelector('.a-title.status'), null, { timeout: 12000 }).catch(() => {});
      let m = await measure(page);
      check(`${tag}: the whole title`, m.cut.length === 0, `${m.title} | ${m.cut.join(' ; ')}`);
      check(`${tag}: ${m.n} buttons, each 44 px or more and on screen`, m.n >= 2 && !m.small.length && !m.out, m.small.join(' '));
      if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/title-${w}-${lang}-${kind}.png` });
      // with the "N photos" line (more photos than the post holds), then with Undo showing
      await addPhotos(page, 16, 5);
      await page.waitForTimeout(1500);
      await page.waitForFunction(() => !document.querySelector('.a-title.status') && !document.querySelector('.a-undo'), null, { timeout: 15000 }).catch(() => {});
      m = await measure(page);
      check(`${tag}, spare photos: the whole title and its small line`, m.cut.length === 0 && !m.small.length && !m.out, `${m.title} | ${m.cut.join(' ; ')} ${m.small.join(' ')}`);
      if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/title-${w}-${lang}-${kind}-spare.png` });
      // choose a photo and remove it: Undo takes its place in the header. Not a spare one (they come first, and a tap on one places it).
      await page.locator('.a-sheet .h-thumb:not(.spare):visible').first().click();
      await page.locator('.a-sheet .chip.danger:visible').first().click();
      await page.waitForSelector('.a-undo', { timeout: 8000 });
      await page.waitForFunction(() => !document.querySelector('.a-title.status'), null, { timeout: 8000 }).catch(() => {});
      m = await measure(page);
      check(`${tag}, with Undo: the whole title, buttons 44 px`, m.cut.length === 0 && !m.small.length && !m.out, `${m.title} | ${m.cut.join(' ; ')}`);
      check(`${tag}: no page errors`, errors.length === 0, errors.join(' | '));
      await close();
    }
// "Start with your photos", more photos than the post holds: the title has a small line under it ("5 in, 11 spare")
for (const lang of ['en', 'hi']) {
  const { page, errors, close } = await launch({ w: 320, h: 640, lang, dpr: process.env.OUT ? 2 : 1 });
  await page.goto(URL_);
  await page.waitForSelector('.grid .card');
  await page.locator('input[data-start-photos]').first().setInputFiles(photos.slice(0, 5));
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.locator('.editor input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(5));
  await page.waitForTimeout(4000);
  const tool = page.locator('.v2-bar .v2-tool').first();
  if (!(await tool.evaluate((e) => e.classList.contains('on')))) await tool.click();
  await page.waitForFunction(() => document.querySelector('.a-title small') && !document.querySelector('.a-undo'), null, { timeout: 20000 }).catch(() => {});
  const m = await measure(page);
  const has = await page.locator('.a-title small').count();
  check(`320 ${lang} start with photos: the small line shows`, has === 1, m.title);
  check(`320 ${lang} start with photos: title and small line whole, buttons 44 px`, m.cut.length === 0 && !m.small.length && !m.out, `${m.title} | ${m.cut.join(' ; ')}`);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/title-320-${lang}-start.png` });
  check(`320 ${lang} start with photos: no page errors`, errors.length === 0, errors.join(' | '));
  await close();
}
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
