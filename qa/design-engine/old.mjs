#!/usr/bin/env node
/*
 * Did old carousels change? One pixel hash per carousel (default and longest, English and Hindi), in this tree and another:
 *   git worktree add /tmp/x origin/main && ln -s "$PWD/node_modules" /tmp/x/node_modules
 *   node qa/design-engine/old.mjs /tmp/x
 * --part 1/3: only every third carousel, from the first (run the parts side by side).
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = fileURLToPath(new URL('../../', import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--part');
const [part, parts] = at < 0 ? [1, 1] : argv.splice(at, 2)[1].split('/').map(Number);
const roots = [here, ...argv.map((d) => resolve(d))];
const browser = await chromium.launch();
async function hashes(root) {
  if (root !== here) {
    mkdirSync(join(root, 'qa/design-engine'), { recursive: true });
    for (const f of ['old.ts', 'show.html']) copyFileSync(join(here, 'qa/design-engine', f), join(root, 'qa/design-engine', f));
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `design-old-${roots.indexOf(root)}-${part}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  const html = readFileSync(join(here, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'old.ts');
  await page.route('**/old.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/old.html');
  await page.waitForFunction(() => window.api, null, { timeout: 120000 });
  await page.evaluate(() => window.api.fonts());
  const out = {};
  for (const id of (await page.evaluate(() => window.api.ids())).filter((_, i) => i % parts === part - 1))
    for (const [name, long, hindi] of [['', false, false], [' long', true, false], [' hindi', false, true]])
      out[id + name] = await page.evaluate(([i, l, h]) => window.api.hash(i, l, h), [id, long, hindi]);
  await page.close();
  await server.close();
  return out;
}
const all = [];
for (const r of roots) all.push(await hashes(r));
await browser.close();
const keys = [...new Set(all.flatMap((o) => Object.keys(o)))];
console.log(['carousel', 'here', ...argv.map((d) => d.split('/').pop())].join('\t'));
let bad = 0;
for (const key of keys) {
  const row = all.map((o) => o[key] ?? '-');
  if (row.some((h) => h !== row[0])) bad++;
  console.log([key, ...row].join('\t'));
}
console.log(`${keys.length} rows, ${bad} differ`);
process.exit(bad ? 1 : 0);
