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
// the Offer Reel against the mockup's key frames (reels/keys-offer-k1, -k2). The song is the mockup's own (Dhol Bounce, 124 bpm, beat 0.4839 s: drop at 1.935 s);
// the app's plan is 5 bars, so its end card comes one bar later than the mockup's 4-bar cut: the last two keys are compared at +1.935 s.
const beats = Array.from({ length: 64 }, (_, i) => (i * 60) / 124);
const KEYS = {
  k1: [['00000__f0', 0, 0], ['01450__sheen', 1.45, 1.45], ['02400__breakout', 2.4, 2.4], ['04000__bar3-photo2', 4.0, 4.0], ['06600__end-card', 6.6, 8.5], ['07700__last-frame', 7.7, 9.6]],
  k2: [['00000__f0', 0, 0], ['01450__sheen', 1.45, 1.45], ['02000__drop-punch', 2.0, 2.0], ['04300__bar3-photo3', 4.3, 4.3], ['06600__end-card', 6.6, 8.5], ['07700__last-frame', 7.7, 9.6]],
};
for (const [kit, keys] of Object.entries(KEYS)) {
  for (const [f, , t] of keys) {
    const r = await render(h, { tpl: 'cr-offer-reel916', job: 'cr-offer', kit, fmt: 'reel916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], music: { bpm: 124, beats }, t });
    const name = `reel-${kit}-${f.split('__')[1]}`;
    const app = join(out, name + '.app.jpg');
    writeFileSync(app, Buffer.from(r.jpg, 'base64'));
    execFileSync('python3', [py, app, join(MOCK, `reels/keys-offer-${kit}/${f}.jpg`), join(out, name + '.diff.jpg'), name]);
    console.log('sheet', name);
  }
}
console.log('page errors:', h.errors.length);
await h.browser.close();
