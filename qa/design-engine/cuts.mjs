#!/usr/bin/env node
/*
 * Which faces do the designs cut, with ordinary family photos? node qa/design-engine/cuts.mjs [files…] [--known] [--all]
 * One line per cut: join (between two slides), edge (its own print's edge), end (the first or last slide's edge), under (something lies on it).
 * No file: the designs the app ships. --known: the engine is told every face, also the ones the app's finder missed. --off: before the finder has answered.
 */
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const given = args.filter((a) => !a.startsWith('--'));
const files = given.length ? given : FILES.filter((f) => f.includes('/templates/'));

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let total = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  await page.evaluate((m) => (window.facesMode = m), args.includes('--known') ? 'known' : args.includes('--off') ? 'off' : 'app');
  for (const f of files) {
    const { faces, cut } = await page.evaluate((d) => window.api.cuts(d), JSON.parse(readFileSync(f, 'utf8')));
    total += cut.length;
    const by = (h) => cut.filter((c) => c.how === h).length;
    console.log(`${basename(f, '.json')}: ${faces} faces, cut by a join ${by('join')}, an edge ${by('edge')}, the end ${by('end')}, under something ${by('under')}`);
    for (const c of cut) console.log(`   ${c.how.padEnd(5)} slide ${c.slides.padEnd(4)} ${(c.photo + ' #' + c.face).padEnd(20)} ${String(Math.round(c.part * 100)).padStart(3)}% ${c.core ? 'EYES ' : '     '} face ${c.w} wide, ${c.known ? 'known' : 'not known'}; ${c.note}`);
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${total} cuts`);
