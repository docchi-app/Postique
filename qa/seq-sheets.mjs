#!/usr/bin/env node
/*
 * Contact sheets of the variable-slide carousels at their fewest, default and most slides (the harness's `bodies`), English default
 * words, sample photos, the moment stills are taken. One JPEG per template, plus one PNG per slide of the most-slides post.
 *
 *   node qa/seq-sheets.mjs OUT_DIR [w0-dump,w0-tips]      (env URL: a dev server serving qa/harness.html, default http://localhost:5173)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/seq-sheets.mjs OUT_DIR [ids]');
fs.mkdirSync(out, { recursive: true });
const ids = (process.argv[3] || 'w0-dump,w0-tips').split(',');
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 1500))));
for (const id of ids) {
  const info = await page.evaluate((id) => window.qa.seqInfo(id), id);
  const rows = [info.min, info.def, info.max];
  // Twice, so every font a drawing asks for has arrived.
  for (let pass = 0; pass < 2; pass++) for (const b of rows) await page.evaluate((a) => window.qa.shot(a), { id, bodies: b, t: 3.2, scale: 0.2 });
  const sheet = await page.evaluate(
    async ([id, rows]) => {
      const imgs = [];
      for (const b of rows) {
        const url = window.qa.shot({ id, bodies: b, t: 3.2, scale: 0.75 });
        const im = new Image();
        im.src = url;
        await im.decode();
        imgs.push({ b, im });
      }
      const W = Math.max(...imgs.map((x) => x.im.width)) + 24;
      const label = 26;
      const H = imgs.reduce((n, x) => n + x.im.height + label + 16, 16);
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#0b0b0c';
      g.fillRect(0, 0, W, H);
      let y = 16;
      for (const { b, im } of imgs) {
        g.fillStyle = '#d7ff3d';
        g.font = '600 15px sans-serif';
        g.fillText(`${b + 2} slides (${b} ${b === 1 ? 'page' : 'pages'} between the cover and the end)`, 12, y + 17);
        g.drawImage(im, 12, y + label);
        y += im.height + label + 16;
      }
      return c.toDataURL('image/jpeg', 0.86);
    },
    [id, rows],
  );
  fs.writeFileSync(path.join(out, `${id}-min-def-max.jpg`), Buffer.from(sheet.split(',')[1], 'base64'));
  console.log(`${id}: ${rows.map((b) => b + 2).join(' / ')} slides`);
  const n = info.max + 2;
  for (let i = 0; i < n; i++) {
    const png = await page.evaluate((a) => window.qa.shot(a), { id, bodies: info.max, t: 3.2, scale: 1, slide: i });
    fs.writeFileSync(path.join(out, `${id}-max-${String(i + 1).padStart(2, '0')}.png`), Buffer.from(png.split(',')[1], 'base64'));
  }
}
console.log(errors.length ? 'console/page errors: ' + [...new Set(errors)].join(' | ') : '0 console or page errors');
await browser.close();
process.exit(errors.length ? 1 : 0);
