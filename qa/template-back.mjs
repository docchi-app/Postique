#!/usr/bin/env node
/*
 * Template page: the way in and out (docs/team/features/template-page.md section 4), real touch.
 *   URL=http://localhost:5199/ W=360 node qa/template-back.mjs      (dev server with the page on)
 */
import { launch, makeChecker, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const W = +(process.env.W || 360);
const L = await launch({ w: W, h: W < 400 ? 800 : 915 });
const { page } = L;
const pause = (ms = 500) => page.waitForTimeout(ms);
const use = () => page.getByRole('button', { name: 'Use this template' });
const state = () =>
  page.evaluate(() => {
    const vis = (q) => [...document.querySelectorAll(q)].some((e) => e.offsetParent || e.getClientRects().length);
    const screen = vis('.editor.v2') ? 'editor' : [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Use this template' && b.getClientRects().length) ? 'page' : vis('.home') ? 'home' : 'other';
    return { n: history.length, st: history.state, screen, y: Math.round(scrollY), url: location.href };
  });
const is = async (what, screen, tpls, n, y) => {
  const s = await state();
  const got = s.st?.tpls ?? [];
  check(`${what}: ${screen}, path ${tpls.length}`, s.screen === screen && got.join() === tpls.join() && (n === undefined || s.n === n) && (y === undefined || Math.abs(s.y - y) <= 2), JSON.stringify({ screen: s.screen, got, n: s.n, y: s.y, want: { n, y } }));
};
const card = () => page.locator('.card:visible'); // Home's cards have data-tid, the page's related ones data-rid
/** Taps the k-th card on screen and returns its id. */
const open = async (k, twice) => {
  const c = card().nth(k);
  await c.scrollIntoViewIfNeeded();
  const id = (await c.getAttribute('data-tid')) ?? (await c.getAttribute('data-rid'));
  const b = await c.boundingBox();
  const [x, y] = [b.x + b.width / 2, b.y + Math.min(b.height / 2, 60)];
  const y0 = (await state()).y;
  await page.touchscreen.tap(x, y);
  if (twice) await page.touchscreen.tap(x, y);
  await pause(600);
  return { id, y0 };
};
const arrow = async (twice) => {
  const b = await page.getByRole('button', { name: 'Back', exact: true }).first().boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  if (twice) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await pause(700);
};
const back = async () => (await page.goBack(), await pause(700));
const nativeBack = async () => (await page.evaluate(() => window.__capApp.backButton()), await pause(700));
const scrollTo = async (y) => (await page.evaluate((v) => scrollTo(0, v), y), await pause(200), (await state()).y);

await page.goto('about:blank');
await page.goto(URL_);
await card().first().waitFor();
await pause(1500);
const n0 = (await state()).n;

// Home -> page -> related -> related -> Back three times.
await scrollTo(500);
const a = await open(3);
await is('card tap', 'page', [a.id], n0 + 1, 0);
const ya = await scrollTo(120);
const b = await open(0);
await is('related', 'page', [a.id, b.id], n0 + 2, 0);
const yb = await scrollTo(90);
const c = await open(0);
await is('related again', 'page', [a.id, b.id, c.id], n0 + 3);
await arrow();
await is('arrow', 'page', [a.id, b.id], n0 + 3);
check('page 2 keeps the scroll it left (tap may have scrolled it)', Math.abs((await state()).y - c.y0) <= 2 || Math.abs((await state()).y - yb) <= 2);
await back();
await is('browser Back', 'page', [a.id], n0 + 3);
await nativeBack();
await is('Android Back', 'home', [], n0 + 3, a.y0);
await page.goForward();
await pause(700);
await is('Forward', 'page', [a.id], n0 + 3);
await back();
await is('Back after Forward', 'home', [], undefined, a.y0);
void ya;

// Double taps.
const d = await open(3, true);
await is('double tap on a card', 'page', [d.id]);
const e = await open(0, true);
await is('double tap on a related card', 'page', [d.id, e.id]);
await arrow(true);
await is('double tap on the arrow', 'page', [d.id]);
check('still on the site', (await state()).url.startsWith(URL_.replace(/\/$/, '')));

// See all.
await open(0);
await page.getByRole('button', { name: 'See all templates' }).tap();
await pause(700);
await is('See all', 'home', [], undefined, d.y0);

// Use -> editor -> Back -> the page.
const f = await open(2);
const y1 = await scrollTo(100);
const nPage = (await state()).n;
const ub = await use().boundingBox();
await page.touchscreen.tap(ub.x + ub.width / 2, ub.y + ub.height / 2);
await page.touchscreen.tap(ub.x + ub.width / 2, ub.y + ub.height / 2);
await page.locator('.editor.v2 .a-sheet').waitFor();
await pause(1200);
await is('Use (double tap)', 'editor', [f.id], nPage + 1);
check('one editor entry', (await state()).st?.editor === f.id);
const out = async (press) => {
  for (let i = 0; i < 4 && (await state()).screen === 'editor'; i++) await press();
};
await out(back);
await is('Back from the editor', 'page', [f.id], nPage + 1, y1);
check('Home is not mounted under the page after the editor', (await page.locator('.home').count()) === 0);

// Refresh on the editor over a page, on page 1 and page 3.
const reload = async (what) => {
  await page.reload();
  await card().first().waitFor();
  await pause(1500);
  await is(what, 'home', []);
  check(what + ': no entry state left', !(await state()).st);
};
await use().tap();
await page.locator('.editor.v2 .a-sheet').waitFor();
await pause(800);
await reload('refresh in the editor over a page');
await open(1);
await reload('refresh on page 1');
await open(1);
await open(0);
await open(0);
await reload('refresh on page 3');

check("no page errors", L.errors.length === 0, L.errors.join(" | ").slice(0, 200));
await L.close();
console.log(`template-back ${W}: ${st.n - st.bad} passed, ${st.bad} failed`);
process.exit(st.bad ? 1 : 0);
