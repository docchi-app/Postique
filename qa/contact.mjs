#!/usr/bin/env node
/*
 * One contact sheet (a single PNG) of every template and layout variant, with its id, format, slot count and a "hidden" mark.
 *
 *   node qa/contact.mjs OUT.png [--only=bento,cover] [--visible] [--hidden] [--cols=8] [--h=300]
 *
 * Keep the PNG out of git (it is big); share its path. Needs the dev server (URL=http://localhost:5173) serving qa/harness.html.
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
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/contact.mjs OUT.png [options]');
const arg = (k, d) => (process.argv.find((a) => a.startsWith('--' + k + '=')) ?? '').split('=')[1] ?? d;
const flag = (k) => process.argv.includes('--' + k);
const only = arg('only') ? arg('only').split(',') : null;
const H = Number(arg('h', '300'));
const width = Number(arg('width', '2000'));
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
let list = (await page.evaluate(() => window.qa.list(true))).filter((t) => (!only || only.includes(t.id)) && !(flag('visible') && t.hidden) && !(flag('hidden') && !t.hidden));
const cells = [];
for (const tpl of list)
  for (const layout of tpl.layouts.length ? tpl.layouts : [undefined]) {
    // A story is 360 x 640; scale the picture so every card is H high (carousels are wider, not taller).
    const sc = H / (tpl.format === 'story' ? 640 : tpl.format === 'puzzle' ? 360 * (layout?.startsWith('rows-1') ? 1 : layout?.includes('6') || layout?.startsWith('rows-2') ? 2 : 3) : 450);
    const d = await page.evaluate((a) => window.qa.shot(a), { id: tpl.id, layout, t: 3.2, scale: Math.min(1, sc * 1.0) });
    cells.push({ d, label: `${tpl.id}${layout ? ' / ' + layout : ''}`, sub: `${tpl.format}${tpl.format === 'carousel' ? ' ' + (tpl.looks[layout]?.pages ?? tpl.pages ?? '') : ''} · ${tpl.looks[layout]?.slots ?? tpl.slots} photos`, hidden: tpl.hidden });
  }
const view = await ctx.newPage();
await view.setViewportSize({ width, height: 800 });
await view.setContent(`<body style="margin:0;background:#16161a;color:#eee;font:12px system-ui"><div style="display:flex;flex-wrap:wrap;gap:14px;padding:14px;align-items:flex-end">${cells
  .map(
    (c) =>
      `<figure style="margin:0;opacity:${c.hidden ? 0.45 : 1}"><img src="${c.d}" style="display:block;height:${H}px;border-radius:4px;outline:${c.hidden ? '2px dashed #f66' : '1px solid #444'}"><figcaption style="padding-top:4px"><b>${c.label}</b>${c.hidden ? ' <span style="color:#f88">HIDDEN</span>' : ''}<br><span style="color:#999">${c.sub}</span></figcaption></figure>`,
  )
  .join('')}</div></body>`);
await view.waitForFunction(() => [...document.images].every((i) => i.complete));
await view.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`${cells.length} cards in ${out}`);
