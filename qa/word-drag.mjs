#!/usr/bin/env node
/*
 * Drag the words with a finger (basic-editing spec, Accept 3a: 6, 7, 9 to 12, and undo). Against the dev server:
 *   npx vite --port 5199 ; node qa/word-drag.mjs [360] [412]        (env URL, SHOTS=<dir outside the repo>)
 */
import { chromium, makeChecker } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://localhost:5199/';
const { st, check } = makeChecker();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
for (const [w, h, lang] of [[360, 640, 'en'], [412, 915, 'hi']]) {
  if (process.argv[2] && !process.argv.includes(String(w))) continue;
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', (e) => check('no page error', false, String(e)));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const pause = (ms) => page.waitForTimeout(ms);
  const tag = (t) => `${w} ${lang}: ${t}`;
  const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}-${w}-${lang}.png` });
  const open = async (name) => {
    await page.goto(URL_);
    await page.evaluate((l) => (localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', 'personal')), lang);
    await page.reload();
    await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: name }) }).first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(1500);
  };
  const tool = async (n) => {
    if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
    await pause(900);
  };
  /** The ring round the selected words: on screen (cx, cy) and in design units. */
  const ring = () =>
    page.evaluate(() => {
      const e = document.querySelector('.v2-outline.words');
      const c = document.querySelector('.v2 .preview').getBoundingClientRect();
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const k = 360 / c.width;
      return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, x: (r.x - c.x) * k + 4, y: (r.y - c.y) * k + 4, w: r.width * k - 8, h: r.height * k - 8, k };
    });
  const key = () => page.evaluate(() => document.querySelector('.fields .field.cur [data-key]')?.dataset.key);
  const drag = async (x, y, dx, dy, { stop, steps = 8 } = {}) => {
    await touch('touchStart', [x, y]);
    for (let i = 1; i <= steps; i++) (await touch('touchMove', [x + (dx * i) / steps, y + (dy * i) / steps]), await pause(20));
    if (stop) await stop();
    await touch('touchEnd');
    await pause(500);
  };
  const near = (a, b, by = 1) => !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) <= by;
  const say = (r) => (r ? `${r.x.toFixed(1)},${r.y.toFixed(1)}` : 'no ring');
  const finds = () => page.evaluate(async () => (await import('/src/engine/placed.ts')).placeStats.finds);
  const undo = (n) => page.locator('.v2-hist button').nth(n);

  await open(/^(Birthday wish|बर्थडे विश)$/i);
  await tool(2);
  await page.locator('[data-key=note]').first().focus();
  await page.evaluate(() => document.activeElement.blur());
  await pause(700);
  const home = await ring();
  await tool(1);
  await page.touchscreen.tap(home.cx, home.cy);
  await pause(900);
  check(tag('9 a tap picks the words at home'), (await key()) === 'note', await key());
  await page.evaluate(() => document.activeElement.blur());
  await pause(500);
  let r = await ring();
  const n0 = await finds();
  const scroll0 = await page.evaluate(() => scrollY);
  await drag(r.cx, r.cy, 17, -61, {
    stop: async () => {
      check(tag('the box shows under the finger'), await page.evaluate(() => getComputedStyle(document.querySelector('.v2-outline.words')).opacity === '1' && getComputedStyle(document.querySelector('.v2-outline.words')).position === 'absolute'));
      await shot('drag');
    },
  });
  const at = await ring();
  check(tag('12 no dry run during a drag'), (await finds()) === n0);
  check(tag('no page scroll'), (await page.evaluate(() => scrollY)) === scroll0);
  check(tag('moved with the finger, within the snap'), Math.abs(at.x - r.x - 17 * r.k) <= 6.5 && Math.abs(at.y - r.y + 61 * r.k) <= 6.5, `${say(r)} to ${say(at)}`);
  await shot('moved');
  await undo(0).click();
  await pause(500);
  check(tag('undo takes the whole drag back'), near(await ring(), r));
  await undo(1).click();
  await pause(500);
  check(tag('redo'), near(await ring(), at));
  await tool(1);
  await page.touchscreen.tap(at.cx, at.cy);
  await pause(900);
  check(tag('9 a tap picks the same words after the move'), (await key()) === 'note', await key());
  await page.evaluate(() => document.activeElement.blur());
  await pause(500);
  for (const [dx, dy] of [[-400, -700], [400, -700], [400, 700], [-400, 700]]) {
    r = await ring();
    await drag(r.cx, r.cy, dx, dy, { steps: 4 });
    const c = await ring();
    check(tag('7 inside the limits'), c.x >= 11.4 && c.x + c.w <= 348.6 && c.y >= 82.6 && c.y + c.h <= 557.4, say(c));
  }
  await page.locator('.w-back').click();
  await pause(500);
  check(tag('Put back'), near(await ring(), home) && !(await page.locator('.w-back').count()), say(await ring()));
  r = await ring();
  await touch('touchStart', [r.cx, r.cy]);
  await pause(400);
  check(tag('no compare while words are selected'), !(await page.locator('.badge.show').count()));
  await touch('touchCancel');

  await open(/^(Trip ticket|Boarding pass|ट्रिप टिकट)$/i);
  await tool(2);
  await pause(400);
  r = await ring();
  check(tag('10 the note shows'), (await page.locator('.w-fixed').count()) === 1);
  await shot('locked');
  await drag(r.cx, r.cy, 0, 60);
  check(tag('10 locked words stay'), near(await ring(), r, 0.5));
}
await browser.close();
console.log(st.bad ? `${st.bad} FAILED of ${st.n}` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
