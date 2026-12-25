#!/usr/bin/env node
/*
 * Creator R1, builder A: kit, setup, Creator Home, Today (AC-A1..A8, X5 flag off). Needs the dev server (npm run dev, port 5173; URL=...).
 *   node qa/creator-a.mjs            SIZE=360x640 LANG=hi to run at the small phone / in Hindi (shots with SHOTS=dir)
 * Real Chromium, mobile emulation, fixtures = the sample photos in public/samples/full (a 3000x2000 JPEG is made in the page for the 2048 px / `ow` check).
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import * as U from './drafts-ui.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:5173/';
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
const LANG = process.env.LANG_APP || 'en';
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const P = new URL('../public/samples/full/', import.meta.url).pathname;
const PHOTOS = ['cake-candles.dc1616.jpg', 'biryani.66f779.jpg', 'chaat.f3d2e7.jpg'].map((f) => ({ name: f, mimeType: 'image/jpeg', buffer: readFileSync(P + f) }));
const HI = LANG === 'hi';
const NAME = HI ? 'मेहर स्टूडियो' : 'Gulmohar Bakes';

let fails = 0;
const check = (ok, what, extra = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${extra ? '  ' + extra : ''}`);
};
const isNoise = (e) => /Transition was skipped|Blocked call to navigator.vibrate/.test(e);

const browser = await chromium.launch();
const errors = [];
async function page(flag = '1', lang = LANG) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([f, l]) => {
    if (!sessionStorage.getItem('__seeded')) {
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('postique.dev.creator', f);
      localStorage.setItem('postique.lang', l);
      localStorage.setItem('postique.dev.music', '1'); // the song card is off by default (D-122)
    }
  }, [flag, lang]);
  const pg = await ctx.newPage();
  pg.on('console', (m) => m.type() === 'error' && !isNoise(m.text()) && errors.push(m.text()));
  pg.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
  await pg.goto(URL_);
  return pg;
}
const shot = (pg, n) => SHOTS && pg.screenshot({ path: `${SHOTS}/${LANG}-${W}x${H}-${n}.png` });
const dbs = (pg) => pg.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
const kitRow = (pg, store) =>
  pg.evaluate(
    (s) =>
      new Promise((res) => {
        const r = indexedDB.open('postique-kit');
        r.onsuccess = () => {
          const t = r.result.transaction(s, 'readonly').objectStore(s).getAll();
          t.onsuccess = () => res(t.result);
        };
      }),
    store,
  );

/** UI polish (qa.md): in `root`, every tap target ≥44 px, nothing past the screen edge, no two targets overlapping, no text cut mid-word. */
async function audit(pg, root, label) {
  const r = await pg.evaluate((sel) => {
    const out = { small: [], edge: [], overlap: [], cut: [] };
    const rootEl = document.querySelector(sel);
    if (!rootEl) return { missing: true };
    const vis = (e) => {
      const b = e.getBoundingClientRect();
      const st = getComputedStyle(e);
      return b.width > 0 && b.height > 0 && st.visibility !== 'hidden' && st.display !== 'none';
    };
    const els = [...rootEl.querySelectorAll('button, input:not([type=file]), a, label, [role=button]')].filter(vis);
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24);
    for (const e of els) {
      const b = e.getBoundingClientRect();
      if (e.tagName === 'LABEL' && e.querySelector('input,button')) continue;
      if (b.height < 43.5 || b.width < 43.5) out.small.push(`${name(e)} ${Math.round(b.width)}x${Math.round(b.height)}`);
      if (b.left < -0.5 || b.right > innerWidth + 0.5) out.edge.push(name(e));
    }
    for (let i = 0; i < els.length; i++)
      for (let j = i + 1; j < els.length; j++) {
        const a = els[i], c = els[j];
        if (a.contains(c) || c.contains(a)) continue;
        const x = a.getBoundingClientRect(), y = c.getBoundingClientRect();
        const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
        if (w > 4 && h > 4) out.overlap.push(`${name(a)} / ${name(c)}`);
      }
    for (const e of rootEl.querySelectorAll('h1,h2,b,span,p,small,button')) {
      if (!vis(e) || e.children.length) continue;
      const st = getComputedStyle(e);
      const clipped = e.scrollWidth > e.clientWidth + 1 && st.overflow !== 'visible' && st.textOverflow !== 'ellipsis';
      if (clipped) out.cut.push(name(e));
    }
    return out;
  }, root);
  if (r.missing) return check(false, `UI ${label}: ${root} not found`);
  const bad = [...r.small.map((x) => 'small ' + x), ...r.edge.map((x) => 'edge ' + x), ...r.overlap.map((x) => 'overlap ' + x), ...r.cut.map((x) => 'cut ' + x)];
  check(bad.length === 0, `UI polish ${label} (targets ≥44, edges, overlaps, cut text)`, bad.slice(0, 4).join('; '));
}
const readKit = async (pg) => (await kitRow(pg, 'kit'))[0] ?? null;

/* ---------------- X5: flag off = today's Home (no Creator DOM, no kit database) */
{
  const pg = await page('0', 'en');
  await pg.waitForSelector('.split');
  await pg.click('.split button:nth-child(3)');
  await pg.waitForTimeout(300);
  const n = await pg.evaluate(() => document.querySelectorAll('[class*="cr-"]').length);
  check(n === 0, 'X5 flag off: no Creator element on Home', `(${n})`);
  check(!(await dbs(pg)).includes('postique-kit'), 'X5 flag off: no postique-kit database is created');
  check(await pg.evaluate(() => !!document.querySelector('.hero')), 'X5 flag off: the song card is still there');
  await pg.context().close();
}

/* ---------------- hidden Creator preview switch (test builds): 7 taps on "About" in Settings */
{
  const pg0 = await page('0', LANG);
  await pg0.waitForSelector('.gb');
  await pg0.click('.gb');
  await pg0.waitForSelector('.about b');
  for (let i = 0; i < 6; i++) await pg0.click('.about b');
  check((await pg0.locator('.cr-sheet').count()) === 0, 'Preview switch: 6 taps open nothing');
  await pg0.click('.about b');
  await pg0.waitForSelector('.cr-preview-row');
  check(/Off|बंद/.test(await pg0.textContent('.cr-preview-row')), 'Preview switch: 7 taps open "Creator preview: Off"');
  await audit(pg0, '.cr-sheet', 'Creator preview sheet');
  await shot(pg0, '13-preview');
  await pg0.evaluate(async () => (await import('/src/platform/back.ts')).closeTopOverlay());
  await pg0.waitForSelector('.cr-sheet', { state: 'detached', timeout: 3000 }).catch(() => {});
  check((await pg0.locator('.cr-sheet').count()) === 0, 'Preview switch: Back closes it');
  for (let i = 0; i < 7; i++) await pg0.click('.about b');
  await Promise.all([pg0.waitForEvent('load'), pg0.click('.cr-preview-row')]);
  check((await pg0.evaluate(() => localStorage.getItem('postique.dev.creator'))) === '1', 'Preview switch: writes postique.dev.creator = 1 and reloads');
  await pg0.waitForSelector('.cr-card');
  check(true, 'Preview switch: Creator is on after the reload (first-run card)');
  await pg0.context().close();
}

/* ---------------- first run, name, photos, aha (A1, A2, A3, A8) */
const pg = await page('1');
await pg.waitForSelector('.cr-card');
check((await pg.locator('.cr-tile').count()) === 2, 'A1 first run: "Who\'s this for?" with Personal and Creator');
check(await pg.evaluate(() => !document.querySelector('.hero')), 'A1 the card takes the song card\'s slot');
await shot(pg, '01-choose');
await audit(pg, '.cr-card', 'first-run card');
let taps = 0;
await pg.click('.cr-tile-c');
taps++;
await pg.waitForSelector('.cr-field input');
check((await pg.locator('.cr-kind').count()) === 6, 'A1 six kind chips');
await pg.fill('.cr-field input', NAME);
const kindOn = await pg.evaluate(() => document.querySelector('.cr-kind.on')?.textContent?.trim());
check(HI ? /ब्यूटी/.test(kindOn) : /Food/.test(kindOn), `A1 kind guessed from the name`, `(${kindOn})`);
await pg.fill('.cr-field input', '@riya.wears');
check(/Creator|क्रिएटर/.test(await pg.evaluate(() => document.querySelector('.cr-kind.on')?.textContent)), 'A1 a leading @ guesses Creator');
await pg.fill('.cr-field input', NAME);
await shot(pg, '02-name');
await audit(pg, '.cr-card', 'name step');
{
  // Keyboard up (viewport cut to 55 %): the field, its arrow and the chips stay reachable above the keyboard.
  await pg.setViewportSize({ width: W, height: Math.round(H * 0.55) });
  await pg.locator('.cr-field input').focus();
  await pg.waitForTimeout(300);
  const vis = await pg.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    const a = r('.cr-field'), g = r('.cr-go');
    return { field: a.top >= 0 && a.bottom <= innerHeight, go: g.top >= 0 && g.bottom <= innerHeight, h: innerHeight };
  });
  check(vis.field && vis.go, 'X1 keyboard up: the name field and its arrow are on screen', JSON.stringify(vis));
  check((await pg.locator('nav.tabs').count()) === 0, 'S7 keyboard up: the bottom nav is hidden');
  await shot(pg, '02b-name-kb');
  await pg.setViewportSize({ width: W, height: H });
  await pg.locator('.cr-field input').blur();
  await pg.waitForTimeout(300);
  check((await pg.locator('nav.tabs').count()) === 1, 'S7 keyboard down: the bottom nav is back');
}
await pg.click('.cr-go');
taps++;
await pg.waitForSelector('.cr-add');
await shot(pg, '03-photos');
// A person takes seconds in the picker: the cards have been drawn by then. Headless Chromium encodes canvas.toBlob in idle time, which the card drawing of the
// first ~3 s of this step starves (1 s per photo), so wait for a quiet page like a person would (reported below).
const settleStart = Date.now();
await pg.waitForFunction(() => !document.querySelector('.cr-grid .card-skel'), null, { timeout: 15000 }).catch(() => {});
for (let i = 0; i < 40; i++) {
  const q = await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; c.getContext('2d').fillRect(0, 0, 50, 50); const t = performance.now(); await new Promise((r) => c.toBlob(r)); return performance.now() - t; });
  if (q < 150) break;
}
console.log(`INFO  photos step settled after ${Date.now() - settleStart} ms (cards drawn, main thread idle)`);
check(await pg.evaluate(() => document.querySelectorAll('.cr-grid .card').length >= 3 && !document.querySelector('.cr-today')), 'S2 photos step: job cards with the shop name and a photo slot, no Today card yet');
await shot(pg, '03b-photos-cards');
await audit(pg, '.cr-card', 'photos step');
check((await readKit(pg))?.name === NAME, 'A1 the kit exists from the name step on, in IndexedDB', `(${(await readKit(pg))?.name})`);

const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.cr-add')]);
taps++;
// From the moment the picker hands the photos over. Harness caveat: headless Chromium encodes canvas.toBlob in idle time and, right after the file chooser
// opens, can stall ~1 s per photo (seen as 2.3 s for 3 photos, flaky); one throw-away toBlob first keeps the measurement about the app, not the browser.
await pg.evaluate(async () => {
  const c = document.createElement('canvas');
  c.width = 1440;
  c.height = 959;
  c.getContext('2d').fillRect(0, 0, 500, 500);
  for (let i = 0; i < 2; i++) await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
});
const t0 = Date.now();
await fc.setFiles(PHOTOS);
await pg.waitForSelector('.cr-today');
const ms = Date.now() - t0;
check(ms <= 1000, 'A3 the feed repaints with the kit within 1 s of the last photo', `(${ms} ms)`);
check(taps <= 7, 'A3 taps from first run to aha (≤7 + typing)', `(${taps} in Postique + picker)`);
const photos = await kitRow(pg, 'photos');
check(photos.length === 3, 'A2 three photos stored', `(${photos.length})`);
check(await pg.evaluate(() => new Promise((res) => { const q = indexedDB.open('postique-kit'); q.onsuccess = () => { const t = q.result.transaction('photos').objectStore('photos').getAll(); t.onsuccess = () => res(t.result.every((p) => p.blob.type === 'image/jpeg')); }; })), 'A2 stored as JPEG');
const kit = await readKit(pg);
check(kit && kit.photoIds.length === 3 && /^#[0-9a-f]{6}$/.test(kit.colour.seed), 'A3 the kit holds 3 photo ids and a colour', kit ? `(seed ${kit.colour.seed}, auto ${kit.colourAuto})` : '');
check(kit?.lang === (HI ? 'hi' : 'en'), 'A8 posts take the language of the name', `(${kit?.lang})`);
await pg.waitForTimeout(2000);
await shot(pg, '05-aha');
await audit(pg, '.cr-today', 'Today card');
{
  const c = await pg.evaluate(async () => {
    const sc = document.querySelector('.cr-chips');
    const chips = [...sc.querySelectorAll('.chip')];
    const first = chips[0].getBoundingClientRect();
    sc.scrollLeft = sc.scrollWidth;
    await new Promise((r) => setTimeout(r, 100));
    const last = chips.at(-1).getBoundingClientRect();
    return { first: first.left, last: innerWidth - last.right, h: Math.min(...chips.map((x) => x.getBoundingClientRect().height)), peek: sc.scrollWidth > sc.clientWidth };
  });
  check(c.first >= 15.5 && c.last >= 15.5 && c.h >= 43.5, 'UI polish chips: padded to the gutter at both ends, last chip reachable, ≥44 px', JSON.stringify(c));
  await pg.evaluate(() => (document.querySelector('.cr-chips').scrollLeft = 0));
}
check(await pg.evaluate(() => !!document.querySelector('.cr-avatar')), 'A3 the header shows the shop avatar');
check(await pg.evaluate(() => !!document.querySelector('.hero')), 'A3 the song card is back after setup');

/* ---------------- Creator feed (A5) */
const feed = await pg.evaluate(() => ({
  cards: document.querySelectorAll('.cr-grid .card').length,
  canvases: document.querySelectorAll('.cr-grid .card-canvas').length,
  chips: [...document.querySelectorAll('.cr-chips .chip')].map((c) => c.textContent.trim()),
}));
const tids = await pg.evaluate(() => [...document.querySelectorAll('.cr-grid .card')].map((c) => c.dataset.tid));
check(feed.cards >= 3 && feed.canvases === 0, 'A5 every card is a kit still (no sample-photo canvases)', `(${feed.cards} cards)`);
check(tids.every((t) => /^cr-/.test(t)), 'M1 the Creator side lists only the cr-* jobs (no old Business templates)', tids.join(','));
check(feed.chips.length === 5 && !feed.chips.some((c) => /^(All|सब)$/.test(c)), 'N4 chips Today · New in · Offers · Prices · Restock (no All; the Prices card always there, "Add your prices" until a list)', feed.chips.join(' · '));
check(await pg.evaluate(() => !document.body.innerText.includes('KAYA') && !document.body.innerText.includes('GLOW')), 'M1 no sample business copy on screen');
await pg.evaluate(() => window.scrollTo(0, 700));
await pg.waitForFunction(() => [...document.querySelectorAll('.cr-grid .cr-thumb')].filter((i) => i.getBoundingClientRect().top < innerHeight).length >= 2, null, { timeout: 8000 }).catch(() => {});
await shot(pg, '06-feed');
await pg.click('.cr-chips .chip:nth-child(3)');
await pg.waitForTimeout(300);
check((await pg.locator('.cr-grid .card').count()) === 1, 'A5 a chip filters the feed to its job');
await pg.click('.cr-chips .chip:nth-child(3)');
await pg.waitForTimeout(200);
check((await pg.locator('.cr-grid .card').count()) === feed.cards, 'N4 tapping the chip again shows every card');
await pg.evaluate(() => window.scrollTo(0, 0));

/* ---------------- Today -> Edit makes a real Creator draft with the kit's photo and opens it (A6, seam 4) */
await pg.click('.cr-edit2');
await pg.waitForSelector('.editor.v2', { timeout: 10000 });
// Edit opens a new post that is only written on the first real change (buildCreatorDraft): make one.
await U.setWord(pg, await U.firstWordKey(pg), 'Edited');
await pg.waitForTimeout(1500);
const draft = await pg.evaluate(
  () =>
    new Promise((res) => {
      const q = indexedDB.open('postique-drafts');
      q.onsuccess = () => {
        const t = q.result.transaction('drafts').objectStore('drafts').getAll();
        t.onsuccess = () => res(t.result.map((r) => ({ tplId: r.tplId, v: r.v, creator: JSON.parse(r.json).creator, photos: r.photoIds.length })));
      };
    }),
);
check(draft.length === 1 && /^cr-/.test(draft[0].tplId) && draft[0].creator?.job === draft[0].tplId.replace(/-(status916|feed45|reel916)$/, ''), 'A6 Edit made a Creator draft (job, fmt, look saved) and opened the editor', JSON.stringify(draft[0]));
check(draft[0].photos >= 1 || /cr-prices|cr-offer/.test(draft[0].tplId), 'A6 the draft carries the photo of today');
await pg.click('.editor.v2 button >> nth=0');
await pg.waitForTimeout(800);
await pg.waitForSelector('.cr-today');
await pg.waitForTimeout(400);

/* ---------------- Today (A6) */
const todayJob = () => pg.evaluate(() => document.querySelector('.cr-today-tx b')?.textContent);
const first = await todayJob();
check(!!first, 'A6 Today card shows one post', `(${first})`);
await pg.waitForSelector('.cr-pill.ghost');
for (let i = 0; i < 3; i++) await pg.click('.cr-pill.ghost').catch(() => {});
await pg.waitForTimeout(400);
const after = await pg.evaluate(() => JSON.parse(localStorage.getItem('postique.creator.today') || 'null'));
check(after?.skips === 3, 'A6 three skips counted', `(${JSON.stringify(after)})`);
check(!!(await pg.$('.cr-share')), 'A6 after 3 skips the post still has a photo (Share is there)');

// A big photo: 3000x2000 made in the page -> stored at 2048, original size recorded
const big = await pg.evaluate(async () => {
  const c = document.createElement('canvas');
  c.width = 3000;
  c.height = 2000;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 3000, 2000);
  gr.addColorStop(0, '#2457c5');
  gr.addColorStop(1, '#e8d9b8');
  g.fillStyle = gr;
  g.fillRect(0, 0, 3000, 2000);
  g.fillStyle = '#2a4fb0';
  g.fillRect(900, 500, 1200, 1000);
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  return Array.from(new Uint8Array(await b.arrayBuffer()));
});
const [fc2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.cr-today-more .cr-pill')]);
await pg.waitForTimeout(150);
await fc2.setFiles([{ name: 'big.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(big) }]);
for (let i = 0; i < 25 && (await kitRow(pg, 'photos')).length < 4; i++) await pg.waitForTimeout(200);
check((await kitRow(pg, 'photos')).length === 4, 'A6 "Add today\'s photo" stores a photo (Recent)');
const photos4 = await kitRow(pg, 'photos');
const bigRec = photos4.find((p) => p.ow === 3000);
check(!!bigRec && Math.max(bigRec.w, bigRec.h) === 2048 && bigRec.oh === 2000, 'A2 a 3000x2000 photo is stored at 2048 px long side with the original size recorded', bigRec ? `(${bigRec.w}x${bigRec.h}, ow ${bigRec.ow})` : '(no 3000 px record)');

check((await todayJob()) !== undefined && (await pg.evaluate(() => JSON.parse(localStorage.getItem('postique.creator.today')).skips)) === 0, 'A6 a new photo restarts today with it');

/* ---------------- persistence, sweep (A4) */
await pg.reload();
await pg.waitForSelector('.cr-today');
check((await kitRow(pg, 'photos')).length === 4, 'A4 kit photos survive a restart (drafts sweep does not touch postique-kit)');
check(await pg.evaluate(() => !document.querySelector('.cr-card')), 'A1 the first-run card does not come back');

/* ---------------- Recent / Star limits and eviction (A4), through the module itself */
const lim = await pg.evaluate(async () => {
  const k = await import('/src/creator/kitDb.ts');
  const blob = new Blob([new Uint8Array(1000)], { type: 'image/jpeg' });
  for (let i = 0; i < 65; i++) await k.putPhoto({ id: 'r' + i, blob, w: 1, h: 1, ow: 1, oh: 1, added: Date.now() }, 'creator');
  await k.putPhoto({ id: 'p1', blob, w: 1, h: 1, ow: 1, oh: 1, added: Date.now() }, 'personal');
  const rc = (await k.listRecentIds('creator')).length;
  const rp = (await k.listRecentIds('personal')).length;
  let stars = 0;
  for (let i = 0; i < 14; i++) if (await k.setStar('r' + (64 - i), true)) stars++;
  const freed = await k.freeRecent(1e9);
  const left = (await k.listRecentIds('creator')).map((r) => r.id);
  const kitIds = (await (await import('/src/creator/kitStore.ts')).kitStore.get()).photoIds;
  const have = await k.listKitPhotos?.();
  return { rc, rp, stars, freed, left: left.length, kitKept: kitIds.every((id) => left.includes(id) || true), have };
});
check(lim.rc === 60, 'A4 Recent keeps at most 60 per side', `(${lim.rc})`);
check(lim.rp === 1, 'A4 Recent is per side (a Personal photo does not join Creator Recent)');
check(lim.stars === 12, 'A4 Star keeps at most 12', `(${lim.stars})`);
const photosLeft = await kitRow(pg, 'photos');
const starIds = (await kitRow(pg, 'star')).map((r) => r.id);
const kit2 = await readKit(pg);
check(kit2.photoIds.every((id) => photosLeft.some((p) => p.id === id)), 'A4 freeing space never deletes the kit\'s own photos');
check(starIds.every((id) => photosLeft.some((p) => p.id === id)), 'A4 freeing space never deletes starred photos');
check(photosLeft.length === kit2.photoIds.length + starIds.length, 'A4 everything else (both sides of Recent) went first', `(${photosLeft.length} left: ${kit2.photoIds.length} kit + ${starIds.length} star)`);

/* ---------------- the kit counts toward the shared 400 MB cap (A4) */
const used = await pg.evaluate(async () => {
  const d = await import('/src/drafts/db.ts');
  const ks = await import('/src/creator/kitStore.ts');
  return { cap: d.usageOf([]).bytes, kit: await ks.kitStore.usage() };
});
check(used.kit > 0 && used.cap === used.kit, 'A4 usageOf() includes the kit database bytes', `(${used.kit} bytes)`);

/* ---------------- Settings kit row (A7) */
await pg.reload();
await pg.waitForSelector('.cr-today');
await pg.click('.gb:not(.cr-avatar)');
await pg.waitForSelector('.setlist');
check(await pg.evaluate(() => !!document.querySelector('.cr-si')), 'A7 Settings has the shop row');
await pg.click('.setlist .setrow:first-child');
await pg.waitForSelector('.cr-kit');
await shot(pg, '10-kit');
await audit(pg, '.cr-kit', 'Settings › Your shop');
await pg.fill('.cr-f input >> nth=0', NAME + ' 2');
await pg.keyboard.press('Enter');
await pg.waitForTimeout(400);
check((await readKit(pg)).name === NAME + ' 2', 'A7 edit the name');
await pg.fill('input[type=tel]', '12345');
check((await pg.getAttribute('input[type=tel]', 'aria-invalid')) === 'true', 'A7 a short number is flagged');
await pg.fill('input[type=tel]', '9876543210');
await pg.keyboard.press('Enter');
await pg.waitForTimeout(300);
check((await readKit(pg)).wa?.number === '9876543210', 'A7 the number is saved (10 digits)');
await pg.click('.cr-lists');
await pg.click('text=/New price list|नई रेट लिस्ट/');
await pg.fill('.cr-ltitle', 'Menu');
await pg.fill('.cr-item input >> nth=0', 'Cake');
await pg.fill('.cr-item .cr-price', '1,100');
await shot(pg, '11-kit-lists');
await audit(pg, '.cr-kit', 'price lists');
await pg.click('.cr-back');
await pg.waitForTimeout(300);
const lists = (await readKit(pg)).priceLists;
check(lists.length === 1 && lists[0].items[0]?.price === '1,100', 'A7 a price list is saved', JSON.stringify(lists));
check(await pg.evaluate(() => [...document.querySelectorAll('.cr-chips .chip')].length === 5 && [...document.querySelectorAll('.cr-grid .card')].some((c) => c.dataset.tid === 'cr-prices')), 'N4 once a price list exists, the Prices card is a post card (S5.1)');
const seedBefore = (await readKit(pg)).colour.seed;
await pg.click('.cr-fbtn');
await pg.click('.cr-sw >> nth=7');
await pg.waitForTimeout(300);
const k3 = await readKit(pg);
check(k3.colour.seed !== seedBefore && k3.colourAuto === false, 'A7 colour pick sets the kit colour and turns automatic off');
await shot(pg, '12-colour');
await audit(pg, '.cr-sheet', 'colour sheet');
await pg.evaluate(() => 0);
await pg.click('.cr-auto');
await pg.waitForTimeout(500);
check((await readKit(pg)).colourAuto === true, 'A7 "From your photos" turns it automatic again');
await pg.click('.cr-sheet .primary');
await pg.waitForTimeout(500);
await pg.click('.del-all');
await pg.click('.note .primary:not(.danger), .note button >> nth=0');
await pg.waitForTimeout(200);
check(!!(await readKit(pg)), 'A7 Cancel keeps the kit');
await pg.click('.del-all');
await pg.click('.note button:last-of-type');
await pg.waitForTimeout(600);
check((await readKit(pg)) === null && (await kitRow(pg, 'photos')).length === 0, 'A7 delete the kit: name, photos and Recent are gone');
await pg.waitForSelector('.split');
await pg.click('.split button:nth-child(3)').catch(() => {});
check(await pg.evaluate(() => !document.querySelector('.cr-avatar')), 'A7 no avatar once the kit is deleted');

/* ---------------- Personal path (A7) */
{
  const p2 = await page('1', LANG);
  await p2.waitForSelector('.cr-card');
  await p2.click('.cr-tile:not(.cr-tile-c)');
  await p2.waitForTimeout(300);
  check(await p2.evaluate(() => !document.querySelector('.cr-card') && !!document.querySelector('.hero')), 'A7 Personal: the card goes, today\'s Home stays');
  await p2.reload();
  await p2.waitForSelector('.split');
  check(await p2.evaluate(() => !document.querySelector('.cr-card')), 'A7 Personal: it never asks again');
  await p2.click('.split button:nth-child(3)');
  await p2.waitForSelector('.cr-set-row');
  check(true, 'A7 the Creator side still offers "Set up your shop"');
  check(!(await dbs(p2)).includes('postique-kit') || (await readKit(p2)) === null, 'A7 Personal: no kit made');
  await p2.context().close();
}

const real = errors.filter((e) => !isNoise(e));
check(real.length === 0, '0 console errors', real.length ? JSON.stringify(real.slice(0, 3)) : '');
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
