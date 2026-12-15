#!/usr/bin/env node
/*
 * Checks the frame-by-frame (WebCodecs) video export with ffprobe: a 4 s story, an 8 s story and a carousel swipe video must each be an
 * H.264 MP4 of 1080x1920 with exactly duration x 30 frames, a constant 33.3 ms step between presentation times and no repeated time.
 * Also fails if the real-time recorder made the file instead (a fallback), or if no ffprobe is installed. Last, two stuck encoders (one
 * that never frees its queue, one that never finishes its last frames) must end in a playable MediaRecorder file within about 20 s.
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
  // Wave 0 (owner OK 2026-12-15): the three new carousels, swipe videos only (no mock post: D-026).
  { id: 'w0-wrapped', label: 'wrapped swipe (5 slides)', swipe: true },
  { id: 'w0-dump', label: 'photo dump swipe (4 slides)', swipe: true },
  { id: 'w0-tips', label: 'tips swipe (5 slides)', swipe: true },
  // Wave 1: the longest strip, and a 3-slide look of the templates whose looks change the slide count.
  { id: 'w1-trip', label: 'trip swipe (5 slides)', swipe: true },
  { id: 'w1-festive', layout: 'lohri-3', label: 'festive swipe (3-slide look)', swipe: true },
  { id: 'w1-scrapbook', layout: 'sb-3', label: 'scrapbook swipe (3-slide look)', swipe: true },
  // Variable slides (polish-1 AC8): 8+ slides pan in 0.45 s after a 1.8 s intro, so each slide is held for 0.9 s or more and the video stays within 15 s.
  { id: 'w0-dump', bodies: 6, label: 'photo dump swipe (8 slides)', swipe: true, pages: 8 },
  { id: 'w0-dump', bodies: 8, label: 'photo dump swipe (10 slides)', swipe: true, pages: 10 },
];
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
// CHROME_CHANNEL=chrome uses an installed Google Chrome (CI): it has the H.264 encoder the export needs.
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const problems = [];
/** A harness page; `before` runs in the page ahead of the app's code. */
async function openHarness(before) {
  const pg = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  pg.on('pageerror', (e) => problems.push(String(e)));
  pg.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) problems.push(m.text());
  });
  if (before) await pg.addInitScript(before);
  await pg.goto(url + '/qa/harness.html');
  await pg.waitForFunction(() => window.qa);
  await pg.evaluate(() => window.qa.init());
  return pg;
}
const page = await openHarness();
const fail = (msg) => {
  problems.push(msg);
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
  const v = await page.evaluate((a) => window.qa.exportVideo(a), { id: c.id, layout: c.layout, swipe: !!c.swipe, keep: true, bodies: c.bodies });
  if (v.error) {
    fail(`${c.label}: ${v.error}`);
    continue;
  }
  const file = path.join(dir, `${c.id}${c.layout ? '-' + c.layout : ''}${c.pages ? '-' + c.pages : ''}${c.swipe ? '-swipe' : ''}.mp4`);
  fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  const info = JSON.parse(probe(['-select_streams', 'v:0', '-show_entries', 'stream=codec_name,profile,width,height,r_frame_rate:format=format_name,duration', '-of', 'json', file]));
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
      `${(v.bytes / 1e6).toFixed(2)} MB, ${(v.ms / 1000).toFixed(1)} s, peak heap ${v.peakHeapMB.toFixed(0)} MB, ${st.r_frame_rate} · ${info.format.format_name.split(',')[0]} · ${file}`,
  );
  if (c.pages >= 8) {
    // intro 1.8 s, a 0.45 s pan per further slide, the 1.4 s end: what is left is the holds, one per slide after the first and before the end.
    const hold = (v.seconds - 1.8 - (c.pages - 1) * 0.45 - 1.4) / (c.pages - 2);
    console.log(`  ${c.pages} slides: ${v.seconds.toFixed(2)} s, hold ${hold.toFixed(2)} s per slide`);
    if (v.seconds > 15.001) fail(`${c.label}: ${v.seconds.toFixed(2)} s is over 15 s`);
    if (hold < 0.9) fail(`${c.label}: hold ${hold.toFixed(2)} s is under 0.9 s`);
  }
  if (v.encoder !== 'webcodecs') fail(`made by ${v.encoder}, not WebCodecs (it fell back, or the browser cannot encode H.264)`);
  if (st.codec_name !== 'h264' || st.width !== 1080 || st.height !== 1920) fail('not H.264 1080x1920');
  if (!/mp4/.test(info.format.format_name)) fail('not an MP4');
  if (pts.length !== expected) fail(`frame count ${pts.length}, want ${expected}`);
  if (Math.abs(parseFloat(info.format.duration) - v.seconds) > 0.1) fail(`file duration ${info.format.duration} s, want ${v.seconds.toFixed(2)} s`);
  if (dup) fail(`${dup} repeated presentation times`);
  if (worst > 0.5) fail(`step is not constant (worst error ${worst.toFixed(2)} ms)`);
  if (!hasFastStart(file)) fail('moov atom is after mdat (not fast-start)');
}
/** Fast-start means the `moov` box comes before `mdat`. */
function hasFastStart(file) {
  const b = fs.readFileSync(file);
  const moov = b.indexOf('moov');
  const mdat = b.indexOf('mdat');
  return moov >= 0 && mdat >= 0 && moov < mdat;
}

// Stuck encoders. The app must give up after its 5 s watchdog and still save a playable file with MediaRecorder.
const stuck = {
  // Frames go in, nothing ever frees a slot: the loop waits for a free slot forever.
  'queue never drains': () => {
    const Real = window.VideoEncoder;
    window.VideoEncoder = class extends Real {
      n = 0;
      encode() {
        this.n++;
      }
      get encodeQueueSize() {
        return this.n;
      }
    };
  },
  // Every frame but the last two is encoded, then flush() never answers.
  'flush never answers': () => {
    const Real = window.VideoEncoder;
    window.VideoEncoder = class extends Real {
      n = 0;
      encode(frame, opts) {
        if (++this.n <= 118) super.encode(frame, opts);
      }
      flush() {
        return new Promise(() => {});
      }
    };
  },
};
for (const [label, before] of Object.entries(stuck)) {
  const pg = await openHarness(before);
  const t0 = Date.now();
  const v = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'bento', keep: true });
  const secs = (Date.now() - t0) / 1000;
  const file = path.join(dir, `stuck-${label.replace(/ /g, '-')}.mp4`);
  if (v.b64) fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  const info = v.b64 ? JSON.parse(probe(['-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height', '-of', 'json', file])).streams[0] : {};
  console.log(`stuck encoder (${label}): saved by ${v.encoder} in ${secs.toFixed(1)} s, ${((v.bytes ?? 0) / 1e6).toFixed(2)} MB, ${info.codec_name} ${info.width}x${info.height}`);
  if (v.encoder !== 'mediarecorder') fail(`${label}: expected the MediaRecorder fallback, got ${v.encoder ?? v.error}`);
  if (info.codec_name !== 'h264' || info.width !== 1080 || info.height !== 1920) fail(`${label}: the fallback file is not H.264 1080x1920`);
  if (secs > 20) fail(`${label}: took ${secs.toFixed(1)} s, the watchdog should end it in about 5 s plus the real-time recording`);
}
await browser.close();
console.log(problems.length ? 'FAILED' : 'all video checks passed');
process.exit(problems.length ? 1 : 0);
