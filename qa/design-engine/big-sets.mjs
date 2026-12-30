#!/usr/bin/env node
/*
 * The waiting big-set designs (WAITING) with test and real photos.
 *   node qa/design-engine/big-sets.mjs gaps [ids…]   room left beside each photo that crosses a join, over all test faces
 *   node qa/design-engine/big-sets.mjs turn <id> <n> <folder>   the strip with test faces, turn n
 *   node qa/design-engine/big-sets.mjs spots <id>   where each sample landed
 *   node qa/design-engine/big-sets.mjs picture <id> <file.jpg> [0,18,10] [width]   strips one under another: 0 samples, n test faces
 *   node qa/design-engine/big-sets.mjs sets <id>    the slides used for 1 to 18 photos
 * A report, not a pass or fail.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('../../', import.meta.url));
const [what = 'gaps', ...args] = process.argv.slice(2);
const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `big-sets-${process.pid}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
const html = readFileSync(join(root, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'big-sets.ts');
await page.route('**/big-sets.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/big-sets.html');
await page.waitForFunction(() => window.api, null, { timeout: 120000 });
await page.evaluate(() => window.api.fonts());
const run = (name, ...a) => page.evaluate(([n, x]) => window.api[n](...x), [name, a]);

const save = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
if (what === 'gaps') for (const line of await run('gaps', args)) console.log(line);
if (what === 'turn') { mkdirSync(args[2], { recursive: true }); save(join(args[2], `${args[0]}-${args[1]}.jpg`), await run('turn', args[0], Number(args[1]))); }

if (what === 'spots') for (const line of await run('spots', args[0])) console.log(line);
if (what === 'sets') for (const line of await run('sets', args[0])) console.log(line);
if (what === 'picture') save(args[1], await run('picture', args[0], (args[2] ?? '0,18,10').split(',').map(Number), Number(args[3] ?? 2400)));

await browser.close();
await server.close();
