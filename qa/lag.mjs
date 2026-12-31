/* One-minute lag check: opening, Home flicks, template page. URL=<built site> THROTTLE=4 [PROF=1] [TPL=id,id] node qa/lag.mjs (nothing else running) */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const URL0 = process.env.URL, T = Number(process.env.THROTTLE || 4), PROF = process.env.PROF;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.addInitScript(() => {
  const f = (window.__f = []); let l = 0;
  const k = (t) => { if (l) f.push([l, t - l]); l = t; requestAnimationFrame(k); }; requestAnimationFrame(k);
  window.__lt = []; new PerformanceObserver((x) => x.getEntries().forEach((e) => window.__lt.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true });
});
const c = await ctx.newCDPSession(p);
await c.send('Emulation.setCPUThrottlingRate', { rate: T });
await p.goto(URL0); await p.waitForSelector('[data-tid]'); await p.waitForTimeout(6000);
const now = () => p.evaluate(() => performance.now());
const rep = async (name, a, z) => {
  const r = await p.evaluate(([a, z]) => {
    const g = __f.filter((x) => x[0] >= a && x[0] < z).map((x) => x[1]).sort((x, y) => x - y);
    const q = (k) => Math.round(g[Math.min(g.length - 1, Math.floor(g.length * k))]);
    const d = (window.__draws || []).filter((x) => x[0] >= a && x[0] < z);
    const by = {}; for (const x of d) { const k = x[3] + '/' + x[4]; (by[k] ??= [0, 0, 0]); by[k][0]++; by[k][1] += x[1]; by[k][2] = Math.max(by[k][2], x[1]); }
    for (const k in by) by[k] = by[k].map((v) => Math.round(v));
    const top = d.sort((x, y) => y[1] - x[1]).slice(0, 8).map((x) => `${x[2]}:${x[3]}/${x[4]}:${Math.round(x[1])}`);
    return { frames: g.length, p50: q(0.5), p95: q(0.95), max: Math.round(g.at(-1)), over50: g.filter((x) => x > 50).length, over100: g.filter((x) => x > 100).length, longtaskMs: Math.round(__lt.filter((x) => x[0] >= a && x[0] < z).reduce((s, x) => s + x[1], 0)), ms: Math.round(z - a), draws_n_total_max: by, top };
  }, [a, z]);
  console.log(name, JSON.stringify(r));
};
const touch = async (x0, y0, dx, dy, steps = 13) => {
  let ts = Date.now() / 1000; const at = (k) => [{ x: x0 + dx * k, y: y0 + dy * k }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0), timestamp: ts });
  for (let i = 1; i <= steps; i++) { ts += 0.016; await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / steps), timestamp: ts }); await p.waitForTimeout(16); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: ts + 0.001 });
};
const swipe = (dist) => touch(206, dist < 0 ? 850 : 100, 0, dist);
const Y = () => p.evaluate(() => Math.round(scrollY));
let t0 = await now(); await rep('start', 0, t0);
await p.waitForTimeout(3000); let t1 = await now(); await rep('rest', t0, t1);
if (PROF) { await c.send('Profiler.enable'); await c.send('Profiler.start'); }
const pass = async (n, d, k = 4) => { const a = await now(); for (let i = 0; i < k; i++) { await swipe(d); await p.waitForTimeout(500); } await rep(n + ' y=' + (await Y()), a, await now()); };
await pass('down 1st', -700);
if (PROF) {
  const { profile } = await c.send('Profiler.stop'); const self = {}, nodes = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map();
  profile.nodes.forEach((n) => (n.children || []).forEach((k) => par.set(k, n.id)));
  const tot = {}; profile.samples.forEach((id, i) => { const dt = (profile.timeDeltas[i] || 0) / 1000; const nm = (n) => n.callFrame.functionName || '(anon)' + n.callFrame.lineNumber; self[nm(nodes.get(id))] = (self[nm(nodes.get(id))] || 0) + dt; const seen = new Set(); for (let x = id; x; x = par.get(x)) { const k = nm(nodes.get(x)); if (!seen.has(k)) seen.add(k), (tot[k] = (tot[k] || 0) + dt); } });
  const pr = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 28).map(([k, v]) => k + ' ' + Math.round(v)).join(' | ');
  console.log('SELF', pr(self)); console.log('TOTAL', pr(tot));
}
await pass('up', 700); await pass('down 2nd', -700);
await p.waitForTimeout(300); t0 = await now(); await p.waitForTimeout(3000); await rep('rest after', t0, await now());

// The template page: open a carousel, swipe its slides, scroll the page, go back.
for (const id of (process.env.TPL || 'w5-album,d-till-the-lights').split(',')) {
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700);
  const card = p.locator(`[data-tid="${id}"]`).first(); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  let a = await now(); await card.tap(); await p.waitForTimeout(1500); await rep(id + ' open', a, await now());
  const box = await p.locator('.tp-strip').boundingBox();
  a = await now(); for (let i = 0; i < 4; i++) { await touch(330, box.y + 200, -250, 0, 9); await p.waitForTimeout(600); }
  await rep(id + ' swipe on, at ' + (await p.locator('.tp-count').innerText()), a, await now());
  a = await now(); for (let i = 0; i < 4; i++) { await touch(80, box.y + 200, 250, 0, 9); await p.waitForTimeout(600); } await rep(id + ' swipe back', a, await now());
  a = await now(); for (let i = 0; i < 2; i++) { await swipe(-500); await p.waitForTimeout(500); } await rep(id + ' page scroll y=' + (await Y()), a, await now());
  a = await now(); await p.locator('.tp-back').tap(); await p.waitForTimeout(1200); await rep(id + ' back', a, await now());
}
console.log('errors', errs.length, errs[0] || ''); await b.close();
