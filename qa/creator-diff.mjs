#!/usr/bin/env node
/*
 * Creator R1 diff sheets (AC-C5): per template × kit × format, the approved mockup still next to the app's own export, for the Design DA.
 *
 *   MOCKUPS=<dir>  the mockups' `docs/team/mockups/business/templates` (default: extracted from origin/design/business-templates into a temp dir)
 *   OUT=<dir>      where the JPEGs go (default ./creator-diff-out)    ONLY=cr-restock,cr-offer   limit jobs    URL=...  an already running vite server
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
// ITEMS=3: three items per frame (no mockup exists for it: the sheet is the app alone), each with its own kit photo and words.
const N = Number(process.env.ITEMS || 1);
const SET3 = {
  k1: { photos: ['k1-brownies', 'k1-cookies', 'k1-cake2'], items: [['Fudge Brownies', '₹380 box of 4'], ['Double Choc Cookies', '₹480'], ['Eggless Truffle Cake', '₹1,200']] },
  k2: { photos: ['k2-indigo', 'k2-drape', 'k2-redblue'], items: [['Indigo Bandhani Dupatta', '₹1,450'], ['Chanderi Stole', '₹1,850'], ['Block Print Kurta', '₹990']] },
  k3: { photos: ['k3-bridal', 'k3-hand1', 'k3-hand4'], items: [['Bridal Mehendi', '₹2,500'], ['Arabic Hands', '₹600'], ['Feet Design', '₹450']] },
};
// HINDI=1 (with ITEMS=3): Devanagari item names on every kit: proves the item-name role falls back to the Devanagari face (not covered by the kit data)
const HI = process.env.HINDI === '1';
const HI_ITEMS = [['फ़ज ब्राउनीज़ का डिब्बा', '₹380'], ['इंडिगो बांधनी दुपट्टा', '₹1,450'], ['दिसंबर की दुल्हन बुकिंग', '₹5,100 से']];
const KEY = { 'cr-newin': 'newin', 'cr-offer': 'offer', 'cr-restock': 'restock', 'cr-prices': 'prices' };
const stillOf = (t, kit, fmt, i) =>
  ({
    newin: fmt === 'feed45' ? `elegant/newin-${kit}-s${i + 1}.jpg` : `status/newin-${kit}-status.jpg`,
    offer: fmt === 'feed45' ? `elegant/offer-${kit}-feed.jpg` : fmt === 'status916' ? `elegant/offer-${kit}-story.jpg` : null,
    restock: fmt === 'feed45' ? `elegant/restock-${kit}-feed.jpg` : `status/restock-${kit}-status.jpg`,
    prices: fmt === 'feed45' ? `elegant/prices-${kit}.jpg` : `status/prices-${kit}-status.jpg`,
  })[t];

const srv = await serve(5196);
const { browser, page } = await openPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 200)));
await page.goto(srv.url + '/qa/creator-diff.html');
await page.waitForFunction(() => window.creatorDiff, null, { timeout: 60000 });
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const FMTS = { 'cr-newin': ['feed45', 'status916'], 'cr-offer': ['status916', 'feed45'], 'cr-restock': ['status916', 'feed45'], 'cr-prices': ['feed45', 'status916'] };
let n = 0;
for (const job of Object.keys(KEY)) {
  if (only.length && !only.includes(job)) continue;
  for (const kit of ['k1', 'k2', 'k3'])
    for (const fmt of FMTS[job]) {
      const pages = job === 'cr-newin' && fmt === 'feed45' ? (N > 1 ? 2 : 5) : 1;
      for (let i = 0; i < pages; i++) {
        if (N === 1 && job === 'cr-newin' && fmt === 'feed45' && (i === 1 || i === 2 || i === 3)) continue;
        const rel = stillOf(KEY[job], kit, fmt, i);
        const label = `${job} ${kit} ${fmt}${pages > 1 ? ' slide ' + (i + 1) : ''}`;
        const data = await page.evaluate((j) => window.creatorDiff(j), { job, kit, fmt, slide: N === 1 && i === 4 ? 1 : i, // S2: New in = item page + How to order (tail): mockup slides 2–4 (reframes) are gone, slide 5 = the tail
       photos: N > 1 ? SET3[kit].photos.map((x) => ({ b64: photo(x) })) : slots(kit, KEY[job]), still: N > 1 ? null : rel ? still(rel) : null, label: label + (N > 1 ? ` · ${N} items` : ''), n: N, items: N > 1 ? (HI ? HI_ITEMS : SET3[kit].items).map(([name, price]) => ({ name, price })) : undefined });
        fs.writeFileSync(path.join(OUT, `${job}-${kit}-${fmt}${pages > 1 ? '-s' + (i + 1) : ''}${N > 1 ? '-' + (HI ? 'hi' : '') + N + 'items' : ''}.jpg`), Buffer.from(data, 'base64'));
        n++;
      }
    }
}
console.log(`${n} diff sheets in ${OUT}`);
await browser.close();
await srv.close();
