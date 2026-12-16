#!/usr/bin/env node
/*
 * Music W3a: phone-real screenshots (390x844 and 360x800 @2x, dark, en + hi) of every Music screen and every detent of every sheet, each with the
 * UI-polish geometry probe of qa/audit-ui.mjs (taken from that file, so there is one probe): tap targets < 44, clipped text, off-screen, horizontal
 * scrollers' start/end padding, rings clipped by an overflow parent. Writes OUT/<cfg>-NN-<name>.png, a report.md, and exits 1 on a probe hit.
 *   npm run build && npx vite preview --port 4173 &   node qa/music-shots.mjs design/music-w3a
 */
import fs from 'node:fs';
import path from 'node:path';
import { boot, index, openMusic } from './music-common.mjs';

const OUT = process.argv[2] || 'qa-shots/music-w3a';
fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(path.resolve(import.meta.dirname, 'audit-ui.mjs'), 'utf8');
const probeSrc = src.slice(src.indexOf('function probe() {'), src.indexOf('async function run('));
const probe = new Function('return ' + probeSrc.trim())();
const CFGS = { a: { w: 390, h: 844, lang: 'en' }, b: { w: 360, h: 800, lang: 'en' }, c: { w: 360, h: 800, lang: 'hi' }, d: { w: 390, h: 844, lang: 'hi' } };
const pick = (process.env.CFG || 'a,b,c,d').split(',');
const report = [];
let hits = 0;

for (const key of pick) {
  const cfg = CFGS[key];
  const b = await boot({ ...cfg, dpr: 2 });
  const { page, net } = b;
  let n = 0;
  const shot = async (label, wait = 500) => {
    await page.waitForTimeout(wait);
    const f = `${key}-${String(++n).padStart(2, '0')}-${label}.png`;
    await page.screenshot({ path: path.join(OUT, f) });
    const p = (await page.evaluate(probe).catch((e) => ['probe failed ' + e])).filter((x) => !/^page scrollH|^h-scroller/.test(x) || true);
    const bad = p.filter((x) => /^(tap<44|clipped-text|off-screen|ring-clip)/.test(x));
    hits += bad.length;
    report.push(`## ${f}${bad.length ? '  **' + bad.length + ' hit(s)**' : ''}\n` + p.map((x) => '- ' + x).join('\n'));
    console.log(bad.length ? 'HIT ' : 'shot', f, bad.join(' ; ').slice(0, 200));
  };
  const rows = () => page.locator('.ms-tab:not([hidden]) .ms-list .ms-row[data-song]');
  const sheetOpen = async (id) => {
    await page.locator(`.ms-row[data-song="own:${id}"] .ms-hit`).click();
    await page.waitForSelector('.ms-sheet');
    await page.waitForTimeout(700);
  };

  await shot('home');
  await openMusic(page);
  await page.waitForSelector('.ms-row[data-song]');
  await shot('music-beats');
  await page.evaluate(() => document.querySelector('.ms-chips').scrollTo({ left: 9999 }));
  await shot('music-chips-end', 300);
  await page.evaluate(() => document.querySelector('.ms-chips').scrollTo({ left: 0 }));
  await page.locator('.ms-chips .chip').nth(2).click();
  await shot('music-chip-lofi', 300);
  await page.locator('.ms-chips .chip').nth(0).click();
  await page.evaluate(() => window.scrollTo(0, 99999));
  await shot('music-bottom', 300);
  await page.evaluate(() => window.scrollTo(0, 0));
  // search
  await page.locator('.ms-search input').fill('dhol');
  await shot('music-search', 300);
  await page.locator('.ms-search input').fill('zzzzqq');
  await shot('music-no-result', 300);
  await page.locator('.ms-search input').fill('');
  // playing + mini player
  await page.locator('.ms-row .ms-pp').first().click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  await shot('music-playing', 900);
  await page.evaluate(() => window.scrollTo(0, 420));
  await page.waitForSelector('.ms-mini');
  await shot('music-mini-player', 700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => window.__pqMusic.player.stop());
  // song sheet
  await sheetOpen('punjabi-dhol-bounce');
  await shot('song-sheet');
  await page.locator('.ms-sheet .ms-pp').click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing, null, { timeout: 8000 });
  await shot('song-sheet-playing', 1200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__pqMusic.player.stop());
  // My songs: empty
  await page.locator('.ms-seg button').nth(1).click();
  await shot('music-mine-empty', 400);
  await page.locator('.ms-seg button').nth(0).click();
  // Templates for this song: Short, Long, the 14 s note comes from its own boot below
  await sheetOpen('punjabi-dhol-bounce');
  await page.locator('.ms-sheet .primary.wide').click();
  await page.waitForSelector('.ms-song .rl-split', { timeout: 15000 });
  await shot('templates-for-song', 1500);
  await page.locator('.rl-split button').nth(1).click();
  await shot('templates-for-song-long', 900);
  await page.evaluate(() => window.scrollTo(0, 99999));
  await shot('templates-for-song-bottom', 400);
  await page.evaluate(() => history.back());
  await page.waitForTimeout(700);
  // Add music sheet (opened through the QA hook) at its detent, expanded row, suggested
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('pq-add-music', { detail: { suggest: ['desi'] } })));
  await page.waitForSelector('.ms-sheet.tall');
  await page.waitForTimeout(800);
  await shot('add-music');
  await page.locator('.ms-sheet .ms-list .ms-row .ms-hit').first().click();
  await shot('add-music-expanded', 400);
  await page.locator('.ms-sheet .ms-seg button').nth(1).click();
  await shot('add-music-mine', 400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  // offline with an empty phone + loading skeleton
  const off = await boot({ ...cfg, dpr: 2, tab: false, online: false });
  await off.page.locator('.tabs button').nth(1).click();
  await off.page.waitForSelector('.ms-empty', { timeout: 15000 });
  await off.page.waitForTimeout(600);
  await off.page.screenshot({ path: path.join(OUT, `${key}-${String(++n).padStart(2, '0')}-music-offline.png`) });
  const pr = await off.page.evaluate(probe);
  report.push(`## ${key} music-offline\n` + pr.map((x) => '- ' + x).join('\n'));
  hits += pr.filter((x) => /^(tap<44|clipped-text|off-screen|ring-clip)/.test(x)).length;
  await off.close();
  const sk = await boot({ ...cfg, dpr: 2, tab: false, delay: 5000 });
  await sk.page.locator('.tabs button').nth(1).click();
  await sk.page.waitForSelector('.ms-sk');
  await sk.page.waitForTimeout(300);
  await sk.page.screenshot({ path: path.join(OUT, `${key}-${String(++n).padStart(2, '0')}-music-loading.png`) });
  await sk.close();
  // a 14 s song
  const short = JSON.parse(JSON.stringify(index));
  short.tracks.find((t) => t.id === 'punjabi-dhol-bounce').length = 14;
  const sh = await boot({ ...cfg, dpr: 2, tab: true, indexBody: short });
  await sh.page.locator('.ms-row[data-song="own:punjabi-dhol-bounce"] .ms-hit').click();
  await sh.page.waitForSelector('.ms-sheet');
  await sh.page.waitForTimeout(600);
  await sh.page.locator('.ms-sheet .primary.wide').click();
  await sh.page.waitForSelector('.ms-song .rl-split', { timeout: 15000 });
  await sh.page.waitForTimeout(1500);
  await sh.page.screenshot({ path: path.join(OUT, `${key}-${String(++n).padStart(2, '0')}-templates-short-song.png`) });
  const pr2 = await sh.page.evaluate(probe);
  report.push(`## ${key} templates-short-song\n` + pr2.map((x) => '- ' + x).join('\n'));
  hits += pr2.filter((x) => /^(tap<44|clipped-text|off-screen|ring-clip)/.test(x)).length;
  await sh.close();
  report.push(`## ${key} console errors: ${b.errors.length ? b.errors.join(' | ') : 'none'}`);
  if (b.errors.length) hits += b.errors.length;
  await b.close();
}
fs.writeFileSync(path.join(OUT, 'report.md'), `# Music W3a UI probe report\n\n${report.join('\n\n')}\n`);
console.log(hits ? `\n${hits} probe hit(s), see ${OUT}/report.md` : `\nno probe hits`);
process.exit(hits ? 1 : 0);
