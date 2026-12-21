#!/usr/bin/env node
/* Factory F6 evidence runner: `OUT=dir node qa/f6-sheet.mjs [sheets|day1|perf]` (default all). Local vite; images go to OUT. */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';
const OUT = path.resolve(process.env.OUT || 'f6-out');
fs.mkdirSync(OUT, { recursive: true });
const mode = process.argv[2] || 'all';
const srv = await serve(5199);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/f6-sheet.html');
await page.waitForFunction(() => window.sheet, null, { timeout: 90000 });
const report = { lint: [], day1: [], perf: null };
if (mode === 'all' || mode === 'sheets') {
  const jobs = { 'cr-love': ['cr-love-feed45', 'cr-love-status916'], 'cr-ba': ['cr-ba-feed45', 'cr-ba-reel916'], 'cr-reel': ['cr-reel-reel916', 'cr-reel-status916'], 'cr-fest': ['cr-fest-feed45', 'cr-fest-status916'] };
  for (const [job, docs] of Object.entries(jobs))
    for (const kit of ['k1', 'k2', 'k3']) {
      const reqs = docs.flatMap((d) => (d.includes('reel916') ? [{ doc: d, kit, items: 3 }] : [{ doc: d, kit, items: 1 }, { doc: d, kit, items: 3 }]));
      const r = await page.evaluate(([t, q]) => window.sheet(t, q), [`${job} · ${kit}${kit === 'k3' ? ' (Hindi)' : ''} · UGLY photo set`, reqs]);
      fs.writeFileSync(path.join(OUT, `${job}-${kit}.jpg`), Buffer.from(r.b64, 'base64'));
      r.lint.forEach((l) => report.lint.push(l));
      console.log(job, kit, 'lint', r.lint.length);
    }
  const pg = await page.evaluate(() => window.profileGrid(['cr-love-feed45', 'cr-ba-feed45', 'cr-fest-feed45']));
  fs.writeFileSync(path.join(OUT, 'profile-grid.jpg'), Buffer.from(pg.b64, 'base64'));
  report.profile = pg.lint;
}
if (mode === 'all' || mode === 'day1') report.day1 = await page.evaluate(() => window.day1());
if (mode === 'all' || mode === 'perf') {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  report.perf = await page.evaluate(() => window.perf(30));
}
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ ...report, errors }, null, 1));
console.log(JSON.stringify(report, null, 1).slice(0, 6000), errors.slice(0, 5));
await browser.close();
await srv.close();
