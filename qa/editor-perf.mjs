#!/usr/bin/env node
/*
 * Editor v2 speed (AC8): 360x640 at 2x, CPU throttled (RATE=4 default, also try 6). Headless Chromium rAF gaps are vsync-quantised (16.7 ms steps).
 *  - idle: the story plays, 6 s
 *  - editing: filters, words typing, colour, tool switches: p50 / p95 of rAF gaps
 *  - detent: longest frame while the sheet toggles half <-> full (Photos, Words, Look), 8 toggles each
 *   node qa/editor-perf.mjs [rate]      (env URL, default http://localhost:4173; needs a built site)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const rate = Number(process.argv[2] || process.env.RATE || 4);
const SAMPLES = new URL('../public/samples/full/', import.meta.url).pathname;
const files = fs.readdirSync(SAMPLES).filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + f);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('.grid .card');
await page.waitForTimeout(1000);
await page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: 'Photo dump story' }) }).first().click();
await page.waitForSelector('.editor.v2 .a-sheet');
await page.waitForTimeout(1500);
await page.setInputFiles('input[type=file][multiple]', files);
await page.waitForTimeout(3500);
const cdp = await ctx.newCDPSession(page);
const rec = () => page.evaluate(() => { window.__g = []; let last = 0; window.__run = true; const f = (t) => { if (last) window.__g.push(t - last); last = t; if (window.__run) requestAnimationFrame(f); }; requestAnimationFrame(f); });
const stop = () => page.evaluate(() => { window.__run = false; const g = window.__g.slice(1).sort((a, b) => a - b); const q = (p) => g[Math.min(g.length - 1, Math.floor(p * g.length))]; return { n: g.length, p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +g[g.length - 1].toFixed(0) }; });
const tap = (loc) => loc.tap({ timeout: 20000 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await rec();
await page.waitForTimeout(6000);
const idle = await stop();
await rec();
await tap(page.locator('.v2-tool', { hasText: /^Look/ }));
await page.waitForTimeout(800);
await tap(page.locator('.subs .chip', { hasText: 'Filter' }));
await page.waitForTimeout(600);
for (const i of [1, 2, 3]) {
  await tap(page.locator('.filter').nth(i));
  await page.waitForTimeout(700);
}
await tap(page.locator('.v2-tool', { hasText: /^Words/ }));
await page.waitForTimeout(600);
const f = page.locator('.a-sheet .fields input, .a-sheet .fields textarea').first();
await f.fill('');
await f.pressSequentially('diwali dump', { delay: 120 });
await page.waitForTimeout(1500);
await tap(page.locator('.v2-tool', { hasText: /^Colour/ }));
await page.waitForTimeout(600);
for (const i of [1, 2]) {
  await tap(page.locator('.a-sheet .swatch').nth(i));
  await page.waitForTimeout(700);
}
const edit = await stop();
const detent = {};
for (const tool of ['Photos', 'Words', 'Look']) {
  await tap(page.locator('.v2-tool', { hasText: new RegExp('^' + tool) }));
  await page.waitForTimeout(1500);
  const runs = [];
  for (let i = 0; i < 8; i++) {
    await rec();
    await tap(page.locator('.a-head .a-exp:not(.a-q)'));
    await page.waitForTimeout(1400);
    const r = await stop();
    runs.push(r.max);
  }
  const s = [...runs].sort((a, b) => a - b);
  detent[tool] = { median: s[4], worst: s[7] };
}
// A real finger drag on the sheet header (touch events through CDP, live card scale): up to full, then down to half, 5 times.
const drag = [];
await tap(page.locator('.v2-tool', { hasText: /^Photos/ }));
await page.waitForTimeout(300);
if (!(await page.locator('.a-sheet').count())) await tap(page.locator('.v2-tool', { hasText: /^Photos/ }));
await page.waitForTimeout(1200);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
for (let r = 0; r < 5; r++) {
  for (const dir of [-1, 1]) {
    const hb = await page.locator('.a-head').boundingBox();
    const x = hb.x + hb.width / 2 - 60;
    const y = hb.y + hb.height / 2;
    await rec();
    await touch('touchStart', x, y);
    for (let i = 1; i <= 14; i++) {
      await touch('touchMove', x, y + dir * i * 14);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd', x, y + dir * 14 * 14);
    await page.waitForTimeout(1300);
    drag.push((await stop()).max);
  }
}
const dragWorst = Math.max(...drag);
console.log(JSON.stringify({ rate, idle, edit, detent, drag, dragWorst }));
const worst = Math.max(...Object.values(detent).map((d) => d.worst));
const ok = edit.p95 <= 50 && worst <= 50 && dragWorst <= 50;
console.log(`${ok ? 'ok  ' : 'FAIL'} editing p95 ${edit.p95} ms (≤ 50), detent worst ${worst} ms, finger-drag worst ${dragWorst} ms (≤ 50) at ${rate}x`);
await browser.close();
process.exit(rate <= 4 && !ok ? 1 : 0);
