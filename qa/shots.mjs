#!/usr/bin/env node
/*
 * Renders story templates to PNG files for contact sheets and visual checks.
 *
 *   node qa/shots.mjs OUT_DIR [--only=bento,cover] [--t=3.2,0.3] [--text=default,hi] [--real=DIR] [--samples] [--all] [--pack=original] [--overlay]
 *
 * File names: <template>[-<layout>]--<sample|real>-<text>[-<pack>]--t<time>[--safe].png
 * --samples uses the real sample photos (public/samples) instead of the drawn scenes.
 * --real=DIR uses real photos from DIR (see PHOTOS below) instead of the drawn samples.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}

const out = process.argv[2];
if (!out) throw new Error('usage: node qa/shots.mjs OUT_DIR [options]');
const arg = (k, d) => (process.argv.find((a) => a.startsWith('--' + k + '=')) ?? '').split('=')[1] ?? d;
const flag = (k) => process.argv.includes('--' + k);
const only = arg('only') ? arg('only').split(',') : null;
const times = arg('t', '3.2').split(',').map(Number);
const texts = arg('text', 'default').split(',');
const packs = arg('pack', 'original').split(',');
const realDir = arg('real');
const samples = flag('samples');
const all = flag('all'); // carousels and puzzles too (default: story templates only)
const scale = Number(arg('scale', '1'));
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;

// Which real photo stands in for each sample picture (file names inside --real=DIR), several per kind.
const PHOTOS = {
  portrait: ['1494790108377-be9c29b29330', '1517841905240-472988babdf9', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80'],
  friends: ['1511632765486-a01980e01a18', '1529156069898-49953e39b3ac', '1523301343968-6a6ebf63c672'],
  beach: ['1507525428034-b723cf961d3e'],
  city: ['1480714378408-67cf0d13bc1b'],
  mountain: ['1506744038136-46273834b3fb'],
  cafe: ['1517248135467-4c7edcad34c4'],
  food: ['1504674900247-0877df9cc836'],
  product: ['1504674900247-0877df9cc836'],
};

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
// The harness lives in /qa, so the app's relative sample URLs (samples/...) are looked for in /qa/samples: send them to /samples.
if (samples) await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
for (const p of packs) await page.evaluate((p) => window.qa.pack(p), p);
if (realDir) {
  for (const [name, ids] of Object.entries(PHOTOS))
    for (const [k, id] of ids.entries()) await page.evaluate(([key, b64]) => window.qa.addPhoto(key, b64), [`${name}:${k}`, fs.readFileSync(path.join(realDir, id + '.jpg')).toString('base64')]);
}
if (samples) await page.evaluate(() => window.qa.loadSamples());
const list = (await page.evaluate((a) => window.qa.list(a), all)).filter((t) => !only || only.includes(t.id));
let n = 0;
for (const tpl of list)
  for (const layout of tpl.layouts.length ? tpl.layouts : [undefined])
    for (const text of texts)
      for (const pack of packs)
        for (const t of times)
          for (const overlay of flag('overlay') ? [undefined, 'story'] : [undefined]) {
            const url64 = await page.evaluate((a) => window.qa.shot(a), { id: tpl.id, layout, text, pack, t, scale, real: !!realDir, overlay });
            const name = `${tpl.id}${layout ? '-' + layout : ''}--${realDir ? 'real' : samples ? 'photo' : 'sample'}-${text}${pack === 'original' ? '' : '-' + pack}--t${t}${overlay ? '--safe' : ''}.png`;
            fs.writeFileSync(path.join(out, name), Buffer.from(url64.split(',')[1], 'base64'));
            n++;
          }
await browser.close();
console.log(`${n} images in ${out}`, errors.length ? 'ERRORS: ' + [...new Set(errors)].join('; ') : '');
