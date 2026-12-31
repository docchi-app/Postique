#!/usr/bin/env node
/*
 * Back-button behaviour on the website; the app's Android back button runs the same handler, which the website stand-in for
 * @capacitor/app (window.__capApp) lets this script press. Checks, against a built site (npm run build && npm run preview, URL=http://localhost:4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 * Editor v2 (direction A): the editor has no Save button; Preview (header pill) opens the full-screen Preview whose "Save to phone" / "Share"
 * open the Save sheet. Back goes Save sheet -> Preview -> tool sheet (full -> half -> closed) -> editor leave (discard prompt if edited).
 *   - a sheet closes before the editor is left, and Home's scroll position comes back
 *   - closing a sheet with its own X leaves no history entry behind (one back still leaves the editor)
 *   - the filter strength panel and the how-to panel (both now catch back) close before the editor is left, and the header arrow leaves outright
 *   - a refresh inside the editor needs only one back to leave the app
 *   - native path: sheet, then editor, then (on Home) the app is sent to the background
 * Music R1 W1 (section 10, flag on through localStorage postique.dev.music): the Templates | Music tabs. Music has one history entry, Templates none;
 * the Templates tab from Music is a back step, never a push; back order overlay > editor > Music > Templates > minimise; each tab keeps its scroll;
 * an editor opened from Music (through Settings > Drafts) returns to Music; a refresh on Music shows Music with the flag on and Templates with it off.
 * (The "new designs" notification tap while on Music needs the app build: qa/home-tabs.mjs section APP.)
 *
 *   node qa/back.mjs      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import { seed } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';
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
// Drafts save every edit and leave without asking. These checks are about the leave prompt itself, which now only appears when the
// draft cannot be kept, so this run makes storage unavailable (as in a private window). The drafts flow is covered by qa/drafts.mjs.
await ctx.addInitScript(() => {
  indexedDB.open = () => {
    const r = { error: new DOMException('not allowed in this window', 'SecurityError') };
    setTimeout(() => r.onerror?.(), 0);
    return r;
  };
});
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
const editorUp = () => has(page.locator('.editor.v2'));
const previewUp = () => has(page.locator('.pv'));
const toolsUp = () => has(page.locator('.editor.v2 .a-sheet'));
const detent = () => page.evaluate(() => (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? 'closed');
const sheetUp = () => has(page.getByRole('dialog', { name: 'Save and share' }));
const discardUp = () => has(page.getByRole('dialog', { name: /Discard your changes\?|Couldn't save your draft/ }));
const homeUp = () => has(page.locator('.grid .card'));
const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
const webBack = async () => (await page.goBack(), await pause(600));
const nativeBack = async () => (await page.evaluate(() => window.__capApp.backButton()), await pause(600));
// The Save sheet is reached through Preview: header pill, then "Save to phone" (the first .primary in the Preview footer) or
// "Share" (the other button). The sheet starts by itself; Save also saves the files, Share does not.
const openPreview = async () => (await page.locator('.v2-top .v2-preview').click(), await pause(600));
const openSheet = async (button = '.primary', settle = 450) => {
  if (!(await previewUp())) await openPreview();
  await page.locator(`.pv-actions button${button}`).click();
  await anyway(page);
  await pause(settle);
};
const arrow = async () => (await page.locator('.v2-top .v2-back').click(), await pause(600));
const closeTools = async () => {
  if (await toolsUp()) {
    await page.locator('.v2-tool.on').click();
    await pause(500);
  }
};
// Look tool = Layout + Filter. At the half detent the Layout | Filter chips switch between them, so the Filter chip is pressed when the filters are not showing.
const showFilters = async () => {
  if (!(await has(page.locator('.v2-bar .v2-tool:nth-child(3).on')))) {
    await page.locator('.v2-bar .v2-tool:nth-child(3)').click(); // another tool switches, a closed sheet opens
    await pause();
  }
  if (!(await page.locator('.a-sheet .filters .filter').first().isVisible().catch(() => false))) {
    await page.locator('.a-sheet [role=tab]').filter({ hasText: /filter/i }).click();
    await pause();
  }
};
const pickFilter = async () => {
  await showFilters();
  await page.locator('.a-sheet .filters .filter').nth(1).click();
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
const CARDS = { 0: 'Album pages', 1: 'Trip ticket', 2: 'Birthday wish', 6: 'Then / now' };
async function openCard(n, keepTools = false) {
  const card = page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: new RegExp('^' + CARDS[n].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) });
  if (!(await has(card))) {
    await page.locator('.split button:not(.on)').click();
    await pause(700);
  }
  await card.scrollIntoViewIfNeeded();
  await pause(300); // let a scroll in motion come to rest before reading where Home is
  const y = await scrollY();
  await card.click();
  await page.waitForSelector('.editor.v2');
  await pause();
  // The tool sheet opens by itself (half) and counts as a panel for back (Preview -> sheet full -> half -> closed -> leave), so most checks close it first.
  if (!keepTools) await closeTools();
  return y;
}

// 1. Unedited: the sheet closes first, then the editor leaves with no prompt, and Home's scroll comes back.
await fresh();
const y0 = await openCard(6);
check('Home was scrolled before opening', y0 > 100, `scrollY ${y0}`);
const len0 = await page.evaluate(() => history.length);
await openSheet();
check('Save sheet is open (opened from Preview)', (await sheetUp()) && (await previewUp()));
await webBack();
check('back closes the Save sheet, Preview and the editor stay', !(await sheetUp()) && (await previewUp()) && (await editorUp()));
await webBack();
check('second back closes Preview, the editor stays', !(await previewUp()) && (await editorUp()) && !(await discardUp()));
await webBack();
check('third back returns to Home with no prompt', (await homeUp()) && !(await editorUp()) && !(await discardUp()));
const y1 = await scrollY();
check('Home scroll position restored', Math.abs(y1 - y0) <= 2, `${y0} -> ${y1}`);

// 2. Closing the sheet with its X leaves no history entry: one back still leaves the editor, and history does not grow.
await openCard(6);
await openSheet();
await page.getByRole('dialog', { name: 'Save and share' }).getByRole('button', { name: 'Close' }).click();
await pause(600);
check('X closes the Save sheet', !(await sheetUp()) && (await editorUp()) && (await previewUp()));
await page.locator('.pv-top .v2-back').click(); // Preview's own close: no history entry either
await pause(600);
check('Preview closes with its own arrow, the editor stays', !(await previewUp()) && (await editorUp()));
await webBack();
check('one back after X leaves the editor (no dangling entry)', (await homeUp()) && !(await editorUp()));
const len1 = await page.evaluate(() => history.length);
check('history did not grow across repeated opens', len1 <= len0, `length ${len0} -> ${len1}`);

// 3. Panels close before the editor is left; an edited editor then asks before discarding.
// (v2: the how-to guide is a panel in the tool sheet and DOES catch back now; the old "back leaves in one press with the guide open" has no equivalent.)
await openCard(0, true);
check('the tool sheet is open on arrival', await toolsUp());
await page.locator('.v2-hbtn.q, .a-head .a-q').first().click();
await pause();
check('how-to opens in the sheet', await has(page.locator('.a-sheet .how')));
await webBack();
check('back closes the how-to panel first', !(await has(page.locator('.a-sheet .how'))) && (await editorUp()) && !(await discardUp()));
check('...that back left the tool sheet itself open', (await toolsUp()) && (await has(page.locator('.v2-tool.on'))));
await openStrength();
check('strength panel is open', await has(page.locator('.strength')));
await webBack();
check('back closes the strength panel first', !(await has(page.locator('.strength'))) && (await editorUp()) && !(await discardUp()));
await webBack();
check('back closes the tool sheet before the prompt', !(await toolsUp()) && (await editorUp()) && !(await discardUp()));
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

// 3b. The whole v2 chain, unedited: Preview -> tool sheet full -> half -> closed -> leave with no prompt.
await openCard(0, true);
await page.locator('.a-head .a-exp:not(.a-q)').click();
await pause(700);
check('3b: sheet is at full', (await detent()) === 'full');
await openPreview();
check('3b: Preview is open over the full sheet', await previewUp());
await webBack();
check('3b: back closes Preview, the sheet stays full', !(await previewUp()) && (await detent()) === 'full');
await webBack();
check('3b: back full -> half', (await detent()) === 'half' && (await editorUp()));
await webBack();
check('3b: back half -> closed', !(await toolsUp()) && (await editorUp()) && !(await discardUp()));
await webBack();
check('3b: back leaves the unedited editor with no prompt', (await homeUp()) && !(await editorUp()) && !(await discardUp()));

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
check('native back closes the Save sheet', !(await sheetUp()) && (await previewUp()) && (await editorUp()));
await nativeBack();
check('native back closes Preview', !(await previewUp()) && (await editorUp()));
await nativeBack();
check('native back leaves the editor', (await homeUp()) && !(await editorUp()));
check('not minimized yet', (await page.evaluate(() => window.__capApp.minimized)) === 0);
await nativeBack();
check('native back on Home minimizes the app', (await page.evaluate(() => window.__capApp.minimized)) === 1);

// 7. Native path, edited: back asks; back again keeps editing; then Discard.
await openCard(2);
await pickFilter();
await nativeBack();
check('native back, edited: closes the tool sheet first', !(await toolsUp()) && (await editorUp()) && !(await discardUp()));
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
await page.locator('.editor input[type=file][multiple]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
await pause(1200);
// A tiny picture is made faster than two Back presses take: hold each file back so the export is still running under both.
await page.evaluate(() => {
  const t = HTMLCanvasElement.prototype.toBlob;
  window.__toBlob = t;
  HTMLCanvasElement.prototype.toBlob = function (cb, ...a) {
    t.call(this, (x) => setTimeout(() => cb(x), 3000), ...a);
  };
});
await openSheet(':not(.primary)', 0); // Share: makes the files, saves nothing
await pause(300);
check('export is running', await has(page.locator('.making, .bl-mk')));
await webBack();
check('web back during an export does nothing', (await sheetUp()) && (await editorUp()) && (await has(page.locator('.making, .bl-mk, .result'))));
await nativeBack();
check('native back during an export does nothing', (await sheetUp()) && (await editorUp()));
await page.waitForSelector('.result', { timeout: 90000 });
await page.evaluate(() => (HTMLCanvasElement.prototype.toBlob = window.__toBlob));
await webBack();
check('back closes the sheet once the file is ready', !(await sheetUp()) && (await editorUp()));
await webBack();
check('...then Preview', !(await previewUp()) && (await editorUp()) && !(await discardUp()));
await webBack();
check('edited and not saved: back asks', await discardUp());
await page.getByRole('button', { name: 'Keep editing' }).click();
await pause();
await openSheet(); // Save to phone: makes and downloads the files, now "saved"
await page.waitForSelector('.result .done, .sheet .done', { timeout: 90000 });
await pause(1000);
await page.getByRole('dialog', { name: 'Save and share' }).getByRole('button', { name: 'Close' }).click();
await pause(600);
await webBack(); // Preview
await webBack();
check('after saving, back leaves with no prompt', (await homeUp()) && !(await discardUp()));

// 9a. Taps that change nothing are not edits: the filter that is already on, the type style already chosen, text reset while unchanged.
await fresh();
await openCard(0);
await showFilters();
await page.locator('.a-sheet .filters .filter.on').click();
await pause(200);
await page.locator('.v2-bar .v2-tool:nth-child(5)').click(); // Type
await pause();
await page.locator('.a-sheet .tchip.on').click();
await pause(600);
await page.locator('.v2-bar .v2-tool:nth-child(2)').click(); // Words
await pause();
await page.locator('.a-sheet .hint .link').click();
await pause(200);
await closeTools();
await webBack();
check('taps that change nothing are not edits (no prompt)', (await homeUp()) && !(await discardUp()));

// 9b. The dialog is modal: labelled, focus stays inside, Esc keeps editing, focus returns to where it was.
await openCard(0);
await pickFilter();
await closeTools(); // the tool button now holds the focus
await webBack();
const dlg = page.getByRole('dialog', { name: /Discard your changes\?|Couldn't save your draft/ });
check('dialog is aria-modal', (await dlg.getAttribute('aria-modal')) === 'true');
check('dialog has a description', ((await dlg.evaluate((el) => document.getElementById(el.getAttribute('aria-describedby') ?? '')?.textContent)) ?? '').length > 10);
const focusAt = await page.evaluate(() => (document.activeElement?.tagName ?? '') + ' ' + (document.activeElement?.className ?? '') + ' ' + (document.activeElement?.textContent ?? '').slice(0, 30));
check('focus starts on Keep editing', focusAt.endsWith('Keep editing'), focusAt);
let inside = true;
for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab']) {
  await page.keyboard.press(key);
  inside = inside && (await dlg.evaluate((el) => el.contains(document.activeElement)));
}
check('Tab and Shift+Tab keep focus inside the dialog', inside);
await page.keyboard.press('Escape');
await pause(300);
check('Esc = Keep editing', !(await discardUp()) && (await editorUp()));
check('focus returns to the control that had it (the tool button)', await page.evaluate(() => !!document.activeElement?.classList.contains('v2-tool')));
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


// 10. Music tab (Music R1 W1). Its own context: storage works here (a draft is opened from the Music tab through Settings > Drafts).
const ctxM = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
const pg = await ctxM.newPage();
const errorsM = [];
pg.on('pageerror', (e) => errorsM.push(String(e)));
pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_|Transition was skipped/.test(m.text()) && errorsM.push(m.text()));
const pause2 = (ms = 600) => pg.waitForTimeout(ms);
const webBackM = async () => (await pg.goBack(), await pause2());
const nativeBackM = async () => (await pg.evaluate(() => window.__capApp.backButton()), await pause2());
const minimized = () => pg.evaluate(() => window.__capApp.minimized);
const musicUp = () => pg.locator('.music-tab').isVisible();
const templatesUp = () => pg.locator('.home').isVisible();
const barUp = () => pg.locator('.tabs').isVisible();
const scrollYM = () => pg.evaluate(() => Math.round(window.scrollY));
const tabTap = async (i) => (await pg.locator('.tabs button').nth(i).click(), await pause2(500));
async function freshM(flag = '1') {
  await pg.goto('about:blank');
  await pg.goto(url);
  await pg.evaluate((f) => {
    localStorage.clear();
    if (f) localStorage.setItem('postique.dev.music', f);
  }, flag);
  await pg.reload();
  await pg.waitForSelector('.grid .card');
  await pause2(1500);
}

// (a) Templates, nothing open: back minimises.
await freshM();
check('10a the flag shows the bar on Templates', (await barUp()) && (await templatesUp()));
let m0 = await minimized();
await nativeBackM();
check('10a Templates, nothing open: back = minimise', (await minimized()) === m0 + 1 && (await templatesUp()));

// (b) Music -> back -> Templates with its scroll restored; back again -> minimise. Native and web.
for (const [kind, backFn] of [['native', nativeBackM], ['web', webBackM]]) {
  await freshM();
  await pg.evaluate(() => window.scrollTo(0, 900));
  await pause2(500);
  const y = await scrollYM();
  await tabTap(1);
  check(`10b [${kind}] the Music tab shows, Templates is hidden`, (await musicUp()) && !(await templatesUp()));
  check(`10b [${kind}] Music pushed exactly one entry: {tab: 'music'}`, (await pg.evaluate(() => history.state?.tab)) === 'music');
  await backFn();
  check(`10b [${kind}] back from Music = Templates`, (await templatesUp()) && !(await musicUp()));
  const y2 = await scrollYM();
  check(`10b [${kind}] Templates scroll restored to +-2 px`, y > 500 && Math.abs(y2 - y) <= 2, `${y} -> ${y2}`);
  if (kind === 'native') {
    m0 = await minimized();
    await nativeBackM();
    check('10b [native] back again on Templates = minimise', (await minimized()) === m0 + 1);
  }
}

// (c) Tab hopping never grows the stack: Templates -> Music -> Templates x5 by taps.
await freshM();
const lenC = await pg.evaluate(() => history.length);
for (let i = 0; i < 5; i++) {
  await tabTap(1);
  await tabTap(0);
}
check('10c 5 tab round trips: history.length never above start + 1 (the one Music entry)', (await pg.evaluate(() => history.length)) <= lenC + 1, `${lenC} -> ${await pg.evaluate(() => history.length)}`);
check('10c ...and we are on Templates, with no Music entry under us', (await templatesUp()) && (await pg.evaluate(() => history.state?.tab ?? null)) === null);
m0 = await minimized();
await nativeBackM();
check('10c ...so one back minimises (no entry left to step through)', (await minimized()) === m0 + 1);
// Tapping the tab you are on is not a navigation.
await freshM();
const lenC2 = await pg.evaluate(() => history.length);
await tabTap(0);
await tabTap(0);
check('10c tapping the active Templates tab pushes nothing', (await pg.evaluate(() => history.length)) === lenC2);

// (d) An editor opened from Music (Music > gear > Settings > Drafts > open) returns to the list, and from there, level by level, to Music.
await freshM();
await seed(pg, [{ tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 5 }]);
await pg.reload();
await pg.waitForSelector('.grid .card');
await pause2(1200);
const openFromMusic = async () => {
  await tabTap(1);
  await pg.locator('.music-top .gb').click();
  await pg.waitForSelector('.settings');
  await pause2(400);
  await pg.locator('.settings .setrow').nth(0).click();
  await pg.waitForSelector('.dm-row .dm-main');
  await pause2(400);
  await pg.locator('.dm-row .dm-main').first().click();
  await pg.waitForSelector('.editor.v2');
  await pause2(900);
};
await openFromMusic();
check('10d the editor opened from Music (no tab bar in the editor)', !(await barUp()));
const listUpM = () => pg.locator('.settings .dm').isVisible();
/** From the Drafts list back to Music: Settings main, then Music. */
const offList = async () => (await nativeBackM(), await nativeBackM());
await pg.locator('.v2-top .v2-back').click();
await pause2(1500);
check('10d leaving the editor (arrow) returns to the Drafts list', (await listUpM()) && !(await pg.locator('.editor.v2').count()));
await offList();
check('10d ...and two backs from there are Music, bar back', (await musicUp()) && (await barUp()) && !(await pg.locator('.settings').isVisible()));
check('10d ...on the Music entry', (await pg.evaluate(() => history.state?.tab)) === 'music' && !(await pg.evaluate(() => history.state?.settings)) && !(await pg.evaluate(() => history.state?.editor)));
m0 = await minimized();
await nativeBackM();
check('10d ...and back from there is Templates', (await templatesUp()) && !(await musicUp()) && (await minimized()) === m0);
await nativeBackM();
check('10d ...then minimise', (await minimized()) === m0 + 1);
// Same, with the back button (the tool sheet that opens by itself closes first).
await freshM();
await openFromMusic();
await nativeBackM();
check('10d [native] back closes the tool sheet first', !(await pg.locator('.editor.v2 .a-sheet').count()) && (await pg.locator('.editor.v2').count()) === 1);
await nativeBackM();
await pause2(900);
check('10d [native] the next back leaves the editor for the Drafts list', (await listUpM()) && !(await pg.locator('.editor.v2').count()));
await offList();
check('10d [native] ...then Settings, then Music', (await musicUp()) && (await barUp()) && !(await pg.locator('.settings').isVisible()));
await webBackM();
check('10d [web] back from there is Templates', (await templatesUp()) && !(await musicUp()));

// (e) Music + Settings: back closes Settings first.
await freshM();
await tabTap(1);
await pg.locator('.music-top .gb').click();
await pg.waitForSelector('.settings');
await pause2(400);
check('10e Settings is open over Music', await pg.locator('.settings').isVisible());
await nativeBackM();
check('10e back closes Settings first, Music stays', !(await pg.locator('.settings').isVisible()) && (await musicUp()));
await nativeBackM();
check('10e the next back is Templates', (await templatesUp()) && !(await musicUp()));
// ...and a sub-level of Settings: one level per back.
await freshM();
await tabTap(1);
await pg.locator('.music-top .gb').click();
await pg.waitForSelector('.settings');
await pg.locator('.settings .setrow').nth(0).click();
await pause2(500);
await webBackM();
check('10e web back from Settings > Drafts = Settings main, still over Music', (await pg.locator('.settings').isVisible()) && !(await pg.locator('.dm-list, .dm-empty').count()));
await webBackM();
check('10e ...then Music', !(await pg.locator('.settings').isVisible()) && (await musicUp()));

// (f) A refresh on Music: flag on -> Music; flag off -> Templates, and one back = minimise.
await freshM();
await tabTap(1);
await pg.reload();
await pg.waitForSelector('.tabs');
await pause2(1200);
check('10f refresh on Music, flag on: Music shows', (await musicUp()) && (await barUp()));
await nativeBackM();
check('10f ...and back is Templates', (await templatesUp()) && !(await musicUp()));
await freshM();
await tabTap(1);
await pg.evaluate(() => localStorage.setItem('postique.dev.music', '0'));
await pg.reload();
await pg.waitForSelector('.grid .card');
await pause2(1200);
check('10f refresh on Music, flag off: Templates shows, no bar, no Music', (await templatesUp()) && !(await barUp()) && !(await musicUp()));
check('10f ...the Music entry was stepped off (no tab state)', (await pg.evaluate(() => history.state?.tab ?? null)) === null);
m0 = await minimized();
await nativeBackM();
check('10f ...one back = minimise', (await minimized()) === m0 + 1);
// Refresh inside an editor that was opened from Music: lands on Music (flag on).
await freshM();
await seed(pg, [{ tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 5 }]);
await pg.reload();
await pg.waitForSelector('.grid .card');
await pause2(1200);
await openFromMusic();
await pg.reload();
await pg.waitForSelector('.tabs');
await pause2(1500);
check('10f refresh in an editor opened from Music: lands on Music with the bar', (await musicUp()) && (await barUp()) && !(await pg.locator('.editor.v2').count()));
// The stack under that editor holds Settings levels (Music > Settings > Drafts > editor); the refresh stepped off the editor only, so the first back steps
// off the Settings entries by itself (as it always did for an editor opened from Settings) and the next one is Templates.
await nativeBackM();
if (await musicUp()) await nativeBackM();
check('10f ...within two backs it is Templates (the Settings entries step themselves off)', (await templatesUp()) && !(await musicUp()) && !(await pg.locator('.settings').isVisible()));
m0 = await minimized();
await nativeBackM();
check('10f ...and the next back minimises', (await minimized()) === m0 + 1);

// (g) A page that opened on a Music entry with nothing below it (history length 1): the Templates tab and back replace the entry instead of leaving the page.
{
  const solo = await ctxM.newPage();
  await solo.goto(url);
  await solo.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('postique.dev.music', '1');
    history.replaceState({ tab: 'music' }, '');
  });
  await solo.reload();
  await solo.waitForSelector('.tabs');
  await solo.waitForTimeout(1200);
  // Playwright's first navigation always leaves two entries (about:blank + the page), so a page with a single entry is simulated: history.length reads 1.
  await solo.evaluate(() => Object.defineProperty(history, 'length', { get: () => 1 }));
  check('10g a page opened on Music alone (history.length 1): Music shows', (await solo.evaluate(() => history.length)) === 1 && (await solo.locator('.music-tab').isVisible()));
  await solo.locator('.tabs button').nth(0).click();
  await solo.waitForTimeout(700);
  check('10g the Templates tab shows Templates (the page is not left)', solo.url().startsWith(url) && (await solo.locator('.home').isVisible()) && !(await solo.locator('.music-tab').isVisible()));
  check('10g ...and the Music entry is gone', (await solo.evaluate(() => history.state?.tab ?? null)) === null);
  await solo.close();
}

check('10 no console errors on the Music runs', errorsM.length === 0, errorsM.join(' | ').slice(0, 300));
await ctxM.close();

check('no console errors', errors.length === 0, errors.join(' | ').slice(0, 300));
await browser.close();
console.log(bad ? `\n${bad} check(s) FAILED` : '\nall checks passed');
process.exit(bad ? 1 : 0);
