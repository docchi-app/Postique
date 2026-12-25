#!/usr/bin/env node
/*
 * A draft begun with photos (T10 without the buttons): held slots and picking order, Undo and Redo across designs, saving and reopening.
 * About half a minute, starts its own server:  node qa/design-engine/swp-draft.mjs
 */
import '../shell-on.mjs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, makeChecker, photos } from '../drafts-lib.mjs';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const { st, check } = makeChecker();
const eq = (name, a, b) => check(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) === JSON.stringify(b) ? '' : JSON.stringify(a).slice(0, 400) + ' <> ' + JSON.stringify(b).slice(0, 400));
const call = async (f, ...a) => { const r = await page.evaluate(([f, a]) => window.t[f](...a), [f, a]); await page.waitForTimeout(500); return r; };
const state = () => call('state');
const top = async (n) => { await page.locator(`.v2-top button[aria-label="${n}"]`).click(); await page.waitForTimeout(700); return state(); };
const undoable = async () => !(await page.locator('.v2-top button[aria-label="Undo"]').isDisabled());
const L = { row: 12, n: 0 };
try {
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/swp-draft.html');
  await page.waitForSelector('body[data-ready]', { state: 'attached', timeout: 30000 });
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'f'; document.body.append(i); });
  await page.setInputFiles('#f', photos.slice(0, 7));
  await page.evaluate((L) => window.t.open([...document.getElementById('f').files], 'two-cities', { line: L }), L);
  await page.waitForSelector('.editor.v2');
  await page.waitForTimeout(1500);
  const names = photos.slice(0, 7).map((p) => p.split('/').pop());
  const a = await state();
  eq('open: the pick is the picking order, without the file that did not open', a.pick, names);
  check('open: line kept, nothing held, nothing to undo', a.line?.row === 12 && !a.held.length && !(await undoable()));

  // Another design, Arrange again, Undo x 2, Redo x 2
  await call('set', { filter: 'mono' });
  const a2 = await state();
  await call('another', 'window-seat', { line: { row: 9, n: 2 }, again: { k: 0, shown: [[0]] } });
  const b = await state();
  check('another design: other template and words, same filter and pick', b.tpl !== a.tpl && b.filter === 'mono' && JSON.stringify(b.text) !== JSON.stringify(a.text) && b.pick.join() === names.join());
  await call('rearrange', 2, { line: { row: 10, n: 1 }, again: { k: 2, shown: [[0], [1]] } });
  const c = await state();
  check('arrange again: same design, other photos', c.tpl === b.tpl && c.raw.join() !== b.raw.join());
  eq('undo 1: before Arrange again, with its line and k', await top('Undo'), b);
  eq('undo 2: the first design, all as it was', await top('Undo'), a2);
  eq('redo 1: the other design', await top('Redo'), b);
  eq('redo 2: arranged again', await top('Redo'), c);

  // Holds, by hand
  await page.locator('.a-row .nums .pchip').first().click();
  await page.waitForTimeout(600);
  const box = await page.locator('.v2-prev canvas:visible').first().boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  let h = c;
  let px = 0, py = 0;
  for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.75], [0.3, 0.3], [0.7, 0.3]]) {
    [px, py] = [Math.max(20, box.x) + Math.min(box.width, 350) * fx, box.y + box.height * fy];
    await page.touchscreen.tap(px, py);
    await page.waitForTimeout(900);
    for (const way of [1, -1]) {
      await touch('touchStart', px, py);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', px + i * 6 * way, py + i * 6 * way); await page.waitForTimeout(25); }
      await touch('touchEnd');
      await page.waitForTimeout(500);
      h = await state();
      if (h.held.length) break;
    }
    if (h.held.length) break;
  }
  check('a dragged photo is held; line and k are gone', h.held.length === 1 && typeof h.crop[h.held[0]] === 'object' && !h.line && !h.again, JSON.stringify([h.held, h.line, h.again]));
  eq('undo of the drag: no hold, line and k back', await top('Undo'), c);
  eq('redo of the drag: held again', await top('Redo'), h);
  await call('rearrange', 4, { again: { k: 4, shown: [] } });
  const r = await state();
  const s0 = h.held[0];
  check('arrange again leaves the held photo and its frame', r.raw[s0] === h.raw[s0] && JSON.stringify(r.crop[s0]) === JSON.stringify(h.crop[s0]) && r.raw.join() !== h.raw.join());
  const sl = await call('slides');
  check('slides: a new or a removed slide leaves holds on their photo', sl[0].join() === sl[1].join() && sl.slice(2, -1).every((x) => x === 'ok'), JSON.stringify(sl));

  // A spare put there, a swap, a replaced photo
  await call('set', { raw: r.raw.map(() => null), spare: [] });
  eq('all photos gone: no holds, no pick', [(await state()).held, (await state()).pick], [[], []]);
  await top('Undo');
  await page.locator('.v2-bar .v2-tool').first().click();
  await page.touchscreen.tap(px, py);
  await page.waitForTimeout(700);
  const sw = page.locator('.chip:visible', { hasText: '⇄' }).first();
  await sw.click();
  await page.waitForTimeout(300);
  // The other photo of the two is chosen in the row.
  await page.locator('.h-thumb:not(.on):not(.spare):visible').first().click();
  await page.waitForTimeout(500);
  const w = await state();
  const diff = w.raw.flatMap((x, i) => (x !== r.raw[i] ? [i] : []));
  check('a swap holds both slots', diff.length === 2 && diff.every((i) => w.held.includes(i)), JSON.stringify([diff, w.held]));
  eq('undo of the swap', await top('Undo'), r);

  // Save and reopen with a hold
  const re = await call('reopen');
  await page.waitForTimeout(1200);
  const o = await state();
  eq('reopened: hold, frames, photos, spares and pick are there', [o.held, o.crop, o.raw, o.spare, o.pick], [r.held, r.crop, r.raw, r.spare, r.pick]);
  check('line and k are not saved; a draft without the two fields opens without them', !re.keys.includes('line') && !re.keys.includes('again') && !o.line && !o.again && !re.older);

  // A post not begun with photos
  await call('old', 'two-cities');
  await call('set', { crop: (await state()).crop.map(() => 'top') });
  const p = await state();
  check('a post begun otherwise has neither', p.pick === undefined && !p.held.length);
  check('no page errors', !errors.length, errors.join(' | '));
} catch (e) {
  check('ran to the end', false, String(e).slice(0, 500));
} finally {
  await browser.close();
  await server.close();
}
console.log(st.bad ? `${st.bad} failed` : 'all ok');
process.exit(st.bad ? 1 : 0);
