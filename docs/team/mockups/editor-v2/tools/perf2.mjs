import { launch, openTemplate, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const [dir, rate] = [process.argv[2], Number(process.argv[3])];
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + '/full/' + f);
const { browser, page } = await launch({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
await openTemplate(page, dir, 'Photo dump story');
await page.setInputFiles('input[type=file][multiple]', files);
await page.waitForTimeout(3500);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await page.evaluate(() => { window.__g = []; let last = 0; const f = (t) => { if (last) window.__g.push([t, t - last]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([e.startTime, e.duration]))).observe({ entryTypes: ['longtask'] }); });
const mark = async (name, fn, wait = 1200) => { const t0 = await page.evaluate(() => performance.now()); await fn(); await page.waitForTimeout(wait); const r = await page.evaluate((t) => { const g = window.__g.filter((x) => x[0] >= t).map((x) => x[1]); const lt = window.__lt.filter((x) => x[0] >= t); return { maxGap: Math.round(Math.max(...g)), over50: g.filter((x) => x > 50).length, longtasks: lt.map((x) => Math.round(x[1])).join(',') }; }, t0); console.log(dir, rate, name.padEnd(14), JSON.stringify(r)); };
const T = (l) => l.tap({ timeout: 20000 });
if (dir === '0') {
  await mark('filter tab', () => T(page.getByRole('tab', { name: /^Filter$/ })));
  await mark('filter 1', () => T(page.locator('.filter').nth(1)));
  await mark('filter 2', () => T(page.locator('.filter').nth(2)));
  await mark('text tab', () => T(page.getByRole('tab', { name: /^Text$/ })));
} else {
  await mark('Look', () => T(page.locator('.v2-tool', { hasText: /^Look/ })));
  if (dir === 'c') await mark('Filter sub', () => T(page.locator('.subs .chip', { hasText: 'Filter' })));
  await mark('filter 1', () => T(page.locator('.filter').nth(1)));
  await mark('filter 2', () => T(page.locator('.filter').nth(2)));
  await mark('Words', () => T(page.locator('.v2-tool', { hasText: /^Words/ })));
}
const f = page.locator('.field input').first();
await mark('focus+fill', async () => { await f.focus(); await f.fill(''); });
await mark('type 11 keys', () => f.pressSequentially('diwali dump', { delay: 120 }), 2500);
await browser.close();
