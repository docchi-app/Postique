// Writes (or with --check, verifies) worker/ids.json: the ids of the templates shown on Home (not `hidden`), which is
// the list the counter accepts, and worker/first-seen.json: the day each id first shipped (from git history; an id already in the file keeps its day),
// which the daily ranking uses for its "new template" boost. worker.yml runs this before every deploy.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const out = new URL('../worker/ids.json', import.meta.url);
const seenOut = new URL('../worker/first-seen.json', import.meta.url);
const r = await build({
  entryPoints: [new URL('../src/templates/index.ts', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  define: { __NATIVE_BUILD__: 'false', __PQ_TEST__: 'false' },
  loader: { '.css': 'empty' },
  logLevel: 'error',
});
const mod = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const ids = mod.TEMPLATES.filter((t) => !t.hidden).map((t) => t.id).sort();
const text = JSON.stringify(ids, null, 2) + '\n';
const check = process.argv.includes('--check');
const seen = existsSync(seenOut) ? JSON.parse(readFileSync(seenOut, 'utf8')) : {};

/** The day the first commit that mentions this id in a template file was made (today if there is no history, e.g. not committed yet). */
function shipped(id) {
  try {
    const day = execFileSync('git', ['log', '-S' + `id: '${id}'`, '--format=%as', '--reverse', '--', 'src/templates'], { encoding: 'utf8' }).split('\n')[0];
    if (day) return day;
  } catch {
    // no git: fall through
  }
  return new Date().toISOString().slice(0, 10);
}

if (check) {
  const missing = ids.filter((id) => !seen[id]);
  if (readFileSync(out, 'utf8') !== text || missing.length) {
    console.error('worker/ids.json or worker/first-seen.json is out of date: run `node scripts/trending-ids.mjs` and redeploy the worker');
    process.exit(1);
  }
  console.log('worker/ids.json is up to date (' + ids.length + ' ids)');
} else {
  writeFileSync(out, text);
  writeFileSync(seenOut, JSON.stringify(Object.fromEntries(ids.map((id) => [id, seen[id] ?? shipped(id)])), null, 2) + '\n');
  console.log('wrote worker/ids.json and worker/first-seen.json (' + ids.length + ' ids)');
}
