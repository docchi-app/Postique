import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const { chromium } = require('/opt/node22/lib/node_modules/playwright');
export const URL = process.env.URL || 'http://127.0.0.1:4173';
export const SAMPLES = '/home/user/Postique/public/samples';
export async function launch(opts = {}) {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...opts,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('PAGEERR', e.message));
  page.on('console', (m) => m.text().startsWith('tapSlot') && console.log(m.text())); page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && console.error('CONSOLE', m.text()));
  return { browser, ctx, page };
}
export async function openTemplate(page, dir, name, { lang = 'en', side } = {}) {
  await page.goto('about:blank');
  await page.goto(`${URL}/?dir=${dir}`);
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem('postique.lang', l); localStorage.setItem('postique.guide.skip', '1'); }, lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  if (side) { await page.locator('.split button', { hasText: side }).click(); await page.waitForTimeout(500); }
  if (lang === 'hi') {
    // The Hindi list has the same order: find the English name's place first.
    const en = await page.evaluate(() => { localStorage.setItem('postique.lang', 'en'); return 0; });
    await page.reload(); await page.waitForSelector('.grid .card');
    if (side) { await page.locator('.split button', { hasText: side }).click(); await page.waitForTimeout(500); }
    const names = await page.locator('.grid .card .card-name').allInnerTexts();
    const idx = names.indexOf(name);
    await page.evaluate(() => localStorage.setItem('postique.lang', 'hi'));
    await page.reload(); await page.waitForSelector('.grid .card');
    if (side) { await page.locator('.split button').nth(side === 'Creator' ? 1 : 0).click(); await page.waitForTimeout(500); }
    await page.locator('.grid .card').nth(idx).click();
  } else
  await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first().click();
  await page.waitForSelector('.editor');
  await page.waitForTimeout(1200);
}
