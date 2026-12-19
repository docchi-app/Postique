#!/usr/bin/env node
/*
 * Creator R1 diff sheets (AC-C5): per template × kit × format, the approved mockup still next to the app's own export, for the Design DA.
 *
 *   MOCKUPS=<dir>  the mockups' `docs/team/mockups/business/templates` (default: extracted from origin/design/business-templates into a temp dir)
 *   OUT=<dir>      where the JPEGs go (default ./creator-diff-out)    ONLY=cr-restock,cr-offer   limit jobs    URL=...  an already running vite server
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let M = process.env.MOCKUPS;
if (!M) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creator-mockups-'));
  const base = 'docs/team/mockups/business/templates';
  const tar = execFileSync('git', ['archive', 'origin/design/business-templates', `${base}/elegant`, `${base}/status`, `${base}/_renderer/photos`], { cwd: root, maxBuffer: 1 << 30 });
  execFileSync('tar', ['-x', '-C', tmp], { input: tar });
  M = path.join(tmp, base);
}
const OUT = path.resolve(process.env.OUT || 'creator-diff-out');
fs.mkdirSync(OUT, { recursive: true });
const b64 = (p) => fs.readFileSync(p).toString('base64');
const photo = (n) => b64(path.join(M, '_renderer/photos/use', n + '.jpg'));
const still = (rel) => (fs.existsSync(path.join(M, rel)) ? b64(path.join(M, rel)) : null);

// The mockups' own photo lists (_renderer/photos.js) and file names.
const P = {
  k1: { newin: [['k1-cake2', 50, 58]], offer: [['k1-cake2', 50, 60], ['k1-cookies'], ['k1-brownies', 50, 45]], restock: [['k1-brownies', 50, 40]], prices: [['k1-plate']] },
  k2: { newin: [['k2-indigo', 45]], offer: [['k2-drape', 50, 40], ['k2-indigo'], ['k2-redblue']], restock: [['k2-indigo', 40]], prices: [['k2-shop', 50, 55]] },
  k3: { newin: [['k3-hands', 50, 55]], offer: [['k3-hand1'], ['k3-hand4'], ['k3-hand3']], restock: [['k3-bridal', 50, 42]], prices: [['k3-hand4', 50, 50]] },
};
const slots = (kit, t) => P[kit][t].map(([n, fx, fy]) => ({ b64: photo(n), fx, fy }));
const KEY = { 'cr-newin': 'newin', 'cr-offer': 'offer', 'cr-restock': 'restock', 'cr-prices': 'prices' };
const stillOf = (t, kit, fmt, i) =>
  ({
    newin: fmt === 'feed45' ? `elegant/newin-${kit}-s${i + 1}.jpg` : `status/newin-${kit}-status.jpg`,
    offer: fmt === 'feed45' ? `elegant/offer-${kit}-feed.jpg` : fmt === 'status916' ? `elegant/offer-${kit}-story.jpg` : null,
    restock: fmt === 'feed45' ? `elegant/restock-${kit}-feed.jpg` : `status/restock-${kit}-status.jpg`,
    prices: fmt === 'feed45' ? `elegant/prices-${kit}.jpg` : `status/prices-${kit}-status.jpg`,
  })[t];

let url = process.env.URL;
let server = null;
if (!url) {
  const { createServer } = await import('vite');
  server = await createServer({ root, logLevel: 'error', server: { port: 5196, host: '127.0.0.1' } });
  await server.listen();
  url = server.resolvedUrls.local[0].replace(/\/$/, '');
}
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 200)));
await page.goto(url + '/qa/creator-diff.html');
await page.waitForFunction(() => window.creatorDiff, null, { timeout: 60000 });
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const FMTS = { 'cr-newin': ['feed45', 'status916'], 'cr-offer': ['status916', 'feed45'], 'cr-restock': ['status916', 'feed45'], 'cr-prices': ['feed45', 'status916'] };
let n = 0;
for (const job of Object.keys(KEY)) {
  if (only.length && !only.includes(job)) continue;
  for (const kit of ['k1', 'k2', 'k3'])
    for (const fmt of FMTS[job]) {
      const pages = job === 'cr-newin' && fmt === 'feed45' ? 5 : 1;
      for (let i = 0; i < pages; i++) {
        const rel = stillOf(KEY[job], kit, fmt, i);
        const label = `${job} ${kit} ${fmt}${pages > 1 ? ' slide ' + (i + 1) : ''}`;
        const data = await page.evaluate((j) => window.creatorDiff(j), { job, kit, fmt, slide: i, photos: slots(kit, KEY[job]), still: rel ? still(rel) : null, label });
        fs.writeFileSync(path.join(OUT, `${job}-${kit}-${fmt}${pages > 1 ? '-s' + (i + 1) : ''}.jpg`), Buffer.from(data, 'base64'));
        n++;
      }
    }
}
console.log(`${n} diff sheets in ${OUT}`);
await browser.close();
await server?.close();
