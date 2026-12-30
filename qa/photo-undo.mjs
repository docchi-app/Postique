#!/usr/bin/env node
/*
 * A photo that comes back with Undo or Redo must be on the device again, not only on screen (docs/team/features/photo-undo.md).
 *   URL=http://localhost:4173 node qa/photo-undo.mjs [parts…]     (default: all parts)
 * Run it on both. Only a built site shows the fault of a removal as the first change: the dev server writes a draft once when it opens.
 * The parts `during`, `lost` and `picture` import the app's own modules, so they run on the dev server only (URL=http://localhost:5173).
 */
import './shell-on.mjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { addPhotos, launch, makeChecker, openCard, photos, seed } from './drafts-lib.mjs';

process.env.PAGE = '0';
const URL_ = process.env.URL || 'http://localhost:4173';
const { st, check: note } = makeChecker();
const part = new AsyncLocalStorage();
const check = (name, ok, extra) => note(`[${part.getStore()}] ${name}`, ok, extra);
const parts = {};

/** Every draft record, and for each photo it lists the file on the device (its digest), or null. */
const stored = (p) =>
  p.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('postique-drafts');
        r.onsuccess = () => {
          const t = r.result.transaction(['drafts', 'photos']);
          const a = t.objectStore('drafts').getAll();
          const b = t.objectStore('photos').getAll();
          t.oncomplete = async () => {
            r.result.close();
            const digest = async (blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].slice(0, 6).join('.');
            const files = new Map(await Promise.all(b.result.map(async (x) => [x.id, await digest(x.blob)])));
            res(a.result.map((d) => ({ have: d.have, files: d.photoIds.map((id) => files.get(id) ?? null) })));
          };
        };
      }),
  );

/** The one draft lists `n` photos and every one of them is a file on the device; with `all`, the very files it started with. */
async function onDevice(p, name, n, all) {
  const d = await stored(p);
  const files = d[0]?.files ?? [];
  const same = !all || String([...files].sort()) === String(all);
  check(name, d.length === 1 && files.length === n && d[0].have === n && files.every(Boolean) && same, `${d.length} draft, ${files.length} listed, ${files.filter(Boolean).length} on the device`);
}

const settle = (p) => p.waitForTimeout(2200);
const editor = async (p) => {
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await p.waitForTimeout(1500);
};
const leave = async (p) => {
  await p.locator('.v2-top button').first().click();
  await p.waitForSelector('.dr .dc-open');
};
const thumb = (p, k) => p.locator('.h-thumb:not(.spare)').nth(k);
const remove = async (p, k) => {
  await thumb(p, k).click();
  await p.locator('.chip.danger').click();
};
const undo = (p) => p.locator('.v2-top button[aria-label="Undo"]').click();
const redo = (p) => p.locator('.v2-top button[aria-label="Redo"]').click();

/** Leaves, loads the app again and opens the draft: what the person finds the next time. */
async function again(p, n, all) {
  await leave(p);
  await p.waitForTimeout(1500);
  await p.reload();
  await p.waitForSelector('.dr .dc-open');
  await onDevice(p, `after a reload: ${n} photos, each with its file`, n, all);
  await editor(p);
  const shown = await p.locator('.h-thumb:not(.spare)').filter({ hasNotText: 'Sample' }).count();
  check(`the draft opens with ${n} photos on screen`, shown === n, `${shown}`);
}

/** A kept draft of 4 photos, opened after a reload, nothing done in it yet. `fn` gets the 4 files it started with. */
async function withDraft(fn) {
  const L = await launch({ w: 390, h: 844 });
  try {
    const p = L.page;
    p.setDefaultTimeout(20000);
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    await openCard(p, /^In the car$/);
    await addPhotos(p, 4);
    await p.waitForTimeout(2000);
    await leave(p);
    await p.waitForTimeout(3000);
    await p.reload();
    await p.waitForSelector('.dr .dc-open');
    await editor(p);
    const all = [...((await stored(p))[0]?.files ?? [])].sort();
    await onDevice(p, 'the kept draft starts whole', 4);
    await fn(p, all);
    check('no page errors', !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 200));
  } catch (e) {
    check('the part ran to its end', false, String(e.message ?? e).split('\n')[0].slice(0, 200));
  } finally {
    await L.close();
  }
}

/** True on the dev server: some parts import the app's own modules. */
const dev = async (p) => (await p.locator('script[src*="@vite/client"]').count()) > 0 || console.log(`skip [${part.getStore()}]: needs the dev server`);

// The reported fault: the very first change takes a photo out.
parts.first = () =>
  withDraft(async (p, all) => {
    await remove(p, 1);
    await settle(p);
    await onDevice(p, 'removed: its file goes', 3);
    await undo(p);
    await settle(p);
    await onDevice(p, 'undone: the file is back', 4, all);
    await again(p, 4, all);
  });

// Undo before the removal is written; then Undo and leave at once.
parts.quick = () =>
  withDraft(async (p, all) => {
    await remove(p, 1);
    await undo(p);
    await settle(p);
    await onDevice(p, 'undone before the write: nothing is lost', 4, all);
    await remove(p, 2);
    await settle(p);
    await undo(p);
    await again(p, 4, all);
  });

parts.twice = () =>
  withDraft(async (p, all) => {
    for (const round of ['first', 'second']) {
      await remove(p, 1);
      await settle(p);
      await onDevice(p, `${round} removal`, 3);
      await undo(p);
      await settle(p);
      await onDevice(p, `${round} undo`, 4, all);
    }
    await again(p, 4, all);
  });

parts.several = () =>
  withDraft(async (p, all) => {
    for (const k of [0, 1, 2]) {
      await remove(p, k);
      await settle(p);
    }
    await onDevice(p, 'three removed, one by one', 1);
    for (let i = 0; i < 3; i++) await undo(p);
    await settle(p);
    await onDevice(p, 'all three undone', 4, all);
    await again(p, 4, all);
  });

parts.redo = () =>
  withDraft(async (p, all) => {
    await remove(p, 1);
    await settle(p);
    await undo(p);
    await settle(p);
    await redo(p);
    await settle(p);
    await onDevice(p, 'redone: removed again', 3);
    await undo(p);
    await settle(p);
    await onDevice(p, 'undone after the redo', 4, all);
    await redo(p);
    await settle(p);
    await again(p, 3);
    // A new visit has a new history: take out one more and bring it back.
    await remove(p, 0);
    await settle(p);
    await undo(p);
    await settle(p);
    await onDevice(p, 'next visit, removed and undone', 3);
  });

// Added and taken out again before the draft was written with it: its copy was made, then dropped.
parts.added = () =>
  withDraft(async (p) => {
    // A first change that has been written, so the added photo is not among the ones the writer began with.
    await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
    await p.locator('.words [data-key]').first().fill('Hello');
    await settle(p);
    await p.locator('.v2-bar .v2-tool', { hasText: 'Photos' }).click();
    await p.locator('input[type=file][multiple]').first().setInputFiles(photos[4]);
    await p.locator('.h-thumb[aria-label="5 of 5 photos"]:not(:has-text("Sample"))').waitFor();
    await remove(p, 4);
    check('it was taken out before the draft listed it', (await stored(p))[0].files.length === 4);
    await settle(p);
    await onDevice(p, 'written without it', 4);
    await undo(p);
    await settle(p);
    await onDevice(p, 'undone: the added photo has its file', 5);
    await again(p, 5);
  });

// Undo lands while the removal is being written.
parts.during = () =>
  withDraft(async (p, all) => {
    if (!(await dev(p))) return;
    await p.evaluate(async () => {
      const { saver } = await import('/src/drafts/queue.ts');
      const off = saver.subscribe((s) => {
        if (s.status !== 'saving') return;
        off();
        window.__during = true;
        document.querySelector('.v2-top button[aria-label="Undo"]').click();
      });
    });
    await remove(p, 1);
    await p.waitForTimeout(3500);
    check('Undo was tapped during the write', await p.evaluate(() => window.__during === true));
    await onDevice(p, 'the photo is back with its file', 4, all);
    await again(p, 4, all);
  });

// The database lost what the open draft shows (another tab wrote or deleted it): the next save puts the files back.
parts.lost = () =>
  withDraft(async (p) => {
    if (!(await dev(p))) return;
    await p.evaluate(async () => {
      const db = await import('/src/drafts/db.ts');
      await db.deleteDrafts((await db.listDrafts()).map((r) => r.id));
    });
    await remove(p, 1);
    await settle(p);
    await onDevice(p, 'the draft is written again with every file', 3);
    await again(p, 3);
  });

// Two tabs: a picture is stored only on the state it was made from, newer words or older.
parts.picture = async () => {
  const L = await launch();
  try {
    const p = L.page;
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    if (!(await dev(p))) return;
    await seed(p, [{ tplId: 'ticket', snap: false }]);
    const r = await p.evaluate(async () => {
      const db = await import('/src/drafts/db.ts');
      const at = (await db.getDraft('seed1')).updated;
      const put = (name, when) => db.setSnap('seed1', new Blob([name], { type: 'image/jpeg' }), when);
      const now = async () => (await (await db.getDraft('seed1')).snap?.text()) ?? '';
      await put('newer', at + 1000);
      const newer = await now();
      await put('older', at - 1000);
      const older = await now();
      await put('mine', at);
      return { newer, older, mine: await now() };
    });
    check('a picture of newer words is not put on older ones', r.newer === '', JSON.stringify(r));
    check('nor one of older words', r.older === '', JSON.stringify(r));
    check('the one of these words is', r.mine === 'mine', JSON.stringify(r));
  } catch (e) {
    check('the part ran to its end', false, String(e.message ?? e).split('\n')[0].slice(0, 200));
  } finally {
    await L.close();
  }
};

const want = process.argv.slice(2);
// Three at a time.
const todo = Object.keys(parts).filter((n) => !want.length || want.includes(n));
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let name = todo.shift(); name; name = todo.shift()) await part.run(name, parts[name]);
  }),
);
console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
