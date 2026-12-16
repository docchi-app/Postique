/*
 * Music W3a, the Add music sheet (features/music-w3.md §3.6) and "leaving the Music tab stops the preview" (AC-A3). The sheet has no caller until the
 * editor's music bar (W3b) uses it, so it is opened through the QA event 'pq-add-music' (on with localStorage['postique.dev.hooks'] = '1').
 *   node qa/music-add.mjs
 */
import { boot, index, makeChecker } from './music-common.mjs';

const { st, check } = makeChecker();
for (const how of ['browser', 'android']) {
  const b = await boot({ tab: true });
  const { page } = b;
  const back = async () => {
    if (how === 'android') await page.evaluate(() => window.__capApp.backButton());
    else await page.evaluate(() => history.back());
    await page.waitForTimeout(900);
  };
  const T = (s) => `[${how}] ${s}`;
  const open = async (suggest = []) => {
    await page.evaluate((s) => window.dispatchEvent(new CustomEvent('pq-add-music', { detail: { suggest: s } })), suggest);
    await page.waitForSelector('.ms-sheet.tall');
    await page.waitForTimeout(700);
  };
  const len0 = await page.evaluate(() => history.length);
  await open(['lofi']);
  const box = await page.locator('.ms-sheet').boundingBox();
  check(T('the sheet is tall (nearly the full height) with a grab handle and a ✕'), box.height > 700 && (await page.locator('.ms-grab').count()) === 1 && (await page.locator('.ms-shead .ms-x').count()) === 1, JSON.stringify(box));
  const sug = await page.locator('.ms-sec').allInnerTexts();
  const first = await page.locator('.ms-sheet .ms-row').evaluateAll((e) => e.slice(0, 3).map((r) => r.dataset.song));
  const lofi = index.tracks.filter((t) => t.vibe === 'lofi').slice(0, 3).map((t) => 'own:' + t.id);
  check(T('"Suggested" floats the matching vibe to the top (max 3)'), /Suggested/i.test(sug[0]) && lofi.every((id) => first.includes(id)), `${sug.join('|')} ${first}`);
  check(T('the page behind is locked'), (await page.evaluate(() => getComputedStyle(document.body).position)) === 'fixed');
  // one expanded row at a time, with Use on the row
  const rows = page.locator('.ms-sheet .ms-row .ms-hit');
  await rows.nth(0).click();
  await page.waitForTimeout(200);
  check(T('a tap expands the row in place: a Use button on the row'), (await page.locator('.ms-sheet .ms-use').count()) === 1);
  await rows.nth(2).click();
  await page.waitForTimeout(200);
  check(T('only one row is expanded at a time'), (await page.locator('.ms-sheet .ms-use').count()) === 1 && (await page.locator('.ms-sheet .ms-row:has(.ms-use)').getAttribute('data-song')) === first[2]);
  // preview, then Back closes the sheet and stops the preview
  await page.locator('.ms-sheet .ms-row:has(.ms-use) .ms-pp').click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  await back();
  check(T('Back closes the sheet (not the Music tab) and stops the preview'), (await page.locator('.ms-sheet').count()) === 0 && (await page.locator('.ms-tab:not([hidden])').count()) === 1 && (await page.evaluate(() => window.__pqMusic.player.state().tag)) !== 'prev' && (await page.evaluate(() => history.length)) === len0);
  // Use: hands the song over, closes, stops the preview
  await open();
  await page.locator('.ms-sheet .ms-row .ms-hit').nth(1).click();
  const want = await page.locator('.ms-sheet .ms-row:has(.ms-use)').getAttribute('data-song');
  await page.locator('.ms-sheet .ms-row:has(.ms-use) .ms-pp').click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  await page.locator('.ms-sheet .ms-use').click();
  await page.waitForTimeout(700);
  const used = await page.evaluate(() => window.__pqUsed);
  check(T('Use hands the song over, closes the sheet and stops the preview'), JSON.stringify(used) === JSON.stringify([want]) && (await page.locator('.ms-sheet').count()) === 0 && (await page.evaluate(() => window.__pqMusic.player.state().tag)) !== 'prev', `${used} vs ${want}`);
  // scrim tap and ✕ close it
  await open();
  await page.mouse.click(195, 12);
  await page.waitForTimeout(600);
  check(T('a tap on the scrim closes the sheet'), (await page.locator('.ms-sheet').count()) === 0);
  await open();
  await page.locator('.ms-shead .ms-x').click();
  await page.waitForTimeout(600);
  check(T('✕ closes the sheet'), (await page.locator('.ms-sheet').count()) === 0);
  // drag the handle down
  await open();
  const g = await page.locator('.ms-grab').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2 + i * 50);
  await page.mouse.up();
  await page.waitForTimeout(700);
  check(T('dragging the handle down closes the sheet'), (await page.locator('.ms-sheet').count()) === 0);
  // leaving the Music tab stops a preview
  await page.locator('.ms-row .ms-pp').first().click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  await page.locator('.tabs button').nth(0).click();
  await page.waitForTimeout(700);
  check(T('leaving the Music tab stops the preview'), (await page.evaluate(() => window.__pqMusic.player.state().tag)) !== 'prev');
  check(T('0 console errors'), b.errors.length === 0, b.errors.join(' | ').slice(0, 300));
  await b.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
