#!/usr/bin/env node
/* R1 round 5: the Festival job's opening greeting by date (AC10), and the biggest empty band of the Product Reel end screen (AC3) and Festival (AC9).
 * node qa/r5-festival.mjs  (own vite server + Chromium; URL=… reuses one). Exit 1 on any failure or band over its limit. */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5196);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/r5-festival.html');
await page.waitForFunction(() => window.r5Festival, null, { timeout: 60000 });
const rs = await page.evaluate(() => window.r5Festival());
let bad = 0;
for (const r of rs) {
  console.log((r.pass ? 'ok   ' : 'FAIL ') + r.name + (r.why ? '  [' + r.why.slice(0, 700) + ']' : ''));
  if (!r.pass) bad++;
}
console.log(`\n${rs.length - bad}/${rs.length} checks${errors.length ? ', page errors: ' + errors.join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(bad || errors.length ? 1 : 0);
