#!/usr/bin/env node
/*
 * Music R1 W2 AC8 (safe zones of the Reels): every beat template (a template with `beat`), at Short and at Long, every layout-less look,
 * the default, long English and long Hindi text, every type style, drawn on its still moment, the middle, the end and EVERY accent frame
 * (the frame of each beat, and 3 frames after it) is linted against the Story band AND the Reels bands (12% top, 22% bottom, the strip of
 * buttons on the right). Editable text in a band fails. Two kinds of long text are listed, not failed, like qa/safezones.mjs does for its
 * known cases: the 48-character English line and the Hindi one cannot fit a Reels-wide line at a readable size.
 * The same standing test with the Story preset only is qa/safezones.mjs (which also draws the beat templates, at their default Short plan).
 *
 *   node qa/beat-zones.mjs      (env URL, default http://localhost:5173; PACKS=original,poster; ONLY=flashcut)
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
const presets = ['story', 'reels'];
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
const list = (await page.evaluate(() => window.qa.list(true))).filter((t) => t.beat && (!only || only.includes(t.id)));

let runs = 0;
const fails = new Map();
for (const tpl of list) {
  for (const len of ['short', 'long']) {
    const reel = { len, tr: 'cut' };
    const plan = await page.evaluate((a) => window.qa.plan(a), { id: tpl.id, reel });
    const times = [3.2, plan.frames / 60, (plan.frames - 3) / 30, ...plan.accentFrames.map((f) => f / 30), ...plan.accentFrames.map((f) => (f + 3) / 30)];
    for (const text of ['default', 'en', 'hi'])
      for (const pack of packs)
        for (const preset of presets) {
          const hits = await page.evaluate(
            ([id, text, pack, preset, times, reel]) => times.flatMap((t) => window.qa.lint({ id, text, pack, preset, t, fixed: false, min: 0.05, reel })),
            [tpl.id, text, pack, preset, times, reel],
          );
          runs += times.length;
          for (const h of hits) {
            if (!h.user) continue;
            const key = [tpl.id, preset, h.text.slice(0, 28), h.band].join(' | ');
            const e = fails.get(key) ?? { n: 0, y0: 1e9, y1: -1e9, cases: new Set(), lens: new Set() };
            e.n++;
            e.y0 = Math.min(e.y0, h.y);
            e.y1 = Math.max(e.y1, h.y + h.h);
            e.cases.add(`${text}/${pack}`);
            e.lens.add(len);
            fails.set(key, e);
          }
        }
  }
}
await browser.close();
const known = (e) => [...e.cases].every((c) => /^(en|hi)\//.test(c));
let bad = 0;
console.log(`${runs} dry runs over ${list.length} beat templates (${list.map((t) => t.id).join(', ')}), Short and Long, type styles: ${packs.join(',')}`);
for (const [k, e] of fails) {
  const kn = known(e);
  if (!kn) bad++;
  console.log(`${kn ? 'known (very long text only)' : 'FAIL'}: ${k} y ${e.y0.toFixed(0)}–${e.y1.toFixed(0)} (${e.n} runs, ${[...e.lens].join('+')}, e.g. ${[...e.cases].slice(0, 3).join(', ')})`);
}
if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 5));
console.log(bad || errors.length ? `FAIL: ${bad} editable-text hits, ${errors.length} page errors` : 'PASS: no default-length editable text of a Reel in the Story or Reels bands, on any accent frame');
process.exit(bad || errors.length ? 1 : 0);
