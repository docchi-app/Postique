#!/usr/bin/env node
/* What fog costs when a post is saved: every slide of t-fog.json drawn at 1080 × 1350 and made a JPEG, with and without fog, by turns, each in a new page.
 * node qa/design-engine/fog/time.mjs [runs, default 3]   Only on an idle machine. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const design = JSON.parse(readFileSync(new URL('./t-fog.json', import.meta.url), 'utf8'));
const bare = structuredClone(design);
for (const s of bare.slides) for (const p of s.parts) delete p.fog;
const server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const all = { fog: [], none: [] };
try {
  for (let r = 0; r <= Number(process.argv[2] ?? 3); r++) for (const [name, d] of r % 2 ? [['fog', design], ['none', bare]] : [['none', bare], ['fog', design]]) {
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
    await page.waitForFunction(() => window.api, null, { timeout: 30000 });
    await page.evaluate(() => window.api.fonts());
    const t = await page.evaluate(async (d) => {
      const { draw } = await import('/qa/design-engine/show.ts');
      const { compileDesign } = await import('/src/engine/design/compile.ts');
      const { renderSlide } = await import('/src/engine/design/slide.ts');
      const { input, n } = await draw(compileDesign(d), 'en', 0.1);
      // Fresh pictures, so nothing kept from the small drawing helps.
      const photos = input.photos.map((p) => { const c = document.createElement('canvas'); [c.width, c.height] = [p.w, p.h]; c.getContext('2d').drawImage(p.el, 0, 0); c.getContext('2d').getImageData(0, 0, 1, 1); return { ...p, el: c }; });
      const c = document.createElement('canvas');
      [c.width, c.height] = [1080, 1350];
      let [paint, jpeg] = [0, 0];
      for (let i = 0; i < n; i++) {
        const a = performance.now();
        renderSlide(c, { ...input, photos }, i);
        c.getContext('2d').getImageData(0, 0, 1, 1);
        const b = performance.now();
        await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.95));
        paint += b - a;
        jpeg += performance.now() - b;
      }
      return { paint: Math.round(paint), jpeg: Math.round(jpeg), total: Math.round(paint + jpeg) };
    }, d);
    await page.close();
    // The first round warms up the browser and the server.
    if (r) all[name].push(t);
    if (r) console.log(name, JSON.stringify(t));
  }
} finally {
  await browser.close();
  await server.close();
}
const mid = (l) => l.map((t) => t.total).sort((a, b) => a - b)[l.length >> 1];
console.log(`5 slides, middle of ${all.fog.length}: ${mid(all.fog)} ms with fog, ${mid(all.none)} without: ${((mid(all.fog) / mid(all.none) - 1) * 100).toFixed(1)}% more`);
