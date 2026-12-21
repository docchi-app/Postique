#!/usr/bin/env node
/* R1 fix-3 contact sheets from the real engine: OUT=<dir>. r1f3-app-{feed45,status916}-{layouts,frames}.png */
import fs from 'node:fs';
import path from 'node:path';
import { serve, openPage } from './creator-lib.mjs';
const OUT = path.resolve(process.env.OUT || 'qa/out-r1f3');
fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(5196);
const { browser, page } = await openPage();
await page.goto(srv.url + '/qa/r1f3-layouts.html');
await page.waitForFunction(() => window.r1f3, null, { timeout: 60000 });
for (const fmt of ['feed45', 'status916'])
  for (const mode of ['layouts', 'frames']) {
    const b = await page.evaluate(([f, m]) => window.r1f3.sheet(f, m, m === "frames" ? 220 : 300), [fmt, mode]);
    fs.writeFileSync(path.join(OUT, `r1f3-app-${fmt}-${mode}.png`), Buffer.from(b, 'base64'));
    console.log('wrote', fmt, mode);
  }
// Offer (O1): the ticket with the layout table, every layout per count and the default across the Offer's 8 frames, on Post, Status and Reel
for (const fmt of ['feed45', 'status916', 'reel916'])
  for (const mode of ['layouts', 'frames']) {
    const b = await page.evaluate(([f, m]) => window.r1f3.sheet(f, m, m === 'frames' ? 220 : 300, true), [fmt, mode]);
    fs.writeFileSync(path.join(OUT, `r1f3-offer-${fmt}-${mode}.png`), Buffer.from(b, 'base64'));
    console.log('wrote offer', fmt, mode);
  }
await browser.close();
await srv.close();
