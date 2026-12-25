#!/usr/bin/env node
/*
 * The last fixes of basic editing, one part per fix. Against the dev server (npx vite --port 5199):
 *   node qa/word-fixes.mjs photo|undo|back|pull|tools|cancel [360|412]      (env URL, SHOTS=<dir outside the repo>)
 */
import './shell-on.mjs';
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

/** The picture is at rest within a moment of the tap: `t` never leaves the settled moment. */
const calm = async (tap, rest = true) => {
  if (rest) await still();
  await tap();
  let off = 0;
  for (let i = 0; i < 30; i++) (await pause(50), (off += (await at()) !== 3.2 ? 1 : 0));
  return off;
};
const NOTE = '[data-key=note]';
if (part === 'undo') {
  await open(BIRTHDAY, 'en', false);
  await tool(2);
  await word('note');
  await still();
  let r = await ring();
  await drag(r.cx, r.cy, 20, -40);
  for (const [n, t] of [[0, 'undo of a move'], [1, 'redo of a move']]) check(`${t}: no replay`, (await calm(() => undo(n))) <= 2);
  r = await rect('.w-grip.size');
  await drag(r.cx, r.cy, 20, 6);
  check('undo of a size: no replay', (await calm(() => undo())) <= 2);
  await page.locator('.w-acts .danger').click();
  await pause(3500);
  check('undo of Remove: no replay', (await calm(() => undo(), false)) <= 2);
  await undo(1);
  await pause(600);
  await undo();
  // the sheet closed: the settled moment first, then it plays on
  await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await pause(1500);
  await undo();
  await pause(250);
  check('sheet closed: undo shows the settled moment', (await at()) >= 3.2, String(await at()));
}
if (part === 'back') {
  await open(BIRTHDAY, 'en', false);
  await tool(2);
  await word('note', 'see you at eight');
  await still();
  const r = await ring();
  await drag(r.cx, r.cy, 20, -40);
  const there = await ring();
  await page.locator('.w-acts .danger').click();
  await pause(600);
  await page.locator('.w-back').click();
  await pause(900);
  const back = await ring();
  check('Put back brings removed words back', (await page.locator(NOTE).first().inputValue()) === 'see you at eight');
  check('... where they were', !!back && Math.abs(back.cx - there.cx) < 2 && Math.abs(back.cy - there.cy) < 2);
  await undo();
  await pause(500);
  check('... as one undo step', (await page.locator(NOTE).first().inputValue()) === '');
  await undo(1);
  await pause(500);
  await page.locator('.w-back').click();
  await pause(600);
  const home = await ring();
  check('Put back again: the place of the template', !!home && Math.abs(home.cy - r.cy) < 2 && !(await page.locator('.w-back').count()));
}
if (part === 'pull')
  for (const [lang, text] of [['en', 'many happy returns of the day my friend'], ['hi', 'जन्मदिन की ढेर सारी शुभकामनाएँ मेरे दोस्त']]) {
    await open(BIRTHDAY, lang);
    await tool(2);
    await word('note', text);
    await still();
    const r = await ring();
    const g = await rect('.w-grip.right');
    await drag(g.cx, g.cy, -r.w * 0.5, 0);
    await shot('pull-' + lang);
    const to = await ring();
    const c = await card();
    const note = (t) => page.locator('[role=status]:visible', { hasText: t }).count();
    // the area the words stay in ends at 87% of the picture (PLACE_AREA)
    const end = c.y + c.h * 0.87;
    check(`${lang}: the words wrap where they start`, to.h > r.h * 1.5 && to.w < r.w * 0.8, `${r.h.toFixed(0)} to ${to.h.toFixed(0)} high, ${r.w.toFixed(0)} to ${to.w.toFixed(0)} wide`);
    check(`${lang}: they go up only as far as they must`, to.b <= end + 4 && (Math.abs(to.y - r.y) < 2 || (to.y < r.y && Math.abs(to.b - end) < 5)), `top ${r.y.toFixed(0)} to ${to.y.toFixed(0)}, bottom ${to.b.toFixed(0)} of ${end.toFixed(0)}`);
    // moved just above the name, the new rows grow up, away from it, with no note (in Hindi the words above are close, so
    // the last 3 px come from the spare room below); a small drag onto it shows the note
    await drag(to.cx, to.cy, 0, -r.h * 2.6);
    await pause(3300);
    const q = await rect('.w-grip.right');
    const up = await ring();
    await drag(q.cx, q.cy, -r.w * 0.5, 0);
    await shot('pull-up-' + lang);
    const low = await ring();
    const over = lang === 'en' ? 'over other words' : 'दूसरे शब्दों';
    check(`${lang}: rows grow up, away from the name, the last stays`, low.h > r.h * 1.5 && Math.abs(low.b - up.b) < 4, `bottom ${up.b.toFixed(0)} to ${low.b.toFixed(0)}, ${low.h.toFixed(0)} high`);
    check(`${lang}: they stay clear of the name: no note`, (await note(over)) === 0);
    await pause(3300);
    await drag(low.cx, low.cy, 0, 12);
    check(`${lang}: dragged onto the name they show the note`, (await note(over)) > 0);
  }

if (part === 'tools')
  for (const lang of ['en', 'hi']) {
    await open(BIRTHDAY, lang, false);
    const was = await card();
    await tool(2);
    await word('note', 'see you\nat eight');
    await still();
    const r = await ring();
    await drag(r.cx, r.cy, 0, -40);
    await pause(700);
    await shot('tools-' + lang);
    /** A finger on the middle, top and bottom of it lands on it. */
    const hit = (q) => page.evaluate((s) => { const e = document.querySelector(s); if (s === '.w-back') e?.scrollIntoView({ block: 'center' }); const b = e?.getBoundingClientRect(); return b && { h: b.height, all: [2, b.height / 2, b.height - 2].every((y) => e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + y))) }; }, q);
    for (const q of ['.w-step', '.w-side button', '.w-acts .danger', '.w-back']) { const g = await hit(q); check(`${lang}: ${q} ${q === '.w-back' ? 'takes' : 'in sight without scrolling,'} 44 px`, !!g && g.all && g.h >= 44, JSON.stringify(g)); }
    const now = await card();
    check(`${lang}: the post keeps its size`, Math.abs(now.h - (was.h)) < 1, `${was.h.toFixed(0)} to ${now.h.toFixed(0)}`);
  }

if (!st.n) console.log("parts: photo undo back pull tools cancel");
console.log(`${part} ${w}: ${st.n - st.bad}/${st.n} ok`);
clearTimeout(hung);
await browser.close();
process.exit(st.bad ? 1 : 0);
