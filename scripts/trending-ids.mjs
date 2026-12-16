// Writes (or with --check, verifies) worker/ids.json: the ids of the templates shown on Home (not `hidden`), which is
// the list the counter accepts. Run it after adding or hiding a template, then deploy the worker (Actions > worker).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = new URL('../worker/ids.json', import.meta.url);
const r = await build({
  entryPoints: [new URL('../src/templates/index.ts', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  define: { __NATIVE_BUILD__: 'false', __PQ_TEST__: 'false' },
  logLevel: 'error',
});
const mod = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const ids = mod.TEMPLATES.filter((t) => !t.hidden).map((t) => t.id).sort();
const text = JSON.stringify(ids, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== text) {
    console.error('worker/ids.json is out of date: run `node scripts/trending-ids.mjs` and redeploy the worker');
    process.exit(1);
  }
  console.log('worker/ids.json is up to date (' + ids.length + ' ids)');
} else {
  writeFileSync(out, text);
  console.log('wrote worker/ids.json (' + ids.length + ' ids)');
}
