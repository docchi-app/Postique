/*
 * The last words before the page goes away (src/drafts/last.ts): typed, then reloaded 0 to 300 ms later. Each case has its own storage.
 *   URL=http://localhost:4173 node qa/drafts-last.mjs        (a built site: npm run build && npx vite preview --port 4173)
 */
import { launch, makeChecker, home, openCard, addPhotos, readDb, seed } from './drafts-lib.mjs';
const { st, check } = makeChecker();
const has = (d, t) => d.json.includes(t);
const words = async (p) => {
  if (!(await p.locator('.a-sheet .fields [data-key]').first().isVisible().catch(() => false))) await p.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await p.locator('.a-sheet .fields [data-key]').first().waitFor();
};
/** Types like a person's last key press, and reloads `ms` later, timed inside the page. */
const typeAndReload = async (p, text, ms) => {
  const nav = p.waitForEvent('load');
  await p.evaluate(([text, ms]) => {
    const i = document.querySelector('.a-sheet .fields [data-key]');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, text);
    i.dispatchEvent(new Event('input', { bubbles: true }));
    if (ms) setTimeout(() => location.reload(), ms);
    else location.reload();
  }, [text, ms]);
  await nav;
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(900);
};
const remove = async (p) => {
  await p.locator('.dc-m').first().click();
  await p.locator('.dc-menu [role=menuitem]').first().click();
};
const left = (p) => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('pq.last.') || k === 'pq.gone').length);
const cases = [];
const add = (name, fn, init) => cases.push({ name, fn, init });

for (const ms of [0, 30, 300]) {
  add(`new draft, reload after ${ms} ms`, async (p, ok) => {
    await openCard(p, 0);
    await words(p);
    await typeAndReload(p, 'lastwords', ms);
    const { drafts } = await readDb(p);
    ok('one draft with the words', drafts.length === 1 && has(drafts[0], 'lastwords'), drafts.length);
    ok('nothing left behind', (await left(p)) === 0);
  });
  add(`stored draft with photos, reload after ${ms} ms`, async (p, ok) => {
    await openCard(p, 0);
    await addPhotos(p, 2);
    await words(p);
    await p.locator('.a-sheet .fields [data-key]').first().fill('first words');
    let a = await readDb(p);
    for (let i = 0; i < 24 && !(a.drafts[0]?.snap && has(a.drafts[0], 'first words')); i++) await p.waitForTimeout(500), (a = await readDb(p));
    await typeAndReload(p, 'lastwords', ms);
    const b = await readDb(p);
    ok('stored before', a.drafts.length === 1 && has(a.drafts[0], 'first words') && a.drafts[0].snap > 0);
    ok('same draft, new words', b.drafts.length === 1 && b.drafts[0].id === a.drafts[0]?.id && has(b.drafts[0], 'lastwords'), b.drafts.length);
    ok('photos and picture kept', b.photos.length === 2 && b.drafts[0].snap > 0, b.photos.length);
    await p.locator('.dc-open').first().click();
    await p.waitForSelector('.editor.v2 .a-sheet');
    await words(p);
    ok('opens with the words', (await p.locator('.a-sheet .fields [data-key]').first().inputValue()) === 'lastwords');
  });
}
add('deleted, reload at once', async (p, ok) => {
  await openCard(p, 0);
  await words(p);
  await typeAndReload(p, 'lastwords', 1500);
  await remove(p);
  const nav = p.waitForEvent('load');
  await p.evaluate(() => void location.reload());
  await nav;
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(900);
  ok('stays deleted', (await readDb(p)).drafts.length === 0 && (await left(p)) === 0);
});
add('what may be put back', async (p, ok) => {
  const tplId = await p.evaluate(() => 1).then(async () => {
    await openCard(p, 0);
    await words(p);
    await typeAndReload(p, 'x1', 1500);
    return (await readDb(p)).drafts[0].tplId;
  });
  await seed(p, [{ id: 'newer', tplId, updatedAgo: 1, photoIds: [] }, { id: 'older', tplId, updatedAgo: 60, photoIds: [] }, { id: 'going', tplId, photoIds: [] }]);
  await p.evaluate((tplId) => {
    const put = (id, ago, fresh, need = []) =>
      localStorage.setItem('pq.last.' + id, JSON.stringify({ need, fresh, rec: { id, v: 1, tplId, json: JSON.stringify({ v: 1, tpl: tplId, raw: [], filter: 'original', strength: 70, watermark: true, mark: 'LEFT' }), updated: Date.now() - ago * 60000, status: 'draft', bytes: 100, photoIds: need, have: 0, total: 1 } }));
    put('newer', 30, false);
    put('older', 30, false);
    put('deleted', 0, false);
    put('nophoto', 0, true, ['nophoto.a']);
    put('going', 0, true);
    localStorage.setItem('pq.last.broken', '{oops');
    localStorage.setItem('pq.gone', '["going"]');
  }, tplId);
  await home(p);
  const { drafts } = await readDb(p);
  const d = (id) => drafts.find((x) => x.id === id);
  ok('an older tab does not write over a newer draft', d('newer') && !has(d('newer'), 'LEFT'));
  ok('newer words go over an older draft', d('older') && has(d('older'), 'LEFT') && d('older').snap > 0);
  ok('a deleted draft does not come back', !d('deleted') && !d('going'));
  ok('a draft whose photo is gone is not made', !d('nophoto') && !d('broken'));
  ok('nothing left behind', (await left(p)) === 0);
});
add('two tabs: deleted in the other one', async (p, ok, ctx) => {
  await openCard(p, 0);
  await words(p);
  await p.locator('.a-sheet .fields [data-key]').first().fill('first words');
  await p.waitForTimeout(1500);
  const q = await ctx.newPage();
  await q.bringToFront();
  await home(q);
  await remove(q);
  await q.waitForTimeout(5600);
  await p.bringToFront();
  await typeAndReload(p, 'lastwords', 0);
  ok('stays deleted', (await readDb(p)).drafts.length === 0);
});
add('localStorage full', async (p, ok) => {
  await openCard(p, 0);
  await words(p);
  await p.locator('.a-sheet .fields [data-key]').first().fill('first words');
  await p.waitForTimeout(1500);
  await typeAndReload(p, 'lastwords', 0);
  const { drafts } = await readDb(p);
  ok('goes on as before', drafts.length === 1 && has(drafts[0], 'first words'), drafts.length);
}, () => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (/^pq\.(last|gone)/.test(k)) throw new DOMException('full', 'QuotaExceededError');
    return set.call(this, k, v);
  };
});
add('typing writes nothing to localStorage', async (p, ok) => {
  await openCard(p, 0);
  await words(p);
  await p.locator('.a-sheet .fields [data-key]').first().pressSequentially('many words here', { delay: 30 });
  await p.waitForTimeout(1500);
  ok('no write', (await p.evaluate(() => window.__sets)) === 0);
}, () => {
  window.__sets = 0;
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (/^pq\.(last|gone)/.test(k)) window.__sets++;
    return set.call(this, k, v);
  };
});

const only = process.env.ONLY;
const todo = cases.filter((c) => !only || c.name.includes(only));
await Promise.all([0, 1, 2].map(async () => {
  for (let c = todo.shift(); c; c = todo.shift()) {
    const { ctx, page, errors, close } = await launch({ init: c.init });
    ctx.setDefaultTimeout(8000);
    try {
      await home(page);
      await c.fn(page, (n, v, x) => check(`${c.name}: ${n}`, v, x), ctx);
    } catch (e) {
      check(`${c.name}: ran`, false, String(e).split('\n')[0]);
    }
    check(`${c.name}: no errors`, !errors.length, errors[0] ?? '');
    await close();
  }
}));
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
