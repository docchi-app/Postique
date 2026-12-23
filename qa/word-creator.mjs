#!/usr/bin/env node
/*
 * Words moved by hand in Creator posts. Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/word-creator.mjs 360|412 <template id> [slide] [field]   (SHOTS=<dir outside the repo>)
 */
import { addPhotos, launch, makeChecker, URL_ } from './drafts-lib.mjs';
import { openDraftCard } from './drafts-ui.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const id = process.argv[3] || 'cr-newin';
const on = Number(process.argv[4] || 0);
const { page, errors, close } = await launch({ w, h: w === 360 ? 640 : 915, dpr: process.env.SHOTS ? 2 : 1, lang: 'en' });
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${id}: ${t}`, good, extra);
const rect = (q) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const near = (a, b, by = 2) => !!a && !!b && ['cx', 'cy', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= by);
const say = (r) => (r ? [r.cx, r.cy, r.w, r.h].map((v) => v.toFixed(0)).join(',') : 'no ring');
const glide = async (at) => {
  for (let i = 0; i <= 8; i++) (await touch(i ? 'touchMove' : 'touchStart', ...at(i / 8)), await pause(20));
  await touch('touchEnd');
  await pause(900);
};
const hist = async (n) => (await page.locator('.v2-hist button').nth(n).click(), await pause(700));
const words = async () => ((await page.locator('.v2-bar .v2-tool:nth-child(2).on').count()) || (await page.locator('.v2-bar .v2-tool:nth-child(2)').click()), await pause(1200));
const goTo = async () => { const c = page.locator('.pchip[aria-pressed]:not(.tog)'); if (await c.count()) (await c.nth(on).click(), await pause(1100)); };
const tap = async (r) => (await page.touchscreen.tap(r.cx, r.cy), await pause(500), await page.evaluate(() => document.activeElement?.blur()), await pause(1000));
const shot = async (n) => process.env.SHOTS && (await page.screenshot({ path: `${process.env.SHOTS}/${id}-${w}-${n}.png` }));

await page.goto(URL_);
await page.evaluate(() => { localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.dev.hooks', '1'); localStorage.setItem('postique.homeSide', 'creator'); });
await page.reload();
await page.locator(`[data-tid^="${id}"]`).first().click({ timeout: 15000 });
await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
await addPhotos(page, 4);
await pause(1500);
await words();
await goTo();
// a new post has empty boxes: the first that is not a price
const box = page.locator(process.argv[5] ? `.v2 [data-key="${process.argv[5]}"]` : '.v2 .words [data-key]:not([data-key$="price"])').first();
await box.fill('Blue cotton kurta set');
await page.evaluate(() => document.activeElement?.blur());
await pause(1500);
let home = await ring();
ok('Words open: a ring', !!home, say(home));
await tap(home);
home = await ring();
ok('a tap selects: handles', (await page.locator('.w-grip').count()) > 0, say(home));
await shot('home');
const dy = home.cy > (await rect('.preview')).cy ? -30 : 30;
await glide((t) => [[home.cx + 14 * t, home.cy + dy * t]]);
const moved = await ring();
ok('drag moves', Math.abs(moved.cy - home.cy) > 8, `${say(home)} to ${say(moved)}`);
await glide((t) => [[moved.cx - 20 - 8 * t, moved.cy], [moved.cx + 20 + 8 * t, moved.cy]]);
const big = await ring();
ok('pinch sizes', Math.abs(big.h - moved.h) > 1, `${say(moved)} to ${say(big)}`);
let last = big;
if (await page.locator('.w-grip.right').count()) {
  const g = await rect('.w-grip.right');
  await glide((t) => [[g.cx - big.w * 0.45 * t, g.cy]]);
  last = await ring();
  ok('side pull wraps', last.h > big.h * 1.3, `${say(big)} to ${say(last)}`);
}
await shot('moved');
await hist(0);
ok('undo', near(await ring(), last === big ? moved : big), say(await ring()));
await hist(1);
ok('redo', near(await ring(), last), say(await ring()));
await pause(2500);
await page.goto(URL_);
await page.waitForSelector('.dc[data-draft], .grid .card');
await pause(900);
await openDraftCard(page, 0);
await page.waitForSelector('.editor.v2 .a-sheet');
await pause(1500);
await words();
await goTo();
await box.focus();
await page.evaluate(() => document.activeElement?.blur());
await pause(1000);
ok('reopened: same place', near(await ring(), last), say(await ring()));
ok('no errors', !errors.length, errors.slice(0, 2).join(' | ').slice(0, 300));
await close();
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
