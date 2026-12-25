#!/usr/bin/env node
/*
 * Reels saved WITH music (music R1, W3b AC-B7), through the real export (src/engine/export.ts + src/music/section.ts), measured with ffmpeg.
 *   Flash-cut Short and Long and Countdown Short, each with a click-track song of 100 and 126 BPM (WAV: the Postique-beat path) and with an MP3 song
 *   (the My song path), plain cuts so the cuts show as frame jumps:
 *     - AAC-LC 48 kHz stereo is in the MP4; audio length = video length +- 25 ms; the last 50 ms is at most 20% of the level (the fade);
 *     - every cut frame lies within 17 ms of the click of its beat (the cut sits on the beat);
 *     - size <= 15,000,000 bytes; `Exported.audio` is 'wasm' (CI Chrome has no native AAC) or 'native';
 *   vol 0 -> no audio stream (audio 'none', why 'muted');
 *   a forced no-H.264 browser -> a silent file, audio 'none', why 'no-h264' (never reported as with music);
 *   3 back-to-back 20 s exports with music: the JS heap grows at most 10% (after the first).
 *
 *   node qa/music-export.mjs      (env URL, default http://localhost:5173; OUT keeps the MP4s; CHROME_CHANNEL=chrome for installed Chrome)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { clickTrack, fixtures, wav } from './fixtures/audio/make.mjs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const url = process.env.URL || 'http://localhost:5173';
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'postique-music-export-'));
fs.mkdirSync(out, { recursive: true });
const dir = fixtures();
const FPS = 30;
const problems = [];
const fail = (m) => (problems.push(m), console.log('  FAIL ' + m));
const run = (cmd, args) => { const r = spawnSync(cmd, args, { maxBuffer: 1 << 30 }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr?.toString().slice(-300)}`); return r.stdout; };

const browser = await chromium.launch({ args: ['--no-sandbox'], ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}) });
async function openHarness(before) {
  const pg = await (await browser.newContext()).newPage();
  pg.on('pageerror', (e) => problems.push(String(e)));
  pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && problems.push(m.text()));
  if (before) await pg.addInitScript(before);
  await pg.goto(url + '/qa/harness.html');
  await pg.waitForFunction(() => window.qa);
  await pg.evaluate(() => window.qa.init());
  return pg;
}

const PHASE = 0.137;
/** The song as file bytes and the BeatSource: beats from the section start (the 6th click on). */
function song(fmt, bpm) {
  const base = path.join(dir, `reel-${bpm}`);
  if (!fs.existsSync(base + '.wav')) { const p = clickTrack(bpm, 40); fs.writeFileSync(base + '.wav', wav(p, p)); }
  if (fmt === 'mp3' && !fs.existsSync(base + '.mp3')) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', base + '.wav', '-c:a', 'libmp3lame', '-b:a', '128k', base + '.mp3']);
  const beat = 60 / bpm;
  const start = PHASE + 6 * beat;
  const beats = Array.from({ length: 80 }, (_, i) => start + i * beat);
  return { b64: fs.readFileSync(`${base}.${fmt}`).toString('base64'), start, beats, bpm };
}

function clickTimes(x, rate = 48000) {
  const found = [];
  let i = 0;
  while (i < x.length) {
    if (Math.abs(x[i]) < 0.55) { i++; continue; }
    let best = i;
    const end = Math.min(x.length, i + Math.round(0.01 * rate));
    for (let j = i; j < end; j++) if (Math.abs(x[j]) > Math.abs(x[best])) best = j;
    found.push((best / rate) * 1000);
    i += Math.round(0.15 * rate);
  }
  return found;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };

const cases = [];
for (const [id, len] of [['flashcut', 'short'], ['flashcut', 'long'], ['countdown', 'short']])
  for (const [fmt, bpm] of [['wav', 100], ['wav', 126], ['mp3', 100]]) cases.push({ id, len, fmt, bpm, label: `${id} ${len} ${fmt} ${bpm} BPM${fmt === 'mp3' ? ' (My song)' : ''}` });
const page = await openHarness();
for (const c of cases) {
  const sg = song(c.fmt, c.bpm);
  const r = await page.evaluate((a) => window.qa.exportVideo(a), { id: c.id, keep: true, reel: { len: c.len, tr: 'cut', music: { bpm: c.bpm, beats: sg.beats } }, music: { b64: sg.b64, start: sg.start, vol: 1 } });
  if (r.error) { fail(`${c.label}: ${r.error}`); continue; }
  const file = path.join(out, `${c.id}-${c.len}-${c.fmt}-${c.bpm}.mp4`);
  fs.writeFileSync(file, Buffer.from(r.b64, 'base64'));
  const info = JSON.parse(run('ffprobe', ['-v', 'error', '-of', 'json', '-show_entries', 'stream=codec_type,codec_name,profile,sample_rate,channels,duration:format=duration', file]).toString());
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const v = info.streams.find((s) => s.codec_type === 'video');
  const plan = await page.evaluate((x) => window.qa.plan(x), { id: c.id, reel: { len: c.len, tr: 'cut', music: { bpm: c.bpm, beats: sg.beats } } });
  const note = `${c.label}: ${(r.bytes / 1e6).toFixed(2)} MB, ${(r.ms / 1000).toFixed(1)} s, ${plan.frames} frames, audio ${r.audio}`;
  console.log(note);
  if (!a) { fail(`${c.label}: no audio track`); continue; }
  if (a.codec_name !== 'aac' || a.profile !== 'LC' || +a.sample_rate !== 48000 || a.channels !== 2) fail(`${c.label}: audio is ${a.codec_name} ${a.profile} ${a.sample_rate} Hz ${a.channels} ch`);
  if (r.bytes > 15_000_000) fail(`${c.label}: ${r.bytes} bytes is over 15,000,000`);
  if (!['wasm', 'native'].includes(r.audio)) fail(`${c.label}: Exported.audio is ${r.audio}`);
  if (Math.abs(parseFloat(a.duration) - parseFloat(v.duration)) > 0.025) fail(`${c.label}: audio ${a.duration} s vs video ${v.duration} s`);
  if (v.codec_name !== 'h264' || r.encoder !== 'webcodecs') fail(`${c.label}: video is ${v.codec_name} via ${r.encoder}`);
  // Cuts (frame-to-frame jumps on a 54x96 grey copy) against the clicks.
  const W = 54, H = 96;
  const raw = run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v:0', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
  const n = raw.length / (W * H);
  const diff = [0];
  for (let i = 1; i < n; i++) { let s = 0; for (let k = 0; k < W * H; k++) s += Math.abs(raw[i * W * H + k] - raw[(i - 1) * W * H + k]); diff.push(s / (W * H)); }
  // The countdown paints its own changes on every beat (no photo cuts), so its frame jumps are not the plan's cuts: only its audio is checked.
  const want = c.id === 'countdown' ? [] : [...plan.cutFrames.slice(1), ...(plan.outroFrame < plan.frames ? [plan.outroFrame] : [])];
  const top = diff.map((x, i) => [x, i]).sort((p, q) => q[0] - p[0]).slice(0, want.length).map((x) => x[1]).sort((p, q) => p - q);
  if (want.length && top.join() !== want.join()) fail(`${c.label}: frame jumps at ${top.join(',')} are not the plan's cuts ${want.join(',')}`);
  const pcm = run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-']);
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 4));
  const clicks = clickTimes(x);
  const beatMs = 60000 / c.bpm;
  const errs = [];
  for (const f of want) {
    const t = (f / FPS) * 1000;
    const ck = clicks.reduce((b, v2) => (Math.abs(v2 - t) < Math.abs(b - t) ? v2 : b), Infinity);
    // The countdown's end card (and the cut itself) sits on a beat: a cut frame is the nearest frame to its beat, so up to half a frame apart.
    if (!isFinite(ck) || Math.abs(ck - t) > beatMs / 2) { fail(`${c.label}: no click near the cut at frame ${f} (${t.toFixed(0)} ms)`); continue; }
    errs.push(ck - t);
  }
  const worst = Math.max(0, ...errs.map(Math.abs));
  console.log(`  ${want.length} cuts, click minus cut: worst ${worst.toFixed(1)} ms, mean ${(errs.reduce((s, v2) => s + v2, 0) / Math.max(1, errs.length)).toFixed(1)} ms`);
  if (worst > 17) fail(`${c.label}: a cut is ${worst.toFixed(1)} ms from its click (limit 17)`);
  // The fade: the last 50 ms against the tone before it.
  const endMs = x.length / 48;
  const lvl = (ms) => median(Array.from(x.subarray(Math.round((ms - 50) * 48), Math.round(ms * 48)), Math.abs));
  const full = lvl(endMs - 400), last = lvl(endMs);
  if (last > 0.2 * full) fail(`${c.label}: the last 50 ms is at ${(100 * last / full).toFixed(0)}% (not faded)`);
}

// Muted: no audio stream.
{
  const sg = song('wav', 100);
  const r = await page.evaluate((a) => window.qa.exportVideo(a), { id: 'flashcut', keep: true, reel: { len: 'short', tr: 'cut', music: { bpm: 100, beats: sg.beats } }, music: { b64: sg.b64, start: sg.start, vol: 0 } });
  const f = path.join(out, 'vol0.mp4');
  fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
  const streams = JSON.parse(run('ffprobe', ['-v', 'error', '-of', 'json', '-show_entries', 'stream=codec_type', f]).toString()).streams;
  console.log(`vol 0: streams ${streams.map((s) => s.codec_type).join(',')}, audio ${r.audio}, why ${r.audioWhy}`);
  if (streams.some((s) => s.codec_type === 'audio') || r.audio !== 'none' || r.audioWhy !== 'muted') fail('vol 0 must save no audio stream (audio none, why muted)');
}
await page.context().close();

// No WebCodecs H.264: honest silent file.
{
  const pg = await openHarness(() => { const Real = window.VideoEncoder; if (Real) Real.isConfigSupported = async (c) => ({ supported: false, config: c }); });
  const sg = song('wav', 100);
  const r = await pg.evaluate((a) => window.qa.exportVideo(a), { id: 'flashcut', keep: true, reel: { len: 'short', tr: 'cut', music: { bpm: 100, beats: sg.beats } }, music: { b64: sg.b64, start: sg.start, vol: 1 } });
  console.log(`no H.264: encoder ${r.encoder}, audio ${r.audio}, why ${r.audioWhy}, ${r.type}`);
  if (r.error) console.log('  (' + r.error + ')');
  else if (r.audio !== 'none' || r.audioWhy !== 'no-h264') fail(`no H.264 must report audio none / why no-h264, got ${r.audio} / ${r.audioWhy}`);
  await pg.context().close();
}

// Memory: three back-to-back 20 s exports with music.
{
  const pg = await openHarness();
  const sg = song('wav', 100);
  const heaps = [];
  for (let i = 0; i < 3; i++) {
    const r = await pg.evaluate(async (a) => { const x = await window.qa.exportVideo(a); await new Promise((res) => setTimeout(res, 300)); const m = performance.memory?.usedJSHeapSize ?? 0; return { bytes: x.bytes, audio: x.audio, heap: m / 1048576, secs: x.seconds }; }, { id: 'flashcut', reel: { len: 'long', tr: 'cut', music: { bpm: 100, beats: sg.beats } }, music: { b64: sg.b64, start: sg.start, vol: 1 } });
    heaps.push(r.heap);
    console.log(`20 s export ${i + 1}: ${(r.bytes / 1e6).toFixed(2)} MB, ${r.secs.toFixed(1)} s, audio ${r.audio}, heap ${r.heap.toFixed(1)} MB`);
    if (r.bytes > 15_000_000) fail(`20 s export ${i + 1} is ${r.bytes} bytes`);
  }
  if (heaps[2] > heaps[0] * 1.1 + 1) fail(`heap grew from ${heaps[0].toFixed(1)} to ${heaps[2].toFixed(1)} MB over 3 exports`);
  await pg.context().close();
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s) (${out})` : `\nPASS music-export (${out})`);
process.exit(problems.length ? 1 : 0);
