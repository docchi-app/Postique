/**
 * S2 guard for "new designs" notifications: a template id that was on Home and is gone (removed or renamed) would count as unseen on installs that
 * remember the old id, or lose its seen mark; a renamed id would announce a "new" design that people have already seen.
 * qa/notify-known-ids.json lists every id Home has shipped (`ids`) and, for each id that left Home, why (`notes`: "removed" or "renamed to <id>").
 *   - a known id that is no longer on Home without an entry in `notes` fails (add the note, with the reason);
 *   - a note for an id that is on Home again fails (delete the note);
 *   - a note that names a rename target must point at an id on Home;
 *   - an id on Home that is not in `ids` fails (add it, so a later removal is noticed).
 *   node qa/notify-ids.mjs
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = mkdtempSync(join(tmpdir(), 'pq-ids-'));
const file = join(dir, 'check.mjs');
await build({
  stdin: { contents: "export { SPLIT } from './src/ui/homeSplit';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: file,
  logLevel: 'error',
  define: { __APP_BUILD__: '"t"', __NATIVE_BUILD__: 'false', __NATIVE_API__: '2', __COMMIT_TIME__: '0', __PQ_TEST__: 'false' },
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.css': 'empty' },
});
const { SPLIT } = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true, force: true });

const now = new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id));
const known = JSON.parse(readFileSync('qa/notify-known-ids.json', 'utf8'));
const ids = new Set(known.ids);
const notes = known.notes ?? {};
let bad = 0;
const fail = (m) => (console.log('FAIL', m), bad++);

for (const id of ids) {
  if (!now.has(id) && !(typeof notes[id] === 'string' && notes[id].trim())) {
    fail(`${id}: was on Home and is gone, with no entry in qa/notify-known-ids.json "notes" (say "removed" or "renamed to <id>")`);
  }
}
for (const [id, why] of Object.entries(notes)) {
  if (now.has(id)) fail(`${id}: has a note ("${why}") but is on Home again; delete the note`);
  if (!ids.has(id)) fail(`${id}: has a note but is not in "ids"`);
  const to = /^renamed to (\S+)$/.exec(String(why));
  if (to && !now.has(to[1])) fail(`${id}: "${why}" but ${to[1]} is not on Home`);
}
for (const id of now) if (!ids.has(id)) fail(`${id}: on Home but not in qa/notify-known-ids.json "ids" (add it)`);

// The list only grows: an id may not be dropped from "ids" (or its note erased) to hide a removal. Compared with origin/main when it is there.
try {
  const { execFileSync } = await import('node:child_process');
  const base = JSON.parse(execFileSync('git', ['show', 'origin/main:qa/notify-known-ids.json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  for (const id of base.ids ?? []) if (!ids.has(id)) fail(`${id}: is in "ids" on main and was dropped from the list (keep it; add a note if it left Home)`);
  for (const id of Object.keys(base.notes ?? {})) if (!(id in notes)) fail(`${id}: its note on main was deleted`);
} catch {
  /* no origin/main, or the file is not on main yet */
}

console.log(`${now.size} ids on Home, ${ids.size} known, ${Object.keys(notes).length} noted`);
console.log(bad ? `${bad} problem(s)` : 'ids ok');
process.exit(bad ? 1 : 0);
