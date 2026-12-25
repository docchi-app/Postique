#!/usr/bin/env node
/*
 * Screenshots of every screen the drafts feature adds or changes, at 390 px (en and hi). Against a built site.
 *   npm run build && npx vite preview --port 4173 &   then   node qa/drafts-shots.mjs qa-shots/drafts
 * Drafts in the list screens are seeded straight into the database (qa/drafts-lib.mjs); the "Saved as draft" toast, the editor note,
 * the restore progress and the failure dialog come from the real flows.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { addPhotos, clearDb, home, launch, openCard, photos, readDb, seed, tmpProfile } from './drafts-lib.mjs';

const out = process.argv[2] || 'qa-shots/drafts';
fs.mkdirSync(out, { recursive: true });
const TPL = ['w0-dump', 'w1-trip', 'w1-birthday', 'w1-besties', 'w1-scrapbook', 'w1-festive', 'w0-wrapped', 'monthrecap', 'booth', 'ticket'];
const mk = (n, extra = []) =>
  TPL.slice(0, n)
    .map((tplId, i) => ({ tplId, have: 2 + i, total: 8, updatedAgo: 5 + i * 190, bytes: (4 + i * 7) * 1048576 }))
    .concat(extra);

for (const lang of ['en', 'hi']) {
  const L = await launch({ dir: tmpProfile('shots'), lang, dpr: 2 });
  const { page } = L;
  const shot = async (name) => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(out, `${name}.${lang}.png`) });
    console.log('shot', name, lang);
  };
  const reload = async () => {
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(900);
  };

  await home(page);
  await shot('01-home-no-drafts');

  await seed(page, mk(1));
  await reload();
  await shot('02-home-one-draft');

  await clearDb(page);
  await seed(page, [
    { tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 12 },
    { tplId: 'w1-trip', status: 'saved', updatedAgo: 600, bytes: 31 * 1048576 },
    { tplId: 'w1-gone', v: 1, updatedAgo: 3000, snap: false },
    { tplId: 'booth', v: 9, updatedAgo: 6000, snap: false },
  ]);
  await reload();
  await shot('03-home-drafts-saved-cant-open');

  // Delete with Undo.
  await page.locator('.dr .dc').first().locator('.dc-m').click();
  await page.waitForTimeout(250);
  await shot('04-home-card-menu');
  await page.locator('.dc-menu button').click();
  await shot('05-home-deleted-undo');
  await page.locator('.undo-toast button').click();

  await clearDb(page);
  await seed(page, mk(10));
  await reload();
  await shot('06-home-ten-drafts');

  // Settings
  await page.locator('.gb').click();
  await page.waitForSelector('.settings');
  await shot('07-settings');
  await page.locator('.setrow', { hasText: /Drafts|ड्राफ़्ट/ }).first().click();
  await page.waitForSelector('.dm');
  await shot('08-settings-drafts');
  await page.locator('.seg3 button').nth(1).click();
  await shot('09-settings-drafts-by-size');
  await page.locator('.dm-bar .dlink').last().click();
  await page.locator('.dm-row .dm-main').nth(0).click();
  await page.locator('.dm-row .dm-main').nth(2).click();
  await shot('10-settings-drafts-select');
  await page.locator('.dm-bar .dlink').last().click();
  await page.locator('.del-all').click();
  await shot('11-delete-all-confirm');
  await page.locator('.note .primary').click();
  await page.locator('.settings .ib').first().click();
  await page.locator('.settings .ib').first().click();
  await page.waitForTimeout(300);

  // Full storage: ten unfinished drafts, then the first edit of a new post.
  await clearDb(page);
  await seed(page, mk(10));
  await reload();
  await openCard(page, 10);
  await addPhotos(page, 1);
  await page.waitForSelector('.cap-list');
  await shot('12-full-storage-picker');
  await page.locator('.cap-list button').first().click();
  await shot('13-full-storage-picked');
  await page.locator('.note.cap .secondary').click();
  await page.waitForTimeout(400);
  await shot('14-editor-not-saved-chip');
  await page.locator('.v2-back').click();
  await page.waitForTimeout(500);
  await shot('15-leave-unsaved-post-asks');
  await page.locator('.note .secondary').click();
  await page.waitForTimeout(600);

  // Cap with a Saved ✓ draft: the oldest one goes quietly (toast).
  await clearDb(page);
  await seed(page, [...mk(9), { tplId: 'w1-trip', status: 'saved', updatedAgo: 99999, bytes: 12 * 1048576 }]);
  await reload();
  await openCard(page, 10);
  await addPhotos(page, 1);
  await page.waitForTimeout(800);
  await shot('16-oldest-saved-removed-toast');
  await page.locator('.v2-back').click();
  await page.waitForTimeout(500);
  await shot('17-saved-as-draft-toast');

  // The editor's save signal.
  await clearDb(page);
  await reload();
  await openCard(page, 10);
  await addPhotos(page, 2);
  // "Saved ✓" shows for 1.5 s once the write is done (about a second after the last change): catch it while it is up.
  await page.waitForSelector('.v2-sig:not(.err):not(.fade)', { timeout: 8000 }).catch(() => undefined);
  await page.screenshot({ path: path.join(out, `18-editor-saved-signal.${lang}.png`) });
  console.log('shot 18-editor-saved-signal', lang);
  await page.waitForTimeout(1500);
  await page.locator('.v2-back').click();
  await page.waitForTimeout(900);

  await L.close();

  // Restore progress: a draft with many photos, opened cold with a slow CPU so the progress card is up long enough to see.
  const dir = tmpProfile('restore');
  let R = await launch({ dir, lang, dpr: 2 });
  await home(R.page);
  await openCard(R.page, 0);
  await addPhotos(R.page, 12);
  await R.page.waitForTimeout(1500);
  await R.page.locator('.v2-back').click();
  await R.page.waitForTimeout(1500);
  await R.close();
  // Photos open slowly (each decode waits half a second), so the progress card stays up long enough to see.
  R = await launch({
    dir,
    lang,
    dpr: 2,
    init: () => {
      const decode = window.createImageBitmap.bind(window);
      window.createImageBitmap = (...a) => new Promise((r) => setTimeout(r, 500)).then(() => decode(...a));
    },
  });
  const cdp = await R.ctx.newCDPSession(R.page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 16 });
  await home(R.page);
  await R.page.locator('.dr .dc-open').first().click();
  await R.page.waitForSelector('.restore', { timeout: 15000 }).catch(() => undefined);
  await R.page.waitForFunction(() => +getComputedStyle(document.querySelector('.restore') ?? document.body).opacity > 0.95, null, { timeout: 8000 }).catch(() => undefined);
  await R.page.waitForTimeout(300);
  await R.page.screenshot({ path: path.join(out, `19-restore-progress.${lang}.png`) });
  console.log('shot 19-restore-progress', lang);
  await R.close();

  // A write that cannot happen (this browser window does not allow drafts): "Not saved" note and the failure dialog.
  const F = await launch({
    lang,
    dpr: 2,
    init: () => {
      indexedDB.open = () => {
        const r = { error: new DOMException('not allowed in this window', 'SecurityError') };
        setTimeout(() => r.onerror?.(), 0);
        return r;
      };
    },
  });
  await home(F.page);
  await openCard(F.page, 10);
  await addPhotos(F.page, 2);
  await F.page.waitForTimeout(2500);
  await F.page.screenshot({ path: path.join(out, `20-editor-not-saved.${lang}.png`) });
  await F.page.locator('.v2-sig.err button').first().click().catch(() => undefined);
  await F.page.waitForTimeout(300);
  await F.page.screenshot({ path: path.join(out, `21-editor-not-saved-note.${lang}.png`) });
  await F.page.locator('.v2-back').click();
  await F.page.waitForTimeout(900);
  await F.page.screenshot({ path: path.join(out, `22-leave-failed-dialog.${lang}.png`) });
  await F.close();
  console.log('done', lang);
}
void photos;
void readDb;
