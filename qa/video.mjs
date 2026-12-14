#!/usr/bin/env node
/*
 * Checks the frame-by-frame (WebCodecs) video export with ffprobe: a 4 s story, an 8 s story and a carousel swipe video must each be an
 * H.264 MP4 of 1080x1920 with exactly duration x 30 frames, a constant 33.3 ms step between presentation times and no repeated time.
 * Also fails if the page logged that WebCodecs failed and the real-time recorder took over, or if no ffprobe is installed.
 *
 *   node qa/video.mjs      (env URL, default http://localhost:5173; VIDEO_DIR keeps the files, default a temp folder; CHROME_CHANNEL=chrome)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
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
const dir = process.env.VIDEO_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-video-'));
fs.mkdirSync(dir, { recursive: true });
const FPS = 30;
// A story's length is its template's duration; a swipe video's is worked out by the app (swipeSeconds), and the harness reports it.
const cases = [
  { id: 'bento', label: '4 s story' },
  { id: 'recap', label: '8 s story' },
  { id: 'catalogue', label: 'carousel swipe', swipe: true },
];
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
// CHROME_CHANNEL=chrome uses an installed Google Chrome (CI): it has the H.264 encoder the export needs.
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) problems.push(m.text());
  if (/WebCodecs export failed/.test(m.text())) problems.push('fell back to MediaRecorder: ' + m.text());
});
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
let bad = 0;
const fail = (msg) => {
  bad++;
  console.log('  FAIL ' + msg);
};
const probe = (args) => {
  try {
    return execFileSync('ffprobe', ['-v', 'error', ...args], { maxBuffer: 1 << 26 }).toString();
  } catch (e) {
    if (e.code === 'ENOENT') {
      console.log('ffprobe is not installed');
      process.exit(1);
    }
    throw e;
  }
};
for (const c of cases) {
  const v = await page.evaluate((a) => window.qa.exportVideo(a), { id: c.id, swipe: !!c.swipe, keep: true });
  if (v.error) {
    fail(`${c.label}: ${v.error}`);
    continue;
  }
  const file = path.join(dir, `${c.id}${c.swipe ? '-swipe' : ''}.mp4`);
  fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  const info = JSON.parse(probe(['-select_streams', 'v:0', '-show_entries', 'stream=codec_name,profile,width,height,nb_frames,r_frame_rate,avg_frame_rate,pix_fmt:format=format_name,duration', '-of', 'json', file]));
  const st = info.streams[0];
  // Every packet's presentation time in milliseconds, in file order.
  const pts = probe(['-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file])
    .trim()
    .split('\n')
    .map((x) => parseFloat(x) * 1000)
    .sort((a, b) => a - b);
  const gaps = pts.slice(1).map((t, i) => t - pts[i]);
  const dup = gaps.filter((g) => g < 1).length;
  const worst = gaps.length ? Math.max(...gaps.map((g) => Math.abs(g - 1000 / FPS))) : 0;
  const expected = Math.round(v.seconds * FPS);
  console.log(
    `${c.label} (${c.id}): ${st.codec_name} ${st.profile} ${st.width}x${st.height}, ${pts.length} frames (want ${expected}), step ${(1000 / FPS).toFixed(1)} ms ±${worst.toFixed(2)}, ` +
      `${(v.bytes / 1e6).toFixed(2)} MB, ${format(v.ms)} s, peak heap ${v.peakHeapMB.toFixed(0)} MB, ${st.r_frame_rate} · ${info.format.format_name.split(',')[0]} · ${file}`,
  );
  if (st.codec_name !== 'h264' || st.width !== 1080 || st.height !== 1920) fail('not H.264 1080x1920');
  if (!/mp4/.test(info.format.format_name)) fail('not an MP4');
  if (pts.length !== expected) fail(`frame count ${pts.length}, want ${expected}`);
  if (Math.abs(parseFloat(info.format.duration) - v.seconds) > 0.1) fail(`file duration ${info.format.duration} s, want ${v.seconds.toFixed(2)} s`);
  if (dup) fail(`${dup} repeated presentation times`);
  if (worst > 0.5) fail(`step is not constant (worst error ${worst.toFixed(2)} ms)`);
  if (fastStartMissing(file)) fail('moov atom is after mdat (not fast-start)');
}
function format(ms) {
  return (ms / 1000).toFixed(1);
}
/** Fast-start means the `moov` box comes before `mdat`. */
function fastStartMissing(file) {
  const b = fs.readFileSync(file);
  const moov = b.indexOf('moov');
  const mdat = b.indexOf('mdat');
  return moov < 0 || mdat < 0 || moov > mdat;
}
await browser.close();
if (problems.length) console.log('problems: ' + [...new Set(problems)].join(' | '));
console.log(bad || problems.length ? 'FAILED' : 'all video checks passed');
process.exit(bad || problems.length ? 1 : 0);
