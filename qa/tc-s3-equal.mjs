#!/usr/bin/env node
/* tc-s3: Creator Lively (and Calm / Bold) with NO song must be pixel-equal to fix-3. Run in a checkout; prints one JSON of per-frame hashes (OUT=file).
 * Compare a fix-3 checkout's file with this branch's:  node qa/tc-s3-equal.mjs --diff a.json b.json */
import fs from 'node:fs';
import { openPage, serve } from './creator-lib.mjs';
if (process.argv[2] === '--diff') {
  const a = JSON.parse(fs.readFileSync(process.argv[3])), b = JSON.parse(fs.readFileSync(process.argv[4]));
  let bad = 0;
  for (const k of Object.keys(a)) {
    const d = a[k].out.reduce((m, h, i) => m + (h === b[k]?.out[i] ? 0 : 1), 0);
    console.log((d || a[k].n !== b[k]?.n ? 'DIFF ' : 'same ') + k + `  ${a[k].n + 1} frames, ${d} differ`);
    bad += d + (a[k].n !== b[k]?.n ? 1 : 0);
  }
  process.exit(bad ? 1 : 0);
}
const { url, close } = await serve(5197);
const { browser, page, errors } = await openPage();
await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); });
await page.goto(url + '/qa/motion.html');
await page.waitForFunction(() => window.qa, null, { timeout: 120000 });
await page.evaluate(() => window.qa.init());
const SETS = [['cr-offer', 'status916', 'cr-offer', 2], ['cr-newin', 'status916', 'cr-newin-status916', 6], ['cr-prices', 'status916', 'cr-prices-status916', 6], ['cr-restock', 'status916', 'cr-restock', 12]];
const res = {};
for (const [job, fmt, tpl, n] of SETS)
  for (const level of ['lively', 'calm', 'bold']) res[`${tpl}-${n}-${level}`] = await page.evaluate((j) => window.qa.frameHashes(j), { job, fmt, tpl, n, level, kit: 'k1' });
fs.writeFileSync(process.env.OUT || 'frames.json', JSON.stringify(res));
console.log('pageerrors', errors.length, 'cases', Object.keys(res).length);
await browser.close(); await close();
