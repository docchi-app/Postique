// Job 1. Every rest picture of every Home card on the branch must exist on main, pixel for pixel (reduced motion: every design settles); and
// ready-made picture against the canvas that replaces it. A=<main> B=<branch> OUT=dir W= H= SIDE=personal|creator node qa/smooth-review/rest.mjs
import fs from 'node:fs';
import { phone } from './lib.mjs';
const { A, B, OUT = 'out', W = 390, H = 844, SIDE = 'personal', DWELL = 6500, FAST = 3 } = process.env;
fs.mkdirSync(OUT, { recursive: true });
const init = `(${(k) => {
  Math.random = () => 0.5;
  // The clock of the animations runs FAST times as fast, so every slide is seen in a short stay.
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  performance.now = () => now() * k;
  window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
  const thumb = (c) => { const g = new OffscreenCanvas(16, 20).getContext('2d'); g.drawImage(c, 0, 0, 16, 20); return [...g.getImageData(0, 0, 16, 20).data]; };
  window.__thumbs = (id) => [...(__got[id]?.rest ?? [])].map(([h, c]) => [h, thumb(c)]);
  window.__got = {}; // id -> { first: {canvas,poster}, rest: Map hash -> canvas }
  const hash = (c) => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let x = 7; const u = new Uint32Array(d.buffer); for (let i = 0; i < u.length; i++) x = (Math.imul(x, 31) + u[i]) | 0; return x; };
  const copy = (s, w, h) => { const o = new OffscreenCanvas(w, h); const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, w, h); return o; };
  const last = new Map();
  setInterval(() => {
    for (const e of document.querySelectorAll('.grid .card')) {
      const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      const c = e.querySelector('canvas:not(.ghost)'), live = e.querySelector('.live'); if (!c || !c.width || !live.classList.contains('ready')) continue;
      const id = e.dataset.tid, g = (__got[id] ??= { rest: new Map() }), k = copy(c, c.width, c.height), h = hash(k);
      const im = e.querySelector('img.poster');
      if (!g.first) g.first = { c: k, p: im && im.naturalWidth ? copy(im, c.width, c.height) : null };
      if (last.get(id) === h && !g.rest.has(h)) g.rest.set(h, k);
      last.set(id, h);
    }
  }, 120);
}})(${+FAST})`;
async function walk(url) {
  const x = await phone({ url, w: +W, h: +H, dpr: 3, reduce: true, side: SIDE, init });
  await x.p.waitForTimeout(3000);
  for (let i = 0; ; i++) {
    await x.p.waitForTimeout(+DWELL);
    const end = await x.p.evaluate((d) => { const y = scrollY; scrollBy(0, d); return scrollY === y; }, +H - 220);
    if (end) break;
  }
  return x;
}
const [a, b] = await Promise.all([walk(A), walk(B)]);
// Main's hashes and pictures are compared in the branch's page.
const hm = await a.p.evaluate(() => Object.fromEntries(Object.entries(__got).map(([id, g]) => [id, [...g.rest.keys()]])));
const res = await b.p.evaluate((hm) => Object.entries(__got).map(([id, g]) => ({ id, main: hm[id]?.length ?? -1, mine: g.rest.size, unknown: [...g.rest.keys()].filter((h) => !hm[id]?.includes(h)) })), hm);
const png = (p, id, h) => p.evaluate(async ([id, h]) => { const c = __got[id].rest.get(h); const bl = await c.convertToBlob(); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(bl); }); }, [id, h]);
const th = {}; let same = 0, none = [];
for (const r of res) {
  if (r.main < 1 || r.mine < 1) { none.push(`${r.id}(main ${r.main}, branch ${r.mine})`); continue; }
  if (!r.unknown.length) { same++; continue; }
  // Nearest picture of main for each unknown one.
  for (const h of r.unknown) {
    const mine = await png(b.p, r.id, h); let best = null;
    th[r.id] ??= [new Map(await b.p.evaluate((i) => __thumbs(i), r.id)), await a.p.evaluate((i) => __thumbs(i), r.id)];
    const me = th[r.id][0].get(h), far = (t) => t.reduce((s, v, i) => s + Math.abs(v - me[i]), 0);
    for (const [m] of [...th[r.id][1]].sort((x, y) => far(x[1]) - far(y[1])).slice(0, 1)) {
      const src = await png(a.p, r.id, m);
      const d = await b.p.evaluate(async ([x, y]) => { const px = async (s) => { const i = new Image(); i.src = s; await i.decode(); const g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); }; const [p, q] = [await px(x), await px(y)]; if (p.width !== q.width || p.height !== q.height) return { size: [p.width, p.height, q.width, q.height] }; let n = 0, max = 0; for (let i = 0; i < p.data.length; i += 4) { const e = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])); if (e) n++; if (e > max) max = e; } return { n, max, share: (4 * n) / p.data.length }; }, [mine, src]);
      if (!best || (d.n ?? 1e9) < (best.d.n ?? 1e9)) best = { d, src };
    }
    if (best.d.share < 0.0005 && best.d.max < 4) continue;
    console.log('DIFF', r.id, JSON.stringify(best.d));
    fs.writeFileSync(`${OUT}/${W}-${r.id}-${h}-branch.png`, Buffer.from(mine.split(',')[1], 'base64')); fs.writeFileSync(`${OUT}/${W}-${r.id}-${h}-main.png`, Buffer.from(best.src.split(',')[1], 'base64'));
  }
}
console.log(`${W}x${H} ${SIDE}: ${res.length} cards, ${same} with every rest picture identical on main; no rest picture: ${none.join(' ') || 'none'}; errors ${a.errs.length}/${b.errs.length} ${b.errs[0] || ''}`);
// Picture against the canvas that took over: numbers, and contact sheets to look at.
const sheet = await b.p.evaluate(async () => {
  const rows = [], ids = Object.keys(__got).filter((i) => __got[i].first?.p); const out = [];
  for (let s = 0; s < ids.length; s += 8) {
    const part = ids.slice(s, s + 8), C = new OffscreenCanvas(8 * 250, 3 * 340 + 20), g = C.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, C.width, C.height); g.imageSmoothingQuality = 'high';
    part.forEach((id, i) => {
      const { c, p } = __got[id].first, w = c.width, h = c.height, P = p.getContext('2d').getImageData(0, 0, w, h), Q = c.getContext('2d').getImageData(0, 0, w, h), D = new ImageData(w, h);
      let sum = 0, far = 0; for (let k = 0; k < P.data.length; k += 4) { let m = 0; for (let j = 0; j < 3; j++) { const e = Math.abs(P.data[k + j] - Q.data[k + j]); sum += e; m = Math.max(m, e); D.data[k + j] = Math.min(255, e * 4); } D.data[k + 3] = 255; if (m > 48) far++; }
      rows.push([id, +(sum / (w * h * 3)).toFixed(2), +((100 * far) / (w * h)).toFixed(2)]);
      const dc = new OffscreenCanvas(w, h); dc.getContext('2d').putImageData(D, 0, 0); const H = Math.min(330, (240 * h) / w);
      [p, c, dc].forEach((im, r) => g.drawImage(im, i * 250, 14 + r * 340, 240, H)); g.fillStyle = '#000'; g.font = '11px sans-serif'; g.fillText(id, i * 250, 11);
    });
    const bl = await C.convertToBlob({ type: 'image/png' }); out.push(await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(bl); }));
  }
  return { rows, out };
});
sheet.out.forEach((d, i) => fs.writeFileSync(`${OUT}/takeover-${W}-${SIDE}-${i}.png`, Buffer.from(d, 'base64')));
console.log('picture against first canvas, worst by mean:', sheet.rows.sort((x, y) => y[1] - x[1]).slice(0, 12).map((r) => r.join('/')).join('  '));
await a.b.close(); await b.b.close();
