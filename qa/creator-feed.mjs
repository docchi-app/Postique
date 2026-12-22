#!/usr/bin/env node
/*
 * Creator R1, builder A (AC-A5): the feed-scroll budget holds with 3 real photos in the Creator cards. Same method as qa/feed.mjs (Pixel emulation,
 * 4x CPU, programmatic fling down and up a production build), measured on the Personal side (today's feed) and on the Creator side of a kit with
 * 3 photos; the Creator side must stay within 25 % (and 5 ms) of Personal at p95 and janky %.
 *   npm run build && npx vite preview --port 4173 &  ;  URL=http://127.0.0.1:4173/ node qa/creator-feed.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:4173/';
const THROTTLE = Number(process.env.THROTTLE || 4);
const RUNS = Number(process.env.RUNS || 3);
const P = new URL('../public/samples/full/', import.meta.url).pathname;
const PHOTOS = ['cake-candles.dc1616.jpg', 'biryani.66f779.jpg', 'chaat.f3d2e7.jpg'].map((f) => ({ name: f, mimeType: 'image/jpeg', buffer: readFileSync(P + f) }));
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const browser = await chromium.launch();
const ctxOpts = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: UA, serviceWorkers: 'block' };

// 1. make the kit once (no throttle), keep the device storage
const setup = await browser.newContext(ctxOpts);
await setup.addInitScript(() => localStorage.setItem('postique.dev.creator', '1'));
let pg = await setup.newPage();
await pg.goto(URL_);
await pg.waitForSelector('.cr-tile-c');
await pg.click('.cr-tile-c');
await pg.fill('.cr-field input', 'Gulmohar Bakes');
await pg.click('.cr-go');
const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.cr-add')]);
await fc.setFiles(PHOTOS);
await pg.waitForSelector('.cr-today');
const state = await setup.storageState({ indexedDB: true });
await setup.close();

const q = (s, p) => s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? 0;
async function fling(side) {
  const ctx = await browser.newContext({ ...ctxOpts, storageState: state });
  await ctx.addInitScript((sd) => localStorage.setItem('postique.homeSide', sd), side);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(URL_);
  await page.waitForSelector(side === 'creator' ? '.cr-today' : '.grid .card');
  await page.waitForTimeout(side === 'creator' ? 6000 : 3000);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const gaps = await page.evaluate(async () => {
    const times = [];
    const wins = [];
    const tick = (t) => (times.push(t), requestAnimationFrame(tick));
    requestAnimationFrame(tick);
    const run = async (dir) => {
      const a = performance.now();
      const max = document.documentElement.scrollHeight - innerHeight;
      let y = dir > 0 ? 0 : max;
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 300));
      while (dir > 0 ? y < max : y > 0) {
        y += dir * 40;
        scrollTo(0, y);
        await new Promise((r) => requestAnimationFrame(r));
      }
      wins.push([a + 300, performance.now() + 150]);
      await new Promise((r) => setTimeout(r, 150));
    };
    await run(1);
    await run(-1);
    const g = [];
    for (const [a, b] of wins) {
      const ts = times.filter((t) => t >= a && t <= b);
      for (let i = 1; i < ts.length; i++) g.push(ts[i] - ts[i - 1]);
    }
    return g;
  });
  await ctx.close();
  const s = [...gaps].sort((a, b) => a - b);
  return { frames: s.length, p50: q(s, 0.5), p95: q(s, 0.95), p99: q(s, 0.99), jankyPct: (100 * s.filter((g) => g > 25).length) / s.length, errs };
}
const med = (rs, k) => [...rs.map((r) => r[k])].sort((a, b) => a - b)[Math.floor(rs.length / 2)];
const out = {};
for (const side of ['personal', 'creator']) {
  const rs = [];
  for (let i = 0; i < RUNS; i++) rs.push(await fling(side));
  out[side] = { p50: med(rs, 'p50'), p95: med(rs, 'p95'), p99: med(rs, 'p99'), jankyPct: med(rs, 'jankyPct'), frames: med(rs, 'frames'), errs: rs.flatMap((r) => r.errs) };
  console.log(side.padEnd(9), JSON.stringify(Object.fromEntries(Object.entries(out[side]).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(1) : v]))));
}
const ok = out.creator.p95 <= out.personal.p95 * 1.25 + 5 && out.creator.jankyPct <= out.personal.jankyPct * 1.25 + 5 && !out.creator.errs.length && !out.personal.errs.length;
console.log(ok ? 'PASS  A5 the Creator feed with 3 real photos stays within the Personal feed budget' : 'FAIL  A5 the Creator feed is slower than the budget');
await browser.close();
process.exit(ok ? 0 : 1);
