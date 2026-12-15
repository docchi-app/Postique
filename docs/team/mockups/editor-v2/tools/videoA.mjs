// Walkthrough of direction A in mock mode, 390x844: photos -> grid (drag the sheet up) -> words with keyboard zoom -> look -> close sheet -> reels preview -> save.
import { chromium } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.argv[2] || 'shots/videoA';
fs.mkdirSync(OUT, { recursive: true });
const tmp = `${OUT}/tmp`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', recordVideo: { dir: tmp, size: { width: 390, height: 844 } } });
await ctx.addInitScript(() => {
  addEventListener('pointerdown', (e) => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;z-index:99999;pointer-events:none;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(215,255,61,.55);box-shadow:0 0 0 2px rgba(215,255,61,.9);transition:transform .45s ease-out,opacity .45s ease-out`;
    document.body.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = '0'; });
    setTimeout(() => d.remove(), 500);
  }, true);
});
const page = await ctx.newPage();
const created = Date.now();
await page.goto((process.env.URL || 'http://127.0.0.1:4173') + '/#mock=1&dir=a&tpl=dump');
await page.waitForSelector('.editor.v2');
const trimFrom = Math.max(0, (Date.now() - created) / 1000 - 0.1);
await page.waitForTimeout(2800);                                      // dashed pulses + coach line
const tap = async (loc, wait = 800) => { await loc.tap(); await page.waitForTimeout(wait); };
const dragHead = async (dy) => { const b = await page.locator('.a-head').boundingBox(); const x = b.x + 130, y = b.y + 22; await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(x, y + (dy * i) / 10); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(900); };
await tap(page.locator('.h-add'), 3000);                              // photos in
await dragHead(-90);                                                  // sheet up: the grid, the card stays visible
await tap(page.locator('.pg-btn').nth(2), 900);                       // pick photo 3
await tap(page.locator('.pg-actions .chip.ico').first(), 1000);       // move it earlier
await dragHead(110);                                                  // back to half
await tap(page.locator('.v2-tool', { hasText: /^Words/ }), 700);
await tap(page.locator('.field input').first(), 900);                 // keyboard + zoom on the box
for (const k of ['d', 'i', 'w', 'a', 'l', 'i']) await tap(page.locator('.mk-key', { hasText: new RegExp('^' + k + '$', 'i') }).first(), 150);
await page.waitForTimeout(1700);
await tap(page.locator('.mk-top button'), 1100);                      // Done
await tap(page.locator('.v2-tool', { hasText: /^Look/ }), 800);
await tap(page.locator('.subs .chip').nth(1), 500);
await tap(page.locator('.filter').nth(2), 1300);
await tap(page.locator('.filter').nth(4), 1200);
await tap(page.locator('.v2-tool.on'), 1000);                         // close the sheet: card at full size
await tap(page.locator('.fmt-b').nth(2), 1500);                       // Reels safe area
await tap(page.locator('.v2-hbtn.q'), 1400);                          // how to use
await tap(page.locator('.how-got'), 600);
await tap(page.locator('.v2-save'), 1500);                            // Save
await ctx.close();
const v = fs.readdirSync(tmp).find((x) => x.endsWith('.webm'));
fs.renameSync(`${tmp}/${v}`, `${OUT}/raw.webm`);
fs.rmSync(tmp, { recursive: true });
const { execFileSync } = await import('node:child_process');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(trimFrom), '-i', `${OUT}/raw.webm`, '-an', '-vf', 'setpts=PTS/1.6', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4', `${OUT}/a.webm`]);
fs.rmSync(`${OUT}/raw.webm`);
const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${OUT}/a.webm`]).toString().trim();
console.log('a.webm', fs.statSync(`${OUT}/a.webm`).size, 'bytes', dur, 's');
await browser.close();
