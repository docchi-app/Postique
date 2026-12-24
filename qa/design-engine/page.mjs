/* The test page (show.html) in a browser, with the app's own fonts. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

export async function openShow() {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  return { page, close: async () => (await browser.close(), await server.close()) };
}

/** The face finder's own files, which the site takes from a CDN. */
export const finderFiles = (page) => page.route('https://cdn.jsdelivr.net/npm/@mediapipe/**', (r) => r.fulfill({ path: fileURLToPath(new URL(`../../node_modules/@mediapipe/tasks-vision/wasm/${r.request().url().split('/').pop()}`, import.meta.url)), headers: { 'access-control-allow-origin': '*' } }));
