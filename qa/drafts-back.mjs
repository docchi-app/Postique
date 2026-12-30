#!/usr/bin/env node
/*
 * Leaving the editor with drafts ON (storage working). qa/back.mjs covers the same paths with storage off (the leave prompt);
 * this one proves that with autosave a back press never asks: it saves silently, shows "Saved as draft" and lands on Home.
 *   URL=http://localhost:4173 node qa/drafts-back.mjs        (a built site: npm run build && npx vite preview --port 4173)
 */
import { addPhotos, home, launch, makeChecker, openCard, readDb } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const { st, check } = makeChecker();
const L = await launch({ w: +process.env.W || 390, h: 800 });
const { page } = L;
const pause = (ms = 500) => page.waitForTimeout(ms);
const has = async (loc) => (await loc.count()) > 0;
const editorUp = () => has(page.locator('.editor.v2'));
const previewUp = () => has(page.locator('.pv'));
const sheetUp = () => has(page.getByRole('dialog', { name: 'Save and share' }));
const toolsUp = () => has(page.locator('.editor.v2 .a-sheet'));
const dialogUp = () => has(page.locator('.note-wrap [role=dialog], [role=dialog].note'));
const homeUp = () => has(page.locator('.home:not([hidden]) .grid .card'));
// A toast stays in the page after it fades (opacity 0): only one that is showing counts.
const toastText = () => page.evaluate(() => [...document.querySelectorAll('[role=status]')].filter((e) => +getComputedStyle(e).opacity > 0.3).map((e) => e.textContent).join('|'));
const saved = async () => /Saved as draft/.test(await toastText());
const nativeBack = async () => (await page.evaluate(() => window.__capApp.backButton()), await pause(900));
const webBack = async () => (await page.goBack(), await pause(900));
// Back, one level at a time, until Home (sheets close first): at most 5 presses.
const backHome = async (press) => {
  for (let i = 0; i < 5 && !(await homeUp()); i++) await press();
};
const records = async () => (await readDb(page)).drafts;
const fresh = async () => {
  await page.goto('about:blank');
  await home(page);
  await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
  await page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.deleteDatabase('postique-drafts');
        r.onsuccess = r.onerror = r.onblocked = () => res(true);
      }),
  );
  await page.reload();
  await page.waitForSelector('.grid .card');
  await pause(500);
};
const edit = async () => {
  // One real edit: pick a filter (Look tool).
  await page.locator('.v2-bar .v2-tool:nth-child(3)').click();
  await pause();
  if (!(await page.locator('.a-sheet .filters .filter').first().isVisible().catch(() => false))) {
    await page.locator('.a-sheet [role=tab]').filter({ hasText: /filter/i }).click();
    await pause();
  }
  await page.locator('.a-sheet .filters .filter').nth(1).click();
  await pause(300);
};
// With the template page on (D-133) Back leaves the editor to the page; one more reaches Home.
const offPage = async () => {
  // Over a page the leave has to land before there is a page to step off (saving can take longer than the pause before this).
  if (await page.evaluate(() => !!history.state?.tpls)) await page.locator('.editor.v2').waitFor({ state: 'detached' });
  if (await page.getByRole('button', { name: 'Use this template' }).isVisible()) await nativeBack();
};
const noteLeave = (name) => async () => {
  await offPage();
  check(`${name}: Home, no dialog`, (await homeUp()) && !(await editorUp()) && !(await dialogUp()));
};

// 1. Panel → sheet → Home, native back. Edited: the draft is saved silently with the toast.
await fresh();
await openCard(page, 0);
await edit();
await page.locator('.v2-hbtn.q, .a-head .a-q').first().click();
await pause();
await nativeBack();
check('native back closes the how-to panel first', !(await has(page.locator('.a-sheet .how'))) && (await editorUp()) && !(await dialogUp()));
await nativeBack();
check('native back closes the tool sheet next', !(await toolsUp()) && (await editorUp()) && !(await dialogUp()));
await nativeBack();
await noteLeave('native back, edited')();
check('toast "Saved as draft"', await saved());
check('one draft record, and its card on Home', (await records()).length === 1 && (await has(page.locator('.dr .dc'))));

// 2. Header arrow, edited.
await fresh();
await openCard(page, 0);
await edit();
await page.locator('.v2-top .v2-back').click();
await pause(900);
await noteLeave('header arrow, edited')();
check('arrow: toast "Saved as draft" and one record', (await saved()) && (await records()).length === 1);

// 3. Save sheet → Preview → Home (a photo is added so there is something to save; nothing is exported).
await fresh();
await openCard(page, 0);
await addPhotos(page, 1);
await page.locator('.v2-top .v2-preview').click();
await pause(700);
await page.locator('.pv-actions button:not(.primary)').click(); // Share: the sheet starts by itself and saves nothing
await anyway(page);
await page.waitForSelector('.result', { timeout: 90000 });
await pause();
check('Save sheet is open', await sheetUp());
await nativeBack();
check('native back closes the Save sheet', !(await sheetUp()) && (await previewUp()));
await nativeBack();
check('native back closes Preview', !(await previewUp()) && (await editorUp()));
await backHome(nativeBack);
await noteLeave('Save sheet → Preview → Home')();
check('toast shown and the draft is kept', (await saved()) && (await records()).length === 1);

// 4. Native back on Home minimizes the app (once, after the editor was left).
check('not minimized yet', (await page.evaluate(() => window.__capApp.minimized)) === 0);
await nativeBack();
check('native back on Home minimizes the app', (await page.evaluate(() => window.__capApp.minimized)) === 1);

// 5. Web back from an edited editor behaves the same.
await fresh();
await openCard(page, 0);
await edit();
await backHome(webBack);
await noteLeave('browser back, edited')();
check('browser back: draft kept with toast', (await saved()) && (await records()).length === 1);

// 6. Refresh inside the editor: Home, no dialog, the draft is there.
await fresh();
await openCard(page, 0);
await edit();
await pause(1500);
await page.reload();
await page.waitForSelector('.grid .card');
await pause(900);
check('refresh in the editor: Home, no dialog', (await homeUp()) && !(await editorUp()) && !(await dialogUp()));
check('...and the edit survived as a draft', (await records()).length === 1 && (await has(page.locator('.dr .dc'))));

// 7. S2: add a slide, remove it again, Back: the post is unchanged, so no draft, no card, no toast.
await fresh();
// A variable-slide carousel (the season card that leads Home has a fixed 8 slides).
await openCard(page, 'Album pages');
await page.locator('.a-row .pchip.add:not(.rm)').click();
await pause(900);
await page.locator('.a-row .pchip.add.rm').click();
await pause(900);
await page.locator('.v2-top .v2-back').click();
await pause(1200);
await offPage();
check('add + remove a slide, Back: Home, no dialog', (await homeUp()) && !(await dialogUp()));
check('...no "Saved as draft" toast', !(await saved()));
check('...no record and no card', (await records()).length === 0 && !(await has(page.locator('.dr .dc'))));

// 8. S3: open an existing draft and go back without changing anything: no toast, the record is not rewritten.
await fresh();
await openCard(page, 0);
await edit();
await page.locator('.v2-top .v2-back').click();
await pause(1500);
await offPage();
const before = (await records())[0];
await page.waitForTimeout(5200); // the toast of the first leave is gone
await page.locator('.dr .dc-open').first().click();
await page.waitForSelector('.editor.v2');
await pause(1500);
await page.locator('.v2-top .v2-back').click();
await pause(1200);
const after = (await records())[0];
check('open existing + Back: Home, no dialog', (await homeUp()) && !(await dialogUp()));
check('...no "Saved as draft" toast', !(await saved()));
check('...still one record, untouched', (await records()).length === 1 && before.id === after.id && before.updated === after.updated, `${before.updated} → ${after.updated}`);

// 9. An exported post stays as "Saved ✓" even though it is unchanged afterwards (the S2 clean-up must not delete it).
await fresh();
await openCard(page, 1);
await addPhotos(page, 1);
await page.locator('.v2-top .v2-preview').click();
await pause(700);
// "Save to phone": the sheet makes the file and saves it by itself; on the web it downloads, and that counts as saved.
const download = page.waitForEvent('download', { timeout: 90000 }).catch(() => null);
await page.locator('.pv-actions .primary').click();
await anyway(page);
await page.waitForSelector('.result', { timeout: 90000 });
await download;
await pause(1500);
await nativeBack();
await backHome(nativeBack);
await pause(900);
const recs = await records();
check('exported post: kept as "Saved ✓", no dialog', (await homeUp()) && !(await dialogUp()) && recs.length === 1 && recs[0].status === 'saved', recs.map((r) => r.status).join());

// 10. Undo on the line at the bottom: its place takes no tap for a moment, so a second tap does not open the card under it.
await fresh();
await openCard(page, 0);
await edit();
await page.locator('.v2-top .v2-back').click();
await pause(1500);
await offPage();
const undo = page.locator('.undo-toast.show button');
const remove = async () => {
  await page.locator('.dr .dc .dc-m').first().click();
  await page.locator('.dc-menu button').click();
  await undo.waitFor();
  await pause(400); // the line has slid into place
  const r = await undo.boundingBox();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const at = ({ x, y }) => page.evaluate(([x, y]) => (document.elementFromPoint(x, y)?.closest('.card, .dc') ? 'a card' : document.elementFromPoint(x, y)?.className || 'nothing'), [x, y]);
const stayed = async () => (await homeUp()) && !(await editorUp()) && !(await previewUp());
let spot = await remove();
await page.touchscreen.tap(spot.x, spot.y);
await page.waitForTimeout(120);
await page.touchscreen.tap(spot.x, spot.y);
await pause(1200);
check('Undo tapped twice: Home stays, the draft is back', (await stayed()) && (await records()).length === 1 && (await has(page.locator('.dr .dc'))));
await fresh();
await openCard(page, 0);
await edit();
await page.locator('.v2-top .v2-back').click();
await pause(1500);
await offPage();
spot = await remove();
await page.touchscreen.tap(spot.x, spot.y);
await pause(700);
check('...0.7 s after Undo a card is under the finger again', (await at(spot)) === 'a card', await at(spot));
spot = await remove();
await undo.press('Enter');
await page.waitForTimeout(50);
check('Undo from the keyboard: nothing is held back', (await at(spot)) === 'a card' && (await has(page.locator('.dr .dc'))), await at(spot));
spot = await remove();
await page.waitForFunction(() => !document.querySelector('.undo-toast.show'), null, { timeout: 8000 });
await page.waitForTimeout(50);
check('the line left by itself: taps go through at once', (await at(spot)) === 'a card', await at(spot));

check('0 page errors', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
await L.close();
console.log(st.bad ? `\n${st.bad} FAILED of ${st.n}` : `\n${st.n} of ${st.n} checks passed`);
process.exit(st.bad ? 1 : 0);
