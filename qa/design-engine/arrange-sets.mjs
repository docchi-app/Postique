#!/usr/bin/env node
/* node qa/design-engine/arrange-sets.mjs <out folder outside the repo>: ten photo sets in all live designs, cut faces / faces on a join / words' rooms on a face, before -> after; and before-after.jpg. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openShow } from './page.mjs';
const PARTS = [['1', '3', '8', '20'], ['dark', 'group', 'wide'], ['upright', 'screenshots', 'same moment']];
const run = async (what, arg) => {
  const { page, close } = await openShow();
  try {
    return await page.evaluate(async ([w, a]) => (await import('/qa/design-engine/arrange-sets.ts'))[w](a), [what, arg]);
  } finally {
    await close();
  }
};
const lines = await Promise.all(PARTS.map((p) => run('table', p)));
for (const l of lines.flat()) console.log(l);
writeFileSync(join(process.argv[2], 'before-after.jpg'), Buffer.from((await run('sheet', ['d-hold-my-hand', 'd-two-cities', 'd-new-keys'])).split(',')[1], 'base64'));
