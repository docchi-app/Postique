// Third review, job 1. Does one card make all the self-sliding cards stand still for good? Each case: pictures shown per card, the longest it stood still.
// URL=<built site> [Y=scroll] [CPU=4] [SECS=30] [FAIL=photo name] [LANG2=hi] node qa/smooth-review/stall.mjs <case>...   Cases: plain throw failphoto slowphoto zero hidden half reduce off resize finger
import { phone, touch } from './lib.mjs';
const { URL: U, Y = 0, CPU, SECS = 30, W, H, WORD = 'ate', FAIL = 'chai-hand', LANG2 } = process.env;
for (const kind of process.argv.slice(2)) {
  const slow = [];
  const x = await phone({ url: U, cpu: +CPU || 0, w: +W || 0, h: +H || 0, reduce: kind === 'reduce', lang: LANG2,
    init: `(${([kind, word]) => {
      if (kind === 'off') localStorage.setItem('postique.dev.page', '0');
      if (kind === 'throw') { const f = CanvasRenderingContext2D.prototype.fillText; window.__threw = 0; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { if (new RegExp(word, 'i').test(s) && performance.now() > (window.__from ?? 1e12)) { __threw++; throw new Error('test: draw fails'); } return f.call(this, s, ...a); }; }
    }})(${JSON.stringify([kind, WORD])})`,
    route: async (p) => { if (/photo/.test(kind)) await p.route('**/samples/thumb/**', (r) => { if (!new RegExp(FAIL).test(r.request().url())) return r.continue(); slow.push(1); return kind === 'failphoto' ? r.abort() : void setTimeout(() => r.continue().catch(() => {}), 9000); }); } });
  const { p, cdp, b, errs } = x;
  await p.waitForTimeout(kind === 'throw' ? 300 : 2500);
  if (kind === 'throw') await p.evaluate(() => (window.__from = performance.now() + 2500));
  await p.evaluate((y) => scrollTo(0, y), +Y); await p.waitForTimeout(600);
  if (kind === 'zero') await p.addStyleTag({ content: '.grid .card:nth-of-type(2) .live{width:0!important;height:0!important;aspect-ratio:auto!important;overflow:visible}.grid .card:nth-of-type(2) canvas{width:0!important;height:0!important}' });
  if (kind === 'hidden') await p.addStyleTag({ content: '.grid .card:nth-of-type(2){visibility:hidden}.grid .card:nth-of-type(3) .live{display:none}' });
  if (kind === 'half') await p.evaluate(() => { const c = [...document.querySelectorAll('.grid .card canvas:not(.ghost)')].map((e) => e.getBoundingClientRect()).filter((r) => r.bottom > 40).sort((a, b) => a.bottom - b.bottom)[0]; scrollBy(0, c.bottom - 1); });
  if (kind === 'resize') await p.evaluate(() => { const c = document.querySelectorAll('.grid .card .live')[1]; let k = 0; setInterval(() => (c.style.width = k++ % 2 ? '100%' : '96%'), 1200); });
  if (kind === 'finger') { await touch(cdp, 'touchStart', [{ x: 3, y: 500 }]); await p.waitForTimeout(4000); await touch(cdp, 'touchEnd'); }
  const r = await p.evaluate(async (ms) => {
    const s = new OffscreenCanvas(24, 30), g = s.getContext('2d', { willReadFrequently: true });
    const read = (c) => { g.clearRect(0, 0, 24, 30); g.drawImage(c, 0, 0, 24, 30); const d = g.getImageData(0, 0, 24, 30).data; let h = 7, hole = 0; for (let i = 0; i < d.length; i += 4) { h = (Math.imul(h, 31) + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) | 0; if (d[i + 3] < 200) hole++; } return [h, hole / 720]; };
    const out = new Map(), t0 = performance.now(), cards = [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 20 && r.bottom > 50 && r.left < innerWidth - 20 && r.right > 20; });
    const seen = (c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
    while (performance.now() - t0 < ms) {
      for (const e of cards) { const c = e.querySelector('canvas:not(.ghost)'); if (!c?.width || !seen(c)) continue; const o = out.get(e) ?? out.set(e, { set: new Set(), n: 0, still: 0, at: performance.now(), hole: 0 }).get(e); const [h, hole] = read(c); if (e.querySelector('.live.ready') && !c.hasAttribute('data-blank')) o.hole = Math.max(o.hole, hole); const now = performance.now(); if (h !== o.last) { o.set.add(h); o.n++; o.last = h; o.at = now; } o.still = Math.max(o.still, now - o.at); }
      await new Promise((r) => setTimeout(r, 70));
    }
    return cards.map((e) => { const o = out.get(e); return `${e.dataset.tid}${e.querySelector('canvas:not(.ghost)')?.hasAttribute('data-blank') ? '(picture)' : ''} ${o ? `${o.n}/${(o.still / 1000).toFixed(1)}s${o.hole > 0.01 ? ' HOLE ' + Math.round(o.hole * 100) + '%' : ''}` : 'not on screen'}`; }).concat(window.__threw !== undefined ? ['threw ' + __threw] : []);
  }, +SECS * 1000);
  console.log(`${U.slice(-5)} ${kind} Y=${Y}${CPU ? ' cpu' + CPU : ''}${slow.length ? ' photos held/failed ' + slow.length : ''}\n   ${r.join('\n   ')}\n   errors ${errs.length} ${(errs[0] || '').split('\n')[0]}`);
  await b.close();
}
