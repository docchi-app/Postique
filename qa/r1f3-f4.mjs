#!/usr/bin/env node
/*
 * Creator R1 fix-3, F4. Real app (vite dev server, or URL=...), phone viewport, Creator kit with 5 photos, the "New in" card.
 *   BUG 1  the preview canvas is never left blank (black):
 *          a) a resize clears the bitmap and must redraw AT ONCE, even when the frame callbacks are stalled (throttled WebView)
 *          b) one frame that throws must not stop the loop for good
 *   BUG 2  opening a template twice continues today's draft:
 *          a) opening writes nothing; leaving without a change keeps nothing
 *          b) first change -> 1 draft; leave; open the card again -> that same draft (still 1), "Start new" is offered
 *          c) "Start new" -> a second, separate draft only after a change
 */
import { serve, openPage } from './creator-lib.mjs';
import { readFileSync } from 'node:fs';

const srv = await serve(5199);
const { browser, errors } = await openPage();
let fails = 0;
const ok = (name, cond, extra = '') => (console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')), cond || fails++);
const P = new URL('../public/samples/full/', import.meta.url).pathname;
const PHOTOS = ['cake-candles.dc1616.jpg', 'biryani.66f779.jpg', 'chaat.f3d2e7.jpg', 'bangles-hands.15f17f.jpg', 'autorickshaw.08b55f.jpg'].map((f) => ({ name: f, mimeType: 'image/jpeg', buffer: readFileSync(P + f) }));
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('postique.dev.creator', '1'); } } catch {} });
const pg = await ctx.newPage();
pg.on('pageerror', (e) => errors.push(String(e)));
await pg.goto(srv.url);
await pg.waitForSelector('.cr-tile-c');
await pg.click('.cr-tile-c');
await pg.fill('.cr-field input', 'Gulmohar Bakes');
await pg.click('.cr-go');
const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.cr-add')]);
await fc.setFiles(PHOTOS);
await pg.waitForSelector('.cr-today');
await pg.waitForTimeout(1500);

const drafts = () => pg.evaluate(async () => { const db = await import('/src/drafts/db.ts'); return (await db.listDrafts()).map((r) => ({ id: r.id, updated: r.updated })); });
// A canvas "has picture" when it is mostly opaque (a blank canvas is fully transparent).
const alpha = () => pg.evaluate(() => { const c = document.querySelector('.v2-stage canvas'); if (!c || !c.width) return -1; const g = document.createElement('canvas'); g.width = g.height = 16; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a / 256 / 255; });
const openCard = async () => { await pg.locator('.cr-grid .card').first().click(); await pg.waitForSelector('.v2-top', { timeout: 20000 }); await pg.waitForTimeout(1200); };
const back = async () => { await pg.click('.v2-back'); await pg.waitForSelector('.cr-grid', { timeout: 10000 }); await pg.waitForTimeout(900); };
const edit = async (text) => { if (!(await pg.locator('.a-sheet input, .a-sheet textarea').count())) { await pg.locator('.v2-tool', { hasText: 'Words' }).first().click(); await pg.waitForTimeout(600); } const el = pg.locator('.a-sheet input, .a-sheet textarea').first(); await el.fill(text); await pg.waitForTimeout(1800); };

// ---- BUG 2a: opening writes nothing
ok('B2 start: no drafts', (await drafts()).length === 0);
await openCard();
ok('B2a opening the card writes no draft', (await drafts()).length === 0, JSON.stringify(await drafts()));

// ---- BUG 1 (inside this editor)
const base = await alpha();
ok('B1 preview shows a picture', base > 0.5, 'alpha=' + base);
// a) frame callbacks stalled (as in a throttled WebView), the box changes size (keyboard / sheet / tab): the bitmap is cleared by the resize
await pg.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
await pg.waitForTimeout(100); // a callback that was already queued may still run
const w0 = await pg.evaluate(() => document.querySelector('.v2-stage canvas').width);
await pg.setViewportSize({ width: 320, height: 640 });
await pg.waitForTimeout(500);
const w1 = await pg.evaluate(() => document.querySelector('.v2-stage canvas').width);
const a1 = await alpha();
await pg.evaluate(() => { window.requestAnimationFrame = window.__raf; });
ok('B1a the canvas was resized', w0 !== w1, w0 + '->' + w1);
ok('B1a a resize redraws at once, not blank (rAF stalled)', a1 > 0.5, 'alpha=' + a1);
await pg.setViewportSize({ width: 390, height: 844 });
await pg.waitForTimeout(600);
// b) a frame that throws (a released photo, an odd word) must not end the loop
await pg.evaluate(() => { const p = CanvasRenderingContext2D.prototype; window.__fill = p.fillRect; let n = 0; p.fillRect = function (...a) { if (n++ < 40) throw new Error('qa: bad frame'); return window.__fill.apply(this, a); }; });
await pg.waitForTimeout(800);
await pg.evaluate(() => { CanvasRenderingContext2D.prototype.fillRect = window.__fill; });
await pg.waitForTimeout(300);
await pg.setViewportSize({ width: 360, height: 700 }); // clears the bitmap: only a living loop (or the resize redraw) paints it again
await pg.waitForTimeout(600);
ok('B1b the preview paints again after throwing frames', (await alpha()) > 0.5, 'alpha=' + (await alpha()));
await pg.setViewportSize({ width: 390, height: 844 });
await pg.waitForTimeout(600);
// words edit and tab switch keep a picture (the owner's route)
await edit('Fresh from the oven');
ok('B1 picture after editing Words', (await alpha()) > 0.5);
let blank = 0;
for (const t of ['Items', 'Words', 'Items', 'Words']) { await pg.locator('.v2-tool', { hasText: t }).first().click(); await pg.waitForTimeout(250); if ((await alpha()) < 0.5) blank++; }
ok('B1 picture after Words <-> Items', blank === 0, 'blank=' + blank);

// ---- BUG 2b: that edit made ONE draft; opening the card again continues it
await back();
const d1 = await drafts();
ok('B2b the first change made exactly one draft', d1.length === 1, JSON.stringify(d1));
ok('B2b the card offers "Start new"', (await pg.locator('.cr-startnew').count()) >= 1);
await openCard();
ok('B2b opening again does not make a second draft', (await drafts()).length === 1, JSON.stringify(await drafts()));
const words = await pg.evaluate(async () => { const db = await import('/src/drafts/db.ts'); const r = (await db.listDrafts())[0]; return r.json.includes('Fresh from the oven'); });
ok('B2b …and it is the same draft (words kept)', words);
await edit('Second edit');
await back();
const d2 = await drafts();
ok('B2b still one draft after editing it again', d2.length === 1 && d2[0].id === d1[0].id && d2[0].updated >= d1[0].updated, JSON.stringify(d2));

// ---- BUG 2c: Start new makes a fresh one, only after a change
await pg.locator('.cr-startnew').first().click();
await pg.waitForSelector('.v2-top', { timeout: 20000 });
await pg.waitForTimeout(1200);
ok('B2c Start new opens a post but writes nothing yet', (await drafts()).length === 1);
await edit('Another post');
await back();
const d3 = await drafts();
ok('B2c after a change there are two drafts', d3.length === 2 && new Set(d3.map((x) => x.id)).size === 2, JSON.stringify(d3));
await openCard();
await back();
ok('B2c opening again does not add a third', (await drafts()).length === 2);

// ---- fix-3 F7: B1 a Look-only first change is kept; S1 Today and the kit card each keep their own draft
await pg.evaluate(async () => { const db = await import('/src/drafts/db.ts'); await db.deleteDrafts((await db.listDrafts()).map((r) => r.id)); });
await pg.reload();
await pg.waitForSelector('.cr-grid');
await pg.waitForTimeout(1500);
await openCard();
ok('F7 B1 fresh post: no draft yet', (await drafts()).length === 0);
await pg.locator('.v2-tool', { hasText: 'Look' }).first().click();
await pg.waitForTimeout(600);
await pg.evaluate(() => [...document.querySelectorAll('.a-sheet .cr-chip')].find((b) => b.textContent === 'Bold').click()); // the Style row's Bold (the first)
await pg.waitForTimeout(900);
await back();
ok('F7 B1 a Look-only first change is saved on Back', (await drafts()).length === 1, JSON.stringify(await drafts()));
await pg.evaluate(async () => { const db = await import('/src/drafts/db.ts'); await db.deleteDrafts((await db.listDrafts()).map((r) => r.id)); });
await pg.reload();
await pg.waitForSelector('.cr-today');
await pg.waitForTimeout(1500);
await pg.locator('.cr-edit2').first().click();
await pg.waitForSelector('.v2-top', { timeout: 20000 });
await pg.waitForTimeout(1200);
await edit('Today words');
await back();
const mine = await pg.evaluate(async () => {
  const { todayDraftOf } = await import('/src/creator/draft.ts');
  const db = await import('/src/drafts/db.ts');
  const r = (await db.listDrafts())[0];
  const job = JSON.parse(r.json).creator.job;
  return { n: (await db.listDrafts()).length, card: await todayDraftOf(job), today: await todayDraftOf(job, 'today'), id: r.id };
});
ok('F7 S1 an edited Today post is Today\'s, not the kit card\'s', mine.n === 1 && mine.card === null && mine.today === mine.id, JSON.stringify(mine));
await pg.locator('.cr-today .cr-startnew').first().waitFor({ timeout: 5000 }).then(() => ok('F7 S1 Today offers Start new for its own draft', true), () => ok('F7 S1 Today offers Start new for its own draft', false));
await openCard();
await back();
ok('F7 S1 opening the kit card does not touch the Today draft', (await drafts()).length === 1);

const real = errors.filter((e) => !/qa: bad frame/.test(e));
ok('0 page errors', real.length === 0, real.slice(0, 3).join(' | '));
await ctx.close();
await browser.close();
await srv.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
