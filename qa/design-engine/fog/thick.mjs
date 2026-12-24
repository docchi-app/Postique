#!/usr/bin/env node
/* Does `thicken` stay in a word's room? Draws each word of t-thick.json alone at 3x and looks at the painted pixels: node qa/design-engine/fog/thick.mjs */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const design = JSON.parse(readFileSync(new URL('./t-thick.json', import.meta.url), 'utf8'));
const server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 30000 });
  await page.evaluate(() => window.api.fonts());
  const rows = await page.evaluate(async (d) => {
    const { drawWord, layWord } = await import('/src/engine/design/parts.ts');
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, 1350];
    const ctx = c.getContext('2d');
    const area = (w, s) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 1080, 1350);
      ctx.setTransform(3, 0, 0, 3, 0, 0);
      drawWord({ ctx, x: 0, t: 99, text: { [w.key]: s }, accent: '#000' }, w, { ink: '#000', paper: '#fff' }, 0);
      const px = ctx.getImageData(0, 0, 1080, 1350).data;
      let [x0, y0, x1, y1] = [1080, 1350, 0, 0];
      for (let i = 3; i < px.length; i += 4) if (px[i] > 40) { const p = i >> 2, x = p % 1080, y = (p / 1080) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      return [x0, y0, x1, y1].map((v) => v / 3);
    };
    return d.slides.flatMap((sl, i) => sl.parts.filter((p) => p.thicken).flatMap((w) => ['en', 'hindi'].map((set) => {
      const s = w.text[set];
      const [x0, y0, x1, y1] = area(w, s);
      const left = w.x - (w.align === 'center' ? w.w / 2 : w.align === 'right' ? w.w : 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const { l, thick } = layWord(ctx, w, s);
      const past = Math.max(left - x0, x1 - left - w.w, w.ink ? w.y - w.ink[0] - y0 : -9, w.ink ? y1 - w.y - w.ink[1] : -9);
      return { name: `slide ${i + 1} ${w.key} ${set}`, size: l.size.toFixed(1), line: thick.toFixed(1), past: +past.toFixed(2) };
    })));
  }, design);
  for (const r of rows) {
    // Two units: a letter's own overhang, which thin words have too.
    if (r.past > 2) bad++;
    console.log(r.name, 'size', r.size, 'line', r.line, 'past its room', r.past);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(bad ? 1 : 0);
