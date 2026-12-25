#!/usr/bin/env node
/* The faces only designs use (src/engine/design/latin.ts): right on the canvas and in the saved file, also offline; a save stops when a face cannot be had.
 *   node qa/design-engine/latin.mjs [folder for pictures] */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url)), out = process.argv[2];
const all = ['poster', 'narrow', 'finger'].map((f) => [f, JSON.parse(readFileSync(`${root}qa/design-engine/faces-latin/${f}.json`, 'utf8'))]);
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch(), ctx = await browser.newContext(), page = await ctx.newPage();
const asked = []; let block = false, bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.route('**/fonts/design/*', (r) => (asked.push(r.request().url().split('/').pop()), block ? r.abort() : r.continue()));
const link = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(root + 'index.html', 'utf8'))[0];
const html = readFileSync(root + 'qa/design-engine/show.html', 'utf8').replace('<!--fonts-->', link).replace('show.ts', 'latin.ts');
await page.route('**/latin.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/latin.html');
await page.waitForFunction(() => window.latin, null, { timeout: 20000 });
await page.evaluate(() => window.latin.fonts());
say(!asked.length, 'nothing fetched before a design uses a face');
for (const [f, d] of all) {
  const call = (k, a) => page.evaluate(([k, a]) => window.latin[k](a), [k, a]);
  const wrong = await call('problems', d);
  say(!wrong.length, `${f}: design is valid ${wrong.join(' ')}`);
  block = true;
  asked.length = 0;
  await call('open', d);
  await page.waitForTimeout(300);
  say((await call('save', d.id)).startsWith('stopped'), `${f}: file blocked, no picture is saved`);
  const standIn = await call('screen', d.id);
  block = false;
  const saved = await call('save', d.id);
  say(!saved.startsWith('stopped'), `${f}: saved once the file can be had`);
  const seen = await call('screen', d.id);
  say(seen !== standIn, `${f}: the screen draws the face, not the stand-in`);
  say(new Set(asked).size === 1, `${f}: only its own file asked for (${[...new Set(asked)]})`);
  await ctx.setOffline(true);
  say((await call('save', d.id)) === saved && (await call('screen', d.id)) === seen, `${f}: same screen and same files with the network off`);
  if (out) mkdirSync(out, { recursive: true }), writeFileSync(`${out}/face-${f}.jpg`, Buffer.from((await call('shot', d.id)).split(',')[1], 'base64')), writeFileSync(`${out}/saved-${f}.jpg`, Buffer.from((await call('file', d.id)).split(',')[1], 'base64'));
  await ctx.setOffline(false);
}
await browser.close(); await server.close();
process.exit(bad ? 1 : 0);
