/*
 * Music W3a, back and history (AC-A6, features/music-w3.md §3.8). Against a built site (npm run build && npx vite preview --port 4173).
 *   node qa/music-back.mjs
 * Both the browser's back (history.back) and the Android button (window.__capApp.backButton, as in qa/back.mjs) are pressed for each row.
 */
import { boot, index, makeChecker, openMusic } from './music-common.mjs';

const { st, check } = makeChecker();
const DHOL = 'punjabi-dhol-bounce';

for (const how of ['browser', 'android']) {
  const b = await boot({ tab: true });
  const { page } = b;
  const back = async () => {
    if (how === 'android') await page.evaluate(() => window.__capApp.backButton());
    else await page.evaluate(() => history.back());
    await page.waitForTimeout(900);
  };
  const stateTab = () => page.evaluate(() => history.state?.tab ?? null);
  const hlen = () => page.evaluate(() => history.length);
  const musicUp = () => page.locator('.ms-tab:not([hidden])').count();
  const homeUp = () => page.locator('.home:not([hidden]) .grid .card').count();
  const songUp = () => page.locator('.ms-song .rl-split').count();
  const row = (id) => page.locator(`.ms-row[data-song="own:${id}"] .ms-hit`);
  const T = (s) => `[${how}] ${s}`;

  const len0 = await hlen();
  check(T('Music has one history entry'), (await stateTab()) === 'music');

  // song sheet: back closes it
  await row(DHOL).click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await back();
  check(T('Back closes the song sheet, Music stays with its entry'), (await page.locator('.ms-sheet').count()) === 0 && (await musicUp()) && (await stateTab()) === 'music' && (await hlen()) === len0);
  check(T('...the page is unlocked'), (await page.evaluate(() => getComputedStyle(document.body).position)) !== 'fixed');
  // scrim tap closes it too
  await row(DHOL).click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await page.mouse.click(195, 60);
  await page.waitForTimeout(600);
  check(T('a tap on the scrim closes the song sheet'), (await page.locator('.ms-sheet').count()) === 0 && (await musicUp()));

  // Templates for this song: scroll kept (full list), then search kept
  const useSong = async (id) => {
    await row(id).click();
    await page.waitForSelector('.ms-sheet');
    await page.waitForTimeout(500);
    await page.locator('.ms-sheet .primary.wide').click();
    await page.waitForSelector('.ms-song .rl-split');
  };
  const KIRTAN = 'festive-kirtan-rush';
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForTimeout(300);
  const y0 = await page.evaluate(() => Math.round(scrollY));
  await useSong(KIRTAN);
  check(T('Use this song pushed one entry {tab, song}'), (await hlen()) === len0 + 1 && (await page.evaluate(() => history.state?.song)) === 'own:' + KIRTAN);
  check(T('the tab bar is not shown on Templates for this song'), (await page.locator('.tabs').count()) === 0);
  await back();
  check(T('Back from Templates for this song returns to Music'), (await musicUp()) && !(await songUp()) && (await hlen()) === len0 + 1);
  const y1 = await page.evaluate(() => Math.round(scrollY));
  check(T('...scroll restored to +-2 px'), y0 > 100 && Math.abs(y1 - y0) <= 2, `${y0} -> ${y1}`);
  await page.locator('.ms-search input').fill('dhol');
  await page.waitForTimeout(300);
  await useSong(DHOL);
  await back();
  check(T('...search kept (2 results for "dhol")'), (await page.locator('.ms-search input').inputValue()) === 'dhol' && (await page.locator('.ms-tab:not([hidden]) .ms-row').count()) === 2);
  await page.locator('.ms-search input').fill('');
  await page.locator('.ms-seg button').nth(1).click();
  await page.waitForTimeout(300);
  await page.locator('.ms-seg button').nth(0).click();
  await page.waitForTimeout(300);

  // a refresh on a {song} entry: resolves -> the screen; unknown -> back
  await row(DHOL).click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await page.locator('.ms-sheet .primary.wide').click();
  await page.waitForSelector('.ms-song .rl-split');
  await page.reload();
  await page.waitForSelector('.ms-song .rl-split', { timeout: 15000 });
  check(T('a refresh on a {song} entry shows Templates for this song'), (await songUp()) === 1);
  await page.evaluate(() => history.replaceState({ tab: 'music', song: 'own:no-such-song' }, ''));
  await page.reload();
  await page.waitForSelector('.ms-tab:not([hidden]) .ms-row', { timeout: 15000 });
  await page.waitForTimeout(800);
  check(T('a refresh on a song that no longer resolves goes back to Music'), (await musicUp()) && !(await songUp()), `state ${JSON.stringify(await page.evaluate(() => history.state))}`);

  // tab hopping leaves history.length unchanged (W1 AC3c); Music -> back -> Templates -> minimise (android)
  // (one hop first: the forward entries left by the steps above are dropped by the first push)
  await page.locator('.tabs button').nth(0).click();
  await page.waitForTimeout(500);
  await page.locator('.tabs button').nth(1).click();
  await page.waitForTimeout(500);
  const hl = await hlen();
  for (let i = 0; i < 3; i++) {
    await page.locator('.tabs button').nth(0).click();
    await page.waitForTimeout(500);
    await page.locator('.tabs button').nth(1).click();
    await page.waitForTimeout(500);
  }
  check(T('tab hopping leaves history.length unchanged'), (await hlen()) === hl, `${hl} -> ${await hlen()}`);
  await back();
  check(T('Back from Music is the Templates tab'), (await homeUp()) > 0 && !(await musicUp()));
  if (how === 'android') {
    const m0 = await page.evaluate(() => window.__capApp.minimized);
    await back();
    check(T('...and back on Templates minimises the app'), (await page.evaluate(() => window.__capApp.minimized)) === m0 + 1);
  }
  check(T('0 console errors'), b.errors.length === 0, b.errors.join(' | ').slice(0, 300));
  await b.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
