// Third review, job 1. Five long scrolls down and up, then a minute at rest: does every card on screen move, is any slide empty, does what canvases hold stop growing?
// URL=<built site> [CPU=4] [REST=60] [Y=0: where it rests] node qa/smooth-review/long.mjs
import { phone } from './lib.mjs';
const { URL: U, CPU, REST = 60, Y = 0 } = process.env;
const init = () => {
  const all = (window.__all = new Set()); const of = Document.prototype.createElement;
  Document.prototype.createElement = function (n, ...a) { const e = of.call(this, n, ...a); if (String(n).toLowerCase() === 'canvas') all.add(new WeakRef(e)); return e; };
  window.__held = () => { let inPage = 0, off = 0, n = 0; for (const r of all) { const c = r.deref(); if (!c) { all.delete(r); continue; } const m = c.width * c.height * 4; if (m <= 0) continue; if (c.isConnected) inPage += m; else (off += m), n++; } return [Math.round(inPage / 1048576), Math.round(off / 1048576), n]; };
};
const { b, p, cdp, errs } = await phone({ url: U, cpu: +CPU || 0, init });
await p.waitForTimeout(3000);
const held = async (l) => { await cdp.send('HeapProfiler.collectGarbage'); const m = await p.evaluate(() => [__held(), Math.round(performance.memory.usedJSHeapSize / 1048576)]); console.log(U.slice(-5), l.padEnd(10), `canvases in the page ${m[0][0]} MB, outside ${m[0][1]} MB in ${m[0][2]}, script ${m[1]} MB`); };
await held('start');
for (let i = 1; i <= 5; i++) {
  await p.evaluate(async () => { const go = (to) => new Promise((done) => { const f = () => { const d = to - scrollY; if (Math.abs(d) < 2) return done(); const y = scrollY; scrollBy(0, Math.sign(d) * Math.min(Math.abs(d), 160)); if (scrollY === y) return done(); requestAnimationFrame(f); }; f(); }); for (const k of [0.35, 0.7, 1]) { await go((document.documentElement.scrollHeight - innerHeight) * k); await new Promise((r) => setTimeout(r, 1800)); } await go(0); });
  await held('scroll ' + i);
}
await p.evaluate((y) => scrollTo(0, y), +Y);
const r = await p.evaluate(async (ms) => {
  const s = new OffscreenCanvas(24, 30), g = s.getContext('2d', { willReadFrequently: true }), out = {}, t0 = performance.now(), mem = [];
  const cards = [...document.querySelectorAll('.grid .card')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 20 && r.bottom > 50; });
  while (performance.now() - t0 < ms) {
    for (const e of cards) { const c = e.querySelector('canvas:not(.ghost)'); if (!c.width) continue; g.clearRect(0, 0, 24, 30); g.drawImage(c, 0, 0, 24, 30); const d = g.getImageData(0, 0, 24, 30).data; let h = 7, hole = 0; for (let i = 0; i < d.length; i += 4) { h = (Math.imul(h, 31) + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) | 0; if (d[i + 3] < 200) hole++; } const now = performance.now(), o = (out[e.dataset.tid] ??= { n: 0, at: now, still: 0, hole: 0 }); if (!c.hasAttribute('data-blank')) o.hole = Math.max(o.hole, hole / 720); if (h !== o.last) (o.last = h), o.n++, (o.at = now); o.still = Math.max(o.still, now - o.at); }
    if (!mem.length || performance.now() - t0 > mem.length * 10000) mem.push(__held().slice(0, 2).join('+'));
    await new Promise((r) => setTimeout(r, 80));
  }
  return [mem.join(' '), ...Object.entries(out).map(([i, o]) => `${i} ${o.n} pictures, longest still ${(o.still / 1000).toFixed(1)} s, hole ${Math.round(o.hole * 100)}%`)];
}, +REST * 1000);
console.log('   ' + r.join('\n   ')); await held('after rest'); console.log('   errors', errs.length, (errs[0] || '').split('\n')[0]); await b.close();
