#!/usr/bin/env node
/*
 * Size, side wrap, line up, remove and put back with a finger (basic-editing spec, slice 3b). Against the dev server:
 *   npx vite --port 5199 ; node qa/word-size.mjs 360|412 hands|sheet|mixed|live   (env URL, SHOTS=<dir outside the repo>)
 */
import './shell-on.mjs';
import { createHash } from 'node:crypto';
import { chromium, makeChecker, photos } from './drafts-lib.mjs';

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
const pinch = async (x, y, from, to) => {
  await touch('touchStart', [x - from, y]);
  await touch('touchStart', [x - from, y], [x + from, y]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [x - from - ((to - from) * i) / 8, y], [x + from + ((to - from) * i) / 8, y]), await pause(20));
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
/** How far two moments of the picture are apart, for a failed check: pixels that differ and by how much. */
const keep = (n) => page.evaluate((k) => { const c = document.querySelector('.preview canvas'); (window.kept ??= {})[k] = c.getContext('2d').getImageData(0, 0, c.width, c.height); }, n);
const apart = (a, b) => page.evaluate(([p, q]) => { const [x, y] = [window.kept[p], window.kept[q]]; let n = 0, m = 0, lo = 1e9, hi = 0; for (let i = 0; i < x.data.length; i++) { const v = Math.abs(x.data[i] - y.data[i]); if (v) (n++, (m = Math.max(m, v)), (lo = Math.min(lo, i)), (hi = Math.max(hi, i))); } const r = (i) => Math.floor(i / 4 / x.width); return `${n} values, most ${m}, rows ${r(lo)} to ${r(hi)} of ${x.height}`; }, [a, b]);
/** STILL_TIME of render.ts, as LiveCanvas publishes it. */
const STILL = '3.20000';
const pickPhoto = async () => {
  if (!(await page.locator('.h-actions:visible').count())) await page.locator('.h-thumb:not(.spare):visible').first().click({ timeout: 4000 });
  await pause(700);
};
const LONG = lang === 'hi' ? 'जन्मदिन की ढेर सारी शुभकामनाएँ' : 'many happy returns of the day';

await page.goto(process.env.URL || 'http://localhost:5199/');
// ladderPrefetch off: the photo is drawn from the right shrunk copy, as in a saved file, not from whichever one idle time has made so far
await page.evaluate((l) => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', 'personal'), localStorage.setItem('postique.dev.hooks', '1')), lang);
await page.reload();
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^(Birthday wish|बर्थडे विश|जन्मदिन की बधाई)$/i }) }).first().click();
await page.waitForSelector('.editor.v2 .a-sheet');
await pause(1200);

if (part === 'hands') {
  await tool(2);
  await word('note', LONG);
  const home = await ring();
  for (const q of ['left', 'right', 'size']) {
    const g = await rect('.w-grip.' + q);
    const over = Math.min(g.x + g.w, home.x + home.w - 4) - Math.max(g.x, home.x + 4) > 0 && Math.min(g.y + g.h, home.y + home.h - 4) - Math.max(g.y, home.y + 4) > 0;
    ok(`${q} handle takes 44 px, beside the words`, g.w >= 44 && g.h >= 44 && !over);
    ok(`${q} handle is on top there`, await page.evaluate(([x, y, s]) => document.elementFromPoint(x, y)?.className === 'w-grip ' + s, [g.cx, g.cy, q]));
  }
  let g = await rect('.w-grip.size');
  await drag(g.cx, g.cy, 30, 8);
  const big = await ring();
  ok('corner: bigger, round the middle', big.w > home.w * 1.1 && Math.abs(big.cx - home.cx) < 2 && Math.abs(big.cy - home.cy) < 2, `${say(home)} to ${say(big)}`);
  await undo();
  ok('corner: one undo step', near(await ring(), home) && (await page.locator('.v2-hist button').nth(1).isEnabled()));
  g = await rect('.w-grip.right');
  await drag(g.cx, g.cy, -home.w * 0.4, 0);
  const thin = await ring();
  ok('right side: narrower and taller, left edge stays', thin.w < home.w - 8 && thin.h > home.h * 1.5 && Math.abs(thin.x - home.x) < 2, `${say(home)} to ${say(thin)}`);
  await shot('wrapped');
  g = await rect('.w-grip.left');
  await drag(g.cx, g.cy, -home.w * 0.7, 0);
  const wide = await ring();
  const card = await rect('.preview canvas');
  // it stops 12 units from the picture's edge, which can be too narrow for one row less
  const atEdge = Math.abs(wide.x - card.x - (12 / 360) * card.w) < 6;
  ok('left side: wider, right edge stays', wide.w > thin.w + 8 && (wide.h < thin.h || atEdge) && Math.abs(wide.x + wide.w - thin.x - thin.w) < 2, `${say(thin)} to ${say(wide)}`);
  await undo();
  ok('side: one undo step, the ring at once', near(await ring(), thin), say(await ring()));
  g = await rect('.w-grip.right');
  await drag(g.cx, g.cy, home.w * 0.7, 0);
  ok('right side: out again, one row, left edge stays', (await ring()).h < home.h * 1.2 && Math.abs((await ring()).x - thin.x) < 2, say(await ring()));
  await undo();
  await undo();
  ok('undo to the start', near(await ring(), home), say(await ring()));
  await pinch(home.cx, home.cy, 20, 34);
  const wider = await ring();
  ok('pinch on the words: bigger', wider.w > home.w * 1.15, `${say(home)} to ${say(wider)}`);
  await undo();
  ok('pinch: one undo step', near(await ring(), home));
  await word('date');
  const small = await ring();
  const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className, [small.cx, small.cy]);
  await drag(small.cx, small.cy, 0, -60);
  const up = await ring();
  ok('the smallest words can still be dragged', !!up && up.cy < small.cy - 40 && Math.abs(up.w - small.w) < 1, `${say(small)} to ${say(up)}, finger on ${under}`);
  await tool(1);
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos[0]);
  await pause(1500);
  await pickPhoto();
  const c = await rect('.preview canvas');
  const before = await picture(null);
  await pinch(c.cx, c.y + c.h * 0.5, 15, 45);
  const after = await picture(null);
  await tool(2);
  await word('note');
  ok('pinch on a picked photo: the photo, not the words', before !== after && near(await ring(), home), say(await ring()));
  // one finger first, then a second: still one step (compared on the settled frame, Words open)
  const settled = async () => (await tool(2), await word('note'), picture());
  const was = await settled();
  await tool(1);
  await pickPhoto();
  const q = await rect('.preview canvas');
  const at = [q.cx, q.y + q.h * 0.5];
  await touch('touchStart', [at[0] - 15, at[1]]);
  for (let i = 1; i <= 4; i++) (await touch('touchMove', [at[0] - 15 - i * 8, at[1]]), await pause(40));
  await touch('touchStart', [at[0] - 47, at[1]], [at[0] + 15, at[1]]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [at[0] - 47 - i * 4, at[1]], [at[0] + 15 + i * 6, at[1]]), await pause(40));
  await touch('touchEnd');
  await pause(500);
  const zoomed = await settled();
  await undo();
  const back = await settled();
  ok('photo: one finger then two is one step', was !== zoomed && back === was, JSON.stringify({ moved: was !== zoomed, back: back === was }));
}
if (part === 'sheet') {
  await tool(2);
  await word('note', LONG);
  const home = await ring();
  const pic = await picture();
  ok('one row: no line up', !(await page.locator('.w-side').count()));
  await page.locator('.w-size').scrollIntoViewIfNeeded();
  await shot('sheet-one');
  const t = await rect('.w-size input');
  const at = await slider();
  await drag(t.x + 12 + ((t.w - 24) * at) / 100, t.cy, t.w * 0.12, 0);
  ok('slider: bigger', (await slider()) > at + 5 && (await ring()).w > home.w * 1.05, `${at} to ${await slider()}`);
  await undo();
  ok('slider: one undo step', near(await ring(), home) && Math.abs((await slider()) - at) < 1);
  await page.locator('.w-step').nth(1).tap();
  await pause(450);
  ok('+ makes them bigger', (await ring()).w > home.w * 1.02);
  await page.locator('.w-step').nth(0).tap();
  await pause(450);
  ok('− takes it back', near(await ring(), home));
  const g = await rect('.w-grip.right');
  await drag(g.cx, g.cy, -home.w * 0.4, 0);
  const box = await ring();
  for (const i of [0, 2, 1]) {
    const was = await picture();
    await page.locator('.w-side button').nth(i).tap();
    await pause(450);
    ok(`line up ${i}: on, and the box stays`, near(await ring(), box) && (await page.locator('.w-side button').nth(i).getAttribute('aria-pressed')) === 'true' && (i === 1 || (await picture()) !== was));
  }
  await page.locator('.w-acts .chip.danger').scrollIntoViewIfNeeded();
  await shot('sheet-rows');
  const acts = await page.evaluate(() => [...document.querySelectorAll('.w-tools button')].every((b) => { const r = b.getBoundingClientRect(); return r.x >= 8 && r.right <= innerWidth - 8 && r.height >= 44; }));
  ok('every button fits the width and is 44 px high', acts);
  const full = await picture();
  await keep('full');
  await page.locator('.w-acts .chip.danger').tap();
  await pause(700);
  ok('Remove: words, ring and handles go', (await page.locator('[data-key=note]').inputValue()) === '' && !(await ring()) && !(await page.locator('.w-grip').count()));
  await undo();
  await pause(400);
  const again = await picture();
  await keep('again');
  ok('Remove, then undo: the same picture', again === full && near(await ring(), box), `${await apart('full', 'again')}; ${say(box)} to ${say(await ring())}`);
  await page.locator('.w-acts .chip:not(.danger)').tap();
  await pause(600);
  ok('Put all back: the first picture', (await picture()) === pic && !(await page.locator('.w-acts .chip:not(.danger)').count()));
  await undo();
  ok('Put all back is one step', (await picture()) === full);
  // a second "Words removed" gets its own 6 s
  const offered = () => page.locator('.a-undo:visible, .v2-status button:visible').count();
  await page.locator('.w-acts .chip.danger').tap();
  await pause(3500);
  const other = await page.locator('.fields [data-key]').evaluateAll((l) => l.find((e) => e.dataset.key !== 'note' && e.value)?.dataset.key);
  await word(other);
  await page.locator('.w-acts .chip.danger').tap();
  await pause(3500);
  const later = await offered();
  await pause(3500);
  ok('second Words removed: its own 6 s', later === 1 && !(await offered()), `${later}`);
  await undo();
  await undo();
  await word('note');
}
if (part === 'mixed') {
  await tool(1);
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos[0]);
  await pause(1500);
  await tool(2);
  await word('note', LONG);
  const seen = [await picture()];
  const grip = async (q, dx, dy) => { const g = await rect('.w-grip.' + q); await drag(g.cx, g.cy, dx, dy, 5); };
  const move = async (dx, dy) => { const r = await ring(); await drag(r.cx, r.cy, dx, dy, 5); };
  const pan = async (d) => {
    await tool(1);
    await pickPhoto();
    const c = await rect('.preview canvas');
    await pinch(c.cx, c.y + c.h * 0.5, 20, 20 + d);
    await tool(2);
    await word('note'); // a tool change lets go of the words (B5): select them again
  };
  const look = async (n, i) => { await tool(n); await page.locator({ 3: '.filter', 4: '.swatch', 5: '.tstyles button' }[n] + ':visible').nth(i).click({ timeout: 3000 }); await tool(2); await word('note'); };
  const tap = (sel, i) => page.locator(sel).nth(i).tap();
  const edits = [
    () => move(12, 25), () => grip('size', 12, 3), () => grip('right', -45, 0), () => tap('.w-side button', 0), () => move(-20, -40),
    () => pan(20), () => look(4, 2), () => grip('size', -10, -5), () => tap('.w-step', 1), () => tap('.w-side button', 2),
    () => grip('left', 35, 0), () => pan(12), () => look(4, 3), () => move(15, 60), () => tap('.w-step', 0),
    () => grip('size', 14, 6), () => move(10, -30), () => look(3, 2), () => look(5, 1), // with its words gone the box selects nothing and the picture plays on: the date holds it still
    async () => (await tap('.w-acts .chip.danger', 0), await word('date')),
  ];
  let unseen = 0;
  for (const [i, e] of edits.entries()) {
    await e();
    seen.push(await picture());
    if (seen[i + 1] === seen[i]) (unseen++, console.log(`edit ${i + 1} changed nothing`));
  }
  ok(`7 each of ${edits.length} edits is seen`, !unseen);
  let bad = 0;
  for (let i = edits.length - 1; i >= 0; i--) (await undo(), (await picture()) !== seen[i] && (bad++, console.log('undo differs at', i)));
  for (let i = 1; i <= edits.length; i++) (await undo(1), (await picture()) !== seen[i] && (bad++, console.log('redo differs at', i)));
  ok('7 undo all, redo all: each picture as seen', !bad && !(await page.locator('.v2-hist button').nth(1).isEnabled()), `${bad} differ`);
}
if (part === 'live') {
  // edit.live: no shadow is chosen while fingers are down, one is on release, and the mark never reaches the draft
  await tool(1);
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos[0]);
  await pause(1500);
  await tool(2);
  await word('note', LONG);
  await picture();
  await page.evaluate(async () => { window.stats = (await import(performance.getEntriesByType('resource').find((r) => /engine\/shade\.ts/.test(r.name)).name)).shadeStats; });
  const looks = () => page.evaluate(() => window.stats.looks);
  const held = async (name, from, to) => {
    await touch('touchStart', from[0]);
    if (from[1]) await touch('touchStart', ...from);
    const n = await looks();
    for (let i = 1; i <= 12; i++) (await touch('touchMove', ...from.map((p, k) => p.map((v, j) => v + ((to[k][j] - v) * i) / 12))), await pause(40));
    const during = (await looks()) - n;
    const moving = await page.locator('.v2-outline.moving').count();
    await touch('touchEnd');
    await pause(700);
    const after = (await looks()) - n - during;
    ok(`${name}: shadow kept while held, chosen on release`, moving === 1 && during === 0 && after >= 1, `${during} looks held, ${after} after`);
  };
  const c = await ring();
  await held('drag', [[c.cx, c.cy]], [[c.cx + 15, c.cy - 60]]);
  for (const [q, dx, dy] of [['size', 14, 4], ['right', -40, 0]]) { const g = await rect('.w-grip.' + q); await held(q, [[g.cx, g.cy]], [[g.cx + dx, g.cy + dy]]); }
  const p = await ring();
  await held('pinch', [[p.cx - 20, p.cy], [p.cx + 20, p.cy]], [[p.cx - 34, p.cy], [p.cx + 34, p.cy]]);
  await pause(2500);
  const saved = await page.evaluate(async () => {
    const out = [JSON.stringify({ ...localStorage })];
    const ask = (r) => new Promise((ok, no) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => no(r.error))));
    for (const { name } of await indexedDB.databases()) {
      const db = await ask(indexedDB.open(name));
      for (const s of db.objectStoreNames) out.push(JSON.stringify(await ask(db.transaction(s).objectStore(s).getAll())));
      db.close();
    }
    return out.join();
  });
  ok('the saved draft has the place and no live mark', /place\\*":/.test(saved) && !/live\\*":/.test(saved), `${saved.length} characters`);
}
await browser.close();
console.log(st.bad ? `${st.bad} FAILED of ${st.n}` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
