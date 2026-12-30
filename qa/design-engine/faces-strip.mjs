#!/usr/bin/env node
/*
 * Whole strips as pictures, to look at: one jpg per design and kind of photo, the first id above the second.
 *   node qa/design-engine/faces-strip.mjs <folder> w5-inset,w5-inset-b [--kinds "samples;faces 0"] [--slides 8] [--words long|none] [--few 3] [--cover] [--keys]
 * --cover: only the first slide of the last id, at phone size. --keys: print the words' names.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('../../', import.meta.url));
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i < 0 ? def : argv.splice(i, 2)[1]; };
const flag = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && !!argv.splice(i, 1); };
const kinds = opt('kinds', 'samples').split(';');
const [slides, words, few] = [Number(opt('slides', 0)), opt('words', 'sample'), Number(opt('few', 0))];
const cover = flag('cover');
const out = resolve(argv.shift());
mkdirSync(out, { recursive: true });
const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `faces-strip-${process.pid}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
const html = readFileSync(join(root, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'faces-same.ts');
await page.route('**/faces-same.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/faces-same.html');
await page.waitForFunction(() => window.api, null, { timeout: 120000 });
await page.evaluate(() => window.api.fonts());
for (const group of argv) {
  const ids = group.split(',');
  for (const kind of kinds) {
    const urls = [];
    for (const id of cover ? ids.slice(-1) : ids) urls.push(await page.evaluate(([i, s, k, w, f]) => window.api.url(i, s, k, w, f), [id, slides, kind, words, few]));
    const p = await browser.newPage({ viewport: { width: 360, height: 450 } });
    const gap = 10;
    await p.setContent(`<style>body{margin:0;background:#fff}img{display:block}img+img{margin-top:${gap}px}</style>${urls.map((u) => `<img src="${u}">`).join('')}`);
    await p.waitForFunction(() => [...document.images].every((i) => i.complete));
    const size = await p.evaluate(() => ({ width: document.images[0].naturalWidth, height: document.images[0].naturalHeight }));
    await p.setViewportSize(cover ? { width: 360, height: 450 } : { width: size.width, height: size.height * urls.length + gap * (urls.length - 1) });
    const name = [ids.at(-1), kind.replace(' ', ''), slides && `${slides}slides`, words !== 'sample' && `${words}words`, few && `${few}photos`, cover && 'cover'].filter(Boolean).join('-');
    await p.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', quality: 80 });
    await p.close();
    console.log(join(out, name + '.jpg'));
  }
}
await browser.close();
await server.close();
