#!/usr/bin/env node
/*
 * Back-button behaviour on the website; the app's Android back button runs the same handler, which the website stand-in for
 * @capacitor/app (window.__capApp) lets this script press. Checks, against a built site (npm run build && npm run preview, URL=http://localhost:4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 *   - a sheet closes before the editor is left, and Home's scroll position comes back
 *   - closing a sheet with its own X leaves no history entry behind (one back still leaves the editor)
 *   - the filter strength panel closes before (the how-to guide does not catch back) the editor is left, and the header arrow leaves outright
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
const has = async (loc) => (await loc.count()) > 0;
const editorUp = () => has(page.locator('.editor'));
const sheetUp = () => has(page.getByRole('dialog', { name: 'Save and share' }));
const discardUp = () => has(page.getByRole('dialog', { name: 'Discard your changes?' }));
const homeUp = () => has(page.locator('.grid .card'));
const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
const webBack = async () => (await page.goBack(), await pause(600));
const nativeBack = async () => (await page.evaluate(() => window.__capApp.backButton()), await pause(600));
const openSheet = async () => (await page.locator('.editor .top .primary').click(), await pause());
const arrow = async () => (await page.locator('.editor .top .ghost').click(), await pause(600));
const pickFilter = async () => {
  await page.getByRole('tab', { name: /filter/i }).click();
  await pause();
  await page.locator('.filters .filter').nth(1).click();
  await pause(200);
};
const openStrength = async () => {
  await pickFilter();
  await page.locator('.filters .filter').nth(1).click();
  await pause();
};

async function fresh() {
  await page.goto('about:blank');
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.grid .card');
  await pause(1500); // the cards' rise-in and first thumbnails settle before any scroll is measured
}
// The checks run on these templates, found by name so new templates added at the top of Home do not change what is tested.
// Home is Personal | Creator (wave 1): a card on the other side is reached with that side's tab first.
const CARDS = { 0: 'Photo dump grid', 1: 'Month recap', 2: 'Besties', 6: 'Then / now' };
async function openCard(n, keepGuide = false) {
  const card = page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: new RegExp('^' + CARDS[n].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) });
  if (!(await has(card))) {
    await page.locator('.split button:not(.on)').click();
    await pause(700);
  }
  await card.scrollIntoViewIfNeeded();
  await pause(300); // let a scroll in motion come to rest before reading where Home is
  const y = await scrollY();
  await card.click();
  await page.waitForSelector('.editor');
  await pause();
  // A template's how-to guide opens by itself the first time; it counts as a panel for back, so most checks dismiss it first.
  if (!keepGuide && (await has(page.locator('.guide.open')))) {
    await page.locator('.guide.open .secondary').click();
    await pause();
  }
  return y;
}

// 1. Unedited: the sheet closes first, then the editor leaves with no prompt, and Home's scroll comes back.
await fresh();
const y0 = await openCard(6);
check('Home was scrolled before opening', y0 > 100, `scrollY ${y0}`);
const len0 = await page.evaluate(() => history.length);
await openSheet();
check('Save sheet is open', await sheetUp());
await webBack();
check('back closes the Save sheet, the editor stays', !(await sheetUp()) && (await editorUp()));
await webBack();
check('second back returns to Home with no prompt', (await homeUp()) && !(await editorUp()) && !(await discardUp()));
const y1 = await scrollY();
check('Home scroll position restored', Math.abs(y1 - y0) <= 2, `${y0} -> ${y1}`);

// 2. Closing the sheet with its X leaves no history entry: one back still leaves the editor, and history does not grow.
await openCard(6);
await openSheet();
await page.getByRole('button', { name: 'Close' }).click();
await pause(600);
check('X closes the Save sheet', !(await sheetUp()) && (await editorUp()));
await webBack();
check('one back after X leaves the editor (no dangling entry)', (await homeUp()) && !(await editorUp()));
const len1 = await page.evaluate(() => history.length);
check('history did not grow across repeated opens', len1 <= len0, `length ${len0} -> ${len1}`);

// 3. Panels close before the editor is left; an edited editor then asks before discarding.
await openCard(0, true);
if (await has(page.locator('.guide.open'))) {
  await webBack();
  check('back with the how-to guide open leaves the editor in one press', (await homeUp()) && !(await editorUp()));
  await openCard(0);
} else console.log('skip  template 0 has no first-use guide');
await openStrength();
check('strength panel is open', await has(page.locator('.strength')));
await webBack();
check('back closes the strength panel first', !(await has(page.locator('.strength'))) && (await editorUp()) && !(await discardUp()));
await webBack();
check('edited: back asks "Discard your changes?"', (await discardUp()) && (await editorUp()));
await webBack();
check('back while the dialog is open = Keep editing', !(await discardUp()) && (await editorUp()));
await webBack();
await page.getByRole('button', { name: 'Keep editing' }).click();
await pause();
check('Keep editing stays in the editor', !(await discardUp()) && (await editorUp()));
await webBack();
await page.getByRole('button', { name: 'Discard' }).click();
await pause(600);
check('Discard goes Home', (await homeUp()) && !(await editorUp()) && !(await discardUp()));
check('...leaving no extra history entry', (await page.evaluate(() => history.length)) <= len0);

// 4. The header arrow: unedited leaves outright, even with a panel open; edited asks first.
await openCard(0);
await arrow();
check('arrow, unedited: leaves with no prompt', (await homeUp()) && !(await discardUp()));
await openCard(0);
await openStrength();
await arrow();
check('arrow, edited: asks, panel still open behind', (await discardUp()) && (await editorUp()));
await page.getByRole('button', { name: 'Discard' }).click();
await pause(600);
check('...Discard leaves', (await homeUp()) && !(await editorUp()));

// 5. Credits dialog on Home closes with the app's handler (the browser's own back there leaves the page).
await page.getByRole('button', { name: /credits/i }).click();
await pause();
check('credits dialog is open', await has(page.getByRole('dialog')));
await nativeBack();
check('native back closes credits', !(await has(page.getByRole('dialog'))));

// 6. Native path, unedited: sheet -> editor -> Home -> minimize.
await openCard(2);
await openSheet();
await nativeBack();
check('native back closes the Save sheet', !(await sheetUp()) && (await editorUp()));
await nativeBack();
check('native back leaves the editor', (await homeUp()) && !(await editorUp()));
check('not minimized yet', (await page.evaluate(() => window.__capApp.minimized)) === 0);
await nativeBack();
check('native back on Home minimizes the app', (await page.evaluate(() => window.__capApp.minimized)) === 1);

// 7. Native path, edited: back asks; back again keeps editing; then Discard.
await openCard(2);
await pickFilter();
await nativeBack();
check('native back, edited: asks', await discardUp());
await nativeBack();
check('native back while asked = Keep editing', !(await discardUp()) && (await editorUp()));
await nativeBack();
await page.getByRole('button', { name: 'Discard' }).click();
await pause(600);
check('native Discard goes Home', (await homeUp()) && !(await editorUp()));

// 8. An export: back does nothing while files are made; saving them counts as saved (no prompt on leaving).
await openCard(2);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await page.locator('input[type=file][multiple]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
await pause(1200);
await openSheet();
await page.locator('.sheet .primary.wide').click();
await pause(300);
check('export is running', await has(page.locator('.making')));
await webBack();
check('web back during an export does nothing', (await sheetUp()) && (await editorUp()) && (await has(page.locator('.making, .result'))));
await nativeBack();
check('native back during an export does nothing', (await sheetUp()) && (await editorUp()));
await page.waitForSelector('.result', { timeout: 90000 });
await webBack();
check('back closes the sheet once the file is ready', !(await sheetUp()) && (await editorUp()));
await webBack();
check('edited and not saved: back asks', await discardUp());
await page.getByRole('button', { name: 'Keep editing' }).click();
await pause();
await openSheet();
await page.locator('.sheet .primary.wide').click();
await page.waitForSelector('.result', { timeout: 90000 });
await page.locator('.sheet .row .secondary.wide').click(); // download the files: now "saved"
await pause(1000);
await page.getByRole('button', { name: 'Close' }).click();
await pause(600);
await webBack();
check('after saving, back leaves with no prompt', (await homeUp()) && !(await discardUp()));

// 9a. Taps that change nothing are not edits: the filter that is already on, the type style already chosen, text reset while unchanged.
await fresh();
await openCard(0);
await page.getByRole('tab', { name: /filter/i }).click();
await pause();
await page.locator('.filters .filter.on').click();
await pause(200);
await page.getByRole('tab', { name: /text/i }).click();
await pause();
await page.locator('.tchip.on').click();
await pause(600);
await page.locator('.hint .link').click();
await pause(200);
await webBack();
check('taps that change nothing are not edits (no prompt)', (await homeUp()) && !(await discardUp()));

// 9b. The dialog is modal: labelled, focus stays inside, Esc keeps editing, focus returns to where it was.
await openCard(0);
await page.getByRole('tab', { name: /filter/i }).click();
await pause();
await page.locator('.filters .filter').nth(1).click();
await pause(200);
await webBack();
const dlg = page.getByRole('dialog', { name: 'Discard your changes?' });
check('dialog is aria-modal', (await dlg.getAttribute('aria-modal')) === 'true');
check('dialog has a description', ((await dlg.evaluate((el) => document.getElementById(el.getAttribute('aria-describedby') ?? '')?.textContent)) ?? '').length > 10);
check('focus starts on Keep editing', (await page.evaluate(() => document.activeElement?.textContent)) === 'Keep editing');
let inside = true;
for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab']) {
  await page.keyboard.press(key);
  inside = inside && (await dlg.evaluate((el) => el.contains(document.activeElement)));
}
check('Tab and Shift+Tab keep focus inside the dialog', inside);
await page.keyboard.press('Escape');
await pause(300);
check('Esc = Keep editing', !(await discardUp()) && (await editorUp()));
check('focus returns to the filter that had it', await page.evaluate(() => !!document.activeElement?.classList.contains('filter')));
await arrow();
await page.getByRole('button', { name: 'Discard' }).click();
await pause(600);

// 9c. Back during the open transition is not lost (web: the browser steps back right after the editor's entry is pushed).
await fresh();
await page.evaluate(() => {
  const push = history.pushState.bind(history);
  window.__push = history.pushState;
  history.pushState = (...a) => (push(...a), history.back());
});
await page.locator('.grid .card').nth(1).click();
await pause(900);
check('web back right after opening cancels the open', (await homeUp()) && !(await editorUp()));
check('...leaving no editor history state', (await page.evaluate(() => history.state?.editor ?? null)) === null);
await page.evaluate(() => (history.pushState = window.__push));
// Native: back at the same moment as the tap. The app must neither minimize nor end up in the editor.
await page.evaluate(() => {
  document.querySelector('.grid .card').click();
  window.__capApp.backButton();
});
await pause(900);
check('native back right after opening cancels the open', (await homeUp()) && !(await editorUp()));
check('...and the app is not minimized', (await page.evaluate(() => window.__capApp.minimized)) === 0);
check('...with no editor history state left', (await page.evaluate(() => history.state?.editor ?? null)) === null);
await openCard(1);
check('opening again after a cancelled open works', await editorUp());

// 9. Refresh inside the editor: one back leaves (to the page before the app).
await fresh();
await openCard(1);
await page.reload();
await page.waitForSelector('.grid .card');
await pause(600);
check('refresh in the editor lands on Home', (await homeUp()) && !(await editorUp()));
check('...without a stale editor history state', (await page.evaluate(() => history.state?.editor ?? null)) === null);
await webBack();
check('one back after refresh leaves the app', page.url() === 'about:blank', page.url());

check('no console errors', errors.length === 0, errors.join(' | ').slice(0, 300));
await browser.close();
console.log(bad ? `\n${bad} check(s) FAILED` : '\nall checks passed');
process.exit(bad ? 1 : 0);
