/* Shared by the Creator QA scripts (creator-check, creator-diff, creator-b0): Chromium (proxy-aware), and a vite server unless URL is given. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** `{ url, close }`: the server in URL, else a vite dev server of this repo on `port`. */
export async function serve(port) {
  if (process.env.URL) return { url: process.env.URL, close: async () => {} };
  const { createServer } = await import('vite');
  const server = await createServer({ root, logLevel: 'error', server: { port, host: '127.0.0.1' } });
  await server.listen();
  return { url: server.resolvedUrls.local[0].replace(/\/$/, ''), close: () => server.close() };
}

/** A Chromium page (through the agent proxy when there is one) that collects page errors. */
export async function openPage() {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return { browser, page, errors };
}
