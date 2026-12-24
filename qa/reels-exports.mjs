#!/usr/bin/env node
/*
 * The owner's exports of the beat templates (music R1 W2): real MP4s from the app's own export path (the harness calls exportVideo), with the
 * sample photos loaded. No audio exists yet; the 128 BPM Long is silent, and a debug copy has the beats burned in (a lime square on every beat,
 * a white bar on every cut) so the owner can see the cuts land on the beats.
 *   node qa/reels-exports.mjs OUT      (env URL, default http://localhost:5173; CHROME_CHANNEL=chrome; ONLY=regex on the case file names)
 * Writes OUT/*.mp4 and OUT/exports.json (frames, seconds, bytes, export time, encoder).
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/reels-exports.mjs OUT');
fs.mkdirSync(out, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e));
// The harness page lives under /qa/, and the app's base is './': its sample photo requests land on /qa/samples/. Point them at /samples/.
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
const CASES = [
  { file: 'flashcut-short', id: 'flashcut', reel: { len: 'short', tr: 'auto' } },
  { file: 'flashcut-long', id: 'flashcut', reel: { len: 'long', tr: 'auto' } },
  { file: 'flashcut-long-128bpm', id: 'flashcut', reel: { len: 'long', tr: 'auto', music: { bpm: 128 } }, burn: true },
  { file: 'flashcut-short-glitch', id: 'flashcut', reel: { len: 'short', tr: 'glitch' } },
  { file: 'countdown-short', id: 'countdown', reel: { len: 'short', tr: 'auto' } },
  { file: 'beatdump-short', id: 'w2-beatdump', reel: { len: 'short', tr: 'auto' } },
  { file: 'beatdump-long', id: 'w2-beatdump', reel: { len: 'long', tr: 'auto' } },
  { file: 'ekdor-short', id: 'w3-ekdor', reel: { len: 'short', tr: 'auto' } },
  { file: 'ekdor-long', id: 'w3-ekdor', reel: { len: 'long', tr: 'auto' } },
  { file: 'ekdor-short-70bpm', id: 'w3-ekdor', reel: { len: 'short', tr: 'auto', music: { bpm: 70 } } },
  { file: 'ekdor-long-175bpm', id: 'w3-ekdor', reel: { len: 'long', tr: 'auto', music: { bpm: 175 } }, burn: true },
  { file: 'beatdump-long-128bpm', id: 'w2-beatdump', reel: { len: 'long', tr: 'auto', music: { bpm: 128 } }, burn: true },
  // Season 1: Twelve frames, one year (all 12 months show; the end card is the deal-out).
  { file: 'wrapped12-short', id: 'w3-wrapped12-reel', reel: { len: 'short', tr: 'auto' } },
  { file: 'wrapped12-long', id: 'w3-wrapped12-reel', reel: { len: 'long', tr: 'auto' } },
  { file: 'wrapped12-short-70bpm', id: 'w3-wrapped12-reel', reel: { len: 'short', tr: 'auto', music: { bpm: 70 } } },
  { file: 'wrapped12-short-175bpm', id: 'w3-wrapped12-reel', reel: { len: 'short', tr: 'auto', music: { bpm: 175 } } },
  { file: 'wrapped12-long-70bpm', id: 'w3-wrapped12-reel', reel: { len: 'long', tr: 'auto', music: { bpm: 70 } } },
  { file: 'wrapped12-long-175bpm', id: 'w3-wrapped12-reel', reel: { len: 'long', tr: 'auto', music: { bpm: 175 } } },
];
if (process.env.ONLY) for (let i = CASES.length - 1; i >= 0; i--) if (!new RegExp(process.env.ONLY).test(CASES[i].file)) CASES.splice(i, 1);
const log = [];
for (const c of CASES) {
  const plan = await page.evaluate((a) => window.qa.plan(a), { id: c.id, reel: c.reel });
  const v = await page.evaluate((a) => window.qa.exportVideo(a), { id: c.id, reel: c.reel, real: true, keep: true });
  if (v.error) throw new Error(c.file + ': ' + v.error);
  const file = path.join(out, c.file + '.mp4');
  fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  const fps = (plan.frames / (v.ms / 1000)).toFixed(1);
  console.log(`${c.file}: ${plan.frames} frames (${(plan.frames / 30).toFixed(2)} s), ${(v.bytes / 1e6).toFixed(2)} MB, exported in ${(v.ms / 1000).toFixed(1)} s (${fps} frames/s), ${v.encoder}`);
  log.push({ file: c.file + '.mp4', template: c.id, len: c.reel.len, transition: c.reel.tr, bpm: c.reel.music?.bpm ?? null, frames: plan.frames, seconds: plan.frames / 30, bytes: v.bytes, exportSeconds: +(v.ms / 1000).toFixed(1), encoder: v.encoder, auto: plan.auto });
  if (c.burn) {
    // Debug copy: a lime square on every beat frame, a white bar across the top on every cut (never shipped; for looking at the sync).
    const on = (frames) => frames.map((f) => `eq(n\\,${f})`).join('+');
    const beats = on(plan.beatFrames.slice(0, -1));
    const cuts = on(plan.cutFrames);
    const vf = `drawbox=x=24:y=24:w=96:h=96:color=0xd7ff3d@1:t=fill:enable='${beats}',drawbox=x=0:y=0:w=iw:h=14:color=white@1:t=fill:enable='${cuts}'`;
    const dbg = path.join(out, c.file + '-debug-beats.mp4');
    fs.writeFileSync(path.join(out, '.vf'), vf);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', file, '-filter_script:v', path.join(out, '.vf'), '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dbg]);
    fs.rmSync(path.join(out, '.vf'));
    log.push({ file: c.file + '-debug-beats.mp4', debug: true, of: c.file + '.mp4' });
  }
}
fs.writeFileSync(path.join(out, 'exports.json'), JSON.stringify(log, null, 2));
await browser.close();
console.log(`wrote ${log.length} entries to ${out}/exports.json`);
