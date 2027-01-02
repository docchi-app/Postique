#!/usr/bin/env node
/*
 * Do saved drafts of the older photo carousels still look the same? The drawn strip of each id, at the default length and 8 slides, with the
 * sample photos, with face photos and with photos moved by hand, hashed in this tree and another (the two must agree):
 *   git worktree add /tmp/x origin/main && ln -s "$PWD/node_modules" /tmp/x/node_modules
 *   node qa/design-engine/faces-same.mjs /tmp/x [--ids w5-inset,w5-over,w5-long-view]
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = fileURLToPath(new URL('../../', import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--ids');
const ids = (at < 0 ? 'w5-inset,w5-over,w5-long-view' : argv.splice(at, 2)[1]).split(',');
const roots = [here, ...argv.map((d) => resolve(d))];
const browser = await chromium.launch();
async function hashes(root) {
  if (root !== here) {
    mkdirSync(join(root, 'qa/design-engine'), { recursive: true });
    for (const f of ['faces-same.ts', 'faces.ts', 'show.html']) copyFileSync(join(here, 'qa/design-engine', f), join(root, 'qa/design-engine', f));
    if (!existsSync(join(root, 'qa/design-engine/faces'))) cpSync(join(here, 'qa/design-engine/faces'), join(root, 'qa/design-engine/faces'), { recursive: true });
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `faces-same-${roots.indexOf(root)}-${process.pid}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  const html = readFileSync(join(here, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'faces-same.ts');
  await page.route('**/faces-same.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/faces-same.html');
  await page.waitForFunction(() => window.api, null, { timeout: 120000 });
  await page.evaluate(() => window.api.fonts());
  const out = {};
  const kinds = await page.evaluate(() => window.api.kinds());
  for (const id of ids)
    for (const long of [false, true])
      for (const kind of kinds) out[`${id}${long ? ' 8 slides' : ''} · ${kind}`] = await page.evaluate(([i, l, k]) => window.api.hash(i, l, k), [id, long, kind]);
  await page.close();
  await server.close();
  return out;
}
const all = [];
for (const r of roots) all.push(await hashes(r));
await browser.close();
let bad = 0;
console.log(['carousel', 'here', ...argv.map(() => 'other')].join('\t'));
for (const key of Object.keys(all[0])) {
  const row = all.map((o) => o[key] ?? '-');
  if (row.some((h) => h !== row[0])) bad++;
  console.log([key, ...row].join('\t'));
}
console.log(`${Object.keys(all[0]).length} rows, ${bad} differ`);
process.exit(bad ? 1 : 0);
