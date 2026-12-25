#!/usr/bin/env node
/*
 * A slide drawn alone (the editor preview and saved slide images draw a view of the strip) must equal that slide cut out of the
 * whole strip: the wave-1 templates skip slides that are far off the canvas (onScreen in templates/wave0/kit.ts), and this checks
 * that skipping changes no pixel. Every slide of every look of the six templates (the festive card: every occasion), at the saved
 * scale (3) and at a phone's odd one (2.625), with the watermark on, with samples and with empty photo spots.
 *
 *   node qa/wave1-slices.mjs      (env URL, default http://localhost:5173; the dev server serving qa/harness.html)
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
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.addInitScript(() => {
  let s = 12345;
  Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
});
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
let bad = 0;
const templates = (await page.evaluate(() => window.qa.drafts())).filter((d) => d.id.startsWith('w1-'));
const variants = [];
for (const d of templates)
  for (const l of d.layouts.length ? d.layouts : [{ id: undefined }]) {
    variants.push([d.id, 'samples', { layout: l.id }, l.id]);
    variants.push([d.id, 'empty spots', { layout: l.id, use: Array(d.slots).fill('ph') }, l.id]);
  }
for (const [id, label, extra, look] of variants) {
  for (const scale of [3, 2.625]) {
    const r = await page.evaluate(
      async ({ id, extra, scale }) => {
        const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src }));
        const a = { id, ...extra, scale, watermark: true };
        const whole = await load(window.qa.shot(a));
        const n = Math.round(whole.width / (360 * scale));
        const worst = [];
        for (let i = 0; i < n; i++) {
          const one = await load(window.qa.shot({ ...a, slide: i }));
          const c = document.createElement('canvas');
          c.width = one.width;
          c.height = one.height;
          const g = c.getContext('2d');
          g.drawImage(whole, -Math.round(i * 360 * scale), 0);
          const A = g.getImageData(0, 0, c.width, c.height).data;
          g.clearRect(0, 0, c.width, c.height);
          g.drawImage(one, 0, 0);
          const B = g.getImageData(0, 0, c.width, c.height).data;
          let max = 0;
          let n2 = 0;
          for (let k = 0; k < A.length; k++) {
            const d = Math.abs(A[k] - B[k]);
            if (d > max) max = d;
            if (d > 2) n2++;
          }
          worst.push({ i, max, n2 });
        }
        return worst;
      },
      { id, extra, scale },
    );
    // A view of the strip and the same slice of the whole strip are rasterised on canvases of different sizes, so shadow and gradient
    // edges can differ by a few levels in a few hundred values (the same numbers come out with skipping turned off). A skipped slide
    // that mattered would be a block of thousands of values.
    for (const w of r) {
      const px = 360 * scale * 450 * scale * 4;
      // 48 and not wave 0's 16: the republic bunting's thin saffron / white / green pennants have hard edges, whose coverage differs by up to 32
      // levels between a view of the strip and a slice of the whole one (the same numbers come out with skipping turned off).
      const ok = w.max <= 48 && w.n2 / px <= 0.0002;
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}${look ? '/' + look : ''} ${label} @${scale} slide ${w.i + 1}: max diff ${w.max}, ${w.n2} values off by >2`);
    }
  }
}
if (errors.length) {
  bad++;
  console.log('FAIL console errors:', errors.slice(0, 3).join(' | '));
}
console.log(bad ? `${bad} problem(s)` : 'all slides alone match the strip');
await browser.close();
process.exit(bad ? 1 : 0);
