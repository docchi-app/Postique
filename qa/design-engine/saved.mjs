#!/usr/bin/env node
/*
 * The pictures a person saves: is every part there (also with 36 and 40 parts on a slide), and what does saving cost?
 *   node qa/design-engine/saved.mjs [other tree] [--quick] [--shots folder] [--design file.json …]
 *   --quick: each design as it is, without the hard cases
 *   --wire: only what a string of bulbs and its light cost: saving the post with them and without, in turns, may differ by 10%
 * With another tree (a git worktree with node_modules linked in), every saved slide's pixels are compared with that tree's.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const shots = args.includes('--shots') ? resolve(args.splice(args.indexOf('--shots'), 2)[1]) : undefined;
const quick = args.includes('--quick') && args.splice(args.indexOf('--quick'), 1).length;
const wire = args.includes('--wire') && args.splice(args.indexOf('--wire'), 1).length;
const extra = args.includes('--design') ? args.splice(args.indexOf('--design')).slice(1).map((f) => resolve(f)) : [];
const here = fileURLToPath(new URL('../../', import.meta.url));
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const designs = wire ? [] : [...FILES, ...extra].map((f) => [basename(f, '.json'), read(f), {}]);

const three = (s) => ({ en: s, hinglish: s, hindi: s });
const pool = read(FILES[0]).samples;
/** Designs made to be hard: many parts on one slide. Each has 3 slides, the middle one is full. */
const full = (id, parts, spots) => {
  const end = (key) => ({ parts: [{ kind: 'photo', frame: 'full', x: 0, y: 0, w: 360, h: 450 }, { kind: 'word', key, text: three(key), x: 30, y: 60, w: 300, size: 30, face: 'sans' }] });
  return { schema: 1, id, name: id, nameHi: id, paper: '#F4EFE4', ink: '#222222', accent: '#B4452F', slides: [end('title'), { parts }, end('bye')], samples: Array.from({ length: spots + 2 }, (_, i) => pool[i % pool.length]) };
};
const sheet = (cols, rows) => ({ kind: 'contact', x: 20, y: 20, w: 320, h: 400, cols, rows, gap: 4 });
const tapes = Array.from({ length: 28 }, (_, i) => ({ kind: 'tape', x: 20 + (i % 4) * 80, y: 20 + Math.floor(i / 4) * 55, w: 60, h: 18, rot: 0.1 }));
const words = Array.from({ length: 18 }, (_, i) => ({ kind: 'word', key: 'w' + i, text: three('Word ' + i), x: 30 + (i % 2) * 160, y: 40 + Math.floor(i / 2) * 44, w: 140, size: 18, face: 'sans' }));
const hard = quick ? [] : [
  ['36 photos', full('t36', [sheet(6, 6)], 36), {}],
  ['40 photos', full('t40', [sheet(5, 8)], 40), {}],
  ['12 prints over 28 tapes', full('t-tape', [...tapes, sheet(3, 4)], 12), {}],
  ['18 words', full('t-words', words, 0), {}],
  ...['typewriter', 'rise', 'pop', 'fade', 'slide'].map((motion) => [`18 long words, ${motion}`, full('t-words', words, 0), { motion, words: 'चाँदनी रात में छत पर बैठे हम सब दोस्त पुराने गीत गाते रहे '.repeat(3).trim() }]),
];

const browser = await chromium.launch();
async function open(root, n) {
  if (root !== here) {
    mkdirSync(join(root, 'qa/design-engine'), { recursive: true });
    for (const f of ['saved.ts', 'show.html']) copyFileSync(join(here, 'qa/design-engine', f), join(root, 'qa/design-engine', f));
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), 'design-saved-' + n), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  const html = readFileSync(join(here, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'saved.ts');
  await page.route('**/saved.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/saved.html');
  await page.waitForFunction(() => window.api, null, { timeout: 120000 });
  await page.evaluate(() => window.api.fonts());
  return { page, close: () => server.close() };
}
let bad = 0;
const line = (ok, what) => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`));
const mine = await open(here, 0);
const other = args[0] ? await open(resolve(args[0]), 1) : undefined;
const call = (p, fn, d, how) => p.page.evaluate(([f, a, b]) => window.api[f](a, b), [fn, d, how]);
try {
  for (const [name, d, how] of wire ? [] : [...designs, ...hard]) {
    const off = await call(mine, 'settled', d, how);
    line(off.every((x) => !x), `${name}: everything is there when it is saved${off.some(Boolean) ? ', pixels missing per slide: ' + off : ''}`);
    if (other) {
      const was = await call(other, 'settled', d, how);
      if (was.some(Boolean)) console.log(`       in the other tree, pixels missing per slide: ${was}`);
    }
  }
  if (wire || !quick) {
    const d = read(new URL('./parts/thread-wire.json', import.meta.url));
    const plain = { ...d, thread: undefined, slides: d.slides.map((s) => ({ ...s, parts: s.parts.map(({ lit, ...p }) => p) })) };
    const ms = [[], []];
    for (let i = 0; i < 3; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) ms[k].push((await call(mine, 'saveTime', [d, plain][k], {})));
    const [a, b] = ms.map((r) => r.sort((x, y) => x - y)[1]);
    line(a <= b * 1.1, `saving with wire and lights ${a.toFixed(0)} ms, without ${b.toFixed(0)} ms: ${((a / b - 1) * 100).toFixed(1)}% slower, at most 10%`);
  }
  const ways = designs.flatMap(([name, d]) => [[name, d, {}], ...(d.slides.length > 1 && !quick ? [[name + ' with 8 middle slides', d, { bodies: 8 }], [name + ', one photo everywhere', d, { one: true }], [name + ', very wide photos', d, { shape: 'wide' }], [name + ', very tall photos', d, { shape: 'tall' }]] : [])]);
  for (const [name, d, how] of ways) {
    const a = await call(mine, 'save', d, how);
    const cost = (r) => `${r.ms} ms, ${r.mb} MB beside the saved slide, ${r.left} MB kept`;
    if (!other) line(true, `${name}: ${cost(a)}`);
    else {
      const b = await call(other, 'save', d, how);
      const n = a.hashes.filter((h, i) => h !== b.hashes[i]).length;
      line(!n, `${name}: ${n} of ${a.hashes.length} slides differ · ${cost(a)} · other tree ${cost(b)}`);
    }
    if (shots) {
      mkdirSync(shots, { recursive: true });
      writeFileSync(join(shots, `${name.replace(/\W+/g, '-')}.jpg`), Buffer.from((await call(mine, 'picture', d, how)).split(',')[1], 'base64'));
    }
  }
} finally {
  await browser.close();
  await mine.close();
  await other?.close();
}
process.exit(bad ? 1 : 0);
