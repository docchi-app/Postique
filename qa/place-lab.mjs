/*
 * Dragged words (basic-editing spec, Accept 3a). Against the dev server: npm run dev -- --port 4471, then
 * URL=http://127.0.0.1:4471 node qa/place-lab.mjs [moves] [rules] [sizes] [shade] [outputs] [speed] [same] [sheet] [b9] [carousels] [lookup] [turns] [same-moved]   (no name: moves, rules, sizes, shade and outputs)
 * TURN=<degrees> with outputs or carousels: the moved words are turned too. `same-moved` compares moved and sized words with OLD (copy qa/place-moved-hash.ts there as well).
 * `same` needs OLD=<url> too: the dev server of the build to compare with, with this build's qa/place-hash.ts copied into its qa folder.
 * TABS=<n>: tabs at a time (4).
 * `sheet` writes pictures to look at into OUT (a folder outside the repo).
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { chromium } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://127.0.0.1:4471';
const asked = process.argv.slice(2);
const has = (k) => (asked.length ? asked.includes(k) : ['moves', 'rules', 'sizes', 'shade', 'outputs', 'b9'].includes(k));
const proxy = process.env.HTTPS_PROXY;
const b = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
async function open(url, scripts, ready) {
  const p = await (await b.newContext({ ignoreHTTPSErrors: !!proxy })).newPage();
  p.on('console', (m) => m.text().startsWith('lab ') && console.log(m.text()));
  p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
  await p.goto(`${url}/qa/harness.html`);
  for (const s of scripts) await p.addScriptTag({ type: 'module', url: s });
  await p.waitForFunction((k) => window[k] && window.qa, ready, { timeout: 90000 });
  await p.evaluate(async () => {
    await window.qa.init();
    await window.qa.loadSamples();
  });
  // faces that are fetched at their first use (the Latin part of the Hindi font: its spaces) would change frames while the lab runs
  await p.evaluate(() => Promise.all([...new Set([...document.fonts].map((f) => `${f.style} ${f.weight.split(' ')[0]} 20px "${f.family.replace(/"/g, '')}"`))].map((f) => document.fonts.load(f, 'Aa 1 आ क्ष').catch(() => 0))));
  // a design with a face of its own draws no word at all before that has come
  await p.evaluate(async () => Promise.all((await import('/src/templates/index.ts')).TEMPLATES.map((t) => t.ready?.({ a: 'Aa', b: 'आ' }))));
  if (!(await p.evaluate(() => document.fonts.check('20px Anton')))) throw new Error('web fonts did not load');
  return p;
}
// GROUP=car: the variable-slide carousels
const lab = async () => {
  const p = await open(URL_, ['/qa/place-lab.ts'], 'placeLab');
  await p.evaluate((g) => window.placeLab.use(...g), [process.env.GROUP || 'single', +(process.env.TURN || 0)]);
  return p;
};
let bad = 0;
function report(part, line, fails) {
  bad += fails.length;
  console.log(`${fails.length ? 'FAIL' : 'ok'} ${part}: ${line}, failing ${fails.length}`);
  for (const f of fails.slice(0, +(process.env.SHOW || 12))) console.log('  ' + f);
}
const N = +(process.env.TABS || 4);
const shards = (make, run) => Promise.all(Array.from({ length: N }, async (_, shard) => run(await make(), { shard, of: N })));
const jobs = [];
if (has('moves'))
  jobs.push((async () => {
    const r = await shards(lab, (p, a) => p.evaluate((a) => window.placeLab.moves(a), a));
    const sum = (k) => r.reduce((n, x) => n + x[k], 0);
    report('moves (2, 3, 10)', `${sum('pairs')} fields moved, ${sum('locked')} locked, ${sum('checks')} frames`, r.flatMap((x) => x.fails));
  })());
if (has('rules'))
  jobs.push((async () => {
    const r = await (await lab()).evaluate(() => window.placeLab.rules());
    report('rules (5, 6, 7, 8, 12)', `${r.checks} checks`, r.fails);
  })());
if (has('turns'))
  jobs.push((async () => {
    const r = await shards(lab, (p, a) => p.evaluate((a) => window.placeLab.turns(a), a));
    const sum = (k) => r.reduce((n, x) => n + x[k], 0);
    report('turns', `${sum('fields')} fields, ${sum('checks')} places`, r.flatMap((x) => x.fails));
  })());
if (has('sizes'))
  jobs.push((async () => {
    const r = await shards(lab, (p, a) => p.evaluate((a) => window.placeLab.sizes(a), a));
    const sum = (k) => r.reduce((n, x) => n + x[k], 0);
    report('sizes (3b: 2, 3, 4, 5)', `${sum('fields')} fields, ${sum('sides')} with side wrap, ${sum('checks')} places, ${sum('shrunk')} one-line fields made smaller to fit`, r.flatMap((x) => x.fails));
  })());
if (has('shade'))
  jobs.push((async () => {
    const r = await (await lab()).evaluate(() => window.placeLab.shade());
    report('shade (3b-1, readable words)', `${r.checks} places: ${r.dark} dark, ${r.light} light, ${r.none} without`, r.fails);
  })());
if (has('b9'))
  jobs.push((async () => {
    const r = await (await open(URL_, ['/qa/place-b9.ts'], 'placeB9')).evaluate(() => window.placeB9());
    report('b9 (4.4)', r.name, r.fails);
  })());
if (has('carousels'))
  jobs.push((async () => {
    const r = await shards(lab, (p, a) => p.evaluate((a) => window.placeLab.carousels(a), a));
    report('carousels (4.3, 4.5, 4.6)', r.map((x) => x.line).join(' | '), r.flatMap((x) => x.fails));
  })());
// alone, or the other parts slow it down
if (has('lookup')) console.log(`one-slide lookup, ms, slowest first: ${(await (await lab()).evaluate(() => window.placeLab.lookup())).join('; ')}`);
if (has('speed')) for (const l of await (await lab()).evaluate(() => window.placeLab.speed())) console.log(`speed (ms, middle/worst) ${l}`);
for (const [part, file, fn] of [['same', 'place-hash', 'placeHash'], ['same-moved', 'place-moved-hash', 'placeMovedHash']])
  if (has(part))
    jobs.push((async () => {
      const all = async (url) => Object.assign({}, ...(await shards(() => open(url, [`/qa/${file}.ts`], fn), (p, a) => p.evaluate(([fn, a]) => window[fn](a), [fn, a]))));
      const now = await all(URL_);
      const old = await all(process.env.OLD); // one after the other: together they can run out of memory
      const keys = [...new Set([...Object.keys(now), ...Object.keys(old)])];
      report(`${part} (1)`, `${keys.length} frames against the older build`, keys.filter((k) => now[k] !== old[k]));
    })());
if (has('outputs') || has('sheet'))
  jobs.push((async () => {
    const p = await lab();
    if (has('outputs')) {
      const r = await p.evaluate(() => window.placeLab.outputs());
      report('outputs (4, 5)', r.line, r.fails);
    }
    if (has('sheet')) {
      const out = process.env.OUT || '/tmp/place-lab';
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(`${out}/sheet.jpg`, Buffer.from(await p.evaluate(() => window.placeLab.sheet()), 'base64'));
      fs.writeFileSync(`${out}/sheet3b.jpg`, Buffer.from(await p.evaluate(() => window.placeLab.sheet3b()), 'base64'));
      console.log(`sheet: ${out}/sheet.jpg`);
    }
  })());
await Promise.all(jobs);
await b.close();
process.exit(bad ? 1 : 0);
