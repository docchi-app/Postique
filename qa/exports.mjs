#!/usr/bin/env node
/*
 * Exports through the app's own code (the Save sheet's image and video paths) for a few story templates and checks the
 * result: a 4K image of 2160x3840, an MP4 that is a real file, and no console or page errors.
 *
 *   node qa/exports.mjs [bento,cover,drop,birthday,dayinlife]      (env URL, default http://localhost:5173; VIDEO=0 skips the video;
 *   VIDEO_DIR=some/dir keeps the MP4 files and, where ffprobe exists, checks their size and length;
 * NO_WEBCODECS=1 forces the real-time MediaRecorder path; the frame-by-frame path is checked by qa/video.mjs)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const ids = (process.argv[2] || 'bento,cover,drop,birthday,dayinlife').split(',');
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
// NO_WEBCODECS=1 hides VideoEncoder, so the app takes its real-time MediaRecorder path (what a browser without WebCodecs gets).
if (process.env.NO_WEBCODECS) await page.addInitScript(() => delete window.VideoEncoder);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
let bad = 0;
// A carousel (the wave-0 templates, `w0-*`) saves one JPEG per slide at 2160x2700 and, as a video, only the swipe video (the Save sheet's own rule).
const cars = new Set((await page.evaluate(() => window.qa.list(true))).filter((t) => !t.story).map((t) => t.id));
for (const id of ids) {
  if (cars.has(id)) {
    const list = await page.evaluate((id) => window.qa.exportImageList({ id, watermark: true }), id);
    const pages = (await page.evaluate((id) => window.qa.drafts().find((d) => d.id === id)?.pages ?? 0, id)) || list.length;
    const okImgs = list.length === pages && list.every((o) => o.w === 2160 && o.h === 2700 && o.bytes > 60_000 && o.type === 'image/jpeg');
    let line = `${id}: ${list.length} slide images ${list[0]?.w}x${list[0]?.h}, ${(list.reduce((n, o) => n + o.bytes, 0) / 1e6).toFixed(2)} MB (${list.reduce((n, o) => n + o.bytes, 0)} B) total ${okImgs ? 'ok' : 'BAD'}`;
    if (!okImgs) bad++;
    if (process.env.VIDEO !== '0') {
      const t0 = Date.now();
      const v = await page.evaluate(([id, keep]) => window.qa.exportVideo({ id, keep, swipe: true }), [id, !!process.env.VIDEO_DIR]);
      const okVid = !v.error && v.type === 'video/mp4' && v.bytes > 100_000;
      line += `, swipe video ${v.error ?? `${v.type} ${(v.bytes / 1e6).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)} s`} ${okVid ? 'ok' : 'BAD'}`;
      if (!okVid) bad++;
    }
    console.log(line);
    continue;
  }
  const img = await page.evaluate((id) => window.qa.exportImage({ id }), id);
  const okImg = img.w === 2160 && img.h === 3840 && img.bytes > 100_000;
  let line = `${id}: image ${img.w}x${img.h} ${(img.bytes / 1e6).toFixed(2)} MB (${img.bytes} B) ${okImg ? 'ok' : 'BAD'}`;
  if (!okImg) bad++;
  if (process.env.VIDEO !== '0') {
    const t0 = Date.now();
    const v = await page.evaluate(([id, keep]) => window.qa.exportVideo({ id, keep }), [id, !!process.env.VIDEO_DIR]);
    const okVid = !v.error && v.type === 'video/mp4' && v.bytes > 100_000;
    line += `, video ${v.error ?? `${v.type} ${(v.bytes / 1e6).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)} s`} ${okVid ? 'ok' : 'BAD'}`;
    if (v.b64 && process.env.VIDEO_DIR) {
      fs.mkdirSync(process.env.VIDEO_DIR, { recursive: true });
      const file = `${process.env.VIDEO_DIR}/${id}.mp4`;
      fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
      try {
        line += ' [' + execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'csv=p=0', file]).toString().trim().replace(/\n/g, ' ') + ']';
      } catch {
        line += ' [ffprobe not available]';
      }
    }
    if (!okVid) bad++;
  }
  console.log(line);
}
await browser.close();
console.log(errors.length ? 'console/page errors: ' + [...new Set(errors)].join(' | ') : '0 console or page errors');
process.exit(bad || errors.length ? 1 : 0);
