#!/usr/bin/env node
/*
 * The export loader inside the real Save sheet with real slides: 320/390/412 wide (every caption on one line), Cancel during slides, the swipe
 * video's frames, reduced motion, a page blocked for 2 s.   npm run build && npx vite preview --port 4173; node qa/loadersheet.mjs OUT
 */
import fs from 'node:fs';
import { anyway } from './anyway.mjs';
const { launch, home, openCard, addPhotos, makeChecker } = await import('./drafts-lib.mjs');
const { CAPTIONS } = await import('../src/brand/captions.ts');
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const all = Object.values(CAPTIONS).flat();

async function sheet(w, reduce = false) {
  const L = await launch({ w, h: 800, dpr: 2, reduce });
  const { page } = L;
  await home(page);
  await openCard(page, 2);
  await addPhotos(page, 7);
  await page.locator('.v2-top .v2-preview').click();
  await sleep(800);
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  await sleep(800);
  return L;
}
const make = async (page) => {
  await page.locator('.sheet .primary.wide').click();
  await page.locator('.sheet .bl-sk.export').waitFor({ timeout: 10000 });
};

for (const w of [320, 390, 412]) {
  const L = await sheet(w);
  const { page } = L;
  await make(page);
  await sleep(700);
  await page.screenshot({ path: `${OUT}/export-${w}.png` });
  const fit = await page.evaluate((list) => {
    const cap = document.querySelector('.sheet .bl-cap');
    return list.map((text) => {
      const s = document.createElement('span');
      s.textContent = text;
      cap.append(s);
      const r = document.createRange();
      r.selectNodeContents(s);
      const b = r.getBoundingClientRect();
      const c = cap.getBoundingClientRect();
      const bad = r.getClientRects().length !== 1 || b.left < c.left - 0.5 || b.right > c.right + 0.5 || b.left < 0 || b.right > innerWidth;
      s.remove();
      return bad ? text : null;
    }).filter(Boolean);
  }, all);
  check(`${w}: all ${all.length} captions on one line`, fit.length === 0, fit.join(' / '));
  const n = await page.locator('.sheet .bl-ex canvas').count();
  check(`${w}: the loader holds the 5 real slides`, n === 5, n);
  await page.waitForSelector('.result', { timeout: 90000 });
  check(`${w}: loader gone at the result`, (await page.locator('.bl-sk').count()) === 0);
  if (w === 390 && (await page.locator('.result video').count())) {
    const png = await page.evaluate(async () => {
      const v = document.querySelector('.result video');
      v.pause();
      const c = document.createElement('canvas');
      c.width = 1500;
      c.height = 533;
      for (let i = 0; i < 5; i++) {
        await new Promise((r) => ((v.onseeked = r), (v.currentTime = 0.2 + (i * (v.duration - 0.4)) / 4)));
        c.getContext('2d').drawImage(v, i * 300, 0, 300, 533);
      }
      return c.toDataURL().split(',')[1];
    });
    fs.writeFileSync(`${OUT}/swipe-frames.png`, Buffer.from(png, 'base64'));
  }
  check(`${w}: no page errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
}

{
  const L = await sheet(390);
  const { page } = L;
  await make(page);
  const line = await page.locator('.sheet .bl-line2').innerText();
  await page.locator('.sheet button', { hasText: /^Cancel$/ }).click({ timeout: 2000 });
  await page.waitForSelector('.kinds', { timeout: 15000 });
  check('Cancel during slides goes back to the start, no error, no loader', (await page.locator('.warn, .bl-sk').count()) === 0, line);
  await make(page);
  // A page blocked for 2 s: afterwards the loader is still there with one caption, and the files arrive.
  await page.evaluate(() => {
    const t = performance.now();
    while (performance.now() - t < 2000);
  });
  await sleep(600);
  const spans = await page.locator('.sheet .bl-cap span').count();
  const up = await page.locator('.sheet .bl-sk').count();
  check('after a 2 s block: loader (or the result) there, at most one caption', (up === 1 && spans <= 1) || (await page.locator('.result').count()) === 1, `loader ${up}, captions ${spans}`);
  await page.screenshot({ path: `${OUT}/blocked.png` });
  await page.waitForSelector('.result', { timeout: 90000 });
  check('...and the files arrive, no page errors', L.errors.length === 0);
  await L.close();
}

{
  const L = await sheet(390, true);
  const { page } = L;
  await make(page);
  await sleep(300);
  const a = await page.evaluate(() => {
    const g = (q) => document.querySelector(q) && getComputedStyle(document.querySelector(q));
    return { box: g('.sheet .bl-sk').animationName, tilt: g('.sheet .bl-ex.now .bl-post').animationPlayState };
  });
  check('reduced motion: the box pulses, the slide tilt is paused', a.box === 'bl-pulse' && a.tilt === 'paused', JSON.stringify(a));
  await page.screenshot({ path: `${OUT}/reduced.png` });
  await L.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} checks passed`);
process.exit(st.bad ? 1 : 0);
