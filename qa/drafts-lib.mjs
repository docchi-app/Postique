/*
 * Shared helpers for the drafts QA scripts (qa/drafts*.mjs). Against a built site: npm run build && npx vite preview --port 4173.
 * Reads and writes the drafts database directly (IndexedDB "postique-drafts": stores `drafts` and `photos`) so states such as
 * "10 drafts", "Saved ✓" or "a draft from a newer app" can be seeded without driving the whole UI.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
export { chromium };
export const URL_ = process.env.URL || 'http://localhost:4173';
export const photoDir = path.resolve(import.meta.dirname, '../public/samples/full');
export const photos = fs.readdirSync(photoDir).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(photoDir, f));

export function makeChecker() {
  const st = { bad: 0, n: 0 };
  const check = (name, ok, extra = '') => {
    st.n++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? ' (' + extra + ')' : ''}`);
    if (!ok) st.bad++;
  };
  return { st, check };
}

/** A phone-sized browser context. `dir` makes it a persistent profile, so closing and reopening it is a real cold start. */
export async function launch({ dir, w = 390, h = 844, dpr = 1, lang = 'en', reduce = false, init } = {}) {
  const args = ['--no-sandbox'];
  const common = { viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: reduce ? 'reduce' : 'no-preference' };
  let browser = null;
  let ctx;
  if (dir) ctx = await chromium.launchPersistentContext(dir, { args, ...common });
  else {
    browser = await chromium.launch({ args });
    ctx = await browser.newContext(common);
  }
  const errors = [];
  const hosts = new Set();
  const track = (page) => {
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
    page.on('request', (r) => {
      try {
        const u = new globalThis.URL(r.url());
        if (/^https?:$/.test(u.protocol)) hosts.add(u.host);
      } catch {
        // not a URL
      }
    });
  };
  ctx.on('page', track);
  await ctx.addInitScript((l) => {
    try {
      if (!localStorage.getItem('postique.lang')) localStorage.setItem('postique.lang', l);
    } catch {
      // storage blocked
    }
  }, lang);
  // A built site has no VITE_TPL_PAGE: PAGE=0 sets the app's own switch, and cards open the editor directly.
  if (process.env.PAGE === '0') await ctx.addInitScript(() => { try { localStorage.setItem('postique.dev.page', '0'); } catch { /* about:blank */ } });
  if (init) await ctx.addInitScript(init);
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  if (!ctx.pages().includes(page)) track(page);
  else track(page);
  const close = async () => {
    await ctx.close();
    await browser?.close();
  };
  return { ctx, page, errors, hosts, close };
}

export const tmpProfile = (name) => fs.mkdtempSync(path.join(os.tmpdir(), `pq-${name}-`));

/** Home loaded, cards visible. */
export async function home(page) {
  await page.goto(URL_);
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(700);
}

/** After a tap on a card: with the template page on (D-133) it opens first, so press its button; taps just after it appears are ignored. */
export async function throughPage(page) {
  const use = page.getByRole('button', { name: 'Use this template' });
  await use.or(page.locator('.editor.v2')).first().waitFor();
  if (await use.isVisible()) {
    await page.waitForTimeout(450);
    await use.click();
  }
}

/** Opens a template card by its visible name (or index). */
export async function openCard(page, name = 0, side = 'personal') {
  await page.evaluate((s) => localStorage.setItem('postique.homeSide', s), side).catch(() => undefined);
  const c = typeof name === 'number' ? page.locator('.grid .card').nth(name) : page.locator('.grid .card', { has: page.locator('.card-name', { hasText: name }) }).first();
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await throughPage(page);
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1200);
}

/** Picks photos through the editor's own file input. */
export async function addPhotos(page, n = 4, from = 0) {
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(from, from + n));
  await page.waitForTimeout(600 + n * 250);
}

/** Everything in the drafts database, without the photo bytes. */
export function readDb(page) {
  return page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('postique-drafts');
        r.onerror = () => res({ error: String(r.error) });
        r.onsuccess = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('drafts')) return res({ drafts: [], photos: [] });
          const t = db.transaction(['drafts', 'photos']);
          const a = t.objectStore('drafts').getAll();
          const b = t.objectStore('photos').getAll();
          t.oncomplete = () => {
            db.close();
            res({
              drafts: a.result.map((x) => ({ id: x.id, v: x.v, tplId: x.tplId, status: x.status, bytes: x.bytes, updated: x.updated, photoIds: x.photoIds, snap: x.snap ? x.snap.size : 0, json: x.json, have: x.have, total: x.total, ui: x.ui })),
              photos: b.result.map((x) => ({ id: x.id, draftId: x.draftId, size: x.blob.size, type: x.type })),
            });
          };
        };
      }),
  );
}

/**
 * Writes draft records straight into the database. Each item: { id?, tplId, status?, v?, json?, updatedAgo? (minutes), bytes?, have?, total?, photos? (count of fake photo files) }.
 * `json` defaults to a minimal valid draft of the template (no photos: its sample pictures show).
 */
export function seed(page, items) {
  return page.evaluate(
    (items) =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open('postique-drafts', 1);
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' }).createIndex('draft', 'draftId');
        };
        r.onerror = () => reject(r.error);
        r.onsuccess = async () => {
          const db = r.result;
          const jpeg = (hue, w = 240, h = 300) =>
            new Promise((ok) => {
              const c = document.createElement('canvas');
              c.width = w;
              c.height = h;
              const g = c.getContext('2d');
              const gr = g.createLinearGradient(0, 0, w, h);
              gr.addColorStop(0, `hsl(${hue} 70% 55%)`);
              gr.addColorStop(1, `hsl(${(hue + 80) % 360} 70% 30%)`);
              g.fillStyle = gr;
              g.fillRect(0, 0, w, h);
              c.toBlob(ok, 'image/jpeg', 0.8);
            });
          // The pictures are made first: a transaction does not stay open while a canvas encodes.
          const snaps = await Promise.all(items.map((it, k) => (it.snap === false ? undefined : jpeg(((k + 1) * 47) % 360))));
          const t = db.transaction(['drafts', 'photos'], 'readwrite');
          items.forEach((it, k) => {
            const i = k + 1;
            const id = it.id || 'seed' + i;
            const json = it.json ?? JSON.stringify({ v: 1, tpl: it.tplId, raw: [], filter: 'original', strength: 70, watermark: true });
            t.objectStore('drafts').put({
              id,
              v: it.v ?? 1,
              tplId: it.tplId,
              json,
              updated: Date.now() - (it.updatedAgo ?? i * 30) * 60000,
              status: it.status ?? 'draft',
              bytes: it.bytes ?? 6 * 1048576,
              snap: snaps[k],
              photoIds: it.photoIds ?? [],
              have: it.have ?? 3,
              total: it.total ?? 8,
            });
          });
          t.oncomplete = () => (db.close(), resolve(true));
          t.onerror = () => reject(t.error);
        };
      }),
    items,
  );
}

export const clearDb = (page) =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.deleteDatabase('postique-drafts');
        r.onsuccess = r.onerror = r.onblocked = () => res(true);
      }),
  );

/** A template Home no longer offers (templates/retired.ts) opens the way an old draft of it does: from Home's drafts. */
export async function openOld(page, tplId) {
  await seed(page, [{ id: 'old-' + tplId, tplId, updatedAgo: 0 }]);
  await page.reload();
  await page.locator('.dr .dc:not(.broken) .dc-open').first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1200);
}
