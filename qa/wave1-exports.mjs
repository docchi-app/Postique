#!/usr/bin/env node
/*
 * Saves of the wave-1 templates, through the app's own export code (the Save sheet's paths), for EVERY look of each template
 * (the 1-slide and 3-slide versions, each festive occasion): one 2160 × 2700 JPEG per slide (the count follows the look), the
 * swipe video is a real MP4, a watermark is allowed on the last slide, and no console or page error.
 *
 *   node qa/wave1-exports.mjs [id,id]      (env URL, default http://localhost:5173; VIDEO=0 skips the videos; ONLY_FIRST=1 does one look per template)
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
const only = process.argv[2]?.split(',');
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
let bad = 0;
const templates = (await page.evaluate(() => window.qa.drafts())).filter((d) => d.id.startsWith('w1-') && (!only || only.includes(d.id)));
for (const d of templates) {
  const looks = d.layouts.length ? d.layouts : [{ id: undefined, pages: d.pages }];
  for (const l of process.env.ONLY_FIRST ? looks.slice(0, 1) : looks) {
    const list = await page.evaluate((a) => window.qa.exportImageList(a), { id: d.id, layout: l.id, watermark: true });
    const ok = list.length === l.pages && list.every((o) => o.w === 2160 && o.h === 2700 && o.bytes > 60_000 && o.type === 'image/jpeg');
    let line = `${d.id}${l.id ? ' / ' + l.id : ''}: ${list.length}/${l.pages} slide images ${list[0]?.w}x${list[0]?.h}, ${(list.reduce((n, o) => n + o.bytes, 0) / 1e6).toFixed(2)} MB ${ok ? 'ok' : 'BAD'}`;
    if (!ok) bad++;
    if (process.env.VIDEO !== '0') {
      const t0 = Date.now();
      const v = await page.evaluate((a) => window.qa.exportVideo(a), { id: d.id, layout: l.id, swipe: true });
      const okVid = !v.error && v.type === 'video/mp4' && v.bytes > 100_000;
      line += `, swipe video ${v.error ?? `${v.type} ${(v.bytes / 1e6).toFixed(2)} MB ${v.seconds.toFixed(1)} s in ${((Date.now() - t0) / 1000).toFixed(1)} s`} ${okVid ? 'ok' : 'BAD'}`;
      if (!okVid) bad++;
    }
    console.log(line);
  }
}
if (errors.length) {
  console.log('console/page errors:', errors.slice(0, 5));
  bad++;
}
await browser.close();
console.log(bad ? `${bad} BAD` : 'ALL OK (0 console errors)');
process.exit(bad ? 1 : 0);
