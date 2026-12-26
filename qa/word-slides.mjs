#!/usr/bin/env node
/*
 * Words on the picture in carousels (basic-editing spec, slice 4, rules 5, 6, 8, 13). Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/word-slides.mjs 360|412 hands|undo|ten|locked   (SHOTS=<dir outside the repo>)
 * 412 runs in Hindi. The parts can run side by side, 3 at most.
 */
import './shell-on.mjs';
import { addPhotos, launch, makeChecker, openCard, readDb, URL_ } from './drafts-lib.mjs';
import { openDraftCard } from './drafts-ui.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const part = process.argv[3] || 'hands';
const [h, lang] = w === 360 ? [640, 'en'] : [915, 'hi'];
const { page, errors, close } = await launch({ w, h, dpr: part === 'sheet' ? 2 : 1, lang });
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${lang}: ${t}`, good, extra);
const rect = (q) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const knobs = () => page.locator('.w-grip').count();
const slide = () => page.evaluate(() => [...document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')].findIndex((b) => b.classList.contains('on')));
const slides = () => page.locator('.pchip[aria-pressed]:not(.tog)').count();
const goTo = async (i) => (await page.locator('.pchip[aria-pressed]:not(.tog)').nth(i).click(), await pause(1100));
const near = (a, b, by = 1.5) => !!a && !!b && ['cx', 'cy', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= by);
const say = (r) => (r ? [r.cx, r.cy, r.w, r.h].map((v) => v.toFixed(0)).join(',') : 'no ring');
const drag = async (x, y, dx, dy, wait = 900) => {
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]), await pause(20));
  await touch('touchEnd');
  await pause(wait);
};
const pinch = async (r, to) => {
  const at = (d) => [[r.cx - d, r.cy], [r.cx + d, r.cy]];
  await touch('touchStart', at(20)[0]);
  await touch('touchStart', ...at(20));
  for (let i = 1; i <= 8; i++) (await touch('touchMove', ...at(20 + ((to - 20) * i) / 8)), await pause(20));
  await touch('touchEnd');
  await pause(600);
};
const words = async () => (await page.locator('.v2-bar .v2-tool:nth-child(2).on').count()) || (await page.locator('.v2-bar .v2-tool:nth-child(2)').click(), await pause(900));
const blur = async () => (await page.evaluate(() => document.activeElement?.blur()), await pause(700));
const tapAt = async (r) => (await page.touchscreen.tap(r.cx, r.cy), await pause(500), await blur());
/** Selects a field by its text box. */
const pick = async (key) => (await page.locator(`[data-key="${key}"]`).first().focus(), await pause(300), await blur(), await pause(500));
const hist = async (n) => (await page.locator('.v2-hist button').nth(n).click(), await pause(700));
const keys = () => page.evaluate(() => [...document.querySelectorAll('.v2 [data-key]')].map((e) => e.dataset.key));
const shown = (key) => page.evaluate((k) => document.querySelector(`.v2 [data-key="${k}"]`)?.value, key);
const open = async (name) => {
  await page.goto(URL_);
  await page.evaluate(() => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.dev.hooks', '1')));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openCard(page, name);
};
const ALBUM = /^(Album pages|एल्बम के पन्ने)$/;
const TORN = /^(Torn paper|फटा काग़ज़)$/;

if (part === 'hands') {
  await open(ALBUM);
  await words();
  const last = (await slides()) - 1;
  for (const i of [0, 1, last]) {
    await goTo(i);
    const at = Math.round(w * 0.4) * (i === last ? -1 : 1);
    // the longest words of the slide: on very small ones the handles lie under both fingers of a pinch
    let r;
    if (i === 1) {
      const best = (await Promise.all((await keys()).filter((k) => k.startsWith('b1.')).map(async (k) => [k, (await shown(k))?.length ?? 0]))).sort((a, b) => b[1] - a[1])[0][0];
      await pick(best);
      r = await ring();
      await goTo(2);
      await goTo(1);
      ok('slide 1: back on the slide, nothing is selected', !(await knobs()));
    } else {
      // Nothing is selected until a tap (B1): select once to find the words, then let go by changing the tool (B5).
      ok(`slide ${i}: words open, not selected: no ring, no handles`, !(await ring()) && !(await knobs()), say(await ring()));
      await pick(i ? 'close' : 'title');
      r = await ring();
      ok(`slide ${i}: its words can be selected`, !!r, say(r));
      await page.locator('.v2-bar .v2-tool:nth-child(1)').click();
      await pause(900);
      await words();
    }
    await drag(r.cx + (at < 0 ? -10 : 10), r.cy, -at, 0);
    ok(`slide ${i}: a swipe from the words turns the slide`, (await slide()) === i + Math.sign(at), await slide());
    await goTo(i);
    await tapAt(r);
    const home = await ring();
    ok(`slide ${i}: a tap selects`, (await knobs()) > 0 && (await slide()) === i, say(home));
    const dy = home.cy > h * 0.28 ? -26 : 26;
    await drag(home.cx, home.cy, 14, dy);
    const moved = await ring();
    ok(`slide ${i}: a drag moves the words, not the strip`, !!moved && Math.abs(moved.cy - home.cy) > 8 && (await slide()) === i, `${say(home)} to ${say(moved)}`);
    await drag(moved.cx, moved.cy, 60, 0);
    ok(`slide ${i}: sideways too`, (await slide()) === i && !!(await knobs()), say(await ring()));
    await hist(0);
    ok(`slide ${i}: undo`, near(await ring(), moved), say(await ring()));
    // very small words: both fingers land on the handles, and that is a pinch too
    if (moved.w < 60) {
      const [l, rr] = [await rect('.w-grip.left'), await rect('.w-grip.right')];
      const [from, to] = [(rr.cx - l.cx) / 2, (rr.cx - l.cx) / 2 + 22];
      const at = (d) => [[(l.cx + rr.cx) / 2 - d, l.cy], [(l.cx + rr.cx) / 2 + d, rr.cy]];
      await touch('touchStart', at(from)[0]);
      await touch('touchStart', ...at(from));
      for (let k = 1; k <= 8; k++) (await touch('touchMove', ...at(from + ((to - from) * k) / 8)), await pause(20));
      await touch('touchEnd');
      await pause(600);
    } else await pinch(moved, 32);
    const big = await ring();
    ok(`slide ${i}: sized by a pinch${moved.w < 60 ? ' on the handles' : ''}`, !!big && big.h > moved.h * 1.1 && (await slide()) === i, `${say(moved)} to ${say(big)}`);
    if (big.w > 90 && (await page.locator('.w-grip.right').count())) {
      const g = await rect('.w-grip.right');
      await drag(g.cx, g.cy, -big.w * 0.35, 0);
      const thin = await ring();
      ok(`slide ${i}: a side pull wraps`, thin.w < big.w - 4 && Math.abs(thin.x - big.x) < 2, `${say(big)} to ${say(thin)}`);
    }
    await page.locator('.w-back').first().click();
    await pause(700);
    ok(`slide ${i}: Put back`, near(await ring(), home, 2), `${say(home)} now ${say(await ring())}`);
    const c = await rect('.preview');
    const now = await ring();
    const y = now.cy > c.cy ? c.y + c.h * 0.2 : c.y + c.h * 0.8;
    const top = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 60), [c.cx, y]);
    await drag(c.cx + Math.sign(at) * 40, y, -at, 0);
    ok(`slide ${i}: a swipe beside the words turns the slide and lets go`, (await slide()) !== i && !(await knobs()), `${await slide()}, ${top}, y ${y | 0}, words ${say(now)}`);
  }
  await goTo(1);
  await page.locator('button.a-whole, .pchip.tog').first().click();
  await pause(1100);
  ok('whole strip: no ring', !(await page.locator('.v2-outline').count()));
  const c = await rect('.preview canvas');
  await page.touchscreen.tap(c.cx - 2, c.cy);
  await pause(1100);
  ok('whole strip: a tap opens a slide', (await page.locator('[aria-pressed=true].a-whole, [aria-pressed=true].tog').count()) === 0 && !(await knobs()));
}

if (part === 'undo') {
  await open(ALBUM);
  await words();
  await goTo(3);
  const key = (await keys()).find((k) => k.startsWith('b3.'));
  const text = await shown(key);
  await pick(key);
  const home = await ring();
  await drag(home.cx, home.cy, 20, home.cy > h * 0.28 ? -24 : 24);
  const moved = await ring();
  ok('moved', !near(moved, home, 6), `${say(home)} to ${say(moved)}`);
  await page.locator('.w-acts .danger').click();
  await pause(700);
  ok('Remove', (await shown(key)) === '' && !(await ring()));
  await page.locator('.w-back').first().click();
  await pause(900);
  ok('Put back brings the words where they were', (await shown(key)) === text && near(await ring(), moved), say(await ring()));
  const n = await slides();
  const rm = page.locator('.pchip.add.rm');
  if ((await rm.getAttribute('aria-disabled')) === 'true') (await page.locator('.pchip.add:not(.rm)').click(), await pause(900), await goTo(3));
  const many = await slides();
  await rm.click();
  await pause(1100);
  ok('slide removed', (await slides()) === many - 1, `${n}, ${many}`);
  await hist(0);
  await goTo(3);
  await pick(key);
  ok('undo: the slide and its place', (await slides()) === many && near(await ring(), moved), say(await ring()));
  for (let i = 0; i < 12 && (await page.locator('.v2-hist button').nth(0).isEnabled()); i++) await hist(0);
  await goTo(3);
  await pick(key);
  ok('undo all: at home', near(await ring(), home), say(await ring()));
  for (let i = 0; i < 12 && (await page.locator('.v2-hist button').nth(1).isEnabled()); i++) await hist(1);
  ok('redo all: slide removed again', (await slides()) === many - 1);
}

if (part === 'ten') {
  await open(ALBUM);
  await addPhotos(page, 3);
  for (let i = 0; i < 12 && (await slides()) < 10; i++) (await page.locator('.pchip.add:not(.rm)').click(), await pause(700));
  ok('ten slides', (await slides()) === 10, await slides());
  await words();
  await goTo(8);
  const key = (await keys()).find((k) => k.startsWith('b8.'));
  await pick(key);
  const home = await ring();
  await drag(home.cx, home.cy, 20, home.cy > h * 0.28 ? -24 : 24);
  const moved = await ring();
  ok('b8 moved', !near(moved, home, 6), `${key} ${say(home)} to ${say(moved)}`);
  await pause(2500);
  const db = JSON.stringify(await readDb(page)).replaceAll('\\', '');
  ok('stored under its slide', new RegExp(`"place":\\{"":\\{"${key.replace('.', '\\.')}":`).test(db));
  await page.goto(URL_);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await pause(900);
  await openDraftCard(page, 0);
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(1500);
  await words();
  await goTo(8);
  await pick(key);
  ok('reopened: same place', (await slides()) === 10 && near(await ring(), moved), say(await ring()));
}

if (part === 'locked') {
  await open(TORN);
  await words();
  await goTo(0);
  const key = (await keys()).find((k) => k === 'title');
  await pick(key);
  const r = await ring();
  ok('locked words: a ring, no handles', !!r && !(await knobs()), say(r));
  await drag(r.cx, r.cy, 0, 40, 250);
  const note = lang === 'hi' ? 'ये शब्द अपनी जगह पर ही रहते हैं' : 'These words stay on their shape';
  const seen = await page.evaluate((n) => document.body.innerText.split(n).length - 1, note);
  ok('locked words: a note says so', seen >= 1 && near(await ring(), r), seen);
  await page.locator(`[data-key="${key}"]`).first().fill(lang === 'hi' ? 'नया शीर्षक' : 'New title');
  await pause(900);
  ok('locked words: typing works', !!(await ring()) && !near(await ring(), r, 1), say(await ring()));
}
ok('no errors', !errors.length, errors.slice(0, 2).join(' | '));
await close();
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
