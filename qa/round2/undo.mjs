#!/usr/bin/env node
/* Round 2 review: delete a draft from Home, with Undo tapped late, twice, after leaving, after the app was in the background. */
import '../shell-on.mjs';
import { launch, seed } from '../drafts-lib.mjs';
import { finger } from './lib.mjs';
const URL_ = process.env.URL || 'http://localhost:5430';
const run = async (name, count, fn) => {
  if (process.argv[2] && !process.argv[2].split(',').includes(name)) return;
  const { page, errors, close } = await launch({ w: 360, h: 760, dpr: 1 });
  const f = await finger(page);
  await page.goto(URL_); await page.waitForSelector('.grid .card'); await page.waitForTimeout(500);
  const id = await page.evaluate(async () => (await import('/src/templates/index.ts')).TEMPLATES.find((t) => !t.hidden && !t.seq).id);
  await seed(page, Array.from({ length: count }, (_, i) => ({ id: 'd' + i, tplId: id, updatedAgo: i, have: 1, total: 4 })));
  await page.reload(); await page.waitForSelector('.home [data-draft]'); await page.waitForTimeout(600);
  const del = async (i = 0) => { await f.tap(page.locator('.home .dc-m').nth(i)); await page.waitForTimeout(500); await f.tap(page.locator('.dc-menu [role=menuitem], [role=menuitem]').first()); await page.waitForTimeout(350); };
  const st = () => page.evaluate(async () => ({ note: localStorage.getItem('pq.draftrow.v1'), row: document.querySelectorAll('.home [data-draft]').length, db: (await (await import('/src/drafts/db.ts')).listDrafts()).length, toast: !!document.querySelector('.undo-toast.show'), text: document.querySelector('.undo-toast')?.textContent }));
  const undo = page.locator('.undo-toast button');
  const out = (l, v) => console.log(name.padEnd(10), l.padEnd(26), JSON.stringify(v));
  const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await fn({ page, f, del, st, undo, out, hide });
  if (errors.length) out('errors', errors.slice(0, 3));
  await close();
};
if (process.argv[2] === 'diag') { await run('diag', 3, async ({ page, f, del, st, out }) => {
  await del(); await page.waitForTimeout(900);
  const l = page.locator('.home .dc-m').first(); const b = await l.boundingBox();
  out('under the finger', await page.evaluate(([x, y]) => { window.__ev = []; for (const e of ['touchstart', 'touchend', 'touchcancel', 'pointercancel', 'click']) addEventListener(e, (v) => __ev.push(e + ':' + (v.target.className?.baseVal ?? v.target.className)), true); return document.elementsFromPoint(x, y).slice(0, 3).map((e) => e.tagName + '.' + (e.className?.baseVal ?? e.className)); }, [b.x + 22, b.y + 22]));
  await f.press(b.x + 22, b.y + 22); await page.waitForTimeout(500);
  out('1st tap', { ev: await page.evaluate(() => __ev.splice(0)), menu: await page.locator('[role=menuitem]').count() });
  await f.press(b.x + 22, b.y + 22); await page.waitForTimeout(500);
  out('2nd tap', { ev: await page.evaluate(() => __ev.splice(0)), menu: await page.locator('[role=menuitem]').count() });
}); process.exit(); }
await Promise.all([
  run('undo', 1, async ({ page, f, del, st, undo, out }) => { await del(); out('deleted', await st()); await f.tap(undo); await page.waitForTimeout(500); out('undone', await st()); await page.waitForTimeout(5500); out('6 s later', await st()); await page.reload(); await page.waitForTimeout(1500); out('reload', await st()); }),
  run('twice', 2, async ({ page, f, del, st, undo, out }) => { await del(); const b = await undo.boundingBox(); const p = [b.x + b.width / 2, b.y + b.height / 2]; await f.press(...p, 10); await f.press(...p, 10); await page.waitForTimeout(6000); out('after two taps', { ...(await st()), editor: await page.locator('.editor').count() }); }),
]);
await Promise.all([
  run('reload', 1, async ({ page, del, st, out }) => { await del(); out('deleted', await st()); await page.reload(); await page.waitForTimeout(1500); out('reload at once', await st()); }),
  run('back', 2, async ({ page, f, del, st, undo, out, hide }) => { await del(); const b = await undo.boundingBox(); await hide('hidden'); await page.waitForTimeout(300); await hide('visible'); await page.waitForTimeout(300); out('back from background', await st()); await f.press(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(800); out('tap where Undo was', { ...(await st()), editor: await page.locator('.editor').count() }); }),
  run('two', 3, async ({ page, f, del, st, undo, out }) => { await del(); await page.waitForTimeout(900); out('one delete', await st()); await del(); await page.waitForTimeout(500); out('two deletes', await st()); await f.tap(undo); await page.waitForTimeout(5600); out('undo 2nd', await st()); }),
  run('leave', 2, async ({ page, f, del, st, undo, out }) => { await del(); await f.tap(page.locator('.home .dc-open').first()); await page.waitForTimeout(1500); out('left', { ...(await st()), editor: await page.locator('.editor').count() }); if ((await st()).toast) { await f.tap(undo); await page.waitForTimeout(400); } out('undo elsewhere', await st()); }),
]);
