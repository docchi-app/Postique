#!/usr/bin/env node
/*
 * Review DA probe (music W3, B-041 bug class): real touch swipes (CDP touch events) inside each music sheet at its detent.
 * For each sheet: a swipe up on the content must scroll the sheet's own scroller (when it overflows) and never the page behind;
 * a swipe down on the sheet's header (not only the 28 px handle) is noted (Instagram/Google Photos close on it).
 *   URL=http://localhost:4173 node qa/music-swipes.mjs
 */
import { boot, makeChecker } from './music-common.mjs';
const { st, check } = makeChecker();
const note = (s) => console.log('note ' + s);

async function swipe(page, x, y0, y1, steps = 10) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + ((y1 - y0) * i) / steps }] });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  await cdp.detach();
}
/** scrollTop of every scrollable element under the sheet + the page's scroll. */
const scrolls = (page, root) =>
  page.evaluate((sel) => {
    const r = document.querySelector(sel);
    const out = { page: scrollY, bodyTop: document.body.style.top, inner: [] };
    if (r) for (const e of [r, ...r.querySelectorAll('*')]) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) out.inner.push({ c: e.className, top: Math.round(e.scrollTop), max: e.scrollHeight - e.clientHeight }); }
    return out;
  }, root);

for (const cfg of [{ w: 390, h: 844, lang: 'en' }, { w: 360, h: 800, lang: 'hi' }]) {
  const tag = `${cfg.w}x${cfg.h} ${cfg.lang}`;
  const b = await boot({ ...cfg, tab: true });
  const { page } = b;
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForTimeout(300);
  // 1. Song sheet
  await page.locator('.ms-row[data-song="own:punjabi-dhol-bounce"] .ms-hit').click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(700);
  let s0 = await scrolls(page, '.ms-sheet');
  const sb = await page.locator('.ms-sheet').boundingBox();
  await swipe(page, sb.x + sb.width / 2, sb.y + sb.height * 0.75, sb.y + sb.height * 0.3);
  let s1 = await scrolls(page, '.ms-sheet');
  check(`[${tag}] song sheet: a swipe up inside does not move the page behind`, s0.page === s1.page && s0.bodyTop === s1.bodyTop, JSON.stringify([s0.bodyTop, s1.bodyTop]));
  if (s0.inner.length) check(`[${tag}] song sheet: its content overflows and the swipe scrolls it`, s1.inner.some((x, i) => x.top > (s0.inner[i]?.top ?? 0)), JSON.stringify(s1.inner));
  else note(`[${tag}] song sheet fits its content (no inner scroll)`);
  // header drag down
  await swipe(page, sb.x + sb.width / 2, sb.y + 60, sb.y + 400);
  note(`[${tag}] song sheet: drag down from the title (below the handle) ${(await page.locator('.ms-sheet').count()) ? 'does NOT close it' : 'closes it'}`);
  if (await page.locator('.ms-sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  // 2. Add music sheet
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('pq-add-music', { detail: { suggest: ['desi'] } })));
  await page.waitForSelector('.ms-sheet.tall');
  await page.waitForTimeout(800);
  s0 = await scrolls(page, '.ms-sheet');
  const ab = await page.locator('.ms-sheet .ms-sbody').boundingBox();
  await swipe(page, ab.x + ab.width / 2, ab.y + ab.height * 0.8, ab.y + ab.height * 0.2);
  s1 = await scrolls(page, '.ms-sheet');
  check(`[${tag}] Add music: the list overflows and a touch swipe scrolls it`, s0.inner.length > 0 && s1.inner.some((x) => /ms-sbody/.test(x.c) && x.top > 50), JSON.stringify(s1.inner));
  check(`[${tag}] Add music: the page behind stays`, s0.bodyTop === s1.bodyTop && s0.page === s1.page);
  // swipe starting on the chips / controls block (above the list)
  const hb = await page.locator('.ms-sheet .ms-head').boundingBox();
  const before = (await scrolls(page, '.ms-sheet')).inner.find((x) => /ms-sbody/.test(x.c))?.top;
  await swipe(page, hb.x + 40, hb.y + hb.height - 10, hb.y + hb.height - 10 - 140 > 0 ? hb.y + 10 : hb.y);
  const after = (await scrolls(page, '.ms-sheet')).inner.find((x) => /ms-sbody/.test(x.c))?.top;
  note(`[${tag}] Add music: a swipe up starting on the search/segment/chips block ${after !== before ? 'scrolls the list' : 'does nothing (dead zone: the block does not scroll and does not pass the swipe on)'}`);
  const hd = await page.locator('.ms-sheet .ms-shead').boundingBox();
  await swipe(page, hd.x + 60, hd.y + 20, hd.y + 420);
  note(`[${tag}] Add music: drag down from the title row ${(await page.locator('.ms-sheet').count()) ? 'does NOT close it (only the 28 px handle does)' : 'closes it'}`);
  if (await page.locator('.ms-sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  check(`[${tag}] 0 console errors`, b.errors ? b.errors.length === 0 : true, b.errors?.join(' | '));
  await b.close();
}
// 3. Editor: the Music panel at the half detent (the owner's B-041 class: content not scrollable at half).
{
  const { launch, home, openCard, addPhotos } = await import('./drafts-lib.mjs');
  for (const cfg of [{ w: 390, h: 844, lang: 'en' }, { w: 360, h: 800, lang: 'hi' }]) {
    const tag = `${cfg.w}x${cfg.h} ${cfg.lang}`;
    const L = await launch({ ...cfg, init: () => { try { localStorage.setItem('postique.dev.hooks', '1'); } catch {} } });
    const { page } = L;
    await home(page);
    await openCard(page, cfg.lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
    await addPhotos(page, 5);
    await page.locator('.v2-tool').nth(1).tap();
    await page.waitForTimeout(900);
    await page.locator('.mu-tile').first().tap();
    await page.waitForSelector('.mu-track', { timeout: 20000 });
    await page.waitForTimeout(1500);
    const sh = await page.locator('.a-sheet').boundingBox();
    const s0 = await scrolls(page, '.a-sheet');
    const vol = await page.locator('.mu-vol').boundingBox().catch(() => null);
    note(`[${tag}] editor Music at half: sheet top ${Math.round(sh.y)}, height ${Math.round(sh.height)}; volume row ${vol ? (vol.y + vol.height <= sh.y + sh.height ? 'visible' : 'below the fold') : 'absent'}; scrollers ${JSON.stringify(s0.inner)}`);
    // swipe up on the part of the panel under the track (not on the track itself, which is the drag box)
    const tb = await page.locator('.mu-track').boundingBox();
    const y0 = Math.min(sh.y + sh.height - 20, tb.y + tb.height + 60);
    await swipe(page, sh.x + 30, y0, Math.max(sh.y + 40, y0 - 250));
    const s1 = await scrolls(page, '.a-sheet');
    const sh1 = await page.locator('.a-sheet').boundingBox();
    const moved = s1.inner.some((x, i) => x.top !== (s0.inner[i]?.top ?? 0));
    const grew = Math.abs(sh1.y - sh.y) > 20;
    check(`[${tag}] editor Music at half: a swipe up on the panel either scrolls it or raises the sheet (it registers)`, moved || grew || !s0.inner.length, `scrolled ${moved} · sheet ${Math.round(sh.y)} -> ${Math.round(sh1.y)} · ${JSON.stringify(s1.inner)}`);
    note(`[${tag}] editor Music at half after the swipe: scrolled ${moved}, sheet moved ${grew}, volume ${vol ? (vol.y + vol.height <= sh.y + sh.height ? 'visible' : 'below the fold') : 'absent'}`);
    await L.close();
  }
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
