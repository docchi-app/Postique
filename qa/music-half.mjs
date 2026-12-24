#!/usr/bin/env node
/*
 * The Music tool at the HALF detent (owner MUST D-070, X1): the song row, "Starts at" and the waveform are all inside the half sheet, uncut and above the tool bar,
 * without scrolling, on 360×640, 360×800 and 390×844, EN + HI; and at FULL the panel is as it was. Seeds a Flash-cut draft with a Postique beat (Desi Swag) and opens it.
 *   node qa/music-half.mjs [OUT]        (env URL, default http://localhost:5199; OUT keeps the shots, name them before-/after-)
 * Exit 1 when the waveform is cut at half (CREATOR=1); a Personal Reel keeps its old layout, so without CREATOR it only reports.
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
// CREATOR=1: the Creator Offer Reel (the only panel that is laid out for half); without it a Personal Flash-cut, whose panel must be unchanged.
const URL_ = process.env.URL || 'http://localhost:5199';
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
let bad = 0;
for (const [w, h] of [[360, 640], [360, 800], [390, 844]]) {
  for (const lang of ['en', 'hi']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('postique.lang', l); } catch { /* */ } }, lang);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(URL_ + '/');
    await page.waitForSelector('.grid .card', { timeout: 20000 });
    const id = await page.evaluate(async (CREATOR) => {
      const { templateOf } = await import('/src/drafts/codec.ts');
      const { newDraft } = await import('/src/ui/Editor.tsx');
      const { newId } = await import('/src/drafts/store.ts');
      const { saver } = await import('/src/drafts/queue.ts');
      const { setPendingReel } = await import('/src/music/handoff.ts');
      const tpl = templateOf(CREATOR ? 'cr-offer-reel916' : 'flashcut');
      setPendingReel({ tplId: tpl.id, len: 'short', music: { src: 'own', id: 'punjabi-desi-swag', start: 2.3077, sync: true, vol: 0.8 } });
      let d = { ...newDraft(tpl), watermark: false };
      if (CREATOR) { const { JOBS } = await import('/src/creator/jobs.ts'); const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts'); d = { ...d, creator: { job: 'cr-offer', fmt: 'reel916', look: JOBS['cr-offer'].defaults(NEUTRAL_KIT) } }; }
      const did = newId();
      saver.save(did, d, undefined, 'draft');
      await saver.flush();
      return did;
    }, !!process.env.CREATOR);
    await page.reload();
    await page.waitForSelector('.grid .card', { timeout: 20000 });
    await page.waitForTimeout(900);
    await page.locator(`.dc[data-draft="${id}"] .dc-open`).tap();
    await page.waitForSelector('.editor.v2', { timeout: 20000 });
    await page.waitForTimeout(1800);
    await page.locator('.editor.v2 button', { hasText: /^(Music|संगीत)$/ }).last().tap();
    await page.waitForSelector('.mu-track', { timeout: 15000 });
    await page.waitForTimeout(1500);
    const measure = () => page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: b.height }; };
      const sc = document.querySelector('.a-sheet > .a-scroll');
      return { sheet: r('.a-sheet'), scroll: r('.a-sheet > .a-scroll'), track: r('.mu-track'), bar: r('.mu-bar'), row: r('.mu-row'), nav: r('nav.a-tools, .a-tools, nav[role=tablist]'), scrollTop: sc?.scrollTop, scrollH: sc?.scrollHeight, clientH: sc?.clientHeight };
    });
    const half = await measure();
    // cut = the waveform's bottom is below the bottom of the scroll area (what is visible between the header and the tool bar)
    const cut = half.track ? half.track.bottom - half.scroll.bottom : 999;
    const tag = `${w}x${h} ${lang}`;
    console.log(`${cut <= 0.5 ? 'ok  ' : process.env.CREATOR ? 'FAIL' : 'info'} half ${tag}: waveform bottom ${half.track?.bottom?.toFixed(1)} vs scroll area bottom ${half.scroll?.bottom?.toFixed(1)} (cut ${cut.toFixed(1)} px), sheet ${half.sheet?.h?.toFixed(0)} px, content ${half.scrollH} / shown ${half.clientH}`);
    if (cut > 0.5 && process.env.CREATOR) bad++;
    if (OUT) await page.screenshot({ path: `${OUT}/${w}x${h}-${lang}-half.png` });
    // full detent
    await page.locator('.a-sheet .a-head button[aria-label], .a-sheet .a-head .a-grip, .a-sheet .a-head').first().tap().catch(() => {});
    await page.waitForTimeout(900);
    const full = await measure();
    console.log(`     full ${tag}: sheet ${full.sheet?.h?.toFixed(0)} px, track ${full.track?.top?.toFixed(0)}–${full.track?.bottom?.toFixed(0)}, content ${full.scrollH} / shown ${full.clientH}`);
    if (OUT) await page.screenshot({ path: `${OUT}/${w}x${h}-${lang}-full.png` });
    if (errs.length) { console.log('PAGE ERRORS', errs.slice(0, 2)); bad++; }
    await ctx.close();
  }
}
await browser.close();
process.exit(bad ? 1 : 0);
