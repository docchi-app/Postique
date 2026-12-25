#!/usr/bin/env node
/*
 * Turning words: the handle, two fingers, the slider, and what the other handles do on turned words. Against the dev server:
 *   npx vite --port 5199 ; node qa/word-turn.mjs 360|412 hands|twist|sheet   (env URL, SHOTS=<dir outside the repo>)
 */
import './shell-on.mjs';
import { createHash } from 'node:crypto';
import { chromium, makeChecker, photos } from './drafts-lib.mjs';
import { openDraftCard } from './drafts-ui.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const part = process.argv[3] || 'hands';
const [h, lang] = w === 360 ? [640, 'en'] : [915, 'hi'];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
page.on('pageerror', (e) => check('no page error', false, String(e)));
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${lang}: ${t}`, good, extra);
const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}-${w}-${lang}.png` });
const tool = async (n) => {
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
  await pause(700);
};
const rect = (sel) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, sel);
const ring = () => rect('.v2-outline.words');
const slider = async () => Number(await page.locator('.w-size input').inputValue());
const undo = async (n = 0) => (await page.locator('.v2-hist button').nth(n).click(), await pause(450));
const drag = async (x, y, dx, dy, steps = 8) => {
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= steps; i++) (await touch('touchMove', [x + (dx * i) / steps, y + (dy * i) / steps]), await pause(20));
  await touch('touchEnd');
  await pause(450);
};
const near = (a, b, by = 1.5) => !!a && !!b && ['cx', 'cy', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= by);
const say = (r) => (r ? [r.cx, r.cy, r.w, r.h].map((v) => v.toFixed(0)).join(',') : 'no ring');
const word = async (key, text) => {
  const f = page.locator(`[data-key=${key}]`).first();
  if (text !== undefined) await f.fill(text);
  await f.focus();
  await page.evaluate(() => document.activeElement.blur());
  await pause(800);
};
/** The settled picture (Words open), as a hash. New words, photos and colours play once first, so the canvas must say it stands at the still moment (`at`; null: a picked photo holds a moment of its own). */
const picture = async (at = STILL) => {
  await pause(600);
  let a = '';
  let was = '';
  for (let i = 0; i < 60; i++) {
    const [t, url] = await page.evaluate(() => { const c = document.querySelector('.preview canvas'); return [c.dataset.t, c.toDataURL()]; });
    const b = (at ? t === at : t === was) && createHash('md5').update(url).digest('hex');
    if (b && a === b) return b;
    [a, was] = [b, t];
    await pause(120);
  }
  throw new Error(`the picture never settled: at ${was}`);
};
/** STILL_TIME of render.ts, as LiveCanvas publishes it. */
const STILL = '3.20000';
const LONG = lang === 'hi' ? 'जन्मदिन की ढेर सारी शुभकामनाएँ' : 'many happy returns of the day';

await page.goto(process.env.URL || 'http://localhost:5199/');
// ladderPrefetch off: the photo is drawn from the right shrunk copy, as in a saved file, not from whichever one idle time has made so far
await page.evaluate((l) => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', 'personal'), localStorage.setItem('postique.dev.hooks', '1')), lang);
await page.reload();
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^(Birthday wish|बर्थडे विश|जन्मदिन की बधाई)$/i }) }).first().click();
await page.waitForSelector('.editor.v2 .a-sheet');
await pause(1200);

/** The ring as it lies: its turn, its middle and its straight size, and where its four corners are on the screen. */
const lie = () => page.evaluate(() => {
  const e = document.querySelector('.v2-outline.words');
  if (!e) return null;
  const b = e.getBoundingClientRect();
  const r = Number(/rotate\(([-\d.]+)deg/.exec(e.style.transform)?.[1] ?? 0);
  const [w, h, cx, cy, t] = [e.offsetWidth, e.offsetHeight, b.x + b.width / 2, b.y + b.height / 2, (r * Math.PI) / 180];
  const at = (x, y) => [cx + x * w * Math.cos(t) - y * h * Math.sin(t), cy + x * w * Math.sin(t) + y * h * Math.cos(t)];
  return { r, w, h, cx, cy, left: at(-0.5, 0), right: at(0.5, 0), tl: at(-0.5, -0.5), tr: at(0.5, -0.5) };
});
const tell = (q) => (q ? `turn ${q.r} at ${q.cx.toFixed(0)},${q.cy.toFixed(0)} size ${q.w}x${q.h}` : 'no ring');
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** The handle goes round the middle by `deg`. */
const swing = async (deg, steps = 12) => {
  const q = await lie();
  const g = await rect('.w-grip.turn');
  const [R, a0] = [Math.hypot(g.cx - q.cx, g.cy - q.cy), Math.atan2(g.cy - q.cy, g.cx - q.cx)];
  await touch('touchStart', [g.cx, g.cy]);
  for (let i = 1; i <= steps; i++) {
    const a = a0 + (deg * Math.PI * i) / steps / 180;
    await touch('touchMove', [q.cx + R * Math.cos(a), q.cy + R * Math.sin(a)]);
    await pause(25);
  }
  await touch('touchEnd');
  await pause(450);
};
/** Two fingers round (x, y): from a to b degrees, from r0 to r1 px. */
const twist = async (x, y, a, b, r0 = 45, r1 = r0) => {
  const at = (i) => { const [t, r] = [((a + (b - a) * i) * Math.PI) / 180, r0 + (r1 - r0) * i]; return [[x - r * Math.cos(t), y - r * Math.sin(t)], [x + r * Math.cos(t), y + r * Math.sin(t)]]; };
  await touch('touchStart', at(0)[0]);
  await touch('touchStart', ...at(0));
  for (let i = 1; i <= 16; i++) (await touch('touchMove', ...at(i / 16)), await pause(20));
  await touch('touchEnd');
  await pause(450);
};
/** Every handle whole on the screen, inside the preview, and on top of what is there. */
const reach = async (name) => {
  const bad = await page.evaluate(() => {
    const p = document.querySelector('.preview').getBoundingClientRect();
    return ['size', 'turn'].filter((h) => {
      const r = document.querySelector('.w-grip.' + h).getBoundingClientRect();
      const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
      return x < 12 || x > innerWidth - 12 || y < 0 || y > innerHeight || y < p.y - 60 || document.elementFromPoint(x, y)?.className !== 'w-grip ' + h;
    });
  });
  ok(`${name}: size and turn handles can be reached`, !bad.length, bad.join());
};

await tool(2);
await word('note', LONG);
// away from the edges, which push turned words back in
{
  const q = await lie();
  await drag(q.cx, q.cy, 0, -110);
}
const home = await lie();
const pic = await picture();
ok('starts straight', home.r === 0, tell(home));
if (part === 'hands') {
  await reach('straight');
  for (const q of ['left', 'right', 'size', 'turn']) {
    const g = await rect('.w-grip.' + q);
    ok(`${q} handle is on top there`, await page.evaluate(([x, y, s]) => document.elementFromPoint(x, y)?.className === 'w-grip ' + s, [g.cx, g.cy, q]));
  }
  await swing(30);
  const slant = await lie();
  ok('handle: turned with the finger, round the middle', Math.abs(slant.r - 30) <= 1 && far([slant.cx, slant.cy], [home.cx, home.cy]) < 1.5 && Math.abs(slant.w - home.w) < 2, tell(slant));
  ok('the picture changed', (await picture()) !== pic);
  await reach('30');
  await shot('slant');
  // the size, from the corner
  const c = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  let g = await rect('.w-grip.size');
  await drag(g.cx, g.cy, 25 * c[0], 25 * c[1]);
  const big = await lie();
  ok('corner on turned words: bigger, same middle and turn', big.w > slant.w * 1.08 && big.r === slant.r && far([big.cx, big.cy], [slant.cx, slant.cy]) < 2.5, tell(big));
  await undo();
  // the width: the other side and the first row stay
  g = await rect('.w-grip.right');
  await drag(g.cx, g.cy, -home.w * 0.4 * c[0], -home.w * 0.4 * c[1]);
  const thin = await lie();
  ok('right side on turned words: narrower and taller, the left top corner stays', thin.w < slant.w - 8 && thin.h > slant.h * 1.4 && far(thin.tl, slant.tl) < 3, `${tell(thin)}, corner off by ${far(thin.tl, slant.tl).toFixed(1)}`);
  await shot('slant-rows');
  g = await rect('.w-grip.left');
  await drag(g.cx, g.cy, -home.w * 0.2 * c[0], -home.w * 0.2 * c[1]);
  const wide = await lie();
  ok('left side on turned words: the right top corner stays', wide.r === thin.r && far(wide.tr, thin.tr) < 3, `${tell(wide)}, corner off by ${far(wide.tr, thin.tr).toFixed(1)}`);
  await undo();
  await undo();
  ok('undo: the turn is still there', (await lie()).r === slant.r && Math.abs((await lie()).w - slant.w) < 1, tell(await lie()));
  // a drag of the words keeps the turn
  await drag(slant.cx, slant.cy, 0, 60);
  const moved = await lie();
  ok('dragged: the turn stays', moved.r === slant.r && moved.cy > slant.cy + 30 && Math.abs(moved.w - slant.w) < 1, tell(moved));
  await undo();
  // the empty corner of the ring's upright box is not the words
  await swing(-30 + 87);
  ok('upright: stops at 90', (await lie()).r === 90, tell(await lie()));
  await reach('90');
  await shot('upright');
  const card = await rect('.preview canvas');
  const box = await ring();
  ok('upright words stay on the picture', box.y > card.y - 6 && box.y + box.h < card.y + card.h + 6, say(box));
  await swing(92);
  ok('upside down', (await lie()).r === 180, tell(await lie()));
  await reach('180');
  await undo();
  await undo();
  await undo();
  ok('undo to the start: exactly as before', (await lie()).r === 0 && (await picture()) === pic, tell(await lie()));
  await swing(30);
  await swing(-29);
  ok('turned back by hand: straight, exactly as before', (await lie()).r === 0 && (await picture()) === pic, tell(await lie()));
}
if (part === 'twist') {
  await twist(home.cx, home.cy, 0, 5);
  ok('two fingers that hardly turn change nothing', (await picture()) === pic);
  await twist(home.cx, home.cy, 0, 38);
  const a = await lie();
  ok('two fingers: turned, same size', a.r > 24 && a.r < 36 && Math.abs(a.w - home.w) < 2 && far([a.cx, a.cy], [home.cx, home.cy]) < 2, tell(a));
  await shot('twist');
  await undo();
  ok('one undo step', (await lie()).r === 0 && (await picture()) === pic);
  await twist(home.cx, home.cy, 0, 0, 25, 45);
  const b = await lie();
  ok('a straight pinch does not turn', b.r === 0 && b.w > home.w * 1.1, tell(b));
  await undo();
  await twist(home.cx, home.cy, 0, -60, 30, 60);
  const c = await lie();
  ok('both at once: bigger and turned', c.r < -30 && c.r > -60 && c.w > home.w * 1.1, tell(c));
  await undo();
  await twist(home.cx, home.cy, 0, 200);
  const e = await lie();
  ok('past half a turn', Math.abs(e.r) > 160, tell(e));
  await undo();
  ok('undo to the start', (await picture()) === pic);
}
if (part === 'sheet') {
  await page.locator('.w-turn').scrollIntoViewIfNeeded();
  await shot('sheet-straight');
  ok('Straight waits until there is a turn', await page.locator('.w-turn .chip').isDisabled());
  const t = await rect('.w-turn input');
  ok('the row fits', await page.evaluate(() => [...document.querySelectorAll('.w-turn > *')].every((e) => { const r = e.getBoundingClientRect(); return r.x >= 8 && r.right <= innerWidth - 8; })));
  await drag(t.cx, t.cy, t.w * 0.1, 0);
  const a = await lie();
  ok('slider: turned', a.r > 20 && a.r < 55 && far([a.cx, a.cy], [home.cx, home.cy]) < 1.5, tell(a));
  await shot('sheet-turned');
  await undo();
  ok('slider: one undo step', (await lie()).r === 0 && (await picture()) === pic);
  await page.locator('.w-turn input').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await pause(450);
  ok('keys: degree by degree', (await lie())?.r === 3, tell(await lie()));
  // straight again at its own place
  await page.locator('.w-turn .chip').tap();
  await pause(450);
  ok('Straight: exactly as before', (await lie()).r === 0 && (await picture()) === pic, tell(await lie()));
  await page.locator('.w-turn input').fill('-35');
  await pause(500);
  const was = await picture();
  const there = await lie();
  // typing keeps the turn, and the words' first corner while the size holds
  await word('note', LONG.split(' ').slice(0, 2).join(' '));
  ok('fewer words: still turned', (await lie()).r === -35, tell(await lie()));
  await word('note', LONG);
  ok('the words again: the same picture', (await picture()) === was, tell(await lie()));
  // a saved draft opens as it was
  await pause(2500);
  await page.goto(process.env.URL || 'http://localhost:5199/');
  await openDraftCard(page, 0).catch((e) => console.log(e.message));
  const open = (await page.locator('.editor.v2').count()) > 0;
  ok('the draft opens', open);
  if (open) {
    await tool(2);
    await word('note');
    ok('a saved draft: the same turn and picture', (await lie())?.r === there.r && (await picture()) === was, tell(await lie()));
  }
}
await browser.close();
console.log(st.bad ? `${st.bad} FAILED of ${st.n}` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
