#!/usr/bin/env node
/*
 * Creator R1 checker (AC-C4): every Job.options combination × 3 fake kits × formats, plus long names in every name slot, run through check.js's rules
 * (26 px floor, safe zones, text on text, text on photo, covered text, exactly one loud thing, label rule, fit) over what the templates logged with markLog.
 * One Chromium page, no screenshots, ≤ 60 s. Exit 1 on any failure.
 *
 *   node qa/creator-check.mjs                 starts its own vite server (port 5197+) and Chromium
 *   URL=http://localhost:5199 node qa/creator-check.mjs     use a server that is already running
 *   JSON=out.json  also write the full result
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let url = process.env.URL;
let server = null;
if (!url) {
  const { createServer } = await import('vite');
  server = await createServer({ root, logLevel: 'error', server: { port: 5197, host: '127.0.0.1' } });
  await server.listen();
  url = server.resolvedUrls.local[0].replace(/\/$/, '');
}
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url + '/qa/creator-check.html');
await page.waitForFunction(() => window.creatorCheck, null, { timeout: 60000 });
const wrong = await page.evaluate(() => window.creatorSelftest());
if (wrong.length) console.log('RULES SELF-TEST FAILED:\n  ' + wrong.join('\n  '));
else console.log('rules self-test: every rule fires and stays quiet when it should');
const { res, fails, ms } = await page.evaluate(() => window.creatorCheck());
let total = 0;
let ok = 0;
for (const [job, r] of Object.entries(res)) {
  total += r.combos + r.long;
  ok += r.pass + r.longPass;
  console.log(`${job.padEnd(11)} ${String(r.pass).padStart(4)}/${String(r.combos).padEnd(4)} combos   long names ${r.longPass}/${r.long}   min text ${r.minPx} px`);
}
console.log(`${ok}/${total} pass in ${(ms / 1000).toFixed(1)} s`);
for (const f of fails.slice(0, 40)) console.log('FAIL', f.where, '\n     ', f.fails.join('\n      '));
if (fails.length > 40) console.log(`… and ${fails.length - 40} more (JSON=out.json for all)`);
if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 5));
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ res, fails, ms }, null, 1));
await browser.close();
await server?.close();
const slow = ms > 60000;
if (slow) console.log('TOO SLOW: over 60 s');
process.exit(fails.length || errors.length || slow || wrong.length ? 1 : 0);
