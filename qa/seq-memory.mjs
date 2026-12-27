#!/usr/bin/env node
/*
 * What saving a variable-slide post costs, through the real Save sheet with real phone-size photos (4000×3000 JPEGs):
 * fills a post with N photos (the multi-pick adds slides), saves slide images and/or the swipe video, and reports
 *   - the files: count, names (zero-padded), size (2160×2700), and for the video its length (ffprobe; ≤ 15 s at the most slides)
 *   - peak JS heap (CDP Runtime.getHeapUsage, every 50 ms) and peak renderer memory (RSS of the renderer process, every 100 ms)
 * against a built site (npm run build && npm run preview, URL=http://localhost:4173).
 *
 *   node qa/seq-memory.mjs PHOTO_DIR [template=Photo dump] [photos=23] [video=1]      (PHOTO_DIR: a folder of big JPEGs)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const [dir, name = 'Photo dump', nStr = '23', videoStr = '1'] = process.argv.slice(2);
if (!dir) throw new Error('usage: node qa/seq-memory.mjs PHOTO_DIR [template] [photos] [video]');
const n = +nStr;
const files = fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f)).sort().slice(0, n).map((f) => path.join(dir, f));
const url = process.env.URL || 'http://localhost:4173';
const keep = process.env.KEEP_DIR;
if (keep) fs.mkdirSync(keep, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-precise-memory-info'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
const cdp = await ctx.newCDPSession(page);
await cdp.send('Runtime.enable');

// Renderer RSS: the biggest "--type=renderer" process of this browser.
const rssMB = () => {
  try {
    const rows = execFileSync('ps', ['-eo', 'rss,args'], { maxBuffer: 1 << 26 }).toString().split('\n');
    const r = rows.filter((l) => /--type=renderer/.test(l) && /--enable-precise-memory-info/.test(l)).map((l) => parseInt(l.trim(), 10) / 1024);
    return r.length ? Math.max(...r) : 0;
  } catch {
    return 0;
  }
};
const peak = { heap: 0, rss: 0 };
const timers = [
  setInterval(async () => {
    try {
      const u = await cdp.send('Runtime.getHeapUsage');
      peak.heap = Math.max(peak.heap, u.usedSize / 1048576);
    } catch {
      /* page closed */
    }
  }, 50),
  setInterval(() => (peak.rss = Math.max(peak.rss, rssMB())), 100),
];

await page.goto(url);
await page.evaluate(() => (localStorage.clear(), localStorage.setItem('postique.guide.skip', '1')));
await page.reload();
await page.waitForSelector('.grid .card');
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first().click();
await page.waitForSelector('.editor.v2');
await page.waitForTimeout(1200);
const base = { heap: (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576, rss: rssMB() };
peak.heap = peak.rss = 0;
await page.locator('input[type=file][multiple]').setInputFiles(files);
await page.waitForFunction(() => !document.querySelector('.h-thumb.loading, .pg-btn.loading'), null, { timeout: 120000 });
await page.waitForTimeout(800);
const slides = await page.locator('.a-row .nums .pchip').count();
const pickPeak = { heap: peak.heap, rss: peak.rss };
const afterPick = { heap: (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576, rss: rssMB() };
console.log(`${name}: ${n} photos picked → ${slides} slides; ${await page.locator('.v2-sub b').innerText()}`);
console.log(`picking the photos: peak JS heap ${pickPeak.heap.toFixed(0)} MB, peak renderer ${pickPeak.rss.toFixed(0)} MB`);
console.log(`editor with the photos: JS heap ${afterPick.heap.toFixed(0)} MB, renderer ${afterPick.rss.toFixed(0)} MB (before: ${base.heap.toFixed(0)} / ${base.rss.toFixed(0)} MB)`);

peak.heap = peak.rss = 0;
// Editor v2: the Save sheet is reached through Preview (header pill, then "Save to phone").
await page.locator('.v2-top .v2-preview').click();
await page.waitForTimeout(600);
await page.locator('.pv-actions .primary').click();
await anyway(page);
await page.waitForTimeout(800);
if (videoStr === '0') {
  // slides only: untick the swipe video
  const vid = page.locator('.kind.tick', { hasText: /Swipe video/i });
  if ((await vid.count()) && (await vid.getAttribute('aria-checked')) === 'true') await vid.click();
}
const t0 = Date.now();
await page.getByRole('button', { name: /^Make \d+ files?$|^Make it$/ }).click();
await page.locator('.sheet h2', { hasText: /^Ready$/ }).waitFor({ timeout: 600000 });
const took = (Date.now() - t0) / 1000;
await page.waitForTimeout(500);
console.log(`saving: ${took.toFixed(1)} s; peak JS heap ${peak.heap.toFixed(0)} MB, peak renderer ${peak.rss.toFixed(0)} MB`);

// What was made: read the files back through the object URLs the sheet holds.
const made = await page.evaluate(async () => {
  const as = [...document.querySelectorAll('.sheet img, .sheet video')];
  return as.map((e) => ({ tag: e.tagName, src: e.currentSrc || e.src }));
});
console.log(`sheet shows ${made.length} previews`);
const names = await page.evaluate(() => [...document.querySelectorAll('.sheet [download], .sheet a')].map((a) => a.getAttribute('download') || a.textContent));
if (names.length) console.log('files:', names.join(', '));
// Download them all to see the names and sizes.
const saved = [];
page.on('download', async (d) => {
  const f = path.join(keep || '/tmp', d.suggestedFilename());
  await d.saveAs(f);
  saved.push(f);
});
// Scoped to the Save sheet: the Preview behind it has its own "Save to phone" button.
const saveBtn = page.getByRole('dialog', { name: 'Save and share' }).getByRole('button', { name: /^(Save|Download)/ }).first();
if (await saveBtn.count()) {
  await saveBtn.click();
  await page.waitForTimeout(350 * (slides + 3));
}
saved.sort();
for (const f of saved) {
  let extra = '';
  if (/\.mp4$/.test(f)) {
    try {
      extra = ' ' + execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0', f]).toString().trim().replace(/\n/g, ' ');
    } catch {
      extra = ' (no ffprobe)';
    }
  } else {
    try {
      extra = ' ' + execFileSync('identify', ['-format', '%wx%h', f]).toString();
    } catch {
      extra = '';
    }
  }
  console.log(`  ${path.basename(f)} ${(fs.statSync(f).size / 1e6).toFixed(2)} MB${extra}`);
  if (!keep) fs.rmSync(f);
}
timers.forEach(clearInterval);
console.log(errors.length ? 'console/page errors: ' + [...new Set(errors)].join(' | ') : '0 console or page errors');
await browser.close();
