// Review: a notification tap while another draft is open. node qa/swp-review-swap.mjs <url of an app build>. Scenarios run side by side.
import { readDb, seed, photos } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { appHome, fireTap, launchApp } from './notify-mock.mjs';
const url = process.argv[2];
const A = (p) => p.locator('.editor.v2').count();
const rec = async (p, id) => (await readDb(p)).drafts.find((d) => d.id === id);
const tap = (p, id) => fireTap(p, { v: 1, id: 'd-' + id, kind: 'draft', draftId: id, ids: [] });
async function start(items) {
  const L = await launchApp({ enabled: true, reduce: true });
  const p = L.page;
  p.setDefaultTimeout(12000);
  // Photos named late* take 5 s to open, as big ones do on a slow phone.
  await p.addInitScript(() => {
    const c = window.createImageBitmap;
    window.createImageBitmap = async (a, ...r) => (a?.name?.startsWith?.('late') && (await new Promise((k) => setTimeout(k, 5000))), c.call(window, a, ...r));
  });
  await appHome(p, url);
  await seed(p, items);
  await p.reload();
  await p.waitForSelector('.dr .dc');
  await p.waitForTimeout(700);
  return { ...L, p };
}
const two = [{ id: 'tapA', tplId: 'w1-trip', have: 3, total: 8, updatedAgo: 10 }, { id: 'tapB', tplId: 'w1-birthday', have: 2, total: 8, updatedAgo: 20 }];
const S = {
  async late() {
    const { p } = await start(two);
    await tap(p, 'tapA'); await p.waitForSelector('.editor.v2'); await p.waitForTimeout(1200);
    const b0 = await rec(p, 'tapB');
    const fs = await import('node:fs');
    await p.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(5, 8).map((f, i) => ({ name: `late${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(f) })));
    await p.waitForTimeout(400);
    await tap(p, 'tapB'); await p.waitForTimeout(9000);
    const d = await readDb(p), a = d.drafts.find((x) => x.id === 'tapA'), b = d.drafts.find((x) => x.id === 'tapB');
    return `B photos ${b0.photoIds.length} -> ${b.photoIds.length}, A photos ${a.photoIds.length} (was 3), editor ${await A(p)}`;
  },
  async full() {
    const { p } = await start(Array.from({ length: 10 }, (_, i) => ({ id: 'f' + i, tplId: 'w1-trip', have: 1, total: 8, updatedAgo: i })));
    await p.locator('.grid .card').nth(3).click(); await p.waitForSelector('.editor.v2'); await p.waitForTimeout(800);
    await U.setWord(p, await U.firstWordKey(p), 'New words'); await p.waitForSelector('.capw'); 
    await tap(p, 'f2'); await p.waitForTimeout(7000);
    const top = await p.evaluate(() => { const r = document.querySelector('.capw button')?.getBoundingClientRect(); const e = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e.closest('.restore') ? 'covered by the opening screen' : 'free'); });
    await p.evaluate(() => history.back()); await p.waitForTimeout(3000);
    return `text after: ${JSON.stringify((await p.locator('[role=dialog]').allInnerTexts()).join(' ').slice(0, 90))} editor ${await A(p)}, prompt ${await p.locator('.capw').count()}, its button ${top}, after Back opening screen still up: ${await p.locator('.restore').count()}`;
  },
  async export() {
    const { p } = await start(two);
    await tap(p, 'tapA'); await p.waitForSelector('.editor.v2'); await p.waitForTimeout(1200);
    await p.evaluate(() => [...document.querySelectorAll('.editor button')].find((b) => /^(Save|Export|Next|Share|Done)/i.test((b.getAttribute('aria-label') || b.innerText).trim()))?.click());
    await p.waitForTimeout(900);
    const go = p.locator('[role=dialog] button.primary, .sheet button.primary, button.primary').last();
    const t = await go.innerText(); await go.click(); await p.waitForTimeout(150);
    await tap(p, 'tapB'); await p.waitForTimeout(15000);
    return `pressed "${t.replace(/\n/g, ' ')}"; A is ${(await rec(p, 'tapA')).status}, B is ${(await rec(p, 'tapB')).status}, editor ${await A(p)}`;
  },
};
await Promise.all(Object.entries(S).map(async ([k, f]) => console.log(k + ': ' + (await f().catch((e) => 'ERROR ' + String(e).slice(0, 250))))));
process.exit(0);
