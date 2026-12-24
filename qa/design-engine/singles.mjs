#!/usr/bin/env node
/* One picture per set of photos, as the app shows a person's own files (its face finder run on them).
 * node qa/design-engine/singles.mjs <out folder> [scale] design.json=photo+photo,photo+photo …   ('' = the design's own samples; :hindi, :bare after a set) */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const [out, scale, ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  for (const job of jobs) {
    const [file, sets = ''] = job.split('=');
    for (const [i, set] of sets.split(',').entries()) {
      const d = JSON.parse(readFileSync(file, 'utf8'));
      const [photos, how] = set.split(':');
      if (photos) d.samples = photos.split('+');
      for (const s of d.slides) {
        if (how === 'bare') s.parts = s.parts.filter((p) => p.kind !== 'word');
        if (how === 'hindi') for (const p of s.parts) if (p.kind === 'word') p.text = { ...p.text, en: p.text.hindi };
      }
      const url = await page.evaluate(async ([d, k]) => (await window.api.strip(d, k, true)).toDataURL('image/jpeg', 0.86), [d, Number(scale)]);
      writeFileSync(join(out, `${basename(file, '.json')}-${i}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
} finally {
  await browser.close();
  await server.close();
}
