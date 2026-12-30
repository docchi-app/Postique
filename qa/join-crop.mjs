/*
 * Faces and joins (src/engine/crop.ts `joinCrop`), the photo carousels (w5-*).
 *   node qa/join-crop.mjs [PART OF]     (env URL, default http://localhost:5173; about 10 s; PART OF splits the templates)
 * 1. 4,000 seeded boxes: when some crop keeps the main face clear of every join, the answer does not cut it.
 * 2. The same crop everywhere: whole strip, one slide alone, preview size with a smaller copy of the photo, and a later frame.
 * 3. While a photo comes in, the middle of its crop stays put.
 * 4. A Top / Bottom pick keeps its up-and-down place.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.URL || 'http://localhost:5173';
const [part, of] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 1)];
let pass = 0, fail = 0;
const ok = (good, what) => { if (good) pass++; else { fail++; console.log('FAIL', what); } };
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', (e) => ok(false, 'page error ' + e));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());

if (part === 0) {
  const r = await page.evaluate(async () => {
    const c = await import('/src/engine/crop.ts');
    const ctx = document.createElement('canvas').getContext('2d');
    let q = 7;
    const rnd = (a, b) => a + (b - a) * ((q = (q * 16807) % 2147483647) / 2147483647);
    let can = 0, zoomed = 0; const bad = [];
    c.openStrip(ctx, 9);
    for (let n = 0; n < 4000; n++) {
      const [w, h, iw, ih] = [rnd(120, 560), rnd(120, 450), rnd(700, 1500) | 0, rnd(700, 1500) | 0];
      const x = 360 - rnd(0.05, 0.95) * w;
      const faces = Array.from({ length: 1 + (n % 3) }, (_, i) => { const fw = rnd(0.12, 0.35) * (i ? 0.7 : 1); return { x: rnd(0, 1 - fw), y: rnd(0.05, 0.5), w: fw, h: 0.25, score: 0.9 }; });
      const s = Math.max(w / iw, h / ih);
      const img = { w: iw, h: ih, info: { ow: iw, oh: ih, state: 'done', kind: 'face', faces, focus: null } };
      const j = c.joinCrop(ctx, img, ctx.getTransform(), x, 0, w, h, iw * s, ih * s, 0.4, 0.5);
      if (!j) continue;
      if (j.z > 1) zoomed++;
      const f = faces[0], J = [0, 360, 720].map((v) => v - x).filter((v) => v > 0 && v < w);
      const clear = (dx, dw, room) => { const l = f.x * dw + dx, r = l + f.w * dw; const e = 0.03 * (r - l); return l >= -e && r <= w + e && J.every((v) => v <= l - room || v >= r + room); };
      let some = false;
      for (const z of [1, 1.05, 1.1, 1.15, 1.2, 1.25]) for (let dx = w - iw * s * z; dx <= 0 && !some; dx += 0.5) some = clear(dx, iw * s * z, 12);
      if (!some) continue;
      can++;
      const dw = iw * s * j.z;
      if (!clear(w / 2 - j.cx * dw, dw, -0.01)) bad.push(JSON.stringify({ n, w, h, x, iw, ih, faces, j }));
    }
    c.closeStrip();
    return { can, zoomed, bad };
  });
  console.log(`boxes where the main face can be clear: ${r.can}, cut anyway: ${r.bad.length}, zoomed: ${r.zoomed}`);
  if (r.bad[0]) console.log(r.bad[0]);
  ok(r.can > 500 && !r.bad.length, 'solver');
}

// Photos with odd shapes, so their draws can be told from textures (loosely: a tiny copy is rounded to whole pixels).
const F = (x, y, w, h) => ({ x, y, w, h, score: 0.9 });
const kinds = [[1000, 1630, [F(0.33, 0.2, 0.34, 0.2)]], [1420, 1000, [F(0.68, 0.3, 0.2, 0.28)]], [1420, 1000, [F(0.15, 0.3, 0.17, 0.25), F(0.6, 0.3, 0.17, 0.25)]], [1420, 1000, [F(0.18, 0.4, 0.14, 0.2), F(0.43, 0.35, 0.14, 0.2), F(0.68, 0.4, 0.14, 0.2)]]];
await page.evaluate(async (kinds) => {
  for (const [i, [w, h, f]] of kinds.entries()) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d'); g.fillStyle = '#789'; g.fillRect(0, 0, w, h);
    const b = c.toDataURL('image/jpeg').split(',')[1];
    await window.qa.addPhoto('j' + i, b, f);
    await window.qa.addPhoto('s' + i, b, f, 0.317);
    await window.qa.addPhoto('t' + i, b, f, 1, 'top');
    await window.qa.addPhoto('b' + i, b, f, 1, 'bottom');
  }
  const P = CanvasRenderingContext2D.prototype, real = P.drawImage;
  P.drawImage = function (el, ...a) {
    const r = el.width / el.height;
    if (window.__d && this.canvas.height === window.__h && this.canvas.width >= 360 * window.__k - 1 && a.length === 4 && (Math.abs(r - 1000 / 1630) < 0.03 || Math.abs(r - 1.42) < 0.07)) {
      const m = this.getTransform(), [x, y, w, h] = a;
      const at = (u, v) => [m.a * u + m.c * v + m.e, m.b * u + m.d * v + m.f];
      window.__d.push([...at(x, y), ...at(x + w, y + h)]);
    }
    return real.call(this, el, ...a);
  };
  window.crops = (a, k, slide) => { window.__d = []; window.__h = Math.round(450 * k); window.__k = k * (slide === undefined ? window.__n : 1); window.qa.shot({ ...a, scale: k, slide }); const d = window.__d.map((r) => r.map((v, i) => v / k + (i % 2 ? 0 : (slide ?? 0) * 360))); window.__d = null; return d; };
}, kinds);
const ids = 'long-view,white-room,torn,album,by-hand,magazine,inset,tone,over,ribbon,contact,gutter,over-b,long-view-b,inset-b'.split(',').map((x) => 'w5-' + x).filter((_, i) => i % of === part);
for (const id of ids) {
  const r = await page.evaluate((id) => {
    const I = window.qa.seqInfo(id); window.__n = I.def + 2; const out = { n: 0, copy: 0, alone: 0, later: 0, jump: 0, pick: 0 };
    const near = (a, b, e) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < e);
    for (let o = 0; o < 4; o++) {
      const a = (k) => ({ id, use: Array.from({ length: 40 }, (_, i) => k + ((i + o) % 4)) });
      const full = window.crops(a('j'), 1); out.n += full.length;
      const all = (list, e) => list.length === full.length ? list.filter((d, i) => !near(d, full[i], e)).length : 1000;
      out.copy += all(window.crops(a('s'), 0.3), 0.6);
      out.later += all(window.crops({ ...a('j'), t: 3.9 }, 0.5), 0.05);
      for (let i = 0; i < I.def + 2; i++) out.alone += window.crops(a('j'), 1, i).filter((d) => !full.some((f) => near(d, f, 0.05))).length;
      // Coming in: the middle of the picture may only move by the 5% settling zoom about the crop's middle, never by a face's width.
      const mid = (d) => (d[0] + d[2]) / 2;
      let last = null;
      for (let t = 0.3; t < 1.6; t += 0.1) { const now = window.crops({ ...a('j'), t }, 0.2); if (last && last.length === now.length) { if (now.some((d, i) => Math.abs(mid(d) - mid(last[i])) > 12)) (out.why ??= []).push([o, t.toFixed(1), ...now.map((d, i) => [i, mid(last[i]), mid(d), d[2] - d[0]].map(Math.round)).filter((v) => Math.abs(v[1] - v[2]) > 12)].join('/')); out.jump += now.filter((d, i) => Math.abs(mid(d) - mid(last[i])) > 12).length; } last = now; }
      const top = window.crops(a('t'), 0.2), low = window.crops(a('b'), 0.2);
      out.pick += top.filter((d, i) => d[1] < low[i][1] - 6).length;
    }
    return out;
  }, id);
  if (r.why) console.log(r.why.join(' '));
  ok(r.n > 0, id + ' draws photos');
  for (const k of ['copy', 'alone', 'later', 'jump', 'pick']) ok(r[k] === 0, `${id} ${k}: ${r[k]} of ${r.n}`);
}
console.log(`join-crop part ${part}: ${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
