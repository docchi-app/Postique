#!/usr/bin/env node
/*
 * Mockups of the wave-1 draft templates (src/templates/wave1) for the owner's review. Same shape as qa/wave0.mjs.
 *
 *   node qa/wave1.mjs OUTDIR [--only=w1-trip,...] [--quick]
 *
 * Each template is checked and drawn once per look (its layouts: the 1-slide and 3-slide versions, the festive occasions).
 * For each look: every slide alone at 1080 × 1350 (English defaults, real sample photos), then sheets of all slides
 * (≤1080 px wide) with the Hinglish copy, the Hindi copy and three bad photos (dark, busy, wrong shape), a sheet of
 * its looks (accents; the festive card's occasions) and a before/after sheet next to the template it replaces.
 * JPEG, each ≤300 kB. Checks, printed per draft (both must say OK):
 *   - default copy that had to shrink (must be none);
 *   - feed-post safe zones: every piece of text (default, Hinglish, Hindi and long text) stays inside its own slide's
 *     24-unit side margins (clear of the seams and the 3:4 profile crop) and 16 units from the top and bottom.
 * --quick: singles at 1× and the checks only (for iterating). Needs the dev server (URL=http://localhost:5173).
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
if (!out) throw new Error('usage: node qa/wave1.mjs OUTDIR [--only=id,id] [--quick]');
const quick = process.argv.includes('--quick');
mkdirSync(out, { recursive: true });
const only = (process.argv.find((a) => a.startsWith('--only=')) ?? '').split('=')[1]?.split(',');
const url = process.env.URL || 'http://localhost:5173';

/** What each draft replaces today, for the before/after sheet. */
const BEFORE = {
  'w1-scrapbook': [{ id: 'scrapbook', label: '3-slide scrapbook (today)' }],
  'w1-trip': [
    { id: 'ticket', label: 'Boarding pass (story; its ticket becomes the cover)' },
    { id: 'shoreline', label: 'Trip carousel, 3–5 slides' },
  ],
  'w1-besties': [{ id: 'booth', label: 'Photo booth strip (story; stays as the Status version)' }],
  'w1-birthday': [{ id: 'birthday', label: 'Birthday wish (story; stays as the Status version)' }],
  'w1-beforeafter': [{ id: 'split', label: 'Then / Now (story; the stop-gap)' }],
};
const SHORT = {
  'w1-scrapbook': 'scrapbook',
  'w1-trip': 'trip',
  'w1-besties': 'besties',
  'w1-birthday': 'birthday',
  'w1-beforeafter': 'beforeafter',
  'w1-festive': 'festive',
};

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const ctx = await browser.newContext({ deviceScaleFactor: 1, ignoreHTTPSErrors: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
const bad = await page.evaluate(() => window.qa.makeBad());

// In-page helpers: cut a strip into slides, and lay out rows of pictures into one JPEG.
await page.evaluate(() => {
  const load = (src) =>
    new Promise((ok, no) =>
      Object.assign(new Image(), {
        onload() {
          ok(this);
        },
        onerror: no,
        src,
      }),
    );
  window.w0 = {
    /** Slides of a carousel (or the one story frame) as canvases, drawn at `scale`. */
    async slides(a, scale) {
      const img = await load(window.qa.shot({ ...a, scale }));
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
      return out;
    },
    /** A JPEG data URL of a canvas, at the best quality that stays under `kb`. */
    jpeg(c, kb = 295) {
      for (let q = 0.9; q > 0.4; q -= 0.05) {
        const d = c.toDataURL('image/jpeg', q);
        if ((d.length - 23) * 0.75 <= kb * 1024) return d;
      }
      return c.toDataURL('image/jpeg', 0.4);
    },
    /** Rows of { label, pics: canvas[] } at row height h, 1080 wide, dark ground, labels above each row. */
    sheet(title, rows, h) {
      const W = 1080,
        pad = 16,
        gap = 12,
        lab = 28;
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

/** Feed-post safe zones: text boxes that leave their slide's margins. Returns lines describing each miss. */
async function lintDraft(d) {
  // `d` is one run: a template and one of its looks (layout).
  const sets = [
    ['default', 'default'],
    ['hinglish', d.copy.hinglish],
    ['hindi', d.copy.hindi],
    ['long en', 'en'],
    ['long hi', 'realhi'],
  ];
  const miss = [];
  for (const [tag, text] of sets) {
    for (let accent = 0; accent < d.accents; accent++) {
      const boxes = await page.evaluate((a) => window.qa.boxes(a), { id: d.id, layout: d.layout, text, accent });
      for (const b of boxes) {
        const i = Math.max(0, Math.min(d.pages - 1, Math.floor((b.x + b.w / 2) / 360)));
        const x0 = i * 360;
        const bad = [];
        if (b.x < x0 + 22) bad.push('left ' + (b.x - x0).toFixed(0));
        if (b.x + b.w > x0 + 338) bad.push('right ' + (x0 + 360 - b.x - b.w).toFixed(0));
        if (b.y < 16) bad.push('top ' + b.y.toFixed(0));
        if (b.y + b.h > 434) bad.push('bottom ' + (450 - b.y - b.h).toFixed(0));
        if (bad.length) miss.push(`${tag}/a${accent} slide ${i + 1} "${b.text.slice(0, 28)}": ${bad.join(', ')}`);
      }
    }
  }
  return [...new Set(miss)];
}

const templates = (await page.evaluate(() => window.qa.drafts())).filter((d) => SHORT[d.id] && (!only || only.includes(d.id)));
// One run per look. The first look of a template is its main run (the sheets of looks and the before / after run there only);
// for the other looks only the single slides, the 3-slide variants' sheets and the two checks are made.
const drafts = templates.flatMap((d) =>
  (d.layouts.length ? d.layouts : [{ id: undefined, pages: d.pages }]).map((l, i) => ({
    ...d,
    layout: l.id,
    pages: l.pages,
    main: i === 0,
    tag: l.id ? `${SHORT[d.id]}-${l.id}` : SHORT[d.id],
  })),
);
for (const d of drafts) {
  const s = d.tag;
  console.log(`— ${d.name} (${d.id}${d.layout ? ' / ' + d.layout : ''})`);
  await page.evaluate(() => window.qa.shrinks());
  // 1. Every slide alone at 1080 × 1350 (1× with --quick).
  const singles = await page.evaluate(
    async ({ id, layout, scale }) => {
      const cs = await window.w0.slides({ id, layout }, scale);
      return cs.map((c) => window.w0.jpeg(c, 230));
    },
    { id: d.id, layout: d.layout, scale: quick ? 1 : 3 },
  );
  singles.forEach((u, i) => console.log('  ' + save(`${s}-${i + 1}.jpg`, u)));
  const shr = await page.evaluate(() => window.qa.shrinks());
  console.log(shr.length ? `  SHRUNK (default copy): ${[...new Set(shr)].join(', ')}` : '  OK: default copy fits at designed sizes');
  await page.evaluate(() => window.qa.shrinks());
  const miss = await lintDraft(d);
  await page.evaluate(() => window.qa.shrinks());
  console.log(
    miss.length
      ? `  SAFE ZONES (${miss.length}):\n    ${miss.slice(0, 30).join('\n    ')}`
      : '  OK: all text inside the slide margins (default, Hinglish, Hindi, long text; every accent)',
  );
  if (quick) {
    const u = await page.evaluate(
      async ({ id, layout, extras, name }) => {
        const rows = [];
        for (const [label, a] of extras) rows.push({ label, pics: await window.w0.slides({ id, layout, ...a }, 1) });
        return window.w0.jpeg(window.w0.sheet(name, rows, 300));
      },
      {
        id: d.id,
        layout: d.layout,
        name: d.name,
        extras: [
          ['hinglish', { text: d.copy.hinglish }],
          ['hindi', { text: d.copy.hindi }],
          ['bad', { use: bad }],
          ['long', { text: 'en' }],
        ],
      },
    );
    console.log('  ' + save(`${s}-quick.jpg`, u));
    continue;
  }
  // 2. Sheets: English, Hinglish, Hindi, bad photos.
  const variants = [
    ['en', 'English example copy (defaults), sample photos', {}],
    ['hinglish', 'Hinglish example copy (from the brief copy bank)', { text: d.copy.hinglish }],
    ['hindi', 'Hindi (Devanagari) copy: shapes and line height', { text: d.copy.hindi }],
    ['bad', 'Three bad photos in the first slots: dark + noisy, busy market, 4:1 panorama', { use: [...bad, ...bad, ...bad] }],
  ];
  for (const [tag, label, extra] of variants) {
    const u = await page.evaluate(
      async ({ id, layout, label, extra, name }) => {
        const cs = await window.w0.slides({ id, layout, ...extra }, 2);
        const rows = [];
        for (let i = 0; i < cs.length; i += 3) rows.push({ label: i ? '' : label, pics: cs.slice(i, i + 3) });
        return window.w0.jpeg(window.w0.sheet(name, rows, 420));
      },
      { id: d.id, layout: d.layout, label, extra, name: d.name },
    );
    console.log('  ' + save(`${s}-sheet-${tag}.jpg`, u));
  }
  // 3. Looks: every accent (for the festive card, every occasion with its own copy).
  const looks = d.copy.looks ?? [...Array(d.accents)].map((_, i) => ({ accent: i, label: 'accent ' + (i + 1) }));
  if (looks.length > 1 && d.main) {
    const u = await page.evaluate(
      async ({ id, layout, looks, name }) => {
        const rows = [];
        for (const l of looks) {
          const pics = await window.w0.slides({ id, layout: l.layout ?? layout, ...(l.accent === undefined ? {} : { accent: l.accent }), ...(l.text ? { text: l.text } : {}) }, 1);
          const last = rows[rows.length - 1];
          // One-slide drafts: several looks to a row.
          if (pics.length === 1 && last && last.pics.length < 3) {
            last.pics.push(...pics);
            last.label += ' · ' + l.label;
          } else rows.push({ label: l.label, pics });
        }
        return window.w0.jpeg(window.w0.sheet(name + ': looks', rows, 340));
      },
      { id: d.id, layout: d.layout, looks, name: d.name },
    );
    console.log('  ' + save(`${s}-sheet-looks.jpg`, u));
  }
  // 4. Before / after.
  const before = d.main ? (BEFORE[d.id] ?? []) : [];
  if (before.length) {
    const u = await page.evaluate(
      async ({ id, layout, before, name }) => {
        const rows = [];
        for (const b of before) rows.push({ label: 'BEFORE · ' + b.label, pics: await window.w0.slides({ id: b.id }, 1) });
        rows.push({ label: 'AFTER · ' + name, pics: await window.w0.slides({ id, layout }, 1) });
        return window.w0.jpeg(window.w0.sheet('Before / after', rows, 300));
      },
      { id: d.id, layout: d.layout, before, name: d.name },
    );
    console.log('  ' + save(`${s}-before-after.jpg`, u));
  }
}
await browser.close();
