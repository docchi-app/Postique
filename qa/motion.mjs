#!/usr/bin/env node
/*
 * M1 motion gate: every ported doc job at both formats and the three levels. Per run: pose(0) == the still (settle), the loop's last frame == pose(0) (first = last),
 * the motion frames differ from the still (it moves), the clip is ≤ 24 s and matches M1.2. Prints a JSON line per case; exit 1 on a failure.
 *   URL=http://localhost:5198 node qa/motion.mjs   (a vite server of this repo; default starts one)    SHOTS=<dir> writes sample frames
 */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';
const { url, close } = await serve(5197);
const { browser, page, errors } = await openPage();
await page.goto(url + '/qa/motion.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
const SETS = [
  ['cr-offer', 'status916', 'cr-offer'],
  ['cr-prices', 'status916', 'cr-prices-status916'],
  ['cr-newin', 'status916', 'cr-newin-status916'],
  ['cr-restock', 'status916', 'cr-restock'],
  ['cr-offer', 'feed45', 'cr-offer-feed45'],
  ['cr-prices', 'feed45', 'cr-prices'],
  ['cr-newin', 'feed45', 'cr-newin'],
  ['cr-restock', 'feed45', 'cr-restock-feed45'],
];
const TIMES = [0.2, 1.0, 1.4, 2.2, 3.0];
let bad = 0;
for (const [job, fmt, tpl] of SETS)
  for (const n of [1, 3])
    for (const level of ['calm', 'lively', 'bold']) {
      const r = await page.evaluate(([j, t]) => window.qa.check(j, t), [{ job, fmt, tpl, n, level, kit: 'k1' }, TIMES]).catch((e) => ({ err: String(e).slice(0, 160) }));
      const why = [];
      if (r.err) why.push(r.err);
      else {
        if (r.h0 !== r.stillH) why.push('pose(0) != still');
        if (r.hEnd !== r.h0) why.push('last frame != first');
        if (!r.mids.some((h) => h !== r.stillH)) why.push('nothing moves');
        if (!r.secsOk) why.push('length ' + r.secs);
        if (r.frames > 1 && fmt === 'feed45') why.push('feed45 stitched');
        if (process.env.SHOTS) r.shots.forEach((s, i) => fs.mkdirSync(process.env.SHOTS, { recursive: true }) || fs.writeFileSync(path.join(process.env.SHOTS, `${tpl}-${n}-${level}-${i}.jpg`), Buffer.from(s.split(',')[1], 'base64')));
      }
      if (!r.err) {
        const sc = await page.evaluate((j) => window.qa.scan(j), { job, fmt, tpl, n, level, kit: 'k1' });
        if (sc.minRatio !== null && sc.minRatio < 0.35) why.push(`empty frame in a cut: ${sc.minRatio.toFixed(2)} at ${sc.minAt.toFixed(2)}s`);
        if (sc.blackMax > sc.blackBase) why.push(`black canvas edge: ${sc.blackMax} px`);
      }
      if (why.length) bad++;
      console.log(JSON.stringify({ tpl, n, level, frames: r.frames, secs: r.secs, ok: !why.length, why }));
    }
if (errors.length) (bad++, console.log('page errors', errors.slice(0, 3)));
await browser.close();
await close();
process.exit(bad ? 1 : 0);
