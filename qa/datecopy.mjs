#!/usr/bin/env node
/*
 * Copy that follows the date (src/templates/datecopy.ts): with the harness clock at 15 Dec 2026, 2 Jan 2027 and 20 Jan 2027, no template
 * on Home says "2026", "december" / "DEC 2026" (unless that is the pinned month) or "SUMMER", in English or in Hinglish.
 * The puzzle reads HELLO 2027, HELLO 2027, "the feed, refreshed"; the birthday shows the pinned date.
 * w0-wrapped is a recap OF 2026 ("Year wrapped") and is allowed to say so; the others it reports are listed as residuals.
 *
 *   node qa/datecopy.mjs            (needs `npm run dev` on :5173, or URL=...)
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
const LISTED = ['flashcut', 'dumpgrid', 'dump', 'birthday', 'puzzle', 'cover', 'split', 'monthrecap'];
const ALLOWED = new Set(['w0-wrapped']); // a recap of 2026
const days = [
  ['2026-12-15T06:30:00Z', 'DECEMBER', 'HELLO 2027', '15.12.2026'],
  ['2027-01-02T06:30:00Z', 'JANUARY', 'HELLO 2027', '02.01.2027'],
  ['2027-01-20T06:30:00Z', 'JANUARY', 'the feed, refreshed', '20.01.2027'],
];
let fail = 0;
const ok = (c, m) => {
  console.log((c ? 'PASS ' : 'FAIL ') + m);
  if (!c) fail++;
};
for (const [iso, month, puzzle, dmy] of days) {
  const today = await page.evaluate((i) => window.qa.setNow(i), iso);
  const ids = await page.evaluate(() => window.qa.homeIds());
  const all = await page.evaluate(() => window.qa.defaultCopy());
  const home = all.filter((t) => ids.includes(t.id));
  const bad = [];
  for (const t of home) {
    if (ALLOWED.has(t.id)) continue;
    for (const set of ['en', 'hinglish'])
      for (const w of [...t[set], ...t.looks]) {
        const s = String(w);
        // The pinned date itself (its year, month, "15.12.2026", "DEC 2026") is current, not stale.
        const m3 = today.monthShort;
        if (s === String(today.year) || s === today.dmy || s === `VOL. 03 — ${m3} ${today.year}` || s.toUpperCase() === today.monthName) continue;
        const pinnedMonth = new RegExp(month.slice(0, 3), 'i');
        if (/2026|summer/i.test(s)) bad.push(`${t.id}/${set}: ${s}`);
        else if (/december|dec\b/i.test(s) && !(today.month === 12 && pinnedMonth.test(s))) bad.push(`${t.id}/${set}: ${s}`);
      }
  }
  // 2026 is the pinned year on 15 Dec: only the listed templates must be free of it; the rest are reported as residuals.
  const listed = bad.filter((b) => LISTED.includes(b.split('/')[0]));
  const rest = [...new Set(bad.filter((b) => !LISTED.includes(b.split('/')[0])).map((b) => b.split('/')[0]))];
  ok(listed.length === 0, `${iso.slice(0, 10)} listed templates free of stale words ${listed.join(' | ')}`);
  if (rest.length) console.log(`  residual on Home (not in this batch): ${rest.join(', ')}`);
  for (const set of ['en', 'hinglish']) {
    const p = all.find((t) => t.id === 'puzzle')[set][0];
    ok(set === 'en' || puzzle.startsWith('HELLO') ? p === puzzle : !/hello|20\d\d/i.test(p), `${iso.slice(0, 10)} puzzle ${set}: "${p}" (want ${puzzle})`);
    const b = all.find((t) => t.id === 'birthday')[set][3];
    ok(b === dmy, `${iso.slice(0, 10)} birthday date ${set}: ${b}`);
    const m = all.find((t) => t.id === 'monthrecap')[set];
    ok(m[0] === month && m[1] === String(today.year), `${iso.slice(0, 10)} monthrecap ${set}: ${m[0]} ${m[1]}`);
  }
  const cov = all.find((t) => t.id === 'cover').en[3];
  ok(cov === `VOL. 03 — ${month.slice(0, 3)} ${today.year}`, `${iso.slice(0, 10)} cover: ${cov}`);
  const sp = all.find((t) => t.id === 'split').en;
  ok(sp[1] === 'now', `split bottom: ${sp[1]}`);
}
// One draft never flips under the editor: the snapshot only moves with setNow (as the app moves it, when a draft opens).
ok(errors.length === 0, `0 page errors ${errors.join('|')}`);
await browser.close();
process.exit(fail ? 1 : 0);
