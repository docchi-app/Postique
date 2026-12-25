/* node qa/design-engine/fit-shots.mjs <out folder> [part of a design's id]: 3.jpg and 4.jpg, every neutral design with that many photos of people. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { finderFiles, openShow } from './page.mjs';
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const { page, close } = await openShow();
try {
  await finderFiles(page);
  for (const set of ['people', 'day']) for (const m of set === 'people' ? [3, 4, 5, 8] : [3, 4, 5]) {
    const { url, notes } = await page.evaluate(async ([m, set, only]) => (await import('/qa/design-engine/fit-shots.ts')).sheet(m, set, only), [m, set, process.argv[3] ?? '']);
    writeFileSync(`${out}/${set}-${m}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(notes.join('\n'));
  }
} finally { await close(); }
