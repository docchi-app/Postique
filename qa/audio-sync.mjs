#!/usr/bin/env node
/*
 * W3b AC-B7 (ported from spike S2): a Reel saved WITH music, beat-synced. Exports a clip whose video flashes white on the beat frames and whose audio is a click
 * track with a click on every beat (the song cut at a beat, last 300 ms faded, encoded to AAC 128 kbps and muxed next to the H.264 track by
 * src/engine/export.ts, music from src/music/section.ts). Then demuxes the MP4 with ffmpeg and measures, for every beat k, the click's time against the flash frame's
 * presentation time. Pass: every beat within 1 frame (33.3 ms), AAC-LC stereo 48 kHz in the file, audio as long as the video, <= 15 MB,
 * the last 300 ms faded.
 *
 *   node qa/audio-sync.mjs
 *     URL=http://localhost:5173   desktop: the QA harness page of the dev server (Playwright; CHROME_CHANNEL=chrome for installed Chrome)
 *     CDP=http://127.0.0.1:9222   Android: the app's WebView over adb forward (the APK built with PQ_TEST=1, see android/ci/audio.sh)
 *     OUT=dir                     keeps the MP4s and results.json (default a temp folder)
 *     CASES=wav-120-10,mp3-128-10 only these cases (default: all for the target)
 *     STUB_TRANSCODE=1            B-042b: desktop only; ffmpeg stands in for the phone's transcoder (qa/slowstub.mjs), so RUNGS=b (the slow path: VP8 WebM
 *                                 + WAV staged, finished to H.264 + AAC) can be run in Chromium. The real transcoder is proved on the emulator (android/ci/transcode.sh).
 *     SLOW_TOLERANCE=1            B-042b, with the Android slow path: the phone's Transformer ends the audio at the last video frame's start, up to ~50 ms before the video's end,
 *                                 so the audio-length check allows 60 ms, the fade windows are read against that shorter file, and a file over 15 MB is a note, not a
 *                                 failure (the emulator's SOFTWARE H.264 encoder cannot go below ~4.4 Mbps on this noise clip; the size retry still runs).
 *     RUNGS=1,3,4,5               B-042a AC4: run the cases once per forced H.264 ladder rung (desktop only: ?vrung=N on the harness page). Default
 *                                 case with RUNGS is wav-128-10; the file must come from that rung (rung 4 is stored landscape with a rotation flag).
 *
 * Needs ffmpeg and ffprobe on the PATH.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { installTranscodeStub } from './slowstub.mjs';

const FPS = 30;
const FRAME_MS = 1000 / FPS;
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-audio-'));
fs.mkdirSync(out, { recursive: true });
const problems = [];
const fail = (m) => {
  problems.push(m);
  console.log('  FAIL ' + m);
};

/* ---------- the song: a click on every beat over a quiet 220 Hz tone ---------- */

const RATE = 44100; // a song at 44.1 kHz, so the 48 kHz resampling is part of the test
const SONG_SECONDS = 36;
const PHASE = 0.137; // the first beat is not at 0: the section starts on a beat at an odd place in the song

function clickWav(bpm) {
  const n = Math.round(SONG_SECONDS * RATE);
  const pcm = new Float32Array(n);
  for (let i = 0; i < n; i++) pcm[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / RATE);
  const beat = 60 / bpm;
  const len = Math.round(0.003 * RATE);
  for (let k = 0; PHASE + k * beat < SONG_SECONDS - 0.1; k++) {
    const s0 = Math.round((PHASE + k * beat) * RATE);
    for (let j = 0; j < len && s0 + j < n; j++) pcm[s0 + j] += 0.7 * Math.sin((2 * Math.PI * 2000 * j) / RATE) * Math.exp(-j / (0.001 * RATE));
  }
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0), buf.writeUInt32LE(36 + n * 4, 4), buf.write('WAVEfmt ', 8), buf.writeUInt32LE(16, 16), buf.writeUInt16LE(1, 20), buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(RATE, 24), buf.writeUInt32LE(RATE * 4, 28), buf.writeUInt16LE(4, 32), buf.writeUInt16LE(16, 34), buf.write('data', 36), buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-32767, Math.min(32767, Math.round(pcm[i] * 32767)));
    buf.writeInt16LE(v, 44 + i * 4), buf.writeInt16LE(v, 46 + i * 4);
  }
  return buf;
}

/** The song as a file of the wanted format (wav, mp3, m4a), made by ffmpeg from the WAV. */
function songFile(fmt, bpm) {
  const wav = path.join(out, `song-${bpm}.wav`);
  if (!fs.existsSync(wav)) fs.writeFileSync(wav, clickWav(bpm));
  if (fmt === 'wav') return fs.readFileSync(wav);
  const file = path.join(out, `song-${bpm}.${fmt}`);
  const codec = fmt === 'mp3' ? ['-c:a', 'libmp3lame', '-b:a', '128k'] : ['-c:a', 'aac', '-b:a', '128k'];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, ...codec, file]);
  return fs.readFileSync(file);
}

/* ---------- the cases ---------- */

// fmt-bpm-seconds. The section starts on the 8th beat after the song's first, so the first click is at the section's start.
const ALL = [
  { fmt: 'wav', bpm: 120, seconds: 10 },
  { fmt: 'wav', bpm: 128, seconds: 10 },
  { fmt: 'wav', bpm: 128, seconds: 20 },
  { fmt: 'mp3', bpm: 128, seconds: 10 },
  { fmt: 'm4a', bpm: 128, seconds: 10 },
  { fmt: 'wav', bpm: 128, seconds: 10, silent: true },
  { fmt: 'wav', bpm: 128, seconds: 20, silent: true },
  { fmt: 'wav', bpm: 128, seconds: 10, vol: 0 },
];
// The 30 s Reel (B-042b: time and heap on the slow path) is opt-in: CASES=wav-128-30.
const LONG = { fmt: 'wav', bpm: 128, seconds: 30 };
const ANDROID = ALL;
// A forced ladder rung (B-042a): the target page opens with ?vrung=N and every case's name carries the rung.
const RUNGS = process.env.RUNGS?.split(',').filter(Boolean);
let rungNow = '';
const baseName = (c) => `${c.vol === 0 ? 'vol0-' : ''}${c.silent ? 'silent' : c.fmt}-${c.bpm}-${c.seconds}`;
const name = (c) => baseName(c) + (rungNow ? `-rung${rungNow}` : '');
if (RUNGS && process.env.CDP) throw new Error('RUNGS needs the desktop target (?vrung=N): not with CDP');
const want = process.env.CASES?.split(',') ?? (RUNGS ? ['wav-128-10'] : undefined);
const cases = [...(process.env.CDP ? ANDROID : ALL), ...(want?.includes(baseName(LONG)) ? [LONG] : [])].filter((c) => !want || want.includes(baseName(c)));

/* ---------- the target: a desktop page (Playwright) or an Android WebView (raw DevTools) ---------- */

async function openTarget(rung) {
  if (process.env.CDP) {
    const base = process.env.CDP;
    const targets = await (await fetch(base + '/json')).json();
    const page = targets.find((x) => x.type === 'page' && /^https?:\/\/localhost/.test(x.url)) ?? targets.find((x) => x.type === 'page');
    if (!page) throw new Error('no page in the WebView');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = rej)));
    let id = 0;
    const waiting = new Map();
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      waiting.get(msg.id)?.(msg);
    };
    return {
      label: 'Android WebView',
      call: (fn, args, timeoutS = 600) =>
        new Promise((resolve, reject) => {
          const my = ++id;
          const timer = setTimeout(() => reject(new Error(`${fn}: no answer in ${timeoutS} s`)), timeoutS * 1000);
          waiting.set(my, (msg) => {
            clearTimeout(timer);
            if (msg.error || msg.result?.exceptionDetails) reject(new Error(JSON.stringify(msg.error ?? msg.result.exceptionDetails).slice(0, 600)));
            else resolve(msg.result.result.value);
          });
          ws.send(JSON.stringify({ id: my, method: 'Runtime.evaluate', params: { expression: `window.__pqTest.${fn}(${JSON.stringify(args ?? {})})`, awaitPromise: true, returnByValue: true, userGesture: true } }));
        }),
      close: () => ws.close(),
    };
  }
  const require = createRequire(import.meta.url);
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
  }
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
    ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
    ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}),
  });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  page.on('pageerror', (e) => problems.push(String(e)));
  if (process.env.STUB_TRANSCODE) await installTranscodeStub(page);
  await page.goto((process.env.URL || 'http://localhost:5173') + '/qa/harness.html' + (rung ? `?vrung=${rung}` : ''));
  await page.waitForFunction(() => window.qa);
  await page.evaluate(() => window.qa.init());
  return {
    label: 'desktop Chrome',
    call: (fn, args) => page.evaluate(([f, a]) => window.qa[f](a), [fn, args ?? {}]),
    close: () => browser.close(),
  };
}

/* ---------- measuring a saved file ---------- */

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { maxBuffer: 1 << 30, ...opts });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr?.toString().slice(-400)}`);
  return r.stdout;
};
const probe = (args) => JSON.parse(run('ffprobe', ['-v', 'error', '-of', 'json', ...args]).toString());

/** Times (ms) of the white flash frames: frame i is a flash when its mean gray is above 235 (the busy picture stays under 200). */
function flashTimes(file) {
  const pts = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file])
    .toString().trim().split('\n').map((x) => parseFloat(x) * 1000).sort((a, b) => a - b);
  const gray = run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v:0', '-vf', 'scale=8:8:flags=area,format=gray', '-f', 'rawvideo', '-']);
  const frames = gray.length / 64;
  if (frames !== pts.length) throw new Error(`${frames} decoded frames but ${pts.length} packets`);
  const flashes = [];
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    for (let p = 0; p < 64; p++) sum += gray[f * 64 + p];
    if (sum / 64 > 235) flashes.push({ frame: f, ms: pts[f] });
  }
  return { flashes, frames, firstMs: pts[0] };
}

/** The saved audio as mono float samples at 48 kHz, the way a player renders it (edit list honoured) or a naive one (ignored). */
function audioSamples(file, ignoreEditList) {
  const buf = run('ffmpeg', ['-v', 'error', ...(ignoreEditList ? ['-ignore_editlist', '1'] : []), '-i', file, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-']);
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
}

/** Click times (ms): the loudest sample of every burst above 0.55 (the tone is 0.2); a refractory gap of 150 ms. */
function clickTimes(x, rate = 48000) {
  const found = [];
  let i = 0;
  while (i < x.length) {
    if (Math.abs(x[i]) < 0.55) {
      i++;
      continue;
    }
    let best = i;
    const end = Math.min(x.length, i + Math.round(0.01 * rate));
    for (let j = i; j < end; j++) if (Math.abs(x[j]) > Math.abs(x[best])) best = j;
    found.push((best / rate) * 1000);
    i += Math.round(0.15 * rate);
  }
  return found;
}

/** Median |x| of the 50 ms window ending `msFromEnd` before the end of the audio (the median ignores the 3 ms clicks, so it follows the tone). */
function toneLevel(x, endMs, rate = 48000) {
  const hi = Math.round(((endMs) / 1000) * rate);
  const lo = hi - Math.round(0.05 * rate);
  const a = Array.from(x.subarray(Math.max(0, lo), Math.min(x.length, hi)), Math.abs).sort((p, q) => p - q);
  return a[a.length >> 1] ?? 0;
}

function analyse(file, c, r) {
  const info = probe(['-show_entries', 'stream=index,codec_type,codec_name,profile,sample_rate,channels,bit_rate,duration,start_time,width,height:format=duration,size', file]);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const res = {
    case: name(c),
    video: v ? `${v.codec_name} ${v.width}x${v.height}` : 'no video',
    audio: a && `${a.codec_name} ${a.profile} ${a.sample_rate} Hz ${a.channels} ch ${(a.bit_rate / 1000) | 0} kbps`,
    mb: r.bytes / 1e6,
    exportS: r.ms / 1000,
    decodeS: r.decodeMs && r.decodeMs / 1000,
    audioPath: r.audio,
    audioWhy: r.audioWhy,
    encoder: r.encoder,
    peakHeapMB: r.peakHeapMB,
    rung: r.rung?.rung,
  };
  if (rungNow) {
    // B-042a: the file must come from the forced rung, at that rung's picture size (rung 4 is stored landscape; a rotation flag makes it portrait).
    const dims = { 1: '1080x1920', 2: '1080x1920', 3: '1080x1920', 4: '1920x1080', 5: '720x1280', b: '1080x1920' }[rungNow];
    // Rung B (B-042b) leaves no H.264 rung behind it: its file comes from the transcoder, which says so in `encoder`.
    if (rungNow === 'b' ? r.encoder !== 'transcode' : String(r.rung?.rung) !== rungNow) fail(`${name(c)}: made by rung ${r.rung?.rung ?? r.encoder}, forced ${rungNow}`);
    if (v && `${v.width}x${v.height}` !== dims) fail(`${name(c)}: picture is ${v.width}x${v.height}, rung ${rungNow} makes ${dims}`);
  }
  if (c.silent || c.vol === 0) {
    if (a) fail(`${name(c)}: a silent export has an audio track`);
    if (c.vol === 0 && (r.audio !== 'none' || r.audioWhy !== 'muted')) fail(`${name(c)}: vol 0 should report audio none / muted, got ${r.audio} / ${r.audioWhy}`);
    if (r.bytes > 15e6) fail(`${name(c)}: ${res.mb.toFixed(2)} MB is over 15 MB`);
    return res;
  }
  if (!a) {
    fail(`${name(c)}: no audio track in the file (audio path: ${r.audio})`);
    return res;
  }
  if (a.codec_name !== 'aac' || a.profile !== 'LC') fail(`${name(c)}: audio is ${a.codec_name} ${a.profile}, want AAC LC`);
  if (+a.sample_rate !== 48000 || a.channels !== 2) fail(`${name(c)}: audio is ${a.sample_rate} Hz ${a.channels} ch, want 48000 Hz stereo`);
  if (r.bytes > 15e6) (process.env.SLOW_TOLERANCE ? console.log : fail)(`${name(c)}: ${res.mb.toFixed(2)} MB is over 15 MB`);
  const vDur = c.seconds;
  const aDur = parseFloat(a.duration);
  res.audioDurS = aDur;
  res.videoDurS = v ? parseFloat(v.duration) : 0;
  if (Math.abs(aDur - vDur) > (process.env.SLOW_TOLERANCE ? 0.06 : 0.025)) fail(`${name(c)}: audio lasts ${aDur.toFixed(3)} s, video ${vDur} s`);

  const { flashes, frames, firstMs } = c.audioOnly ? { flashes: [], frames: 0, firstMs: 0 } : flashTimes(file);
  res.frames = frames;
  const beat = 60000 / c.bpm;
  const nBeats = Math.ceil((c.seconds * 1000) / beat - 0.01);
  for (const [label, ignore] of [['player', false], ['naive', true]]) {
    const x = audioSamples(file, ignore);
    const clicks = clickTimes(x);
    const d = [];
    const resid = [];
    let missing = 0;
    for (let k = 0; k < nBeats; k++) {
      const t = k * beat;
      // Audio-only: there is no flash; the beat's own time stands in for it (the offsets are then the audio's error alone).
      const fl = c.audioOnly ? { ms: t } : flashes.find((f) => Math.abs(f.ms - t) < FRAME_MS);
      // The click of beat k: the one nearest its time, if within 100 ms (a click in the faded last 300 ms may be too quiet to count; skipped below).
      const ck = clicks.reduce((b, v2) => (Math.abs(v2 - t) < Math.abs(b - t) ? v2 : b), Infinity);
      if (!fl) {
        fail(`${name(c)}: no flash frame near beat ${k} (${t.toFixed(1)} ms)`);
        continue;
      }
      if (!isFinite(ck) || Math.abs(ck - t) > 100) {
        if (t < c.seconds * 1000 - 300) missing++;
        continue;
      }
      d.push(ck - fl.ms);
      resid.push(ck - t);
    }
    const mean = (q) => q.reduce((s, v2) => s + v2, 0) / q.length;
    res[label] = { beats: d.length, missing, meanMs: mean(d), minMs: Math.min(...d), maxMs: Math.max(...d), worstAbsMs: Math.max(...d.map(Math.abs)), audioOnlyMeanMs: mean(resid), audioOnlyWorstAbsMs: Math.max(...resid.map(Math.abs)) };
    if (label === 'player') {
      if (missing) fail(`${name(c)}: ${missing} clicks missing from the audio`);
      if (res.player.worstAbsMs > FRAME_MS) fail(`${name(c)}: worst A/V offset ${res.player.worstAbsMs.toFixed(1)} ms is over 1 frame (${FRAME_MS.toFixed(1)} ms)`);
      // The flash frame is the nearest frame to the beat, so up to half a frame (16.7 ms) of the offset is that rounding; the rest is the audio path.
      if (res.player.audioOnlyWorstAbsMs > 12) fail(`${name(c)}: the audio itself is ${res.player.audioOnlyWorstAbsMs.toFixed(1)} ms off its beats`);
    }
  }
  // The fade: a window 400 ms before the end (full level), one 300 ms before (about to fade) and the last 50 ms (near silence).
  const x = audioSamples(file, false);
  const endMs = x.length / 48 ;
  const full = toneLevel(x, endMs - 400);
  const lastW = toneLevel(x, endMs);
  const midW = toneLevel(x, endMs - 150);
  res.fade = { fullLevel: full, mid: midW / full, last: lastW / full };
  if (lastW > (process.env.SLOW_TOLERANCE ? 0.35 : 0.2) * full) fail(`${name(c)}: the last 50 ms is at ${(100 * lastW / full).toFixed(0)}% of the level (not faded)`);
  if (midW > (process.env.SLOW_TOLERANCE ? 0.9 : 0.75) * full || midW < 0.25 * full) fail(`${name(c)}: mid-fade level ${(100 * midW / full).toFixed(0)}% (want about 50%)`);
  res.firstVideoMs = firstMs;
  return res;
}

/* ---------- go ---------- */

const results = { target: undefined, probe: undefined, cases: [] };
for (const rung of RUNGS ?? ['']) {
  rungNow = rung;
  const target = await openTarget(rung);
  console.log(`target: ${target.label}${rung ? `, forced rung ${rung}` : ''}`);
  results.target = target.label;
  results.probe = await target.call('audioProbe', {});
  console.log('probe:', JSON.stringify(results.probe));
  for (const c of cases) {
    const bytes = songFile(c.fmt, c.bpm);
    // The section starts at the 8th beat after the song's first (phase 0.137 s), so beat 0 of the Reel is a click at the first sample.
    const start = PHASE + 8 * (60 / c.bpm);
    let r;
    try {
      r = await target.call('audioSync', { fileB64: bytes.toString('base64'), start, seconds: c.seconds, bpm: c.bpm, silent: !!c.silent, vol: c.vol ?? 1 }, Number(process.env.CALL_TIMEOUT_S) || undefined);
    } catch (e) {
      fail(`${name(c)}: export failed: ${e.message}`);
      continue;
    }
    const file = path.join(out, `${name(c)}.mp4`);
    fs.writeFileSync(file, Buffer.from(r.b64, 'base64'));
    delete r.b64;
    const res = analyse(file, c, r);
    results.cases.push(res);
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
    const p = res.player;
    console.log(
      `${name(c).padEnd(14)} ${res.video} + ${res.audio ?? 'no audio'} | ${res.mb.toFixed(2)} MB, export ${res.exportS.toFixed(1)} s, audio via ${res.audioPath}` +
        (p ? ` | ${c.audioOnly ? 'audio-only error' : 'A/V offset'} mean ${p.meanMs.toFixed(1)} ms, range ${p.minMs.toFixed(1)}..${p.maxMs.toFixed(1)}, audio-only ${p.audioOnlyMeanMs.toFixed(1)} ms (worst ${p.audioOnlyWorstAbsMs.toFixed(1)}), ${p.beats} beats` : '') +
        (res.naive ? ` | edit list ignored: mean ${res.naive.meanMs.toFixed(1)} ms` : '') +
        (res.fade ? ` | fade mid ${(100 * res.fade.mid).toFixed(0)}% last ${(100 * res.fade.last).toFixed(0)}%` : ''),
    );
  }
  await target.close();
}
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
console.log(problems.length ? `FAILED (${out})` : `all audio sync checks passed (${out})`);
process.exit(problems.length ? 1 : 0);
