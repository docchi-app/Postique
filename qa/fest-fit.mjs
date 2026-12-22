#!/usr/bin/env node
/* Names and prices clear of photos, the greeting and each other (Festival, New in, Restock; every layout, frame, language). node qa/fest-fit.mjs
 * SHEET=dir also writes contact sheets there. Exit 1 on any failure. */
import { writeFileSync } from 'node:fs';
import { serve, openPage } from './creator-lib.mjs';
const srv = await serve(5197);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/fest-fit.html');
await page.waitForFunction(() => window.festFit, null, { timeout: 60000 });
if (process.env.SHEET)
  for (const [job, lang, words] of [['fest', 'en', 'typical'], ['fest', 'hi', 'long'], ['other', 'en', 'long']])
    writeFileSync(`${process.env.SHEET}/${job}-${lang}.png`, Buffer.from(await page.evaluate((a) => window.festFit.sheet(...a), [job, lang, words]), 'base64'));
const r = await page.evaluate(() => window.festFit.run());
const by = new Map();
for (const f of r.fails) {
  const [doc, lay] = f.where.split('|');
  const e = by.get(doc + ' ' + lay) ?? { n: 0, ex: f.where + ': ' + f.fails.slice(0, 2).join('; ') };
  e.n++;
  by.set(doc + ' ' + lay, e);
}
for (const [k, e] of by) console.log(`FAIL ${k} x${e.n}  e.g. ${e.ex}`);
console.log(`\n${r.drawn - r.fails.length}/${r.drawn} posts clean, ${r.named} item names drawn${errors.length ? ', page errors: ' + errors.join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(r.fails.length || errors.length || !r.named ? 1 : 0);
