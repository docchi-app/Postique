#!/usr/bin/env node
/* validateDoc unit table (factory F2, AC-F4): node qa/doc-validate.mjs (starts its own vite server + Chromium; URL=… reuses one). Exit 1 on any wrong verdict. */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5198);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/doc-validate.html');
await page.waitForFunction(() => window.docValidate, null, { timeout: 60000 });
const res = await page.evaluate(() => window.docValidate());
for (const r of res) console.log((r.pass ? 'ok   ' : 'FAIL ') + r.name + (r.why ? '\n       ' + r.why : ''));
const bad = res.filter((r) => !r.pass).length;
console.log(`\n${res.length - bad}/${res.length} cases${errors.length ? ', page errors: ' + errors.join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(bad || errors.length ? 1 : 0);
