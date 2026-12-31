#!/usr/bin/env node
/*
 * A photo whose file cannot be read any more must not stop saving, and no two drafts share a photo (docs/team/features/photo-gone.md).
 *   URL=http://localhost:4173 node qa/photo-gone.mjs [parts…]     (default: all parts)
 * Every part has a kept profile: only there is a stored photo a copy of its own, not a pointer at the picked file.
 * The parts `queue`, `twin`, `refused`, `pairs`, `waits`, `looks`, `empty`, `same`, `tries` and `elsewhere` import the app's own modules, so they run on the dev server only
 * (URL=http://localhost:5173).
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

/** Records every message that names a lost photo; `__qa.full` and `__qa.shut` stand in for a full disk and a refused database, `__qa.flaky` for one file that cannot be read just now, `__qa.gap` for one that reads again, once `__qa.leaving` is set, right after a copy of it is refused. */
const spy = () => {
  const q = (window.__qa = { said: [], full: false, shut: false, flaky: '', only: null, gap: '', leaving: false, reads: false });
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) if (n.textContent?.includes('can’t be read any more') && m.target.getAttribute?.('role') === 'status') q.said.push(n.textContent);
  }).observe(document, { childList: true, subtree: true });
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v, ...a) {
    // `only`: the disk has room for no other file.
    if (q.full || (q.only && v.blob && v.blob !== q.only)) throw new DOMException('qa', 'QuotaExceededError');
    if (q.flaky && v.name === q.flaky) throw new DOMException('qa', 'DataError');
    if (v.blob && v.name === q.gap) {
      q.reads = q.leaving;
      throw new DOMException('qa', 'DataError');
    }
    return put.call(this, v, ...a);
  };
  const open = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...a) {
    if (q.shut) throw new DOMException('qa', 'InvalidStateError');
    return open.apply(this, a);
  };
  const slice = Blob.prototype.slice;
  Blob.prototype.slice = function (...a) {
    if (q.gap && this.name === q.gap) {
      if (!q.reads) return { arrayBuffer: () => Promise.reject(new DOMException('qa', 'NotReadableError')) };
      q.gap = '';
    }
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
      // As the app copies a photo for a second post.
      const src = window.__m.codec.copyFile?.(f) ?? new File([f], f.name, { type: f.type, lastModified: f.lastModified });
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

// Told once for each pick: the same photo picked again, or in another post, is said again. The app's own retries are not.
parts.newpick = () =>
  withApp(async (p, files) => {
    const bad = path.basename(files[1]);
    const times = async () => (await said(p)).length;
    await openCard(p, /^In the car$/);
    await set(p, { flaky: bad });
    await p.locator('input[type=file][multiple]').first().setInputFiles(files);
    await words(p, 'Hello');
    await settle(p, 6000);
    check('told when it is first left out', (await times()) === 1, `${await times()}`);
    await words(p, 'Hello again');
    await settle(p, 6000);
    check('later looks and saves do not repeat it', (await times()) === 1, `${await times()}`);
    await tool(p, 'Photos');
    await thumb(p, 1).click();
    await p.locator('.chip.danger').click();
    await settle(p);
    await p.locator('input[type=file][multiple]').first().setInputFiles(files[1]);
    await settle(p, 5000);
    check('picked again, still unreadable: said again', (await times()) === 2, `${await times()}`);
    await back(p);
    await home(p);
    await openCard(p, /^In the car$/);
    await p.locator('input[type=file][multiple]').first().setInputFiles(files);
    await words(p, 'Another post');
    await settle(p, 6000);
    check('in another post: said again', (await times()) === 3, `${await times()}`);
    // Read and stored after all, then lost once more.
    await set(p, { flaky: '' });
    await words(p, 'It came');
    await settle(p);
    const last = (await stored(p)).drafts.at(-1);
    check('readable: all 4 are stored', last.photos.length === 4 && !last.lost.length && last.text.includes('It came'), `${last.photos.length} listed, ${last.lost.length} without a file`);
    await tool(p, 'Photos');
    await thumb(p, 1).click();
    await p.locator('.chip.danger').click();
    await settle(p);
    await set(p, { flaky: bad });
    await undo(p);
    await settle(p, 5000);
    check('stored, then lost again: said again', (await times()) === 4, `${await times()}`);
  });

// Unreadable for a moment, and the person leaves in that moment: before the save without it, or just after.
for (const [name, saved, when] of [['moment', false, 'left before the first save'], ['moment-saved', true, 'left just after saving without it']]) {
  parts[name] = () =>
    withApp(async (p, files) => {
      await removedOne(p, files);
      await set(p, { flaky: path.basename(files[1]) });
      await undo(p);
      await words(p, 'Leaving now');
      if (saved) {
        await settle(p);
        await has(p, 'saved without it first', 3, 'Leaving now');
      }
      await p.evaluate(() => void setTimeout(() => (window.__qa.flaky = ''), 500));
      await back(p);
      await home(p);
      await settle(p, 1500);
      await has(p, `${when}: the photo is kept`, 4, 'Leaving now');
      // Saved by the wait before anything could be shown: there is nothing to tell.
      if (!saved) check('and nothing is said about it', !(await said(p)).length, (await said(p)).join(' | ').slice(0, 90));
    });
}

// Unreadable for a moment while the post stays open and nothing is changed.
parts.later = () =>
  withApp(async (p, files) => {
    await removedOne(p, files);
    await set(p, { flaky: path.basename(files[1]) });
    await undo(p);
    await words(p, 'Just looking');
    await settle(p);
    await has(p, 'saved without it', 3, 'Just looking');
    await set(p, { flaky: '' });
    await settle(p, 5000);
    await has(p, 'with no edit, it is saved a little later', 4, 'Just looking');
    const left = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('pq.last')));
    check('nothing is left in localStorage', !left.length, String(left));
    await p.reload();
    await home(p);
    await settle(p, 1000);
    await has(p, 'and it is there after a reload', 4, 'Just looking');
  });

/** Counts the queue's own timers: `short` waits of a flush started, `later` looks still set. */
const timers = (p) =>
  p.evaluate(() => {
    const t = (window.__t = { short: 0, later: new Set() });
    const [st, ct] = [window.setTimeout, window.clearTimeout];
    window.setTimeout = (fn, ms, ...a) => {
      if (typeof fn !== 'function' || !new Error().stack.includes('/src/drafts/queue.ts')) return st(fn, ms, ...a);
      if ([100, 200, 300, 400].includes(ms)) t.short++;
      if (![2000, 5000, 15000, 30000].includes(ms)) return st(fn, ms, ...a);
      const id = st(() => (t.later.delete(id), fn(...a)), ms);
      t.later.add(id);
      return id;
    };
    window.clearTimeout = (id) => (t.later.delete(id), ct(id));
  });

// The waits of a flush: once for a photo that is really gone, shared by two flushes, and never in the way of other writes.
parts.waits = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await timers(p);
    await p.evaluate(async () => {
      [window.__a, window.__b, window.__c] = [await window.__m.pick(0), await window.__m.pick(1), await window.__m.pick(2)];
      const { newDraft } = await import('/src/ui/Editor.tsx');
      window.__save = (id, img, text) => {
        const d = newDraft(window.__m.tpl);
        window.__m.saver.save(id, { ...d, raw: d.raw.map((_, i) => (i ? null : img)), text: { ...d.text, qa: text } }, undefined, 'draft');
      };
    });
    fs.rmSync(files[0]);
    const r = await p.evaluate(async () => {
      const { saver, db } = window.__m;
      const t0 = performance.now();
      window.__save('gone', window.__a, 'one');
      const first = saver.flush().then(() => performance.now() - t0);
      await new Promise((r) => setTimeout(r, 100));
      window.__save('other', window.__b, 'two');
      void saver.flush();
      while (!(await db.getDraft('other'))) await new Promise((r) => setTimeout(r, 20));
      const other = performance.now() - t0;
      const out = { first: await first, other, short: window.__t.short };
      window.__save('gone', window.__a, 'three');
      await saver.flush();
      await saver.flush();
      return { ...out, after: window.__t.short - out.short };
    });
    check('leaving waits about a second for it', r.first >= 900 && r.short === 4, `${Math.round(r.first)} ms, ${r.short} tries`);
    check('another draft is written meanwhile', r.other < 900, `${Math.round(r.other)} ms`);
    check('later saves and leaves do not wait for it again', r.after === 0, `${r.after} tries`);
    await set(p, { flaky: path.basename(files[2]) });
    const both = await p.evaluate(async () => {
      const { saver, db } = window.__m;
      const short = window.__t.short;
      window.__save('soon', window.__c, 'x');
      saver.flushSoon();
      await new Promise((r) => setTimeout(r, 250));
      const quick = window.__t.short - short;
      const two = [saver.flush(), saver.flush()].map((f) => f.then(async () => (await db.getDraft('soon'))?.photoIds.length));
      setTimeout(() => (window.__qa.flaky = ''), 350);
      return { quick, two: await Promise.all(two) };
    });
    check('a page being hidden does not wait', both.quick === 0, `${both.quick} tries`);
    check('two flushes at once both wait for the photo', String(both.two) === '1,1', String(both.two));
  });

// The later looks: a few, quiet, and none left for a job that is gone.
parts.looks = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await timers(p);
    await p.evaluate(async () => (window.__a = await window.__m.pick(0)));
    fs.rmSync(files[0]);
    const r = await p.evaluate(async () => {
      const { saver, put } = window.__m;
      const f = window.__a.src;
      const slice = f.slice.bind(f);
      let reads = 0;
      f.slice = (...a) => (reads++, slice(...a));
      await put('a', window.__a);
      const set = window.__t.later.size;
      reads = 0;
      const told = [];
      const off = saver.subscribe((s) => told.push(s.status));
      await new Promise((r) => setTimeout(r, 32500));
      off();
      return { set, reads, told, left: window.__t.later.size };
    });
    check('4 looks in half a minute, then no more', r.set === 4 && r.reads === 4 && r.left === 0, `${r.set} set, ${r.reads} reads, ${r.left} left`);
    check('no "Saving" or "Saved" for them', !r.told.length, String(r.told));
    const t = await p.evaluate(async () => {
      const { saver, db, put } = window.__m;
      await put('b', window.__a);
      const b = window.__t.later.size;
      saver.forget('b');
      const forgot = window.__t.later.size;
      await put('c', window.__a);
      const c = window.__t.later.size;
      await saver.refuse('c');
      const refused = window.__t.later.size;
      return { b, forgot, c, refused };
    });
    check('forget and refuse leave no timer', t.b === 4 && t.forgot === 0 && t.c === 4 && t.refused === 0, JSON.stringify(t));
    // Deleted behind the job's back, then readable: it is not written again.
    await p.evaluate(async () => (window.__b = await window.__m.pick(1)));
    await set(p, { flaky: path.basename(files[1]) });
    await p.evaluate(async () => {
      await window.__m.put('d', window.__b);
      await window.__m.db.deleteDrafts(['d']);
      window.__qa.flaky = '';
    });
    await settle(p, 6000);
    check('a deleted draft stays deleted', !(await p.evaluate(() => window.__m.db.getDraft('d'))));
  });

// A deleted file that passes for an empty one: saving to the phone takes the stored copy.
parts.empty = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await p.evaluate(async () => {
      window.__a = await window.__m.pick(0);
      await window.__m.put('one', window.__a);
    });
    fs.rmSync(files[0]);
    const r = await p.evaluate(async () => {
      const { original } = await import('/src/engine/photo.ts');
      window.__a.src.slice = () => new Blob([]);
      return original(window.__a.src).then((x) => `${x.w}×${x.h}`, (e) => e.message);
    });
    check('the stored copy is used', /^\d+×\d+$/.test(r), r.slice(0, 100));
  });

// Two different pictures with the same name, size, type and time: one is never taken for the other.
parts.same = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    await p.evaluate(async () => {
      const list = document.getElementById('qa-files').files;
      const bytes = await Promise.all([0, 1].map(async (i) => new Uint8Array(await list[i].arrayBuffer())));
      const size = Math.max(...bytes.map((b) => b.length));
      const [a, b] = bytes.map((x) => {
        const all = new Uint8Array(size);
        all.set(x);
        return new File([all], 'image.jpg', { type: 'image/jpeg', lastModified: 1000 });
      });
      const { loadFile } = await import('/src/engine/photo.ts');
      window.__a = await loadFile(a);
      window.__b = await loadFile(b);
      await window.__m.put('one', window.__a);
    });
    // The second file cannot be read; the first one and its stored copy can.
    await p.evaluate(async () => {
      const b = window.__b.src;
      b.slice = () => ({ arrayBuffer: () => Promise.reject(new DOMException('qa', 'NotReadableError')) });
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (v, ...a) {
        if (v.blob === b) throw new DOMException('qa', 'DataError');
        return put.call(this, v, ...a);
      };
      await window.__m.put('two', window.__b);
    });
    const d = (await stored(p)).drafts;
    check('the second post does not get the first picture', d.length === 2 && d[1].photos.length === 0, d.map((x) => hashes(x).join(' ') || 'none').join(' | '));
  });

// Another design with the picked files deleted: the copy of the post has its own copy of every photo.
parts.another = () =>
  withApp(async (p, files, drop) => {
    await p.locator('input[data-start-photos]').first().setInputFiles(files);
    await p.waitForSelector('.editor.v2 .a-sheet');
    await settle(p, 5000);
    await words(p, 'My own words');
    await settle(p);
    const all = hashes((await stored(p)).drafts[0]);
    check('the post is saved with 4 photos', all.length === 4 && all.every(Boolean), `${all.length}`);
    drop();
    // The button is on the Photos sheet.
    await p.locator('.v2-bar .v2-tool').first().click();
    await p.locator('.a-sheet .swp-b:visible').last().click();
    await settle(p, 6000);
    const d = (await stored(p)).drafts;
    check('two posts, each with all 4 photos', d.length === 2 && d.every((x) => !x.lost.length && String(hashes(x)) === String(all)), d.map((x) => `${x.photos.length}/${x.lost.length}`).join(', '));
    check('each has files of its own', apart(d));
    check('nothing is said', !(await said(p)).length);
  });

// Refused at the copy and readable again by the time it is looked at: the write tries once more. Left at once, so that
// the write on leaving is the first one, with no left-out photo for the flush to wait for and write again.
parts.again = () =>
  withApp(async (p, files) => {
    await openCard(p, /^In the car$/);
    await set(p, { gap: path.basename(files[1]) });
    await p.locator('input[type=file][multiple]').first().setInputFiles(files);
    await settle(p, 300);
    await words(p, 'Off I go');
    await set(p, { leaving: true });
    await back(p);
    await settle(p);
    const q = await dialog(p);
    check('leaving asks nothing', !/allow saving|If you leave/.test(q), q.slice(0, 90));
    await has(p, 'the words and all 4 photos are saved', 4, 'Off I go');
  });

// One more try, not more, and none on a full disk: what fails still fails, for the same reason.
parts.tries = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    const r = await p.evaluate(async () => {
      const { saver, pick, put } = window.__m;
      const img = await pick(0);
      let n = 0;
      let name = 'DataError';
      const was = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (v, ...a) {
        if (v.blob) {
          n++;
          throw new DOMException('qa', name);
        }
        return was.call(this, v, ...a);
      };
      const out = [];
      for (name of ['DataError', 'QuotaExceededError']) {
        n = 0;
        const ok = await put(name, img);
        // One of the copies is the one made when the draft was handed over; the others are the write's.
        out.push({ ok, error: saver.state.error, copies: n });
        saver.forget(name);
      }
      return out;
    });
    check('always refused: not saved, after one more try', !r[0].ok && r[0].error === 'unavailable' && r[0].copies === 3, JSON.stringify(r[0]));
    check('no room: not saved, no other try', !r[1].ok && r[1].error === 'quota' && r[1].copies === 2, JSON.stringify(r[1]));
  });

// Left out, then deleted or written newer in another tab: a flush leaves that as it is, though the file can be read again.
parts.elsewhere = () =>
  withApp(async (p, files) => {
    if (!(await dev(p))) return;
    await modules(p, files);
    for (const [id, how] of [['gone', 'deleted'], ['newer', 'written newer']]) {
      await set(p, { flaky: path.basename(files[1]) });
      const r = await p.evaluate(async ([id, how]) => {
        const { saver, db, pick, tpl } = window.__m;
        const { newDraft } = await import('/src/ui/Editor.tsx');
        const imgs = [await pick(0), await pick(1)];
        const d = newDraft(tpl);
        saver.save(id, { ...d, raw: d.raw.map((_, i) => imgs[i] ?? null), text: { ...d.text, qa: 'mine' } }, undefined, 'draft');
        await saver.flush(false);
        const left = (await db.getDraft(id)).photoIds.length;
        if (how === 'deleted') await db.deleteDrafts([id]);
        else {
          const rec = await db.getDraft(id);
          await db.putDraft({ ...rec, updated: rec.updated + 5000, json: rec.json.replace('"mine"', '"theirs"') }, true);
        }
        window.__qa.flaky = '';
        await saver.flush();
        const rec = await db.getDraft(id);
        saver.forget(id);
        return { left, now: rec ? `${rec.photoIds.length} ${JSON.parse(rec.json).text.qa}` : 'none' };
      }, [id, how]);
      check(`${how} elsewhere: left as it is`, r.left === 1 && r.now === (how === 'deleted' ? 'none' : '1 theirs'), JSON.stringify(r));
    }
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
