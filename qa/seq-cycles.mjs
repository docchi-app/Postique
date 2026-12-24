#!/usr/bin/env node
/*
 * Variable-slide ids under random add/remove (polish-1 AC1–AC3), on the harness (no editor): the pure functions behind "+" and "Remove slide".
 *
 *   AC1  pure appends from the default post give the same ids, variants and words as before (b<n>, variant (n-1) % variants);
 *        a removed slide's id comes back first ("+" takes the lowest free number)
 *   AC2  30 random add/remove cycles on the Photo dump and on Tips: no two present slides share bank words, ids never pass the template's max
 *        (which is within the bank's size), variants follow ids
 *   AC3  with no user photos, removing a slide leaves every other slide's sample photos as they were; the default post is the template's own
 *
 *   node qa/seq-cycles.mjs         (needs `npm run dev` on :5173, or URL=...)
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
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
for (const id of ['w0-dump', 'w0-tips']) {
  const info = await page.evaluate((id) => window.qa.seqInfo(id), id);
  // AC1: appends from the default.
  const seqs = await page.evaluate(([id, max]) => Array.from({ length: max + 1 }, (_, n) => window.qa.seqOf(id, n)?.map((s) => `${s.id}:${s.v}`) ?? null), [id, info.max]);
  const want = (n, variants) => Array.from({ length: n }, (_, i) => `b${i + 1}:${i % variants}`);
  const variants = id === 'w0-dump' ? 2 : 1;
  const okApp = seqs.slice(info.min).every((s, i) => JSON.stringify(s) === JSON.stringify(want(info.min + i, variants)));
  check(`${id} AC1 pure appends give b1…bn with variants in turn`, okApp, seqs[info.max]?.join(' '));
  // AC2 + AC3
  let total = 0;
  const all = [];
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const r = await page.evaluate(([id, seed]) => window.qa.seqCycles(id, seed, 30), [id, seed]);
    total += r.adds + r.removes;
    all.push(...r.problems);
    if (seed === 1) check(`${id} AC2 template max ${r.max} is within the bank (${r.bankSize})`, r.max <= r.bankSize);
  }
  check(`${id} AC2/AC3 8 seeds × 30 random add/remove (${total} steps): no shared bank words, ids ≤ max, samples of other slides unchanged`, all.length === 0, all.slice(0, 3).join(' | '));
}
check('0 page errors', errors.length === 0, errors.join('|'));
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
