#!/usr/bin/env node
/*
 * Creator R1 fix-2 diff sheets for the doc-backed ports (S2b: Offer, Price list): per kit × format, the approved mockup still, then the app at 1 and 3 items (Price list: 3 and 12 rows).
 *
 *   MOCKUPS=<dir>  the mockups' `docs/team/mockups/business/templates` (default: extracted from origin/design/business-templates into a temp dir)
 *   OUT=<dir>      where the JPEGs go (default ./creator-diff-out)    ONLY=cr-offer,cr-prices   limit jobs    URL=...  an already running vite server
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openPage, root, serve } from './creator-lib.mjs';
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

const srv = await serve(5198);
const { browser, page } = await openPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 200)));
await page.goto(srv.url + '/qa/creator-diff-docs.html');
await page.waitForFunction(() => window.creatorSheet, null, { timeout: 60000 });
const only = (process.env.ONLY || 'cr-offer,cr-prices').split(',').filter(Boolean);
const FMTS = { 'cr-offer': process.env.REEL === '1' ? ['reel916'] : ['status916', 'feed45'], 'cr-prices': ['feed45', 'status916'] };
const COUNTS = { 'cr-offer': [1, 3], 'cr-prices': [3, 99] };
let n = 0;
for (const job of only)
  for (const kit of ['k1', 'k2', 'k3'])
    for (const fmt of FMTS[job]) {
      const rel = stillOf(KEY[job], kit, fmt, 0);
      const label = `${job} ${kit} ${fmt}`;
      const data = await page.evaluate((j) => window.creatorSheet(j), { job, kit, fmt, photos: slots(kit, KEY[job]), still: rel ? still(rel) : null, times: [2.4, 5.2, 8.6], counts: process.env.HINDI === '1' ? [3] : COUNTS[job], hindi: process.env.HINDI === '1', label: process.env.HINDI === '1' ? label + ' · Devanagari item names' : label });
      fs.writeFileSync(path.join(OUT, `${job}-${kit}-${fmt}${process.env.HINDI === '1' ? '-hi3items' : ''}.jpg`), Buffer.from(data, 'base64'));
      n++;
    }
console.log(`${n} diff sheets in ${OUT}`);
await browser.close();
await srv.close();
