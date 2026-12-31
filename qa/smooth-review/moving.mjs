// Job 3. Cards first painted while the page moves (target 0), and the pixels all canvases hold after Home was scrolled down and up. URL=<built site> node qa/smooth-review/moving.mjs
import { phone, touch } from './lib.mjs';
const { b, p, cdp, errs } = await phone({ url: process.env.URL, cpu: 4, init: () => {
  const all = (window.__all = []), mk = document.createElement.bind(document); document.createElement = (n, o) => { const e = mk(n, o); if (n === 'canvas') all.push(new WeakRef(e)); return e; };
  let at = -1e9; window.__first = []; for (const n of ['scroll', 'touchmove', 'touchstart']) addEventListener(n, () => (at = performance.now()), { passive: true, capture: true });
  const seen = new WeakSet(), d = CanvasRenderingContext2D.prototype, tr = d.drawImage;
  d.drawImage = function (...a) { const c = this.canvas; if (c.isConnected && !seen.has(c) && c.closest('.card')) { seen.add(c); __first.push(performance.now() - at < 100 ? 1 : 0); } return tr.apply(this, a); };
} });
await p.waitForTimeout(5000); await p.evaluate(() => (__first.length = 0));
const held = () => p.evaluate(() => Math.round(__all.map((r) => r.deref()).filter(Boolean).reduce((s, c) => s + c.width * c.height * 4, 0) / 1048576));
const start = await held();
for (const d of [-600, 600]) for (let i = 0; i < 14; i++) { const y = d < 0 ? 850 : 150; await touch(cdp, 'touchStart', [{ x: 206, y }]); for (let k = 1; k <= 8; k++) { await touch(cdp, 'touchMove', [{ x: 206, y: y + (d * k) / 8 }]); await p.waitForTimeout(16); } await touch(cdp, 'touchEnd'); await p.waitForTimeout(700); }
await p.waitForTimeout(3000); await cdp.send('HeapProfiler.collectGarbage'); const heap = await cdp.send('Runtime.getHeapUsage');
const f = await p.evaluate(() => [__first.length, __first.filter(Boolean).length]);
console.log(`first paints ${f[0]}, while moving ${f[1]}; canvas MB ${start} -> ${await held()}; heap MB ${Math.round(heap.usedSize / 1048576)}; errors ${errs.length}`); await b.close();
