import { chromium, URL, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const dir = process.argv[2];
const OUT = process.argv[3] || 'shots/video';
fs.mkdirSync(OUT, { recursive: true });
const tmp = `${OUT}/tmp-${dir}`;
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 4).map((f) => SAMPLES + '/full/' + f);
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
await page.goto(`${URL}/?dir=${dir}`);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('postique.guide.skip', '1'); });
await page.reload();
await page.waitForSelector('.grid .card');
await page.waitForTimeout(700);
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^Photo dump story$/ }) }).first().click();
await page.waitForSelector('.editor');
const trimFrom = Math.max(0, (Date.now() - created) / 1000 - 0.15);
await page.waitForTimeout(2200);
const tap = async (loc, wait = 900) => { await loc.click(); await page.waitForTimeout(wait); };
const tool = (re) => page.locator('.v2-tool', { hasText: re }).first();
// 1 photos
await page.setInputFiles('input[type=file][multiple]', files);
await page.waitForTimeout(3300);
// 2 words
if (dir === 'c') await tap(page.locator('.v2-cta')); else await tap(tool(/^Words/));
const f = page.locator('.field input, .field textarea').first();
await tap(f, 400);
await f.fill('');
await f.pressSequentially('diwali dump', { delay: 90 });
await page.waitForTimeout(2800);
await page.locator('.v2-title').click();
// 3 look
if (dir === 'c') await tap(page.locator('.v2-cta')); else await tap(tool(/^Look/));
if (dir === 'a') { await tap(page.locator('.a-grab'), 700); }
if (dir === 'c') await tap(page.locator('.subs .chip', { hasText: 'Filter' }), 600);
await tap(page.locator('.filter').nth(1), 1300);
await tap(page.locator('.filter').nth(3), 1200);
// 4 colour
if (dir === 'c') { await tap(page.locator('.subs .chip', { hasText: 'Colour' }), 600); }
else { if (dir === 'a') await tap(page.locator('.a-grab'), 400).catch(() => {}); await tap(tool(/^Colour/), 700); }
await tap(page.locator('.swatch').nth(2), 2000);
// 5 save
await tap(page.locator('.v2-save'), 2600);
await ctx.close();
const v = fs.readdirSync(tmp).find((x) => x.endsWith('.webm'));
fs.renameSync(`${tmp}/${v}`, `${OUT}/${dir}-raw.webm`);
import('node:child_process').then(({ execFileSync }) => { execFileSync('ffmpeg', ['-v','error','-y','-ss',String(trimFrom),'-i',`${OUT}/${dir}-raw.webm`,'-an','-c:v','libvpx-vp9','-b:v','0','-crf','34','-row-mt','1','-deadline','good','-cpu-used','2',`${OUT}/${dir}.webm`]); fs.rmSync(`${OUT}/${dir}-raw.webm`); console.log(dir, fs.statSync(`${OUT}/${dir}.webm`).size); });
fs.rmSync(tmp, { recursive: true });
await browser.close();
