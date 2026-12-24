#!/usr/bin/env node
/*
 * Music R1 W2 AC3 + AC6: the transitions of the beat engine, drawn through the same renderFrame path as an export.
 *   - the window of each type, in frames, matches the table (src/engine/beat/transitions.ts WINDOWS; 120 to 250 ms; Cut 0);
 *   - outside the window every pixel equals the plain render (same hash as tr 'cut');
 *   - the strongest frame (mean luma for Flash; distance from the plain frame for the others) is the cut frame or the one after it;
 *   - two runs, and a fresh page, give identical frame hashes (seeded);
 *   - the cost rule: over a whole Long export of flashcut, at most one live template draw per frame and one frozen render per cut;
 *   - frames c-4..c+8 of each type are written to a contact sheet (OUT, default a temp folder).
 *
 *   node qa/transitions.mjs      (env URL, default http://localhost:5173; OUT keeps the sheets; CHROME_CHANNEL=chrome)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-transitions-'));
fs.mkdirSync(out, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const problems = [];
const fail = (m) => (problems.push(m), console.log('  FAIL ' + m));
async function open() {
  const pg = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  // Film grain uses Math.random: seeded (as in qa/same.mjs) and reseeded before every frame, so equal drawings give equal bytes.
  await pg.addInitScript(() => {
    let s = 12345;
    window.__reseed = () => (s = 12345);
    Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  });
  pg.on('pageerror', (e) => problems.push(String(e)));
  pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && problems.push(m.text()));
  await pg.goto(url + '/qa/harness.html');
  await pg.waitForFunction(() => window.qa);
  await pg.evaluate(() => window.qa.init());
  return pg;
}
const page = await open();

// Window table in frames (ms * 30 / 1000, floored): pre, post. Total 120 to 250 ms.
// Transitions core (S2): the window sits wholly BEFORE the change, length from the beat (flashcut Long, no music = 12-frame beat, Lively: 0.4 beat = 5 f),
// plus a 2 f tail for the punch types (flash, zoom, glitch). Clamp 0.45 of the 24-frame segment = 10 f, so none is cut.
const WINDOW = { flash: [5, 2], zoom: [5, 2], slide: [5, 0], whip: [5, 0], glitch: [5, 2], fade: [5, 0] };
const PUNCH = new Set(['flash', 'zoom', 'glitch']);
const TYPES = Object.keys(WINDOW);
// A cut in the middle of the Long flashcut reel, with a full segment on both sides (cuts every 24 frames).
const CUT = 72;
const A = (tr, extra = {}) => ({ id: 'flashcut', reel: { len: 'long', tr }, ...extra });
const hashes = {};

for (const tr of TYPES) {
  const rows = await page.evaluate((a) => window.qa.frames(a), A(tr, { from: CUT - 8, to: CUT + 12, w: 135 }));
  hashes[tr] = rows.map((r) => r.hash);
  const [pre, post] = WINDOW[tr];
  const inWin = (f) => f >= CUT - pre && f < CUT + post;
  const got = rows.filter((r) => r.hash !== r.plain).map((r) => r.f);
  const gotPre = got.filter((f) => f < CUT).length;
  const gotPost = got.filter((f) => f >= CUT).length;
  console.log(`${tr.padEnd(6)} window: ${gotPre} before + ${gotPost} after the cut (table ${pre} + ${post}); ${(((gotPre + gotPost) * 1000) / 30).toFixed(0)} ms`);
  if (pre > Math.floor(0.45 * 24)) fail(`${tr}: window ${pre} f is over 0.45 of the gap`);
  if (Math.abs(gotPre - pre) > 1 || Math.abs(gotPost - post) > 1) fail(`${tr}: window ${gotPre}+${gotPost} frames, table ${pre}+${post}`);
  for (const r of rows) {
    // Outside the window: the plain render, 0 diff.
    if (!inWin(r.f) && r.hash !== r.plain) fail(`${tr}: frame ${r.f - CUT} differs from the plain render outside the window`);
    if (inWin(r.f) && r.hash === r.plain) fail(`${tr}: frame ${r.f - CUT} is plain inside the window`);
  }
  // Peak.
  const win = rows.filter((r) => inWin(r.f));
  const metric = (r) => (tr === 'flash' ? r.luma : r.dev);
  const best = win.reduce((b, r) => (metric(r) > metric(b) ? r : b));
  const at = best.f - CUT;
  console.log(`       strongest frame: ${at >= 0 ? '+' : ''}${at} (${tr === 'flash' ? 'luma' : 'distance from plain'} ${metric(best).toFixed(1)})`);
  // Mix types peak at the last frame of the window (just before the new picture lands); punch types on the landing or the frame after.
  if (PUNCH.has(tr) ? at !== 0 && at !== 1 && at !== -1 : at !== -1) fail(`${tr}: strongest frame is at ${at}`);
}
// Cut: no window at all.
{
  const rows = await page.evaluate((a) => window.qa.frames(a), A('cut', { from: CUT - 6, to: CUT + 8, w: 135 }));
  if (rows.some((r) => r.hash !== r.plain)) fail('cut: differs from plain');
  console.log('cut    window: 0 + 0');
}

// Seeded: a second run and a fresh page give the same frames.
const fresh = await open();
for (const tr of ['glitch', 'whip']) {
  const again = await page.evaluate((a) => window.qa.frames(a), A(tr, { from: CUT - 8, to: CUT + 12, w: 135 }));
  const other = await fresh.evaluate((a) => window.qa.frames(a), A(tr, { from: CUT - 8, to: CUT + 12, w: 135 }));
  if (again.map((r) => r.hash).join() !== hashes[tr].join()) fail(`${tr}: a second run gave different pixels`);
  if (other.map((r) => r.hash).join() !== hashes[tr].join()) fail(`${tr}: a fresh page gave different pixels`);
}
console.log('seeded: two runs and a fresh page give identical frame hashes');

// Seeking into the middle of a window (no earlier frame was drawn) gives the same pixels as playing up to it.
for (const tr of ['slide', 'fade', 'whip', 'glitch']) {
  const cold = await open();
  const seeks = [];
  for (const k of [1, -3, -1, 0]) seeks.push([k, (await cold.evaluate((a) => window.qa.frames(a), A(tr, { from: CUT + k, to: CUT + k, w: 135 })))[0].hash]);
  const played = await cold.evaluate((a) => window.qa.frames(a), A(tr, { from: CUT - 8, to: CUT + 12, w: 135 }));
  for (const [k, hsh] of seeks) if (hsh !== played[8 + k].hash) fail(`${tr}: seeking straight to ${k} gave other pixels than playing up to it`);
}
console.log('seek: a frame drawn cold equals the same frame reached by playing');

// Cost rule over a whole Long flashcut export (528 frames): one live draw per frame, one frozen render per cut at most.
for (const tr of ['glitch', 'slide', 'whip', 'fade', 'flash', 'zoom', 'auto']) {
  const r = await page.evaluate((a) => window.qa.drawAll(a), A(tr, { w: 90 }));
  const plan = await page.evaluate((a) => window.qa.plan(a), A(tr));
  const cuts = plan.cutFrames.length - 1 + 1; // the cuts and the end card
  console.log(`cost ${tr.padEnd(6)} ${r.frames} frames: ${r.draws} live draws, ${r.frozen} frozen renders (${cuts} boundaries), ${r.copies} stashes`);
  if (r.draws > r.frames) fail(`${tr}: ${r.draws} live draws for ${r.frames} frames`);
  if (r.frozen > cuts) fail(`${tr}: ${r.frozen} frozen renders for ${cuts} cuts`);
}

// Contact sheet: frames c-4..c+8 of every transition (rows: Cut, the six effects, and Auto at a cut where it picks a zoom), each frame drawn at the
// preview size (540 px wide) and shown at SHEET_W (default 216).
const SHEET_W = +(process.env.SHEET_W || 216);
const rowsSpec = [...['cut', ...TYPES].map((tr) => [tr, CUT, tr]), ['auto', 120, 'auto (zoom)']];
const sheet = await page.evaluate(async ({ rows, W }) => {
  const H = Math.round((W * 16) / 9);
  const cols = 13;
  const cv = document.createElement('canvas');
  cv.width = cols * W;
  cv.height = rows.length * H;
  const g = cv.getContext('2d');
  g.fillStyle = '#111';
  g.fillRect(0, 0, cv.width, cv.height);
  for (const [row, [tr, cut, label]] of rows.entries()) {
    const fr = window.qa.frames({ id: 'flashcut', reel: { len: 'long', tr }, from: cut - 4, to: cut + 8, w: 540, png: true });
    for (const [col, r] of fr.entries()) {
      const img = new Image();
      img.src = r.png;
      await img.decode();
      g.drawImage(img, col * W, row * H, W, H);
      g.fillStyle = r.f === cut ? '#d7ff3d' : '#fff';
      g.font = '13px monospace';
      g.fillText(`${label} ${r.f - cut >= 0 ? '+' : ''}${r.f - cut}`, col * W + 4, row * H + 16);
    }
  }
  return cv.toDataURL('image/png');
}, { rows: rowsSpec, W: SHEET_W });
fs.writeFileSync(path.join(out, 'transitions-contact.png'), Buffer.from(sheet.split(',')[1], 'base64'));
console.log('contact sheet: ' + path.join(out, 'transitions-contact.png'));
await browser.close();
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log('transitions ok');
