#!/usr/bin/env node
/*
 * M1.3 size gate: the REAL export (exportMotion) of the 24 s worst case (10 frames x 2.4 s, 9:16, noisy photos, Bold) and of a 4:5 clip must stay ≤ 15 MB, as MP4 (H.264 via WebCodecs)
 * and as WebM (NO_WEBCODECS=1 hides VideoEncoder: the real-time MediaRecorder path). Prints one JSON line per case; exit 1 over the cap.
 *   node qa/motion-size.mjs            (starts vite)      WEBM=1 also runs the real-time WebM cases (24 s of real time each)
 */
import { openPage, serve } from './creator-lib.mjs';
const { url, close } = await serve(5197);
let bad = 0;
const CAP = 15_000_000;
const CASES = [
  { job: 'cr-newin', fmt: 'status916', tpl: 'cr-newin-status916', n: 10, level: 'bold', kit: 'k1' },
  { job: 'cr-newin', fmt: 'status916', tpl: 'cr-newin-status916', n: 3, level: 'lively', kit: 'k1' },
  { job: 'cr-newin', fmt: 'feed45', tpl: 'cr-newin', n: 3, level: 'bold', kit: 'k1' },
  { job: 'cr-offer', fmt: 'status916', tpl: 'cr-offer', n: 3, level: 'bold', kit: 'k1' },
];
for (const web of process.env.WEBM ? [false, true] : [false]) {
  const { browser, page, errors } = await openPage();
  if (web)
    await page.addInitScript(() => {
      delete window.VideoEncoder; // no frame-by-frame encoder ...
      const ok = MediaRecorder.isTypeSupported.bind(MediaRecorder);
      MediaRecorder.isTypeSupported = (m) => !/mp4/.test(m) && ok(m); // ... and a recorder with WebM only (Firefox / old Android)
    });
  await page.goto(url + '/qa/motion.html');
  await page.waitForFunction(() => window.qa);
  await page.evaluate(() => window.qa.init());
  for (const c of web ? CASES.slice(0, 1) : CASES) {
    const r = await page.evaluate(([j, n]) => window.qa.encode(j, n), [c, true]).catch((e) => ({ err: String(e).slice(0, 200) }));
    const big = r.err ? 0 : Math.max(...r.clips.map((x) => x.bytes));
    const ok = !r.err && big <= CAP;
    if (!ok) bad++;
    console.log(JSON.stringify({ web, tpl: c.tpl, n: c.n, ok, maxMB: +(big / 1e6).toFixed(2), clips: r.clips?.map((x) => `${x.seconds}s ${(x.bytes / 1e6).toFixed(2)}MB ${x.webm ? 'webm' : 'mp4'}`), ms: r.ms, err: r.err }));
  }
  if (errors.length) (bad++, console.log('page errors', errors.slice(0, 3)));
  await browser.close();
}
// 4:5 on the native slow path (rung B: VP8 WebM, then the phone's transcoder; here the ffmpeg stand-in, qa/slowstub.mjs): the MP4 must come back 1080x1350 and the page must not say the transcoder changed it
{
  const { installTranscodeStub } = await import('./slowstub.mjs');
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const os = await import('node:os');
  for (const c of [CASES[2], CASES[1]]) {
    const { browser, page, errors } = await openPage();
    const warns = [];
    page.on('console', (m) => /transcoder changed|transcode failed/.test(m.text()) && warns.push(m.text()));
    const log = await installTranscodeStub(page);
    await page.goto(url + '/qa/motion.html?vrung=b');
    await page.waitForFunction(() => window.qa);
    await page.evaluate(() => window.qa.init());
    const r = await page.evaluate(([j]) => window.qa.encode(j, false, true), [c]).catch((e) => ({ err: String(e).slice(0, 200) }));
    let dims = '';
    if (!r.err) {
      const f = os.tmpdir() + '/slow-' + c.fmt + '.mp4';
      fs.writeFileSync(f, Buffer.from(r.first, 'base64'));
      dims = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim();
    }
    const want = c.fmt === 'feed45' ? '1080,1350' : '1080,1920';
    const ok = !r.err && dims === want && !warns.length && !errors.length && r.clips.every((x) => !x.webm && x.encoder === 'transcode' && x.bytes <= CAP) && log.some((e) => e.ev === 'run');
    if (!ok) bad++;
    console.log(JSON.stringify({ slow: true, tpl: c.tpl, ok, dims, clips: r.clips?.map((x) => `${x.seconds}s ${(x.bytes / 1e6).toFixed(2)}MB ${x.encoder}`), warns, errors: errors.slice(0, 2), err: r.err }));
    await browser.close();
  }
}
await close();
process.exit(bad ? 1 : 0);
