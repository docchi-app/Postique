#!/usr/bin/env node
/*
 * B-044: no empty band under the last row of a half-height sheet (qa.md "UI polish": sheet heights fit their content).
 * For every tool of a template (and every sub tab of Look / Music) at the half detent: the gap from the lowest content to the sheet's bottom must be
 * ≤ the standard bottom padding (24 px = --sp-6) and the sheet must not be taller than its content needs unless the body scrolls (content taller than the cap).
 * Sheets that scroll (content > cap) are fine: they are full to the cap.   SHOTS=dir saves one screenshot per case.
 *
 *   npm run build && npm run preview -- --port 4173 ;  node qa/sheet-band.mjs      (env URL, default http://localhost:4173)
 */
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
const CARDS = [['Photo dump story', 'story'], ['Photo dump reel', 'reel'], ['Trip', 'carousel']];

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
      for (let i = 0; i < n; i++) {
        // Tapping the tool that is on closes the sheet.
        if (!(await page.locator('.v2-bar .v2-tool').nth(i).evaluate((e) => e.classList.contains('on')))) await page.locator('.v2-bar .v2-tool').nth(i).tap();
        await page.waitForTimeout(500);
        if (!(await page.locator('.a-sheet').count())) continue;
        const subs = await page.locator('.a-sheet [role=tab]').count();
        for (let s = 0; s < Math.max(1, subs); s++) {
          if (subs) (await page.locator('.a-sheet [role=tab]').nth(s).tap(), await page.waitForTimeout(450));
          const r = await page.evaluate(() => {
            const sh = document.querySelector('.a-sheet');
            const sc = document.querySelector('.a-scroll');
            const sb = sh.getBoundingClientRect().bottom;
            let low = 0;
            // Leaves only: a panel or a row box spans its own padding, which is exactly what is being measured.
            for (const e of sc.querySelectorAll('*')) {
              // ... or a box that paints something (a segmented control's track, a tile's fill or outline).
              const cs = getComputedStyle(e);
              const paints = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none';
              if (e.children.length && !paints && !/^(BUTTON|LABEL|SELECT)$/.test(e.tagName)) continue;
              const q = e.getBoundingClientRect();
              if (!q.width || !q.height || getComputedStyle(e).visibility === 'hidden' || e.closest('[style*="display: none"]')) continue;
              if (q.bottom > low) low = q.bottom;
            }
            return { tool: sh.dataset.tool, half: /\bhalf\b/.test(sh.className), band: Math.round(sb - Math.min(low, sc.getBoundingClientRect().bottom)), scrolls: sc.scrollHeight > sc.clientHeight + 1, sheetH: Math.round(sh.getBoundingClientRect().height) };
          });
          const label = `${w}x${h} ${lang} ${nm} ${r.tool}${subs ? ' tab ' + (s + 1) : ''}`;
          if (!r.half) continue;
          check(`${label}: no empty band under the last row`, r.scrolls || r.band <= MAX_BAND, `band ${r.band}px, sheet ${r.sheetH}px${r.scrolls ? ', scrolls' : ''}`);
          if (shots) await page.screenshot({ path: `${shots}/${w}x${h}-${lang}-${nm}-${r.tool}${subs ? '-' + (s + 1) : ''}.png` });
        }
      }
      await ctx.close();
    }
  }
}
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
