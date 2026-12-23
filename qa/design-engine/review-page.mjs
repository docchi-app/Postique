#!/usr/bin/env node
/*
 * The owner's review page: node qa/design-engine/review-page.mjs <folder | ids…> --out <dir>
 * A folder means every design file in it; an id (d-sea-line or sea-line) is looked up in the known design folders.
 * The idea line of each design comes from ideas.json beside its file: { "<id>": "one line" }.
 * Writes <dir>/index.html and the pictures beside it. Everything is relative and nothing is loaded from outside.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at >= 0 ? resolve(args.splice(at, 2)[1] ?? '') : null;
if (!out || !args.length) throw new Error('Give designs and a folder: node qa/design-engine/review-page.mjs <folder | ids…> --out <dir>');

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const files = args.flatMap((a) => {
  if (existsSync(a) && statSync(a).isDirectory()) return readdirSync(a).filter((f) => f.endsWith('.json') && f !== 'ideas.json').sort().map((f) => join(a, f));
  if (existsSync(a)) return [a];
  const found = FILES.find((f) => [basename(f, '.json'), 'd-' + basename(f, '.json'), read(f).id].includes(a));
  if (!found) throw new Error('No design called ' + a);
  return [found];
});
const designs = files.map((f) => {
  const ideas = join(dirname(f), 'ideas.json');
  const d = read(f);
  const idea = existsSync(ideas) ? read(ideas)[d.id] : undefined;
  if (!idea) console.log('no idea line for', d.id, '(add it to', ideas + ')');
  return { d, idea: idea ?? '' };
});
// Compared for "closest to": this batch, the examples and (inside the judge) every carousel the app has.
const known = new Map([...FILES.filter((f) => f.includes('/design-engine/designs/')).map(read), ...designs.map((x) => x.d)].map((d) => [d.id, d]));

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  mkdirSync(out, { recursive: true });
  const bytes = (url) => Buffer.from(url.split(',')[1], 'base64');
  const SETS = ['en', 'hindi', 'plain', 'faces'];
  const fileOf = (id, set) => `${id}${set === 'en' ? '' : '-' + set}.jpg`;

  // Strips at twice the size, so words are sharp. Lower the quality if the whole page would get heavy (under 30 MB for 12 designs).
  const limit = Math.min(30, designs.length * 2.4) * 1024 * 1024;
  for (const q of [0.84, 0.74, 0.62, 0.5]) {
    let total = 0;
    for (const { d } of designs) for (const set of SETS) {
      const b = bytes(await page.evaluate(([d, s, q]) => window.api.show(d, s, 2, q), [d, set, q]));
      writeFileSync(join(out, fileOf(d.id, set)), b);
      total += b.length;
    }
    console.log(`pictures: ${(total / 1048576).toFixed(1)} MB at quality ${q}`);
    if (total <= limit) break;
  }

  const cards = [];
  const covers = new Map();
  for (const { d, idea } of designs) {
    const others = [...known.values()];
    const { notes } = await page.evaluate(([d, o]) => window.api.judge(d, o), [d, others]);
    const near = /nearest (\S+) [\d.]+ of/.exec(notes.join('\n'))?.[1];
    let closest = null;
    if (near && near !== 'nothing') {
      if (!covers.has(near)) {
        const other = known.get(near);
        // The first slide of its strip, small.
        const [name, url] = await page.evaluate(async ([id, other]) => {
          const t = (await import('/src/templates/index.ts')).TEMPLATES.find((t) => t.id === id);
          const src = other ? await window.api.show(other, 'en', 1) : (await window.api.old(id, 1)).url;
          const img = new Image();
          img.src = src;
          await img.decode();
          const c = document.createElement('canvas');
          [c.width, c.height] = [180, 225];
          c.getContext('2d').drawImage(img, 0, 0, 360, 450, 0, 0, 180, 225);
          return [other?.name ?? t?.name ?? id, c.toDataURL('image/jpeg', 0.82)];
        }, [near, other ?? null]);
        writeFileSync(join(out, `near-${near}.jpg`), bytes(url));
        covers.set(near, name);
      }
      closest = { name: covers.get(near), img: `near-${near}.jpg` };
    }
    cards.push({ id: d.id, name: d.name, idea, slides: d.slides.length, closest, pictures: Object.fromEntries(SETS.map((s) => [s, fileOf(d.id, s)])) });
    console.log('card:', d.id, '· closest to', closest?.name ?? 'nothing');
  }
  const data = JSON.stringify(cards).replace(/</g, '\\u003c');
  writeFileSync(join(out, 'index.html'), readFileSync(new URL('./review-page.html', import.meta.url), 'utf8').replace('/*data*/[]', () => data));
  console.log(join(out, 'index.html'));
} finally {
  await browser.close();
  await server.close();
}
