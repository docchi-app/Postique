#!/usr/bin/env node
/*
 * B-042b: the Save sheet's "this phone takes a little longer" note and Cancel button on the slow path, in the real app (desktop Chromium with the ffmpeg
 * stand-in for the transcoder, qa/slowstub.mjs), at the S24's size (360x780 @3x) and 390x844: shots of the sheet mid VP8 stage and mid transcode, Cancel
 * checked to be on screen, 44 px high, tappable; a tap goes back to the start with no error.   node qa/slowcancel.mjs OUT   (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { anyway } from './anyway.mjs';
process.env.URL ||= 'http://localhost:5173';
const base = process.env.URL;
process.env.URL = base.replace(/\/?(\?.*)?$/, '/?vrung=b');
const { launch, home, openCard, addPhotos, makeChecker } = await import('./drafts-lib.mjs');
const { exposeTranscodeStub, stubSource } = await import('./slowstub.mjs');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const [w, h, dpr] of [[360, 780, 3], [390, 844, 2]]) {
  const L = await launch({
    w, h, dpr,
    init: () => {
      // rung B is the only way: no H.264 rung; the stand-in takes 12 s to finish; the recorder offers no MP4
      VideoEncoder.isConfigSupported = ((real) => async (c) => (/^avc/.test(c.codec) ? { supported: false, config: c } : real(c)))(VideoEncoder.isConfigSupported.bind(VideoEncoder));
      window.__pqStubMode = { delayMs: 12000 };
    },
  });
  const { page } = L;
  await page.addInitScript(stubSource);
  await exposeTranscodeStub(page);
  await home(page);
  await openCard(page, 'Flash-cut');
  await addPhotos(page, 5);
  await page.locator('.v2-tool').nth(1).tap();
  // the song sheet, as in olddraft.mjs: hear one, then Use
  await page.locator('.a-sheet button', { hasText: 'Add music' }).tap();
  await page.locator('.ms-sheet .ms-hit').first().tap();
  await sleep(2000);
  await page.locator('.ms-sheet button', { hasText: /^Use$/ }).first().tap();
  await page.waitForSelector('.mu-track', { timeout: 20000 });
  await sleep(1500);
  await page.locator('.v2-preview').tap();
  await page.waitForSelector('.pv');
  await sleep(600);
  await page.locator('.pv-actions .primary').tap();
  await anyway(page);
  // The sheet starts making the video by itself (after waiting for the song): there is nothing to tap.
  const tag = `${w}x${h}`;
  // the first moment of the save (photos and song still being prepared): Cancel is already there
  await page.locator('.slow-path .link').waitFor({ timeout: 3000 });
  if (OUT) await page.screenshot({ path: `${OUT}/${tag}-start.png` });
  // the percentage is the loader's second line; the loader comes a moment after the tap, so it is waited for, and a missing one fails
  const line = page.locator('.sheet .making .bl-line2');
  await line.filter({ hasText: /^\d+%$/ }).waitFor({ timeout: 3000 });
  const pct = async () => {
    const m = (await line.innerText()).match(/^(\d+)%$/);
    if (!m) throw new Error(`no percentage in the loader: ${await line.innerText()}`);
    return +m[1];
  };
  check(`${tag}: Cancel is there from the first moment (${await pct()}%)`, await page.locator('.slow-path .link').isVisible());
  // mid VP8 stage: the note and Cancel must be there as soon as the slow path starts
  const cancel = page.locator('.slow-path .link');
  await cancel.waitFor({ timeout: 15000 });
  const box = async () => {
    const b = await cancel.boundingBox();
    const vp = page.viewportSize();
    return { b, onScreen: !!b && b.y >= 0 && b.y + b.height <= vp.height && b.x >= 0 && b.x + b.width <= vp.width };
  };
  for (let i = 0; i < 300 && (await pct()) < 30; i++) await sleep(50);
  let bx = await box();
  console.log(tag, 'VP8 stage', await pct(), '%', JSON.stringify(bx.b));
  check(`${tag}: Cancel is on screen during the VP8 stage (${await pct()} %)`, bx.onScreen && bx.b.height >= 44, JSON.stringify(bx.b));
  if (OUT) await page.screenshot({ path: `${OUT}/${tag}-vp8.png` });
  // mid transcode: progress past 65 %
  for (let i = 0; i < 400 && (await pct()) < 75; i++) await sleep(100);
  bx = await box();
  console.log(tag, 'transcode', await pct(), '%', JSON.stringify(bx.b), 'note:', await page.locator('.slow-path .hint').allInnerTexts());
  check(`${tag}: Cancel is on screen during the transcode (${await pct()} %)`, bx.onScreen && bx.b.height >= 44, JSON.stringify(bx.b));
  if (OUT) await page.screenshot({ path: `${OUT}/${tag}-transcode.png` });
  await cancel.tap();
  // Back at the start: the sheet's one button, no result.
  await page.waitForSelector('.sheet .primary.wide:text-is("Save to phone")', { timeout: 15000 });
  check(`${tag}: a tap on Cancel goes back to the start, no error`, (await page.locator('.warn').count()) === 0);
  // Cancel pressed straight away (while photos and the song are prepared): the save stops, the sheet is back at the start, and a new save still works
  await page.waitForSelector('.sheet .primary.wide:text-is("Save to phone")');
  await page.locator('.sheet .primary.wide').first().tap();
  await page.locator('.slow-path .link').tap();
  await page.waitForSelector('.sheet .primary.wide:text-is("Save to phone")', { timeout: 30000 });
  check(`${tag}: Cancel at the very start goes back, no error`, (await page.locator('.warn').count()) === 0);
  await L.close();
}
console.log(st.bad ? 'FAILED' : 'slow-path Cancel checks passed');
process.exit(st.bad ? 1 : 0);
