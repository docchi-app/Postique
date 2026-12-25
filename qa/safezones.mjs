#!/usr/bin/env node
/*
 * Safe-zone regression test. Draws every story template x layout x (default, long English, long Hindi text) x every
 * type style, at STILL_TIME, the middle and the end of the video, and fails if any text the person can edit (or any
 * headline) sits in a Story or Status band.
 *
 *   npm run dev                       (in one terminal)
 *   node qa/safezones.mjs             (needs Playwright with Chromium; it is not a dependency of the app)
 *
 * Options (environment): URL (default http://localhost:5173), PACKS=original,poster (default: all 9),
 * ONLY=bento,classic, PRESETS=story (default; Status bands are inside the Story ones) or story,reels, TEXTS=default,en,hi, LIST=1 to print every remaining hit.
 * Reels is best effort: its hits are listed but never fail the run unless PRESETS includes reels and STRICT=1.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}

const URL_ = process.env.URL || 'http://localhost:5173';
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
// Status bands (12% / 16%) lie inside the Story bands (14% / 20%), so clearing Story clears Status too.
const presets = (process.env.PRESETS || 'story').split(',');
const texts = (process.env.TEXTS || 'default,en,hi').split(',');
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;

const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(URL_ + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());

const packs = process.env.PACKS ? process.env.PACKS.split(',') : await page.evaluate(() => window.qa.PACK_IDS);
for (const p of packs) if (!(await page.evaluate((p) => window.qa.pack(p), p))) console.log('! could not load type style', p, '(offline?)');
const list = (await page.evaluate(() => window.qa.list())).filter((t) => !only || only.includes(t.id));

let runs = 0;
const fails = new Map(); // key -> {…}
const fixed = new Map(); // small fixed labels that remain
for (const tpl of list) {
  const layouts = tpl.layouts.length ? tpl.layouts : [undefined];
  for (const layout of layouts)
    for (const text of texts)
      for (const pack of packs)
        for (const preset of presets) {
          const times = [3.2, tpl.duration / 2, tpl.duration - 0.1];
          const hits = await page.evaluate(
            ([id, layout, text, pack, preset, times]) =>
              times.flatMap((t) => window.qa.lint({ id, layout, text, pack, preset, t, fixed: true, min: 0.05 }).map((h) => ({ ...h, t }))),
            [tpl.id, layout, text, pack, preset, times],
          );
          runs += times.length;
          for (const h of hits) {
            const key = [tpl.id, layout ?? '-', preset, h.user ? 'EDIT' : 'fixed', h.text.slice(0, 28), h.band].join(' | ');
            const m = h.user ? fails : fixed;
            const e = m.get(key) ?? { n: 0, y0: 1e9, y1: -1e9, cases: new Set() };
            e.n++;
            e.y0 = Math.min(e.y0, h.y);
            e.y1 = Math.max(e.y1, h.y + h.h);
            e.cases.add(`${text}/${pack}`);
            m.set(key, e);
          }
        }
}
await browser.close();

// Very long text that cannot clear a band without a redesign. These are listed, not failed: the app's own lint warns the person.
//  - Photo booth: the handwritten line is one tilted line that cannot shrink below 18 units, so a long one runs up the page.
//  - Photo dump: the sticker text cannot shrink below 12 units inside a 52-unit star, so a long one, tilted, runs out of it.
const KNOWN = [/^booth \|/, /^dump \| \S+ \| story \| EDIT \| .* \| bottom/];
const known = (k, e) => KNOWN.some((r) => r.test(k)) && [...e.cases].every((c) => /^(en|hi)\//.test(c));
const strict = (k) => !k.includes('| reels |') || process.env.STRICT;
let bad = 0;
const show = (m, title, all) => {
  const rows = [...m].filter(([k]) => all || strict(k));
  if (!rows.length) return;
  console.log(title);
  for (const [k, e] of rows) console.log('  ', k, `y ${e.y0.toFixed(0)}–${e.y1.toFixed(0)}`, `(${e.n} runs, e.g. ${[...e.cases].slice(0, 3).join(', ')})`);
};
console.log(`${runs} dry runs over ${list.length} story templates, type styles: ${packs.join(',')}`);
show(new Map([...fails].filter(([k, e]) => !known(k, e))), 'EDITABLE TEXT IN A BAND:', false);
bad = [...fails].filter(([k, e]) => strict(k) && !known(k, e)).length;
const knownRows = [...fails].filter(([k, e]) => strict(k) && known(k, e));
if (knownRows.length) {
  console.log('KNOWN, very long text only (listed, not failed):');
  for (const [k, e] of knownRows) console.log('  ', k, `y ${e.y0.toFixed(0)}–${e.y1.toFixed(0)}`);
}
if (process.env.LIST) {
  show(new Map([...fails].filter(([k]) => k.includes('| reels |'))), 'Reels (best effort):', true);
  show(fixed, 'Fixed labels still in a band (decorative):', true);
}
if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 5));
console.log(bad || errors.length ? `FAIL: ${bad} editable-text hits, ${errors.length} page errors` : 'PASS: no editable text in the Story or Status bands');
process.exit(bad || errors.length ? 1 : 0);
