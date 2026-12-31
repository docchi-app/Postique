/*
 * Makes the ready-made picture of every template's card on Home: src/posters/<id>.webp.
 *   node scripts/posters.mjs            all of them (and pictures of templates no longer on Home are removed)
 *   node scripts/posters.mjs id1 id2    only these
 * Run it when a template is switched on or its card's picture changes, look at the pictures, commit them. qa/posters.mjs checks them.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { DIR, MAX_ALL, MAX_BYTES, startRenderer } from './posters-lib.mjs';

const asked = process.argv.slice(2);
const r = await startRenderer();
try {
  const unknown = asked.filter((id) => !r.ids.includes(id));
  if (unknown.length) throw new Error('not on Home: ' + unknown.join(', '));
  mkdirSync(DIR, { recursive: true });
  // What each picture says: the card uses it only while it says the same.
  const list = DIR + 'words.json';
  const said = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {};
  for (const id of asked.length ? asked : r.ids) {
    const { data, words, days } = await r.render(id);
    writeFileSync(DIR + id + '.webp', data);
    said[id] = words;
    console.log(id, data.length, data.length > MAX_BYTES ? 'OVER' : '', days < 366 ? `its words hold ${days} of the next 366 days` : '');
  }
  writeFileSync(list, JSON.stringify(Object.fromEntries(Object.entries(said).filter(([id]) => r.ids.includes(id)).sort()), null, 1) + '\n');
  if (!asked.length) for (const f of readdirSync(DIR)) if (f.endsWith('.webp') && !r.ids.includes(f.slice(0, -5))) rmSync(DIR + f);
  const all = r.ids.reduce((n, id) => n + (existsSync(DIR + id + '.webp') ? statSync(DIR + id + '.webp').size : 0), 0);
  console.log(`${r.ids.length} templates on Home, ${Math.round(all / 1000)} KB in all`, all > MAX_ALL ? 'OVER' : '');
  if (r.errors.length) console.log('page errors:', r.errors.length, r.errors[0]);
} finally {
  await r.close();
}
