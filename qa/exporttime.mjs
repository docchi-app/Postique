#!/usr/bin/env node
/*
 * How long making the files takes: 5 carousel slides and a ~10 s video, main against the branch, alternating, each run in a fresh browser.
 *   Build both (npm run build), then: node qa/exporttime.mjs <path to the main checkout> [runs]   (nothing else running; PORT and PORT + 1, default 4178)
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { anyway } from './anyway.mjs';
const PORT = +(process.env.PORT || 4178);
process.env.URL = `http://localhost:${PORT}`;
const { launch, home, openCard, addPhotos, URL_ } = await import('./drafts-lib.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.join(import.meta.dirname, '..');
const sides = { main: process.argv[2], branch: root };
const runs = +(process.argv[3] || 3);
const jobs = { slides: { card: 2, photos: 7, files: '.result img', n: 5 }, video: { card: 'Flash-cut', photos: 5, files: '.result video', n: 1 } };
const servers = Object.entries(sides).map(([k, cwd], i) => [k, spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT + i), '--strictPort'], { cwd, stdio: 'ignore' })]);
await sleep(3000);
const out = {};
for (let r = 0; r < runs; r++)
  for (const [job, j] of Object.entries(jobs).filter(([k]) => !process.env.JOB || k === process.env.JOB))
    for (const [i, side] of (r % 2 ? [[1, 'branch'], [0, 'main']] : [[0, 'main'], [1, 'branch']])) {
      const L = await launch();
      const { page } = L;
      await page.goto(`http://localhost:${PORT + i}`);
      await page.waitForSelector('.grid .card');
      await openCard(page, j.card);
      await addPhotos(page, j.photos);
      await page.locator('.v2-top .v2-preview').click();
      await sleep(800);
      // Timed from the tap that starts the make (the last tap before it) to the result on screen, so both sheets are asked the same thing.
      await page.evaluate(() => {
        // Real taps only: the branch's sheet starts a download (an anchor click made by the app) before the result is drawn.
        document.addEventListener('click', (e) => e.isTrusted && (window.__t0 = performance.now()), true);
        new MutationObserver((_, o) => document.querySelector('.result') && (o.disconnect(), (window.__t = performance.now() - window.__t0))).observe(document.body, { childList: true, subtree: true });
      });
      await page.locator('.pv-actions .primary').click();
      await anyway(page);
      await page.locator('.sheet-wrap:not(.exw) .sheet').waitFor();
      // A build from before the sheet started by itself (main): untick the video for slides, then Make. The new sheet has already started.
      if (await page.locator('.sheet .kinds').count()) {
        await sleep(800);
        if (job === 'slides') await page.locator('.kinds button', { hasText: 'Swipe video' }).click();
        await page.locator('.sheet .primary.wide').click();
      }
      const t = await (await page.waitForFunction(() => window.__t, null, { timeout: 300000 })).jsonValue();
      const n = await page.locator(j.files).count();
      (out[`${job} ${side}`] ||= []).push(Math.round(t));
      console.log(job, side, Math.round(t), 'ms', n === j.n ? '' : `UNEXPECTED ${n} files`, L.errors.join('|'));
      await L.close();
    }
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const job of Object.keys(jobs).filter((k) => out[k + ' main'])) {
  const m = mid(out[`${job} main`]);
  const b = mid(out[`${job} branch`]);
  console.log(`${job}: median main ${m} ms, branch ${b} ms, ${(((b - m) / m) * 100).toFixed(1)} %`);
}
servers.forEach(([, p]) => p.kill());
process.exit(0);
