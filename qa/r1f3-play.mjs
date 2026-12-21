#!/usr/bin/env node
/*
 * Creator R1 fix-3 F5: Play motion on the editor preview. Real editor in Chromium (vite dev server, or URL=...).
 *   P1 the button shows (44 px) on a motion post, starts a canvas, renders >1 distinct frame, then stops by itself
 *   P2 tapping ■ / the picture stops it early
 *   P3 Motion "None" hides the button; picking Calm replays automatically
 * Shots (optional): SHOTS=dir
 */
import { serve } from './creator-lib.mjs';
const srv = await serve(5199);
process.env.URL = srv.url;
const { launch, openCreator } = await import('./b1/open.mjs');
let fails = 0;
const ok = (name, cond, extra = '') => (console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')), cond || fails++);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await launch();
const { ctx, page } = await openCreator(b, { w: 390, h: 844, job: 'cr-newin', fmt: 'status916' });
await page.locator('.dc-open').first().tap();
await page.waitForSelector('.editor.v2 .v2-bar');
await sleep(1500);
const btn = page.locator('[data-mplay-btn]');
ok('P1 button visible', (await btn.count()) === 1);
const box = await btn.boundingBox();
ok('P1 44px touch target', box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
ok('P1 idle: no canvas', (await page.locator('[data-mplay]').count()) === 0);
// sample the overlay while it plays: hash of its pixels at several moments
const sample = () => page.evaluate(() => {
  const c = document.querySelector('[data-mplay]');
  if (!c || !c.width) return null;
  const s = document.createElement('canvas'); s.width = 48; s.height = 84;
  s.getContext('2d').drawImage(c, 0, 0, 48, 84);
  const d = s.getContext('2d').getImageData(0, 0, 48, 84).data;
  let h = 0; for (let i = 0; i < d.length; i += 3) h = (h * 31 + d[i]) | 0;
  return h;
});
await btn.tap();
await sleep(150);
ok('P1 play starts (canvas up, button is ■)', (await page.locator('[data-mplay]').count()) === 1 && (await btn.textContent()).includes('■'));
const hashes = new Set();
for (let i = 0; i < 14; i++) { const h = await sample(); if (h !== null) hashes.add(h); await sleep(400); }
if (process.env.SHOTS) {
  await btn.tap(); await sleep(1900);
  await page.screenshot({ path: process.env.SHOTS + '/play.jpg', type: 'jpeg', quality: 80 });
}
ok('P1 more than one distinct frame', hashes.size > 1, 'distinct=' + hashes.size);
await sleep(30000);
ok('P1 stops by itself, back to the still', (await page.locator('[data-mplay]').count()) === 0 && (await btn.textContent()).includes('▶'));
// P2
await btn.tap(); await sleep(300);
await btn.tap(); await sleep(200);
ok('P2 ■ stops it', (await page.locator('[data-mplay]').count()) === 0);
await btn.tap(); await sleep(300);
await page.locator('[data-mplay]').tap({ position: { x: 100, y: 200 } }); await sleep(200);
ok('P2 tap on the picture stops it', (await page.locator('[data-mplay]').count()) === 0);
// P3: Look > Motion
await page.locator('.v2-tool').nth(2).tap(); await sleep(600);
await page.locator('button.chip:visible', { hasText: /^Motion$/ }).first().tap();
await sleep(400);
const chip = (n) => page.locator('[role=group][aria-label="Motion"] .chip:visible', { hasText: n }).first();
await chip('Calm').tap(); await sleep(400);
ok('P3 Calm replays automatically', (await page.locator('[data-mplay]').count()) === 1);
await chip('None').tap(); await sleep(400);
ok('P3 None hides the button and stops', (await btn.count()) === 0 && (await page.locator('[data-mplay]').count()) === 0);
await chip('Lively').tap(); await sleep(400);
ok('P3 Lively brings it back, playing', (await btn.count()) === 1 && (await page.locator('[data-mplay]').count()) === 1);
await ctx.close(); await b.close(); await srv.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
