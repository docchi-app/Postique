// Ways the opening can end: tap, turned phone, button off screen, Creator setup, drafts above, Hindi, cards seen only after it. node qa/opening-ends.mjs <url>. One after another: side by side they slow each other down and the times mean nothing.
import { createRequire } from 'node:module';
import { seed } from './drafts-lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2], b = await chromium.launch();
const at = (p, ms) => p.waitForFunction((t) => window.__t0 && performance.now() - window.__t0 > t, ms, { polling: 8 });
const quick = (r) => r.ended - r.acted < 400;
// Android's Back, through the website's stand-in for the plugin (the same handler as in the app).
const back = (p) => p.evaluate(() => window.__capApp.backButton());
const CASES = {
  'Back': [{ act: async (p) => (await at(p, 500), await back(p)) }, (r) => quick(r) && r.min === 0],
  'Back late (1300)': [{ act: async (p) => (await at(p, 1300), await back(p)) }, (r) => quick(r) && r.min === 0],
  'Back twice': [{ act: async (p) => (await at(p, 500), await back(p), await back(p)) }, (r) => quick(r) && r.min === 1],
  'Back after it': [{ act: async (p) => (await p.waitForFunction(() => window.__ended), await back(p)) }, (r) => r.min === 1],
  'Back, drafts never answer': [{ act: async (p) => (await at(p, 300), await back(p)), noDb: true, set: { 'pq.seen.v1': '[]' } }, (r) => r.ended - r.acted < 1300 && r.min === 0],
  'draft row above': [{ draft: true, set: { 'pq.nodrafts.v1': '0' } }, (r) => r.ended - r.t0 > 1500 && r.ended - r.t0 < 2300 && r.row && r.note === '0'],
  'draft row above, wrong note': [{ draft: true, set: { 'pq.nodrafts.v1': '1' } }, (r) => r.ended - r.t0 < 2300 && r.row && r.note === '0'],
  'first start': [{ first: true }, (r) => r.ended - r.t0 < 2300 && r.note === '1'],
  tap: [{ act: async (p) => (await at(p, 500), await p.mouse.click(200, 300)) }, quick],
  'tap late (1300)': [{ act: async (p) => (await at(p, 1300), await p.mouse.click(200, 300)) }, quick],
  turned: [{ act: async (p) => (await at(p, 500), await p.setViewportSize({ width: 844, height: 390 })) }, quick],
  'button off screen': [{ h: 90 }, () => true],
  'Creator setup': [{ set: { 'postique.dev.creator': '1', 'postique.side': 'creator' } }, () => true],
  'music off': [{ set: { 'postique.dev.music': '0' } }, (r) => r.ended - r.t0 < 2300],
  Hindi: [{ set: { 'postique.lang': 'hi' } }, (r) => r.ended - r.t0 < 2300],
};
let bad = 0;
for (const [name, [o, ok]] of Object.entries(CASES).filter(([k]) => k.includes(process.argv[3] ?? ''))) {
  const c = await b.newContext({ viewport: { width: 390, height: o.h ?? 844 }, serviceWorkers: 'block' });
  const p = await c.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (o.draft) {
    await p.goto(url);
    await p.waitForSelector('.home');
    await seed(p, [{ id: 'd1' }]);
    await p.goto('about:blank');
  }
  await p.addInitScript(({ set, first, noDb }) => {
    if (noDb) indexedDB.open = () => ({ addEventListener() {} });
    for (const k in set) localStorage.setItem(k, set[k]);
    if (!first && !localStorage.getItem('pq.seen.v1')) localStorage.setItem('pq.seen.v1', '[]');
    window.__stray = 0;
    // An observer, not the timer below: Home's first render holds timers back for over a second, and the start was then seen that much too late.
    const mo = new MutationObserver(() => document.querySelector('#opening .op-one') && ((window.__t0 = performance.now()), mo.disconnect()));
    mo.observe(document, { childList: true, subtree: true });
    const t = setInterval(() => {
      const e = document.getElementById('opening');
      if (!first && e && localStorage.getItem('pq.seen.v1') !== '[]') window.__early = true;
      if (!e && window.__t0) (window.__ended = performance.now()), clearInterval(t);
    }, 4);
  }, { set: o.set ?? {}, first: o.first, noDb: o.noDb });
  await p.goto(url, { waitUntil: 'commit' });
  let acted = 0;
  if (o.act) (await o.act(p), (acted = await p.evaluate(() => performance.now())));
  await p.waitForFunction(() => window.__ended, null, { timeout: 12000 });
  await p.waitForTimeout(1800);
  const r = await p.evaluate(() => ({ t0: Math.round(window.__t0), ended: Math.round(window.__ended), early: !!window.__early, seen: JSON.parse(localStorage.getItem('pq.seen.v1') ?? '[]').length, min: window.__capApp.minimized, row: !!document.querySelector('.home [data-draft]'), note: localStorage.getItem('pq.nodrafts.v1'), left: document.getAnimations().filter((a) => !a.animationName).length, home: !!document.querySelector('.home:not([hidden])'), url: location.href.length }));
  r.acted = Math.round(acted);
  const pass = ok(r) && !r.early && r.home && !r.left && !errors.length;
  if (!pass) bad++;
  console.log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(r), [...new Set(errors)].slice(0, 2).join(' | ').slice(0, 200));
  await c.close();
}
await b.close();
process.exit(bad ? 1 : 0);
