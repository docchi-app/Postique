#!/usr/bin/env node
/*
 * B2 (cr-offer, cr-prices) render dump: node qa/creator-b2.mjs <outdir> [offer|prices] — draws the stills the mockups have (3 kits × formats) so they can be put
 * beside the mockup JPEGs. Needs a vite dev server (URL) and the mockups checkout (MOCK), see creator-b2-lib.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open, render, PHOTOS, WORDS, PRICELISTS } from './creator-b2-lib.mjs';
const out = process.argv[2] || 'out';
const which = process.argv[3] || 'offer';
mkdirSync(out, { recursive: true });
const h = await open();
let n = 0;
if (which === 'offer') {
  for (const kit of ['k1', 'k2', 'k3']) {
    for (const [fmt, id, name] of [['status916', 'cr-offer', 'story'], ['feed45', 'cr-offer-feed45', 'feed'], ['reel916', 'cr-offer-reel916', 'reelcut']]) {
      const r = await render(h, { tpl: id, job: 'cr-offer', kit, fmt, photos: PHOTOS.offer[kit], text: WORDS.offer[kit], t: 99 });
      writeFileSync(join(out, `offer-${kit}-${name}.jpg`), Buffer.from(r.jpg, 'base64'));
      console.log('ok', kit, name, r.marks.length, 'marks');
      n++;
    }
  }
}
if (which === 'prices') {
  for (const kit of ['k1', 'k2', 'k3']) {
    for (const [fmt, id, name] of [['feed45', 'cr-prices', 'feed'], ['status916', 'cr-prices-status916', 'story']]) {
      const r = await render(h, { tpl: id, job: 'cr-prices', kit, fmt, photos: PHOTOS.prices[kit], priceLists: PRICELISTS[kit], t: 99 });
      writeFileSync(join(out, `prices-${kit}-${name}.jpg`), Buffer.from(r.jpg, 'base64'));
      console.log('ok', kit, name, r.w + 'x' + r.h, r.marks.length, 'marks');
      n++;
    }
  }
}
if (which === 'reel') {
  // frames of the Offer Reel on the no-music plan (0.4 s beat, 6 bars = 9.6 s: drop at 1.6 s, end card from 8.0 s)
  const ts = [1.6, 2.0, 3.2, 7.6, 8.0, 8.1, 8.2, 8.4, 8.8, 9.0, 9.2, 9.5];
  for (const kit of ['k1', 'k2', 'k3']) {
    for (const t of ts) {
      const r = await render(h, { tpl: 'cr-offer-reel916', job: 'cr-offer', kit, fmt: 'reel916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], t });
      writeFileSync(join(out, `reel-${kit}-${String(Math.round(t * 100)).padStart(4, '0')}.jpg`), Buffer.from(r.jpg, 'base64'));
      n++;
    }
  }
}
console.log(n, 'frames; page errors:', h.errors.length, h.errors.slice(0, 3).join(' | '));
await h.browser.close();
