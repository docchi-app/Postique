#!/usr/bin/env node
/*
 * Judges a design: node qa/design-engine/judge.mjs my-design.json   Exit 1 when it fails.
 * The rules are in faults.ts; marks: docs/team/features/design-composer-spec.md, section 2.
 * --faces-warn      face faults on the faces test photos are printed as warnings, not counted.
 * --against a.json  also compare for lookalikes with these designs (this batch, dropped ones). Repeatable.
 * --batch a.json    another design of the same proof set: compared too, and counted for "white edges in at most 2". Repeatable.
 * --old-rules       the studio rules (new designs) are listed, not counted, as for a live design.
 * --live            no file: a table of what each live design would fail of the studio rules. Exit 0.
 * --joins           with --live: how many of the 24 faces test photos end with a face on each join (about 4 s a design).
 * --only a,b        with --live: these ids, with every finding. Older carousels too (w5-torn): Caption, Margins, Pace and Slide alone only.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const started = Date.now();
const args = process.argv.slice(2);
const every = (flag) => {
  const out = [];
  for (let i; (i = args.indexOf(flag)) >= 0; ) out.push(args.splice(i, 2)[1]);
  return out;
};
const [against, batchFiles] = [every('--against'), every('--batch')];
const only = every('--only')[0]?.split(',');
const table = args.includes('--live');
const file = args.find((a) => !a.startsWith('--'));
if (!file && !table) throw new Error('Give a design file: node qa/design-engine/judge.mjs my-design.json');
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const design = file && read(file);
// Every other design file is compared with too; a design is never compared with its own id.
const others = [...FILES.filter((f) => f.includes('/design-engine/designs/')), ...against].map(read);
const batch = batchFiles.map(read);

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let failed = true;

async function one(page) {
  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  // Fields another slice adds (spec, B8), and Hindi, which a new design may leave out (D-124).
  const noHindi = !design.slides.some((s) => s.parts.some((p) => p.text?.hindi));
  const wrong = validateDesign(design).filter((l) => !/Unknown field "(ground|thread|light)"|"?hang"? is not a field/.test(l) && !(noHindi && /the hindi words/.test(l)));
  const r = wrong.length ? { fail: [], warn: [], notes: [], faces: [], later: [] } : await page.evaluate(([d, o, b, old]) => window.api.judge(d, o, b, old), [design, others, batch, args.includes('--old-rules')]);
  const counted = args.includes('--faces-warn') ? [] : r.faces;
  failed = !!(wrong.length || r.fail.length || counted.length);
  console.log(failed ? 'FAIL' : 'ok  ', file);
  for (const l of [...wrong, ...r.fail, ...counted]) console.log('     ' + l);
  for (const l of [...r.warn, ...(counted.length ? [] : r.faces)]) console.log('     warning: ' + l);
  for (const l of r.later) console.log('     warning: (new designs would fail) ' + l);
  for (const l of r.notes) console.log('     ' + l);
  console.log(`     judged in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

async function liveTable(page) {
  const dir = join(root, 'src/templates/designs/');
  const live = Object.keys(read(new URL('./live.json', import.meta.url))).map((id) => FILES.filter((f) => f.startsWith(dir)).map(read).find((d) => d.id === id)).filter(Boolean);
  const rows = [];
  for (const d of only?.map((id) => live.find((x) => x.id === id) ?? (id.endsWith('.json') ? read(id) : id)) ?? live) rows.push([d.id ?? d, await page.evaluate(([x, o, j]) => window.api.wouldFail(x, o, j), [d, live, args.includes('--joins')])]);
  const rules = [...new Set(rows.flatMap(([, f]) => f.map((l) => l.split(':')[0])))];
  console.log(`| Design | ${rules.join(' | ')} |\n|---|${rules.map(() => '---').join('|')}|`);
  for (const [id, f] of rows) console.log(`| ${id} | ${rules.map((r) => f.filter((l) => l.startsWith(r + ':')).length || '').join(' | ')} |`);
  if (only) for (const [id, f] of rows) for (const l of f) console.log(`${id} | ${l}`);
  console.log(`${rows.length} live designs, ${((Date.now() - started) / 1000).toFixed(0)} s. Numbers are findings per rule.`);
  failed = false;
}

try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  if (table) await liveTable(page);
  else await one(page);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
