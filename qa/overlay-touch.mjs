#!/usr/bin/env node
/*
 * B-041 AC3: real-touch gate for every overlay that is not the editor sheet (Settings, Drafts page, card menu, Credits, Preview, Export sheet, "Delete an
 * unfinished draft?" list, notification soft-ask). For each: (1) static audit: no element inside the overlay has a non-auto overscroll-behavior unless it is a
 * box the user really scrolls (the `[role=dialog] *` bug: every overflow:hidden thumb/pill ended the scroll chain); (2) CDP touch swipes that START on many
 * different descendants (clipped boxes first) must scroll the overlay's scroller; horizontal scrollers must scroll on a swipe from their middle.
 *   npx vite build --outDir dist-web && node qa/overlay-touch.mjs          (DIST=dist-web PORT=4190, ONLY=settings,export ...)
 */
import { launch, makeChecker, seed } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { serve } from './notify-mock.mjs';
import { anyway } from './anyway.mjs';

const { st, check } = makeChecker();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const MIN = Number(process.env.MIN || 24);
const W = await serve(process.env.DIST || 'dist-web', Number(process.env.PORT || 4190));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seeds = (n) => Array.from({ length: n }, (_, k) => ({ tplId: 'w0-dump', updatedAgo: 10 + k * 40, bytes: 7 * 1048576 }));

const VW = Number(process.env.W || 390), VH = Number(process.env.H || 844);
const L0 = await launch({ w: VW, h: VH, dpr: 1 });
const rig = (L) => {
  const { page, ctx } = L;
  let cdp;
  const touch = async (type, x, y) => (cdp ||= await ctx.newCDPSession(page)).send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
  const swipe = async (x0, y0, dx, dy, steps = 12, dt = 16) => {
    await touch('touchStart', x0, y0);
    for (let i = 1; i <= steps; i++) (await sleep(dt), await touch('touchMove', x0 + (dx * i) / steps, y0 + (dy * i) / steps));
    await sleep(dt);
    await touch('touchEnd');
  };
  return { touch, swipe };
};

/** Audit + swipes for the overlay whose root matches `root`. */
async function probe(name, page, swipe, root) {
  if (only.length && !only.includes(name)) return;
  const L = name.toUpperCase();
  const audit = await page.evaluate((root) => {
    const r = document.querySelector(root);
    if (!r) return null;
    const bad = [];
    const real = (e, axis) => {
      const cs = getComputedStyle(e);
      const o = axis === 'x' ? cs.overflowX : cs.overflowY;
      return /(auto|scroll)/.test(o) && (axis === 'x' ? e.scrollWidth > e.clientWidth + 1 : e.scrollHeight > e.clientHeight + 1);
    };
    for (const e of [r, ...r.querySelectorAll('*')]) {
      const cs = getComputedStyle(e);
      const clipY = /(hidden|clip)/.test(cs.overflowY);
      const clipX = /(hidden|clip)/.test(cs.overflowX);
      // A box that clips (thumb, pill, tile, rounded card) is never meant to be scrolled: it must not end the scroll chain.
      if (clipY && cs.overscrollBehaviorY !== 'auto') bad.push(`${e.tagName.toLowerCase()}.${e.className} clips, osb-y ${cs.overscrollBehaviorY}`);
      if (clipX && cs.overscrollBehaviorX !== 'auto') bad.push(`${e.tagName.toLowerCase()}.${e.className} clips, osb-x ${cs.overscrollBehaviorX}`);
      // A horizontal row (overflow-y is only the computed `auto`) must hand a vertical swipe on.
      if (!clipY && real(e, 'x') && !real(e, 'y') && e !== r && cs.overscrollBehaviorY !== 'auto') bad.push(`${e.tagName.toLowerCase()}.${e.className} x-row, osb-y ${cs.overscrollBehaviorY}`);
    }
    return bad.slice(0, 8);
  }, root);
  if (audit === null) return check(`${L}: overlay "${root}" is open`, false);
  check(`${L}: no clipped non-scroller carries overscroll-behavior (it ends the scroll chain)`, audit.length === 0, audit.join(' | '));
  // Swipe starts: vertical scroller of the overlay + horizontal ones
  const info = await page.evaluate((root) => {
    const r = document.querySelector(root);
    const vis = (b) => b.width > 8 && b.height > 8 && b.bottom > 0 && b.top < innerHeight;
    const scs = [r, ...r.querySelectorAll('*')].filter((e) => {
      const cs = getComputedStyle(e);
      return (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 24) || (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 24);
    });
    return scs.map((e, i) => {
      e.dataset.tq = 'o' + i;
      const cs = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      const v = /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 24;
      // start points: centres of descendants that are clipped (overflow hidden/clip or a radius), then plain leaves, inside the visible part of the scroller
      const top = Math.max(b.top, 0), bot = Math.min(b.bottom, innerHeight);
      const pts = [...e.querySelectorAll('*')]
        .map((d) => [d, d.getBoundingClientRect()])
        .filter(([d, q]) => vis(q) && q.top >= top && q.bottom <= bot - 40 && q.left >= 0 && q.right <= innerWidth)
        .map(([d, q]) => ({ x: q.left + q.width / 2, y: q.top + q.height / 2, clip: getComputedStyle(d).overflow !== 'visible' || parseFloat(getComputedStyle(d).borderRadius) > 0, n: d.tagName.toLowerCase() + '.' + String(d.className).slice(0, 24) }))
        .sort((a, b) => b.clip - a.clip);
      return { id: 'o' + i, cls: String(e.className).slice(0, 30), v, max: v ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth, x: (b.left + b.right) / 2, y: (top + bot) / 2, h: bot - top, pts: pts.slice(0, 5) };
    });
  }, root);
  const pos = (id, v) => page.evaluate(([id, v]) => document.querySelector(`[data-tq="${id}"]`)?.[v ? 'scrollTop' : 'scrollLeft'] ?? 0, [id, v]);
  const reset = (id) => page.evaluate((id) => { const e = document.querySelector(`[data-tq="${id}"]`); e.scrollTop = 0; e.scrollLeft = 0; }, id);
  if (!info.length) console.log(`  ${L}: no scroller (content fits)`);
  for (const s of info) {
    const starts = s.v ? [{ x: s.x, y: s.y + s.h / 3, n: 'middle' }, ...s.pts] : [{ x: s.x, y: s.y, n: 'middle' }];
    for (const p of starts) {
      await reset(s.id);
      await sleep(150);
      if (s.v) await swipe(Math.min(p.x, 380), p.y + 30, 0, -Math.min(140, s.h - 80));
      else await swipe(Math.min(p.x + 80, 370), p.y, -160, 0);
      await sleep(450);
      const d = await pos(s.id, s.v);
      check(`${L}: touch swipe from ${p.n} scrolls ${s.cls} (${s.v ? 'y' : 'x'}) (${Math.round(d)} of ${Math.round(s.max)})`, d > Math.min(MIN, s.max - 1));
    }
  }
}

/* ── Home overlays ── */
{
  const { page } = L0;
  const { swipe } = rig(L0);
  await U.goHome(page, W.url);
  await seed(page, seeds(10));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 900);
  await page.locator('.gb').click();
  await U.pause(page, 700);
  await probe('settings', page, swipe, '.settings');
  await page.locator('.setrow').first().click();
  await U.pause(page, 800);
  await probe('drafts', page, swipe, '.settings');
  await page.goBack(); await U.pause(page, 300); await page.goBack(); await U.pause(page, 500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.dc-m').first().click();
  await U.pause(page, 600);
  await probe('menu', page, swipe, '.dc-menu');
  await page.keyboard.press('Escape'); await U.pause(page, 500);
  await page.locator('button.link').first().scrollIntoViewIfNeeded();
  await page.locator('button.link').first().click();
  await U.pause(page, 700);
  await probe('credits', page, swipe, '.sheet.credits');
  await page.locator('.sheet.credits .ghost').click();
  await U.pause(page, 500);
}
/* ── Editor overlays (fresh browser: no seeded drafts, so no cap dialog) ── */
{
  const LE = await launch({ w: VW, h: VH, dpr: 1 });
  const { page } = LE;
  const { swipe } = rig(LE);
  await page.goto(W.url);
  await page.waitForSelector('.grid .card');
  await U.pause(page, 700);
  await page.locator('.grid .card').nth(0).click(); // carousel: its Preview has the strip and the slide dots
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
  await U.addPhotosFrom(page, 4);
  await page.locator('.v2-preview').click();
  await U.pause(page, 900);
  await probe('preview', page, swipe, '.pv');
  await page.locator('.pv button', { hasText: /Save to phone/ }).first().click();
  await anyway(page);
  await U.pause(page, 900);
  await probe('export', page, swipe, '.sheet');
  await page.locator('.sheet .ghost').first().click();
  await U.pause(page, 500);
  await page.keyboard.press('Escape');
  await LE.close();
}
/* ── Cap list ── */
{
  const L = await launch({ w: VW, h: VH, dpr: 1 });
  const { page } = L;
  const { swipe } = rig(L);
  await U.goHome(page, W.url);
  await seed(page, seeds(10));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 900);
  await page.locator('.grid .card').nth(8).click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
  await U.setWord(page, await U.firstWordKey(page), 'Touch');
  await page.waitForSelector('.cap-list', { timeout: 8000 });
  await probe('cap', page, swipe, '.note.cap');
  await L.close();
}
await L0.close();
W.stop();
console.log(`\n${st.n - st.bad} passed, ${st.bad} failed`);
process.exit(st.bad ? 1 : 0);
