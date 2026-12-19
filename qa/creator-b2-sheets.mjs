#!/usr/bin/env node
/*
 * Diff sheets for B2 (offer, prices): every still the mockups have, as "mockup | app | difference ×4" (qa/creator-b2-sheets.py).
 *   node qa/creator-b2-sheets.mjs <outdir>        (vite dev server on URL; MOCK = the mockups checkout)
 * Each template draws with its shop's own defaults (frame, size M, tint), the words and photos of the mockup (kits.md).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { open, render, MOCK, PHOTOS, WORDS, PRICELISTS } from './creator-b2-lib.mjs';
const out = process.argv[2] || 'sheets';
mkdirSync(out, { recursive: true });
const py = join(dirname(fileURLToPath(import.meta.url)), 'creator-b2-sheets.py');
const h = await open();
const jobs = [];
for (const kit of ['k1', 'k2', 'k3']) {
  jobs.push({ name: `offer-${kit}-story`, mock: `elegant/offer-${kit}-story.jpg`, o: { tpl: 'cr-offer', job: 'cr-offer', kit, fmt: 'status916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit] } });
  jobs.push({ name: `offer-${kit}-feed`, mock: `elegant/offer-${kit}-feed.jpg`, o: { tpl: 'cr-offer-feed45', job: 'cr-offer', kit, fmt: 'feed45', photos: PHOTOS.offer[kit], text: WORDS.offer[kit] } });
  jobs.push({ name: `prices-${kit}-feed`, mock: `elegant/prices-${kit}.jpg`, o: { tpl: 'cr-prices', job: 'cr-prices', kit, fmt: 'feed45', photos: PHOTOS.prices[kit], priceLists: PRICELISTS[kit] } });
  jobs.push({ name: `prices-${kit}-status`, mock: `status/prices-${kit}-status.jpg`, o: { tpl: 'cr-prices-status916', job: 'cr-prices', kit, fmt: 'status916', photos: PHOTOS.prices[kit], priceLists: PRICELISTS[kit] } });
}
for (const j of jobs) {
  const r = await render(h, { ...j.o, t: 99 });
  const app = join(out, j.name + '.app.jpg');
  writeFileSync(app, Buffer.from(r.jpg, 'base64'));
  // a carousel's first slide is what the mockup still is
  execFileSync('python3', [py, app, join(MOCK, j.mock), join(out, j.name + '.diff.jpg'), j.name]);
  console.log('sheet', j.name);
}
console.log('page errors:', h.errors.length);
await h.browser.close();
