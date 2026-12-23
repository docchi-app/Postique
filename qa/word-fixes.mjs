#!/usr/bin/env node
/*
 * The last fixes of basic editing, one part per fix. Against the dev server (npx vite --port 5199):
 *   node qa/word-fixes.mjs photo|undo|back|pull|tools|cancel [360|412]      (env URL, SHOTS=<dir outside the repo>)
 */
import { chromium, makeChecker, photos } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const part = process.argv[2];
const w = Number(process.argv[3] || 360);
const h = w === 360 ? 640 : 915;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let page, touch;
const hung = setTimeout(() => (console.log('FAIL gave up after 80 s'), process.exit(1)), 80000);
const pause = (ms) => page.waitForTimeout(ms);
const rect = (q) => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const card = () => rect('.preview canvas');
const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}-${w}.png` });
const tool = async (n) => ((await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count()) || (await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click()), await pause(700));
const undo = (n = 0) => page.locator('.v2-hist button').nth(n).click();
const toolName = () => page.locator('.v2-bar .v2-tool.on').innerText();
const drag = async (x, y, dx, dy, end = 'touchEnd') => {
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]), await pause(20));
  await touch(end);
  await pause(500);
};
const word = async (key, text) => {
  const f = page.locator(`[data-key=${key}]`).first();
  if (text !== undefined) await f.fill(text);
  await f.focus();
  await page.evaluate(() => document.activeElement.blur());
  await pause(900);
};
const at = () => page.evaluate(() => Number(document.querySelector('.preview canvas').dataset.t));
const still = () => page.waitForFunction(() => document.querySelector('.preview canvas').dataset.t === '3.20000', null, { timeout: 8000 });
const look = () => page.evaluate(() => document.querySelector('.preview canvas').toDataURL());
async function open(name, lang = 'en', photo = true) {
  await page?.context().close();
  page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => check('no page error', false, String(e)));
  const cdp = await page.context().newCDPSession(page);
  touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await page.goto(process.env.URL || 'http://localhost:5199/');
  await page.evaluate((l) => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', 'personal'), localStorage.setItem('postique.dev.hooks', '1')), lang);
  await page.reload();
  await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: name }) }).first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(1000);
  if (!photo) return;
  await tool(1);
  await page.locator('input[type=file][multiple]').first().setInputFiles([photos[3]]);
  await pause(2500);
  if (!(await page.locator('.h-actions:visible').count())) await page.locator('.h-thumb:not(.spare):visible').first().click();
  await pause(900);
}
const BIRTHDAY = /^(Birthday wish|बर्थडे विश|जन्मदिन की बधाई)$/i;

if (part === 'photo')
  for (const [name, spots] of [[BIRTHDAY, [0.35, 0.45, 0.55, 0.65]], [/^Solo cover$/, [0.35, 0.5]]]) {
    await open(name);
    for (const y of spots) {
      const c = await card();
      const before = await look();
      const tools = await toolName();
      await drag(c.cx, c.y + c.h * y, 24, 18);
      const crop = await page.locator('.put-back:visible').count();
      check(`${name}: a drag at ${y * 100} % moves the photo`, (await toolName()) === tools && crop > 0 && (await look()) !== before, await toolName());
      if (crop) await page.locator('.put-back:visible').first().click();
      else await tool(1);
      await pause(500);
      if (!(await page.locator('.h-actions:visible').count())) await page.locator('.h-thumb:not(.spare):visible').first().click();
      await pause(500);
    }
  }
if (part === 'cancel') {
  await open(BIRTHDAY);
  const steps = await page.locator('.v2-hist button').first().isDisabled();
  const c = await card();
  const before = await look();
  await drag(c.cx, c.y + c.h * 0.65, 24, 18, 'touchCancel');
  check('a cancelled drag leaves the photo where it was', !(await page.locator('.put-back:visible').count()) && (await look()) === before);
  await undo();
  await pause(900);
  check('... and is no undo step', !(await page.locator('.h-actions:visible').count()), `undo was off before: ${steps}`);
}

if (!st.n) console.log("parts: photo undo back pull tools cancel");
console.log(`${part} ${w}: ${st.n - st.bad}/${st.n} ok`);
clearTimeout(hung);
await browser.close();
process.exit(st.bad ? 1 : 0);
