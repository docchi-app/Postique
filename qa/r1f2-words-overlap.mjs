#!/usr/bin/env node
/*
 * R1 fix-2 S3.5: the Words keyboard bar (.words.solo). Bounding boxes of .wprev / the field / .wnext / .wdone / .wstat text / .wmeter are pairwise >= 8 px apart
 * and every button is >= 44 px, at 360x640 + 390x844, keyboard up (viewport 55 %) and down, EN + HI, Personal + Creator, with a long word in the field.
 *   node qa/r1f2-words-overlap.mjs [OUT]      (vite dev server on URL, default http://127.0.0.1:5173; one QA suite at a time)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator, url } from './b1/open.mjs';
const OUT = process.argv[2] || 'qa-shots/r1f2-words';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = { en: 'Eggless Dark Chocolate Truffle Cake with hazelnut', hi: 'राजस्थानी दुल्हन मेहंदी, हाथ और पैर दोनों के लिए' };
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };

const measure = () => {
  const MIN = 8;
  const R = (e) => e?.getBoundingClientRect();
  const textBox = (e) => { if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q.width ? q : null; };
  const boxes = {
    prev: R(document.querySelector('.words.solo .wprev')),
    field: R(document.querySelector('.words.solo .field.cur')),
    next: R(document.querySelector('.words.solo .wnext')),
    done: R(document.querySelector('.words.solo .wdone')),
    stat: textBox(document.querySelector('.words.solo .wstat')),
    meter: R(document.querySelector('.words.solo .wmeter')),
  };
  const iss = [];
  const names = Object.keys(boxes).filter((k) => boxes[k] && boxes[k].width);
  if (!boxes.prev || !boxes.done) iss.push('no solo bar');
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = boxes[names[i]], b = boxes[names[j]];
    const dx = Math.max(a.left - b.right, b.left - a.right, 0), dy = Math.max(a.top - b.bottom, b.top - a.bottom, 0);
    const d = Math.hypot(dx, dy);
    if (d < MIN - 0.01) iss.push(`${names[i]}↔${names[j]} ${d.toFixed(1)} px`);
  }
  for (const k of ['prev', 'next', 'done']) if (boxes[k] && (boxes[k].width < 43.5 || boxes[k].height < 43.5)) iss.push(`${k} ${Math.round(boxes[k].width)}x${Math.round(boxes[k].height)}`);
  for (const k of names) if (boxes[k].left < -0.5 || boxes[k].right > innerWidth + 0.5) iss.push(`${k} off screen`);
  return { iss, boxes: Object.fromEntries(names.map((k) => [k, [boxes[k].left, boxes[k].top, boxes[k].right, boxes[k].bottom].map(Math.round)])) };
};

const b = await launch();
const report = [];
for (const [w, h] of [[360, 640], [390, 844]]) for (const lang of ['en', 'hi']) for (const side of ['personal', 'creator']) {
  let ctx, page;
  if (side === 'creator') {
    ({ ctx, page } = await openCreator(b, { w, h, lang, job: 'cr-newin', fmt: 'feed45', kit: lang === 'hi' ? HIKIT : undefined }));
    await page.locator('.dc-open').first().tap();
  } else {
    ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    page = await ctx.newPage();
    await page.goto(url);
    await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.locator('.grid .card').nth(13).tap(); // "Photo dump story": a story template, text on the picture
  }
  await page.waitForSelector('.editor.v2 .v2-bar', { timeout: 15000 });
  await sleep(1200);
  const words = side === 'creator' ? 1 : 1; // 0-based tool index: Photos · Words · Look
  await page.locator('.v2-tool').nth(words).tap();
  await sleep(700);
  const tag = `${w}x${h}-${lang}-${side}`;
  const inp = page.locator('.a-sheet .field input, .a-sheet .field textarea').first();
  await inp.tap();
  await inp.fill(LONG[lang]);
  for (const kb of ['up', 'down']) {
    if (kb === 'up') await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    else { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => document.activeElement?.blur()); }
    await sleep(900);
    const r = await page.evaluate(measure);
    // keyboard down has no solo bar: only the up state is measured, the down state must have none
    const name = `${tag}-kb-${kb}`;
    if (kb === 'down') report.push({ name, iss: r.boxes.prev ? ['solo bar still up'] : [] });
    else report.push({ name, ...r });
    await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 72 });
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${OUT}/words-overlap.json`, JSON.stringify(report, null, 1));
const bad = report.filter((r) => r.iss?.length);
console.log(`${report.length} states, ${bad.length} with findings`);
for (const r of bad) console.log(r.name, '→', r.iss.join(' | '));
process.exit(bad.length ? 1 : 0);
