#!/usr/bin/env node
/*
 * Long words on Just one photo and Sold by noon: every field, this tree against a worktree of main.
 *   git worktree add /tmp/x origin/main && ln -s "$PWD/node_modules" /tmp/x/node_modules
 *   node qa/long-words.mjs /tmp/x
 * Where main drew the words whole, the slide is the same pixel for pixel. Where main cut them, they are whole now,
 * 26 px or more, on their slide, off the other words and off the photos. Typed letter by letter, the size never jumps up.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = fileURLToPath(new URL('../', import.meta.url));
if (!process.argv[2]) throw new Error('usage: node qa/long-words.mjs <worktree of origin/main>');
const IDS = ['d-just-one-photo-b', 'd-sold-by-noon'];
const MIN = 26 / 3;
const SENTENCE = 'Goa trip with the whole gang and friends from the old office and two more who came along too';
const CASES = {
  goa: 'Goa trip with the whole gang and more',
  forty: 'Goa trip with the whole gang and friends',
  word18: 'Thiruvananthapuram',
  oneword: 'Llanfairpwllgwyngyllgogerychwyrndrobwll',
  dots: 'Goa trip with the whole gang and more…',
  hinglish: 'Goa wali trip poori gang ke saath aur bhi',
  hindiShort: 'गोवा की ट्रिप',
  hindi: 'गोवा की ट्रिप पूरी गैंग के साथ और भी',
};
const PACKS = ['poster', 'editorial', 'handwritten', 'rounded', 'classic', 'clean', 'tech', 'typewriter'];

const browser = await chromium.launch();
async function open(root, n) {
  if (root !== here) {
    mkdirSync(join(root, 'qa/design-engine'), { recursive: true });
    for (const f of ['long-words.ts', 'design-engine/show.html']) copyFileSync(join(here, 'qa', f), join(root, 'qa', f));
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `long-words-${n}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  const html = readFileSync(join(here, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('/qa/design-engine/show.ts', '/qa/long-words.ts');
  await page.route('**/long.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/long.html');
  await page.waitForFunction(() => window.api, null, { timeout: 120000 });
  await page.evaluate(() => window.api.fonts());
  return {
    info: (id) => page.evaluate((i) => window.api.info(i), id),
    typing: (id, s) => page.evaluate(([i, x]) => window.api.typing(i, x), [id, s]),
    draw: (a) => page.evaluate((x) => window.api.draw(x), a),
    under: (a, boxes) => page.evaluate(([x, b]) => window.api.under(x, b), [a, boxes]),
    close: () => server.close(),
  };
}
const main = await open(resolve(process.argv[2]), 0);
const now = await open(here, 1);

const bad = [];
const lastResort = new Set();
const tally = { same: 0, whole: 0, cutOnMain: 0, typed: 0 };
let drop = 1;
/** Letters are lost. Typed with its own "…", only the letters can tell. */
const cut = (calls, asked) => (asked.includes('…') ? calls.map((c) => c.s).join('').replace(/\s/g, '') !== asked.replace(/\s/g, '') : calls.some((c) => c.s.includes('…')));
const id2 = (c) => [c.s, c.x0, c.x1, c.y0, c.y1, c.px].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join();
/** The calls in `a` that `b` does not have. */
const beyond = (a, b) => {
  const has = new Set(b.map(id2));
  return a.filter((c) => !has.has(id2(c)));
};
const meet = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;

for (const id of IDS) {
  const fields = await now.info(id);
  // The defaults of the three word sets, preview and saved size.
  for (const set of ['en', 'hinglish', 'hindi'])
    for (const scale of [1, 3]) {
      const [a, b] = [await main.draw({ id, set, scale }), await now.draw({ id, set, scale })];
      a.hashes.forEach((h, i) => (h === b.hashes[i] ? tally.same++ : bad.push(`${id} default ${set} x${scale}: slide ${i + 1} changed`)));
    }
  for (const f of fields) {
    const empty = await now.draw({ id, over: { [f.key]: '' } });
    const own = async (side, ask) => {
      const r = await side.draw(ask);
      const none = ask.pack ? await side.draw({ ...ask, over: { [f.key]: '' } }) : side === now ? empty : await side.draw({ id, over: { [f.key]: '' } });
      return { ...r, own: beyond(r.calls, none.calls), others: none.calls };
    };
    // The longest start of a long sentence that main draws whole, and one letter more.
    let [lo, hi] = [1, f.max + 1];
    while (hi - lo > 1) {
      const n = (lo + hi) >> 1;
      const s = SENTENCE.slice(0, n).trim();
      if (cut((await main.draw({ id, over: { [f.key]: s } })).calls, s)) hi = n;
      else lo = n;
    }
    const cases = { edge: SENTENCE.slice(0, lo).trim(), ...(hi <= f.max && { over: SENTENCE.slice(0, hi).trim() }), ...CASES };
    const runs = Object.entries(cases).map(([name, s]) => ({ name, s }));
    for (const pack of PACKS) runs.push({ name: 'goa', s: CASES.goa, pack });
    for (const pack of ['poster', 'typewriter']) for (const name of ['oneword', 'hindi']) runs.push({ name, s: CASES[name], pack });
    for (const { name, s, pack } of runs) {
      if (s.length > f.max) continue;
      const ask = { id, over: { [f.key]: s }, ...(pack && { pack }) };
      const who = `${id} ${f.key} ${name}${pack ? ' ' + pack : ''}`;
      const [a, b] = [await own(main, ask), await own(now, ask)];
      if (!b.own.length) {
        bad.push(`${who}: nothing drawn`);
        continue;
      }
      if (!cut(a.own, s)) {
        const moved = a.own.map(id2).join('|') !== b.own.map(id2).join('|');
        const slides = a.hashes.flatMap((h, i) => (h === b.hashes[i] ? [] : [i + 1]));
        if (moved || slides.length) bad.push(`${who}: fitted on main, changed here (${moved ? 'words' : 'pixels'}, slides ${slides})`);
        else tally.same++;
        continue;
      }
      tally.cutOnMain++;
      const px = Math.min(...b.own.map((c) => c.px));
      const faults = [];
      if (px < MIN - 0.01) faults.push(`letters ${(px * 3).toFixed(1)} px`);
      if (cut(b.own, s)) {
        if (px > MIN + 0.01) faults.push(`cut at ${(px * 3).toFixed(1)} px: ${b.own.map((c) => c.s).join(" / ")}`);
        else lastResort.add(who);
      } else if (b.own.map((c) => c.s).join('').replace(/\s/g, '') !== s.replace(/\s/g, '')) faults.push('letters lost: ' + b.own.map((c) => c.s).join(' / '));
      const x = f.slide * 360;
      if (b.own.some((c) => c.x0 < x + 4 || c.x1 > x + 356 || c.y0 < 4 || c.y1 > 446)) faults.push('off its slide: ' + b.own.map((c) => [c.x0 - x, c.x1 - x, c.y0, c.y1].map(Math.round).join(' ')).join(' / '));
      if (b.own.some((c) => b.others.some((o) => meet(c, o)))) faults.push('over other words');
      const lying = await now.under(ask, b.own);
      if (lying.some((n) => n > 0)) faults.push(`over a photo (${lying} px)`);
      if (faults.length) bad.push(`${who}: ${faults.join('; ')}`);
      else tally.whole++;
    }
  }
  // Every field long at once: no words meet.
  for (const name of ['goa', 'hindi']) {
    const over = Object.fromEntries(fields.map((f) => [f.key, CASES[name]]));
    const { calls } = await now.draw({ id, over });
    const hit = calls.filter((c, i) => calls.some((o, j) => j > i && meet(c, o) && c.s !== o.s));
    if (hit.length) bad.push(`${id} all ${name}: words meet: ${hit.map((c) => c.s).join(' / ')}`);
  }

  // Typing: one letter more never makes the letters larger, or much smaller, apart from the one step to two lines.
  const typed = [SENTENCE, CASES.goa, CASES.hinglish, CASES.hindi, CASES.oneword, 'My mom and I at the lake in May, so cold'];
  const was0 = await main.typing(id, typed);
  for (const [n, t] of (await now.typing(id, typed)).entries()) {
    let steps = 0;
    t.at.forEach(([size, lines], i) => {
      if (!i) return;
      const [was, had] = t.at[i - 1];
      // Both letters as on main: today's own steps.
      if (`${t.at[i - 1]} ${t.at[i]}` === `${was0[n].at[i - 1]} ${was0[n].at[i]}`) return;
      const k = size / was;
      if (lines > had) return void steps++;
      const why = lines < had ? 'back to fewer lines' : k > 1.001 ? 'larger' : '';
      drop = Math.min(drop, lines === had ? k : 1);
      if (why || k < 0.8) bad.push(`${id} ${t.name} typing "${t.all.slice(0, i + 1)}": ${why || 'much smaller'} (${(was * 3).toFixed(0)} px x${had} to ${(size * 3).toFixed(0)} px x${lines})`);
    });
    if (steps > 1) bad.push(`${id} ${t.name} typing "${t.all.slice(0, 40)}": ${steps} steps to more lines`);
    tally.typed++;
  }
}
await browser.close();
await main.close();
await now.close();
console.log(`${tally.same} same as main, ${tally.whole} of ${tally.cutOnMain} cut on main are whole and clear now`);
console.log(`${tally.typed} words typed letter by letter; the largest one-letter drop that is new here is to ${(drop * 100).toFixed(0)}%`);
if (lastResort.size) console.log(`"…" at 26 px (the last way out): ${lastResort.size}\n  ` + [...lastResort].join('\n  '));
const show = process.argv.includes('--all') ? bad : bad.slice(0, 30);
console.log(bad.length ? `${bad.length} red\n  ${show.join('\n  ')}` : 'all green');
process.exit(bad.length ? 1 : 0);
