#!/usr/bin/env node
/*
 * Home at rest looks the same: draws Home at fixed moments of its animations (the page clock is faked, so both builds show the same
 * instant) and compares the screenshots of the two builds pixel by pixel. Run it at the phone's pixel ratio (DPR=2.625, where the
 * low-ratio card option is a deliberate, slight softening) and at DPR=2 (where nothing may differ but the 30 fps cap's one-frame offset).
 *
 *   URLS="main=http://localhost:5198,branch=http://localhost:5199" node qa/feed-rest.mjs
 *   env: DPR (default 2.625), FLAGS='{"feedLowDpr":false}' (for the second build only), AT=3000,7000 (ms of fake time), OUT=dir (keeps the PNGs)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const urls = Object.entries(
  Object.fromEntries(
    (process.env.URLS || 'main=http://localhost:5198,branch=http://localhost:5199').split(',').map((p) => {
      const i = p.indexOf('=');
      return [p.slice(0, i), p.slice(i + 1)];
    }),
  ),
);
const DPR = Number(process.env.DPR || 2.625);
const AT = (process.env.AT || '3000,7000').split(',').map(Number);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });

async function shoot(base, flags) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (flags) await page.addInitScript((f) => localStorage.setItem('postique.flags', f), flags);
  // No opening: it runs on the browser's own clock, so a faster build would still be showing it.
  await page.addInitScript(() => (window.PQLaunch = { mode: () => 'skip', painted() {} }));
  // Same random numbers in both builds (grain and jitter use Math.random).
  await page.addInitScript(() => {
    let x = 12345;
    Math.random = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000); // the clock only moves when this script moves it
  await page.goto(base + '/');
  await page.waitForSelector('.card');
  // Let fonts and the first thumbnails arrive in real time, then play the fake clock to each moment.
  await page.waitForTimeout(3500);
  const shots = [];
  let at = 1000;
  for (const t of AT) {
    await page.clock.runFor(t - at);
    at = t;
    shots.push(await page.screenshot());
  }
  await ctx.close();
  return { shots, errors };
}

async function diff(a, b) {
  const page = await browser.newPage();
  const r = await page.evaluate(
    async ([x, y]) => {
      const load = (s) =>
        new Promise((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.src = 'data:image/png;base64,' + s;
        });
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      const d = (im) => {
        const c = document.createElement('canvas');
        c.width = im.width;
        c.height = im.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0);
        return g.getImageData(0, 0, c.width, c.height).data;
      };
      const pa = d(ia);
      const pb = d(ib);
      let n = 0;
      let sum = 0;
      let max = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const e = Math.max(Math.abs(pa[i] - pb[i]), Math.abs(pa[i + 1] - pb[i + 1]), Math.abs(pa[i + 2] - pb[i + 2]));
        if (e > 0) n++;
        if (e > 8) sum++;
        if (e > max) max = e;
      }
      return { px: pa.length / 4, differ: n, over8: sum, max };
    },
    [a.toString('base64'), b.toString('base64')],
  );
  await page.close();
  return r;
}

const [[nameA, urlA], [nameB, urlB]] = urls;
const A = await shoot(urlA, null);
const B = await shoot(urlB, process.env.FLAGS || null);
console.log(`Home at rest, DPR ${DPR}: ${nameA} vs ${nameB}${process.env.FLAGS ? ' with ' + process.env.FLAGS : ''}`);
for (let i = 0; i < AT.length; i++) {
  const r = await diff(A.shots[i], B.shots[i]);
  console.log(`  at ${AT[i]} ms: ${r.differ} of ${r.px} pixels differ (${((100 * r.differ) / r.px).toFixed(2)}%), ${r.over8} by more than 8/255, largest channel difference ${r.max}`);
  if (process.env.OUT) {
    fs.mkdirSync(process.env.OUT, { recursive: true });
    fs.writeFileSync(`${process.env.OUT}/${nameA}-${AT[i]}.png`, A.shots[i]);
    fs.writeFileSync(`${process.env.OUT}/${nameB}-${AT[i]}.png`, B.shots[i]);
  }
}
const errs = [...A.errors, ...B.errors];
console.log(errs.length ? 'errors: ' + errs.join(' | ') : '0 page errors');
await browser.close();
