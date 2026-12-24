#!/usr/bin/env node
/* node qa/design-engine/arrange-sets.mjs <out folder outside the repo>: cut faces / faces on a join / word rooms on a face, before -> after, summed over all live designs; and before-after.jpg. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openShow } from './page.mjs';
const { page, close } = await openShow();
try {
  const run = (what, arg) => page.evaluate(async ([w, a]) => (await import('/qa/design-engine/arrange-sets.ts'))[w](a), [what, arg]);
  writeFileSync(join(process.argv[2], 'before-after.jpg'), Buffer.from((await run('sheet', ['d-hold-my-hand', 'd-two-cities', 'd-new-keys'])).split(',')[1], 'base64'));
  for (const l of await run('table')) console.log(l);
} finally {
  await close();
}
