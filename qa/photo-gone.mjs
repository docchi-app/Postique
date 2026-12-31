#!/usr/bin/env node
/*
 * A photo whose file cannot be read any more must not stop saving, and no two drafts share a photo (docs/team/features/photo-gone.md).
 *   URL=http://localhost:4173 node qa/photo-gone.mjs [parts…]     (default: all parts)
 * Every part has a kept profile: only there is a stored photo a copy of its own, not a pointer at the picked file.
 * The parts `queue`, `twin`, `refused` and `pairs` import the app's own modules, so they run on the dev server only (URL=http://localhost:5173).
 */
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { launch, makeChecker, openCard, photos, seed } from './drafts-lib.mjs';

process.env.PAGE = '0';
const URL_ = process.env.URL || 'http://localhost:4173';
const { st, check: note } = makeChecker();
const part = new AsyncLocalStorage();
const check = (name, ok, extra) => note(`[${part.getStore()}] ${name}`, ok, extra);
const parts = {};

/** Records every message that names a lost photo; `__qa.full` and `__qa.shut` stand in for a full disk and a refused database, `__qa.flaky` for one file that cannot be read just now. */
const spy = () => {
  const q = (window.__qa = { said: [], full: false, shut: false, flaky: '', only: null });
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) if (n.textContent?.includes('can’t be read any more') && m.target.getAttribute?.('role') === 'status') q.said.push(n.textContent);
  }).observe(document, { childList: true, subtree: true });
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v, ...a) {
    // `only`: the disk has room for no other file.
    if (q.full || (q.only && v.blob && v.blob !== q.only)) throw new DOMException('qa', 'QuotaExceededError');
    if (q.flaky && v.name === q.flaky) throw new DOMException('qa', 'DataError');
    return put.call(this, v, ...a);
  };
  const open = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) {
    if (q.shut) throw new DOMException('qa', 'InvalidStateError');
    return open.apply(this, a);
  };
  const slice = Blob.prototype.slice;
  Blob.prototype.slice = function (...a) {
    return q.flaky && this.name === q.flaky ? { arrayBuffer: () => Promise.reject(new DOMException('qa', 'NotReadableError')) } : slice.apply(this, a);
  };
};

/** Every draft record, and for each photo it lists: the draft that owns the file, and the file's digest (null when it is not there). */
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
            // An empty file is no file.
            const digest = async (blob) => (blob.size ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].slice(0, 6).join('.') : null);
            const files = new Map(await Promise.all(b.result.map(async (x) => [x.id, { owner: x.draftId, hash: await digest(x.blob).catch(() => null) }])));
            res({
              rows: b.result.length,
              drafts: a.result
                .sort((x, y) => x.updated - y.updated)
                .map((d) => {
                  const j = JSON.parse(d.json);
                  const named = [...(j.raw ?? []), ...(j.spare ?? [])].filter(Boolean).map((x) => x.p);
                  return { id: d.id, have: d.have, text: Object.values(j.text ?? {}), snap: !!d.snap, photos: d.photoIds.map((id) => ({ id, ...files.get(id) })), named, lost: [...d.photoIds, ...named].filter((id) => !files.get(id)?.hash) };
                }),
            });
          };
        };
      }),
  );
const hashes = (d) => d.photos.map((x) => x.hash).sort();

/** A kept profile and a folder of picture files that can be deleted, as from a gallery. */
async function withApp(fn) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-gone-'));
  const files = photos.slice(0, 4).map((f) => {
    const to = path.join(tmp, path.basename(f));
    fs.copyFileSync(f, to);
    return to;
  });
  const L = await launch({ w: 390, h: 844, dir: path.join(tmp, 'profile'), init: spy });
  try {
    const p = L.page;
    p.setDefaultTimeout(20000);
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    await fn(p, files, () => files.forEach((f) => fs.rmSync(f)));
    // The stand-ins for a failing database report themselves on the console; a page error is what counts.
    const errors = L.errors.filter((e) => !/qa|DbError|draft could not be saved/.test(e));
    check('no page errors', !errors.length, errors.slice(0, 2).join(' | ').slice(0, 200));
  } catch (e) {
    check('the part ran to its end', false, String(e.message ?? e).split('\n')[0].slice(0, 200));
  } finally {
    await L.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const settle = (p, ms = 2500) => p.waitForTimeout(ms);
const thumb = (p, k) => p.locator('.h-thumb:not(.spare)').nth(k);
const filled = (p) => p.locator('.h-thumb:not(.spare)').filter({ hasNotText: 'Sample' }).count();
const tool = (p, t) => p.locator('.v2-bar .v2-tool', { hasText: t }).click();
const words = async (p, text) => {
  const field = p.locator('.words [data-key]').first();
  // A tap on the open tool folds it.
  if (!(await field.isVisible())) await tool(p, 'Words');
  await field.fill(text);
};
const undo = (p) => p.locator('.v2-top button[aria-label="Undo"]').click();
const redo = (p) => p.locator('.v2-top button[aria-label="Redo"]').click();
const said = (p) => p.evaluate(() => window.__qa.said);
const set = (p, o) => p.evaluate((o) => Object.assign(window.__qa, o), o);
const back = (p) => p.locator('.v2-top button').first().click();
const home = (p) => p.waitForSelector('.dr .dc-open');
const editor = async (p) => {
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await p.waitForTimeout(1500);
};
const dialog = (p) => p.locator('[role=alertdialog], [role=dialog]').allTextContents().then((a) => a.join(' '));

/** A post of 4 photos, saved, then one removed and that saved too. Returns the 4 digests. */
async function removedOne(p, files) {
  await openCard(p, /^In the car$/);
  await p.locator('input[type=file][multiple]').first().setInputFiles(files);
  await settle(p, 4000);
  const all = hashes((await stored(p)).drafts[0]);
  check('the post is saved with 4 photos', all.length === 4 && all.every(Boolean), `${all.length}`);
  await thumb(p, 1).click();
  await p.locator('.chip.danger').click();
  await settle(p);
  return all;
}

/** The one draft has these words and `n` photos, and names none whose file is not there. */
async function has(p, name, n, text) {
  const d = (await stored(p)).drafts[0];
  const ok = d && d.photos.length === n && d.named.length === n && d.have === n && !d.lost.length && (!text || d.text.includes(text));
  check(name, ok, d ? `${d.photos.length} listed, ${d.named.length} named, ${d.lost.length} without a file, words ${!text || d.text.includes(text) ? 'there' : 'missing'}` : 'no draft');
}

// The reported fault: the picked files are deleted, then Undo.
parts.gone = () =>
  withApp(async (p, files, drop) => {
    const all = await removedOne(p, files);
    drop();
    await undo(p);
    await settle(p);
    await words(p, 'Hello there');
    await settle(p);
    await has(p, 'the words and the 3 readable photos are saved', 3, 'Hello there');
    const d = (await stored(p)).drafts[0];
    check('the 3 other photos are the same files', d.photos.every((x) => all.includes(x.hash)));
    await tool(p, 'Photos');
    check('the open post still shows all 4', (await filled(p)) === 4, `${await filled(p)}`);
    check('the person is told, naming the photo', (await said(p)).length === 1 && /photo “.+\.jpg” can’t/.test((await said(p))[0]), (await said(p)).join(' | ').slice(0, 120));
    await words(p, 'Second line');
    await settle(p);
    await undo(p);
    await redo(p);
    await settle(p);
    await has(p, 'later words are saved too', 3, 'Second line');
    check('told once, not at every save', (await said(p)).length === 1, `${(await said(p)).length}`);
    await back(p);
    await settle(p);
    const q = await dialog(p);
    check('leaving asks nothing', !/allow saving|If you leave/.test(q), q.slice(0, 90));
    await p.reload();
    await home(p);
    await settle(p, 1000);
    await has(p, 'after a reload: words and 3 photos', 3, 'Second line');
    await editor(p);
    await tool(p, 'Photos');
    check('it opens with 3 photos and an empty spot', (await filled(p)) === 3, `${await filled(p)}`);
    // Picked again (the same picture from the gallery, here the file it came from).
    await p.locator('input[type=file][multiple]').first().setInputFiles(photos[1]);
    await settle(p, 3500);
    await has(p, 'picked again: 4 photos, each with its file', 4, 'Second line');
    await back(p);
    await home(p);
    await openCard(p, /^Trip ticket$/);
    await p.locator('input[type=file]').first().setInputFiles(photos[4]);
    await settle(p, 3500);
    const two = (await stored(p)).drafts;
    check('a second draft saves', two.length === 2 && two.every((d) => d.photos.length && !d.lost.length), two.map((d) => d.photos.length).join(','));
  });

// Gone, and the person leaves at once: what Home says afterwards is about the photo.
parts.leaving = () =>
  withApp(async (p, files, drop) => {
    await removedOne(p, files);
    drop();
    await undo(p);
    await words(p, 'Off I go');
    await back(p);
    const up = () => [...document.querySelectorAll('body > div[role=status]')].some((d) => d.style.opacity === '1' && d.textContent.includes('can’t be read any more'));
    await p.waitForFunction(up, null, { timeout: 8000 }).catch(() => undefined);
    await p.waitForTimeout(1500);
    check('the message is still up on Home, not written over', await p.evaluate(up));
    await settle(p, 1500);
    check('left to Home', await p.locator('.dr .dc-open').isVisible(), (await dialog(p)).slice(0, 90));
    await has(p, 'the words and 3 photos are saved', 3, 'Off I go');
    check('told once', (await said(p)).length === 1, `${(await said(p)).length}`);
  });

// Undo, words, and the page is gone before the usual save.
parts.close = () =>
  withApp(async (p, files, drop) => {
    await removedOne(p, files);
    drop();
    await undo(p);
    await words(p, 'Closed at once');
    await p.waitForTimeout(150);
    await p.reload();
    await home(p);
    await settle(p, 1500);
    await has(p, 'the words are kept, with the 3 photos', 3, 'Closed at once');
  });

// The files are deleted but the database has its copies: nothing is left out.
parts.copy = () =>
  withApp(async (p, files, drop) => {
    await openCard(p, /^In the car$/);
    await p.locator('input[type=file][multiple]').first().setInputFiles(files);
    await settle(p, 4000);
    const all = hashes((await stored(p)).drafts[0]);
    drop();
    await words(p, 'Still all here');
    await settle(p);
    await has(p, 'words saved with all 4 photos', 4, 'Still all here');
    check('the stored copies are the same', String(hashes((await stored(p)).drafts[0])) === String(all));
    check('nothing is said', !(await said(p)).length);
  });

// A file that cannot be read just now and can a moment later.
parts.flaky = () =>
  withApp(async (p, files) => {
    const all = await removedOne(p, files);
    await set(p, { flaky: path.basename(files[1]) });
    await undo(p);
    await words(p, 'Meanwhile');
    await settle(p);
    await has(p, 'unreadable now: the words are saved without it', 3, 'Meanwhile');
    await set(p, { flaky: '' });
    await words(p, 'Back again');
    await settle(p);
    await has(p, 'the next write takes it', 4, 'Back again');
    check('the same files as at first', String(hashes((await stored(p)).drafts[0])) === String(all));
    // Again, and this time nothing is changed before leaving.
    await tool(p, 'Photos');
    await thumb(p, 1).click();
    await p.locator('.chip.danger').click();
    await settle(p);
    await set(p, { flaky: path.basename(files[1]) });
    await undo(p);
    await words(p, 'Once more');
    await settle(p);
    await has(p, 'unreadable again: saved without it', 3, 'Once more');
    await set(p, { flaky: '' });
    await back(p);
    await home(p);
    await settle(p, 1000);
    await has(p, 'leaving writes it, now that it can be read', 4);
  });

// A full disk and a refused database, with every file readable and with one gone: as before, and nothing is dropped.
for (const [name, flag, says] of [['full', 'full', /Out of space|storage|space/i], ['shut', 'shut', /allow saving/]]) {
  for (const lost of [false, true]) {
    parts[name + (lost ? '-gone' : '')] = () =>
      withApp(async (p, files, drop) => {
        await removedOne(p, files);
        const before = await stored(p);
        if (lost) drop();
        await set(p, { [flag]: true });
        await undo(p);
        await words(p, 'No room');
        await settle(p);
        await back(p);
        await settle(p, 1500);
        const q = await dialog(p);
        check('leaving gives the usual reason', says.test(q), q.slice(0, 100));
        check('no photo is called gone', !(await said(p)).length, (await said(p)).join(' | ').slice(0, 90));
        await set(p, { [flag]: false });
        const after = await stored(p);
        check('nothing stored was changed or dropped', after.rows === before.rows && String(hashes(after.drafts[0])) === String(hashes(before.drafts[0])), `${before.rows} → ${after.rows} files`);
        await p.getByRole('button', { name: 'Keep editing' }).click();
        await words(p, 'Room again');
        await settle(p);
        await has(p, 'once it works again, everything readable is saved', lost ? 3 : 4, 'Room again');
      });
  }
}

/** True on the dev server: some parts import the app's own modules. */
const dev = async (p) => (await p.locator('script[src*="@vite/client"]').count()) > 0 || console.log(`skip [${part.getStore()}]: needs the dev server`);

/** In the page: the app's modules, and `pick(n)`, the n-th picked file as a decoded photo. */
async function modules(p, files) {
  await p.evaluate(() => {
    const i = document.createElement('input');
    i.type = 'file';
    i.multiple = true;
    i.id = 'qa-files';
    document.body.appendChild(i);
  });
  await p.locator('#qa-files').setInputFiles(files);
  await p.evaluate(async () => {
    const [intake, creator, { loadFile }, db, { saver }, codec, { newDraft }] = await Promise.all(
      ['/src/creator/share/intake.ts', '/src/creator/draft.ts', '/src/engine/photo.ts', '/src/drafts/db.ts', '/src/drafts/queue.ts', '/src/drafts/codec.ts', '/src/ui/Editor.tsx'].map((m) => import(m)),
    );
    const files = document.getElementById('qa-files').files;
    const tpl = codec.templateOf('d-in-the-car');
    const pick = (n) => loadFile(files[n]);
    /** A draft of `img` alone under `id`, as the app's screens hand one to the queue. */
    const put = async (id, img, text) => {
      const d = newDraft(tpl);
      saver.save(id, { ...d, raw: d.raw.map((_, i) => (i ? null : img)), ...(text ? { text: { ...d.text, qa: text } } : {}) }, undefined, 'draft');
      return saver.flush();
    };
    /** Opens a stored draft the way the app does. */
    const open = async (id) => {
      const rec = await db.getDraft(id);
      const recs = await db.getPhotos(codec.photoIdsIn(rec.json));
      return codec.decode(rec.json, rec.v, new Map(recs.flatMap((r) => (r ? [[r.id, r]] : []))));
    };
    window.__m = { intake, creator, db, saver, codec, tpl, pick, put, open };
  });
}

// An unreadable photo does not hold up the draft queued behind it. Two kinds of unreadable: one that was copied before (a read is
// refused), and one that was not (it passes for an empty file, which the database would take).
parts.queue = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await p.evaluate(async () => {
      const { db, saver, pick, put } = window.__m;
      [window.__a, window.__b, window.__c] = [await pick(0), await pick(1), await pick(2)];
      await put('before', window.__a);
      saver.forget('before');
      await db.deleteDrafts(['before']);
    });
    fs.rmSync(files[0]);
    fs.rmSync(files[2]);
    const r = await p.evaluate(async () => {
      const { saver, tpl } = window.__m;
      const { newDraft } = await import('/src/ui/Editor.tsx');
      const d = newDraft(tpl);
      const ids = ['first', 'empty', 'behind'];
      for (const [k, img] of [window.__a, window.__c, window.__b].entries()) saver.save(ids[k], { ...d, raw: d.raw.map((_, i) => (i ? null : img)) }, undefined, 'draft');
      return { ok: await saver.flush(), waiting: ids.map((id) => saver.waiting(id)) };
    });
    check('all three are written', r.ok && !r.waiting.includes(true), JSON.stringify(r.waiting));
    const d = (await stored(p)).drafts;
    check('the one behind has its photo, no record names one without a file', d.length === 3 && d.some((x) => x.id === 'behind' && x.photos.length === 1) && d.every((x) => !x.lost.length), d.map((x) => `${x.id} ${x.photos.length}/${x.lost.length}`).join(', '));
  });

// A copy of a draft holds the same photo as a new File: with the picked file gone, it takes the stored copy.
parts.twin = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await p.evaluate(async () => {
      window.__a = await window.__m.pick(0);
      await window.__m.put('one', window.__a);
    });
    fs.rmSync(files[0]);
    // Borrowing the stored copy takes room too: with none, the reason given is that.
    const full = await p.evaluate(async () => {
      const f = window.__a.src;
      const src = new File([f], f.name, { type: f.type, lastModified: f.lastModified });
      window.__qa.only = src;
      const ok = await window.__m.put('two', { ...window.__a, src });
      window.__qa.only = null;
      return ok ? 'saved' : window.__m.saver.state.error;
    });
    check('no room for the copy: out of space, nothing left out', full === 'quota' && (await stored(p)).drafts.length === 1 && !(await said(p)).length, full);
    await p.evaluate(() => window.__m.saver.flush());
    const d = (await stored(p)).drafts;
    check('the copy has its own file of the same photo', d.length === 2 && d[1].photos[0]?.hash === d[0].photos[0].hash && d[1].photos[0].id !== d[0].photos[0].id && d[1].photos[0].owner === 'two', JSON.stringify(d.map((x) => x.photos.map((y) => y.id))));
    check('nothing is said', !(await said(p)).length);
  });

/** No photo id is in two drafts, and each file belongs to the draft that lists it. */
const apart = (d) => new Set(d.flatMap((x) => x.photos.map((y) => y.id))).size === d.reduce((n, x) => n + x.photos.length, 0) && d.every((x) => x.photos.every((y) => y.owner === x.id && y.id.startsWith(x.id + '.')));

// No room: the refused draft is forgotten, a second tap does not queue a twin, and no draft takes another's photo.
for (const [name, make] of [
  ['refused', (m, img) => m.intake.createPersonalDraft('d-in-the-car', [img])],
  ['refused-creator', (m, img) => m.creator.createCreatorDraft({ job: 'cr-offer', fmt: 'feed45', photos: [{ blob: img.src, img }] })],
]) {
  parts[name] = () =>
    withApp(async (p, files) => {
      if (!(await dev(p))) return;
      await seed(p, Array.from({ length: 10 }, (_, i) => ({ tplId: 'ticket', updatedAgo: i + 1 })));
      await p.reload();
      await p.waitForSelector('.grid .card');
      await settle(p, 1000);
      await modules(p, files);
      const out = await p.evaluate(async (make) => {
        const m = window.__m;
        window.__a = await m.pick(0);
        const tap = () => (0, eval)(make)(m, window.__a).then(() => 'made', () => 'refused');
        return [await tap(), await tap()];
      }, String(make));
      let s = await stored(p);
      check('both taps are refused', String(out) === 'refused,refused', String(out));
      check('nothing stays of the refused drafts', s.drafts.length === 10 && s.rows === 0, `${s.drafts.length} drafts, ${s.rows} files`);
      await p.evaluate(async () => {
        const { db, saver } = window.__m;
        await db.deleteDrafts(['seed1', 'seed2', 'seed3']);
        saver.retry();
      });
      await settle(p);
      s = await stored(p);
      check('room made: nothing of them is written later', s.drafts.length === 7, `${s.drafts.length} drafts`);
      // With room, two posts from the same shared photo: each has its own.
      await p.evaluate(async (make) => {
        for (let i = 0; i < 2; i++) await (0, eval)(make)(window.__m, window.__a);
      }, String(make));
      s = await stored(p);
      const two = s.drafts.filter((d) => d.photos.length);
      check('two posts of one photo have a file each', two.length === 2 && apart(two), JSON.stringify(two.map((d) => d.photos.map((y) => y.id))));
      await p.evaluate((id) => window.__m.db.deleteDrafts([id]), two[0]?.id);
      s = await stored(p);
      check('deleting one leaves the other its photo', !!s.drafts.find((d) => d.id === two[1]?.id && d.photos.length === 1 && !d.lost.length));
    });
}

// Drafts stored before this: they open as they did, a healthy one keeps its ids, and a pair sharing a file comes apart.
parts.pairs = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await p.evaluate(async () => {
      const { db, put, pick } = window.__m;
      await put('one', await pick(0));
      // As the fault left it: a second record naming the first one's file.
      const rec = await db.getDraft('one');
      await db.putDraft({ ...rec, id: 'two', updated: rec.updated + 1 });
    });
    await p.reload();
    await p.waitForSelector('.grid .card');
    await settle(p, 1000);
    const before = (await stored(p)).drafts;
    await modules(p, files);
    const edit = (id) =>
      p.evaluate(async (id) => {
        const { saver, open } = window.__m;
        const d = await open(id);
        const shown = d.raw.filter((r) => r?.src).length;
        saver.save(id, { ...d, accent: '#123456' }, undefined, 'draft', true);
        await saver.flush();
        return shown;
      }, id);
    check('the healthy one opens with its photo', (await edit('one')) === 1);
    let d = (await stored(p)).drafts;
    check('and keeps its id', d.find((x) => x.id === 'one').photos[0].id === before[0].photos[0].id);
    check('the other one of the pair opens with the photo', (await edit('two')) === 1);
    d = (await stored(p)).drafts;
    const [one, two] = ['one', 'two'].map((id) => d.find((x) => x.id === id));
    check('written again, it has a file of its own', two.photos[0].id.startsWith('two.') && two.photos[0].owner === 'two' && two.photos[0].hash === one.photos[0]?.hash, two.photos[0].id);
    await p.evaluate(() => window.__m.db.deleteDrafts(['two']));
    d = (await stored(p)).drafts;
    check('deleting it leaves the first its photo', d.length === 1 && d[0].photos.length === 1 && !d[0].lost.length);
  });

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
