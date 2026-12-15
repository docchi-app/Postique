// Frame pacing of the editor preview on a throttled CPU at 360x640 (dsf 2): p50/p95 of requestAnimationFrame gaps, idle and while editing.
import { launch, openTemplate, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const [dir, rate] = [process.argv[2], Number(process.argv[3])];
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + '/full/' + f);
const { browser, page } = await launch({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
await openTemplate(page, dir, 'Photo dump story');
await page.setInputFiles('input[type=file][multiple]', files);
await page.waitForTimeout(3500);
const cdp = await page.context().newCDPSession(page);
const rec = (name) => page.evaluate((n) => { window.__gaps = []; let last = 0; window.__run = true; const f = (t) => { if (last) window.__gaps.push(t - last); last = t; if (window.__run) requestAnimationFrame(f); }; requestAnimationFrame(f); }, name);
const stop = () => page.evaluate(() => { window.__run = false; const g = window.__gaps.slice(1).sort((a, b) => a - b); const q = (p) => g[Math.min(g.length - 1, Math.floor(p * g.length))]; return { n: g.length, p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +g[g.length - 1].toFixed(0) }; });
const tap = async (loc) => { await loc.tap({ timeout: 20000 }); };
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
// idle: the story plays
await rec(); await page.waitForTimeout(6000); const idle = await stop();
// editing: filters, colour, words
await rec();
if (dir === '0') {
  await tap(page.getByRole('tab', { name: /^Filter$/ })); await page.waitForTimeout(800);
  for (const i of [1, 2, 3]) { await tap(page.locator('.filter').nth(i)); await page.waitForTimeout(700); }
  await tap(page.getByRole('tab', { name: /^Text$/ })); await page.waitForTimeout(600);
  const f = page.locator('.field input').first(); await f.fill(''); await f.pressSequentially('diwali dump', { delay: 120 });
  await page.waitForTimeout(1500);
} else {
  await tap(page.locator('.v2-tool', { hasText: /^Look/ })); await page.waitForTimeout(800);
  if (dir === 'c' || dir === 'a') { await tap(page.locator('.subs .chip', { hasText: 'Filter' })); await page.waitForTimeout(600); }
  for (const i of [1, 2, 3]) { await tap(page.locator('.filter').nth(i)); await page.waitForTimeout(700); }
  await tap(page.locator('.v2-tool', { hasText: /^Words/ })); await page.waitForTimeout(600);
  const f = page.locator('.field input').first(); await f.fill(''); await f.pressSequentially('diwali dump', { delay: 120 });
  await page.waitForTimeout(1500);
}
const edit = await stop();
console.log(JSON.stringify({ dir, rate, idle, edit }));
await browser.close();
