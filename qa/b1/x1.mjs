// X1 sweep (owner D-070): every Creator editor sheet control sits properly at 360x640 + 390x844, keyboard up/down, every detent, EN + HI.
//   node qa/b1/x1.mjs [OUT]   (vite dev server on :5173, one QA suite at a time)
import '../shell-on.mjs';
import fs from 'node:fs';
import { launch, openCreator } from './open.mjs';
const OUT = process.argv[2] || 'qa-shots/b1';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VPS = [[360, 640], [360, 800], [390, 844]];
const JOBS = [['cr-newin', 'feed45'], ['cr-newin', 'status916'], ['cr-restock', 'status916'], ['cr-restock', 'feed45'], ['cr-offer', 'status916'], ['cr-prices', 'feed45']];
const HIKIT = { name: 'मेहर स्टूडियो', lang: 'hi', kind: 'beauty', signature: 'cameo' };
const b = await launch();
const report = [];
const geom = () => {
  const R = (e) => e?.getBoundingClientRect();
  const iss = [];
  const sheet = document.querySelector('.a-sheet');
  const bar = R(document.querySelector('.v2-bar'));
  const sc = sheet?.querySelector(':scope > .a-scroll');
  const vv = window.visualViewport?.height ?? innerHeight;
  const S = R(sheet);
  if (!S) return { iss: ['no sheet'] };
  if (bar && S.bottom > bar.top + 1) iss.push(`sheet under tool bar (${Math.round(S.bottom)} > ${Math.round(bar.top)})`);
  const prev = R(document.querySelector('.v2-prev'));
  const hdr = R(document.querySelector('.v2-top'));
  if (prev && hdr && prev.top < hdr.bottom + 4) iss.push('picture under header');
  if (prev && prev.bottom > S.top + 1 && !/kb/.test(document.querySelector('.editor')?.className)) iss.push(`picture ${Math.round(prev.bottom)} runs under sheet ${Math.round(S.top)}`);
  if (sc) {
    const sr = R(sc);
    const max = sc.scrollHeight - sc.clientHeight;
    // every button/input in the sheet: >= 44 tall (swatches/chips) and inside the viewport width with a margin
    for (const e of sc.querySelectorAll('button, input, textarea, [role=tab]')) {
      const q = R(e);
      if (!q.width || getComputedStyle(e).visibility === 'hidden' || e.closest('[inert]') || getComputedStyle(e).display === 'none') continue;
      const ext = getComputedStyle(e, '::after').content !== 'none' && q.height >= 39.5; // a 40 px pill with a 44 px hit area (::after)
      if (q.height < 43.5 && !ext && !e.closest('.words.solo') && !e.matches('.slot-soft')) iss.push(`target ${Math.round(q.width)}x${Math.round(q.height)} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 14)}"`);
      const inScroller = e.closest('.hrow.lk-row, .hrow.subs, .pstrip, .hrow');
      if (!inScroller && (q.left < 15 || q.right > innerWidth - 15)) iss.push(`margin ${Math.round(q.left)}..${Math.round(q.right)} "${(e.textContent || '').trim().slice(0, 12)}"`);
    }
    sc.scrollTop = max;
    // lowest leaf must end inside the body once scrolled to the end
    let low = 0;
    for (const e of sc.querySelectorAll('*')) {
      if (e.children.length || e.closest('[inert]')) continue;
      const q = R(e);
      if (q.height < 4 || q.width < 4 || getComputedStyle(e).visibility === 'hidden') continue;
      let hid = false;
      for (let p = e; p && p !== sc; p = p.parentElement) if (getComputedStyle(p).display === 'none') hid = true;
      if (!hid) low = Math.max(low, q.bottom);
    }
    if (low > sr.bottom + 1) iss.push(`last row cut: ${Math.round(low)} > body ${Math.round(sr.bottom)}`);
    sc.scrollTop = 0;
    // text clipped horizontally
    for (const e of sc.querySelectorAll('*')) if (!e.children.length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis' && e.textContent.trim() && !e.closest('.hrow')) iss.push(`clipped "${e.textContent.trim().slice(0, 20)}"`);
    if (S.bottom > vv + 1) iss.push(`sheet below viewport ${Math.round(S.bottom)} > ${vv}`);
  }
  const cls = sheet.className;
  // Design DA M2: Look at full shows ALL four rows, none under the tab bar (no scrolling needed). S3: at half there is no empty band under the strip.
  if (sheet.dataset.tool === 'look' && sc) {
    const look = sc.querySelector('.cr-look');
    if (/full/.test(cls) && look && bar) {
      const rows = [...look.querySelectorAll('.lk-row')];
      // fix-2 S3-3: the Motion row (5th) sits below the four of M2 and is reached by scrolling (at most 100 px of it); the four still fit without scrolling
      const low = Math.max(...rows.slice(0, 4).map((e) => R(e).bottom));
      if (rows.length < 5) iss.push(`full Look has ${rows.length} rows`);
      if (sc.scrollHeight - sc.clientHeight > 100) iss.push(`full Look scrolls ${sc.scrollHeight - sc.clientHeight} px (Motion row out of easy reach)`);
      if (low > bar.top - 4) iss.push(`full Look: Colours row bottom ${Math.round(low)} under tab bar ${Math.round(bar.top)}`);
      const frameRow = R(rows[2]);
      if (frameRow.bottom > bar.top - 4) iss.push('full Look: Frame row under the tab bar');
    }
    if (/half/.test(cls) && bar) {
      const btns = [...sc.querySelectorAll('button')].filter((e) => R(e).width && !e.closest('[inert]'));
      const low = Math.max(...btns.map((e) => R(e).bottom));
      if (bar.top - low > 40) iss.push(`half Look: ${Math.round(bar.top - low)} px empty band under the strip`);
    }
  }
  return { iss: [...new Set(iss)], det: /full/.test(cls) ? 'full' : 'half', sheetH: Math.round(S.height) };
};
for (const [w, h] of VPS) for (const lang of ['en', 'hi']) for (const [job, fmt] of JOBS) {
  const { ctx, page } = await openCreator(b, { w, h, lang, job, fmt, kit: lang === 'hi' ? HIKIT : undefined });
  await page.locator('.dc-open').first().tap();
  await page.waitForSelector('.editor.v2 .a-sheet, .editor.v2 .v2-bar', { timeout: 10000 });
  await sleep(1200);
  const tag = `${w}x${h}-${lang}-${job}-${fmt}`;
  const tools = await page.locator('.v2-tool').count();
  for (let t = 0; t < tools; t++) {
    if (t > 0) await page.locator('.v2-tool').nth(t).tap();
    await sleep(700);
    for (const want of ['half', 'full']) {
      const cur = await page.evaluate(() => (/full/.test(document.querySelector('.a-sheet')?.className ?? '') ? 'full' : 'half'));
      if (cur !== want) {
        const tg = page.locator('.a-head .a-exp:not(.a-q)').first();
        if (!(await tg.count())) { report.push({ name: `${tag}-t${t}-${want}`, iss: ['no detent toggle'] }); continue; }
        await tg.tap({ timeout: 5000 }).catch(() => report.push({ name: `${tag}-t${t}-${want}`, iss: ['detent toggle not tappable'] })); await sleep(800);
      }
      // Look at half: visit every sub-tab
      const subs = want === 'half' && t === 2 ? await page.locator('.a-sheet > .a-scroll .hrow.subs .chip').count() : 1;
      for (let s = 0; s < subs; s++) {
        if (subs > 1) { await page.locator('.a-sheet > .a-scroll .hrow.subs .chip').nth(s).tap(); await sleep(400); }
        const g = await page.evaluate(geom);
        const name = `${tag}-t${t}-${want}${subs > 1 ? '-s' + s : ''}`;
        report.push({ name, ...g });
        await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 70 });
      }
    }
  }
  // keyboard up: Words, first field
  await page.locator('.v2-tool').nth(1).tap();
  await sleep(600);
  const inp = page.locator('.a-sheet .field input, .a-sheet .field textarea').first();
  if (await inp.count()) {
    await inp.tap();
    await inp.fill(lang === 'hi' ? 'राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर' : 'Eggless Dark Chocolate Truffle Cake');
    await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
    await sleep(900);
    const k = await page.evaluate(() => {
      const R = (e) => e?.getBoundingClientRect();
      const iss = [];
      const vv = innerHeight;
      const inp = document.querySelector('.words.solo .field.cur input, .words.solo .field.cur textarea');
      const q = R(inp);
      if (!q) iss.push('no input in kb mode');
      else if (q.bottom > vv + 1 || q.top < 0) iss.push(`input off screen ${Math.round(q.top)}..${Math.round(q.bottom)} / ${vv}`);
      const m = R(document.querySelector('.wmeter'));
      if (m && (m.bottom > vv + 1 || m.right > innerWidth)) iss.push(`meter off screen ${Math.round(m.bottom)} / ${vv}`);
      const stEl = document.querySelector('.wstat'); const st = R(stEl);
      if (m && stEl) { const rg = document.createRange(); rg.selectNodeContents(stEl); const tr = rg.getBoundingClientRect(); if (m.left < tr.right && !(m.bottom <= tr.top || m.top >= tr.bottom)) iss.push('meter overlaps status text'); }
      const card = R(document.querySelector('.v2-prev'));
      if (card && card.height < 60) iss.push(`card ${Math.round(card.height)} px high`);
      return { iss, meter: document.querySelector('.wmeter')?.textContent ?? null, card: card && Math.round(card.height) };
    });
    report.push({ name: `${tag}-kb`, ...k });
    await page.screenshot({ path: `${OUT}/${tag}-kb.jpg`, type: 'jpeg', quality: 70 });
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${OUT}/x1.json`, JSON.stringify(report, null, 1));
const bad = report.filter((r) => r.iss?.length);
console.log(`${report.length} states, ${bad.length} with findings`);
for (const r of bad) console.log(r.name, '→', r.iss.join(' | '));
