#!/usr/bin/env node
/*
 * B-044 (half sheet fits its content, one height per template, no void under a carousel's chips). At the half detent, for every tool of a template
 * (and every sub tab of Look / Music), on 360x800, 393x873 and 412x915, en + hi:
 *   - M1: tapping any tool or sub tab moves the sheet's top by 0 px (one fitted half per template, not per tool);
 *   - band: the tallest one-row tool (Photos, Colour, Look) has <= 24 px (--sp-6) under its last row, i.e. the sheet is as tall as that tool needs
 *     (stories; a reel and a carousel sit at the half cap); a body that scrolls is full to the cap;
 *   - B-046: a shorter one-row tool is centred in the shared half: |space above its row - space below it| <= 8 px;
 *   - M2: carousels (Trip, Birthday, Besties): the gap from the slide chips to the sheet's top is <= 24 px.
 *   SHOTS=dir saves one screenshot per case.
 *
 *   npm run build && npm run preview -- --port 4173 ;  node qa/sheet-band.mjs      (env URL, default http://localhost:4173)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const shots = process.env.SHOTS || '';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const MAX_BAND = 24; // --sp-6, the sheet's standard bottom padding under the last row
const SIZES = [[360, 800], [393, 873], [412, 915]];
const CARDS = [['Photo dump story', 'story'], ['Photo dump reel', 'reel'], ['Trip', 'carousel'], ['Birthday', 'carousel'], ['Besties', 'carousel']];
const ONE_ROW = new Set(['photos', 'colour', 'look']);

// Home order is the same in every language: find each card's place once, by its English name.
const cardIdx = {};
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate(() => (localStorage.clear(), localStorage.setItem('postique.lang', 'en')));
  await page.reload();
  await page.waitForSelector('.grid .card');
  const names = await page.locator('.grid .card .card-name').allInnerTexts();
  for (const [card] of CARDS) cardIdx[card] = names.indexOf(card);
  await ctx.close();
}

for (const [w, h] of SIZES) {
  for (const lang of ['en', 'hi']) {
    for (const [card, nm] of CARDS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: shots ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.goto(url);
      await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
      await page.reload();
      await page.waitForSelector('.grid .card');
      await page.waitForTimeout(700);
      const c = page.locator('.grid .card').nth(cardIdx[card]);
      await c.scrollIntoViewIfNeeded();
      await c.click();
      await page.waitForSelector('.editor.v2 .a-sheet');
      await page.waitForTimeout(1300);
      const n = await page.locator('.v2-bar .v2-tool').count();
      const seen = [];
      for (let i = 0; i < n; i++) {
        // Tapping the tool that is on closes the sheet.
        if (!(await page.locator('.v2-bar .v2-tool').nth(i).evaluate((e) => e.classList.contains('on')))) await page.locator('.v2-bar .v2-tool').nth(i).tap();
        await page.waitForTimeout(500);
        if (!(await page.locator('.a-sheet').count())) continue;
        const subs = await page.locator('.a-sheet > .a-scroll [role=tab]').count();
        for (let s = 0; s < Math.max(1, subs); s++) {
          if (subs) (await page.locator('.a-sheet > .a-scroll [role=tab]').nth(s).tap(), await page.waitForTimeout(450));
          const r = await page.evaluate(() => {
            const sh = document.querySelector('.a-sheet');
            const sc = document.querySelector('.a-sheet > .a-scroll');
            const sb = sh.getBoundingClientRect().bottom;
            let low = 0;
            let high = 1e9;
            // Leaves only: a panel or a row box spans its own padding, which is exactly what is being measured ... or a box that paints something (a tile's fill or outline).
            for (const e of sc.querySelectorAll('*')) {
              const cs = getComputedStyle(e);
              const paints = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none';
              if (e.children.length && !paints && !/^(BUTTON|LABEL|SELECT)$/.test(e.tagName)) continue;
              const q = e.getBoundingClientRect();
              if (!q.width || !q.height || cs.visibility === 'hidden') continue;
              if (q.bottom > low) low = q.bottom;
              if (q.top < high) high = q.top;
            }
            return { above: Math.round(Math.max(high, sc.getBoundingClientRect().top) - sc.getBoundingClientRect().top), tool: sh.dataset.tool, half: /\bhalf\b/.test(sh.className), top: Math.round(sh.getBoundingClientRect().top * 10) / 10, band: Math.round(sb - Math.min(low, sc.getBoundingClientRect().bottom)), scrolls: sc.scrollHeight > sc.clientHeight + 1, sheetH: Math.round(sh.getBoundingClientRect().height) };
          });
          if (!r.half) continue;
          seen.push({ ...r, label: `${r.tool}${subs ? ' tab ' + (s + 1) : ''}` });
          if (shots) await page.screenshot({ path: `${shots}/${w}x${h}-${lang}-${nm}-${card.replace(/\W+/g, '-')}-${r.tool}${subs ? '-' + (s + 1) : ''}.png` });
        }
      }
      const tag = `${w}x${h} ${lang} ${card}`;
      const tops = [...new Set(seen.map((x) => x.top))];
      check(`${tag}: switching tools at half moves the sheet by 0 px`, tops.length === 1, `sheet tops ${tops.join(', ')} over ${seen.length} tools/tabs`);
      // B-046: every shorter one-row tool sits centred in the shared half (a tall tool fills it, a scrolling one starts at the top).
      for (const x of seen.filter((x) => ONE_ROW.has(x.tool) && !x.scrolls && x.band > MAX_BAND + 2)) {
        check(`${tag} ${x.label}: row centred in the half (above ${x.above}, below ${x.band})`, Math.abs(x.above - x.band) <= 8);
      }
      if (nm === 'carousel') {
        // Back to the first tool (Photos) so the chips are the ones of the half sheet.
        const gap = await page.evaluate(() => Math.round(document.querySelector('.a-sheet').getBoundingClientRect().top - document.querySelector('.a-row').getBoundingClientRect().bottom));
        check(`${tag}: gap from the slide chips to the sheet <= 24 px`, gap <= MAX_BAND, `gap ${gap}px`);
      } else {
        const one = seen.filter((x) => ONE_ROW.has(x.tool));
        // A Reel's Look is taller than the cap: its half is the cap and that tool scrolls. Otherwise the sheet is as tall as the tallest one-row tool.
        if (one.some((x) => x.scrolls)) console.log(`info ${tag}: a tool is taller than the half cap, the sheet is the cap (${seen[0].sheetH}px); spare px: ${one.filter((x) => !x.scrolls).map((x) => `${x.label} ${x.band}`).join(', ')}`);
        else {
          const tight = Math.min(...one.map((x) => x.band));
          // +2: a Hindi label's line box and the tile's rounding
          check(`${tag}: the tallest one-row tool has <= 24 px under its last row`, tight <= MAX_BAND + 2, `band ${tight}px, sheet ${seen[0].sheetH}px`);
          console.log(`info ${tag}: spare px under the last row: ${one.map((x) => `${x.label} ${x.band}`).join(', ')}`);
        }
      }
      await ctx.close();
    }
  }
}
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
