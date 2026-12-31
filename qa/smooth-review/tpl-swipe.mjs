// Second review, job 1. The template page under fast fingers. URL=<built site> [CPU=4] [W=412 H=915] [OUT=dir] node qa/smooth-review/tpl-swipe.mjs <case> <template id>...
// Cases: end (fast flicks to the last slide and back), use (flick, then Use at once), early (flick while the page opens), back (Back in the middle of a flick, then open again)
import { mkdirSync, writeFileSync } from 'node:fs';
import { phone, touch } from './lib.mjs';
const { URL: U, CPU, OUT, W = 412, H = 915 } = process.env; const [kind, ...ids] = process.argv.slice(2); if (OUT) mkdirSync(OUT, { recursive: true });
const init = () => {
  const P = (window.__paint = []); let moved = -1e9; window.__moved = () => moved;
  addEventListener('scroll', (e) => e.target.classList?.contains('tp-strip') && (moved = performance.now()), { capture: true, passive: true });
  for (const n of ['drawImage', 'fillRect', 'fillText', 'fill']) { const f = CanvasRenderingContext2D.prototype[n]; CanvasRenderingContext2D.prototype[n] = function (...a) { const s = this.canvas.isConnected && this.canvas.closest?.('.tp-slide'); if (s) { const k = [...s.parentNode.children].indexOf(s), l = P.at(-1), t = performance.now(); if (l && l.k === k && t - l.t1 < 30) l.t1 = t; else P.push({ k, t0: t, t1: t, since: Math.round(t - moved) }); } return f.apply(this, a); }; }
  // Every frame: which slides show at least a fifth, which of those hold no pixels, the number and the label.
  window.__watch = () => { const L = (window.__log = []); const f = () => { if (window.__log !== L) return; const el = document.querySelector('.tp-strip'); if (el) { const b = el.getBoundingClientRect(); const see = [...el.children].map((s, i) => { const r = s.getBoundingClientRect(); return [i, (Math.min(r.right, b.right) - Math.max(r.left, b.left)) / Math.min(r.width, b.width), !s.querySelector('canvas')?.width]; }).filter((x) => x[1] > 0.2); L.push({ t: performance.now(), x: el.scrollLeft, see: see.map((x) => x[0]), blank: see.filter((x) => x[2]).map((x) => x[0]), n: document.querySelector('.tp-count')?.textContent, l: el.getAttribute('aria-label'), copy: !!document.querySelector('.tp-copy') }); } requestAnimationFrame(f); }; requestAnimationFrame(f); };
};
const sum = (p) => p.evaluate(() => { const L = __log; let run = 0, long = 0, tot = 0; for (let i = 1; i < L.length; i++) { const d = L[i].t - L[i - 1].t; if (L[i - 1].blank.length) (run += d), (tot += d), (long = Math.max(long, run)); else run = 0; } let still = L.length - 1; while (still && L[still - 1].x === L.at(-1).x) still--; let full = L.length - 1; while (full && !L[full - 1].blank.length) full--;
  const wrong = L.filter((f) => f.n && f.l && !f.l.includes(' ' + f.n.split('/')[0].trim() + ' ')).length, e = L.at(-1), gaps = L.slice(1).map((f, i) => f.t - L[i].t);
  return { blankMs: Math.round(tot), longest: Math.round(long), blankAfterStop: Math.round(Math.max(0, L[full].t - L[still].t)), over50: gaps.filter((g) => g > 50).length, worst: Math.round(Math.max(0, ...gaps)), numberAndLabelDiffer: wrong, end: `${e?.n} | ${e?.l} | sees ${e?.see} blank ${e?.blank}`, held: [...document.querySelectorAll('.tp-slide canvas')].map((c, i) => (c.width ? i + 1 : 0)).filter(Boolean).join(), painted: __paint.length, paintedAfterStop: __paint.map((x) => `${x.k + 1}@${Math.round(x.t0 - L[still].t)}+${Math.round(x.t1 - x.t0)}`).join(' '), whileMoving: __paint.filter((x) => x.since < 60).length }; });
const box = (p) => p.evaluate(() => { const r = document.querySelector('.tp-strip').getBoundingClientRect(); return { y: r.top + Math.min(r.height, innerHeight - r.top - 90) / 2, w: innerWidth }; });
const flick = async (cdp, y, w, dir = 1, moves = 5, gap = 8) => { const x0 = dir > 0 ? w - 40 : 40, d = dir * (w - 90); await touch(cdp, 'touchStart', [{ x: x0, y }]); for (let k = 1; k <= moves; k++) { await touch(cdp, 'touchMove', [{ x: x0 - (d * k) / moves, y }]); if (gap) await new Promise((r) => setTimeout(r, gap)); } await touch(cdp, 'touchEnd'); };
const film = async (p, cdp, name, n, gap, act) => { const shots = []; const on = (e) => { shots.push(e.data); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); }; cdp.on('Page.screencastFrame', on); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 206 }); await act(); await p.waitForTimeout(n * gap); await cdp.send('Page.stopScreencast'); cdp.off('Page.screencastFrame', on); return shots; };
const sheet = async (p, name, shots) => { if (!OUT || !shots.length) return; const q = await p.context().browser().newPage({ viewport: { width: 1270, height: 940 } }); const k = Math.max(1, Math.ceil(shots.length / 16)); await q.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:3px;background:#777">' + shots.filter((_, i) => i % k === 0).map((s) => `<img width=154 src="data:image/jpeg;base64,${s}">`).join('')); await q.waitForTimeout(200); writeFileSync(`${OUT}/${name}.png`, await q.screenshot({ fullPage: true })); await q.close(); };
for (const id of ids) {
  const { b, p, cdp, errs } = await phone({ url: U, cpu: +CPU || 0, w: +W, h: +H, dpr: 2.625, init }); p.setDefaultTimeout(15000);
  const go = async (wait) => { const c = p.locator(`[data-tid="${id}"]:visible`).first(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const r = await c.boundingBox(); await p.evaluate(() => __watch()); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForSelector('.tp-strip', { timeout: 8000 }); await p.waitForTimeout(wait); };
  const pages = () => p.locator('.tp-slide').count();
  await p.waitForTimeout(1500);
  if (kind === 'end') {
    // PACE: ms between two flicks. A finger that has reached the last slide stops. HOLD: the last finger stays down this long.
    const PACE = +(process.env.PACE || 40), HOLD = +process.env.HOLD || 0, at = () => p.evaluate(() => { const e = document.querySelector('.tp-strip'); return [e.scrollLeft < 4, e.scrollLeft > e.scrollWidth - e.clientWidth - 4]; });
    await go(3500); const n = await pages(), g = await box(p);
    for (const dir of [1, -1]) { await p.evaluate(() => (__paint.length = 0, __watch())); let k = 0; for (; k < n && !(await at())[dir > 0 ? 1 : 0]; k++) { await flick(cdp, g.y, g.w, dir); await p.waitForTimeout(PACE); }
      if (HOLD) { await touch(cdp, 'touchStart', [{ x: 200, y: g.y }]); await p.waitForTimeout(HOLD); await touch(cdp, 'touchEnd'); }
      await p.waitForTimeout(1300); console.log(id, `${n} slides, ${k} flicks`, dir > 0 ? 'to the end  ' : 'to the start', JSON.stringify(await sum(p))); }
  }
  if (kind === 'early') { await go(0); const g = await box(p); await flick(cdp, g.y, g.w); await flick(cdp, g.y, g.w); await p.waitForTimeout(3500); console.log(id, await pages(), 'while opening', JSON.stringify(await sum(p)), 'copy left', await p.locator('.tp-copy').count()); if (OUT) await p.screenshot({ path: `${OUT}/early-${id}.png`, scale: 'css' }); }
  if (kind === 'use') {
    await go(2500); const g = await box(p), u = await p.locator('.tp-use').boundingBox(); let at = '';
    const shots = await film(p, cdp, id, 25, 60, async () => { await flick(cdp, g.y, g.w); await flick(cdp, g.y, g.w); at = await p.evaluate(() => { const e = document.querySelector('.tp-strip'); addEventListener('click', () => (window.__use = [document.querySelector('.tp-count')?.textContent, e.getAttribute('aria-label'), Math.round(e.scrollLeft), [...e.querySelectorAll('canvas')].map((c, i) => (c.width ? i + 1 : 0)).filter(Boolean).join()]), { capture: true, once: true }); return document.querySelector('.tp-count')?.textContent; }); await p.touchscreen.tap(u.x + u.width / 2, u.y + u.height / 2); });
    const s = await p.evaluate(() => ({ use: window.__use, off: [...document.querySelectorAll('.tp-slide canvas')].map((c, i) => (c.hasAttribute('data-off') ? i + 1 : 0)).filter(Boolean).join(), offValue: document.querySelector('.tp-slide canvas[data-off]')?.dataset.off, editor: !!document.querySelector('.editor.v2') })); console.log(id, 'use at once; number before the tap', at, JSON.stringify(s)); await sheet(p, `use-${id}`, shots);
  }
  if (kind === 'back') {
    await go(2500); const g = await box(p); const x0 = g.w - 40; await touch(cdp, 'touchStart', [{ x: x0, y: g.y }]); for (let k = 1; k <= 4; k++) await touch(cdp, 'touchMove', [{ x: x0 - k * 40, y: g.y }]);
    await p.goBack(); await p.waitForTimeout(100); await touch(cdp, 'touchEnd').catch(() => {}); await p.waitForTimeout(2500);
    const home = await p.evaluate(() => ({ page: document.querySelectorAll('.tp').length, scroll: scrollY })); await go(3000); const a = await sum(p); await flick(cdp, g.y, g.w); await p.waitForTimeout(1500); const s = await sum(p); console.log(id, 'back mid-swipe', JSON.stringify(home), 'open again:', a.end, 'held', a.held, '; a flick later:', s.end, 'held', s.held); await p.goBack(); await p.waitForTimeout(3000);
    const { cardsState, say } = await import('./lib.mjs'); console.log('   Home after:', say(await cardsState(p, 6000)));
  }
  if (errs.length) console.log('   errors', errs.length, errs[0]); await b.close();
}
