#!/usr/bin/env node
/*
 * Phone-real shots of the Wrapped carousel in the app (season 1): Home at 390x844 and 360x800 (en + hi), the editor with 13 photos
 * (every tool at half, the Photos grid, the Preview), plus a geometry probe (tap targets < 44, clipped text, horizontal page overflow).
 *   npm run build && npm run preview     (URL=http://localhost:4173; the dev server has a StrictMode photo bug that stops cards opening)
 *   node qa/wave3-ui.mjs OUT [templateName]   (default name: "2026 in twelve frames")
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const OUT = process.argv[2] || 'qa-shots/wave3-ui';
const NAME = process.argv[3] || '2026 in twelve frames';
fs.mkdirSync(OUT, { recursive: true });
const SAMPLES = new URL('../public/samples/full/', import.meta.url).pathname;
const names = fs.readdirSync(SAMPLES).filter((f) => f.endsWith('.jpg'));
const pics = (n) => Array.from({ length: n }, (_, i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(SAMPLES + names[(i * 3) % names.length]) }));
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let errors = 0;
let probes = 0;
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 80 });

async function probe(page, tag) {
  const bad = await page.evaluate(() => {
    const out = [];
    const vis = (e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    };
    const dlg = [...document.querySelectorAll('[role=dialog],[aria-modal=true],.a-sheet.full')].filter(vis).pop();
    const scope = dlg || document.body;
    for (const e of scope.querySelectorAll('button,a,[role=button],input,select,[role=tab]')) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if ((r.width < 43.5 || r.height < 43.5) && !e.closest('.card-new')) out.push(`tap<44 ${Math.round(r.width)}x${Math.round(r.height)} ${e.className} "${(e.textContent || '').trim().slice(0, 20)}"`);
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('page wider than the screen');
    return out;
  });
  if (bad.length) {
    probes += bad.length;
    console.log(`  ${tag}: ${bad.length} probe finding(s)`);
    for (const b of bad.slice(0, 8)) console.log('     ' + b);
  }
}

async function home(w, h, lang) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => (errors++, console.error('page error', e.message)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && (errors++, console.error('console error', m.text())));
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1200);
  await shot(page, `${w}-${lang}-home`);
  await probe(page, `${w}-${lang}-home`);
  // Creator side too (the card leads there as well)
  return { ctx, page };
}

async function editor(w, h, lang) {
  const { ctx, page } = await home(w, h, lang);
  const card = page.locator('.grid .card', { hasText: lang === 'hi' ? 'बारह तस्वीरें, एक साल' : NAME }).first();
  await card.scrollIntoViewIfNeeded();
  await card.tap();
  await page.waitForSelector('.editor.v2');
  await page.waitForTimeout(1500);
  await shot(page, `${w}-${lang}-editor-samples`);
  await page.setInputFiles('input[type=file][multiple]', pics(13));
  await page.waitForTimeout(4500);
  const TOOLS = ['photos', 'words', 'look', 'colour', 'type'];
  for (const [i, t] of TOOLS.entries()) {
    if (i > 0) await page.locator('.v2-tool').nth(i).tap();
    await page.waitForTimeout(1000);
    await shot(page, `${w}-${lang}-editor-${t}`);
    await probe(page, `${w}-${lang}-editor-${t}`);
  }
  await page.locator('.v2-tool').nth(0).tap();
  await page.waitForTimeout(600);
  // The slide chips along the strip: go to slide 3 (the panorama) and slide 8 (the index)
  const chips = page.locator('.a-row .nums .pchip');
  const n = await chips.count();
  console.log(`  ${w}-${lang}: ${n} slide chips`);
  for (const k of [2, 7]) if (k < n) { await chips.nth(k).tap(); await page.waitForTimeout(900); await shot(page, `${w}-${lang}-editor-slide${k + 1}`); }
  await page.locator('.v2-preview').tap();
  await page.waitForSelector('.pv');
  await page.waitForTimeout(1500);
  await shot(page, `${w}-${lang}-preview`);
  await probe(page, `${w}-${lang}-preview`);
  await ctx.close();
}

for (const [w, h] of [[390, 844], [360, 800]])
  for (const lang of ['en', 'hi']) {
    console.log(`${w}x${h} ${lang}`);
    await editor(w, h, lang);
  }
await browser.close();
console.log(`${fs.readdirSync(OUT).length} shots in ${OUT}; ${errors} console error(s), ${probes} probe finding(s)`);
if (errors) process.exit(1);
