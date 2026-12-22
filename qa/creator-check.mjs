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
import fs from 'node:fs';
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5197);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/creator-check.html');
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
  console.log(`${job.padEnd(11)} ${String(r.pass).padStart(4)}/${String(r.combos).padEnd(4)} combos   long names ${r.longPass}/${r.long}   min text ${r.minPx} px   ${(r.texts / r.combos).toFixed(1)} text marks/post`);
}
console.log(`${ok}/${total} pass in ${(ms / 1000).toFixed(1)} s`);
for (const f of fails.slice(0, 40)) console.log('FAIL', f.where, '\n     ', f.fails.join('\n      '));
if (fails.length > 40) console.log(`… and ${fails.length - 40} more (JSON=out.json for all)`);
// the engine: every TemplateDoc, pairwise-sampled (FULL=1 draws the whole product)
const docs = await page.evaluate((full) => window.creatorCheckDocs(full), !!process.env.FULL);
let dTotal = 0;
let dOk = 0;
for (const [id, r] of Object.entries(docs.res)) {
  dTotal += r.combos;
  dOk += r.pass;
  console.log(`${id.padEnd(28)} ${String(r.pass).padStart(4)}/${String(r.combos).padEnd(4)} combos   min text ${r.minPx} px   ${(r.texts / r.combos).toFixed(1)} text marks/post   motion frames moved ${r.moved}/${r.combos * 3}`);
}
console.log(`docs: ${dOk}/${dTotal} pass in ${(docs.ms / 1000).toFixed(1)} s`);
for (const f of docs.fails.slice(0, 40)) console.log('FAIL', f.where, '\n     ', f.fails.join('\n      '));
if (docs.fails.length > 40) console.log(`… and ${docs.fails.length - 40} more (JSON=out.json for all)`);
if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 5));
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ res, fails, ms, docs }, null, 1));
await browser.close();
await srv.close();
const slow = ms > 120000 || docs.ms > 120000; // F3: 8 jobs: the plan (AC-N1) allows 120 s
if (slow) console.log('TOO SLOW: over 120 s');
process.exit(fails.length || docs.fails.length || errors.length || slow || wrong.length ? 1 : 0);
