#!/usr/bin/env node
/*
 * Mockups of the wave-0 draft templates (src/templates/wave0) for the owner's review.
 *
 *   node qa/wave0.mjs OUTDIR [--only=w0-wrapped,...]
 *
 * For each draft: every slide alone at 1080 × 1350 (English defaults, real sample photos), then sheets of all slides
 * (≤1080 px wide) with the Hinglish copy, the Hindi copy and three bad photos (dark, busy, wrong shape), and a
 * before/after sheet next to the template it replaces. JPEG, each ≤400 kB. Also prints any default copy that had
 * to shrink (must be none). Needs the dev server (URL=http://localhost:5173) serving qa/harness.html.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/wave0.mjs OUTDIR [--only=id,id]');
mkdirSync(out, { recursive: true });
const only = (process.argv.find((a) => a.startsWith('--only=')) ?? '').split('=')[1]?.split(',');
const url = process.env.URL || 'http://localhost:5173';

/** What each draft replaces today, for the before/after sheet. */
const BEFORE = {
  'w0-wrapped': [
    { id: 'recap', label: 'Year in numbers (story)' },
    { id: 'monthrecap', label: '3-slide month recap' },
  ],
  'w0-dump': [{ id: 'dumpgrid', label: '2-slide photo dump' }],
  'w0-tips': [{ id: 'catalogue', label: '4-slide product carousel (closest; no tips template today)' }],
};
const SHORT = { 'w0-wrapped': 'wrapped', 'w0-dump': 'dump', 'w0-tips': 'tips' };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => (errors++, console.error('page error:', e.message)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && (errors++, console.error('console error:', m.text())));
// Film grain and the bad-photo noise use Math.random: seeded (as in qa/same.mjs), two runs of the same code give the same bytes,
// so a change in the renders is a change in the drawing. SEED=0 turns it off.
if (process.env.SEED !== '0')
  await page.addInitScript(() => {
    let s = 12345;
    Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  });
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
const bad = await page.evaluate(() => window.qa.makeBad());

// In-page helpers: cut a strip into slides, and lay out rows of pictures into one JPEG.
await page.evaluate(() => {
  const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src }));
  window.w0 = {
    /** Slides of a carousel (or the one story frame) as canvases, drawn at `scale`. */
    async slides(a, scale) {
      const img = await load(window.qa.shot({ ...a, scale }));
      const list = window.qa.drafts().find((d) => d.id === a.id);
      const all = window.qa.list(true).find((d) => d.id === a.id);
      const story = all ? all.story : false;
      const n = story ? 1 : Math.round(img.width / (360 * scale));
      const out = [];
      for (let i = 0; i < n; i++) {
        const c = document.createElement('canvas');
        c.width = Math.round(img.width / n);
        c.height = img.height;
        c.getContext('2d').drawImage(img, -i * c.width, 0);
        out.push(c);
      }
      void list;
      return out;
    },
    /** A JPEG data URL of a canvas, at the best quality that stays under `kb`. */
    jpeg(c, kb = 395) {
      for (let q = 0.9; q > 0.4; q -= 0.05) {
        const d = c.toDataURL('image/jpeg', q);
        if ((d.length - 23) * 0.75 <= kb * 1024) return d;
      }
      return c.toDataURL('image/jpeg', 0.4);
    },
    /** Rows of { label, pics: canvas[] } at row height h, 1080 wide, dark ground, labels above each row. */
    sheet(title, rows, h) {
      const W = 1080, pad = 16, gap = 12, lab = 28;
      let H = pad + 40;
      const fitted = rows.map((r) => {
        const total = r.pics.reduce((s, c) => s + (c.width / c.height) * h, 0) + gap * (r.pics.length - 1);
        const k = Math.min(1, (W - pad * 2) / total);
        H += lab + h * k + pad;
        return { ...r, k };
      });
      const c = document.createElement('canvas');
      c.width = W;
      c.height = Math.round(H);
      const g = c.getContext('2d');
      g.fillStyle = '#121214';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#F5F5F5';
      g.font = '600 20px Geist, system-ui, sans-serif';
      g.fillText(title, pad, pad + 22);
      let y = pad + 40;
      for (const r of fitted) {
        g.fillStyle = '#A1A1A6';
        g.font = '500 15px Geist, system-ui, sans-serif';
        g.fillText(r.label, pad, y + 18);
        y += lab;
        let x = pad;
        for (const p of r.pics) {
          const w = (p.width / p.height) * h * r.k;
          g.drawImage(p, x, y, w, h * r.k);
          x += w + gap * r.k;
        }
        y += h * r.k + pad;
      }
      return c;
    },
  };
});

const save = (name, dataUrl) => {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(`${out}/${name}`, buf);
  return `${name} ${Math.round(buf.length / 1024)} kB`;
};

const drafts = (await page.evaluate(() => window.qa.drafts())).filter((d) => !only || only.includes(d.id));
for (const d of drafts) {
  const s = SHORT[d.id] ?? d.id;
  await page.evaluate(() => window.qa.shrinks());
  // 1. Every slide alone at 1080 × 1350.
  const singles = await page.evaluate(async (id) => {
    const cs = await window.w0.slides({ id }, 3);
    return cs.map((c) => window.w0.jpeg(c));
  }, d.id);
  singles.forEach((u, i) => console.log(save(`${s}-${i + 1}.jpg`, u)));
  const shr = await page.evaluate(() => window.qa.shrinks());
  console.log(shr.length ? `  SHRUNK (default copy): ${[...new Set(shr)].join(', ')}` : '  default copy fits at designed sizes');
  // 2. Sheets: English, Hinglish, Hindi, bad photos.
  const variants = [
    ['en', 'English example copy (defaults), sample photos', {}],
    ['hinglish', 'Hinglish example copy (from the brief copy bank)', { text: d.copy.hinglish }],
    ['hindi', 'Hindi (Devanagari) copy: shapes and line height', { text: d.copy.hindi }],
    ...(d.id === 'w0-tips' ? [['handle', 'English copy with a handle typed in (the handle line and the follow card name appear)', { text: { handle: '@yourname' } }]] : []),
    ['bad', 'Three bad photos in the first slots: dark + noisy, busy market, 4:1 panorama', { use: bad }],
  ];
  for (const [tag, label, extra] of variants) {
    const u = await page.evaluate(
      async ({ id, label, extra, name }) => {
        const cs = await window.w0.slides({ id, ...extra }, 2);
        const rows = [];
        for (let i = 0; i < cs.length; i += 3) rows.push({ label: i ? '' : label, pics: cs.slice(i, i + 3) });
        return window.w0.jpeg(window.w0.sheet(name, rows, 420));
      },
      { id: d.id, label, extra, name: d.name },
    );
    console.log(save(`${s}-sheet-${tag}.jpg`, u));
  }
  // 3. Before / after.
  const before = BEFORE[d.id] ?? [];
  const u = await page.evaluate(
    async ({ id, before, name }) => {
      const rows = [];
      for (const b of before) rows.push({ label: 'BEFORE · ' + b.label, pics: await window.w0.slides({ id: b.id }, 1) });
      rows.push({ label: 'AFTER · ' + name, pics: await window.w0.slides({ id }, 1) });
      return window.w0.jpeg(window.w0.sheet('Before / after', rows, 300));
    },
    { id: d.id, before, name: d.name },
  );
  console.log(save(`${s}-before-after.jpg`, u));
}
await browser.close();
console.log(errors ? `FAIL: ${errors} console/page error(s)` : '0 console errors');
if (errors) process.exit(1);
