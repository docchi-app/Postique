// Shared by qa/reel-phone*.mjs: the real app on a phone screen, a Creator kit, and Product reel opened from Home with photos.
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const URL = process.env.URL || 'http://127.0.0.1:5199';
export const SCRATCH = process.env.OUT || '/tmp/reel-phone';
fs.mkdirSync(SCRATCH, { recursive: true });
export const wait = (p, ms = 350) => p.waitForTimeout(ms);

export async function open(browser, { w = 360, h = 740, lang = 'en', dsf = 1, errors = [], clock = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.addInitScript((lang) => {
    if (sessionStorage.getItem('pq-seeded')) return;
    sessionStorage.setItem('pq-seeded', '1');
    localStorage.setItem('postique.dev.creator', '1');
    localStorage.setItem('postique.lang', lang);
  }, lang);
  if (clock) await ctx.clock.install();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.waitForSelector('.grid .card');
  await page.evaluate(async (lang) => {
    const { kitStore } = await import('/src/creator/kitStore.ts');
    const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
    await kitStore.put({ ...NEUTRAL_KIT, name: lang === 'hi' ? 'गुलमोहर बेकर्स' : 'Gulmohar Bakes', kind: 'food', lang, colour: KIND_COLOUR.food, signature: KIND_SIGNATURE.food });
  }, lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await wait(page, 700);
  return { ctx, page };
}

/** n distinct photos (different colours, a number and a ring each, 4:5 and some landscape) as files for the picker. */
export async function photoFiles(page, n, small = false) {
  const urls = await page.evaluate(([n, small]) => Array.from({ length: n }, (_, i) => {
    const c = document.createElement('canvas');
    const k = small ? 0.4 : 1;
    c.width = (i % 2 ? 1600 : 1200) * k; c.height = (i % 2 ? 1200 : 1500) * k;
    const g = c.getContext('2d'); g.scale(k, k); const W = c.width / k, H = c.height / k;
    const hue = (i * 67) % 360;
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, `hsl(${hue} 60% 62%)`); gr.addColorStop(1, `hsl(${hue + 40} 55% 28%)`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fff'; g.lineWidth = 40; g.beginPath(); g.arc(W / 2, H / 2, 320, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 420px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), W / 2, H / 2);
    return c.toDataURL('image/jpeg', 0.9);
  }), [n, small]);
  return urls.map((u, i) => ({ name: `p${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(u.split(',')[1], 'base64') }));
}

/** From Home: the Creator tab, Product reel, "Several products", n photos through the picker. Ends on the editor. */
export async function openProductReel(page, { n = 5, small = false, job = /Product reel|प्रोडक्ट रील/ } = {}) {
  await page.locator('button', { hasText: /^(Creator|क्रिएटर)/ }).first().click();
  await wait(page, 900);
  await page.locator('.card', { hasText: job }).first().click();
  await page.waitForSelector('.v2-bar');
  await wait(page, 900);
  await page.locator('.cr-chip:visible', { hasText: /Several products|कई प्रोडक्ट/ }).first().click();
  await wait(page, 500);
  const files = (await photoFiles(page, 5, small)).slice(0, n);
  for (const f of files) {
    const fc = page.waitForEvent('filechooser');
    await page.locator('.ci-thumb.empty:visible').first().click();
    await (await fc).setFiles([f]);
    await wait(page, 900);
  }
  await wait(page, 2500);
}

export const tool = async (page, i) => {
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${i}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${i})`).click();
  await wait(page, 600);
};
/** Look tool: sub-tab `n` (style 0, photo size 1, frame 2, colour 3, motion 4), then the chip at index or with those words. */
export async function look(page, n, chip, opts) {
  await tool(page, 3);
  await page.locator('.a-sheet [role=tab]:visible').nth(n).click();
  await wait(page, 250);
  const chips = page.locator('.a-sheet [role=tablist] ~ * .cr-chip:visible, .a-sheet .lk-row .cr-chip:visible');
  await (typeof chip === 'number' ? chips.nth(chip) : chips.filter({ hasText: chip }).first()).click(opts);
}
/** The Music tool: the first suggested song, then wait for the song button. */
export async function addSong(page) {
  const music = page.locator('.v2-bar .v2-tool', { hasText: /Music|म्यूज़िक|संगीत/ });
  if (!(await page.locator('.v2-bar .v2-tool.on', { hasText: /Music|म्यूज़िक|संगीत/ }).count())) await music.click();
  await wait(page, 900);
  if (!(await page.locator('.mu-pill').count())) await page.locator('.mu-tile:visible').first().click();
  await page.locator('.mu-pill').waitFor({ timeout: 45000 });
  await wait(page, 800);
}
