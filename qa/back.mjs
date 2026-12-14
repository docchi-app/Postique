#!/usr/bin/env node
/*
 * Back-button behaviour on the website (the app's Android back button runs the same handler, simulated here through the
 * website stand-in for @capacitor/app, window.__capApp). Checks, against a built site (npm run build && npm run preview, URL=http://localhost:4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 *   - a sheet closes before the editor is left, and Home's scroll position comes back
 *   - closing a sheet with its own X leaves no history entry behind (one back still leaves the editor)
 *   - the filter strength panel and the how-to guide close before the editor is left, and the header arrow leaves outright
 *   - a refresh inside the editor needs only one back to leave the app
 *   - native path: sheet, then editor, then (on Home) the app is sent to the background
 *
 *   node qa/back.mjs      (env URL, default http://localhost:5173)
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));

let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const pause = (ms = 450) => page.waitForTimeout(ms);
const editorUp = () => page.locator('.editor').count().then((n) => n > 0);
const sheetUp = () => page.getByRole('dialog', { name: 'Save and share' }).count().then((n) => n > 0);
const homeUp = () => page.locator('.grid .card').count().then((n) => n > 0);
const scrollY = () => page.evaluate(() => Math.round(window.scrollY));

async function fresh() {
  await page.goto('about:blank');
  await page.goto(url);
  await page.waitForSelector('.grid .card');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.grid .card');
}
async function openCard(n, keepGuide = false) {
  const card = page.locator('.grid .card').nth(n);
  await card.scrollIntoViewIfNeeded();
  const y = await scrollY();
  await card.click();
  await page.waitForSelector('.editor');
  await pause();
  // A template's how-to guide opens by itself the first time; it counts as a panel for back, so most checks dismiss it first.
  if (!keepGuide && (await page.locator('.guide.open').count())) {
    await page.locator('.guide.open .secondary').click();
    await pause();
  }
  return y;
}

// 1. Sheet closes first, then the editor, then Home with its scroll back.
await fresh();
const y0 = await openCard(6);
check('Home was scrolled before opening', y0 > 100, `scrollY ${y0}`);
await page.locator('.editor .top .primary').click();
await pause();
check('Save sheet is open', await sheetUp());
await page.goBack();
await pause(600);
check('back closes the Save sheet', !(await sheetUp()));
check('...and the editor is still there', await editorUp());
await page.goBack();
await pause(600);
check('second back returns to Home', (await homeUp()) && !(await editorUp()));
const y1 = await scrollY();
check('Home scroll position restored', Math.abs(y1 - y0) <= 2, `${y0} -> ${y1}`);

// 2. Closing the sheet with its X leaves no history entry: one back still leaves the editor.
await openCard(6);
await page.locator('.editor .top .primary').click();
await pause();
await page.getByRole('button', { name: 'Close' }).click();
await pause(600);
check('X closes the Save sheet', !(await sheetUp()) && (await editorUp()));
await page.goBack();
await pause(600);
check('one back after X leaves the editor (no dangling entry)', (await homeUp()) && !(await editorUp()));
const len = await page.evaluate(() => history.length);

// 3. Back twice while a sheet is open in quick succession never leaves the editor with the sheet's help.
await openCard(6);
await page.locator('.editor .top .primary').click();
await pause();
await page.goBack();
await pause(600);
await page.goBack();
await pause(600);
check('sheet then editor, again', (await homeUp()) && !(await editorUp()));
check('history did not grow across repeated opens', (await page.evaluate(() => history.length)) <= len + 1, `length ${len} -> ${await page.evaluate(() => history.length)}`);

// 4. Panels: the filter strength panel and the how-to guide close before the editor.
await openCard(0, true);
const guide = page.locator('.guide.open');
if (await guide.count()) {
  await page.goBack();
  await pause(500);
  check('back closes the open how-to guide first', !(await page.locator('.guide.open').count()) && (await editorUp()));
} else console.log('skip  template 0 has no first-use guide');
await page.getByRole('tab', { name: /filter/i }).click();
await pause();
const filters = page.locator('.filters .filter');
await filters.nth(1).click();
await filters.nth(1).click();
await pause();
check('strength panel is open', (await page.locator('.strength').count()) > 0);
await page.goBack();
await pause(500);
check('back closes the strength panel first', !(await page.locator('.strength').count()) && (await editorUp()));
await page.goBack();
await pause(600);
check('next back leaves the editor', await homeUp());

// 5. The header arrow leaves outright, even with a panel open.
await openCard(0);
await page.getByRole('tab', { name: /filter/i }).click();
await pause();
await filters.nth(1).click();
await filters.nth(1).click();
await pause();
await page.locator('.editor .top .ghost').click();
await pause(600);
check('header arrow leaves the editor even with the strength panel open', (await homeUp()) && !(await editorUp()));

// 6. Credits dialog on Home closes with the app's back handler (on the website only through the app's handler; the browser's own back there leaves the page).
await page.getByRole('button', { name: /credits/i }).click();
await pause();
check('credits dialog is open', (await page.getByRole('dialog').count()) > 0);
await page.evaluate(() => window.__capApp.listeners.backButton());
await pause(500);
check('native back closes credits', (await page.getByRole('dialog').count()) === 0);

// 7. Native path: sheet -> editor -> Home -> minimize.
await openCard(2);
await page.locator('.editor .top .primary').click();
await pause();
await page.evaluate(() => window.__capApp.listeners.backButton());
await pause(600);
check('native back closes the Save sheet', !(await sheetUp()) && (await editorUp()));
await page.evaluate(() => window.__capApp.listeners.backButton());
await pause(600);
check('native back leaves the editor', (await homeUp()) && !(await editorUp()));
check('not minimized yet', (await page.evaluate(() => window.__capApp.minimized)) === 0);
await page.evaluate(() => window.__capApp.listeners.backButton());
await pause();
check('native back on Home minimizes the app', (await page.evaluate(() => window.__capApp.minimized)) === 1);

// 7b. While a file is being made, back does nothing (the sheet and the editor stay), then closes the sheet once it is ready.
await openCard(2);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await page.locator('input[type=file][multiple]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
await pause(1200);
await page.locator('.editor .top .primary').click();
await pause();
await page.locator('.sheet .primary.wide').click();
await pause(300);
const making = (await page.locator('.making').count()) > 0;
check('export is running', making);
await page.goBack();
await pause(600);
check('web back during an export does nothing', (await sheetUp()) && (await editorUp()) && (await page.locator('.making, .result').count()) > 0);
await page.evaluate(() => window.__capApp.listeners.backButton());
await pause(600);
check('native back during an export does nothing', (await sheetUp()) && (await editorUp()));
await page.waitForSelector('.result', { timeout: 90000 });
await page.goBack();
await pause(600);
check('back closes the sheet once the file is ready', !(await sheetUp()) && (await editorUp()));
await page.goBack();
await pause(600);
check('...and the next back returns to Home', await homeUp());

// 8. Refresh inside the editor: one back leaves (to the page before the app).
await fresh();
await openCard(1);
await page.reload();
await page.waitForSelector('.grid .card');
await pause(600);
check('refresh in the editor lands on Home', (await homeUp()) && !(await editorUp()));
check('...without a stale editor history state', (await page.evaluate(() => history.state?.editor ?? null)) === null);
await page.goBack();
await pause(600);
check('one back after refresh leaves the app', page.url() === 'about:blank', page.url());

check('no console errors', errors.length === 0, errors.join(' | ').slice(0, 300));
await browser.close();
console.log(bad ? `\n${bad} check(s) FAILED` : '\nall checks passed');
process.exit(bad ? 1 : 0);
