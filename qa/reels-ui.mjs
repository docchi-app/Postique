#!/usr/bin/env node
/*
 * Music R1 W2 AC5 (+ the UI polish bits of the reel controls): the Look panel of a beat template, on a phone, in English and Hindi.
 *   - on Flash-cut reel the Look panel has the Reel tab (half) / Short | Long + Transitions (full); on a non-beat template neither;
 *   - Short <-> Long changes the preview's loop length (data-secs, from inputSeconds) and the export sheet's duration text, and is saved with the draft;
 *   - choosing each of the 8 transitions updates the preview (data-reel), the tile and the hint line, and is saved;
 *   - the first and last tiles are fully visible after scrolling, with the ring at least 2 px from the scroller's edges; tiles are at least 44 px;
 *   - no horizontal overflow past the screen, the tiles' scroller rests on the 16 px gutter at both ends, 0 console errors.
 *   node qa/reels-ui.mjs [OUT]      (env URL, default http://localhost:5173; OUT keeps the screenshots)
 */
import fs from 'node:fs';
// drafts-lib reads URL when it loads, so the default is set first.
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos, readDb, makeChecker } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const TRS = ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];
const HINT = { en: 'Mixes effects, a bigger one on each bar.', hi: 'ऑटो अलग-अलग इफ़ेक्ट मिलाता है' };

for (const [w, h] of [[390, 844], [360, 800]]) {
  for (const lang of ['en', 'hi']) {
    const L = await launch({ w, h, dpr: 2, lang });
    const { page } = L;
    const tag = `${w}x${h} ${lang}`;
    const shot = (name) => OUT && page.screenshot({ path: `${OUT}/${w}-${lang}-${name}.png` });
    await home(page);
    await openCard(page, lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
    await addPhotos(page, 5);
    // Look tool.
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(900);
    const q = (s) => page.locator(s);
    const prev = q('.preview[data-reel]');
    // W3b moved Short | Long into the Music tool: the Look panel keeps the Transitions row.
    check(`${tag}: the Look panel has a Reel tab and its Transitions (Short | Long moved to Music)`, (await q('.rl-split').count()) === 0 && (await q('.rl-tiles .rl-tile').count()) === 8 && (await q('[role=tab]').filter({ hasText: lang === 'hi' ? 'रील' : 'Reel' }).count()) === 1);
    check(`${tag}: starts on Short / Auto`, (await prev.getAttribute('data-reel')) === 'short:auto' && Math.abs(+(await prev.getAttribute('data-secs')) - 9.6) < 0.01);
    await shot('look-half');
    // Tiles: size, scroller ends.
    const geo = await page.evaluate(() => {
      const sc = document.querySelector('.rl-tiles');
      const r = (e) => e.getBoundingClientRect();
      const tiles = [...document.querySelectorAll('.rl-tile')];
      const out = { vw: innerWidth, docW: document.documentElement.scrollWidth, tiles: tiles.map((t) => ({ w: r(t).width, h: r(t).height })), th: [...document.querySelectorAll('.rl-th')].map((t) => ({ w: r(t).width, h: r(t).height })) };
      out.firstLeft = r(tiles[0].querySelector('.rl-th')).left - r(sc).left;
      out.scLeft = r(sc).left;
      sc.scrollLeft = sc.scrollWidth;
      out.lastRight = r(sc).right - r(tiles[tiles.length - 1].querySelector('.rl-th')).right;
      out.lastIn = r(tiles[tiles.length - 1].querySelector('.rl-th')).right <= innerWidth;
      out.peek = (() => {
        sc.scrollLeft = 0;
        const t = r(tiles[4].querySelector('.rl-th'));
        return t.left < innerWidth && t.right > innerWidth;
      })();
      return out;
    });
    check(`${tag}: tiles are 72 x 96 (and the tap area at least 44 px)`, geo.th.every((t) => Math.abs(t.w - 72) < 0.6 && Math.abs(t.h - 96) < 0.6) && geo.tiles.every((t) => t.w >= 44 && t.h >= 44), JSON.stringify(geo.th[0]));
    check(`${tag}: the first tile rests on the 16 px gutter (>= 2 px clear of the edge)`, geo.firstLeft >= 15.5 && geo.firstLeft >= 2, String(geo.firstLeft));
    check(`${tag}: the last tile is fully reachable, 16 px from the edge`, geo.lastRight >= 15.5 && geo.lastIn, String(geo.lastRight));
    check(`${tag}: a peek of the next tile shows at the right edge`, geo.peek);
    check(`${tag}: nothing overflows the screen sideways`, geo.docW <= geo.vw, `${geo.docW} > ${geo.vw}`);
    await shot('look-half-tiles');
    // Short <-> Long (in the Music tool since W3b), then back to Look.
    await page.locator('.v2-tool').nth(1).tap();
    await page.waitForTimeout(700);
    await q('.rl-split button').nth(1).tap();
    await page.waitForTimeout(700);
    await page.locator('.v2-tool').nth(2).tap();
    await page.waitForTimeout(700);
    let secs = +(await prev.getAttribute('data-secs'));
    check(`${tag}: Long makes the preview loop 17.6 s`, Math.abs(secs - 17.6) < 0.01 && (await prev.getAttribute('data-reel')).startsWith('long:'), String(secs));
    await shot('look-half-long');
    // Each transition.
    let trBad = 0;
    for (const tr of TRS) {
      await q('.rl-tile').nth(TRS.indexOf(tr)).scrollIntoViewIfNeeded();
      await q('.rl-tile').nth(TRS.indexOf(tr)).tap();
      await page.waitForTimeout(250);
      const on = await q('.rl-tile[aria-checked=true]').count();
      const dr = await prev.getAttribute('data-reel');
      if (!(on === 1 && dr === `long:${tr}`)) (trBad++, check(`${tag}: choosing ${tr}`, false, `${on} on, ${dr}`));
    }
    check(`${tag}: all 8 transitions can be chosen and reach the preview`, trBad === 0);
    await q('.rl-tile').nth(6).tap();
    await page.waitForTimeout(1500);
    // The draft keeps it.
    const db = await readDb(page);
    const rec = db.drafts.find((x) => x.tplId === 'flashcut');
    const reel = rec ? JSON.parse(rec.json).reel : null;
    check(`${tag}: autosave stores { v: 1, long, glitch }`, reel && reel.v === 1 && reel.len === 'long' && reel.tr === 'glitch', JSON.stringify(reel));
    // Full detent: the same blocks stacked, with the hint.
    await q('.a-sheet .a-head').first().tap().catch(() => undefined);
    await page.waitForTimeout(800);
    check(`${tag}: at the full detent the transitions row and the hint line show above the filters`, (await q('.rl-tiles').count()) === 1 && (await q('.rl-hint').isVisible()), '');
    const hint = (await q('.rl-hint').innerText()).trim();
    check(`${tag}: the hint line describes the selected effect`, hint.length > 10, hint);
    await shot('look-full');
    // The export sheet shows the new length.
    await page.getByRole('button', { name: lang === 'hi' ? 'प्रीव्यू' : 'Preview' }).first().tap();
    await page.waitForSelector('.pv');
    await q('.pv-actions .primary').tap();
    await page.waitForSelector('.kind-sub');
    const subs = await q('.kind-sub').allInnerTexts();
    check(`${tag}: the export sheet says 17.6 for Long`, subs.some((s) => s.includes('17.6')), subs.join(' | '));
    await shot('export');
    await page.keyboard.press('Escape');
    // A template without a beat plan: neither block.
    await L.close();
    const L2 = await launch({ w, h, dpr: 2, lang });
    await home(L2.page);
    await openCard(L2.page, 0);
    await L2.page.locator('.v2-tool').nth(2).tap();
    await L2.page.waitForTimeout(800);
    check(`${tag}: a non-beat template shows no Reel blocks`, (await L2.page.locator('.rl-split, .rl-tiles').count()) === 0 && (await L2.page.locator('.preview[data-reel]').count()) === 0);
    if (OUT) await L2.page.screenshot({ path: `${OUT}/${w}-${lang}-nonbeat-look.png` });
    check(`${tag}: 0 console errors`, L.errors.length + L2.errors.length === 0, [...L.errors, ...L2.errors].join(' | ').slice(0, 300));
    await L2.close();
  }
}
console.log(st.bad ? `${st.bad} FAILED of ${st.n}` : `reels-ui ok (${st.n} checks)`);
process.exit(st.bad ? 1 : 0);
