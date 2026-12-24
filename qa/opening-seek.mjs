// The opening beside the approved mockup at the same times (stepped, so both are exact). node qa/opening-seek.mjs <app url> <mockup index.html> <out.png> [width] [height]; env: SET='{"localStorage key":"value"}'
// Prints how many pixels differ up to the dip (nothing of Home shows yet, so app and mockup must be the same picture), and the last frame against Home at rest.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [url, mock, out, W = 390, H = 844] = process.argv.slice(2);
const T = [0, 130, 200, 260, 330, 420, 600, 860, 960, 1060, 1160, 1230, 1290, 1350, 1420, 1500, 1580, 1659];
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +W, height: +H }, serviceWorkers: 'block' });
const m = await c.newPage(), a = await c.newPage(), errors = [];
a.on('pageerror', (e) => errors.push(e.message));
await m.setContent(readFileSync(mock, 'utf8'));
await m.addStyleTag({ content: '.fsb{display:none!important}' });
await m.evaluate(() => document.querySelector('#big').click());
await m.waitForTimeout(2500); // that button plays it once
await m.evaluate(() => play({ seek: 1 }));
const mbox = await m.evaluate(() => { const r = op.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
await a.addInitScript((sel) => {
  const was = Element.prototype.animate, all = (window.__all = []);
  Element.prototype.animate = function (...x) {
    const r = was.apply(this, x);
    if (document.getElementById('opening') && !window.__held) all.push(r);
    return r;
  };
  const t = setInterval(() => {
    if (!document.querySelector('.op-tile i')) return;
    clearInterval(t);
    window.__held = true;
    all.forEach((q) => q.pause());
  }, 2);
});
await a.addInitScript((o) => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)), JSON.parse(process.env.SET || '{}'));
await a.goto(url);
await a.waitForFunction(() => window.__held, null, { timeout: 15000 });
await a.waitForTimeout(3500);
const png = async (p, clip) => (await p.screenshot({ clip, animations: 'allow' })).toString('base64');
const rows = [];
for (const t of T) {
  await m.evaluate((x) => op.seek(x), t);
  await a.evaluate((x) => window.__all.forEach((q) => (q.currentTime = x)), t);
  rows.push([t, await png(m, { x: mbox[0], y: mbox[1], width: mbox[2], height: mbox[3] }), await png(a)]);
}
await a.addStyleTag({ content: '.home canvas{visibility:hidden!important}' });
const still = await png(a);
await a.evaluate(() => { document.getElementById('opening').remove(); window.__all.forEach((q) => q.cancel()); });
const rest = await png(a);
const s = await b.newPage({ viewport: { width: 1500, height: 1500 } });
const diff = (x, y) => s.evaluate(async ([p, q]) => {
  const im = (d) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + d; });
  const px = async (d) => { const i = await im(d), k = new OffscreenCanvas(i.width, i.height).getContext('2d'); k.drawImage(i, 0, 0); return [k.getImageData(0, 0, i.width, i.height).data, i.width, i.height]; };
  const [[A, w, h], [B, w2, h2]] = [await px(p), await px(q)];
  if (w !== w2 || h !== h2) return `sizes ${w}x${h} ${w2}x${h2}`;
  let n = 0, top = 1e9, bot = -1, most = 0;
  for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d > 24) { n++; const r = (i / 4 / w) | 0; top = Math.min(top, r); bot = Math.max(bot, r); } most = Math.max(most, d); }
  return `${n} px differ (rows ${n ? top + '-' + bot : '-'}, most ${most})`;
}, [x, y]);
for (const [t, x, y] of rows.filter(([t]) => t <= 1090)) console.log(t, 'app against mockup:', await diff(x, y));
console.log('last frame against Home at rest (moving covers hidden in both):', await diff(still, rest));
await s.setContent(`<body style="margin:0;background:#555;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(9,1fr);gap:3px;align-content:start">${rows.map(([t, x, y]) => `<div>${t}<br><img style="width:49%" src="data:image/png;base64,${x}"><img style="width:49%;margin-left:1px" src="data:image/png;base64,${y}"></div>`).join('')}`);
await s.screenshot({ path: out, fullPage: false, clip: { x: 0, y: 0, width: 1500, height: await s.evaluate(() => Math.ceil(document.body.lastElementChild.getBoundingClientRect().bottom)) } });
console.log('errors', errors);
await b.close();
