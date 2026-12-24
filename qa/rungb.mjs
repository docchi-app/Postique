#!/usr/bin/env node
/*
 * B-042b: the slow path (rung B) as the PAGE runs it, on desktop Chromium with ffmpeg standing in for the phone's transcoder (qa/slowstub.mjs).
 * What this proves: the orchestration. VP8 WebM + WAV made and staged once, progress 0..1, the size retry re-running the SAME staged files (no second render),
 * Cancel in both stages, plugin faults (a failing song, a failing transcode, a full disk), a missing plugin, the honest copy inputs, and that every session
 * is closed (the app's cache copies deleted) whatever happened. What it cannot prove: Media3 Transformer, the platform encoders and the real cache folder:
 * that is android/ci/transcode.sh on the CI emulator. A/V sync through this path: STUB_TRANSCODE=1 RUNGS=b node qa/audio-sync.mjs.
 *
 *   node qa/rungb.mjs      (env URL, default http://localhost:5173; OUT keeps the files; CHROME_CHANNEL=chrome; ONLY=regex on case labels)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installTranscodeStub } from './slowstub.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-rungb-'));
fs.mkdirSync(out, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const problems = [];
const fail = (m) => {
  problems.push(m);
  console.log('  FAIL ' + m);
};
const ok = (m) => console.log('  ok   ' + m);
const want = (label) => !process.env.ONLY || new RegExp(process.env.ONLY).test(label);

/* A song for the clips: a 220 Hz tone with a click on every beat, 44.1 kHz stereo WAV. */
function song(bpm, seconds) {
  const RATE = 44100;
  const n = Math.round(seconds * RATE);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0), buf.writeUInt32LE(36 + n * 4, 4), buf.write('WAVEfmt ', 8), buf.writeUInt32LE(16, 16), buf.writeUInt16LE(1, 20), buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(RATE, 24), buf.writeUInt32LE(RATE * 4, 28), buf.writeUInt16LE(4, 32), buf.writeUInt16LE(16, 34), buf.write('data', 36), buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const beat = (i / RATE) % (60 / bpm);
    const v = Math.round(32767 * (0.2 * Math.sin((2 * Math.PI * 220 * i) / RATE) + (beat < 0.003 ? 0.7 : 0)));
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, v)), 44 + i * 4), buf.writeInt16LE(Math.max(-32767, Math.min(32767, v)), 46 + i * 4);
  }
  return buf.toString('base64');
}

/** A harness page with the stand-in installed. `before` runs in the page ahead of the app (extra stubs). */
async function open(query, before) {
  const pg = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  const logs = [];
  pg.on('pageerror', (e) => problems.push(String(e)));
  pg.on('console', (m) => logs.push(m.text()));
  const stub = await installTranscodeStub(pg);
  if (before) await pg.addInitScript(before);
  await pg.goto(`${url}/qa/harness.html${query}`);
  await pg.waitForFunction(() => window.qa);
  await pg.evaluate(() => window.qa.init());
  return { pg, stub, logs };
}

const probe = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-of', 'json', '-count_packets', '-show_entries', 'stream=codec_type,codec_name,width,height,nb_read_packets,sample_rate,channels', file]);
  const j = JSON.parse(r.stdout.toString());
  return { v: j.streams.find((s) => s.codec_type === 'video'), a: j.streams.find((s) => s.codec_type === 'audio') };
};
const events = (stub) => stub.map((e) => e.ev).join(',');
const args = (seconds, extra = {}) => ({ fileB64: SONG, start: 0.5, seconds, bpm: 120, ...extra });
const SONG = song(120, 40);
const save = (name, b64) => {
  const f = path.join(out, name + '.mp4');
  fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  return f;
};
const run = (pg, a) => pg.evaluate((x) => window.qa.audioSync(x), a);

/* the browser says MP4 is not what MediaRecorder offers (as on the phones this is for), so a fall back to it would be a WebM */
const noMp4Recorder = () => {
  const real = MediaRecorder.isTypeSupported.bind(MediaRecorder);
  MediaRecorder.isTypeSupported = (t) => !/mp4/.test(t) && real(t);
};

/* ---------- 1. the probe: the slow path is what the sheet promises (B3) ---------- */
if (want('probe')) {
  console.log('1. probe');
  {
    const { pg } = await open('?vrung=b', noMp4Recorder);
    const l = await pg.evaluate(() => window.qa.ladder());
    l.rung === null ? ok('no H.264 rung with ?vrung=b') : fail('rung ' + JSON.stringify(l.rung));
    l.music === true ? ok('the Save sheet may say "with music" up front') : fail('music ' + l.music);
    l.format?.ext === 'mp4' ? ok('the file type named is MP4 (not the recorder\'s WebM)') : fail('format ' + JSON.stringify(l.format));
    l.transcode?.plugin === 'v1' && l.transcode.vp8 === true && l.transcode.encoders.length ? ok('telemetry: plugin v1, VP8 true, encoders listed') : fail('transcode note ' + JSON.stringify(l.transcode));
    const t = await pg.evaluate(() => window.qa.telemetry());
    t.ladderLine ? ok('ladder line still there') : fail('no ladder line');
  }
  {
    // No plugin (an APK without it): today's behaviour, honestly.
    const { pg } = await open('?vrung=b', () => {
      window.__pqTranscode = null;
      const real = MediaRecorder.isTypeSupported.bind(MediaRecorder);
      MediaRecorder.isTypeSupported = (t) => !/mp4/.test(t) && real(t);
    });
    const l = await pg.evaluate(() => window.qa.ladder());
    l.music === false ? ok('no plugin: the sheet says "without music" (honest copy)') : fail('no plugin, music ' + l.music);
    l.format?.ext === 'webm' ? ok('no plugin: WebM as before (and no slow path)') : fail('no plugin format ' + JSON.stringify(l.format));
    const r = await run(pg, args(3));
    r.encoder === 'mediarecorder' && r.audio === 'none' && r.audioWhy === 'no-h264' ? ok('no plugin: real-time recorder, silent, audioWhy no-h264') : fail('no plugin result ' + JSON.stringify({ e: r.encoder, a: r.audio, w: r.audioWhy }));
  }
  {
    // A phone that has an H.264 rung never asks for the slow path.
    const { pg, stub } = await open('', noMp4Recorder);
    const l = await pg.evaluate(() => window.qa.ladder());
    l.rung && !l.transcode ? ok('a phone with an H.264 rung never probes the slow path') : fail('rung ' + JSON.stringify(l.rung) + ' transcode ' + JSON.stringify(l.transcode));
    const r = await run(pg, args(2));
    r.encoder === 'webcodecs' && !stub.length ? ok('and saves by that rung (no session opened)') : fail('encoder ' + r.encoder + ' events ' + events(stub));
  }
}

/* ---------- 2. a save: music, silent, sizes, one render, one session ---------- */
if (want('save')) {
  console.log('2. save');
  const { pg, stub } = await open('?vrung=b', noMp4Recorder);
  stub.length = 0;
  let r = await run(pg, args(5));
  const f = save('with-music', r.b64);
  const p = probe(f);
  r.encoder === 'transcode' && r.audio === 'native' ? ok('with music: encoder transcode, audio native') : fail('with music ' + JSON.stringify({ e: r.encoder, a: r.audio, w: r.audioWhy }));
  p.v?.codec_name === 'h264' && +p.v.nb_read_packets === 150 && p.v.width === 1080 && p.v.height === 1920 ? ok('H.264 1080x1920, 150 frames (5 s x 30)') : fail('video ' + JSON.stringify(p.v));
  p.a?.codec_name === 'aac' && +p.a.sample_rate === 48000 && p.a.channels === 2 ? ok('AAC 48 kHz stereo') : fail('audio ' + JSON.stringify(p.a));
  events(stub) === 'open,stage,run,close' ? ok('one session: open, stage, run, close') : fail('events ' + events(stub));
  const st = stub.find((e) => e.ev === 'stage');
  st && st.webmBytes > 100_000 && st.wavBytes > 5 * 48000 * 4 * 0.9 ? ok(`staged a ${(st.webmBytes / 1e6).toFixed(1)} MB WebM and a ${(st.wavBytes / 1e6).toFixed(1)} MB WAV (48 kHz stereo 16-bit)`) : fail('stage ' + JSON.stringify(st));

  // B8: a silent save goes through the transcode as well (and carries no audio)
  stub.length = 0;
  r = await run(pg, args(3, { silent: true }));
  const p2 = probe(save('silent', r.b64));
  r.encoder === 'transcode' && !p2.a && p2.v?.codec_name === 'h264' && stub.find((e) => e.ev === 'run')?.audio === false && stub.find((e) => e.ev === 'stage')?.wavBytes === 0
    ? ok('silent save: through the transcode, no WAV staged, MP4 without audio (never a WebM)')
    : fail('silent ' + JSON.stringify({ e: r.encoder, a: p2.a, events: stub }));
  r = await run(pg, args(3, { vol: 0 }));
  r.audioWhy === 'muted' && r.audio === 'none' ? ok('volume 0: muted, no audio, still MP4') : fail('muted ' + JSON.stringify({ a: r.audio, w: r.audioWhy, e: r.encoder }));
}

/* ---------- 3. the size retry re-runs the staged files (B6) ---------- */
if (want('retry')) {
  console.log('3. size retry');
  const { pg, stub } = await open('?vrung=b', noMp4Recorder);
  // The first run comes out 1.4x too big (a stand-in for a phone whose encoder overshoots its bitrate): the guard must run the staged files again at 0.8 x, no re-render.
  await pg.evaluate(() => (window.__pqStubMode = { oversize: 1.4 }));
  const r = await run(pg, args(20, { silent: true }));
  const runs = stub.filter((e) => e.ev === 'run');
  events(stub) === 'open,stage,run,run,close' ? ok('one staging, two runs, one close (the clip was drawn once)') : fail('events ' + events(stub));
  runs.length === 2 && Math.abs(runs[1].bitrate / runs[0].bitrate - 0.8) < 0.01 ? ok(`second run at 0.8 x (${runs[0].bitrate} -> ${runs[1].bitrate} bps)`) : fail('runs ' + JSON.stringify(runs));
  r.bytes <= 15e6 ? ok(`result ${(r.bytes / 1e6).toFixed(2)} MB, within 15 MB`) : fail(`result ${r.bytes} bytes is over the cap`);
}

/* ---------- 4. cancel in both stages (B4) ---------- */
if (want('cancel')) {
  console.log('4. cancel');
  {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    const r = await run(pg, args(6, { cancelAt: 0.2 }));
    r.cancelled ? ok('cancel while drawing frames: the save stops') : fail('not cancelled ' + JSON.stringify({ ...r, b64: 0 }));
    !stub.some((e) => e.ev === 'run') ? ok('no transcode started; ' + (events(stub) || 'no session files at all')) : fail('events ' + events(stub));
    stub.filter((e) => e.ev === 'open').length === stub.filter((e) => e.ev === 'close').length ? ok('every session opened was closed') : fail('open/close mismatch ' + events(stub));
  }
  {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { delayMs: 3000 }));
    const r = await run(pg, args(6, { cancelAt: 0.75 }));
    r.cancelled ? ok('cancel during the transcode: the save stops') : fail('not cancelled ' + JSON.stringify({ ...r, b64: 0 }));
    events(stub) === 'open,stage,run,cancel,close' ? ok('plugin told to cancel, files deleted: ' + events(stub)) : fail('events ' + events(stub));
  }
}

/* ---------- 5. faults (B7): a playable file or a clean "Try again", the right audioWhy, nothing left behind ---------- */
if (want('fault')) {
  console.log('5. faults');
  {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { failAudio: 'internal' }));
    const r = await run(pg, args(4));
    const p = probe(save('song-fails', r.b64));
    r.audio === 'none' && r.audioWhy === 'encoder' && p.v?.codec_name === 'h264' && !p.a ? ok('the song makes the transcode fail: the same WebM is finished silent, audioWhy "encoder", MP4 playable') : fail('song fault ' + JSON.stringify({ a: r.audio, w: r.audioWhy, p }));
    events(stub) === 'open,stage,run,run,close' ? ok('and no second render: ' + events(stub)) : fail('events ' + events(stub));
  }
  {
    // A failure that is not the song's (a hiccup): the same job is tried once more WITH the song. The Reel never loses its music for that.
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { failOnce: 'internal' }));
    const r = await run(pg, args(3));
    const runs = stub.filter((e) => e.ev === 'run');
    r.audio === 'native' && !r.audioWhy && runs.length === 2 && runs.every((e) => e.audio) ? ok('a hiccup (not the song): run again with the song; the Reel keeps its music') : fail('failOnce ' + JSON.stringify({ a: r.audio, w: r.audioWhy, runs }));
  }
  {
    // The page goes to the background while the VP8 frames are drawn (the codec is taken back): that take is tried once more, no "Try again".
    const { pg, stub } = await open('?vrung=b', () => {
      const real = MediaRecorder.isTypeSupported.bind(MediaRecorder);
      MediaRecorder.isTypeSupported = (t) => !/mp4/.test(t) && real(t);
      const configure = VideoEncoder.prototype.configure;
      const encode = VideoEncoder.prototype.encode;
      let vp8 = false;
      let thrown = false;
      VideoEncoder.prototype.configure = function (c) {
        vp8 = c.codec === 'vp8';
        return configure.call(this, c);
      };
      VideoEncoder.prototype.encode = function (f, o) {
        if (vp8 && !thrown) {
          thrown = true;
          throw new DOMException('codec reclaimed', 'QuotaExceededError');
        }
        return encode.call(this, f, o);
      };
    });
    const r = await run(pg, args(3));
    r.encoder === 'transcode' && r.audio === 'native' && events(stub) === 'open,stage,run,close' ? ok('VP8 codec reclaimed once: the take is retried, the save works, with the song') : fail('transient ' + JSON.stringify({ e: r.encoder, a: r.audio, ev: events(stub) }));
  }
  {
    // Two takes that fail for rung B's own reasons: rung B is given up for the session and the Save sheet stops promising music (honest copy).
    const { pg } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { failAll: 'internal' }));
    for (let i = 0; i < 2; i++) await run(pg, args(2, { silent: true })).catch(() => {});
    const l = await pg.evaluate(() => window.qa.ladder());
    l.music === false ? ok('after 2 failed takes rung B is given up: the sheet no longer says "with music"') : fail('still promises music after 2 failures: ' + l.music);
  }
  for (const code of ['internal', 'unsupported', 'io']) {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate((c) => (window.__pqStubMode = { failAll: c }), code);
    let err = '';
    try {
      await run(pg, args(3, { silent: true }));
    } catch (e) {
      err = String(e.message);
    }
    err && !/webm/i.test(err) ? ok(`transcode fails (${code}): the save fails cleanly (the sheet shows Try again); no WebM is saved`) : fail(`failAll ${code}: ${err || 'it did not fail'}`);
    events(stub).endsWith('close') ? ok('  session closed: ' + events(stub)) : fail('events ' + events(stub));
  }
  {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { failAudio: 'disk' }));
    let err = '';
    try {
      await run(pg, args(3));
    } catch (e) {
      err = String(e.message);
    }
    err && stub.filter((e) => e.ev === 'run').length === 1 ? ok('disk full: no pointless silent retry, the save fails cleanly') : fail('disk ' + JSON.stringify({ err, events: events(stub) }));
  }
  {
    const { pg, stub } = await open('?vrung=b', noMp4Recorder);
    await pg.evaluate(() => (window.__pqStubMode = { failStage: 'disk' }));
    let err = '';
    try {
      await run(pg, args(3));
    } catch (e) {
      err = String(e.message);
    }
    err && events(stub) === 'open,close' ? ok('staging fails: the save fails cleanly and the session is closed') : fail('stage fault ' + JSON.stringify({ err, events: events(stub) }));
  }
  {
    // Where the recorder DOES make an MP4, it may take over after a transcode failure (it is not a WebM).
    const { pg } = await open('?vrung=b');
    await pg.evaluate(() => (window.__pqStubMode = { failAll: 'internal' }));
    const mp4 = await pg.evaluate(() => MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.640028'));
    if (mp4) {
      const r = await run(pg, args(2, { silent: true }));
      r.encoder === 'mediarecorder' ? ok('an MP4-capable recorder takes over after a transcode failure') : fail('recorder fallback ' + r.encoder);
    } else console.log('  (this Chromium cannot record MP4: the recorder fallback case is not run)');
  }
}

await browser.close();
console.log(problems.length ? `FAILED (${out})` : `all slow-path checks passed (${out})`);
process.exit(problems.length ? 1 : 0);
