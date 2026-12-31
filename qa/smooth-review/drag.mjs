// Third review, job 2. The template page under one finger, frame by frame: gaps between frames, time an empty slide is in view, slides painted while moving.
// URL=<built site> [CPU=4] [OPEN=ms between the tap on the card and the first touch] node qa/smooth-review/drag.mjs <case> <template id>...
// Cases: edge (slow drag back and forth over one slide edge, finger never lifted), end (quick flicks to the last slide), first (four swipes right after the page opens)
import { phone, touch } from './lib.mjs';
const { URL: U, CPU = 4, OPEN } = process.env; const [kind, ...ids] = process.argv.slice(2);
const init = () => {
  const P = (window.__paint = []);
  for (const n of ['drawImage', 'fillRect', 'fillText', 'fill']) { const f = CanvasRenderingContext2D.prototype[n]; CanvasRenderingContext2D.prototype[n] = function (...a) { const s = this.canvas.isConnected && this.canvas.closest?.('.tp-slide'); if (s) { const k = [...s.parentNode.children].indexOf(s), l = P.at(-1), t = performance.now(); if (l && l.k === k && t - l.t1 < 30) l.t1 = t; else P.push({ k, t0: t, t1: t }); } return f.apply(this, a); }; }
  window.__watch = () => { P.length = 0; const L = (window.__log = []); const f = (t) => { if (window.__log !== L) return; const el = document.querySelector('.tp-strip'); if (el) { const b = el.getBoundingClientRect(); L.push({ t, x: el.scrollLeft, blank: [...el.children].some((s) => { const r = s.getBoundingClientRect(); return (Math.min(r.right, b.right) - Math.max(r.left, b.left)) / Math.min(r.width, b.width) > 0.1 && !s.querySelector('canvas')?.width; }) && !document.querySelector('.tp-copy') }); } requestAnimationFrame(f); }; requestAnimationFrame(f); };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (const id of ids) {
  const { b, p, cdp, errs } = await phone({ url: U, cpu: +CPU, init }); p.setDefaultTimeout(20000);
  await p.waitForTimeout(2500); const c = p.locator(`[data-tid="${id}"]:visible`).first(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(2500);
  const r = await c.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + 60); await p.waitForSelector('.tp-strip'); await p.waitForTimeout(OPEN !== undefined ? +OPEN : kind === 'first' ? 0 : 5000);
  const y = 300, n = await p.locator('.tp-slide').count();
  await p.evaluate(() => __watch());
  if (kind === 'edge') { await touch(cdp, 'touchStart', [{ x: 330, y }]); let x = 330; const to = async (g, ms) => { const k = Math.round(ms / 16), d = (g - x) / k; for (let i = 0; i < k; i++) { x += d; await touch(cdp, 'touchMove', [{ x, y }]); await wait(12); } }; await to(120, 700); for (let i = 0; i < 5; i++) { await to(230, 500); await to(60, 700); } await touch(cdp, 'touchEnd'); }
  const flick = async (k, gap) => { await touch(cdp, 'touchStart', [{ x: 350, y }]); for (let i = 1; i <= k; i++) { await touch(cdp, 'touchMove', [{ x: 350 - (290 * i) / k, y }]); await wait(gap); } await touch(cdp, 'touchEnd'); };
  if (kind === 'end') for (let i = 0; i < n + 1; i++) { await flick(6, 10); await wait(120); }
  if (kind === 'first') for (let i = 0; i < 4; i++) { await flick(8, 16); await wait(500); }
  await p.waitForTimeout(1200);
  const s = await p.evaluate(() => { const L = __log, g = [], still = (i) => Math.abs(L[i].x - L[i - 1].x) < 0.5; let blank = 0; for (let i = 1; i < L.length; i++) { const d = L[i].t - L[i - 1].t; if (L[i - 1].blank) blank += d; g.push([d, still(i)]); } const at = L.at(-1); const G = g.map((q) => q[0]); return { frames: G.length, over50: G.filter((q) => q > 50).length, over100: G.filter((q) => q > 100).length, worst: Math.round(Math.max(...G)), blankMs: Math.round(blank), painted: __paint.length, paints: __paint.map((q) => q.k + 1 + ':' + Math.round(q.t1 - q.t0)).join(' '), endX: Math.round(at.x) }; });
  console.log(U.slice(-5), kind, OPEN ?? '', id, n, JSON.stringify(s), errs[0]?.split('\n')[0] ?? '');
  await b.close();
}
