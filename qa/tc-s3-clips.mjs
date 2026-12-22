#!/usr/bin/env node
/* tc-s3: real Creator motion exports. With a song: audio present, every change lands within 1 frame of a beat, ≤ 24 s. Without: silent, fix-3 timing. OUT=dir keeps the MP4s. Needs ffprobe. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openPage, serve } from './creator-lib.mjs';
const out = process.env.OUT || fs.mkdtempSync('/tmp/tcs3-');
fs.mkdirSync(out, { recursive: true });
const { url, close } = await serve(5197);
const { browser, page, errors } = await openPage();
await page.goto(url + '/qa/motion.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
const CASES = [
  ['offer-reel-song', { job: 'cr-offer', fmt: 'status916', tpl: 'cr-offer', n: 6, level: 'lively', kit: 'k1' }, process.env.SONG || 'punjabi-desi-swag'],
  ['status-no-song', { job: 'cr-newin', fmt: 'status916', tpl: 'cr-newin-status916', n: 6, level: 'lively', kit: 'k1' }, null],
  ['restock-24s-song', { job: 'cr-restock', fmt: 'status916', tpl: 'cr-restock', n: 12, level: 'lively', kit: 'k1' }, process.env.SONG || 'punjabi-desi-swag'],
  ['restock-24s-silent', { job: 'cr-restock', fmt: 'status916', tpl: 'cr-restock', n: 12, level: 'lively', kit: 'k1' }, null],
];
let bad = 0;
for (const [name, j, song] of CASES) {
  const r = await page.evaluate(([j, s]) => window.qa.songClip(j, s), [j, song]);
  const f = path.join(out, name + '.mp4');
  fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
  const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,duration', '-of', 'json', f]).toString());
  const a = pr.streams.find((s) => s.codec_type === 'audio'), v = pr.streams.find((s) => s.codec_type === 'video');
  const why = [];
  if (song && !a) why.push('no audio track');
  if (!song && a) why.push('unexpected audio');
  if (r.seconds > 24.0001) why.push('over 24 s');
  if (song) {
    const bf = new Set(r.beatFrames);
    for (const c of r.lands) if (![...bf].some((x) => Math.abs(x - c.land) <= 1)) why.push('off beat ' + c.land);
    if (!r.music) why.push('schedule not on music');
    if (a && Math.abs(Number(a.duration) - r.seconds) > 0.25) why.push('audio length ' + a.duration);
  }
  if (!bad && !why.length && song) console.log(JSON.stringify({ lands: r.lands.map((c) => `${c.land}/${c.len}${c.type[0]}${c.down ? 'D' : ''}`).join(' '), seam: r.seam }));
  bad += why.length ? 1 : 0;
  console.log(JSON.stringify({ name, bytes: r.bytes, mb: +(r.bytes / 1e6).toFixed(2), seconds: r.seconds, ms: r.ms, audio: r.audio, why: r.why, encoder: r.encoder, v: v?.codec_name, a: a && `${a.codec_name} ${(+a.duration).toFixed(2)}s`, ok: !why.length, issues: why }));
}
if (errors.length) (bad++, console.log('page errors', errors.slice(0, 3)));
console.log('files in', out);
await browser.close(); await close();
process.exit(bad ? 1 : 0);
