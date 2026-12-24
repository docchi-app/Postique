/* Every design file: the examples in designs/, the technique samples in parts/ (never compared as designs) and the ones the app ships. ideas.json is not a design (review-page.mjs). */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const FILES = ['./designs/', './parts/', '../../src/templates/designs/'].flatMap((d) => {
  const dir = fileURLToPath(new URL(d, import.meta.url));
  return readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'ideas.json').map((f) => dir + f);
});
