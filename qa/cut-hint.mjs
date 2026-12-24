#!/usr/bin/env node
/*
 * Creator, Items (Customer love): the hint about cutting a chat's name bar is seen without scrolling at half sheet, once,
 * and it is not used up before it is on screen.
 * Against the dev server: npx vite --port 5199 ; URL=http://localhost:5199 node qa/cut-hint.mjs [width]   (LANG_=hi, OUT=dir for a picture)
 */
import { launch, makeChecker, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 390);
const lang = process.env.LANG_ || 'en';
const { page, errors, close } = await launch({ w, h: w === 390 ? 844 : 640, lang });
const ok = (t, good, extra) => check(`${w} ${lang}: ${t}`, good, extra);
const pause = (ms = 900) => page.waitForTimeout(ms);

await page.goto(URL_);
await page.evaluate(() => { localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.homeSide', 'creator'); });
await page.reload();
await page.locator('[data-tid^="cr-love"]').first().click({ timeout: 15000 });
await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
// a short screenshot: square, so the automatic cut may leave its name bar
const b64 = await page.evaluate(() => {
  const c = Object.assign(document.createElement('canvas'), { width: 1000, height: 1000 });
  const g = c.getContext('2d');
  g.fillStyle = '#ece5dd'; g.fillRect(0, 0, 1000, 1000);
  g.fillStyle = '#075e54'; g.fillRect(0, 0, 1000, 160);
  g.fillStyle = '#111'; g.font = '46px sans-serif'; g.fillText('The sweets were so fresh', 60, 400);
  return c.toDataURL('image/jpeg').split(',')[1];
});
await page.locator('input[type=file][multiple]').first().setInputFiles({ name: 'chat.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
await pause(2500);
// Items is the first tool; a tap on the open one closes it
const items = page.locator('.v2-bar .v2-tool').first();
if ((await items.getAttribute('aria-pressed')) !== 'true') await items.click();
await page.waitForSelector('.a-sheet > .a-scroll .ci-cut', { timeout: 15000 }).catch(async (e) => { if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/cut-hint-stuck.png` }); throw e; });
await pause(1500);

/** Where the hint is against the part of the sheet that can be seen. */
const look = () => page.evaluate(() => {
  const h = [...document.querySelectorAll('.a-sheet > .a-scroll .ci-items [role=status]')].find((e) => e.offsetParent && /Name bar|नाम वाली/.test(e.textContent));
  const sc = document.querySelector('.a-sheet > .a-scroll');
  const bar = document.querySelector('.v2-bar').getBoundingClientRect();
  const s = sc.getBoundingClientRect();
  const r = h?.getBoundingClientRect();
  return { has: !!h, text: h?.textContent || '', top: r?.top, bottom: r?.bottom, floor: Math.min(s.bottom, innerHeight, bar.top > s.top ? bar.top : innerHeight), ceil: s.top, scroll: sc.scrollTop, half: document.querySelector('.a-sheet').classList.contains('half'), used: localStorage.getItem('pq.cutAsk') };
});
const s = await look();
if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/cut-hint-${w}-${lang}.png` });
ok('the sheet is at half and not scrolled', s.half && s.scroll === 0, `half ${s.half}, scroll ${s.scroll}`);
ok('the hint is there', s.has && s.text.length > 0);
if (w === 390) {
  ok('the hint is seen without scrolling', s.has && s.top >= s.ceil && s.bottom <= s.floor + 0.5, `hint ${Math.round(s.top)}..${Math.round(s.bottom)}, seen ${Math.round(s.ceil)}..${Math.round(s.floor)}`);
  ok('seen, so it is marked as shown', s.used === '1');
}
if (w !== 390) {
  // a short phone: it may start under the fold, and then it is not used up until it is scrolled to
  const seen = s.has && s.top >= s.ceil && s.bottom <= s.floor + 0.5;
  ok('marked as shown only if it is on screen', (s.used === '1') === seen, `seen ${seen}, used ${s.used}`);
  await page.evaluate(() => [...document.querySelectorAll('.a-sheet > .a-scroll .ci-cut-ask')].at(-1)?.scrollIntoView({ block: 'nearest' }));
  await pause();
  ok('once on screen it is marked as shown', (await look()).used === '1');
}
ok('no page errors', errors.length === 0, errors.join(' | '));
await close();
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
