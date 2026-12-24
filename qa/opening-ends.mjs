// Ways the opening can end: tap, turned phone, button off screen, Creator setup, drafts above, Hindi, cards seen only after it. node qa/opening-ends.mjs <url>. One after another: side by side they slow each other down and the times mean nothing.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2], b = await chromium.launch();
const at = (p, ms) => p.waitForFunction((t) => window.__t0 && performance.now() - window.__t0 > t, ms, { polling: 8 });
const quick = (r) => r.ended - r.acted < 400;
const CASES = {
  tap: [{ act: async (p) => (await at(p, 500), await p.mouse.click(200, 300)) }, quick],
  'tap late (1300)': [{ act: async (p) => (await at(p, 1300), await p.mouse.click(200, 300)) }, quick],
  turned: [{ act: async (p) => (await at(p, 500), await p.setViewportSize({ width: 844, height: 390 })) }, quick],
  'button off screen': [{ h: 90 }, () => true],
  'Creator setup': [{ set: { 'postique.dev.creator': '1', 'postique.side': 'creator' } }, () => true],
  'music off': [{ set: { 'postique.dev.music': '0' } }, (r) => r.ended - r.t0 < 2300],
  Hindi: [{ set: { 'postique.lang': 'hi' } }, (r) => r.ended - r.t0 < 2300],
};
let bad = 0;
for (const [name, [o, ok]] of Object.entries(CASES)) {
  const c = await b.newContext({ viewport: { width: 390, height: o.h ?? 844 }, serviceWorkers: 'block' });
  const p = await c.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.addInitScript((set) => {
    for (const k in set) localStorage.setItem(k, set[k]);
    if (!localStorage.getItem('pq.seen.v1')) localStorage.setItem('pq.seen.v1', '[]');
    window.__stray = 0;
    const t = setInterval(() => {
      const e = document.getElementById('opening');
      if (e?.querySelector('.op-one') && !window.__t0) window.__t0 = performance.now();
      if (e && localStorage.getItem('pq.seen.v1') !== '[]') window.__early = true;
      if (!e && window.__t0) (window.__ended = performance.now()), clearInterval(t);
    }, 4);
  }, o.set ?? {});
  await p.goto(url, { waitUntil: 'commit' });
  let acted = 0;
  if (o.act) (await o.act(p), (acted = await p.evaluate(() => performance.now())));
  await p.waitForFunction(() => window.__ended, null, { timeout: 12000 });
  await p.waitForTimeout(1800);
  const r = await p.evaluate(() => ({ t0: Math.round(window.__t0), ended: Math.round(window.__ended), early: !!window.__early, seen: JSON.parse(localStorage.getItem('pq.seen.v1')).length, left: document.getAnimations().filter((a) => !a.animationName).length, home: !!document.querySelector('.home:not([hidden])'), url: location.href.length }));
  r.acted = Math.round(acted);
  const pass = ok(r) && !r.early && r.home && !r.left && !errors.length;
  if (!pass) bad++;
  console.log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(r), [...new Set(errors)].slice(0, 2).join(' | ').slice(0, 200));
  await c.close();
}
await b.close();
process.exit(bad ? 1 : 0);
