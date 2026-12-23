#!/usr/bin/env node
/*
 * Judges a design: node qa/design-engine/judge.mjs my-design.json   Exit 1 when it fails.
 * NOT WORKING YET: loading faults.ts in the page stops with "'__vite__injectQuery' has already been declared"; its rules have never run.
 * Written so far: photo shapes and faces. Still to come: weak contrast, long Hindi, same slide again, lookalike, word on a join.
 * --samples: leave the face rules out of the verdict (they are still printed).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!file) throw new Error('Give a design file: node qa/design-engine/judge.mjs my-design.json');
const design = JSON.parse(readFileSync(file, 'utf8'));

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let failed = true;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  const wrong = validateDesign(design);
  const { shape, face } = wrong.length ? { shape: [], face: [] } : await page.evaluate((d) => window.api.faults(d), design);
  failed = !!(wrong.length || shape.length || (face.length && !process.argv.includes('--samples')));
  console.log(failed ? 'FAIL' : 'ok  ', file);
  for (const l of [...wrong, ...shape, ...face]) console.log('     ' + l);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
