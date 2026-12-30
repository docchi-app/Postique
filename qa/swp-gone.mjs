#!/usr/bin/env node
/*
 * A picked photo deleted from the gallery while its post is open must still export (from the draft's stored copy),
 * and with no copy the message names the photo. The browser profile is on disk, as on a phone (an in-memory one, MEM=1,
 * keeps only a pointer to the picked file, so there the message shows). Real files are picked and then deleted from disk, so every later read
 * of the File rejects. Needs a vite dev server: URL=http://127.0.0.1:5199 node qa/swp-gone.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, makeChecker, openCard, photos, tmpProfile } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { anyway } from './anyway.mjs';

const URL_ = process.env.URL || 'http://127.0.0.1:5199';
const { st, check } = makeChecker();
const tmp = (n) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gone-'));
  return photos.slice(0, n).map((f, i) => {
    const t = path.join(d, `pick${i}.jpg`);
    fs.copyFileSync(f, t);
    return t;
  });
};
const dropCopies = (page) =>
  page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open('postique-drafts');
        r.onsuccess = () => {
          const t = r.result.transaction('photos', 'readwrite');
          t.objectStore('photos').clear();
          t.oncomplete = () => (r.result.close(), ok());
        };
      }),
  );

/** Save sheet → make → what it says and the sizes of the files offered. */
async function exportNow(page, kind) {
  await page.locator('.v2-preview').click();
  // The spy is in place before the tap: the save starts by itself.
  await page.evaluate(() => {
    window.__made = [];
    if (window.__spy) return;
    window.__spy = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b) => (/^(image\/jpeg|video\/)/.test(b.type) && window.__made?.push(b.size), window.__spy(b));
  });
  await page.getByRole('button', { name: 'Save to phone' }).click();
  await anyway(page);
  const sheet = page.locator('.sheet[role=dialog]');
  await sheet.waitFor();
  const settled = () => page.waitForFunction(() => !document.querySelector('.sheet .making') && document.querySelector('.sheet .done, .sheet .warn'), null, { timeout: 120000 });
  await settled();
  let ready = (await sheet.locator('.done').count()) > 0;
  // The video is made from the result; only its bytes count, as when "Video" was chosen before making.
  if (ready && kind === 'Video') {
    await page.evaluate(() => (window.__made = []));
    await sheet.locator('button.video-too').click();
    await page.waitForFunction(() => !document.querySelector('.sheet .making') && (!document.querySelector('.sheet .video-too') || document.querySelector('.sheet .warn')), null, { timeout: 120000 });
    ready = (await sheet.locator('.video-too').count()) === 0;
  }
  const says = ready ? 'Ready' : (await sheet.locator('.warn').last().innerText()).trim();
  const bytes = await page.evaluate(() => window.__made.reduce((a, b) => a + b, 0));
  await sheet.locator('.sheet-head button').click();
  await sheet.waitFor({ state: 'detached' });
  if (await page.locator('.pv').count()) await page.locator('.pv button', { hasText: '✕' }).first().click();
  await page.locator('.pv').waitFor({ state: 'detached' });
  return { ready, says, bytes };
}

async function run(name, { card, n, kind = 'Image', reopen = false, noCopy = false }) {
  const L = await launch({ dir: process.env.MEM ? undefined : tmpProfile('gone'), init: () => (Math.random = () => 0.5) });
  const page = L.page;
  try {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await openCard(page, card);
    const files = tmp(n);
    await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(files);
    await page.waitForTimeout(3500);
    const before = await exportNow(page, kind);
    check(`${name}: exports while the files are there`, before.ready, before.says);
    if (reopen) {
      await page.reload();
      await page.waitForSelector('.dr .dc');
    }
    if (!process.env.KEEP) files.forEach((f) => fs.unlinkSync(f));
    if (noCopy) await dropCopies(page);
    if (reopen) {
      await U.openDraftCard(page, 0);
      await page.waitForTimeout(2000);
    }
    const after = await exportNow(page, kind);
    if (noCopy) check(`${name}: names the photo`, !after.ready && /pick\d\.jpg/.test(after.says), after.says);
    else {
      check(`${name}: exports after the files are deleted`, after.ready, after.says);
    }
  } catch (e) {
    check(`${name} ran to the end`, false, String(e).split('\n')[0]);
  }
  await L.close();
}

/** What saving draws from, pixel for pixel: the same from the stored copy as from the picked file. */
async function pixels() {
  const L = await launch({ dir: tmpProfile('gone') });
  const page = L.page;
  try {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    const [file] = tmp(1);
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<input type="file" id="gone-in">'));
    await page.locator('#gone-in').setInputFiles(file);
    const hash = () =>
      page.evaluate(async () => {
        const { forExport } = await import('/src/engine/photo.ts');
        const out = await forExport(window.__img, 4096);
        const c = document.createElement('canvas');
        c.width = out.w;
        c.height = out.h;
        const g = c.getContext('2d');
        g.drawImage(out.el, 0, 0);
        const d = await crypto.subtle.digest('SHA-256', g.getImageData(0, 0, out.w, out.h).data);
        return `${out.w}x${out.h} ${[...new Uint8Array(d)].slice(0, 8).join('.')}`;
      });
    await page.evaluate(async () => {
      const { loadFile } = await import('/src/engine/photo.ts');
      const { putPhoto } = await import('/src/drafts/db.ts');
      const { rememberPhoto } = await import('/src/drafts/codec.ts');
      const f = document.getElementById('gone-in').files[0];
      window.__img = await loadFile(f);
      rememberPhoto(f, 'd.p');
      await putPhoto({ id: 'd.p', draftId: 'd', blob: f, name: f.name, type: f.type, modified: f.lastModified });
    });
    const before = await hash();
    fs.unlinkSync(file);
    const after = await hash();
    check('pixels: the stored copy gives the same pixels at full size', before === after, `${before} / ${after}`);
  } catch (e) {
    check('pixels ran to the end', false, String(e).split('\n')[0]);
  }
  await L.close();
}

const only = (process.env.ONLY || '').split(',').filter(Boolean);
for (const [name, o] of [
  ['single', { card: 1, n: 1 }],
  ['carousel', { card: 'Album pages', n: 5 }],
  ['reopened', { card: 1, n: 3, reopen: true }],
  ['video', { card: 1, n: 3, kind: 'Video' }],
  ['nocopy', { card: 1, n: 3, noCopy: true }],
])
  if (!only.length || only.includes(name)) await run(name, o);
if (!only.length || only.includes('pixels')) await pixels();
console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
