#!/usr/bin/env node
/* S1.6 perf gate: editor redraw p95, 10 items (strip of every page, the worst case) vs today's single-item Restock, both at 4x CPU throttle. Exit 1 if 10 items is slower. */
import { openPage, serve } from './creator-lib.mjs';
const srv = await serve(5196);
const { browser, page } = await openPage();
await page.goto(srv.url + '/qa/creator-check.html');
await page.waitForFunction(() => window.creatorPerf, null, { timeout: 60000 });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const r = await page.evaluate(() => window.creatorPerf(40));
console.log('p95 ms @4x CPU', JSON.stringify(r));
await browser.close();
await srv.close();
const worst = Math.max(r.items10_perFrame1, r.items10_perFrame4);
console.log(worst <= r.restock1 ? 'PASS' : 'FAIL: 10 items slower than single-item Restock');
process.exit(worst <= r.restock1 ? 0 : 1);
