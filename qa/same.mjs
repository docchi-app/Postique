#!/usr/bin/env node
/*
 * Pixel diff between two builds (for example main and a branch) of the same pages: every template, layout and moment
 * is drawn on both and the PNG bytes are compared. Carousels, grids and puzzles must be identical; stories may differ.
 *
 *   URL_A=http://localhost:5198 URL_B=http://localhost:5199 node qa/same.mjs        (A = main, B = the branch; each serves qa/harness.html)
 *
 * Random grain is seeded, so equal drawings give equal bytes. Exit code 1 if a carousel or puzzle differs.
 */
import './shell-on.mjs';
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
/*
 * CREATOR=1: the Creator gate (G1). Draws every cr-* template of both builds (qa/same-creator.html: 3 kits × counts × frames × styles × sizes × still/0.4 s/1.2 s, plus
 * the Day-1 words) and compares the pixel hashes. ONLY=<template id> narrows it. PLANT=1 shifts ONE pixel in build B: the self-test, it must exit 1.
 *   CREATOR=1 URL_A=... URL_B=... node qa/same.mjs
 */
if (process.env.CREATOR) {
  const maps = [];
  for (const [i, url] of urls.entries()) {
    const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(() => {
      let s = 12345;
      window.__reseed = () => (s = 12345);
      Math.random = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
    });
    await page.goto(url + '/qa/same-creator.html');
    await page.waitForFunction(() => window.sameCreator, null, { timeout: 60000 });
    await page.evaluate(() => window.sameCreator.init());
    const only = process.env.ONLY || undefined;
    const ids = (await page.evaluate(() => window.sameCreator.list())).map((t) => t.id);
    // a late web font changes later drawings: draw until two passes in a row agree
    let h = await page.evaluate((o) => window.sameCreator.run(o), { only });
    for (let n = 0; n < 4; n++) {
      await page.waitForTimeout(1500);
      const again = await page.evaluate((o) => window.sameCreator.run(o), { only });
      const stable = Object.keys(h).every((k) => h[k] === again[k]);
      h = again;
      if (stable) break;
    }
    if (i === 1 && process.env.PLANT) {
      const p = await page.evaluate((o) => window.sameCreator.run(o), { only, planted: true });
      h = p;
    }
    if (errs.length) console.log('PAGE ERRORS', errs.slice(0, 3));
    maps.push({ h, ids });
    await page.close();
  }
  await browser.close();
  const [a, b] = maps;
  const byTpl = new Map();
  let diffs = 0;
  for (const k of Object.keys(a.h)) {
    const id = k.split('|')[0];
    const r = byTpl.get(id) ?? [0, 0];
    if (a.h[k] === b.h[k]) r[0]++;
    else (r[1]++, diffs++);
    byTpl.set(id, r);
  }
  const lost = Object.keys(a.h).filter((k) => !(k in b.h)).length;
  for (const [id, [same, diff]] of byTpl) console.log(`${id.padEnd(26)} ${same} identical, ${diff} different`);
  const onlyB = a.ids.length === b.ids.length ? '' : ` (templates: A ${a.ids.length}, B ${b.ids.length})`;
  console.log(`creator gate: ${byTpl.size} templates, ${Object.keys(a.h).length} draws, ${diffs} different, ${lost} missing in B${onlyB}`);
  process.exit(diffs || lost || !byTpl.size ? 1 : 0);
}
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

/*
 * X5 (Creator R1): the Personal editor must be pixel-identical too, at both detents (the animated preview is masked; its box is compared). With SITE_A and SITE_B (two BUILT sites, e.g. `vite preview` of main and
 * of the branch, flag off) every tool of a story and a carousel is shot at half, then the full detent, on a 390×844 and a 360×640 phone; the PNG bytes must match.
 *   SITE_A=http://localhost:4173 SITE_B=http://localhost:4174 URL_A=... URL_B=... node qa/same.mjs
 */
let editorBad = 0;
async function editorPass(eb) {
  const names = ['Photo dump story', 'Year wrapped', 'Flash-cut Reel']; // a story, a carousel and a Reel (its Music tool at the half detent: reels.css)
  const states = [];
  for (const site of [process.env.SITE_A, process.env.SITE_B]) {
    const out = new Map();
    for (const [w, h] of [[390, 844], [360, 640]])
      for (const card of names) {
        const ctx = await eb.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block', ignoreHTTPSErrors: true });
        const page = await ctx.newPage();
        await page.addInitScript(() => {
          let q = 12345;
          Math.random = () => ((q = (q * 1664525 + 1013904223) % 4294967296) / 4294967296);
        });
        await page.goto(site);
        await page.evaluate(() => (localStorage.clear(), localStorage.setItem('postique.lang', 'en'), localStorage.setItem('postique.dev.reels', '1')));
        await page.reload();
        await page.waitForSelector('.grid .card');
        await page.waitForTimeout(1200);
        const c = page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: card }) }).first();
        await c.scrollIntoViewIfNeeded();
        await c.click();
        await page.waitForSelector('.editor.v2 .a-sheet');
        await page.waitForTimeout(2200);
        const tools = await page.locator('.v2-tool').count();
        // The live preview animates, so it is masked; its size and place are part of the key instead.
        const once = async () => {
          const r = await page.evaluate(() => JSON.stringify(document.querySelector('.v2-prev .preview')?.getBoundingClientRect()));
          const png = await page.screenshot({ mask: [page.locator('.v2-prev')], animations: 'disabled' });
          return crypto.createHash('sha256').update(png).update(r).digest('hex').slice(0, 12);
        };
        // Most states are still. A few keep moving on their own (the Type sheet at the small phone), so a state keeps the SET of frames seen over ~3 s
        // and counts as the same when the two builds share a frame; a still state is one frame in both.
        const shot = async (key) => {
          const seen = [await once()];
          await page.waitForTimeout(500);
          seen.push(await once());
          if (seen[0] !== seen[1]) for (let n = 0; n < 5; n++) (await page.waitForTimeout(500), seen.push(await once()));
          out.set(`${w}x${h} ${card} ${key}`, new Set(seen));
        };
        for (let i = 0; i < tools; i++) {
          if (i > 0) await page.locator('.v2-tool').nth(i).tap();
          await page.waitForTimeout(900);
          await shot(`tool${i} half`);
        }
        await page.locator('.v2-tool').nth(0).tap();
        await page.waitForTimeout(600);
        await page.click('.a-head .a-exp:not(.a-q)');
        await page.waitForTimeout(900);
        await shot('photos full');
        await ctx.close();
      }
    states.push(out);
  }
  return { total: states[0].size, differs: [...states[0]].filter(([k, v]) => ![...v].some((h) => states[1].get(k).has(h))).map(([k]) => k) };
}
if (process.env.SITE_A && process.env.SITE_B) {
  const eb = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
  // A shot can still catch a late font or thumbnail on a busy machine: a state only counts as different when it differs in every one of up to 3 passes.
  let { total, differs } = await editorPass(eb);
  for (let n = 1; n < 3 && differs.length; n++) {
    const again = await editorPass(eb);
    differs = differs.filter((k) => again.differs.includes(k));
  }
  differs.forEach((k) => console.log('EDITOR DIFFERS (must not):', k));
  editorBad = differs.length;
  console.log(`personal editor, half + full detents: ${total - editorBad} identical, ${editorBad} different`);
  await eb.close();
}
process.exit(bad || editorBad ? 1 : 0);
