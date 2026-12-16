/*
 * Music W3a, the Music tab (AC-A4) at 390x844 and 360x800, en + hi. Against a built site: npm run build && npx vite preview --port 4173.
 *   node qa/music-tab.mjs            (CFG=a,b,c,d to pick viewports; a 390 en, b 360 en, c 360 hi, d 390 hi)
 */
import { boot, index, makeChecker, openMusic, player } from './music-common.mjs';

const { st, check } = makeChecker();
const CFGS = { a: { w: 390, h: 844, lang: 'en' }, b: { w: 360, h: 800, lang: 'en' }, c: { w: 360, h: 800, lang: 'hi' }, d: { w: 390, h: 844, lang: 'hi' } };
const pick = (process.env.CFG || 'a,b,c,d').split(',');
const title = (i) => index.tracks[i].title;

for (const k of pick) {
  const cfg = CFGS[k];
  const tag = `${cfg.w}x${cfg.h} ${cfg.lang}`;
  const b = await boot({ ...cfg, tab: true });
  const { page } = b;
  const rows = () => page.locator('.ms-tab:not([hidden]) .ms-list .ms-row[data-song]');
  await page.waitForSelector('.ms-row[data-song]');
  check(`[${tag}] the list shows every Postique beat`, (await rows().count()) === index.tracks.length, await rows().count());

  /* segments + chips */
  await page.locator('.ms-seg button').nth(1).click();
  await page.waitForTimeout(300);
  check(`[${tag}] My songs segment: empty state with an audio file input`, await page.locator('.ms-empty input[type=file]').evaluate((e) => /audio\//.test(e.accept)));
  await page.locator('.ms-seg button').nth(0).click();
  await page.waitForTimeout(300);
  await page.locator('.ms-chips .chip').nth(2).click(); // lo-fi
  await page.waitForTimeout(250);
  const lofi = await rows().count();
  check(`[${tag}] the Lo-fi chip filters the list`, lofi === index.tracks.filter((t) => t.vibe === 'lofi').length, lofi);
  await page.locator('.ms-chips .chip').nth(0).click();
  await page.waitForTimeout(250);

  /* search: title, tag, Hindi title, no result */
  const q = page.locator('.ms-search input');
  const search = async (text) => {
    await q.fill(text);
    await page.waitForTimeout(250);
    return rows().count();
  };
  check(`[${tag}] search by title`, (await search(title(1).toLowerCase())) === 1);
  const dhol = index.tracks.filter((t) => t.tags.includes('dhol') || /dhol|bhangra/i.test(t.title)).length;
  check(`[${tag}] search by tag ("dhol")`, (await search('dhol')) === dhol && dhol >= 2, dhol);
  check(`[${tag}] search by a Hindi title`, (await search('चाय')) === 1);
  check(`[${tag}] search by vibe name`, (await search('lofi')) === index.tracks.filter((t) => t.vibe === 'lofi').length);
  check(`[${tag}] results header counts the matches`, /3/.test(await page.locator('.ms-results').innerText()), await page.locator('.ms-results').innerText());
  await search('zzzzqq');
  check(`[${tag}] no result state`, (await page.locator('.ms-empty h3').innerText()).includes('zzzzqq') && (await page.locator('.ms-empty button').count()) === 2);
  await page.locator('.ms-empty .secondary').click();
  await page.waitForTimeout(250);
  check(`[${tag}] Clear search restores the list`, (await rows().count()) === index.tracks.length);

  /* preview ring + mini player */
  const pp = page.locator('.ms-row .ms-pp').first();
  await pp.click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  const off1 = await page.locator('.ms-row .ms-pp .fg').first().evaluate((e) => Number(e.style.strokeDashoffset));
  await page.waitForTimeout(1500);
  const off2 = await page.locator('.ms-row .ms-pp .fg').first().evaluate((e) => Number(e.style.strokeDashoffset));
  check(`[${tag}] the ▶ ring moves while playing`, off2 < off1 - 0.5, `${off1.toFixed(1)} -> ${off2.toFixed(1)}`);
  check(`[${tag}] the playing row shows the eq glyph`, (await page.locator('.ms-row.ms-playing .ms-eq').count()) === 1);
  check(`[${tag}] no mini player while the row is on screen`, (await page.locator('.ms-mini').count()) === 0);
  await page.evaluate(() => window.scrollTo(0, 420));
  await page.waitForSelector('.ms-mini', { timeout: 4000 });
  await page.waitForTimeout(500);
  const geo = await page.evaluate(() => {
    const m = document.querySelector('.ms-mini').getBoundingClientRect();
    const t = document.querySelector('.tabs').getBoundingClientRect();
    return { top: m.top, bottom: m.bottom, left: m.left, right: m.right, tabTop: t.top, w: innerWidth, h: innerHeight, mh: m.height };
  });
  check(`[${tag}] the mini player shows after the row scrolls away, fully above the bar`, geo.bottom <= geo.tabTop + 0.5 && geo.top >= 0 && geo.left >= 0 && geo.right <= geo.w && Math.abs(geo.mh - 64) < 1, JSON.stringify(geo));
  const lastClear = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ms-list .ms-row')];
    window.scrollTo(0, document.documentElement.scrollHeight);
    return new Promise((res) => setTimeout(() => res(rows.at(-1).getBoundingClientRect().bottom <= document.querySelector('.ms-mini').getBoundingClientRect().top + 0.5), 300));
  });
  check(`[${tag}] the last row clears the mini player`, lastClear);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await player(page, (L, P) => P.stop());
  await page.waitForTimeout(300);

  /* song sheet: opens, locks the page, Use -> Templates for this song */
  await page.evaluate(() => window.scrollTo(0, 120));
  await page.waitForTimeout(200);
  const y0 = await page.evaluate(() => scrollY);
  await rows().nth(1).locator('.ms-hit').click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(600);
  const sheetBox = await page.locator('.ms-sheet').boundingBox();
  const sheetInfo = await page.evaluate(() => ({ pos: getComputedStyle(document.body).position, top: document.body.style.top, h: innerHeight }));
  check(`[${tag}] the song sheet opens and fits its content (not full height)`, sheetBox && sheetBox.height < sheetInfo.h - 80, JSON.stringify(sheetBox));
  await page.mouse.move(cfg.w / 2, 80);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.synthesizeScrollGesture', { x: cfg.w / 2, y: 100, yDistance: -400, gestureSourceType: 'touch' });
  await page.waitForTimeout(400);
  const y1 = await page.evaluate(() => Math.abs(parseInt(document.body.style.top || '0', 10)));
  check(`[${tag}] wheel + touch on the scrim do not scroll the list behind`, sheetInfo.pos === 'fixed' && y1 === y0 && (await page.evaluate(() => scrollY)) === y0 || sheetInfo.pos === 'fixed' && y1 === y0, `${y0} -> ${y1}, body ${sheetInfo.pos}`);
  const facts = await page.locator('.ms-facts li').allInnerTexts();
  check(`[${tag}] the sheet states its two facts`, facts.length === 2);
  const play = page.locator('.ms-sheet .ms-pp');
  await play.click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  check(`[${tag}] the sheet's ▶ plays the preview`, true);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  check(`[${tag}] Esc closes the sheet and the page is unlocked`, (await page.locator('.ms-sheet').count()) === 0 && (await page.evaluate(() => getComputedStyle(document.body).position)) !== 'fixed');
  await rows().nth(1).locator('.ms-hit').click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await page.locator('.ms-sheet .primary.wide').click();
  await page.waitForSelector('.ms-song');
  check(`[${tag}] Use this song opens Templates for this song`, (await page.locator('.ms-song .ms-bar h1').count()) === 1 && (await page.locator('.ms-tab').evaluate((e) => e.hidden)));
  check(`[${tag}] opening it stopped the preview`, await player(page, (L, P) => P.state().tag !== 'prev'));

  /* no trending text anywhere */
  await page.evaluate(() => history.back());
  await page.waitForSelector('.ms-tab:not([hidden]) .ms-row');
  const text = await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('[aria-label],[placeholder],[title]')].map((e) => e.getAttribute('aria-label') + e.placeholder + e.title).join(' '));
  check(`[${tag}] no trending text in the DOM`, !/Trending|Add in Instagram|iTunes|Sample/.test(text));
  check(`[${tag}] 0 console errors`, b.errors.length === 0, b.errors.join(' | ').slice(0, 300));
  await b.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
