#!/usr/bin/env node
/*
 * Fails when a photo of a strip, contact sheet or grid has left its place on the paper: node qa/design-engine/paper.mjs [files…]
 * People photos at 8 different places in the design, as it opens and with each middle slide taken out. No file: the designs the app ships.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { FILES } from './files.mjs';
import { openShow } from './page.mjs';
const given = process.argv.slice(2);
const { page, close } = await openShow();
let bad = 0;
try {
  for (const f of given.length ? given : FILES.filter((f) => f.includes('/templates/'))) {
    const { looked, out } = await page.evaluate((d) => window.api.paper(d, 8, true), JSON.parse(readFileSync(f, 'utf8')));
    bad += out.length;
    console.log(`${out.length ? 'FAIL' : 'ok  '} ${basename(f, '.json')}: ${looked} photos on paper looked at, ${out.length} out of place`);
    for (const l of out.slice(0, 6)) console.log('     ' + l);
  }
} finally {
  await close();
}
process.exit(bad ? 1 : 0);
