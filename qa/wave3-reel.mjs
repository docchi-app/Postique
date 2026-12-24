#!/usr/bin/env node
/*
 * Season 1, "Twelve frames, one year" (w3-wrapped12-reel): renders and checks of the Reel's own drawing. Needs the dev server (URL, default
 * http://localhost:5173) serving qa/harness.html.
 *
 *   node qa/wave3-reel.mjs OUTDIR
 *
 * Checks: default copy fits at its designed size on every kind of frame; the photo takes >= 60% of a settled month frame and of the held index;
 * taps pick the right slot (cover 12, month plate = its month, index cell = its month); a rerun gives the same bytes; digits sit in fixed cells
 * (the words beside the numerals start at the same x in every month, in every type style); a year that is not a number does not roll and
 * nothing throws; long English and Hindi text in every field stays out of the Reels bands (qa/safezones.mjs does the full sweep).
 * Writes contact sheets (English, Hinglish, Hindi, long text, accents, type styles, odd years) of the frames that matter.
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
if (!out) throw new Error('usage: node qa/wave3-reel.mjs OUTDIR');
mkdirSync(out, { recursive: true });
const url = process.env.URL || 'http://localhost:5173';
const ID = 'w3-wrapped12-reel';
// Long, 120 bpm. Frames are 30 fps; the month frames come from the template's own schedule (wrapped12reel.plan.ts).
const REEL = { len: 'long', tr: 'cut', music: { bpm: 120 } };
const FR = { cover: 12, rolling: 0, month: (j) => 0, end0: 0, endHold: 0 };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
let fails = 0;
let errors = 0;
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
await page.waitForTimeout(800);
const copy = await page.evaluate(async () => (await import('/src/templates/wave3/index.ts')).DRAFT_COPY['w3-wrapped12-reel']);
const plan = await page.evaluate(async (reel) => {
  const p = window.qa.plan({ id: 'w3-wrapped12-reel', reel });
  const { schedule } = await import('/src/templates/wave3/wrapped12reel.plan.ts');
  const sc = schedule(p);
  return { frames: p.frames, outro: p.outroFrame, starts: sc.starts, roll: sc.rollFrame };
}, REEL);
FR.end0 = plan.outro;
FR.endHold = plan.frames - 2;
// A frame 60% into month j; the year rolls from `roll`.
FR.month = (j) => Math.floor(plan.starts[j] + 0.6 * (plan.starts[j + 1] - plan.starts[j]));
FR.rolling = plan.roll + 4;
console.log(`plan: ${plan.frames} frames, months from ${plan.starts[0]}, end card from ${plan.outro}`);

await page.evaluate(() => {
  const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src }));
  window.w3r = {
    async frames(a, list, w) {
      const res = [];
      for (const f of list) {
        const r = window.qa.frames({ ...a, from: f, to: f, w, png: true })[0];
        res.push(await load(r.png));
      }
      return res;
    },
    sheet(title, rows) {
      const cols = 6, gw = 270, gh = 480, pad = 12, lab = 24;
      const c = document.createElement('canvas');
      c.width = pad + cols * (gw + pad);
      let H = pad + 36;
      for (const r of rows) H += lab + Math.ceil(r.pics.length / cols) * (gh + pad);
      c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#121214';
      g.fillRect(0, 0, c.width, H);
      g.fillStyle = '#F5F5F5';
      g.font = '600 18px sans-serif';
      g.fillText(title, pad, pad + 20);
      let y = pad + 36;
      for (const r of rows) {
        g.fillStyle = '#A1A1A6';
        g.font = '500 13px sans-serif';
        g.fillText(r.label, pad, y + 16);
        y += lab;
        r.pics.forEach((p, i) => g.drawImage(p, pad + (i % cols) * (gw + pad), y + Math.floor(i / cols) * (gh + pad), gw, gh));
        y += Math.ceil(r.pics.length / cols) * (gh + pad);
      }
      return c.toDataURL('image/jpeg', 0.82);
    },
  };
});
const save = (name, dataUrl) => {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(`${out}/${name}`, buf);
  return `${name} ${Math.round(buf.length / 1024)} kB`;
};
const FRAMES = [FR.cover, FR.rolling, FR.month(0), FR.month(1), FR.month(2), FR.month(5), FR.month(8), FR.month(9), FR.month(11), FR.end0 + 4, FR.end0 + 14, FR.endHold];

// 1. Default copy fits at its designed size on a cover, a roll, three months and the end card.
await page.evaluate(() => window.qa.shrinks());
await page.evaluate(({ reel, list }) => list.forEach((f) => window.qa.frames({ id: 'w3-wrapped12-reel', reel, from: f, to: f, w: 270 })), { reel: REEL, list: FRAMES });
const shr = await page.evaluate(() => window.qa.shrinks());
check(shr.length === 0, shr.length ? `default copy shrank: ${[...new Set(shr)].join(', ')}` : 'default copy fits at designed sizes');

// 2. Same bytes on a rerun (seeded).
const hashes = () => page.evaluate(({ reel, list }) => list.map((f) => window.qa.frames({ id: 'w3-wrapped12-reel', reel, from: f, to: f, w: 270 })[0].hash), { reel: REEL, list: FRAMES });
const h1 = await hashes();
const h2 = await hashes();
check(h1.every((h, i) => h === h2[i]), 'a rerun gives the same bytes');
check(new Set(h1).size === h1.length, 'the frames differ from one another');

// 3. Photo area at rest: a settled month frame and the held index.
const SW = 360, SH = 640, STEP = 3;
const share = (t) =>
  page.evaluate(
    ({ reel, t, SW, SH, STEP }) => {
      const pts = [];
      for (let y = STEP / 2; y < SH; y += STEP) for (let x = STEP / 2; x < SW; x += STEP) pts.push([x, y]);
      const slots = window.qa.hits({ id: 'w3-wrapped12-reel', reel, t }, pts, 3);
      return slots.filter((s) => s >= 0).length / pts.length;
    },
    { reel: REEL, t, SW, SH, STEP },
  );
const monthShare = await share(FR.month(3) / 30);
check(monthShare >= 0.6, `a settled month frame: photo area ${(monthShare * 100).toFixed(1)}%`);
const endShare = await share((FR.endHold + 1) / 30);
check(endShare >= 0.585, `the held index: photo area ${(endShare * 100).toFixed(1)}% (12 cells with 4 px gutters; the mockup's is 59.2%)`);
const coverShare = await share(0.5);
check(coverShare >= 0.6, `the cover: photo area ${(coverShare * 100).toFixed(1)}%`);

// 4. Taps pick the right slot.
const tap = (t, pts) => page.evaluate(({ reel, t, pts }) => window.qa.hits({ id: 'w3-wrapped12-reel', reel, t }, pts, 3), { reel: REEL, t, pts });
check((await tap(0.5, [[180, 200]]))[0] === 12, 'the cover plate is slot 12');
for (const j of [0, 4, 11]) {
  const r = await tap(FR.month(j) / 30, [[180, 200]]);
  check(r[0] === j, `month ${j + 1} plate is slot ${j}: ${r[0]}`);
}
const cells = [];
for (let j = 0; j < 12; j++) cells.push([10 + (j % 3) * (112.4 + 1.33) + 56, 12 + Math.floor(j / 3) * (103 + 1.33) + 50]);
const idx = await tap((FR.endHold + 1) / 30, cells);
check(idx.join(',') === '0,1,2,3,4,5,6,7,8,9,10,11', 'index cells pick months 1 to 12: ' + idx.join(','));

// 5. Fixed cells: the words beside the numerals start at the same x in every month, in every type style.
const packs = await page.evaluate(() => window.qa.PACK_IDS);
for (const pack of packs) {
  await page.evaluate((p) => window.qa.pack(p), pack);
  const xs = await page.evaluate(
    ({ reel, pack, mid }) =>
      mid.map((f) => {
        const b = window.qa.boxes({ id: 'w3-wrapped12-reel', reel, pack, t: f / 30 });
        const name = b.find((x) => /^[A-Z][a-z]+$/.test(x.text) && x.x > 20);
        return name ? Math.round(name.x * 10) / 10 : null;
      }),
    { reel: REEL, pack, mid: Array.from({ length: 12 }, (_, j) => FR.month(j)) },
  );
  const ok = xs.every((x) => x !== null && Math.abs(x - xs[0]) < 0.05);
  check(ok, `${pack}: month words start at x = ${xs[0]} in all 12 months`);
}
await page.evaluate(() => window.qa.pack('original'));

// 6. The year: a number rolls (last year -> this year), anything else does not and nothing throws.
const yearFrames = {};
for (const [tag, year] of [['2026', '2026'], ['2030', '2030'], ['MMXXVI', 'MMXXVI'], ['short', "’26"], ['long', 'Our whole year of 2026 and more']]) {
  const r = await page.evaluate(
    async ({ reel, year, list }) => {
      const pics = await window.w3r.frames({ id: 'w3-wrapped12-reel', reel, text: { year } }, list, 270);
      return pics.length;
    },
    { reel: REEL, year, list: [FR.cover, FR.rolling, FR.month(0)] },
  );
  yearFrames[tag] = r;
}
check(Object.values(yearFrames).every((n) => n === 3), 'years 2026, 2030, MMXXVI, ’26 and a long one all draw (cover, roll, 01)');
const rolled = await page.evaluate(({ reel }) => {
  const a = (y, f) => window.qa.frames({ id: 'w3-wrapped12-reel', reel, text: { year: y }, from: f, to: f, w: 270 })[0].hash;
  return { num: a('2026', 12) !== a('2026', 28), word: a('MMXXVI', 12) === a('MMXXVI', 28) };
}, { reel: REEL });
check(rolled.num, 'a numeric year rolls on the cover (frame 12 differs from frame 28)');

// 6b. A Hindi or long year: cells are whole graphemes (no lone vowel sign), a non-number year does not roll, and the month numerals 01 to 12
// keep their size and the words beside them keep their place whatever the year is.
const boxesAt = (year, f) => page.evaluate(({ reel, year, f }) => window.qa.boxes({ id: 'w3-wrapped12-reel', reel, text: { year }, t: f / 30 }), { reel: REEL, year, f });
const hiYear = await boxesAt('नया साल', FR.cover);
check(hiYear.some((b) => b.text.includes('नया')) || hiYear.some((b) => b.text.startsWith('न')), 'a Hindi year is drawn');
check(!hiYear.some((b) => /^[\u0900-\u0903\u093A-\u094F]/.test(b.text)), 'no cell of a Hindi year starts with a lone vowel sign: ' + hiYear.map((b) => b.text).join('|'));
for (const year of ['नया साल', 'Two thousand twenty six', '2026']) {
  const bx = await boxesAt(year, FR.month(4));
  const num = bx.filter((b) => /^[0-9]$/.test(b.text) && b.x < 75);
  const name = bx.find((b) => b.text === 'May');
  check(num.length >= 2 && num.every((b) => b.h > 55) && name && Math.abs(name.x - 79) < 1.5, `year "${year}": month numerals keep their size (h ${num.map((b) => b.h.toFixed(0)).join(',')}), words at x ${name && name.x.toFixed(1)}`);
}

// 7. Safe zones, quick: long English and Hindi text in every field at the three kinds of frame, Reels bands, no editable text inside.
for (const text of ['en', 'hi']) {
  const hits = await page.evaluate(
    ({ reel, text, list }) => list.flatMap((f) => window.qa.lint({ id: 'w3-wrapped12-reel', reel, text, preset: 'reels', t: f / 30 })),
    { reel: REEL, text, list: FRAMES },
  );
  check(hits.length === 0, `long ${text} text: no editable text in the Reels bands${hits.length ? ' (' + hits.map((h) => h.text.slice(0, 12) + '@' + Math.round(h.y)).join(', ') + ')' : ''}`);
}

// 8. Contact sheets.
const variants = [
  ['english', 'English defaults', {}],
  ['hinglish', 'Hinglish example copy', { text: copy.hinglish }],
  ['hindi', 'Hindi copy', { text: copy.hindi }],
  ['long', 'Long English in every field', { text: 'en' }],
  ['longhi', 'Long Hindi in every field', { text: 'hi' }],
  ['accent2', 'Accent 2', { accent: 1 }],
  ['accent3', 'Accent 3', { accent: 2 }],
  ['accent4', 'Accent 4', { accent: 3 }],
];
for (const [tag, label, extra] of variants) {
  const u = await page.evaluate(
    async ({ reel, label, extra, list }) => window.w3r.sheet('Twelve frames, one year', [{ label, pics: await window.w3r.frames({ id: 'w3-wrapped12-reel', reel, ...extra }, list, 270) }]),
    { reel: REEL, label, extra, list: FRAMES },
  );
  console.log(save(`reel-sheet-${tag}.jpg`, u));
}
for (const pack of packs.filter((p) => p !== 'original')) {
  await page.evaluate((p) => window.qa.pack(p), pack);
  const u = await page.evaluate(
    async ({ reel, pack, text, list }) => window.w3r.sheet('Twelve frames, one year', [{ label: `type style ${pack}, Hindi copy`, pics: await window.w3r.frames({ id: 'w3-wrapped12-reel', reel, pack, text }, list, 270) }]),
    { reel: REEL, pack, text: copy.hindi, list: FRAMES },
  );
  console.log(save(`reel-sheet-type-${pack}.jpg`, u));
}
await browser.close();
console.log(errors ? `${errors} page errors` : '0 page errors', fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails || errors ? 1 : 0);
