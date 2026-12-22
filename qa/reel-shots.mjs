#!/usr/bin/env node
/* Product reel (cr-reel) frame strips from the real clip painter: OUT=<dir> (default qa/out-reel). One JPEG per kit × format × frame × n items. */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';
const OUT = path.resolve(process.env.OUT || 'qa/out-reel');
fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(5199);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/motion.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
const FRAMES = (process.env.FRAMES || 'bleed,print,cameo,stack,scallop').split(',');
const KITS = (process.env.KITS || 'k1,k2,k3').split(',');
for (const [fmt, tpl] of [['reel916', 'cr-reel'], ['status916', 'cr-reel-status916']])
  for (const kit of KITS)
    for (const n of [1, 3])
      for (const frame of FRAMES) {
        if (n === 3 && frame !== 'bleed' && frame !== 'print') continue;
        const r = await page.evaluate(([j]) => window.qa.strip(j, j.n === 1 ? [0.1, 0.5, 1.0, 1.6, 2.4, 3.2, 7.5] : [0.1, 0.6, 1.2, 2.0, 3.0, 4.0, 5.0, 7.5]), [{ job: 'cr-reel', fmt, tpl, n, level: 'lively', kit, frame, several: n > 1 }]);
        const f = path.join(OUT, `${fmt}-${kit}-${frame}-n${n}.jpg`);
        fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
        console.log(f, r.seconds);
      }
console.log('errors', errors);
await browser.close();
await srv.close();
