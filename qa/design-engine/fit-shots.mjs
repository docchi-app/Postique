/* node qa/design-engine/fit-shots.mjs <out folder>: 3.jpg and 4.jpg, every neutral design with that many photos of people. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { finderFiles, openShow } from './page.mjs';
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const { page, close } = await openShow();
try {
  await finderFiles(page);
  for (const m of [3, 4]) {
    const { url, notes } = await page.evaluate(async (m) => (await import('/qa/design-engine/fit-shots.ts')).sheet(m), m);
    writeFileSync(`${out}/${m}-photos.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(notes.join('\n'));
  }
} finally { await close(); }
