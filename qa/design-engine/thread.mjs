#!/usr/bin/env node
/* Does the thread meet itself? Each thread example without its prints and words, at 3, 5, 8 and 10 slides: every slide must have the pixels of the first,
 * and so must a slide drawn alone (renderSlide), also after a slide is added and one is taken out of the middle. Prints the most levels any pixel is off. */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), 'design-thread'), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
let bad = 0;
for (const kind of ['cord', 'road', 'ribbon', 'stitch']) {
  const d = JSON.parse(readFileSync(join(root, `qa/design-engine/designs/thread-${kind}.json`), 'utf8'));
  const out = await page.evaluate(async (d) => {
    const { compileDesign } = await import('/src/engine/design/compile.ts');
    const { renderFrame, STILL_TIME } = await import('/src/engine/render.ts');
    const { renderSlide } = await import('/src/engine/design/slide.ts');
    const { seqOfLength, nextSlide } = await import('/src/engine/seq.ts');
    const t = compileDesign({ ...d, fibres: false, surface: undefined, samples: [], slides: d.slides.map(() => ({ parts: [] })) });
    const K = 3;
    const test = (seq) => {
      const n = seq.length + 2;
      const input = { template: t, photos: [], text: {}, accent: d.accent, seq };
      const c = Object.assign(document.createElement('canvas'), { width: 360 * K * n, height: 450 * K });
      renderFrame(c, input, STILL_TIME, { x: 0, w: 360 * n });
      const g = c.getContext('2d');
      const px = (i) => g.getImageData(i * 360 * K, 0, 360 * K, 450 * K).data;
      const first = px(0);
      let ink = 0;
      for (let k = 4; k < first.length; k += 4) if (first[k] !== first[0]) ink++;
      const off = (b) => { let m = 0; for (let k = 0; k < b.length; k++) m = Math.max(m, Math.abs(b[k] - first[k])); return m; };
      let [strip, alone] = [0, 0];
      for (let i = 0; i < n; i++) {
        strip = Math.max(strip, off(px(i)));
        const s = Object.assign(document.createElement('canvas'), { width: 360 * K, height: 450 * K });
        renderSlide(s, input, i);
        alone = Math.max(alone, off(s.getContext('2d').getImageData(0, 0, s.width, s.height).data));
      }
      return { n, ink, strip, alone };
    };
    const five = seqOfLength(t.seq, 3);
    const more = [...five, nextSlide(t.seq, five)];
    return [1, 3, 6, 8].map((n) => test(seqOfLength(t.seq, n))).concat(test(more), test(more.filter((_, i) => i !== 1)));
  }, d);
  for (const o of out) {
    if (!o.ink || o.strip || o.alone) bad++;
    console.log(`${kind} ${o.n} slides: strip ${o.strip}, alone ${o.alone}${o.ink ? '' : ', NOTHING DRAWN'}`);
  }
}
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
