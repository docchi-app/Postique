#!/usr/bin/env node
/*
 * Beat marks on the Music picker (feat/beat-marks): ticks, pulse on every beat, the "beat unclear" note. Phone-real shots + a pulse clip.
 *   node qa/beat-marks.mjs OUT     (env URL, default http://localhost:5173 -> dev server `npx vite --port 5173`)
 * Shots per viewport (360x800, 412x915 @2x, 1280x800): Postique song, My song confident, My song unclear (en; hi for the unclear note), and a ~3 s pulse clip.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixtures } from './fixtures/audio/make.mjs';
process.env.URL ||= 'http://localhost:5173';
const { boot, makeChecker } = await import('./music-common.mjs');
const { addPhotos } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '/tmp/beat-marks';
fs.mkdirSync(OUT, { recursive: true });
const { check } = makeChecker();
const dir = fixtures();
const noise = path.join(dir, 'ambient-noise.wav');
if (!fs.existsSync(noise)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=d=40:c=brown:r=44100', '-ac', '2', noise]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const [w, h, dpr] of (process.env.ONLY ? [[1280, 800, 1]] : [[360, 800, 2], [412, 915, 2], [1280, 800, 1]])) {
  for (const lang of w === 360 ? ['en', 'hi'] : ['en']) {
    const tag = `${w}x${h} ${lang}`;
    const b = await boot({ w, h, dpr, lang });
    const { page } = b;
    const shot = (n) => page.screenshot({ path: `${OUT}/${w}-${lang}-${n}.png` });
    await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
    await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: lang === 'hi' ? 'फ़्लैश' : 'Flash-cut' }) }).first().click();
    await page.waitForSelector('.editor.v2');
    await sleep(1500);
    const sheetKey = async () => { if (await page.locator('.a-head').count()) { await page.locator('.a-head').first().tap(); await sleep(900); } };
    await addPhotos(page, 5);
    await page.locator('.v2-tool').nth(1).tap();
    await page.waitForSelector('.mu-tile');
    await page.locator('.mu-tile').first().tap();
    await page.waitForSelector('.mu-track', { timeout: 20000 });
    await sleep(1500);
    check(`${tag}: Postique song shows no unclear note`, (await page.locator('.mu-note.warn').count()) === 0);
    await sheetKey();
    await shot('postique');
    await sheetKey();
    for (const [name, file] of [['confident', `${dir}/s3/punjabi-desi-swag.mp3`], ['unclear', noise]]) {
      await page.locator('.mu-btn').first().tap();
      await page.waitForSelector('.ms-sheet');
      await page.locator('.ms-seg [role=tab]').nth(1).tap();
      await sleep(400);
      await page.setInputFiles('.ms-sheet input[type=file]', file);
      await sleep(8000);
      await page.locator('.ms-sheet .ms-hit').first().click({ force: true });
      await sleep(500);
      await page.getByRole('button', { name: /^(Use|चुनें)/ }).first().click({ force: true });
      await sleep(1800);
      const note = await page.locator('.mu-note.warn').allInnerTexts();
      const who = await page.locator('.mu-who').innerText();
      check(`${tag}: ${name}: note ${name === 'unclear' ? 'shown' : 'hidden'}`, name === 'unclear' ? note.some((t) => /Beat unclear|बीट साफ़/.test(t)) : note.length === 0, `${who.replace(/\n/g, ' | ')} :: ${note.join(' / ')}`);
      const geo = await page.evaluate(() => { const t = document.querySelector('.mu-track').getBoundingClientRect(); const x = document.querySelector('.mu-box').getBoundingClientRect(); return { l: x.left - t.left, r: t.right - x.right, ov: document.documentElement.scrollWidth <= innerWidth }; });
      check(`${tag}: ${name}: box 2px clear, no overflow`, geo.l >= 1.99 && geo.r >= 1.99 && geo.ov, JSON.stringify(geo));
      // The picker sits low at the half detent: shots at the full detent, like the owner scrolls to it.
      await sheetKey();
      await shot(name);
      if (name === 'confident' && lang === 'en') {
        // The pulse: sample the flash opacity while the Reel plays with sound, and capture frames for the clip.
        await page.getByText('♪ Play with music').first().tap().catch(() => {});
        await sleep(600);
        const samples = await page.evaluate(() => new Promise((res) => { const el = document.querySelector('.mu-pulse'); const o = []; const t0 = performance.now(); const f = () => { o.push(+getComputedStyle(el).opacity); if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(o); }; f(); }));
        const peaks = samples.filter((v, i) => v > 0.3 && (samples[i - 1] ?? 0) <= v && (samples[i + 1] ?? 0) < v).length;
        check(`${tag}: pulse flashes while playing (3 s: ${peaks} flashes, max ${Math.max(...samples).toFixed(2)})`, peaks >= 3 && Math.max(...samples) > 0.8);
        if (w === 412) {
          const fr = `${OUT}/clip`;
          fs.mkdirSync(fr, { recursive: true });
          const el = page.locator('.mu-sec');
          const t0 = Date.now();
          let n = 0;
          while (Date.now() - t0 < 3200) await el.screenshot({ path: `${fr}/f${String(n++).padStart(3, '0')}.png` });
          const fps = Math.round(n / ((Date.now() - t0) / 1000));
          execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', `${fr}/f%03d.png`, '-vf', 'scale=iw:-2', '-pix_fmt', 'yuv420p', `${OUT}/pulse-412.mp4`]);
          fs.rmSync(fr, { recursive: true });
        }
        await shot('playing');
        await page.getByText(/Pause|⏸|II/).first().tap().catch(() => {});
      }
      await sheetKey();
    }
    check(`${tag}: 0 console errors`, b.errors.length === 0, b.errors.join(' | ').slice(0, 200));
    await b.close();
  }
}
