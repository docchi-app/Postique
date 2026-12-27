#!/usr/bin/env node
/*
 * The Save sheet and the result of a Reel with a song (music R1, W3b §4.7, AC-B7 UI part), in the real app:
 *   - the Save sheet says "with music" BEFORE encoding, and the result says "Made with music" ("Saved with music" only after Download) with the song's name and a "With music" badge,
 *     only when the file has an AAC track (checked from the made file with ffprobe);
 *   - a browser without WebCodecs H.264 (forced): the sheet says "without music: this phone can't add music to videos yet" up front, the file is made
 *     silent, and the result says "Saved without music" + the reason; it NEVER says "with music";
 *   - volume 0: the sheet says "without music", no audio track, the result says "Saved without music" and no reason line;
 *   Hindi too.   node qa/music-save.mjs [OUT]    (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { anyway } from './anyway.mjs';
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos, makeChecker } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const noH264 = () => { try { VideoEncoder.isConfigSupported = async (c) => ({ supported: false, config: c }); } catch { /* none */ } };
// B-042a: a phone whose encoder refuses every 1080-wide picture (portrait) but takes 1920x1080: the ladder lands on the rotated rung 4.
const onlyRung4 = () => { try { const real = VideoEncoder.isConfigSupported.bind(VideoEncoder); VideoEncoder.isConfigSupported = async (c) => (c.width === 1080 ? { supported: false, config: c } : real(c)); } catch { /* a worker: none */ } };

async function reel(init, lang, vol, how = 'share') {
  const L = await launch({ w: 390, h: 844, dpr: 2, lang, init });
  const { page } = L;
  await home(page);
  await openCard(page, lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
  await addPhotos(page, 5);
  await page.locator('.v2-tool').nth(1).tap();
  await page.locator('.mu-tile').first().tap();
  await page.waitForSelector('.mu-track', { timeout: 20000 });
  if (vol !== undefined) {
    await page.locator('.mu-vol input').evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); }, vol);
  }
  await sleep(1500);
  await page.locator('.v2-preview').tap();
  await page.waitForSelector('.pv');
  await sleep(600);
  L.downloads = [];
  page.on('download', (d) => L.downloads.push(d));
  L.download = how === 'save' ? page.waitForEvent('download', { timeout: 120000 }).catch(() => null) : null;
  await openSheet(L, how);
  return L;
}
// The sheet starts by itself (no choice screen, no Make). Its music line is under the loader while the video is being made: it is recorded
// there, and the last wording is the one read (while the song itself is still loading the line says "without music" for a moment, as the
// choice screen did). Share saves nothing, so the card says "Made"; Save to phone downloads by itself, so it goes straight to "Saved".
async function openSheet(L, how) {
  const { page } = L;
  await page.evaluate(() => {
    window.__sub = '';
    window.__mo?.disconnect();
    window.__mo = new MutationObserver(() => { const e = document.querySelector('.sheet .bl-mk.making + p.hint'); if (e) window.__sub = e.innerText; });
    window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await page.locator(how === 'share' ? '.pv-actions button:not(.primary)' : '.pv-actions button.primary').tap();
  await anyway(page);
}
const subOf = (page) => page.evaluate(() => window.__sub);
// Save to phone: the file is downloaded by itself, and the card's words after that.
async function savedStatusOf(init, lang) {
  const L = await reel(init, lang, undefined, 'save');
  await L.download;
  await L.page.waitForSelector('.sound-status', { timeout: 90000 });
  await sleep(700);
  const t = await L.page.locator('.sound-status').innerText();
  await L.close();
  return t;
}
async function makeAndRead(L, tag, shot) {
  const { page } = L;
  await page.waitForSelector('.sound-status', { timeout: 90000 });
  await sleep(500);
  const sub = await subOf(page);
  const status = await page.locator('.sound-status').innerText();
  const withClass = await page.locator('.sound-status.ok').count();
  if (OUT && shot) await page.screenshot({ path: `${OUT}/${tag}-made.png` });
  // Nothing is kept yet: Share was tapped, not Save to phone.
  const downloads = L.downloads.length;
  const badge = await page.locator('.sound-badge').innerText();
  const blobUrl = await page.locator('.result video').getAttribute('src');
  const bytes = await page.evaluate(async (u) => { const b = await (await fetch(u)).blob(); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); }, blobUrl);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pq-save-')), `${tag}.mp4`);
  fs.writeFileSync(f, Buffer.from(bytes, 'base64'));
  const hasAudio = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', f]).toString().includes('audio');
  if (OUT && shot) await page.screenshot({ path: `${OUT}/${tag}-saved.png` });
  if (OUT) fs.copyFileSync(f, `${OUT}/${tag}.mp4`);
  return { sub, status, downloads, ok: withClass === 1, badge, hasAudio, file: f };
}

for (const lang of ['en', 'hi']) {
  const WITH = lang === 'hi' ? /संगीत के साथ/ : /with music/;
  const WITHOUT = lang === 'hi' ? /बिना संगीत/ : /without music/i;
  // 1. A normal save.
  let L = await reel(undefined, lang);
  let r = await makeAndRead(L, `${lang}-with-music`, true);
  check(`${lang}: the sheet says "with music" while it makes the video`, WITH.test(r.sub) && !WITHOUT.test(r.sub.replace(/without|बिना/g, 'X')), r.sub);
  check(`${lang}: before Download the result says Made with music (nothing is "saved" or "in your gallery" yet), with the badge, and the file has an AAC track`, r.ok && r.downloads === 0 && (lang === 'hi' ? /संगीत के साथ बनी/.test(r.status) && !/सेव हुई|गैलरी/.test(r.status) : /Made with music/.test(r.status) && !/Saved|gallery/.test(r.status)) && /Desi Swag/.test(r.status) && /♪/.test(r.badge) && r.hasAudio, JSON.stringify(r));
  check(`${lang}: a save with music has no "Get the app" line`, !/Get the app|ऐप लें/.test(r.status), r.status);
  let saved = await savedStatusOf(undefined, lang);
  check(`${lang}: after Save to phone it says Saved with music`, lang === 'hi' ? /संगीत के साथ सेव हुई/.test(saved) : /Saved with music/.test(saved), saved);
  check(`${lang}: 0 console errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
  // 2. No H.264 in WebCodecs.
  L = await reel(noH264, lang);
  r = await makeAndRead(L, `${lang}-no-h264`, true);
  check(`${lang}: no H.264: the sheet says up front it will be without music (and the reason)`, WITHOUT.test(r.sub) && (lang === 'hi' ? /अभी वीडियो में संगीत नहीं जोड़ सकता/.test(r.sub) : /can't add music to videos yet/.test(r.sub)), r.sub);
  check(`${lang}: no H.264: the result says Made without music + the reason, never "with music", and the file is silent`, !r.ok && !r.hasAudio && (lang === 'hi' ? /बिना संगीत के बनी/.test(r.status) && !/संगीत के साथ/.test(r.status) : /Made without music/.test(r.status) && !/with music/.test(r.status)) && /Instagram/.test(r.status) && /🔇|No music|संगीत नहीं/.test(r.badge), JSON.stringify(r));
  // B-042a AC6b (D-055), review M2: "Get the app for music" is off (APP_MUSIC_SLOW_PATH = false until B-042b ships), whatever the phone.
  check(`${lang}: no H.264 (flag off): the note has no "Get the app" line`, !/Get the app|ऐप लें/.test(r.status), r.status);
  saved = await savedStatusOf(noH264, lang);
  check(`${lang}: no H.264: after Save to phone it says Saved without music`, lang === 'hi' ? /बिना संगीत के सेव हुई/.test(saved) : /Saved without music/.test(saved), saved);
  await L.close();
  // 2a. The flag forced ON (test hook `window.__pqAppMusic`): the line shows for an Android browser only. (Inside the app it is never shown: the code checks isNative, and the app build's save is qa/nativesave.mjs.)
  const GET_APP = lang === 'hi' ? /संगीत के लिए ऐप लें/ : /Get the app for music/;
  L = await reel(() => { window.__pqAppMusic = true; Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36' }); VideoEncoder.isConfigSupported = async (c) => ({ supported: false, config: c }); }, lang);
  r = await makeAndRead(L, `${lang}-no-h264-android-flag`, true);
  check(`${lang}: no H.264, flag on, Android: the note has "Get the app for music"`, GET_APP.test(r.status) && !r.hasAudio, r.status);
  await L.close();
  L = await reel(() => { window.__pqAppMusic = true; VideoEncoder.isConfigSupported = async (c) => ({ supported: false, config: c }); }, lang);
  r = await makeAndRead(L, `${lang}-no-h264-desktop-flag`, false);
  check(`${lang}: no H.264, flag on, desktop browser: no "Get the app" line`, !GET_APP.test(r.status) && /Instagram/.test(r.status), r.status);
  await L.close();
  // 2a2. A config that passes the probe but fails while encoding (every configure() throws): the take gives up after its budget while rungs are left, so the reason
  // is the "encoder" one (Try again), not "this phone can't"; the file is silent and the result never says "with music" (review M1, r2 MUST2b).
  L = await reel(() => { const R = VideoEncoder; window.VideoEncoder = class extends R { configure() { throw new Error('stub: configure refused'); } }; }, lang);
  r = await makeAndRead(L, `${lang}-runtime-fail`, false);
  const again = await L.page.locator('.sound-status .mu-btn').count();
  check(`${lang}: every config fails at configure(), rungs left: Made without music + "something went wrong" + Try again, silent file, never "with music"`, !r.ok && !r.hasAudio && again === 1 && (lang === 'hi' ? /बिना संगीत के बनी/.test(r.status) && !/संगीत के साथ/.test(r.status) && /कुछ गड़बड़/.test(r.status) : /Made without music/.test(r.status) && !/with music/.test(r.status) && /went wrong/.test(r.status)), JSON.stringify(r));
  await L.close();
  // 2a3. ONE config is "supported" and it fails at configure(): no rung is left after the take, so the result says "this phone can't" (no-h264), and when the Save sheet
  // is opened again it no longer promises music (review r2 MUST2a: the sheet used to keep its first answer for the whole session).
  L = await reel(() => { const R = VideoEncoder; const ok = R.isConfigSupported.bind(R); R.isConfigSupported = async (c) => (c.codec === 'avc1.640028' && c.width === 1080 ? ok(c) : { supported: false, config: c }); window.VideoEncoder = class extends R { configure() { throw new Error('stub: configure refused'); } }; }, lang);
  r = await makeAndRead(L, `${lang}-last-rung-fails`, false);
  const before = r.sub;
  check(`${lang}: the only rung fails: the sheet promised music before, the result is honest (no-h264 reason), silent file`, WITH.test(before) && !r.ok && !r.hasAudio && /Instagram/.test(r.status), `${before} | ${r.status}`);
  await L.page.goBack();
  await L.page.waitForSelector('.sheet', { state: 'detached', timeout: 5000 }).catch(() => {});
  await openSheet(L, 'share');
  await L.page.waitForSelector('.sound-status', { timeout: 90000 });
  const reopened = await subOf(L.page);
  check(`${lang}: after that failure the Save sheet, opened again, says "without music" up front`, WITHOUT.test(reopened) && !WITH.test(reopened.replace(/without|बिना/g, 'X')), reopened);
  await L.close();
  // 2b. Only the rotated 1920x1080 rung works (B-042a AC6): the sheet and the result still say "with music", the file has AAC and is stored landscape with a rotation.
  L = await reel(onlyRung4, lang);
  r = await makeAndRead(L, `${lang}-rung4`, true);
  const v4 = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', r.file]).toString()).streams[0];
  check(`${lang}: only rung 4 works: the sheet says "with music" and no new copy, the result says Made with music, the file has AAC and is stored 1920x1080 with rotation`, WITH.test(r.sub) && !WITHOUT.test(r.sub.replace(/without|बिना/g, 'X')) && r.ok && r.hasAudio && v4.width === 1920 && v4.height === 1080 && v4.side_data_list?.[0]?.rotation === -90, `${r.sub} | ${JSON.stringify(v4)}`);
  check(`${lang}: only rung 4 works: 0 console errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
  // 3. Volume 0.
  L = await reel(undefined, lang, 0);
  r = await makeAndRead(L, `${lang}-muted`, false);
  check(`${lang}: volume 0: the sheet says without music; the file has no audio; the result says Made without music and no reason`, WITHOUT.test(r.sub) && !r.hasAudio && !r.ok && !/Instagram/.test(r.status), JSON.stringify(r));
  await L.close();
}
// 4. A Postique beat that is not on the phone when the file is made and the network is down: the reason is the OFFLINE one, never the encoder's.
for (const lang of ['en', 'hi']) {
  const L = await reel(undefined, lang);
  const { page } = L;
  // The sheet starts by itself: stop it, take the track and the network away, then "Share" in the sheet makes the file.
  await page.locator('.sheet .slow-path button.link').tap();
  await page.locator('.sheet .primary.wide').waitFor({ timeout: 30000 });
  await L.ctx.route('**/music/v1/**', (r) => r.abort('internetdisconnected'));
  await page.evaluate(() => new Promise((res, rej) => { const q = indexedDB.open('postique-music'); q.onerror = () => rej(q.error); q.onsuccess = () => { const db = q.result; const t = db.transaction('tracks', 'readwrite'); t.objectStore('tracks').clear(); t.oncomplete = () => (db.close(), res()); }; }));
  await page.locator('.sheet .primary.wide').first().tap();
  await page.waitForSelector('.sound-status', { timeout: 60000 });
  const status = await page.locator('.sound-status').innerText();
  const again = await page.locator('.sound-status .mu-btn').count();
  const ok = lang === 'hi' ? /के लिए एक बार इंटरनेट चाहिए/.test(status) && !/कुछ गड़बड़/.test(status) : /needs the internet once/.test(status) && !/went wrong/.test(status);
  check(`${lang}: own track not on the phone + offline: the card gives the offline reason (not the encoder's), says "without music", offers Try again`, ok && again === 1 && /Desi Swag/.test(status) && (lang === 'hi' ? /बिना संगीत के बनी/.test(status) : /Made without music/.test(status)), JSON.stringify(status));
  await L.close();
}
if (st.bad) { console.log(`\n${st.bad} FAILED of ${st.n}`); process.exit(1); }
console.log(`\nPASS music-save (${st.n} checks)`);
