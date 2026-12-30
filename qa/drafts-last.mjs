/*
 * The last words before the page goes away (src/drafts/last.ts): typed, then reloaded 0 to 300 ms later. Each case has its own storage.
 *   URL=http://localhost:4173 node qa/drafts-last.mjs        (a built site: npm run build && npx vite preview --port 4173)
 */
import path from 'node:path';
import { photos, launch, makeChecker, home, openCard, addPhotos, readDb, seed, URL_ } from './drafts-lib.mjs';
const { st, check } = makeChecker();
const SAMPLE = path.basename(photos[0]);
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
const left = (p) => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('pq.last.') || k === 'pq.gone' || k === 'pq.room').length);
/** Keeps the database busy in this page until the page ends: what the app starts after this never commits. */
const hold = (p) => p.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('postique-drafts');
  r.onsuccess = () => {
    const s = r.result.transaction(['drafts', 'photos'], 'readwrite').objectStore('drafts');
    const again = () => void (s.get('-').onsuccess = again);
    again();
    res();
  };
}));
/** The page goes away with its delete started and not committed. */
const closeMidDelete = async (p) => {
  await p.evaluate(() => void window.dispatchEvent(new Event('pagehide')));
  await p.waitForTimeout(500);
  await p.close();
};
/** A page of the site without the app: looks at the storage and changes nothing. */
const outside = async (ctx) => {
  const o = await ctx.newPage();
  await o.goto(new URL('samples/full/', URL_.replace(/\/?$/, '/')).href + SAMPLE);
  return o;
};
const marked = (p, id) => p.evaluate((id) => (localStorage.getItem('pq.gone') ?? '').includes(id), id);
/** Records each time the app's toast is told to say "a saved draft was removed", and what was on screen then. */
const watchToasts = () => {
  window.__toasts = [];
  new MutationObserver((l) => {
    for (const m of l) for (const n of m.addedNodes)
      if (n.nodeType === 3 && n.textContent === 'Oldest saved draft removed to make room' && n.parentElement.matches('body > [role=status]'))
        window.__toasts.push({ opening: !!document.getElementById('opening'), home: !!document.querySelector('.grid .card') });
  }).observe(document, { childList: true, subtree: true });
};
/** After Home: the opening (1.66 s) is over and anything waiting for it has been said. */
const toasts = async (p) => {
  await p.waitForFunction(() => !document.getElementById('opening'));
  await p.waitForTimeout(400);
  return p.evaluate(() => window.__toasts);
};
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
/** A template id the app can open: one draft is made and read back. */
const aTemplate = async (p) => {
  await openCard(p, 0);
  await words(p);
  await typeAndReload(p, 'x1', 1500);
  return (await readDb(p)).drafts[0].tplId;
};
const ten = (tplId, saved) => Array.from({ length: 10 }, (_, i) => ({ id: 's' + i, tplId, status: i >= 10 - saved ? 'saved' : 'draft', photoIds: ['x'] })); // with a photo: the template does not just continue one of them
const wipe = (p) => p.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('postique-drafts');
  r.onsuccess = () => {
    const t = r.result.transaction(['drafts', 'photos'], 'readwrite');
    t.objectStore('drafts').clear();
    t.objectStore('photos').clear();
    t.oncomplete = () => (r.result.close(), res());
  };
}));
add('list full with a Saved one: the first words of a new post, reload at once', async (p, ok, ctx) => {
  const tplId = await aTemplate(p);
  await wipe(p);
  await seed(p, ten(tplId, 1));
  await home(p);
  ok('a normal start says nothing', (await toasts(p)).length === 0);
  await openCard(p, 0);
  await words(p);
  await typeAndReload(p, 'lastwords', 0);
  const { drafts } = await readDb(p);
  ok('the words are kept', drafts.some((d) => has(d, 'lastwords')), drafts.length);
  ok('only the Saved one gave way', drafts.length === 10 && !drafts.some((d) => d.id === 's9'), drafts.map((d) => d.id).join());
  ok('nothing left behind', (await left(p)) === 0);
});
/* In the case above the page may or may not have made room before it went. These two make sure it had not: once before it looked, once mid-way. */
for (const when of ['before room was looked for', 'with the removal started']) {
  add(`list full with a Saved one, reload ${when}: the next start says it`, async (p, ok, ctx) => {
    const tplId = await aTemplate(p);
    await wipe(p);
    await seed(p, ten(tplId, 1));
    await home(p);
    ok('a normal start says nothing', (await toasts(p)).length === 0);
    await openCard(p, 0);
    await words(p);
    if (when === 'before room was looked for') await hold(p);
    // The transaction that removes the oldest Saved draft is kept busy, so it never commits in this page.
    else await p.evaluate(() => {
      const del = IDBObjectStore.prototype.delete;
      IDBObjectStore.prototype.delete = function (k) {
        const r = del.call(this, k);
        if (k === 's9') {
          const again = () => void (this.get('-').onsuccess = again);
          again();
        }
        return r;
      };
    });
    await typeAndReload(p, 'lastwords', 500);
    const said = await toasts(p);
    const { drafts } = await readDb(p);
    ok('the words are kept, the Saved one gave way', drafts.length === 10 && drafts.some((d) => has(d, 'lastwords')) && !drafts.some((d) => d.id === 's9'), drafts.map((d) => d.id).join());
    ok('it is said once, on Home', said.length === 1 && said[0].home, JSON.stringify(said));
    ok('nothing left behind', (await left(p)) === 0);
    await home(p);
    ok('the next start says nothing', (await toasts(p)).length === 0);
    const q = await ctx.newPage();
    await home(q);
    ok('nor does a second tab', (await toasts(q)).length === 0);
  });
}
add('list full: who may take a Saved one\'s place', async (p, ok) => {
  const tplId = await aTemplate(p);
  /** A note left for a post that was never stored, on a list of ten with `saved` of them "Saved ✓". */
  const visit = async (saved, waits, need = []) => {
    await wipe(p);
    await seed(p, ten(tplId, saved));
    await p.evaluate(([tplId, waits, need]) => localStorage.setItem('pq.last.new', JSON.stringify({ need, fresh: true, waits, rec: { id: 'new', v: 1, tplId, json: JSON.stringify({ v: 1, tpl: tplId, raw: [], filter: 'original', strength: 70, watermark: true }), updated: Date.now(), status: 'draft', bytes: 100, photoIds: need, have: 0, total: 1 } })), [tplId, waits, need]);
    await home(p);
    const said = await toasts(p);
    const ids = (await readDb(p)).drafts.map((d) => d.id);
    return { n: ids.length, made: ids.includes('new'), gone: Array.from({ length: 10 }, (_, i) => 's' + i).filter((i) => !ids.includes(i)).join(), said };
  };
  let a = await visit(2, true);
  // s9 is the older of the two ("updated" goes back with the number).
  ok('a waiting post: the oldest Saved one only', a.made && a.n === 10 && a.gone === 's9', JSON.stringify(a));
  // A start with the opening over Home: the words wait for it.
  ok('and it is said once, after the opening', a.said.length === 1 && a.said[0].home && !a.said[0].opening, JSON.stringify(a.said));
  a = await visit(0, true);
  ok('no Saved one: nothing is removed', !a.made && a.n === 10 && !a.gone && !a.said.length, JSON.stringify(a));
  a = await visit(2, undefined);
  ok('a copy, not waiting for room: nothing is removed', !a.made && a.n === 10 && !a.gone && !a.said.length, JSON.stringify(a));
  a = await visit(2, true, ['new.a']);
  ok('a photo of it is missing: nothing is removed', !a.made && a.n === 10 && !a.gone && !a.said.length, JSON.stringify(a));
});
add('list full: newer words for the Saved one, and a new post waiting', async (p, ok) => {
  const tplId = await aTemplate(p);
  // The browser chooses the order it lists the two notes in, so it is set here: both ways, with 1 and 2 "Saved ✓".
  for (const [saved, first] of [[1, 'new'], [1, 's9'], [2, 'new'], [2, 's9']]) {
    await wipe(p);
    await seed(p, ten(tplId, saved));
    const listed = await p.evaluate(([tplId, first]) => {
      const put = (id, waits) => localStorage.setItem('pq.last.' + id, JSON.stringify({ need: [], fresh: !!waits, waits, rec: { id, v: 1, tplId, json: JSON.stringify({ v: 1, tpl: tplId, raw: [], filter: 'original', strength: 70, watermark: true, mark: 'LEFT ' + id }), updated: Date.now(), status: 'draft', bytes: 100, photoIds: [], have: 0, total: 1 } }));
      put('new', true);
      put('s9');
      sessionStorage.setItem('qa.first', 'pq.last.' + first);
      return Object.keys(localStorage).filter((k) => k.startsWith('pq.last.')).join();
    }, [tplId, first]);
    await home(p);
    const said = await toasts(p);
    const { drafts } = await readDb(p);
    const s9 = drafts.find((d) => d.id === 's9');
    const got = JSON.stringify({ listed, ids: drafts.map((d) => d.id).join(), said: said.length });
    const name = `${first} listed first, ${saved} Saved`;
    ok(`${name}: the draft with newer words stays, with them`, listed.startsWith('pq.last.' + first) && !!s9 && has(s9, 'LEFT s9'), got);
    // With a second Saved one (s8, not touched), that one gives way.
    if (saved === 1) ok(`${name}: nothing is removed and nothing is said`, drafts.length === 10 && !drafts.some((d) => d.id === 'new') && !said.length, got);
    else ok(`${name}: the other Saved one gives way, and it is said`, drafts.length === 10 && drafts.some((d) => d.id === 'new') && !drafts.some((d) => d.id === 's8') && said.length === 1, got);
    ok(`${name}: nothing left behind`, (await left(p)) === 0);
  }
}, () => {
  const keys = Object.keys;
  Object.keys = (o) => {
    const l = keys(o);
    const first = o === localStorage && sessionStorage.getItem('qa.first');
    return first ? l.sort((a, b) => (b === first) - (a === first)) : l;
  };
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
for (const how of ['saved', 'reload at once']) {
  add(`two tabs: the other one deletes and closes, typing goes on (${how})`, async (p, ok, ctx) => {
    await openCard(p, 0);
    await words(p);
    await p.locator('.a-sheet .fields [data-key]').first().fill('first words');
    await p.waitForTimeout(1500);
    const o = await outside(ctx);
    const q = await ctx.newPage();
    await home(q);
    await remove(q);
    await hold(q);
    await closeMidDelete(q);
    const a = await readDb(o);
    ok('the delete was cut off', a.drafts.length === 1 && has(a.drafts[0], 'first words') && (await marked(o, a.drafts[0].id)));
    await p.bringToFront();
    if (how === 'saved') {
      await p.locator('.a-sheet .fields [data-key]').first().fill('lastwords');
      await p.waitForTimeout(1500);
      const b = await readDb(o);
      ok('the new words were saved', b.drafts.length === 1 && has(b.drafts[0], 'lastwords'));
      await p.close();
      p = await ctx.newPage();
      await home(p);
    } else await typeAndReload(p, 'lastwords', 0);
    const { drafts } = await readDb(p);
    ok('the draft and the new words are kept', drafts.length === 1 && drafts[0].id === a.drafts[0]?.id && has(drafts[0], 'lastwords'), drafts.length);
    ok('nothing left behind', (await left(p)) === 0);
    // The old removal is over: it does not come back to take the draft on a later visit.
    await home(p);
    ok('kept on the visit after that', (await readDb(p)).drafts.length === 1);
  });
}
for (const how of ['', ', a save still on its way', ', Undo first']) {
  add(`one tab: saved, deleted, closed before the delete is done${how}`, async (p, ok, ctx) => {
    await openCard(p, 0);
    await words(p);
    await typeAndReload(p, 'lastwords', 1500);
    const o = await outside(ctx);
    const id = (await readDb(o)).drafts[0]?.id;
    await remove(p);
    if (how.includes('Undo')) await p.getByRole('button', { name: 'Undo' }).click();
    // A save made before the delete that commits after it was noted (written here by hand: the app has no such moment a script can hit).
    if (how.includes('save'))
      await p.evaluate(() => new Promise((res) => {
        const r = indexedDB.open('postique-drafts');
        r.onsuccess = () => {
          const s = r.result.transaction(['drafts', 'photos'], 'readwrite').objectStore('drafts');
          const g = s.getAll();
          const at = Date.now();
          let n = 0;
          const wait = () => (localStorage.getItem('pq.gone') || n++ > 1e6 ? s.put({ ...g.result[0], updated: at, json: g.result[0].json.replace('lastwords', 'latewords') }) : (s.get('-').onsuccess = wait));
          g.onsuccess = () => (wait(), res());
        };
      }));
    await hold(p);
    await closeMidDelete(p);
    const a = await readDb(o);
    if (how.includes('Undo')) ok('nothing was started', a.drafts.length === 1 && !(await marked(o, id)));
    else ok('the delete was cut off', a.drafts.length === 1 && (await marked(o, id)), a.drafts.length);
    if (how.includes('save')) ok('the late save was written', has(a.drafts[0], 'latewords'));
    const q = await ctx.newPage();
    await home(q);
    const { drafts } = await readDb(q);
    if (how.includes('Undo')) ok('the draft is still there', drafts.length === 1 && has(drafts[0], 'lastwords'));
    else ok('stays deleted', drafts.length === 0, drafts.length);
    // A delete finished at start is not one made for room.
    ok('nothing is said about room', (await toasts(q)).length === 0);
    ok('nothing left behind', (await left(q)) === 0);
  });
}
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
    await ctx.addInitScript(watchToasts);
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
