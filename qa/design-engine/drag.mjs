#!/usr/bin/env node
/*
 * The person's drag wins and stays: node qa/design-engine/drag.mjs [files…]
 * Each photo of each design is placed where it is shown, then slides are added and removed and faces forgotten. Print and photo must not move,
 * except back inside their own slide when they would cover a new neighbour's words (counted as "pulled back"), or
 * made smaller there with the same picture in it, when it is too wide to clear the words on both sides (counted as "made smaller"),
 * or cut at the edge of its slide when no size is clear (counted as "cut at the join").
 * Also, with nothing dragged: no print over a neighbour's more than drawn, and an added slide has a photo spot.
 * Each such case is printed; its print must have its full size and place again after undo and with the slides back in their first order.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { FILES } from './files.mjs';
import { openShow } from './page.mjs';

const args = process.argv.slice(2);
const given = args.filter((a) => !a.startsWith('--'));
const files = given.length ? given : FILES.filter((f) => f.includes('/templates/'));
const { page, close } = await openShow();
// --forget: the print's place is not kept with the drag, so this must fail.
await page.evaluate((f) => (window.forget = f), args.includes('--forget'));
let bad = 0;
for (const f of files) {
  const r = await page.evaluate((d) => window.api.drags(d), JSON.parse(readFileSync(f, 'utf8')));
  bad += r.bad.length;
  console.log(`${basename(f, '.json')}: ${r.dragged} photos dragged, ${r.moved} prints had been moved for a face, ${r.checks} checks, ${r.pulled} pulled back, ${r.smaller} made smaller, ${r.trimmed} cut at the join, ${r.bad.length} faults`);
  if (r.cases.length) console.log(`   made smaller or cut, each case (${r.back} checks that undo and the first order give the size back):`);
  r.cases.forEach((c) => console.log(`     ${basename(f, '.json')}: ${c}`));
  r.bad.slice(0, 20).forEach((b) => console.log('   ' + b));
}
await close();
process.exit(bad ? 1 : 0);
