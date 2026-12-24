/* node qa/design-engine/pages-shots.mjs <out folder>: each neutral design with 3 and 4 photos; above the pages it kept before pages.ts, below those it keeps now. Grey above: it did not fit. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { openShow } from './page.mjs';
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const { page, close } = await openShow();
try {
  for (const { name, note, url } of await page.evaluate(async () => (await import('/qa/design-engine/arrange-sets.ts')).shots())) {
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(name, note);
  }
} finally { await close(); }
