#!/usr/bin/env node
/*
 * B-042a: the H.264 config ladder (src/engine/export.ts probeLadder). Headless Chromium passes every rung, so the rungs are proved two ways:
 *   1. fall-through ORDER: `VideoEncoder.isConfigSupported` is stubbed to refuse chosen configs and to log every call; the probe must take the
 *      right rung, ask in the right order, and log every answer (AC1, AC7).
 *   2. each rung FORCED (`?vrung=N`, AC5): a corner-marker clip and a Reel with music are saved and checked with ffprobe / ffmpeg / a Chrome <video>:
 *      H.264 MP4, round(dur x 30) frames, constant 33.3 ms PTS, AAC-LC 48 kHz stereo starting at 0, rotation on rung 4 and an upright, unmirrored
 *      picture (AC2, AC3), and the size guard's second take (AC8). A/V sync per rung is qa/audio-sync.mjs with RUNGS=1,3,4,5 (AC4).
 * Also: `?vrung=none` is today's no-H.264 behaviour (silent file, "no-h264"), a junk value is ignored, and a production build (dist/) holds no `vrung`.
 *
 *   node qa/vrung.mjs      (env URL, default http://localhost:5173; OUT keeps the files; CHROME_CHANNEL=chrome; ONLY=regex on case labels; SKIP_RETRY=1)
 */
import './shell-on.mjs';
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
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-vrung-'));
fs.mkdirSync(out, { recursive: true });
const FPS = 30;
const RUNGS = [1, 2, 3, 4, 5];
const MAX_BYTES = 15_000_000;
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const problems = [];
const fail = (m) => {
  problems.push(m);
  console.log('  FAIL ' + m);
};
const want = (label) => !process.env.ONLY || new RegExp(process.env.ONLY).test(label);

/** A harness page; `before` (a function) runs in the page ahead of the app's code; `query` is the address's query string. */
async function open(query = '', before, logs = []) {
  const pg = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  pg.on('pageerror', (e) => problems.push(String(e)));
  pg.on('console', (m) => {
    logs.push(m.text());
    if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) problems.push(m.text());
  });
  if (before) await pg.addInitScript(before);
  await pg.goto(`${url}/qa/harness.html${query}`);
  await pg.waitForFunction(() => window.qa);
  await pg.evaluate(() => window.qa.init());
  return pg;
}

/* ---------- 1. fall-through order (AC1, AC7) ---------- */

/** Stubs isConfigSupported: logs "codec WxH" of every call, refuses the configs `window.__block` matches (or throws for `window.__throw`). */
const stub = () => {
  const real = VideoEncoder.isConfigSupported.bind(VideoEncoder);
  window.__calls = [];
  VideoEncoder.isConfigSupported = async (cfg) => {
    window.__calls.push(`${cfg.codec} ${cfg.width}x${cfg.height}`);
    if (window.__throw?.(cfg)) throw new Error('stub: not allowed');
    if (window.__block?.(cfg)) return { supported: false, config: cfg };
    return real(cfg);
  };
};
const HIGH = 'avc1.640028';
const MAIN = 'avc1.4D0028';
const BASE = 'avc1.42E028';
const ladderCases = [
  { label: 'nothing refused: rung 1', block: 'false', rung: 1, calls: [`${HIGH} 1080x1920`] },
  { label: 'High refused: rung 2 (Main)', block: `c.codec === '${HIGH}'`, rung: 2, calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`] },
  { label: 'High, Main refused: rung 3 (Baseline)', block: `c.codec !== '${BASE}'`, rung: 3, calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`] },
  {
    label: 'every 1080x1920 refused: rung 4 (High landscape)',
    block: 'c.width === 1080',
    rung: 4,
    calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`, `${HIGH} 1920x1080`],
    rotated: true,
  },
  {
    label: 'also High landscape refused: rung 4 takes Main',
    block: `c.width === 1080 || (c.width === 1920 && c.codec === '${HIGH}')`,
    rung: 4,
    calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`, `${HIGH} 1920x1080`, `${MAIN} 1920x1080`],
    rotated: true,
    codec: MAIN,
  },
  {
    label: 'every 1080p refused, either way round: rung 5 (High 720x1280)',
    block: 'c.width === 1080 || c.width === 1920',
    rung: 5,
    calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`, `${HIGH} 1920x1080`, `${MAIN} 1920x1080`, `${BASE} 1920x1080`, `${HIGH} 720x1280`],
  },
  {
    label: 'rung 5 too has to step down a profile',
    block: `c.width !== 720 || c.codec !== '${BASE}'`,
    rung: 5,
    calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`, `${HIGH} 1920x1080`, `${MAIN} 1920x1080`, `${BASE} 1920x1080`, `${HIGH} 720x1280`, `${MAIN} 720x1280`, `${BASE} 720x1280`],
    codec: BASE,
  },
  { label: 'everything refused: none', block: 'true', rung: null, calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`, `${BASE} 1080x1920`, `${HIGH} 1920x1080`, `${MAIN} 1920x1080`, `${BASE} 1920x1080`, `${HIGH} 720x1280`, `${MAIN} 720x1280`, `${BASE} 720x1280`] },
  { label: 'a call that throws counts as "no" and the ladder goes on', block: 'false', throws: `c.codec === '${HIGH}'`, rung: 2, calls: [`${HIGH} 1080x1920`, `${MAIN} 1080x1920`], note: /error/ },
];
for (const c of ladderCases.filter((x) => want(x.label))) {
  const pg = await open('', stub);
  await pg.evaluate(([b, t]) => {
    window.__block = new Function('c', `return ${b}`);
    if (t) window.__throw = new Function('c', `return ${t}`);
  }, [c.block, c.throws ?? null]);
  const r = await pg.evaluate(() => window.qa.ladder());
  const calls = await pg.evaluate(() => window.__calls);
  const rung = r.rung?.rung ?? null;
  console.log(`ladder · ${c.label}: rung ${rung}, ${calls.length} calls, ${r.note?.ms.toFixed(0)} ms · ${r.note?.tried.join(' | ')}`);
  if (rung !== c.rung) fail(`${c.label}: took rung ${rung}, want ${c.rung}`);
  if (calls.join() !== c.calls.join()) fail(`${c.label}: asked ${calls.join(' | ')}, want ${c.calls.join(' | ')}`);
  if (c.rotated !== undefined && r.rung?.rotated !== c.rotated) fail(`${c.label}: rotated ${r.rung?.rotated}`);
  if (c.rotated === undefined && r.rung?.rotated) fail(`${c.label}: rotated on a rung that must not be`);
  if (c.codec && r.rung?.codec !== c.codec) fail(`${c.label}: codec ${r.rung?.codec}, want ${c.codec}`);
  // AC7: one logged answer per call, and the taken rung.
  if (r.note.tried.length !== calls.length) fail(`${c.label}: ${r.note.tried.length} answers logged for ${calls.length} calls`);
  if (rung ? !r.note.taken.startsWith(String(rung)) : r.note.taken !== '') fail(`${c.label}: logged "taken" is "${r.note.taken}"`);
  if (!r.note.tried.every((t) => /(true|false|error .*)$/.test(t))) fail(`${c.label}: a logged answer has no supported value`);
  if (c.note && !r.note.tried.some((t) => c.note.test(t))) fail(`${c.label}: the throwing call is not logged as an error`);
  await pg.close();
}

/* ---------- 2. forcing (AC5) ---------- */

for (const f of [
  { q: '?vrung=3', rung: 3, calls: 1 },
  { q: '?vrung=5', rung: 5, calls: 1 },
  { q: '?vrung=none', rung: null, calls: 0 },
  { q: '?vrung=banana', rung: 1, calls: 1 },
  { q: '', rung: 1, calls: 1 },
]) {
  if (!want('force ' + f.q)) continue;
  const pg = await open(f.q, stub);
  const r = await pg.evaluate(() => window.qa.ladder());
  const calls = await pg.evaluate(() => window.__calls);
  console.log(`force ${f.q || '(none)'}: rung ${r.rung?.rung ?? null}, ${calls.length} calls`);
  if ((r.rung?.rung ?? null) !== f.rung || calls.length !== f.calls) fail(`force ${f.q}: rung ${r.rung?.rung ?? null} with ${calls.length} calls, want ${f.rung} with ${f.calls}`);
  await pg.close();
}

// A production build must not contain the switch at all (it is dropped with the dev/test-only branch).
if (fs.existsSync('dist/assets')) {
  const hit = fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js')).filter((f) => fs.readFileSync(path.join('dist/assets', f), 'utf8').includes('vrung'));
  console.log(`production bundle (dist/): ${hit.length ? 'CONTAINS vrung in ' + hit.join(', ') : 'no vrung'}`);
  if (hit.length) fail(`dist/ has the vrung switch in ${hit.join(', ')}`);
} else console.log('production bundle: dist/ not built, skipped (run npm run build first)');

/* ---------- 3. a song for the Reels with music ---------- */

function clickWav(bpm, seconds) {
  const rate = 44100;
  const n = Math.round(seconds * rate);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0), buf.writeUInt32LE(36 + n * 4, 4), buf.write('WAVEfmt ', 8), buf.writeUInt32LE(16, 16), buf.writeUInt16LE(1, 20), buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24), buf.writeUInt32LE(rate * 4, 28), buf.writeUInt16LE(4, 32), buf.writeUInt16LE(16, 34), buf.write('data', 36), buf.writeUInt32LE(n * 4, 40);
  const beat = (60 / bpm) * rate;
  for (let i = 0; i < n; i++) {
    let v = 0.2 * Math.sin((2 * Math.PI * 220 * i) / rate);
    const since = i % beat;
    if (since < 0.003 * rate) v += 0.7 * Math.sin((2 * Math.PI * 2000 * since) / rate) * Math.exp(-since / (0.001 * rate));
    const q = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
    buf.writeInt16LE(q, 44 + i * 4), buf.writeInt16LE(q, 46 + i * 4);
  }
  return buf;
}
const song = clickWav(120, 8).toString('base64');

/* ---------- 4. every rung forced: marker clip, Reel with music ---------- */

const run = (cmd, args) => execFileSync(cmd, args, { maxBuffer: 1 << 29 });
const probe = (args) => run('ffprobe', ['-v', 'error', ...args]).toString();
const NAMES = { 1: 'High', 2: 'Main', 3: 'Constrained Baseline', 4: 'High', 5: 'High' };
const WANT_DIMS = { 1: [1080, 1920], 2: [1080, 1920], 3: [1080, 1920], 4: [1920, 1080], 5: [720, 1280] };
/** [x, y, colour] sample points of the marker clip in a 54x96 picture, and what colour must be there. */
const MARKS = [[2, 2, [255, 0, 0], 'top-left red'], [51, 2, [0, 255, 0], 'top-right green'], [2, 93, [0, 0, 255], 'bottom-left blue'], [51, 93, [255, 255, 255], 'bottom-right white'], [27, 48, [64, 64, 64], 'centre grey']];

/** The first frame as 54x96 RGB the way a player shows it (ffmpeg applies the file's rotation), checked against the four corner colours. */
function checkCorners(file, label) {
  const raw = run('ffmpeg', ['-v', 'error', '-i', file, '-frames:v', '1', '-vf', 'scale=54:96:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  for (const [x, y, rgb, what] of MARKS) {
    const o = (y * 54 + x) * 3;
    const got = [raw[o], raw[o + 1], raw[o + 2]];
    if (got.some((v, i) => Math.abs(v - rgb[i]) > 40)) fail(`${label}: ${what} is rgb(${got}) in the file as a player shows it (mirrored, upside down or sideways?)`);
  }
}

/** The file in Chrome's own <video>: its size after rotation, and the corner colours of a frame drawn from it. */
async function chromeVideo(pg, file) {
  return pg.evaluate(async (b64) => {
    const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'video/mp4' });
    const v = document.createElement('video');
    v.muted = true;
    v.src = URL.createObjectURL(blob);
    await new Promise((res, rej) => ((v.onloadeddata = res), (v.onerror = () => rej(new Error('Chrome cannot play the file: ' + v.error?.message)))));
    v.currentTime = 0.5;
    await new Promise((r) => (v.onseeked = r));
    const c = document.createElement('canvas');
    c.width = 54;
    c.height = 96;
    const g = c.getContext('2d', { willReadFrequently: true });
    const px = (x, y) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)];
    // Under load the seeked frame can be painted a moment later: draw again until the picture is not black (the marker clip's centre is grey).
    for (let i = 0; i < 30; i++) {
      g.drawImage(v, 0, 0, 54, 96);
      if (px(27, 48).some((x) => x > 0)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    return { w: v.videoWidth, h: v.videoHeight, corners: [[2, 2], [51, 2], [2, 93], [51, 93], [27, 48]].map(([x, y]) => px(x, y)) };
  }, fs.readFileSync(file).toString('base64'));
}

/** Every packet's presentation time (ms), sorted, of the video stream. */
const videoPts = (file) =>
  probe(['-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file])
    .trim()
    .split('\n')
    .map((x) => parseFloat(x) * 1000)
    .sort((a, b) => a - b);

/** AC2 on one file: H.264 MP4, exactly `frames` frames at a constant 33.3 ms step starting at 0, and (with `audio`) AAC-LC 48 kHz stereo starting at 0. */
function checkFile(file, label, rung, frames, audio) {
  const info = JSON.parse(probe(['-show_entries', 'stream=index,codec_type,codec_name,profile,width,height,start_time,duration,sample_rate,channels:stream_side_data=rotation:format=format_name,duration', '-of', 'json', file]));
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const [w, h] = WANT_DIMS[rung];
  const rot = v.side_data_list?.find((d) => d.rotation !== undefined)?.rotation;
  console.log(`  ${label}: ${v.codec_name} ${v.profile} ${v.width}x${v.height}${rot !== undefined ? ' rotation ' + rot : ''}${a ? ` + ${a.codec_name} ${a.profile} ${a.sample_rate} Hz ${a.channels} ch, audio starts ${a.start_time}` : ''}`);
  if (v.codec_name !== 'h264') fail(`${label}: video is ${v.codec_name}`);
  if (v.width !== w || v.height !== h) fail(`${label}: coded size ${v.width}x${v.height}, want ${w}x${h}`);
  if (v.profile !== NAMES[rung]) console.log(`  note: ${label} asked for ${NAMES[rung]} but the encoder wrote ${v.profile} (the stub-free headless encoder may ignore the profile)`);
  if (rung === 4 ? rot !== -90 : rot !== undefined && rot !== 0) fail(`${label}: rotation side data ${rot}, want ${rung === 4 ? -90 : 'none'}`);
  if (!/mp4/.test(info.format.format_name)) fail(`${label}: not an MP4`);
  const pts = videoPts(file);
  const gaps = pts.slice(1).map((t, i) => t - pts[i]);
  const worst = gaps.length ? Math.max(...gaps.map((g) => Math.abs(g - 1000 / FPS))) : 0;
  if (pts.length !== frames) fail(`${label}: ${pts.length} frames, want ${frames}`);
  if (Math.abs(pts[0]) > 0.5) fail(`${label}: first frame at ${pts[0].toFixed(2)} ms`);
  if (worst > 0.5) fail(`${label}: PTS step is not constant (worst error ${worst.toFixed(2)} ms)`);
  if (audio) {
    if (!a) return fail(`${label}: no audio track`);
    if (a.codec_name !== 'aac' || a.profile !== 'LC' || +a.sample_rate !== 48000 || a.channels !== 2) fail(`${label}: audio is ${a.codec_name} ${a.profile} ${a.sample_rate} Hz ${a.channels} ch, want AAC LC 48000 stereo`);
    if (Math.abs(parseFloat(a.start_time)) > 0.001) fail(`${label}: audio starts at ${a.start_time} s, want 0`);
    if (Math.abs(parseFloat(a.duration) - frames / FPS) > 0.025) fail(`${label}: audio lasts ${a.duration} s, video ${(frames / FPS).toFixed(3)} s`);
  } else if (a) fail(`${label}: a silent export has an audio track`);
}

for (const rung of RUNGS) {
  const label = `rung ${rung}`;
  if (!want(label)) continue;
  console.log(label);
  const logs = [];
  const pg = await open(`?vrung=${rung}`, undefined, logs);

  // The corner-marker clip: picture only, 2 s = 60 frames.
  const m = await pg.evaluate(() => window.qa.markerClip({ seconds: 2 }));
  const mfile = path.join(out, `marker-rung${rung}.mp4`);
  fs.writeFileSync(mfile, Buffer.from(m.b64, 'base64'));
  if (m.rung?.rung !== rung || m.encoder !== 'webcodecs') fail(`${label}: marker clip made by rung ${m.rung?.rung} / ${m.encoder}`);
  checkFile(mfile, `${label} marker clip`, rung, 60, false);
  checkCorners(mfile, `${label} marker clip`);
  const chrome = await chromeVideo(pg, mfile).catch((e) => ({ error: String(e) }));
  if (chrome.error) fail(`${label}: ${chrome.error}`);
  else {
    console.log(`  Chrome <video>: ${chrome.w}x${chrome.h}, corners ${JSON.stringify(chrome.corners)}`);
    // After rotation Chrome must show portrait: 1080x1920 on rungs 1-4 (rung 4 is stored landscape), 720x1280 on rung 5.
    if (rung === 5 ? chrome.w !== 720 || chrome.h !== 1280 : chrome.w !== 1080 || chrome.h !== 1920) fail(`${label}: Chrome shows ${chrome.w}x${chrome.h}, want portrait ${rung === 5 ? '720x1280' : '1080x1920'}`);
    MARKS.forEach(([, , rgb, what], i) => {
      if (chrome.corners[i].some((v, k) => Math.abs(v - rgb[k]) > 40)) fail(`${label}: in Chrome the ${what} is rgb(${chrome.corners[i]})`);
    });
  }

  // A 4 s story with the song: AC2's AAC and its start at 0.
  const v = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'bento', keep: true, music: { b64: song, start: 0, vol: 1 } });
  if (v.error) {
    fail(`${label}: ${v.error}`);
  } else {
    const file = path.join(out, `bento-music-rung${rung}.mp4`);
    fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
    console.log(`  Reel with music: ${(v.bytes / 1e6).toFixed(2)} MB in ${(v.ms / 1000).toFixed(1)} s, rung ${v.rung?.rung}, audio ${v.audio}`);
    if (v.rung?.rung !== rung || v.encoder !== 'webcodecs' || v.audio === 'none') fail(`${label}: Reel made by rung ${v.rung?.rung} / ${v.encoder} / audio ${v.audio}`);
    checkFile(file, `${label} Reel`, rung, Math.round(v.seconds * FPS), true);
    if (v.bytes > MAX_BYTES) fail(`${label}: ${v.bytes} bytes is over the cap`);
  }
  await pg.close();
}

/* ---------- 5. none = today's behaviour (AC5) ---------- */

if (want('none')) {
  console.log('none');
  const pg = await open('?vrung=none');
  const v = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'bento', keep: true, music: { b64: song, start: 0, vol: 1 } });
  const f = await pg.evaluate(() => window.qa.videoFormat());
  console.log(`  Reel with music: ${v.error ?? `${v.encoder}, audio ${v.audio}, why ${v.audioWhy}`}; the Save sheet's format ${JSON.stringify(f)}`);
  if (v.encoder !== 'mediarecorder' || v.audio !== 'none' || v.audioWhy !== 'no-h264') fail(`none: ${v.encoder} / audio ${v.audio} / why ${v.audioWhy}, want mediarecorder / none / no-h264`);
  await pg.close();
}

/* ---------- 5b. runtime fall-through (review M1): a rung that passes isConfigSupported but fails while encoding ---------- */

/** Wraps VideoEncoder: logs every configure() as "codec WxH" and breaks the configs `window.__fail.match(cfg)` picks, the way `window.__fail.mode` says:
 *  'configure' (configure() throws), 'encode' (the error callback fires after 12 frames and nothing more comes out), 'stall' (frames go in, nothing comes out, the queue never drains). */
const failing = () => {
  const Real = window.VideoEncoder;
  window.__configures = [];
  window.VideoEncoder = class extends Real {
    constructor(init) {
      super(init);
      this.__init = init;
      this.__n = 0;
      this.__bad = false;
    }
    configure(cfg) {
      const f = window.__fail;
      window.__configures.push(`${cfg.codec} ${cfg.width}x${cfg.height}`);
      this.__bad = !!f?.match(cfg) && !(f.times !== undefined && f.times <= 0);
      if (this.__bad && f.times !== undefined) f.times--;
      if (this.__bad && f.mode === 'configure' && f.hide) {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      }
      if (this.__bad && f.mode === 'configure') throw new Error('stub: configure refused');
      return super.configure(cfg);
    }
    encode(frame, opts) {
      if (this.__bad) {
        const mode = window.__fail.mode;
        this.__n++;
        if (mode === 'encode') {
          // `hide`: the page goes to the background just before the encoder dies (document.hidden + a visibilitychange), as when the app is backgrounded.
          if (this.__n === 12 && window.__fail.hide) {
            Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
            document.dispatchEvent(new Event('visibilitychange'));
          }
          if (this.__n === 12) this.__init.error(new DOMException('stub: the encoder died', window.__fail.errName || 'EncodingError'));
          if (this.__n >= 12) return;
        }
        if (mode === 'stall') return;
      }
      return super.encode(frame, opts);
    }
    get encodeQueueSize() {
      return this.__bad && window.__fail.mode === 'stall' ? this.__n : super.encodeQueueSize;
    }
  };
};
const bothStubs = `(${stub})();(${failing})();`;
const setFail = (pg, mode, match, extra = {}) => pg.evaluate(([m, f, x]) => (window.__fail = { mode: m, match: new Function('c', `return ${f}`), ...x }), [mode, match, extra]);
const lsBad = (pg) => pg.evaluate(() => localStorage.getItem('pq-bad-h264'));
const save = (pg, music) => pg.evaluate((a) => window.qa.exportVideo(a), { id: 'bento', keep: true, ...(music ? { music: { b64: song, start: 0, vol: 1 } } : {}) });
const confs = (pg) => pg.evaluate(() => window.__configures);

if (want('runtime')) {
  // A. rung 1 (High) refuses at configure(): the Reel with music comes from rung 2 (H.264 + AAC), and the next save goes straight to rung 2.
  {
    const label = 'runtime: High configure() fails';
    const logs = [];
    const pg = await open('', bothStubs, logs);
    await setFail(pg, 'configure', `c.codec === '${HIGH}'`);
    const v = await save(pg, true);
    const calls1 = await pg.evaluate(() => window.__calls.length);
    const file = path.join(out, 'runtime-configure-rung2.mp4');
    if (v.b64) fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
    console.log(`${label}: ${v.error ?? `rung ${v.rung?.rung}, ${v.encoder}, audio ${v.audio}`}; configure() calls ${(await confs(pg)).join(' | ')}`);
    if (v.encoder !== 'webcodecs' || v.rung?.rung !== 2 || v.audio === 'none') fail(`${label}: made by ${v.encoder} on rung ${v.rung?.rung}, audio ${v.audio}`);
    if ((await confs(pg)).join() !== `${HIGH} 1080x1920,${MAIN} 1080x1920`) fail(`${label}: configure() calls ${(await confs(pg)).join(' | ')}`);
    if (v.b64) checkFile(file, label, 2, Math.round(v.seconds * FPS), true);
    if (!logs.some((l) => /runtime fail 1 High 1080x1920/.test(l))) fail(`${label}: no "runtime fail" line in the console`);
    const note = (await pg.evaluate(() => window.qa.ladder())).note;
    if (!note.fails?.some((l) => /^runtime fail 1 High 1080x1920: /.test(l)) || !note.taken.startsWith('2')) fail(`${label}: the ladder note is ${JSON.stringify(note)}`);
    // The second save in this session: straight to rung 2, no new probe call for the bad config, no configure() of it.
    const v2 = await save(pg, true);
    const after = await confs(pg);
    console.log(`  second save: rung ${v2.rung?.rung}, ${v2.encoder}, audio ${v2.audio}; configure() calls now ${after.length}, isConfigSupported calls ${calls1} -> ${await pg.evaluate(() => window.__calls.length)}`);
    if (v2.encoder !== 'webcodecs' || v2.rung?.rung !== 2 || v2.audio === 'none') fail(`${label}: second save made by ${v2.encoder} on rung ${v2.rung?.rung}`);
    if (after.join() !== `${HIGH} 1080x1920,${MAIN} 1080x1920,${MAIN} 1080x1920`) fail(`${label}: the second save tried ${after.slice(2).join(' | ')} (the bad config must not be tried again)`);
    // Across page loads a failure is only COUNTED (one unlucky take must not lock a phone out of a rung): after one failure and a reload the ladder
    // still asks for High (rung 1) ...
    const reload = async () => {
      await pg.reload();
      await pg.waitForFunction(() => window.qa);
      await pg.evaluate(() => window.qa.init());
    };
    const stored1 = await pg.evaluate(() => localStorage.getItem('pq-bad-h264'));
    await reload();
    let r = await pg.evaluate(() => window.qa.ladder());
    let asked = await pg.evaluate(() => window.__calls);
    console.log(`  after one failure and a reload: stored ${stored1}; ladder asked ${asked.join(' | ')}, took rung ${r.rung?.rung}`);
    if (!stored1?.includes('"avc1.640028 1080x1920":1')) fail(`${label}: the first failure was not counted in localStorage (${stored1})`);
    if (asked[0] !== `${HIGH} 1080x1920` || r.rung?.rung !== 1) fail(`${label}: after one failure the ladder must still try rung 1 (asked ${asked.join(' | ')}, took ${r.rung?.rung})`);
    // ... and the second failure (a second page load) makes it permanent for this browser build + user agent.
    await setFail(pg, 'configure', `c.codec === '${HIGH}'`);
    const v3 = await save(pg, false);
    const stored2 = await pg.evaluate(() => localStorage.getItem('pq-bad-h264'));
    await reload();
    r = await pg.evaluate(() => window.qa.ladder());
    asked = await pg.evaluate(() => window.__calls);
    console.log(`  second failure: made on rung ${v3.rung?.rung}; stored ${stored2}; after a reload the ladder asked ${asked.join(' | ')}, took rung ${r.rung?.rung}, skipped ${r.note.skipped?.join(', ')}`);
    if (v3.rung?.rung !== 2) fail(`${label}: the save after the reload came from rung ${v3.rung?.rung}`);
    if (!stored2?.includes('"avc1.640028 1080x1920":2')) fail(`${label}: the second failure was not counted (${stored2})`);
    if (asked[0] !== `${MAIN} 1080x1920` || r.rung?.rung !== 2 || !r.note.skipped?.some((x) => /^1 High/.test(x))) fail(`${label}: after two failures the ladder asked ${asked.join(' | ')} and took rung ${r.rung?.rung}`);
    await pg.close();
  }
  // B. High and Main fail MID-encode (the error callback): two demotions, rung 3 makes the (silent) file.
  {
    const label = 'runtime: High and Main die mid-encode';
    const pg = await open('', bothStubs);
    await setFail(pg, 'encode', `c.codec !== '${BASE}'`);
    const v = await save(pg, false);
    const file = path.join(out, 'runtime-encode-rung3.mp4');
    if (v.b64) fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
    console.log(`${label}: ${v.error ?? `rung ${v.rung?.rung}, ${v.encoder}`}; configure() calls ${(await confs(pg)).join(' | ')}`);
    if (v.encoder !== 'webcodecs' || v.rung?.rung !== 3) fail(`${label}: made by ${v.encoder} on rung ${v.rung?.rung}`);
    if (v.b64) checkFile(file, label, 3, Math.round(v.seconds * FPS), false);
    await pg.close();
  }
  // C. Every config fails: a save may give up on two configs (remembered as bad) and a third try that fails ends the take (marks nothing more); the real-time
  // recorder then makes the silent file. While a rung is left the reason is "encoder" (Try again); once no rung is left it is "no-h264" (the honest copy).
  // Nine configs: saves 1-4 give up on two each and leave one on trial; the fifth fails on the last one; after that the encoder is not asked at all.
  {
    const label = 'runtime: every config fails';
    const pg = await open('', bothStubs);
    await setFail(pg, 'configure', 'true');
    const whys = [];
    let last = 0;
    for (let n = 1; n <= 8; n++) {
      const v = await save(pg, true);
      const c = await confs(pg);
      whys.push(v.audioWhy);
      console.log(`${label}, save ${n}: ${v.error ?? `${v.encoder}, audio ${v.audio}, why ${v.audioWhy}`}; configure() calls this save ${c.length - last}, ${c.length} in all`);
      if (v.encoder !== 'mediarecorder' || v.audio !== 'none') fail(`${label}, save ${n}: ${v.encoder} / audio ${v.audio}, want mediarecorder / none`);
      if (v.audioWhy === 'no-h264') {
        const again = await save(pg, true);
        const c2 = await confs(pg);
        console.log(`  one more save: ${again.encoder}, why ${again.audioWhy}, configure() calls ${c2.length - c.length}`);
        if (c2.length !== c.length || again.audioWhy !== 'no-h264' || again.encoder !== 'mediarecorder') fail(`${label}: after the last config the encoder is still asked (${c2.length - c.length} calls) / why ${again.audioWhy}`);
        break;
      }
      last = c.length;
    }
    const r = await pg.evaluate(() => window.qa.ladder());
    const total = (await confs(pg)).length;
    if (r.rung !== null || whys.join() !== 'encoder,encoder,encoder,encoder,no-h264' || total !== 13) fail(`${label}: reasons ${whys.join()}, ${total} configure() calls, ladder ${JSON.stringify(r.rung)}; want encoder x4 then no-h264, 13 calls, none left`);
    if (r.note.fails?.length !== 9) fail(`${label}: ${r.note.fails?.length} runtime fails logged, want 9 (every config was given up on once)`);
    await pg.close();
  }
  // C1. The page is in the background when the encoder dies (hidden + visibilitychange), or the OS takes the codec back (QuotaExceededError): that says nothing
  // about the rung. It is tried once more on the same rung; nothing is remembered (no session mark, no localStorage write).
  for (const t of [
    { label: 'runtime: encoder dies while the page is hidden, once', extra: { hide: true, times: 1 }, times: 'once' },
    { label: 'runtime: QuotaExceededError (codec reclaimed), once', extra: { errName: 'QuotaExceededError', times: 1 }, times: 'once' },
    { label: 'runtime: encoder dies while the page is hidden, again and again', extra: { hide: true }, times: 'always' },
  ]) {
    if (!want(t.label)) continue;
    const pg = await open('', bothStubs);
    await setFail(pg, 'encode', `c.codec === '${HIGH}'`, t.extra);
    const v = await save(pg, true);
    await pg.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }));
    const c = await confs(pg);
    const r = await pg.evaluate(() => window.qa.ladder());
    const stored = await lsBad(pg);
    console.log(`${t.label}: ${v.error ?? `${v.encoder}, rung ${v.rung?.rung}, audio ${v.audio}, why ${v.audioWhy}`}; configure() calls ${c.join(' | ')}; stored ${stored}; skipped ${JSON.stringify(r.note.skipped)}; ladder rung ${r.rung?.rung}`);
    if (stored || r.note.skipped?.length || r.rung?.rung !== 1) fail(`${t.label}: a take that died in the background marked the rung bad (stored ${stored}, skipped ${JSON.stringify(r.note.skipped)}, rung ${r.rung?.rung})`);
    if (t.times === 'once') {
      if (v.encoder !== 'webcodecs' || v.rung?.rung !== 1 || v.audio === 'none' || c.join() !== `${HIGH} 1080x1920,${HIGH} 1080x1920`) fail(`${t.label}: want the same rung 1 tried twice and a file with music (got ${v.encoder}, rung ${v.rung?.rung}, audio ${v.audio}, ${c.join(' | ')})`);
    } else if (v.encoder !== 'mediarecorder' || v.audio !== 'none' || v.audioWhy !== 'encoder' || c.length !== 2) {
      fail(`${t.label}: want MediaRecorder, silent, reason "encoder" (Try again) after two tries (got ${v.encoder}, ${v.audio}, ${v.audioWhy}, ${c.length} configure() calls)`);
    }
    await pg.close();
  }
  // C1b. A configure() that throws is the config's fault even when the page is in the background (the user switched app right after tapping Save): demoted and counted.
  {
    const label = 'runtime: configure() throws while the page is hidden';
    const pg = await open('', bothStubs);
    await setFail(pg, 'configure', `c.codec === '${HIGH}'`, { hide: true });
    const v = await save(pg, true);
    await pg.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }));
    const stored = await lsBad(pg);
    console.log(`${label}: ${v.error ?? `${v.encoder}, rung ${v.rung?.rung}, audio ${v.audio}`}; stored ${stored}`);
    if (v.encoder !== 'webcodecs' || v.rung?.rung !== 2 || v.audio === 'none' || !stored?.includes('"avc1.640028 1080x1920":1')) fail(`${label}: want rung 2 with music and the High failure counted (got ${v.encoder}, rung ${v.rung?.rung}, stored ${stored})`);
    await pg.close();
  }
  // C3. Size retry: one save has ONE demotion budget (the retry cannot demote twice more) and a retry that lost the song keeps the first take WITH music (even over the cap).
  {
    const label = 'runtime: size retry shares the budget, and the take within the cap wins over the one with the song';
    // The first take is on rung 2: High fails at configure() (demotion 1), Main takes it and its frames are padded (300 kB each) to 36 MB. The retry's Main and
    // Baseline fail too: with the budget left (one demotion) the retry demotes once, gives up on the next and the real-time recorder makes a small silent file. The first take (37 MB, with music) is over the 15 MB cap, so the small silent one wins, with the reason 'encoder'.
    const padMain = () => {
      const Real = window.VideoEncoder;
      window.VideoEncoder = class extends Real {
        constructor(init) {
          const st = { pad: false };
          super({
            ...init,
            output(chunk, meta) {
              if (!st.pad) return init.output(chunk, meta);
              const frame = new Uint8Array(chunk.byteLength);
              chunk.copyTo(frame);
              const pad = 300_000;
              const o = new Uint8Array(frame.length + 4 + pad);
              o.set(frame);
              new DataView(o.buffer).setUint32(frame.length, pad, false);
              o[frame.length + 4] = 12;
              init.output(new EncodedVideoChunk({ type: chunk.type, timestamp: chunk.timestamp, duration: chunk.duration, data: o }), meta);
            },
          });
          this.__st = st;
        }
        configure(cfg) {
          this.__st.pad = cfg.codec === 'avc1.4D0028' && window.__configures.length <= 2;
          return super.configure(cfg);
        }
      };
    };
    const pg = await open('', `(${padMain})();(${failing})();(${stub})();`);
    // Wrapping order: failing() wraps padMain's class, so its configure() logs, then calls the padding class.
    await setFail(pg, 'configure', `c.codec === '${HIGH}' || window.__configures.length >= 3`);
    const v = await save(pg, true);
    const c = await confs(pg);
    console.log(`${label}: ${v.error ?? `${(v.bytes / 1e6).toFixed(1)} MB by ${v.encoder} rung ${v.rung?.rung}, audio ${v.audio}, why ${v.audioWhy}`}; configure() calls ${c.join(' | ')}`);
    if (v.error || v.encoder !== 'mediarecorder' || v.audio !== 'none' || v.audioWhy !== 'encoder' || v.bytes > MAX_BYTES) fail(`${label}: want the small silent retry within the cap, reason 'encoder' (got ${v.error ?? v.encoder}, audio ${v.audio}, why ${v.audioWhy}, ${v.bytes} bytes)`);
    if (c.length !== 4) fail(`${label}: ${c.length} configure() calls (${c.join(' | ')}), want 4: High, Main, then the retry's Main and Baseline`);
    await pg.close();
  }
  // C2. A failure that is not the encoder's (here VideoFrame cannot be made, like a drawing error) says nothing about the rung: no fall-through, nothing remembered.
  {
    const label = 'runtime: a non-encoder error';
    const pg = await open('', bothStubs);
    await pg.evaluate(() => (window.VideoFrame = function () { throw new Error('stub: VideoFrame refused'); }));
    const v = await save(pg, false);
    const r = await pg.evaluate(() => window.qa.ladder());
    const stored = await pg.evaluate(() => localStorage.getItem('pq-bad-h264'));
    console.log(`${label}: ${v.error ?? `${v.encoder}`}; configure() calls ${(await confs(pg)).length}; stored ${stored}; ladder still rung ${r.rung?.rung}`);
    if (v.encoder !== 'mediarecorder' || (await confs(pg)).length !== 1 || stored || r.rung?.rung !== 1) fail(`${label}: ${v.encoder}, ${(await confs(pg)).length} configure() calls, stored ${stored}, rung ${r.rung?.rung}`);
    await pg.close();
  }
  // D. A forced rung is a test tool: it does not fall through (and does not remember anything).
  {
    const label = 'runtime: forced rung 1 fails';
    const pg = await open('?vrung=1', bothStubs);
    await setFail(pg, 'configure', `c.codec === '${HIGH}'`);
    const v = await save(pg, true);
    console.log(`${label}: ${v.error ?? `${v.encoder}, audio ${v.audio}, why ${v.audioWhy}`}; configure() calls ${(await confs(pg)).join(' | ')}`);
    if (v.encoder !== 'mediarecorder' || v.audioWhy !== 'encoder' || (await confs(pg)).length !== 1) fail(`${label}: ${v.encoder}, why ${v.audioWhy}, ${(await confs(pg)).length} configure() calls`);
    await pg.close();
  }
}

/* ---------- 6. the size guard's second take, on every rung (AC8) ---------- */

/** The first encoder's frames are padded with H.264 filler data (valid, ignored by players) until the file is far over 15 MB (as qa/video.mjs does). */
const padFirstTake = () => {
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
                const pad = 100_000;
                const o = new Uint8Array(frame.length + 4 + pad);
                o.set(frame);
                new DataView(o.buffer).setUint32(frame.length, pad, false);
                o[frame.length + 4] = 12;
                init.output(new EncodedVideoChunk({ type: chunk.type, timestamp: chunk.timestamp, duration: chunk.duration, data: o }), meta);
              },
            }
          : init,
      );
    }
  };
};
for (const rung of process.env.SKIP_RETRY ? [] : RUNGS) {
  const label = `size retry rung ${rung}`;
  if (!want(label)) continue;
  const logs = [];
  const pg = await open(`?vrung=${rung}`, padFirstTake, logs);
  await pg.evaluate(() => window.qa.loadSamples?.());
  const v = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'w0-dump', bodies: 8, swipe: true, keep: true, real: true });
  const retried = logs.find((l) => /over 15000000 bytes, re-encoded at (\d+) bps/.test(l));
  const file = path.join(out, `retry-rung${rung}.mp4`);
  if (v.b64) fs.writeFileSync(file, Buffer.from(v.b64, 'base64'));
  console.log(`${label}: ${v.error ?? `${(v.bytes / 1e6).toFixed(2)} MB by ${v.encoder} rung ${v.rung?.rung}; ${retried ?? 'no re-encode logged'}`}`);
  if (!retried) fail(`${label}: the over-size first take was not encoded again`);
  // Review S2/S4: the first take's log line names the bitrate the encoder really got (the rung's share of the budget); the retry is 80% of THAT, no floor.
  const firstBps = +(logs.find((l) => /\[postique\] video webcodecs rung \d.* at (\d+) bps/.test(l))?.match(/ at (\d+) bps/)?.[1] ?? 0);
  const retryBps = +(retried?.match(/re-encoded at (\d+) bps/)?.[1] ?? 0);
  console.log(`  first take ${firstBps} bps, retry ${retryBps} bps (${(retryBps / firstBps).toFixed(3)} x)`);
  if (!firstBps || retryBps !== Math.floor(firstBps * 0.8)) fail(`${label}: retry at ${retryBps} bps is not 80% of the first take's ${firstBps} bps`);
  if (v.error || v.bytes > MAX_BYTES) fail(`${label}: ${v.error ?? v.bytes + ' bytes'} is over the cap`);
  if (v.encoder !== 'webcodecs' || v.rung?.rung !== rung) fail(`${label}: made by ${v.encoder} on rung ${v.rung?.rung}`);
  if (v.b64) checkFile(file, label, rung, Math.round(v.seconds * FPS), false);
  await pg.close();
}

/* ---------- 7. telemetry in the report and the Audio check (AC7) ---------- */

if (want('telemetry')) {
  const pg = await open('?vrung=4', stub);
  const t = await pg.evaluate(() => window.qa.telemetry());
  console.log(`telemetry: measure report line "${t.ladderLine}"`);
  if (!/H\.264 ladder: took 4 High 1920x1080 rotated/.test(t.ladderLine) || !/4 High 1920x1080 rotated true/.test(t.ladderLine)) fail(`the measure report's ladder line is "${t.ladderLine}"`);
  if (!t.audioCheck.some((l) => /\(a1\) H\.264 ladder: took rung 4 High 1920x1080 rotated/.test(l)) || !t.audioCheck.some((l) => /\(a1\)\s+4 High 1920x1080 rotated true/.test(l))) fail(`the Audio check does not list the ladder:\n${t.audioCheck.filter((l) => /\(a[12]\)/.test(l)).join('\n')}`);
  else console.log(t.audioCheck.filter((l) => /\(a[12]\)/.test(l)).map((l) => '  ' + l).join('\n'));
  await pg.close();
}

// What a full fall-through costs on this machine with the real encoder: nine real isConfigSupported calls in a row (AC1: probe <= 300 ms).
{
  const pg = await open('');
  const ms = await pg.evaluate(async () => {
    const t0 = performance.now();
    for (const [codec, w, h] of [['avc1.640028', 1080, 1920], ['avc1.4D0028', 1080, 1920], ['avc1.42E028', 1080, 1920], ['avc1.640028', 1920, 1080], ['avc1.4D0028', 1920, 1080], ['avc1.42E028', 1920, 1080], ['avc1.640028', 720, 1280], ['avc1.4D0028', 720, 1280], ['avc1.42E028', 720, 1280]])
      await VideoEncoder.isConfigSupported({ codec, width: w, height: h, bitrate: 12e6, framerate: 30, avc: { format: 'avc' } });
    return performance.now() - t0;
  });
  const r = await pg.evaluate(() => window.qa.ladder());
  // The real probe on desktop stops at rung 1 (one call) and must stay in budget. The nine-in-a-row figure is what a phone that falls to rung 5 pays
  // here (software encoder, about 35 ms a call, the first one includes warm-up): reported, and only a runaway (5 s) fails.
  console.log(`probe time: real ladder ${r.note.ms.toFixed(0)} ms (rung ${r.rung.rung}, budget 300 ms); all nine configs asked in a row ${ms.toFixed(0)} ms (information)`);
  if (r.note.ms > 300) fail(`the probe took ${r.note.ms.toFixed(0)} ms`);
  if (ms > 5000) fail(`nine configs took ${ms.toFixed(0)} ms`);
  await pg.close();
}

await browser.close();
console.log(problems.length ? `FAILED (${out})` : `all ladder checks passed (${out})`);
process.exit(problems.length ? 1 : 0);
