#!/usr/bin/env node
/*
 * The app's designs saved with the real Save button: is every slide there, full size, in order, not blank, and the same as the design's own strip?
 *   npx vite preview --port 4173 &
 *   node qa/design-engine/app-saves.mjs [id part,id part] [--shots folder]      (URL: the built app; TIMES=1 prints how long each stage takes)
 * The strip is drawn by show.ts at the saved size, with the same photos and the app's own crops (the last number compares with the crops set by hand for the examples), the pictures are compared as pixels. JPEG alone moves a pixel by a few steps of 255.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : undefined;
if (shots) mkdirSync(shots, { recursive: true });
const want = (args[0] ?? '').split(',');
const app = process.env.URL || 'http://localhost:4173';
const designs = FILES.filter((f) => f.includes('templates')).map((f) => JSON.parse(readFileSync(f, 'utf8'))).filter((d) => want.some((w) => d.id.includes(w)));
const root = new URL('../../', import.meta.url);
const full = new URL('public/samples/full/', root);
const server = await createServer({ root: fileURLToPath(root), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const dev = server.resolvedUrls.local[0];
const browser = await chromium.launch();
let bad = 0;
const line = (ok, s) => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${s}`));

/** Preview, Save sheet, no video, make, download. */
async function saveAll(page, dir) {
  const got = [];
  page.on('download', (d) => got.push(d));
  await page.locator('.v2-top .v2-preview').click();
  await page.locator('.pv-actions .primary').click();
  const make = page.locator('.sheet-body .primary.wide');
  await make.waitFor();
  const vid = page.locator('button.kind.tick[aria-checked=true]', { hasText: 'Swipe video' });
  if (await vid.count()) await vid.click();
  if (!/save|make/i.test(await make.innerText())) throw new Error('the Save sheet says ' + (await make.innerText()));
  await make.click();
  await page.waitForSelector('.sheet-body .result', { timeout: 70000 });
  await page.locator('.sheet-body .secondary.wide').click();
  for (let last = -1; got.length !== last; ) { last = got.length; await page.waitForTimeout(2500); }
  const out = [];
  for (const d of got) { const f = join(dir, d.suggestedFilename()); await d.saveAs(f); out.push(f); }
  return out;
}

async function run(d) {
  const from = Date.now();
  const at = (what) => process.env.TIMES && console.log(`     ${d.id} ${what} at ${((Date.now() - from) / 1000).toFixed(1)} s`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true });
  try {
    const ref = await ctx.newPage();
    const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(new URL('index.html', root), 'utf8'))?.[0] ?? '';
    await ref.route('**/show.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
    await ref.goto(dev + 'qa/design-engine/show.html');
    await ref.waitForFunction(() => window.api, null, { timeout: 20000 });
    await ref.evaluate(() => window.api.fonts());
    const photos = await ref.evaluate((x) => window.api.files(x), d);
    const page = await ctx.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => line(false, `${d.id} page error ${e.message.slice(0, 90)}`));
    await page.goto(app);
    await page.locator('.grid .card', { has: page.getByText(d.name, { exact: true }) }).first().click();
    await page.locator('.v2 .preview-canvas canvas').first().waitFor();
    // The app saves only the person's own photos, so the design's example photos go in as files, in their order.
    await page.locator('input[type=file][multiple]').first().setInputFiles(photos.map((f, i) => ({ name: `${i}.webp`, mimeType: 'image/webp', buffer: readFileSync(new URL(f + '.webp', full)) })));
    await page.waitForTimeout(5000);
    const files = await saveAll(page, mkdtempSync(join(tmpdir(), 'app-saves-')));
    at('saved');
    const n = d.slides.length;
    if (shots) files.forEach((f, i) => writeFileSync(join(shots, `${d.id}-${i + 1}.jpg`), readFileSync(f)));
    const nums = files.map((f) => Number(/-(\d+)\.jpg$/.exec(f)?.[1]));
    line(files.length === n && nums.every((x, i) => x === i + 1), `${d.id}: ${files.length} of ${n} files, numbered ${nums}`);
    at('strip page ready');
    const res = await ref.evaluate(async ([d, urls]) => {
      const W = 2160, H = 2700;
      const strip = await window.api.strip(d, 6, true), byHand = await window.api.strip(d, 6, false);
      const px = (src, x = 0) => { const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.drawImage(src, -x, 0); return c.getImageData(0, 0, W, H).data; };
      const mean = (a, b) => { let s = 0; for (let q = 0; q < a.length; q++) if (q % 4 < 3) s += Math.abs(a[q] - b[q]); return s / (a.length * 0.75); };
      const small = (src, x = 0) => { const c = new OffscreenCanvas(90, 113).getContext('2d', { willReadFrequently: true }); c.drawImage(src, x, 0, W, H, 0, 0, 90, 113); return c.getImageData(0, 0, 90, 113).data; };
      const all = urls.map((_, j) => small(strip, j * W));
      const out = [];
      for (const [i, u] of urls.entries()) {
        const bmp = await createImageBitmap(await (await fetch(u)).blob());
        const a = px(bmp), b = px(strip, i * W);
        // The "Made with Postique" line on the last slide is not the design's.
        if (i === urls.length - 1) for (const p of [a, b]) for (let y = 2540; y < H; y++) p.fill(0, (y * W + 1400) * 4, (y + 1) * W * 4);
        const crop = mean(small(bmp), small(byHand, i * W));
        let far = 0, box = [W, H, 0, 0], sum = 0, sq = 0;
        for (let q = 0; q < a.length; q += 4) {
          const m = Math.max(Math.abs(a[q] - b[q]), Math.abs(a[q + 1] - b[q + 1]), Math.abs(a[q + 2] - b[q + 2]));
          if (m > 40) { far++; const x = (q / 4) % W, y = Math.floor(q / 4 / W); box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; }
          sum += a[q + 1]; sq += a[q + 1] ** 2;
        }
        const N = a.length / 4;
        const own = small(bmp);
        const near = all.map((o) => mean(own, o));
        out.push({ crop, w: bmp.width, h: bmp.height, mean: mean(a, b), far: (far / N) * 100, box: far ? box : null, spread: Math.sqrt(sq / N - (sum / N) ** 2), like: near.indexOf(Math.min(...near)) + 1 });
      }
      return out;
    }, [d, files.map((f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64'))]);
    at('compared');
    res.forEach((r, i) => line(r.w === 2160 && r.h === 2700 && r.spread > 3 && r.like === i + 1 && r.far < 0.3, `${d.id} slide ${i + 1}: ${r.w}x${r.h}, spread ${r.spread.toFixed(0)}, most like strip slide ${r.like}, mean difference ${r.mean.toFixed(2)} of 255, ${r.far.toFixed(3)} % far off${r.box ? ' in ' + r.box : ''}; from the hand-set crops: ${r.crop.toFixed(1)}`));
  } catch (e) { line(false, `${d.id}: ${e.message.split('\n')[0]}`); }
  await ctx.close().catch(() => undefined);
}
const jobs = [...designs];
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
await browser.close();
await server.close();
console.log(bad ? bad + ' failed' : 'all ok');
process.exit(bad ? 1 : 0);
