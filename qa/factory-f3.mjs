#!/usr/bin/env node
/*
 * Factory F3 gates for Customer love + Before / after (page side: qa/factory-f3.ts). node qa/factory-f3.mjs  (own vite server + Chromium; URL=… reuses one)
 *   AC-N3  Day-1 draft of each doc × K1/K2/K3, exported (not the editor): nothing logged has a digit or ₹ except the kit's own WhatsApp number / handle, no customer name, count, date or price
 *   AC-N5  motion None = the still render (byte-equal); the video's t = 0 frame is not empty
 *   AC-N6  privacy: red header band (top 12%) and blue input bar (bottom 8%) of the chat fixture never reach a pixel (ΔE ≤ 10), every layout × frame × per-frame × Hide name on/off × K1/K2/K3
 *   AC-N7  both halves of a pair get the same frame + zoom; the split divider is 4 px Paper at x 538..542 on feed45
 * Exit 1 on any failure.
 */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5199);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/factory-f3.html');
await page.waitForFunction(() => window.factoryF3, null, { timeout: 60000 });
const rs = await page.evaluate(() => window.factoryF3());
let bad = 0;
for (const r of rs) {
  console.log((r.pass ? 'ok   ' : 'FAIL ') + r.name + (r.why ? '\n       ' + r.why.slice(0, 600) : ''));
  if (!r.pass) bad++;
}
console.log(`\n${rs.length - bad}/${rs.length} checks${errors.length ? ', page errors: ' + errors.join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(bad || errors.length ? 1 : 0);
