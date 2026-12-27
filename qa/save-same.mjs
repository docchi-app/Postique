#!/usr/bin/env node
/*
 * The saved picture is the one the live version saves. The same post (photos, words, design) is saved by two builds and the files
 * are compared by size, bytes and decoded pixels. Also: a draft the old build wrote, opened by the new one, saves the same files.
 *   NEW=http://localhost:5404 OLD=http://localhost:5414 node qa/save-same.mjs [cases…]     (two dev servers; default: all cases)
 *   W=360|412 (screen width)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { addPhotos, launch, makeChecker } from './drafts-lib.mjs';
import { seedRandom } from './drafts-ui.mjs';
import { anyway } from './anyway.mjs';

const NEW = process.env.NEW || 'http://localhost:5404';
const OLD = process.env.OLD || 'http://localhost:5414';
const W = Number(process.env.W || 360);
const H = W === 360 ? 800 : 915;
const { st, check } = makeChecker();
const only = process.argv.slice(2);
const pause = (page, ms) => page.waitForTimeout(ms);

const CASES = {
  'single, mark on': { id: 'split', photos: 3 },
  'single, mark off': { id: 'split', photos: 3, mark: false },
  'one photo': { id: 'cover', photos: 1 },
  carousel: { id: 'w3-threelights', photos: 4 },
  'design carousel': { id: 'd-dabba', photos: 7 },
  'design carousel, mark off': { id: 'd-her-hands-b', photos: 6, mark: false },
  'design carousel, one photo': { id: 'd-just-one-photo', photos: 1 },
};

async function withApp(url, fn) {
  const L = await launch({ w: W, h: H, dpr: 2, reduce: true, init: seedRandom });
  try {
    await L.page.goto(url);
    await L.page.waitForSelector('.grid .card');
    await pause(L.page, 500);
    const out = await fn(L.page);
    check(`no page errors on ${url === NEW ? 'new' : 'old'}`, !L.errors.length, L.errors.join(' | ').slice(0, 300));
    return out;
  } finally {
    await L.close();
  }
}

/** Opens the template's editor from its Home card. */
async function open(page, id) {
  const c = await page.evaluate(async (id) => {
    const { SPLIT } = await import('/src/ui/homeSplit.ts');
    for (const [side, list] of Object.entries(SPLIT)) for (const card of list) if (card.t.id === id) return { side, name: card.name[0] };
  }, id);
  await page.evaluate((s) => localStorage.setItem('postique.homeSide', s), c.side);
  await page.reload();
  await page.waitForSelector('.grid .card');
  const exact = new RegExp('^' + c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
  const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: exact }) }).first();
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(page, 1000);
}

/** Every record of the drafts database, blobs as base64, so it can be written into the other build's (another origin). */
const dumpDb = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('postique-drafts');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const pack = async (v) => {
      if (v instanceof Blob) {
        const url = await new Promise((ok) => {
          const f = new FileReader();
          f.onload = () => ok(f.result);
          f.readAsDataURL(v);
        });
        return { __blob: url };
      }
      if (Array.isArray(v)) return Promise.all(v.map(pack));
      if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await pack(x)])));
      return v;
    };
    const out = { version: db.version, stores: [] };
    for (const name of db.objectStoreNames) {
      const s = db.transaction(name).objectStore(name);
      const all = (q) => new Promise((ok) => (q.onsuccess = () => ok(q.result)));
      const [values, keys] = await Promise.all([all(s.getAll()), all(s.getAllKeys())]);
      out.stores.push({ name, keyPath: s.keyPath, indexes: [...s.indexNames].map((n) => [n, s.index(n).keyPath]), rows: await Promise.all(values.map(async (v, i) => [keys[i], await pack(v)])) });
    }
    db.close();
    return out;
  });

const restoreDb = (page, dump) =>
  page.evaluate(async (dump) => {
    const unpack = async (v) => {
      if (v && v.__blob) return (await fetch(v.__blob)).blob();
      if (Array.isArray(v)) return Promise.all(v.map(unpack));
      if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await unpack(x)])));
      return v;
    };
    for (const s of dump.stores) for (const r of s.rows) r[1] = await unpack(r[1]);
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('postique-drafts', dump.version);
      r.onupgradeneeded = () => {
        for (const s of dump.stores) {
          const o = r.result.createObjectStore(s.name, s.keyPath ? { keyPath: s.keyPath } : undefined);
          for (const [n, k] of s.indexes) o.createIndex(n, k);
        }
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const t = db.transaction(dump.stores.map((s) => s.name), 'readwrite');
    for (const s of dump.stores) for (const [key, value] of s.rows) t.objectStore(s.name).put(value, s.keyPath ? undefined : key);
    await new Promise((ok, no) => ((t.oncomplete = ok), (t.onerror = () => no(t.error))));
    db.close();
  }, dump);

/** The downloads of one save, once no more arrive. */
async function collect(page, tap) {
  const got = [];
  const on = (d) => got.push(d);
  page.on('download', on);
  await tap();
  let last = -1;
  while (got.length !== last || !got.length) {
    last = got.length;
    await pause(page, 2500);
  }
  page.off('download', on);
  const out = [];
  for (const d of got) out.push({ name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) });
  return out.filter((f) => !/\.(mp4|webm)$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

const toPreview = async (page) => {
  await page.locator('.v2-top .v2-preview').click();
  await page.locator('.pv-actions').waitFor();
  await pause(page, 1500);
};

/** The live version: the sheet asks what to make, then Make, then Download. */
async function saveOld(page, c) {
  await toPreview(page);
  await page.locator('.pv-actions .primary').click();
  const sheet = page.locator('.sheet');
  await sheet.waitFor();
  const toggle = sheet.locator('.toggle input');
  check(`${c.what}: old sheet has the Made with Postique switch`, (await toggle.count()) === 1);
  if (c.mark === false) await sheet.locator('.toggle').click();
  check(`${c.what}: old mark is ${c.mark === false ? 'off' : 'on'}`, (await toggle.isChecked()) === (c.mark !== false));
  const video = sheet.locator('.kind.tick').nth(1);
  if ((await video.count()) && (await video.getAttribute('aria-checked')) === 'true') await video.click();
  const image = sheet.locator('.kind:not(.tick)', { hasText: 'Image' });
  if (await image.count()) await image.click();
  await sheet.locator('.sheet-body .primary.wide').click();
  await sheet.locator('.result').waitFor({ timeout: 120000 });
  await pause(page, 900);
  return collect(page, () => sheet.locator('.sheet-body .secondary.wide').click());
}

/** The new code: the switch is in the preview, "Save to phone" makes and downloads by itself. */
async function saveNew(page, c) {
  await toPreview(page);
  const mark = page.locator('.pv-mark input');
  check(`${c.what}: new preview has the Made with Postique switch`, (await mark.count()) === 1);
  // A draft the old version saved keeps its own choice; a fresh post has the mark on.
  if (c.mark === false) await page.locator('.pv-mark').click();
  check(`${c.what}: new mark is ${c.mark === false ? 'off' : 'on'}`, (await mark.isChecked()) === (c.mark !== false));
  await pause(page, 500);
  return collect(page, async () => {
    await page.locator('.pv-actions button.primary').click();
    await anyway(page);
    await page.locator('.sheet .result').waitFor({ timeout: 120000 });
  });
}

/** Both files drawn to canvases, in a page: their sizes and the number of colour values that differ. */
const pixels = (page, a, b) =>
  page.evaluate(
    async ([a, b]) => {
      const read = async (src) => {
        const img = await createImageBitmap(await (await fetch(src)).blob());
        const g = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        return { w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data };
      };
      const [x, y] = [await read(a), await read(b)];
      if (x.w !== y.w || x.h !== y.h) return { same: false, note: `${x.w}x${x.h} vs ${y.w}x${y.h}` };
      let n = 0;
      let max = 0;
      for (let i = 0; i < x.d.length; i++) {
        const v = Math.abs(x.d[i] - y.d[i]);
        if (v) n++;
        if (v > max) max = v;
      }
      return { same: n === 0, note: `${x.w}x${x.h}, ${n} values differ, worst ${max}` };
    },
    [a, b].map((v) => `data:application/octet-stream;base64,${v.toString('base64')}`),
  );

async function compare(what, old, now) {
  check(`${what}: same number of pictures and names`, old.length > 0 && old.map((f) => f.name).join() === now.map((f) => f.name).join(), `old ${old.length}: ${old[0]?.name}…, new ${now.length}: ${now[0]?.name}…`);
  await withApp(NEW, async (page) => {
    for (let i = 0; i < Math.min(old.length, now.length); i++) {
      const p = await pixels(page, old[i].bytes, now[i].bytes);
      const bytes = old[i].bytes.equals(now[i].bytes);
      check(`${what} #${i + 1}: same size and pixels`, p.same, `${p.note}; ${old[i].bytes.length} / ${now[i].bytes.length} bytes, ${bytes ? 'identical' : 'DIFFERENT bytes'}`);
      check(`${what} #${i + 1}: same bytes`, bytes);
    }
  });
}

/** Names carry the moment of saving in some builds: compared without long digit runs. */
const tidy = (files) => files.map((f) => ({ ...f, name: f.name.replace(/\d{6,}/g, 'N') }));

for (const [what, spec] of Object.entries(CASES)) {
  if (only.length && !only.includes(what)) continue;
  const c = { what, ...spec };
  try {
    let dump;
    const old = tidy(
      await withApp(OLD, async (page) => {
        await open(page, c.id);
        await addPhotos(page, c.photos);
        await pause(page, 3000);
        dump = await dumpDb(page);
        return saveOld(page, c);
      }),
    );
    const now = tidy(
      await withApp(NEW, async (page) => {
        await open(page, c.id);
        await addPhotos(page, c.photos);
        await pause(page, 1500);
        return saveNew(page, c);
      }),
    );
    await compare(what, old, now);
    const fromDraft = tidy(
      await withApp(NEW, async (page) => {
        await restoreDb(page, dump);
        await page.reload();
        await page.locator('.dr .dc-open').first().click();
        await page.waitForSelector('.editor.v2 .a-sheet');
        await pause(page, 2000);
        // The draft was written before the old sheet's switch was touched, so the mark is switched here too.
        return saveNew(page, c);
      }),
    );
    await compare(`${what}, old draft`, old, fromDraft);
  } catch (e) {
    check(`${what}: ran`, false, String(e).split('\n')[0]);
  }
}

console.log(`${st.bad ? 'FAILED' : 'passed'}: ${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
