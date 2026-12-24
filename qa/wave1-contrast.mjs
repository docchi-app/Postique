#!/usr/bin/env node
/*
 * Contrast of the wave-1 text, measured on the rendered pixels (not on the colours the code meant to use): for every template,
 * look and accent swatch, each piece of text that sits on a flat ground is found (its box from the app's own text lint), the ground
 * is the commonest colour in the box, the ink is the pixel furthest from it in contrast, and the WCAG ratio must be at least
 * 4.5 on dark grounds (luminance < 0.18; the hero type and every label there) and at least 3 anywhere else (large handwriting and
 * display type on light paper). Text over a photo is skipped (the wave-1 design has none: chips and stubs are opaque).
 *
 *   node qa/wave1-contrast.mjs [id,id]      (env URL, default http://localhost:5173)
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
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());

const templates = (await page.evaluate(() => window.qa.drafts())).filter((d) => d.id.startsWith('w1-') && (!only || only.includes(d.id)));
let bad = 0;
let worstDark = 21;
let worstAny = 21;
for (const d of templates) {
  const looks = d.layouts.length ? d.layouts : [{ id: undefined }];
  const misses = [];
  for (const l of looks) {
    for (let accent = 0; accent < d.accents; accent++) {
      const rows = await page.evaluate(
        async ({ id, layout, accent }) => {
          const a = { id, layout, accent };
          const scale = 3;
          const img = await new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, src: window.qa.shot({ ...a, scale }) }));
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
          const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
          const out = [];
          for (const b of window.qa.boxes(a)) {
            const x0 = Math.max(0, Math.floor(b.x * scale));
            const y0 = Math.max(0, Math.floor(b.y * scale));
            const w = Math.min(c.width - x0, Math.ceil(b.w * scale));
            const h = Math.min(c.height - y0, Math.ceil(b.h * scale));
            if (w < 4 || h < 4) continue;
            const px = g.getImageData(x0, y0, w, h).data;
            // The ground: the commonest colour (quantised to 4 bits a channel).
            const hist = new Map();
            for (let i = 0; i < px.length; i += 4) {
              const k = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
              hist.set(k, (hist.get(k) || 0) + 1);
            }
            let top = 0;
            let topK = 0;
            for (const [k, n] of hist) if (n > top) ((top = n), (topK = k));
            // Flat ground = most of the box. Over a photo or a gradient the box has no single ground: skip.
            if (top < (px.length / 4) * 0.55) continue;
            const gr = ((topK >> 8) & 15) * 17;
            const gg = ((topK >> 4) & 15) * 17;
            const gb = (topK & 15) * 17;
            const lg = lum(gr, gg, gb);
            let best = 1;
            for (let i = 0; i < px.length; i += 4) {
              const l = lum(px[i], px[i + 1], px[i + 2]);
              const r = (Math.max(l, lg) + 0.05) / (Math.min(l, lg) + 0.05);
              if (r > best) best = r;
            }
            out.push({ text: b.text.slice(0, 26), ground: lg, ratio: best });
          }
          return out;
        },
        { id: d.id, layout: l.id, accent },
      );
      for (const r of rows) {
        const dark = r.ground < 0.18;
        if (dark) worstDark = Math.min(worstDark, r.ratio);
        worstAny = Math.min(worstAny, r.ratio);
        const need = dark ? 4.5 : 3;
        if (r.ratio < need) misses.push(`${l.id ?? 'default'}/a${accent} "${r.text}" ${r.ratio.toFixed(2)} < ${need} (ground lum ${r.ground.toFixed(2)})`);
      }
    }
  }
  const uniq = [...new Set(misses)];
  console.log(uniq.length ? `FAIL ${d.id}:\n    ${uniq.slice(0, 25).join('\n    ')}` : `ok   ${d.id}: every look × ${d.accents} accents`);
  if (uniq.length) bad++;
}
console.log(`lowest ratio on dark grounds ${worstDark.toFixed(2)} (need 4.5), lowest anywhere ${worstAny.toFixed(2)} (need 3)`);
await browser.close();
process.exit(bad ? 1 : 0);
