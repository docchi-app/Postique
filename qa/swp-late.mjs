#!/usr/bin/env node
/*
 * Work that is still running when its post leaves the screen (photos opening, a song, a share): it belongs to that post, whatever is shown by then.
 * Also the "10 drafts" question with a reminder tap behind it. Against an app build, under a minute:
 *   PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native && node qa/swp-late.mjs [url] [name,name]      (no url: serves dist-native/ itself)
 * Photos named late* wait at a gate in the page until the script opens it, so "still opening" is certain and not a matter of timing.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { makeChecker, photos, readDb, seed } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { appHome, fireTap, launchApp, serve } from './notify-mock.mjs';
import { anyway } from './anyway.mjs';

const args = process.argv.slice(2);
const given = args.find((a) => a.startsWith('http'));
const only = args.find((a) => !a.startsWith('http'))?.split(',');
const server = given ? null : await serve('dist-native', 4191);
const url = given ?? server.url;
const { st, check } = makeChecker();

const file = (p, name) => ({ name, mimeType: 'image/jpeg', buffer: fs.readFileSync(p) });
const ready = (n, from = 0) => photos.slice(from, from + n).map((p, i) => file(p, `ready${i}.jpg`));
const late = (n, from = 10) => photos.slice(from, from + n).map((p, i) => file(p, `late${i}.jpg`));
const MULTI = 'input[type=file][multiple]:not([data-start-photos])';
const ONE = '.editor input[type=file]:not([multiple])';
const wait = async (f, ms = 12000) => {
  for (const t0 = Date.now(); Date.now() - t0 < ms; await new Promise((r) => setTimeout(r, 100))) if (await f()) return true;
  return false;
};

/** The page of each running case, by name: a picture of it when it fails (SHOTS=folder). */
const run = new AsyncLocalStorage();
const open = {};
async function start(items) {
  const L = await launchApp({ enabled: true, reduce: true });
  const p = L.page;
  open[run.getStore()] = p;
  p.setDefaultTimeout(12000);
  await p.addInitScript(() => {
    const gate = () => { let open; const p = new Promise((r) => (open = r)); return { p, open }; };
    window.__photos = gate();
    window.__share = gate();
    window.__waiting = 0;
    const make = window.createImageBitmap;
    window.createImageBitmap = async (a, ...r) => {
      if (a?.name?.startsWith?.('late')) (window.__waiting++, await window.__photos.p);
      return make.call(window, a, ...r);
    };
    // Android's share sheet stays open until the script closes it.
    const post = window.androidBridge.postMessage.bind(window.androidBridge);
    window.androidBridge.postMessage = (json) => {
      const m = JSON.parse(json);
      if (m.pluginId === 'Share' && m.methodName === 'share') (window.__sharing = true, void window.__share.p.then(() => post(json)));
      else post(json);
    };
  });
  await appHome(p, url);
  if (items.length) {
    await seed(p, items);
    await p.reload();
    await p.waitForSelector('.dr .dc');
    await U.pause(p, 600);
  }
  const app = {
    p, errors: L.errors, close: L.close,
    db: async () => (await readDb(p)).drafts,
    rec: async (id) => (await readDb(p)).drafts.find((d) => d.id === id),
    n: async (id) => (await readDb(p)).drafts.find((d) => d.id === id)?.photoIds.length ?? -1,
    tap: (id) => fireTap(p, { v: 1, id: 'd-' + id, kind: 'draft', draftId: id, ids: [] }),
    editor: async () => (await p.waitForSelector('.editor.v2 .v2-prev'), U.pause(p, 700)),
    open: async (id) => (await p.locator(`.dc[data-draft="${id}"] .dc-open`).first().click(), app.editor()),
    /** A template that has no draft yet, by its place among the cards. Returns its name. */
    card: async (k) => {
      const c = p.locator('.grid .card').nth(k);
      const name = (await c.locator('.card-name').innerText()).trim();
      await c.click();
      await app.editor();
      return name;
    },
    pickLate: async (n = 3) => {
      await p.locator(MULTI).first().setInputFiles(late(n));
      if (!(await wait(() => p.evaluate(() => window.__waiting > 0)))) throw new Error('the photos did not start to open');
    },
    release: async () => (await app.note('before'), await p.evaluate(() => window.__photos.open())),
    /** What every draft holds, for the log. */
    note: async (when) => (app.log ??= []).push(`${when}: ` + (await app.db()).filter((d) => !/^f\d$/.test(d.id) || only?.length === 1).map((d) => `${d.id.slice(0, 4)} ${d.status} ${d.photoIds.length} photos${d.json.includes('"music"') ? ' song' : ''}${/New words|Typed after|More words|Last word/.test(d.json) ? ' typed' : ''}`).join(', ')),
    /** Back until Home shows: the first press only closes an open tool sheet. */
    back: async () => {
      for (let i = 0; i < 4 && !(await p.locator('.grid .card').count()); i++) (await p.evaluate(() => history.back()), await U.pause(p, 700));
      await p.waitForSelector('.grid .card');
      await U.pause(p, 500);
    },
    editors: () => p.locator('.editor.v2').count(),
/** Photos in the post on screen, as its header says ("3 of 5 photos"). */
    thumbs: async () => {
      let m;
      // "Saved ✓" stands in its place for a moment.
      await wait(async () => (m = (await p.locator('.v2-top').innerText()).match(/(\d+) of/)), 6000);
      return +(m?.[1] ?? 0);
    },
  };
  return app;
}
const A = { id: 'tapA', tplId: 'w1-trip', have: 0, total: 8, updatedAgo: 10 };
const B = { id: 'tapB', tplId: 'w1-birthday', have: 0, total: 8, updatedAgo: 20 };
const ten = (saved = 0) => Array.from({ length: 10 }, (_, i) => ({ id: 'f' + i, tplId: 'w1-trip', have: 1, total: 8, updatedAgo: i + 1, status: i >= 10 - saved ? 'saved' : 'draft' }));
const settle = (a, ms = 2500) => U.pause(a.p, ms);

/** Preview, Save, then Share: Android's share sheet is up. */
const share = async (a) => {
  await a.p.locator('.v2-top .v2-preview').click();
  await U.pause(a.p, 500);
  await a.p.locator('.pv-actions .primary').click();
  await anyway(a.p);
  // The save runs by itself; Share is the result's main button.
  await a.p.waitForSelector('.sheet .result .done, .sheet .done', { timeout: 60000 });
  await a.p.locator('.sheet .sheet-body .primary.wide').click();
  await wait(() => a.p.evaluate(() => !!window.__sharing));
};

const S = {
  async export() {
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor();
    await a.p.locator(MULTI).first().setInputFiles(ready(3));
    await wait(async () => (await a.n('tapA')) === 3);
    await share(a);
    check('export: the share sheet is open', await wait(() => a.p.evaluate(() => !!window.__sharing)));
    await a.tap('tapB');
    await wait(async () => (await a.p.locator('.sheet .result').count()) === 0);
    await settle(a, 1500);
    check('export: nothing is saved while the share is open', (await a.rec('tapA')).status === 'draft');
    await a.note('before');
    await a.p.evaluate(() => window.__share.open());
    const ok = await wait(async () => (await a.rec('tapA')).status === 'saved', 6000);
    await settle(a);
    check('export: the shared draft is marked saved', ok);
    check('export: the tapped draft is not', (await a.rec('tapB')).status === 'draft' && (await a.editors()) === 1);
    return a;
  },
  async reminder() {
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor();
    await a.pickLate();
    await a.tap('tapB'); await settle(a);
    await a.release(); await wait(async () => (await a.n('tapA')) === 3, 8000); await settle(a, 1500);
    check('reminder: photos are in the draft they were picked in, once', (await a.n('tapA')) === 3, `A ${await a.n('tapA')}`);
    check('reminder: the tapped draft has none', (await a.n('tapB')) === 0);
    // The way back: what is stored is what opens.
    await a.tap('tapA'); await settle(a);
    check('reminder: they show when that draft is opened', (await a.thumbs()) >= 3, `${await a.thumbs()}`);
    return a;
  },
  async back() {
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(); await a.back();
    await a.release();
    check('back: photos are kept in the draft that was left', await wait(async () => (await a.n('tapA')) === 3), `A ${await a.n('tapA')}, drafts ${(await a.db()).length}`);
    check('back: still two drafts, Home on screen', (await a.db()).length === 2 && (await a.editors()) === 0);
    return a;
  },
  async reopen() {
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(); await a.back();
    await a.open('tapA');
    await U.setWord(a.p, await U.firstWordKey(a.p), 'Typed after');
    await a.release();
    check('reopen: photos land in the open post, once', await wait(async () => (await a.n('tapA')) === 3), `A ${await a.n('tapA')}`);
    await settle(a, 1500);
    await a.back();
    const r = await a.rec('tapA');
    check('reopen: the words typed meanwhile are still there', r.json.includes('Typed after') && r.photoIds.length === 3 && (await a.db()).length === 2);
    return a;
  },
  async reopenRace() {
    // Photos arrive in the very moment the draft is read back.
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(); await a.back();
    await a.p.evaluate(() => { document.querySelector('.dc[data-draft="tapA"] .dc-open').click(); setTimeout(() => window.__photos.open(), 0); });
    await a.editor(); await settle(a);
    check('reopenRace: photos are in the open post, once', (await a.n('tapA')) === 3 && (await a.thumbs()) >= 3, `A ${await a.n('tapA')} thumbs ${await a.thumbs()}`);
    await U.setWord(a.p, await U.firstWordKey(a.p), 'Typed after'); await a.back();
    check('reopenRace: the next save keeps them', (await a.n('tapA')) === 3 && (await a.rec('tapA')).json.includes('Typed after'));
    return a;
  },
  async replace() {
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor();
    await a.p.locator(MULTI).first().setInputFiles(ready(3));
    await wait(async () => (await a.n('tapA')) === 3);
    const before = (await a.rec('tapA')).photoIds;
    await a.p.locator(ONE).first().setInputFiles(late(1));
    await wait(() => a.p.evaluate(() => window.__waiting > 0));
    await a.tap('tapB'); await settle(a);
    await a.release();
    await wait(async () => (await a.rec('tapA')).photoIds.some((x) => !before.includes(x)), 8000);
    const now = (await a.rec('tapA')).photoIds;
    check('replace: one photo is replaced in its own draft', now.length === 3 && now.filter((x) => !before.includes(x)).length === 1, `${now.length}, new ${now.filter((x) => !before.includes(x)).length}`);
    check('replace: the tapped draft is untouched', (await a.n('tapB')) === 0);
    const stored = (await readDb(a.p)).photos.filter((x) => (x.id ?? x).startsWith('tapA')).length;
    check('replace: the old photo is gone from the phone', stored === 3, `${stored}`);
    return a;
  },
  async song() {
    const a = await start([{ id: 'tapA', tplId: 'flashcut', have: 0, total: 5, updatedAgo: 10 }, B]);
    let go; const held = new Promise((r) => (go = r));
    await a.tap('tapA'); await a.editor();
    await a.pickLate();
    await a.p.locator('.v2-tool').nth(1).click();
    await a.p.waitForSelector('.mu-tile', { timeout: 12000 });
    let n = 0;
    await a.p.route(/music|beats/, async (r) => (n++, await held, r.continue()));
    await a.p.locator('.mu-tile').first().click();
    await U.pause(a.p, 500);
    const early = (await a.rec('tapA')).json.includes('"music"');
    await a.tap('tapB'); await settle(a);
    go(); await a.release();
    await wait(async () => (await a.n('tapA')) === 3 && (await a.rec('tapA')).json.includes('"music"'), 10000);
    const r = await a.rec('tapA');
    check('song: the song and the photos are both in their own draft', r.json.includes('"music"') && r.photoIds.length === 3, `photos ${r.photoIds.length}, song was late: ${!early}, requests held ${n}`);
    check('song: the tapped draft has neither', (await a.n('tapB')) === 0 && !(await a.rec('tapB')).json.includes('"music"'));
    return a;
  },
  async discard() {
    const a = await start(ten());
    await a.card(3);
    await U.setWord(a.p, await U.firstWordKey(a.p), 'New words');
    await a.p.locator('.capw .secondary').click();
    await a.pickLate();
    const no = a.p.getByRole('button', { name: 'Discard', exact: true });
    for (let i = 0; i < 4 && !(await no.count()); i++) (await a.p.evaluate(() => history.back()), await U.pause(a.p, 700));
    await no.click();
    await a.p.waitForSelector('.grid .card'); await U.pause(a.p, 500);
    await a.release(); await settle(a, 3000);
    const d = await a.db();
    check('discard: a discarded post does not come back', d.length === 10 && d.every((x) => x.id.startsWith('f')) && (await a.editors()) === 0, `${d.length}`);
    return a;
  },
  async delete() {
    const a = await start([A, B]);
    const del = async (id) => { await a.p.locator(`.dc[data-draft="${id}"] .dc-m`).click(); await a.p.getByRole('menuitem', { name: /Delete/ }).click(); };
    await a.open('tapA'); await a.pickLate(); await a.back();
    await del('tapA');
    await U.pause(a.p, 6000);
    check('delete: gone after five seconds', !(await a.rec('tapA')));
    await a.release(); await settle(a, 3000);
    check('delete: photos that finish later do not bring it back', !(await a.rec('tapA')) && (await a.db()).length === 1);
    return a;
  },
  async deleteRace() {
    // The delete becomes final while the late photos are being written.
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(6); await a.back();
    await a.p.locator('.dc[data-draft="tapA"] .dc-m').click(); await a.p.getByRole('menuitem', { name: /Delete/ }).click();
    await a.p.evaluate(async () => {
      const get = IDBObjectStore.prototype.get;
      let done = false;
      // The draft is read to put the photos in: the app goes to the background right then, which makes the delete final.
      IDBObjectStore.prototype.get = function (k) {
        const r = get.call(this, k);
        if (this.name === 'drafts' && k === 'tapA' && !done) { done = true; Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }
        return r;
      };
      window.__photos.open();
    });
    await settle(a, 5000);
    check('deleteRace: it stays deleted', !(await a.rec('tapA')) && (await a.db()).length === 1);
    return a;
  },
  async deleteUndo() {
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(); await a.back();
    await a.p.locator('.dc[data-draft="tapA"] .dc-m').click(); await a.p.getByRole('menuitem', { name: /Delete/ }).click();
    await a.release(); await U.pause(a.p, 1500);
    await a.p.locator('.undo-toast button').first().click();
    await settle(a, 4500);
    check('deleteUndo: Undo brings it back with its photos', (await a.n('tapA')) === 3, `${await a.n('tapA')}`);
    return a;
  },
  async untouched() {
    const a = await start([B]);
    const k = await a.p.locator('.grid .card').evaluateAll((els) => els.findIndex((e) => /Polaroid|Film|Scrap|Dump/i.test(e.textContent)));
    const name = await a.card(Math.max(k, 0));
    await a.pickLate();
    const early = (await a.db()).length;
    await a.back();
    await a.release();
    await wait(async () => (await a.db()).some((d) => d.id !== 'tapB' && d.photoIds.length === 3), 8000);
    await settle(a, 1500);
    const d = (await a.db()).filter((x) => x.id !== 'tapB');
    check('untouched: a post left before its first edit becomes one draft with its photos', d.length === 1 && d[0].photoIds.length === 3, `${name}; draft before Back: ${early > 1}; now ${d.map((x) => x.photoIds.length)}`);
    return a;
  },
};
/** A template whose photo spots are fixed: picking photos is then its first edit (no slides are added before they are open). */
const fixed = async (a) => {
  for (let k = 0; k < 14; k++) {
    const n0 = (await a.db()).length;
    await a.card(k);
    await a.p.locator(MULTI).first().setInputFiles([{ name: 'late-broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') }]);
    await U.pause(a.p, 1300);
    const made = (await a.db()).length > n0 || (await a.p.locator('.capw').count()) > 0;
    if (!made) return k;
    if (await a.p.locator('.capw').count()) { await a.p.locator('.capw .secondary').click(); await a.p.evaluate(() => history.back()); await a.p.getByRole('button', { name: 'Discard', exact: true }).click(); await a.p.waitForSelector('.grid .card'); await U.pause(a.p, 500); }
    else await a.back();
  }
  throw new Error('no such template');
};
Object.assign(S, {
  async untouchedFixed() {
    const a = await start([B]);
    await fixed(a);
    const n0 = (await a.db()).length;
    await a.pickLate(2);
    check('untouchedFixed: no draft before the photos are open', (await a.db()).length === n0);
    await a.back(); await a.release();
    check('untouchedFixed: the photos make it one draft', await wait(async () => (await a.db()).length === n0 + 1), `${(await a.db()).length - n0}`);
    const d = (await a.db()).sort((x, y) => y.updated - x.updated)[0];
    check('untouchedFixed: with the photos in it (the broken one is not)', d.photoIds.length === 2, `${d.photoIds.length}`);
    return a;
  },
  async againFixed() {
    // The same template opened again at once, untouched: to the person it is the same post.
    const a = await start([B]);
    const k = await fixed(a);
    const n0 = (await a.db()).length;
    await a.pickLate(2); await a.back(); await a.card(k);
    await a.release();
    await wait(async () => (await a.db()).length > n0); await settle(a);
    const d = (await a.db()).sort((x, y) => y.updated - x.updated)[0];
    check('againFixed: the photos show in the reopened post, one draft', (await a.db()).length === n0 + 1 && d.photoIds.length === 2 && (await a.thumbs()) >= 2, `${(await a.db()).length - n0} new, ${await a.thumbs()} shown`);
    await a.back();
    check('againFixed: still one draft after Back', (await a.db()).length === n0 + 1);
    return a;
  },
  async brokenFixed() {
    const a = await start([B]);
    const k = await fixed(a);
    const n0 = (await a.db()).length;
    await a.back(); await settle(a, 1000);
    await a.card(k);
    await a.p.locator(MULTI).first().setInputFiles([{ name: 'late.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') }]);
    await U.pause(a.p, 300); await a.back(); await a.release(); await settle(a);
    check('brokenFixed: photos that cannot be opened make no draft', (await a.db()).length === n0);
    return a;
  },
  async fullFixed() {
    const a = await start(ten());
    await fixed(a);
    await a.pickLate(2); await a.back(); await a.release(); await U.pause(a.p, 600);
    const said = await U.waitToast(a.p, /out of space/, 4000);
    await settle(a, 1500);
    const d = await a.db();
    check('fullFixed: with 10 unfinished drafts none is added or lost, and the person is told', d.length === 10 && d.every((x) => x.id.startsWith('f')) && said, `${d.length}, told ${said}`);
    return a;
  },
  async fullSavedFixed() {
    const a = await start(ten(2));
    await fixed(a);
    await a.pickLate(2); await a.back(); await a.release();
    const ok = await wait(async () => (await a.db()).some((x) => !x.id.startsWith('f')));
    await settle(a, 1500);
    const ids = (await a.db()).map((x) => x.id);
    check('fullSavedFixed: the oldest saved draft makes room, as for any new draft', ok && ids.length === 10 && !ids.includes('f9') && ids.includes('f8'), ids.join());
    return a;
  },
});
/** Ten unfinished drafts, a new post with a word typed (the question is up), and a reminder for f2 tapped. */
const asked = async () => {
  const a = await start(ten());
  await a.card(3);
  await U.setWord(a.p, await U.firstWordKey(a.p), 'New words');
  await a.p.waitForSelector('.capw');
  await a.tap('f2'); await U.pause(a.p, 1500);
  // Oldest first: f9, f8, ... f0.
  const del = async (id) => { await a.p.locator('.cap-list button').nth(9 - +id.slice(1)).click(); await a.p.locator('.capw .primary').click(); await settle(a, 4000); };
  return { a, del };
};
Object.assign(S, {
  async capDelete() {
    const { a, del } = await asked();
    await del('f5');
    const d = await a.db();
    const mine = d.find((x) => !x.id.startsWith('f'));
    check('capDelete: the picked draft is gone, the post is a draft, ten in all', d.length === 10 && !d.some((x) => x.id === 'f5') && !!mine?.json.includes('New words'), d.map((x) => x.id.slice(0, 3)).join());
    check('capDelete: then the tapped draft opens', (await a.editors()) === 1 && (await a.p.locator('.restore, .capw').count()) === 0 && !(await a.p.locator('.editor').innerHTML()).includes('New words') && (await a.p.evaluate(() => history.state?.editor)) === 'f2');
    return a;
  },
  async capDeleteTapped() {
    const { a, del } = await asked();
    await del('f2');
    await U.setWord(a.p, await U.firstWordKey(a.p), 'More words'); await settle(a, 2000);
    const d = await a.db();
    check('capDeleteTapped: the deleted draft does not open or come back; the post stays and is saved', d.length === 10 && !d.some((x) => x.id === 'f2') && d.some((x) => x.json.includes('More words')) && (await a.editors()) === 1 && (await a.p.locator('.restore, .capw').count()) === 0, `${d.length}`);
    return a;
  },
  async capBack() {
    const { a } = await asked();
    const before = JSON.stringify(await a.db());
    await a.p.evaluate(() => history.back()); await settle(a, 1500);
    const keep = a.p.getByRole('button', { name: /Keep editing/i });
    if (await keep.count()) await keep.click();
    await settle(a, 1000);
    const text = await a.p.locator('.fields input, .fields textarea').evaluateAll((e) => e.map((x) => x.value).join());
    check('capBack: every draft as it was, the post still open with its words', JSON.stringify(await a.db()) === before && text.includes('New words') && (await a.editors()) === 1 && (await a.p.locator('.restore, .capw').count()) === 0);
    const key = await U.firstWordKey(a.p);
    await U.setWord(a.p, key, 'Still works'); await U.pause(a.p, 500);
    check('capBack: and it can still be edited', (await a.p.locator(`.fields [data-key="${key}"]`).first().inputValue()) === 'Still works');
    return a;
  },
});

Object.assign(S, {
  async exportSwap() {
    // A new photo is still opening when the post is shared, and lands while the share sheet is up: what was shared is not what the post is now.
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor();
    await a.p.locator(MULTI).first().setInputFiles(ready(3));
    await wait(async () => (await a.n('tapA')) === 3);
    const before = (await a.rec('tapA')).photoIds;
    await a.p.locator(ONE).first().setInputFiles(late(1));
    await wait(() => a.p.evaluate(() => window.__waiting > 0));
    await share(a);
    await a.release();
    const swapped = await wait(async () => (await a.rec('tapA')).photoIds.some((x) => !before.includes(x)), 8000);
    await a.note('photo in');
    await a.p.evaluate(() => window.__share.open()); await settle(a);
    check('exportSwap: a post changed since it was shared is not marked saved', swapped && (await a.rec('tapA')).status === 'draft', `swapped ${swapped}, ${(await a.rec('tapA')).status}`);
    return a;
  },
  async swapFails() {
    // The post is saved, and then the tapped draft cannot be read: work that was waiting must not wait for ever.
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor(); await a.pickLate();
    await a.p.evaluate(() => {
      const get = IDBObjectStore.prototype.get;
      window.__gets = 0;
      IDBObjectStore.prototype.get = function (k) {
        if (this.name === 'drafts' && k === 'tapB' && ++window.__gets === 2) throw new Error('cannot read');
        return get.call(this, k);
      };
    });
    await a.tap('tapB'); await settle(a);
    const hit = await a.p.evaluate(() => window.__gets);
    await a.release();
    check('swapFails: the photos still reach their draft', await wait(async () => (await a.n('tapA')) === 3, 8000), `A ${await a.n('tapA')}, reads ${hit}, editors ${await a.editors()}`);
    return a;
  },
  async lastMoment() {
    // Back in the very moment the photos appear, before the app has handed them to storage.
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate();
    await a.p.evaluate(() => history.back()); await U.pause(a.p, 700); // the tool sheet
    await backWhenShown(a); await a.release(); await settle(a);
    check('lastMoment: photos shown a moment before Back are kept', (await a.p.evaluate(() => window.__left)) === true && (await a.n('tapA')) === 3 && (await a.editors()) === 0, `A ${await a.n('tapA')}, back pressed ${await a.p.evaluate(() => window.__left)}`);
    return a;
  },
  async lastMomentNew() {
    const a = await start([B]);
    await fixed(a);
    const n0 = (await a.db()).length;
    await a.pickLate(2);
    await a.p.evaluate(() => history.back()); await U.pause(a.p, 700);
    await backWhenShown(a); await a.release(); await settle(a);
    const d = (await a.db()).sort((x, y) => y.updated - x.updated)[0];
    check('lastMomentNew: the same for a post that had no draft yet', (await a.p.evaluate(() => window.__left)) === true && (await a.db()).length === n0 + 1 && d.photoIds.length === 2 && (await a.editors()) === 0, `${(await a.db()).length - n0} new, back pressed ${await a.p.evaluate(() => window.__left)}`);
    return a;
  },
  async typing() {
    // Typing in the open draft while the other one's photos are written: nothing went wrong, so nothing may be said.
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor(); await a.pickLate(5);
    await a.tap('tapB'); await settle(a);
    const key = await U.firstWordKey(a.p);
    await a.release();
    const said = new Set();
    for (let i = 0; i < 40; i++) (await a.p.locator(`.fields [data-key="${key}"]`).first().fill('Last word ' + i), (await U.toasts(a.p)).forEach((t) => said.add(t)), await U.pause(a.p, 40));
    await settle(a);
    check('typing: no false message, both drafts complete', !said.size && (await a.n('tapA')) === 5 && (await a.rec('tapB')).json.includes('Last word 39'), `A ${await a.n('tapA')}, said ${[...said].join('|')}`);
    return a;
  },
  async againSwap() {
    // Left, opened again, and the photos land just as it gives way to a tapped draft: it is saved already, but not off the screen yet.
    const a = await start([A, B]);
    await a.open('tapA'); await a.pickLate(); await a.back(); await a.open('tapA');
    await a.p.evaluate(() => {
      const get = IDBObjectStore.prototype.get;
      let n = 0;
      IDBObjectStore.prototype.get = function (k) {
        const r = get.call(this, k);
        if (this.name !== 'drafts' || k !== 'tapB' || ++n !== 2) return r;
        setTimeout(() => window.__photos.open(), 1600); // the answer to this read comes two seconds later
        const slow = { result: undefined, error: null };
        r.onsuccess = () => setTimeout(() => ((slow.result = r.result), (window.__held = true), slow.onsuccess?.()), 2000);
        return slow;
      };
    });
    await a.note('before');
    await a.tap('tapB'); await wait(() => a.p.evaluate(() => !!window.__held)); await settle(a, 3000);
    check('againSwap: photos that land while the post gives way are kept', (await a.n('tapA')) === 3 && (await a.n('tapB')) === 0 && (await a.p.evaluate(() => window.__held)) === true, `A ${await a.n('tapA')}, B ${await a.n('tapB')}`);
    return a;
  },
  async songAgain() {
    // A song still loading when an untouched post is left; the same template is opened again and gets words: one draft, not two.
    const a = await start([B]);
    const k = await a.p.locator('.grid .card').evaluateAll((els) => els.findIndex((e) => /flash-cut/i.test(e.textContent)));
    if (k < 0) throw new Error('no Flash-cut card on Home');
    await a.card(k);
    let go; const held = new Promise((r) => (go = r));
    await a.p.locator('.v2-bar .v2-tool', { hasText: 'Music' }).click(); await a.p.waitForSelector('.mu-tile');
    await a.p.route(/music|beats/, async (r) => (await held, r.continue()));
    await a.p.locator('.mu-tile').first().click(); await U.pause(a.p, 400);
    await a.back();
    const early = (await a.db()).length;
    await a.card(k);
    await a.p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click(); await U.pause(a.p, 500);
    await a.p.locator('.fields [data-key]').first().fill('New words'); await settle(a, 1500);
    await a.note('before'); go(); await settle(a, 3500);
    const d = (await a.db()).filter((x) => x.id !== 'tapB');
    check('songAgain: one draft of the template, with the words', early === 1 && d.length === 1 && d[0].json.includes('New words'), `before ${early}, now ${d.length}`);
    return a;
  },
  async exportDelete() {
    // The share ends after its draft was deleted; the delete becomes final between reading the draft and marking it.
    const a = await start([A, B]);
    await a.tap('tapA'); await a.editor();
    await a.p.locator(MULTI).first().setInputFiles(ready(3)); await wait(async () => (await a.n('tapA')) === 3);
    await share(a);
    await a.tap('tapB'); await settle(a); await a.back();
    await a.p.locator('.dc[data-draft="tapA"] .dc-m').click(); await a.p.getByRole('menuitem', { name: /Delete/ }).click();
    await a.note('before');
    await a.p.evaluate(() => {
      const get = IDBObjectStore.prototype.get;
      let done = false;
      IDBObjectStore.prototype.get = function (k) {
        const r = get.call(this, k);
        if (this.name === 'drafts' && k === 'tapA' && !done) { done = true; Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }
        return r;
      };
      window.__share.open();
    });
    await settle(a, 3000);
    check('exportDelete: a deleted draft does not come back as saved', !(await a.rec('tapA')) && (await a.db()).length === 1);
    return a;
  },
});
/** Presses Back as soon as the header's photo count changes, in the same task (React has drawn it, its effects have not run). */
const backWhenShown = (a) => a.p.evaluate(() => {
  const top = document.querySelector('.v2-top');
  const was = top.innerText;
  const seen = new MutationObserver(() => {
    if (top.innerText === was) return;
    seen.disconnect();
    window.__left = true;
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  });
  seen.observe(top, { subtree: true, childList: true, characterData: true });
});

const jobs = Object.entries(S).filter(([k]) => !only || only.includes(k));
const lane = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    try {
      const a = await run.run(j[0], j[1]);
      if (a.errors.length) check(`${j[0]}: no errors in the page`, false, a.errors.join(' | ').slice(0, 200));
      await a.note('after');
      console.log(`     ${j[0]}  ${a.log.join('  ->  ')}`);
      await a.close();
    } catch (e) {
      check(`${j[0]}: ran to the end`, false, String(e).slice(0, 300));
      if (process.env.SHOTS) await open[j[0]]?.screenshot({ path: `${process.env.SHOTS}/${j[0]}.png` }).catch(() => 0);
      await open[j[0]]?.context().close().catch(() => 0);
    }
  }
};
// Two pages at a time, so two groups of names can run side by side.
await Promise.all([lane(), lane()]);
if (only?.some((k) => !S[k])) check('every name given is a case', false);
console.log(`${st.n - st.bad}/${st.n} ok`);
server?.stop();
process.exit(st.bad ? 1 : 0);
