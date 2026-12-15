// Long frames while the sheet changes detent (A, mock mode, 360x640, dsf 2, CPU throttled). usage: node longframes.mjs [rate]
import { launch } from './lib.mjs';
const rate = Number(process.argv[2] || 4);
const { browser, page } = await launch({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
await page.goto('http://127.0.0.1:4173/#mock=1&dir=a&tpl=dump'); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1500);
await page.locator('.h-add').click(); await page.waitForTimeout(3000);
await page.locator('.v2-tool', { hasText: new RegExp('^' + (process.argv[3] || 'Look')) }).click(); await page.waitForTimeout(1500);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
const runs = [];
for (let i = 0; i < 8; i++) {
  await page.evaluate(() => { window.__g = []; let last = 0; window.__run = true; const f = (t) => { if (last) window.__g.push(t - last); last = t; if (window.__run) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.locator('.a-exp').click(); await page.waitForTimeout(1400);
  runs.push(await page.evaluate(() => { window.__run = false; const g = window.__g.slice(1); return { max: Math.round(Math.max(...g)), over50: g.filter((x) => x > 50).length }; }));
}
const maxes = runs.map((r) => r.max).sort((a, b) => a - b);
console.log(JSON.stringify({ rate, perRunMax: runs.map((r) => r.max), median: maxes[4], worst: maxes[7], runsWithOver50: runs.filter((r) => r.over50 > 0).length }));
await browser.close();
