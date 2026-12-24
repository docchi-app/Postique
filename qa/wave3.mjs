#!/usr/bin/env node
/*
 * Wave 3 (season 1) carousels: renders and checks for `w3-wrapped12` (src/templates/wave3).
 *
 *   node qa/wave3.mjs OUTDIR            (needs the dev server: URL=http://localhost:5173, serving qa/harness.html)
 *
 * Writes every slide alone at 1080 x 1350 (English defaults, sample photos), sheets of all eight slides with the Hinglish copy,
 * the Hindi copy, the other type styles and bad photos, and the panorama tests (a portrait with a face, a tall sample, a wide
 * one, a face found right at the seam). Checks: default copy fits at its designed size, the photo area of every slide, the
 * panorama crop keeps the face or focus >= 15% of the window from the seam, every photo slot answers a tap, a rerun gives the
 * same bytes. Exits 1 on any failure.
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
if (!out) throw new Error('usage: node qa/wave3.mjs OUTDIR');
mkdirSync(out, { recursive: true });
const url = process.env.URL || 'http://localhost:5173';
const ID = 'w3-wrapped12';

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
let errors = 0;
let fails = 0;
const check = (ok, msg) => (ok ? console.log('  ok   ' + msg) : (fails++, console.error('  FAIL ' + msg)));
page.on('pageerror', (e) => (errors++, console.error('page error:', e.message)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && (errors++, console.error('console error:', m.text())));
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
const face = await page.evaluate(() => window.qa.makeFace());
const woman = await page.evaluate(() => window.qa.withFace('dupatta-turned', 'face:woman', { x: 0.41, y: 0.41, w: 0.27, h: 0.2 }));

await page.evaluate(() => {
  const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src }));
  window.w3 = {
    async slides(a, scale) {
      const img = await load(window.qa.shot({ ...a, scale }));
      const n = Math.round(img.width / (360 * scale));
      const res = [];
      for (let i = 0; i < n; i++) {
        const c = document.createElement('canvas');
        c.width = Math.round(img.width / n);
        c.height = img.height;
        c.getContext('2d').drawImage(img, -i * c.width, 0);
        res.push(c);
      }
      return res;
    },
    jpeg(c, kb = 395) {
      for (let q = 0.9; q > 0.4; q -= 0.05) {
        const d = c.toDataURL('image/jpeg', q);
        if ((d.length - 23) * 0.75 <= kb * 1024) return d;
      }
      return c.toDataURL('image/jpeg', 0.4);
    },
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
const copy = await page.evaluate(async () => (await import('/src/templates/wave3/index.ts')).DRAFT_COPY['w3-wrapped12']);

// 1. Every slide alone, English defaults. Default copy must not shrink.
await page.evaluate(() => window.qa.shrinks());
const singles = await page.evaluate(async (id) => (await window.w3.slides({ id }, 3)).map((c) => c.toDataURL('image/png')), ID);
singles.forEach((u, i) => console.log(save(`wrapped12-${i + 1}.png`, u)));
const shr = await page.evaluate(() => window.qa.shrinks());
check(shr.length === 0, shr.length ? `default copy shrank: ${[...new Set(shr)].join(', ')}` : 'default copy fits at designed sizes');
check(singles.length === 8, '8 slides');

// 2. Same bytes on a rerun (seeded).
const again = await page.evaluate(async (id) => (await window.w3.slides({ id }, 3)).map((c) => c.toDataURL('image/png')), ID);
check(again.every((u, i) => u === singles[i]), 'a rerun gives the same bytes');

// 2b. A slide drawn alone (what the editor preview and every saved slide image do) equals that slide of the strip, so the
// panorama meets exactly at the seam (AC5).
const sliceDiff = await page.evaluate(async (id) => {
  const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src }));
  const strip = await load(window.qa.shot({ id, scale: 1 }));
  const px = (img, sx) => {
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 450;
    const g = c.getContext('2d');
    g.drawImage(img, sx, 0, 360, 450, 0, 0, 360, 450);
    return g.getImageData(0, 0, 360, 450).data;
  };
  const out = [];
  for (let i = 0; i < 8; i++) {
    const a = px(strip, i * 360);
    const b = px(await load(window.qa.shot({ id, scale: 1, slide: i })), 0);
    let diff = 0;
    for (let k = 0; k < a.length; k++) if (Math.abs(a[k] - b[k]) > 2) diff++;
    out.push(diff);
  }
  return out;
}, ID);
check(sliceDiff.every((d) => d === 0), 'every slide alone matches that slide of the strip (diff px: ' + sliceDiff.join(',') + ')');

// 2c. Words that carry the default year follow the Year field; typed words stay as typed.
const idx7 = (text) => page.evaluate(({ id, text }) => window.qa.shot({ id, text, slide: 7, scale: 1 }), { id: ID, text });
const [i26, i25, i25typed, i25own, i26own] = [
  await idx7({}),
  await idx7({ year: '2025' }),
  await idx7({ year: '2026', done: '2025, filed.', bye: 'अलविदा, 2025' }),
  await idx7({ year: '2025', done: '2026 was wild', bye: 'bye 2026' }),
  await idx7({ year: '2026', done: '2026 was wild', bye: 'bye 2026' }),
];
check(i25 !== i26, 'Year 2025: the index title and sign-off change with it');
check(i25 === i25typed, 'Year 2025: the index looks exactly like "2025, filed." / "अलविदा, 2025" typed by hand');
check(i25own === i26own, 'typed words keep their own year');

// 3. Photo area per slide (share of the slide a photo covers; chips count as photo).
const SW = 360, SH = 450, STEP = 3;
const share = await page.evaluate(
  ({ id, SW, SH, STEP }) => {
    const pts = [];
    for (let s = 0; s < 8; s++) for (let y = STEP / 2; y < SH; y += STEP) for (let x = STEP / 2; x < SW; x += STEP) pts.push([s * SW + x, y]);
    const slots = window.qa.hits({ id }, pts, 3);
    const per = Array(8).fill(0);
    slots.forEach((sl, i) => sl >= 0 && per[Math.floor(i / ((SW / STEP) * (SH / STEP)))]++);
    return per.map((n) => n / ((SW / STEP) * (SH / STEP)));
  },
  { id: ID, SW, SH, STEP },
);
share.forEach((p, i) => check(p >= 0.6, `slide ${i + 1} photo area ${(p * 100).toFixed(1)}%`));

// 4. Every one of the 13 slots can be tapped (and the cover too).
const tapPts = [
  [SW * 0 + 180, 200], [SW * 1 + 100, 200], [SW * 1 + 260, 200], [SW * 2 + 200, 250], [SW * 3 + 100, 250],
  [SW * 4 + 90, 130], [SW * 4 + 270, 130], [SW * 4 + 90, 330], [SW * 4 + 270, 330],
  [SW * 5 + 100, 200], [SW * 5 + 260, 200], [SW * 6 + 180, 100], [SW * 6 + 90, 330], [SW * 6 + 270, 330],
];
const tapped = await page.evaluate(({ id, pts }) => window.qa.hits({ id }, pts, 3), { id: ID, pts: tapPts });
check(JSON.stringify(tapped) === JSON.stringify([12, 0, 1, 4, 4, 2, 3, 5, 6, 7, 8, 10, 9, 11]), 'taps pick the right slots: ' + tapped.join(','));
const idx = await page.evaluate(({ id, SW }) => {
  const pts = [];
  for (let m = 0; m < 12; m++) pts.push([7 * SW + 20 + (m % 3) * 107 + 50, 40 + Math.floor(m / 3) * 94 + 50]);
  return window.qa.hits({ id }, pts, 3);
}, { id: ID, SW });
check(idx.join(',') === '0,1,2,3,4,5,6,7,8,9,10,11', 'index cells pick months 1-12: ' + idx.join(','));

// 5. Sheets: Hinglish, Hindi, every other type style, bad photos.
const variants = [
  ['hinglish', 'Hinglish example copy', { text: copy.hinglish }],
  ['hindi', 'Hindi (Devanagari) copy', { text: copy.hindi }],
  ['long', 'Long English text in every field', { text: 'en' }],
  ['longhi', 'Long Hindi text in every field', { text: 'hi' }],
  ['bad', 'Bad photos in the first slots (dark, busy, 4:1) and a face portrait in May', { use: [...bad, null, face, ...Array(9).fill(null)].slice(0, 13).map((v, i) => (i === 4 ? face : v)) }],
  ['accent', 'Accent 2, 3 and 4', {}],
];
for (const [tag, label, extra] of variants) {
  const u = await page.evaluate(
    async ({ id, label, extra, tag }) => {
      const sets = tag === 'accent' ? [1, 2, 3] : [undefined];
      const rows = [];
      for (const a of sets) {
        const cs = await window.w3.slides({ id, ...extra, ...(a === undefined ? {} : { accent: a }) }, 2);
        for (let i = 0; i < cs.length; i += 4) rows.push({ label: i || a !== undefined ? '' : label, pics: cs.slice(i, i + 4) });
      }
      return window.w3.jpeg(window.w3.sheet('2026 in twelve frames', rows, 300));
    },
    { id: ID, label, extra, tag },
  );
  console.log(save(`wrapped12-sheet-${tag}.jpg`, u));
}
for (const pack of await page.evaluate(() => window.qa.PACK_IDS.filter((p) => p !== 'original'))) {
  await page.evaluate((p) => window.qa.pack(p), pack);
  const u = await page.evaluate(
    async ({ id, pack, text }) => {
      const cs = await window.w3.slides({ id, pack, text }, 2);
      const rows = [];
      for (let i = 0; i < cs.length; i += 4) rows.push({ label: i ? '' : `type style ${pack}, Hindi copy`, pics: cs.slice(i, i + 4) });
      return window.w3.jpeg(window.w3.sheet('2026 in twelve frames', rows, 300));
    },
    { id: ID, pack, text: copy.hindi },
  );
  console.log(save(`wrapped12-sheet-type-${pack}.jpg`, u));
}

// 6. Panorama: faces and focus stay >= 15% of the window from the seam (MUST 5).
const pano = await page.evaluate(async () => {
  const m = await import('/src/templates/wave3/almanac.ts');
  const mk = (w, h, info, sample) => ({ el: document.createElement('canvas'), w, h, info, sample });
  const face = (x, y, w, h) => ({ ow: 1, oh: 1, state: 'done', refine: 'none', kind: 'face', faces: [{ x, y, w, h }], focus: { x: x + w / 2, y: y + h / 2 } });
  const W = 680, H = 346.7;
  const cases = [
    ['landscape 3:2, face at centre', mk(1500, 1000, face(0.45, 0.3, 0.1, 0.16))],
    ['landscape 16:9, face right of centre', mk(1600, 900, face(0.52, 0.3, 0.08, 0.14))],
    ['landscape 3:2, face at the seam edge', mk(1500, 1000, face(0.47, 0.35, 0.06, 0.1))],
    ['portrait 3:4, face centred', mk(900, 1200, face(0.4, 0.2, 0.2, 0.15))],
    ['portrait 2:3, face centred', mk(1000, 1500, face(0.42, 0.18, 0.16, 0.1))],
    ['portrait 9:16, face small', mk(900, 1600, face(0.44, 0.22, 0.12, 0.07))],
    ['square, face left', mk(1000, 1000, face(0.1, 0.3, 0.12, 0.12))],
    ['two faces apart', mk(1500, 1000, { ...face(0.2, 0.3, 0.08, 0.1), faces: [{ x: 0.2, y: 0.3, w: 0.08, h: 0.1 }, { x: 0.7, y: 0.32, w: 0.07, h: 0.09 }] })],
    ['sample focus 0.5 (a road)', mk(1440, 810, undefined, { id: 'x', focus: { x: 0.5, y: 0.58 }, luma: null })],
    ['no face found', mk(1500, 1000, { ow: 1, oh: 1, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null })],
    ['portrait, no face', mk(900, 1200, { ow: 1, oh: 1, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null })],
    ['selfie 3:4, face 0.30 wide, centred (whole in one half)', mk(3000, 4000, face(0.35, 0.25, 0.3, 0.4)), 'half'],
    ['selfie 9:16, face 0.30 wide, centred (whole in one half)', mk(2160, 3840, face(0.35, 0.2, 0.3, 0.17)), 'half'],
    ['selfie 1:1, face 0.30 wide, centred (whole in one half)', mk(3000, 3000, face(0.35, 0.2, 0.3, 0.3)), 'half'],
    ['selfie 1:1, face 0.40 wide (too wide for a half: as far from the seam as it goes)', mk(3000, 3000, face(0.3, 0.2, 0.4, 0.4)), 'far'],
    ['selfie 3:4, face 0.5 wide (wider than a half: as far from the seam as it goes)', mk(3000, 4000, face(0.25, 0.2, 0.5, 0.4)), 'far'],
  ];
  return cases.map(([name, img, want]) => {
    const p = m.panoPlace(img, W, H);
    return { name, want, zoom: +p.zoom.toFixed(2), fx: +p.fx.toFixed(2), fy: +p.fy.toFixed(2), clear: +p.clear.toFixed(3), inside: p.inside, subject: p.subject };
  });
});
for (const p of pano) {
  // want: 'half' = a face too big to clear the seam by 15% sits whole in one half (clear >= 0.02, zoom <= 1.6 or the left half); 'far' = best effort, face inside the window
  const ok = p.want === 'half' ? p.inside && p.clear >= 0.02 : p.want === 'far' ? p.inside : !p.subject || p.clear >= 0.15 - 1e-6;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${p.name}: zoom ${p.zoom}, fx ${p.fx}, fy ${p.fy}, clear ${p.clear}${p.inside ? '' : ', cut by the window edge'}`);
  if (!ok) fails++;
}
// Panorama renders: a portrait with a face and the wide sample, slides 3-4 side by side.
const panoCases = [
  ['portrait with a face (found at the seam)', { use: Array(4).fill(null).concat([woman]) }],
  ['portrait, no face found', { use: Array(4).fill(null).concat(['bad:busy']) }],
  ['default road sample', {}],
  ['wide 4:1 strip', { use: Array(4).fill(null).concat(['bad:wide']) }],
];
for (const [name, extra] of panoCases) {
  const u = await page.evaluate(
    async ({ id, extra, name }) => {
      const cs = await window.w3.slides({ id, ...extra }, 1);
      return window.w3.jpeg(window.w3.sheet(name, [{ label: name, pics: [cs[2], cs[3]] }], 330));
    },
    { id: ID, extra, name },
  );
  console.log(save(`wrapped12-pano-${name.split(' ')[0]}-${name.split(' ')[1]}.jpg`, u));
}

await browser.close();
console.log(errors ? `FAIL: ${errors} console/page error(s)` : '0 console errors');
if (errors || fails) {
  console.error(`${fails} check(s) failed`);
  process.exit(1);
}
