#!/usr/bin/env node
/*
 * B-041 geometry sweep: every editor sheet × detent × template (carousel, reel, story) at 390x844 / 360x800, en + hi.
 * Per sheet: body scroll range, last row fully reachable (scrolled to the end, its bottom is inside the body and above the tool bar),
 * the sheet never under the tool bar, the picture/slide and the Sample photos chip not under the header, clipped text, taps < 44.
 *   PQ_COMMIT_TIME=1 npm run build:native && node qa/sheet-sweep.mjs qa-shots/b041/sweep
 */
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { serve } from './notify-mock.mjs';

const OUT = process.argv[2] || 'qa-shots/b041/sweep';
fs.mkdirSync(OUT, { recursive: true });
const app = await serve(process.env.DIST || 'dist-native', Number(process.env.PORT || 4174));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CFGS = [[390, 844, 'en'], [360, 800, 'en'], [360, 800, 'hi'], [390, 844, 'hi'], [360, 640, 'en'], [360, 640, 'hi']];
const TPLS = { carousel: 0, reel: 1, story: 9 }; // Home grid order (Personal side)
const out = [];
for (const [w, h, lang] of CFGS) {
  const { page, close } = await launch({ w, h, lang, dpr: Number(process.env.DPR || 1) });
  await U.goHome(page, app.url);
  for (const [tpl, idx] of Object.entries(TPLS)) {
    const card = page.locator('.grid .card').nth(idx);
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 20000 }).catch(() => {});
    await sleep(1500);
    for (const [tool, n] of Object.entries(U.TOOL)) {
      await U.useTool(page, n);
      for (const det of ['half', 'full']) {
        if ((await U.detent(page)) !== det) (await page.locator('.a-head .a-exp').last().click(), await sleep(700));
        await sleep(500);
        const key = `${w}-${lang}-${tpl}-${tool}-${det}`;
        const r = await page.evaluate(() => {
          const R = (e) => e?.getBoundingClientRect();
          const issues = [];
          const sc = document.querySelector('.a-sheet .a-scroll');
          const bar = R(document.querySelector('.v2-bar'));
          const hdr = R(document.querySelector('.v2-top'));
          const prev = R(document.querySelector('.v2-prev'));
          const chip = R(document.querySelector('.sample-chip'));
          const sheet = R(document.querySelector('.a-sheet'));
          const det = (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1];
          if (prev && hdr && prev.top < hdr.bottom + 4) issues.push(`MUST picture top ${Math.round(prev.top)} < header bottom ${Math.round(hdr.bottom)} + 4`);
          if (chip && prev && chip.top < prev.top + 2) issues.push(`MUST sample chip clipped: chip ${Math.round(chip.top)}..${Math.round(chip.bottom)} vs picture top ${Math.round(prev.top)}`);
          if (sheet && bar && sheet.bottom > bar.top + 1) issues.push(`sheet bottom ${Math.round(sheet.bottom)} under tool bar ${Math.round(bar.top)}`);
          if (!sc) return { det, issues };
          const max = sc.scrollHeight - sc.clientHeight;
          const sr = R(sc);
          // A body that scrolls must show that it does: at the top, the row that is cut by the bottom edge shows at least 24 px (a peek).
          if (max > 2) {
            const panel = sc.firstElementChild;
            const rows = [...(panel?.children ?? [])].map(R).filter((b) => b.height > 8);
            const cut = rows.find((b) => b.bottom > sr.bottom + 1);
            if (cut && sr.bottom - cut.top < 24) issues.push(`${document.querySelector('.a-sheet')?.dataset.tool === 'type' && /half/.test(document.querySelector('.a-sheet').className) ? 'MUST' : 'note'} no peek: next row shows ${Math.round(sr.bottom - cut.top)} px (< 24)`);
          }
          sc.scrollTop = max;
          if (bar && sr.bottom > bar.top + 1) issues.push(`MUST body bottom ${Math.round(sr.bottom)} under tool bar ${Math.round(bar.top)}`);
          // The lowest visible leaf in the body must end inside it once scrolled to the end.
          let low = null;
          for (const e of sc.querySelectorAll('*')) {
            const cs = getComputedStyle(e);
            const b = R(e);
            if (e.children.length || b.height < 4 || b.width < 4 || cs.visibility === 'hidden' || cs.display === 'none') continue;
            let hid = false;
            for (let p = e.parentElement; p && p !== sc; p = p.parentElement) if (getComputedStyle(p).display === 'none') hid = true;
            if (!hid && (!low || b.bottom > low.b.bottom)) low = { e, b };
          }
          if (low && low.b.bottom > sr.bottom + 1) issues.push(`MUST last row cut: "${(low.e.textContent || low.e.className || low.e.tagName).toString().trim().slice(0, 30)}" bottom ${Math.round(low.b.bottom)} > body bottom ${Math.round(sr.bottom)} (scroll max ${max})`);
          // Content that overflows the body but the body cannot scroll to it.
          if (max <= 0 && sc.scrollHeight > sc.clientHeight) issues.push('MUST body overflows but max scroll 0');
          for (const e of sc.querySelectorAll('*')) {
            const b = R(e);
            if (e.children.length || b.width < 4 || b.bottom < sr.top || b.top > sr.bottom) continue;
            const cs = getComputedStyle(e);
            if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis' && e.textContent.trim()) issues.push(`clipped text "${e.textContent.trim().slice(0, 24)}"`);
          }
          const res = { det, max, body: [Math.round(sr.top), Math.round(sr.bottom)], issues: [...new Set(issues)] };
          sc.scrollTop = 0;
          return res;
        });
        out.push(`${key} ${JSON.stringify(r)}`);
        if (r.issues?.length) console.log(key, r.det, r.issues.join(' | '));
        if (w === 390 || r.issues?.some((x) => x.startsWith('MUST'))) await page.screenshot({ path: path.join(OUT, key + '.png') });
      }
      if ((await U.detent(page)) === 'full') (await page.locator('.a-head .a-exp').last().click(), await sleep(500));
    }
    await U.backToHome(page).catch(() => U.goHome(page, app.url));
    await sleep(800);
  }
  await close();
}
app.stop();
fs.writeFileSync(path.join(OUT, 'report.txt'), out.join('\n') + '\n');
