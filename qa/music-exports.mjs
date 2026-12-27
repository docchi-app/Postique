#!/usr/bin/env node
/*
 * Two Reels exported WITH sound through the real app (editor, Save sheet), for the owner to open: a Photo dump Reel with a Postique beat, and one with
 * "my song" (a file added through My songs). Each MP4 is checked with ffprobe: an AAC track, a video track, <= 3 MB (re-encoded smaller with ffmpeg when the
 * app's own file is bigger, the audio is copied).      node qa/music-exports.mjs OUT      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, home, openCard, addPhotos, makeChecker } from './drafts-lib.mjs';
import { FIX } from './music-common.mjs';
import { anyway } from './anyway.mjs';

const OUT = process.argv[2] || 'qa-shots/music-w3-polish/exports';
fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hooks = () => { try { localStorage.setItem('postique.dev.hooks', '1'); } catch { /* none */ } };
// "My song": a real track of the library, copied under another name so it goes through the My songs path (file input, beat detection on the phone).
const mineFile = path.join(FIX, fs.readdirSync(FIX).find((f) => /^lofi-chai-break\..*\.m4a$/.test(f)));

async function run(name, mine) {
  const L = await launch({ w: 390, h: 844, dpr: 1, lang: 'en', init: hooks });
  const { page } = L;
  await home(page);
  if (mine) {
    await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); });
    await page.setInputFiles('#pick', { name: 'my-song.m4a', mimeType: 'audio/mp4', buffer: fs.readFileSync(mineFile) });
    const id = await page.evaluate(async () => {
      const M = await import('/src/music/mine.ts');
      const s = await M.addMine(document.querySelector('#pick').files[0]);
      for (;;) { const x = (await M.listMine()).find((y) => y.id === s.id); if (x.status !== 'finding') return x.status === 'ready' ? x.id : null; await new Promise((r) => setTimeout(r, 50)); }
    });
    check(`${name}: my song is added and its beat found`, !!id);
    await page.evaluate(async (id) => { const H = await import('/src/music/handoff.ts'); H.setPendingReel({ tplId: 'w2-beatdump', len: 'short', music: { src: 'mine', id, start: 0, sync: true, vol: 0.8 } }); }, id);
  }
  await openCard(page, 'Photo dump reel');
  await addPhotos(page, 6);
  if (!mine) {
    await page.locator('.v2-tool').nth(1).tap();
    await page.locator('.mu-tile').first().tap();
  }
  await page.waitForSelector('.mu-track', { timeout: 30000 });
  await sleep(1500);
  await page.locator('.v2-preview').tap();
  await page.waitForSelector('.pv');
  await sleep(600);
  await page.locator('.pv-actions .primary').tap();
  await anyway(page);
  await page.waitForSelector('.kind-sub');
  await page.locator('.sheet .primary.wide').first().tap();
  await page.waitForSelector('.sound-status', { timeout: 120000 });
  await sleep(500);
  const status = (await page.locator('.sound-status').innerText()).replace(/\n/g, ' | ');
  const url = await page.locator('.result video').getAttribute('src');
  const b64 = await page.evaluate(async (u) => { const b = await (await fetch(u)).blob(); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); }, url);
  const raw = path.join(OUT, `.${name}.raw.mp4`);
  fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
  const f = path.join(OUT, `${name}.mp4`);
  if (fs.statSync(raw).size > 3_000_000) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-vf', 'scale=-2:1280', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', f]);
  else fs.copyFileSync(raw, f);
  const rawSize = fs.statSync(raw).size;
  fs.unlinkSync(raw);
  const kinds = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,codec_type', '-of', 'csv=p=0', f]).toString().trim().split('\n');
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
  check(`${name}: "${status}"`, /Made with music/.test(status));
  check(`${name}: the MP4 has an AAC track and an H.264 track, ${dur.toFixed(1)} s, ${(fs.statSync(f).size / 1e6).toFixed(2)} MB (app file ${(rawSize / 1e6).toFixed(2)} MB)`, kinds.some((k) => /^aac,audio/.test(k)) && kinds.some((k) => /^h264,video/.test(k)) && fs.statSync(f).size <= 3_000_000, kinds.join(' '));
  check(`${name}: 0 console errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
}
await run('photo-dump-postique-beat', false);
await run('photo-dump-my-song', true);
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
