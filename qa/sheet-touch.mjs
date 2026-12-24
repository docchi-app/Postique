#!/usr/bin/env node
/*
 * B-041 acceptance gate: REAL touch input (CDP Input.dispatchTouchEvent on a hasTouch/isMobile page; not wheel, not mouse) on every editor sheet.
 * For every template × tool × detent: every scroller in the sheet gets swiped, and the FIRST swipe must move it by > MIN px (or it is already at its end).
 *   vertical:   the sheet body (.a-scroll), swiped up from the middle of every visible row (pill rows, tile rows, segmented rows) and from an empty spot
 *   horizontal: every element in the sheet with overflow-x auto/scroll and real overflow, swiped left from its middle
 * Scenarios per sheet: right after the tool tap (no wait), right after a pill tap, right after a detent change, during the momentum of the previous swipe.
 *   PQ_COMMIT_TIME=1 npm run build:native && node qa/sheet-touch.mjs qa-shots/b041/touch     CFG=a,b (390x844 en, 360x800 hi)  TPL=carousel,story,reel  FIX=1 (inject candidate CSS fix)
 * Exit code 1 when any swipe fails. Report: <out>/report.txt (one line per swipe) + a shot of each failing sheet.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { serve } from './notify-mock.mjs';

const OUT = process.argv[2] || 'qa-shots/b041/touch';
fs.mkdirSync(OUT, { recursive: true });
const MIN = Number(process.env.MIN || 24);
const CFGS = { a: { w: 390, h: 844, lang: 'en' }, b: { w: 360, h: 800, lang: 'hi' }, c: { w: 360, h: 800, lang: 'en' }, d: { w: 390, h: 844, lang: 'hi' } };
const TPLS = { carousel: 0, reel: 1, story: 9 }; // Home grid order (Personal side): Photo dump carousel, Photo dump reel, Photo dump story
const pickCfg = (process.env.CFG || 'a,b').split(',');
const pickTpl = (process.env.TPL || 'carousel,story,reel').split(',');
const pickTool = (process.env.TOOLS || '').split(',').filter(Boolean);
const FIX_CSS = process.env.FIX_CSS || `.a-sheet .a-scroll * { overscroll-behavior-y: auto !important; }`;
const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => {} } : await serve(process.env.DIST || 'dist-native', Number(process.env.PORT || 4174));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = [];
let fails = 0;
const log = (s) => (lines.push(s), console.log(s));

for (const k of pickCfg) {
  const cfg = CFGS[k];
  const { page, ctx, close } = await launch({ w: cfg.w, h: cfg.h, lang: cfg.lang });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
  /** A finger: down, `steps` moves 16 ms apart (≈ 60 Hz, like a phone digitiser), up. */
  const swipe = async (x0, y0, dx, dy, steps = 12, dt = 16) => {
    await touch('touchStart', x0, y0);
    for (let i = 1; i <= steps; i++) {
      await sleep(dt);
      await touch('touchMove', x0 + (dx * i) / steps, y0 + (dy * i) / steps);
    }
    await sleep(dt);
    await touch('touchEnd');
  };
  const tap = async (x, y) => (await touch('touchStart', x, y), await sleep(60), await touch('touchEnd'));
  if (process.env.FIX === '1') await ctx.addInitScript((css) => addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: css }))), FIX_CSS);
  await U.goHome(page, app.url);

  /** Every scroller of the open sheet, with the points to start a swipe from. */
  const scan = () =>
    page.evaluate(() => {
      const sheet = document.querySelector('.a-sheet');
      if (!sheet) return null;
      const sc = sheet.querySelector('.a-scroll');
      const sr = sc?.getBoundingClientRect();
      const vis = (r) => sr && r.height > 8 && r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1 && r.width > 8;
      const name = (e) => (e.className && typeof e.className === 'string' ? e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase());
      const hs = [...sheet.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2 && e !== sc);
      const h = hs
        .map((e, i) => {
          e.dataset.tq = 'h' + i;
          const r = e.getBoundingClientRect();
          // A tile to tap that is not the selected one: tapping the selected filter again opens the strength slider instead of choosing (that is a mode, not a tap-and-swipe).
          const kid = [...e.children].map((c) => [c, c.getBoundingClientRect()]).find(([c, b]) => !/\b(on|sel|selected|active|cur)\b/.test(c.className) && c.getAttribute('aria-pressed') !== 'true' && b.left > r.left + 20 && b.right < r.right - 20 && b.right < innerWidth - 10);
          return { id: 'h' + i, name: name(e), x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, vis: vis(r), max: e.scrollWidth - e.clientWidth, tx: kid ? kid[1].left + kid[1].width / 2 : Math.max(30, r.left + 60) };
        })
        .filter((o) => o.vis);
      // Vertical starts: the middle of every visible row (any horizontal scroller or direct child row), plus empty space at the left gutter.
      const rows = sc ? [...sc.querySelectorAll('.hrow, .seg-scroll, .seg-row, .tstyles, [class*=strip], [class*=tiles], .chips')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => vis(r)) : [];
      const v = rows.map(([e, r]) => ({ name: name(e), x: Math.min(r.left + r.width / 2, innerWidth - 40), y: r.top + r.height / 2 }));
      if (sr) v.push({ name: 'gutter', x: 6, y: sr.top + sr.height / 2 });
      return { cls: sheet.className, v: { y: sr?.top, h: sr?.height, max: sc ? sc.scrollHeight - sc.clientHeight : 0 }, rows: v, h };
    });
  const pos = (id) => page.evaluate((id) => (id === 'v' ? document.querySelector('.a-sheet .a-scroll')?.scrollTop ?? 0 : document.querySelector(`[data-tq="${id}"]`)?.scrollLeft ?? 0), id);
  const reset = (id) => page.evaluate((id) => { const e = id === 'v' ? document.querySelector('.a-sheet .a-scroll') : document.querySelector(`[data-tq="${id}"]`); if (e) (e.scrollTop = 0), (e.scrollLeft = 0); }, id);
  const judge = async (label, id, before, max) => {
    await sleep(450);
    const after = await pos(id);
    const d = Math.abs(after - before);
    const ok = d > Math.min(MIN, Math.max(0, max - before) - 1) || max <= 2;
    if (!ok) fails++;
    log(`${ok ? 'ok  ' : 'FAIL'} ${label} d=${Math.round(d)} (from ${Math.round(before)}, max ${Math.round(max)})`);
    return ok;
  };

  for (const tpl of pickTpl) {
    const card = page.locator('.grid .card').nth(TPLS[tpl]);
    if (!(await card.count())) { log(`SKIP ${k} ${tpl}: card not found`); continue; }
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 20000 }).catch(() => {});
    await sleep(1500);
    for (const [tool, n] of Object.entries(U.TOOL)) {
      if (pickTool.length && !pickTool.includes(tool)) continue;
      for (const det of ['half', 'full']) {
        const key = `${k}/${cfg.w}/${cfg.lang} ${tpl} ${tool} ${det}`;
        // Scenario 1: first swipe right after the tool tap / detent change, no settle wait (the sheet is still animating).
        if (det === 'half') {
          if ((await U.detent(page)) === 'full') (await page.locator('.a-head .a-exp').last().click(), await sleep(600));
          if ((await U.toolOn(page)) === n) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click(), await sleep(500);
          const tb = await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).boundingBox();
          await tap(tb.x + tb.width / 2, tb.y + tb.height / 2);
          await sleep(60);
        } else {
          const eb = await page.locator('.a-head .a-exp').last().boundingBox();
          await tap(eb.x + eb.width / 2, eb.y + eb.height / 2);
          await sleep(60);
        }
        let s = await scan();
        if (!s) { log(`SKIP ${key}: no sheet`); continue; }
        if (!s.cls.includes(det)) log(`note ${key}: sheet is "${s.cls}"`);
        const first = s.rows[0];
        if (s.v.max > 2 && first) await judge(`${key} V first-swipe-after-open from ${first.name}`, 'v', await pos('v'), s.v.max, await swipe(first.x, first.y, 0, -140));
        else log(`info ${key} body fits (max ${s.v.max})`);
        await sleep(400);
        s = await scan();
        // Scenario 2: every vertical start point, each from scrollTop 0.
        if (s.v.max > 2)
          for (const r of s.rows) {
            await reset('v');
            await sleep(120);
            s = await scan();
            const rr = s.rows.find((o) => o.name === r.name) || r;
            await swipe(rr.x, rr.y, 0, -Math.min(140, s.v.h - 20));
            await judge(`${key} V from ${r.name}`, 'v', 0, s.v.max);
          }
        // Scenario 3: momentum: a fast flick, then a second swipe 80 ms later (must still move).
        if (s.v.max > 60) {
          await reset('v');
          await sleep(100);
          s = await scan();
          const g = s.rows.at(-1);
          await swipe(g.x, s.v.y + s.v.h - 20, 0, -100, 5, 12);
          await sleep(80);
          const b = await pos('v');
          await swipe(g.x, s.v.y + s.v.h - 30, 0, -100, 10, 16); // same direction: a pull down at the top is a sheet drag (can close it), not a scroll
          await judge(`${key} V second-swipe-during-momentum`, 'v', b, s.v.max);
        }
        // Horizontal: every row, first swipe; then tap a pill in it and swipe again at once.
        await reset('v');
        await sleep(150);
        s = await scan();
        if (!s) { log(`SKIP ${key} horizontal: sheet closed`); continue; }
        for (const h of s.h) {
          await reset(h.id);
          await swipe(Math.min(h.x + 80, cfg.w - 20), h.y, -160, 0);
          await judge(`${key} H ${h.name} first`, h.id, 0, h.max);
          await reset(h.id);
          await sleep(150);
          const h0 = (await scan()).h.find((o) => o.name === h.name) || h; // tile positions after the reset
          await tap(h0.tx, h0.y);
          // 150 ms is as fast as a person aims a second swipe; the tap re-lays the sheet out (Look shows the strength slider), so the row is measured after that.
          await sleep(150);
          s = await scan();
          const hh = s.h.find((o) => o.name === h.name) || h;
          const b = await pos(hh.id);
          if (process.env.DEBUG_TOUCH) console.log('dbg', JSON.stringify({ hh, h, b, at: await page.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t.tagName + '.' + t.className + ' < ' + (t.parentElement && t.parentElement.tagName + '.' + t.parentElement.className)); }, [Math.min(hh.x + 80, cfg.w - 20), hh.y]), sheet: await page.evaluate(() => document.querySelector('.a-sheet')?.className), tl: await page.evaluate(() => document.querySelector('.a-sheet .a-scroll')?.scrollTop) }));
          await swipe(Math.min(hh.x + 80, cfg.w - 20), hh.y, -160, 0);
          await judge(`${key} H ${hh.name} after-pill-tap`, hh.id, b, hh.max);
        }
        // Back to half, settled, so the next tool opens from the same state.
        if (det === 'full' && (await U.detent(page)) === 'full') (await page.locator('.a-head .a-exp').last().click(), await sleep(600));
        if (lines.some((l) => l.startsWith('FAIL') && l.includes(key))) await page.screenshot({ path: path.join(OUT, `${key.replace(/[ /]+/g, '-')}.png`) });
      }
    }
    await U.backToHome(page).catch(() => U.goHome(page, app.url));
    await sleep(800);
  }
  await close();
}
app.stop();
fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + `\n\nFAILS ${fails}\n`);
console.log(`FAILS ${fails}`);
process.exit(fails ? 1 : 0);
