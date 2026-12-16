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
// D-045: every video stays at or under 15 MB (WhatsApp's media limit is about 16 MB), at the bitrate rule of src/engine/videoBudget.ts.
const MAX_BYTES = 15_000_000;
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
const sizes = [];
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
  sizes.push({ label: c.label, seconds: v.seconds, bytes: v.bytes });
  const planned = Math.min(12_000_000, Math.floor(((MAX_BYTES * 8) / v.seconds) * 0.92));
  console.log(`  size rule: ${(planned / 1e6).toFixed(2)} Mbps planned, ${(v.bytes / 1e6).toFixed(2)} MB made (cap ${MAX_BYTES / 1e6} MB)`);
  if (v.bytes > MAX_BYTES) fail(`${c.label}: ${v.bytes} bytes is over the ${MAX_BYTES} byte cap`);
  if (v.encoder !== 'webcodecs') fail(`made by ${v.encoder}, not WebCodecs (it fell back, or the browser cannot encode H.264)`);
  if (st.codec_name !== 'h264' || st.width !== 1080 || st.height !== 1920) fail('not H.264 1080x1920');
  if (!/mp4/.test(info.format.format_name)) fail('not an MP4');
  if (pts.length !== expected) fail(`frame count ${pts.length}, want ${expected}`);
  if (Math.abs(parseFloat(info.format.duration) - v.seconds) > 0.1) fail(`file duration ${info.format.duration} s, want ${v.seconds.toFixed(2)} s`);
  if (dup) fail(`${dup} repeated presentation times`);
  if (worst > 0.5) fail(`step is not constant (worst error ${worst.toFixed(2)} ms)`);
  if (!hasFastStart(file)) fail('moov atom is after mdat (not fast-start)');
}
// The longest video any carousel can make (the app's own figure, from the harness) must be among the files checked above, so the cap held there.
const longest = await page.evaluate(() => window.qa.longestSwipe());
const longestMade = Math.max(...sizes.map((x) => x.seconds));
console.log(`longest possible export: ${longest.id} ${longest.bodies ? longest.bodies + ' bodies, ' : ''}${longest.seconds.toFixed(2)} s; longest checked: ${longestMade.toFixed(2)} s`);
if (longest.seconds > 15.001) fail(`the longest swipe video is ${longest.seconds.toFixed(2)} s, the size rule assumes 15 s at most`);
if (longestMade < longest.seconds - 0.01) fail(`no checked video is as long as the longest possible one (${longest.seconds.toFixed(2)} s)`);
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
// The size guard's second take: the first take's frames are padded with H.264 filler data (valid, ignored by players) until the file is far
// over 15 MB, so the app must encode the 15 s clip again at 80% of its budget and save that one, a valid MP4 under the cap.
{
  const logs = [];
  const pg = await openHarness(() => {
    const Real = window.VideoEncoder;
    let n = 0;
    window.VideoEncoder = class extends Real {
      constructor(init) {
        const first = n++ === 0;
        super(
          first
            ? {
                ...init,
                output(chunk, meta) {
                  const frame = new Uint8Array(chunk.byteLength);
                  chunk.copyTo(frame);
                  const pad = 100_000; // one filler-data NAL (type 12) with its 4-byte length
                  const out = new Uint8Array(frame.length + 4 + pad);
                  out.set(frame);
                  new DataView(out.buffer).setUint32(frame.length, pad, false);
                  out[frame.length + 4] = 12;
                  init.output(new EncodedVideoChunk({ type: chunk.type, timestamp: chunk.timestamp, duration: chunk.duration, data: out }), meta);
                },
              }
            : init,
        );
      }
    };
  });
  pg.on('console', (m) => logs.push(m.text()));
  await pg.evaluate(() => window.qa.loadSamples?.());
  const v = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'w0-dump', bodies: 8, swipe: true, keep: true, real: true });
  const file = path.join(dir, 'retry-swipe.mp4');
  if (v.b64) fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  const retried = logs.find((l) => /over 15000000 bytes, re-encoded at (\d+) bps/.test(l));
  const info = v.b64 ? JSON.parse(probe(['-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,nb_read_packets', '-count_packets', '-of', 'json', file])).streams[0] : {};
  console.log(`size guard retry: ${(v.bytes / 1e6).toFixed(2)} MB by ${v.encoder}; ${retried ?? 'no re-encode logged'}; ${info.codec_name} ${info.width}x${info.height}, ${info.nb_read_packets} packets`);
  if (!retried) fail('retry: the over-size first take was not encoded again');
  if (v.error || v.bytes > MAX_BYTES) fail(`retry: ${v.error ?? v.bytes + ' bytes'} is over the cap`);
  if (v.encoder !== 'webcodecs') fail('retry: not made by WebCodecs');
  if (info.codec_name !== 'h264' || info.width !== 1080 || info.height !== 1920 || +info.nb_read_packets !== Math.round(v.seconds * FPS)) fail('retry: the second take is not a full H.264 1080x1920 file');
}
await browser.close();
console.log(problems.length ? 'FAILED' : 'all video checks passed');
process.exit(problems.length ? 1 : 0);
