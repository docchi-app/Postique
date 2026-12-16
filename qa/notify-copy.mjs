/**
 * AC14: the notification words fit (titles <= 40, bodies <= 70, counted by [...s].length), for every template on Home, with every wording,
 * the worst-case photo count (22) and "1 photo" and "ready" variants; and every template on Home has a decision in NOTIF_NAME.
 *   node qa/notify-copy.mjs
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = mkdtempSync(join(tmpdir(), 'pq-copy-'));
const file = join(dir, 'check.mjs');
// homeSplit pulls in every template; bundle it for node (templates only declare data and draw functions, nothing runs at import).
await build({
  stdin: {
    contents: "export { SPLIT, NOTIF_NAME, homeNameOf } from './src/ui/homeSplit'; export * from './src/notify/copy';",
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: file,
  logLevel: 'error',
  define: { __APP_BUILD__: '"t"', __NATIVE_BUILD__: 'false', __NATIVE_API__: '2', __COMMIT_TIME__: '0', __PQ_TEST__: 'false' },
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.css': 'empty' },
});
const M = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true, force: true });

const len = (s) => [...s].length;
let bad = 0;
const ids = [...new Set([...M.SPLIT.personal, ...M.SPLIT.creator].map((c) => c.t.id))];
const fail = (m) => (console.log('FAIL', m), bad++);

for (const id of ids) {
  const v = M.NOTIF_NAME[id];
  if (typeof v !== 'string' || !v.trim()) fail(`${id}: no notifName decision in NOTIF_NAME (src/ui/homeSplit.ts)`);
}
for (const id of Object.keys(M.NOTIF_NAME)) if (!ids.includes(id)) fail(`${id}: in NOTIF_NAME but not on Home`);

const names = [...new Set(ids.map((id) => M.NOTIF_NAME[id]).filter(Boolean))];
let worstT = ['', 0];
let worstB = ['', 0];
const check = (c, what) => {
  if (len(c.title) > M.MAX_TITLE) fail(`title ${len(c.title)} > ${M.MAX_TITLE}: ${what}: ${c.title}`);
  if (len(c.body) > M.MAX_BODY) fail(`body ${len(c.body)} > ${M.MAX_BODY}: ${what}: ${c.body}`);
  if (len(c.title) > worstT[1]) worstT = [c.title, len(c.title)];
  if (len(c.body) > worstB[1]) worstB = [c.body, len(c.body)];
};
for (const name of names) {
  for (const left of [0, 1, 2, 9, 22]) for (let r = 0; r < M.ROTATIONS; r++) check(M.draftCopy(name, left, 22, r), `${name} left=${left} rot=${r}`);
  check(M.draftCopy(name, 0, 0, 0), `${name} unknown total`);
}
// New designs: the Home name (not the short one), one new template, and "n and more" with a 2-digit count.
const homeNames = ids.map(M.homeNameOf);
for (const n of homeNames) check(M.newCopy([n]), `new: ${n}`);
for (const n of homeNames) check(M.newCopy([n, 'x']), `new 2: ${n}`);
check(M.newCopy(Array.from({ length: 12 }, (_, i) => homeNames[i % homeNames.length])), 'new 12');
check(M.PUBLIC_DRAFT, 'public draft');
check(M.PUBLIC_NEW, 'public new');
// The lock-screen text never carries a template name.
for (const n of names) if (n !== 'post' && (M.PUBLIC_DRAFT.title + M.PUBLIC_DRAFT.body + M.PUBLIC_NEW.title + M.PUBLIC_NEW.body).includes(n)) fail(`public text contains "${n}"`);

console.log(`${ids.length} templates on Home, ${names.length} notification names; longest title ${worstT[1]} ("${worstT[0]}"), longest body ${worstB[1]} ("${worstB[0]}")`);
console.log(bad ? `${bad} problem(s)` : 'copy ok');
process.exit(bad ? 1 : 0);
