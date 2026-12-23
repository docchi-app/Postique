#!/usr/bin/env node
/*
 * Judges a design: node qa/design-engine/judge.mjs my-design.json   Exit 1 when it fails.
 * The rules are in faults.ts; marks: docs/team/features/design-composer-spec.md, section 2.
 * --faces-warn      face faults on the faces test photos are printed as warnings, not counted.
 * --against a.json  also compare for lookalikes with these designs (this batch, dropped ones). Repeatable.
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
const against = [];
for (let i; (i = args.indexOf('--against')) >= 0; ) against.push(args.splice(i, 2)[1]);
const file = args.find((a) => !a.startsWith('--'));
if (!file) throw new Error('Give a design file: node qa/design-engine/judge.mjs my-design.json');
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const design = read(file);
// Every other design file is compared with too; a design is never compared with its own id.
const others = [...FILES.filter((f) => f.includes('/design-engine/designs/')), ...against].map(read);

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let failed = true;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  const wrong = validateDesign(design);
  const r = wrong.length ? { fail: [], warn: [], notes: [], faces: [] } : await page.evaluate(([d, o]) => window.api.judge(d, o), [design, others]);
  const counted = process.argv.includes('--faces-warn') ? [] : r.faces;
  failed = !!(wrong.length || r.fail.length || counted.length);
  console.log(failed ? 'FAIL' : 'ok  ', file);
  for (const l of [...wrong, ...r.fail, ...counted]) console.log('     ' + l);
  for (const l of [...r.warn, ...(counted.length ? [] : r.faces)]) console.log('     warning: ' + l);
  for (const l of r.notes) console.log('     ' + l);
  console.log(`     judged in ${((Date.now() - started) / 1000).toFixed(1)} s`);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
