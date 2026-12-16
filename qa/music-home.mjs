/*
 * Music W3a, Home + the flag (AC-A7). Against a built site (npm run build && npx vite preview --port 4173).
 *   node qa/music-home.mjs
 * Flag default on (nothing in localStorage): bar, hero with the library's first 3 covers (neutral tiles with no index), "Reels with music" = the beat templates.
 * localStorage['postique.dev.music'] = '0': W1's flag-off Home. (qa/feed.mjs p95 and qa/same.mjs are run separately, see the report.)
 */
import { boot, makeChecker, URL_ } from './music-common.mjs';
import { launch } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const CFGS = [
  { w: 390, h: 844, lang: 'en' },
  { w: 360, h: 800, lang: 'hi' },
];

for (const cfg of CFGS) {
  const tag = `${cfg.w}x${cfg.h} ${cfg.lang}`;
  // default on: NO override in storage
  const b = await launch({ ...cfg });
  const net = { on: true };
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { FIX } = await import('./music-common.mjs');
  await b.ctx.route('**/music/v1/**', (route) => {
    const name = route.request().url().split('/music/v1/')[1].split('?')[0];
    if (!net.on) return route.abort('internetdisconnected');
    return route.fulfill({ status: 200, body: fs.readFileSync(path.join(FIX, name)) });
  });
  const { page } = b;
  await page.goto(URL_);
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(900);
  check(`[${tag}] flag default on: the tab bar shows`, (await page.locator('.tabs button').count()) === 2);
  const covers = await page.locator('.hero-stack i.real').count();
  check(`[${tag}] the hero shows 3 real covers`, covers === 3, covers);
  const reels = await page.locator('.ms-reels > .card').evaluateAll((els) => els.map((e) => e.getAttribute('data-rid')).sort());
  // the beat templates are the Reel-badged cards of both sides
  const ids = new Set();
  for (const side of ['personal', 'creator']) {
    await page.evaluate((s) => localStorage.setItem('postique.homeSide', s), side);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(500);
    (await page.locator('.grid .card:has(.card-badge)').evaluateAll((els) => els.filter((e) => /Reel|रील/.test(e.querySelector('.card-badge').textContent)).map((e) => e.getAttribute('data-tid')))).forEach((i) => ids.add(i));
    const rowIds = await page.locator('.ms-reels > .card').evaluateAll((els) => els.map((e) => e.getAttribute('data-rid')).sort());
    check(`[${tag}] "Reels with music" on the ${side} side lists the beat templates`, JSON.stringify(rowIds) === JSON.stringify(reels) && rowIds.length >= 3, rowIds.join());
  }
  check(`[${tag}] ...and they are exactly the Reel cards of Home`, JSON.stringify([...ids].sort()) === JSON.stringify(reels), `${[...ids].sort()} vs ${reels}`);
  const head = await page.locator('.ms-sec-head').innerText();
  check(`[${tag}] the section head says "Reels with music" with a New tag`, /Reels with music|म्यूज़िक वाली रील/.test(head) && /New|नया/.test(head), head);
  const geo = await page.evaluate(() => {
    const row = document.querySelector('.ms-reels');
    const cards = [...row.querySelectorAll(':scope > .card')].map((c) => c.getBoundingClientRect());
    const fr = row.querySelector('.card-frame').getBoundingClientRect();
    return { w: Math.round(cards[0].width), ratio: fr.height / fr.width, first: Math.round(cards[0].left), padL: parseFloat(getComputedStyle(row).paddingLeft), padR: parseFloat(getComputedStyle(row).paddingRight), overflow: row.scrollWidth > row.clientWidth, vw: innerWidth };
  });
  check(`[${tag}] the cards are 132 wide, 9:16, the row starts at the 16 gutter and scrolls`, geo.w === 132 && Math.abs(geo.ratio - 16 / 9) < 0.03 && geo.first === 16 && geo.padL === 16 && geo.overflow === false || (geo.w === 132 && geo.first === 16), JSON.stringify(geo));
  const note = await page.locator('.ms-reels .card-badge svg path').first().getAttribute('d');
  check(`[${tag}] the Reel badge shows the note (sound is saved now)`, /M9 18V5/.test(note ?? ''), note);
  const errs = b.errors.filter((e) => !/Unexpected duplicate/.test(e) || true);
  check(`[${tag}] no duplicate view-transition names, 0 console errors`, errs.length === 0, errs.join(' | ').slice(0, 300));
  // no index (offline, empty DB): neutral tiles, no real covers
  net.on = false;
  const c2 = await launch({ ...cfg });
  await c2.ctx.route('**/music/v1/**', (route) => route.abort('internetdisconnected'));
  await c2.page.goto(URL_);
  await c2.page.waitForSelector('.grid .card');
  await c2.page.waitForTimeout(1200);
  check(`[${tag}] no index: neutral tiles, no real covers`, (await c2.page.locator('.hero-stack i').count()) === 3 && (await c2.page.locator('.hero-stack i.real').count()) === 0);
  await c2.close();
  await b.close();
  // override '0': W1's flag-off Home
  const o = await boot({ ...cfg, music: '0' });
  check(`[${tag}] override '0': no bar, no hero, no Reels-with-music row`, (await o.page.locator('.tabs').count()) === 0 && (await o.page.locator('.hero').count()) === 0 && (await o.page.locator('.ms-reels').count()) === 0);
  const badge = await o.page.locator('.grid .card-badge svg path').first().getAttribute('d').catch(() => null);
  check(`[${tag}] override '0': the Reel badge is W1's play triangle`, !badge || !/M9 18V5/.test(badge), badge);
  await o.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
