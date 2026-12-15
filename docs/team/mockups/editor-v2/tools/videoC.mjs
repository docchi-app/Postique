// Walkthrough of direction C in mock mode (drawn keyboard), 390x844: photos -> words with the zoom -> look -> save.
import { chromium } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.argv[2] || 'shots/videoC';
fs.mkdirSync(OUT, { recursive: true });
const tmp = `${OUT}/tmp`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', recordVideo: { dir: tmp, size: { width: 390, height: 844 } } });
await ctx.addInitScript(() => {
  addEventListener('pointerdown', (e) => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;z-index:99999;pointer-events:none;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(215,255,61,.55);box-shadow:0 0 0 2px rgba(215,255,61,.9);transition:transform .45s cubic-bezier(.22,1,.36,1),opacity .45s;`;
    document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = '0'; });
    setTimeout(() => d.remove(), 500);
  }, true);
});
const page = await ctx.newPage();
const created = Date.now();
await page.goto('http://127.0.0.1:4180/index.html#mock=1&dir=c&tpl=dump');
await page.waitForSelector('.editor.v2');
const trimFrom = Math.max(0, (Date.now() - created) / 1000 - 0.1);
await page.waitForTimeout(2600);
const tap = async (loc, wait = 800) => { await loc.tap(); await page.waitForTimeout(wait); };
await tap(page.locator('.h-add'), 3200);                       // photos
await tap(page.locator('.v2-cta'), 900);                       // Next: Words
await tap(page.locator('.field input').first(), 900);          // keyboard + zoom
for (const k of ['d', 'i', 'w', 'a', 'l', 'i']) await tap(page.locator('.mk-key', { hasText: new RegExp('^' + k + '$', 'i') }).first(), 160);
await page.waitForTimeout(1800);
await tap(page.locator('.mk-top button'), 1300);               // Done
await tap(page.locator('.v2-tool', { hasText: /^Look/ }), 1000);   // Look (the big button already says Save)
await tap(page.locator('.subs .chip', { hasText: 'Filter' }), 600);
await tap(page.locator('.filter').nth(2), 1400);
await tap(page.locator('.filter').nth(4), 1200);
await tap(page.locator('.v2-cta'), 1200);                      // Save
await page.waitForTimeout(1500);
await ctx.close();
const v = fs.readdirSync(tmp).find((x) => x.endsWith('.webm'));
fs.renameSync(`${tmp}/${v}`, `${OUT}/raw.webm`);
fs.rmSync(tmp, { recursive: true });
import('node:child_process').then(({ execFileSync }) => {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(trimFrom), '-i', `${OUT}/raw.webm`, '-an', '-vf', 'setpts=PTS/1.25', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', `${OUT}/c.webm`]);
  fs.rmSync(`${OUT}/raw.webm`);
  console.log('c.webm', fs.statSync(`${OUT}/c.webm`).size);
});
await browser.close();
