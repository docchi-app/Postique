#!/usr/bin/env node
/*
 * Colours of the live preview's filters (worker, ImageBitmap) against applyFilter() (what is saved), pixel by pixel: real sample photos
 * through every filter at three strengths, then whole template frames drawn with each. Exit 1 if any channel differs by more than TOL.
 *
 *   node qa/filter.mjs        (env URL = a dev server, default http://localhost:5173; TOL default 1)
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const TOL = Number(process.env.TOL ?? 1);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url + '/qa/filter.html');
await page.waitForFunction(() => window.fq);
const p = await page.evaluate(() => window.fq.photos(3));
console.log(`photos: ${p.rows.length} filtered copies compared, max channel difference ${p.max}, channels off by more than 1: ${p.over1}`);
const f = await page.evaluate(() => window.fq.frames());
for (const r of f) console.log(`frame ${r.id}: max channel difference ${r.max}, channels off by more than 1: ${r.over1}`);
await browser.close();
if (errors.length) console.log('page errors:', errors.join(' | '));
const bad = p.max > TOL || f.some((r) => r.max > TOL) || errors.length;
console.log(bad ? 'FAIL' : `PASS (tolerance ${TOL})`);
process.exit(bad ? 1 : 0);
