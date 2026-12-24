#!/usr/bin/env node
/*
 * Does the ground run on over the joins? node qa/design-engine/drift.mjs design.json …
 * At 3, 5, 8 and 10 slides, and after a slide is added and one is taken out: each slide alone against the whole strip, on the 40 px either side of every join.
 * Prints the most different pixel (0 = no drift). Prints and words are left out.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.route('**/drift.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/drift.html');
  for (const f of process.argv.slice(2)) {
    const rows = await page.evaluate(async (d) => {
      const at = (p) => import('/src/engine/' + p);
      const [{ compileDesign }, { renderSlide }, { renderFrame, STILL_TIME }, q, s] = await Promise.all([at('design/compile.ts'), at('design/slide.ts'), at('render.ts'), at('seq.ts'), at('samples.ts')]);
      for (const x of d.slides) x.parts = x.parts.filter((p) => p.kind === 'sheet');
      const t = compileDesign({ ...d, samples: d.samples });
      const spec = t.seq;
      const seqs = [3, 5, 8, 10].map((n) => ['' + n, q.seqOfLength(spec, n - 2)]);
      const five = seqs[1][1];
      seqs.push(['5 + 1', [...five, q.nextSlide(spec, five)]], ['5 - 1', five.filter((_, i) => i !== 1)]);
      const out = [];
      for (const [name, seq] of seqs) {
        const ids = q.samplesOf(t, seq);
        await Promise.all(ids.map((i) => s.loadSample(i, 'full', true)));
        const input = { template: t, photos: ids.map((i) => s.sampleImg(i, 'full')), text: q.seqText(t, seq, 'en'), accent: t.accents[0], watermark: false, seq };
        const n = q.seqPages(spec, seq);
        const strip = document.createElement('canvas');
        [strip.width, strip.height] = [n * 1080, 1350];
        renderFrame(strip, input, STILL_TIME, { x: 0, w: n * 360 });
        const g = strip.getContext('2d');
        let most = 0;
        for (let i = 0; i < n; i++) {
          const c = document.createElement('canvas');
          [c.width, c.height] = [1080, 1350];
          renderSlide(c, input, i);
          for (const x of [0, 1040]) {
            const [a, b] = [c.getContext('2d').getImageData(x, 0, 40, 1350).data, g.getImageData(i * 1080 + x, 0, 40, 1350).data];
            for (let k = 0; k < a.length; k++) most = Math.max(most, Math.abs(a[k] - b[k]));
          }
        }
        out.push([name, most]);
      }
      return out;
    }, JSON.parse(readFileSync(f, 'utf8')));
    bad += rows.filter((r) => r[1]).length;
    console.log(f.split('/').pop(), rows.map(([n, m]) => `${n}: ${m}`).join(', '));
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = bad ? 1 : 0;
