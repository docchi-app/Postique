#!/usr/bin/env node
/*
 * Pixel diff between two builds (for example main and a branch) of the same pages: every template, layout and moment
 * is drawn on both and the PNG bytes are compared. Carousels, grids and puzzles must be identical; stories may differ.
 *
 *   URL_A=http://localhost:5198 URL_B=http://localhost:5199 node qa/same.mjs        (A = main, B = the branch; each serves qa/harness.html)
 *
 * Random grain is seeded, so equal drawings give equal bytes. Exit code 1 if a carousel or puzzle differs.
 */
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const urls = [process.env.URL_A || 'http://localhost:5198', process.env.URL_B || 'http://localhost:5199'];
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const times = [0.4, 1.2, 3.2];
const hashes = [];
let list = [];
for (const url of urls) {
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  await page.addInitScript(() => {
    let s = 12345;
    // Reseeded before every shot, so a template added to one build cannot shift the random stream (grain, sparks) of the ones after it.
    window.__reseed = () => (s = 12345);
    Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  });
  await page.goto(url + '/qa/harness.html');
  await page.waitForFunction(() => window.qa);
  await page.evaluate(() => window.qa.init());
  list = await page.evaluate(() => window.qa.list(true));
  // One warm-up pass, so every font a template uses has been asked for (and has arrived) before anything is compared.
  for (const tpl of list) await page.evaluate((a) => window.qa.shot(a), { id: tpl.id, t: 3.2, scale: 0.1 });
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 2500))));
  await page.evaluate(() => window.qa.resetScenes());
  const pass = async () => {
    const h = new Map();
    for (const tpl of list)
      for (const layout of tpl.layouts.length ? tpl.layouts : [undefined])
        for (const t of times) {
          const d = await page.evaluate((a) => (window.__reseed(), window.qa.shot(a)), { id: tpl.id, layout, t, scale: 1 });
          h.set(`${tpl.id}${layout ? '/' + layout : ''}@${t}`, crypto.createHash('sha256').update(d).digest('hex').slice(0, 12));
          // A carousel is also drawn one slide at a time (the preview and every saved slide): each slide alone must match too.
          if (!tpl.story && t === 3.2 && !layout)
            for (let i = 0; i < (tpl.pages ?? 3); i++) {
              const s1 = await page.evaluate((a) => (window.__reseed(), window.qa.shot(a)), { id: tpl.id, t, scale: 1, slide: i });
              h.set(`${tpl.id}@${t}#slide${i + 1}`, crypto.createHash('sha256').update(s1).digest('hex').slice(0, 12));
            }
        }
    return h;
  };
  // A web font that arrives late changes later drawings, so draw everything until two passes in a row agree.
  let h = await pass();
  for (let n = 0; n < 5; n++) {
    const again = await pass();
    const stable = [...h].every(([k, v]) => again.get(k) === v);
    h = again;
    if (stable) break;
    await page.evaluate(() => new Promise((r) => setTimeout(r, 2000)));
    await page.evaluate(() => window.qa.resetScenes());
  }
  hashes.push(h);
  await page.close();
}
await browser.close();
let bad = 0;
const rows = { carousel: [0, 0], story: [0, 0] };
const changedStories = new Set();
for (const tpl of list) {
  const kind = tpl.story ? 'story' : 'carousel';
  let same = 0;
  let diff = 0;
  for (const k of hashes[0].keys()) {
    if (k.split(/[/@]/)[0] !== tpl.id) continue;
    if (hashes[0].get(k) === hashes[1].get(k)) same++;
    else diff++;
  }
  rows[kind][0] += same;
  rows[kind][1] += diff;
  if (!tpl.story && diff) {
    bad++;
    console.log('DIFFERS (must not):', tpl.id, `${diff} of ${same + diff}`);
  }
  if (tpl.story && diff) changedStories.add(tpl.id);
}
// Templates only the second build has (a feature that adds some) are not compared; they are listed, and any the first build had that the second lost fail.
const idOf = (k) => k.split(/[/@]/)[0];
const ids = (h) => new Set([...h.keys()].map(idOf));
const added = [...ids(hashes[1])].filter((i) => !ids(hashes[0]).has(i));
const lost = [...ids(hashes[0])].filter((i) => !ids(hashes[1]).has(i));
if (lost.length) {
  bad++;
  console.log('MISSING from the second build (must not):', lost.join(', '));
}
console.log(`only in the second build (new, not compared): ${added.join(', ') || 'none'}`);
console.log(`carousels, grids and puzzles: ${rows.carousel[0]} identical, ${rows.carousel[1]} different`);
console.log(`stories: ${rows.story[0]} identical, ${rows.story[1]} different; changed: ${[...changedStories].join(', ')}`);
console.log(`unchanged stories: ${list.filter((t) => t.story && !changedStories.has(t.id)).map((t) => t.id).join(', ') || 'none'}`);
process.exit(bad ? 1 : 0);
