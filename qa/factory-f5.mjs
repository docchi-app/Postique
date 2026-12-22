#!/usr/bin/env node
/* Factory F5 gate: AC-N4 (change points land on beats, own = no paint) + the signature moves. node qa/factory-f5.mjs */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5198);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/factory-f5.html');
await page.waitForFunction(() => window.factoryF5, null, { timeout: 60000 });
const rs = await page.evaluate(() => window.factoryF5());
let bad = 0;
for (const r of rs) {
  console.log((r.pass ? 'ok   ' : 'FAIL ') + r.name + (r.why ? '\n       ' + r.why.slice(0, 600) : ''));
  if (!r.pass) bad++;
}
console.log(`\n${rs.length - bad}/${rs.length} checks${errors.length ? ', page errors: ' + errors.join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(bad || errors.length ? 1 : 0);
