#!/usr/bin/env node
/* Does the thread meet itself? Each thread example without its prints and words, at 3, 5, 8 and 10 slides: every slide must have the pixels of the first,
 * and so must a slide drawn alone (renderSlide), also after a slide is added and one is taken out of the middle. Prints the most levels any pixel is off.
 * The wire's slides differ (each lights one more bulb), so there: a slide alone has its strip pixels; the curve has one height and slope at every join; and between
 * the last column of one slide and the first of the next, each drawn alone, the picture changes no more than between two columns just beside the join. */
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
  const d = JSON.parse(readFileSync(join(root, `qa/design-engine/parts/thread-${kind}.json`), 'utf8'));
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
{
  const d = JSON.parse(readFileSync(join(root, 'qa/design-engine/parts/thread-wire.json'), 'utf8'));
  const out = await page.evaluate(async (d) => {
    const { compileDesign } = await import('/src/engine/design/compile.ts');
    const { wireAt, wirePlace } = await import('/src/engine/design/wire.ts');
    const { renderFrame, STILL_TIME } = await import('/src/engine/render.ts');
    const { renderSlide } = await import('/src/engine/design/slide.ts');
    const { seqOfLength, nextSlide } = await import('/src/engine/seq.ts');
    const t = compileDesign({ ...d, fibres: false, surface: undefined, samples: [], slides: d.slides.map(() => ({ parts: [] })) });
    const [K, H, BY] = [3, 1350, 24];
    const SW = 360 * K;
    const test = (seq) => {
      const n = seq.length + 2;
      const input = { template: t, photos: [], text: {}, accent: d.accent, seq };
      const c = Object.assign(document.createElement('canvas'), { width: SW * n, height: H });
      renderFrame(c, input, STILL_TIME, { x: 0, w: 360 * n });
      const g = c.getContext('2d');
      const slides = [];
      let [ink, alone, bend, step, near] = [0, 0, 0, 0, 0];
      for (let i = 0; i < n; i++) {
        const s = Object.assign(document.createElement('canvas'), { width: SW, height: H });
        renderSlide(s, input, i);
        const a = s.getContext('2d').getImageData(0, 0, SW, H).data;
        const b = g.getImageData(i * SW, 0, SW, H).data;
        for (let k = 0; k < a.length; k++) alone = Math.max(alone, Math.abs(a[k] - b[k]));
        for (let k = 4; k < a.length; k += 4) if (a[k] !== a[a.length - 4]) ink++;
        slides.push(a);
      }
      // Mean change from column x to x + 1, counted from the first column of slide i.
      const jump = (i, x) => {
        const at = (v, y, o) => (v < 0 ? slides[i - 1][(y * SW + SW + v) * 4 + o] : slides[i][(y * SW + v) * 4 + o]);
        let sum = 0;
        for (let y = 0; y < H; y++) for (let o = 0; o < 3; o++) sum += Math.abs(at(x, y, o) - at(x + 1, y, o));
        return sum / H / 3;
      };
      let worst = 0;
      for (let i = 1; i < n; i++) {
        const [a, b] = [wireAt(d.thread, wirePlace(i - 1, n, d.thread)), wireAt(d.thread, wirePlace(i, n, d.thread))];
        bend = Math.max(bend, Math.abs(a.y(360) - b.y(0)), Math.abs(a.slope(360) - b.slope(0)));
        const beside = Math.max(...Array.from({ length: 2 * BY }, (_, k) => k - BY).filter((x) => x !== -1).map((x) => jump(i, x)));
        const here = jump(i, -1);
        if (here - beside > worst || !step) [worst, step, near] = [Math.max(worst, here - beside), here, beside];
      }
      return { n, ink, alone, bend, step, near, ok: ink > 0 && !alone && bend < 1e-9 && worst <= 0.02 };
    };
    const five = seqOfLength(t.seq, 3);
    const more = [...five, nextSlide(t.seq, five)];
    return [1, 3, 6, 8].map((n) => test(seqOfLength(t.seq, n))).concat(test(more), test(more.filter((_, i) => i !== 1)));
  }, d);
  for (const o of out) {
    if (!o.ok) bad++;
    console.log(`${o.ok ? 'ok  ' : 'BAD '} wire ${o.n} slides: alone ${o.alone}, bend ${o.bend.toExponential(1)}, step at a join ${o.step.toFixed(3)}, beside it ${o.near.toFixed(3)}${o.ink ? '' : ', NOTHING DRAWN'}`);
  }
}
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
