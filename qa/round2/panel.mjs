#!/usr/bin/env node
/* Round 2 review: the tool panel on three kinds of post, after a turn, a keyboard-sized window and late fonts. ZOOM=1.3 for bigger text. */
import '../shell-on.mjs';
import { addPhotos, launch, openCard } from '../drafts-lib.mjs';
import { zoomText } from './lib.mjs';
const URL_ = process.env.URL || 'http://localhost:5430';
for (const [name, card, side] of [['carousel', 0, 'personal'], ['single', 41, 'personal'], ['creator', 6, 'creator']]) {
  const { page, errors, close } = await launch({ w: 360, h: 760, dpr: 1 });
  if (process.env.ZOOM) await zoomText(page, +process.env.ZOOM);
  await page.goto(URL_); await page.waitForSelector('.grid .card'); await openCard(page, card, side); await addPhotos(page, 2); await page.waitForTimeout(800);
  const st = () => page.evaluate(() => { const s = document.querySelector('.editor.v2 .a-sheet'); const b = s.querySelector(':scope > .a-scroll'); return `${Math.round(s.getBoundingClientRect().height)}/${b?.clientHeight}<${b?.scrollHeight}${s.querySelectorAll('.a-ghost').length ? ' GHOST' : ''}${b?.scrollTop ? ' top' + b.scrollTop : ''}`; }).catch(() => 'no sheet');
  const o = [];
  const tools = page.locator('.v2-bar .v2-tool');
  for (let i = 0; i < (await tools.count()); i++) { await tools.nth(i).click(); await page.waitForTimeout(350); o.push(await st()); await page.evaluate(() => { const e = document.querySelector('.a-sheet > .a-scroll'); if (e) e.scrollTop = 60; }); }
  await tools.nth(1).click(); await page.waitForTimeout(350); const a = await st();
  await page.setViewportSize({ width: 760, height: 360 }); await page.waitForTimeout(600); const t = await st();
  await page.setViewportSize({ width: 360, height: 760 }); await page.waitForTimeout(600); const b = await st();
  await page.setViewportSize({ width: 360, height: 420 }); await page.waitForTimeout(500); await page.setViewportSize({ width: 360, height: 760 }); await page.waitForTimeout(500); const k = await st();
  await page.evaluate(() => document.fonts.dispatchEvent(new Event('loadingdone'))); await page.waitForTimeout(300);
  console.log(name, 'tools', o.join(' '), '| before', a, 'turned', t, 'back', b, 'keyboard gone', k, 'fonts', await st(), errors.length ? errors[0].slice(0, 120) : '');
  await close();
}
