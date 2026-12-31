#!/usr/bin/env node
/*
 * Long words on Trip ticket. Every field, short / at the edge / 40 letters / one long word / typed break / Hindi, in several type styles,
 * against main: the same pixels where the words fitted, inside their own place where they did not; then typed letter by letter.
 *   git worktree add /tmp/x origin/main && ln -s "$PWD/node_modules" /tmp/x/node_modules
 *   node qa/long-words-ticket.mjs /tmp/x [--v] [--shots dir]
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const verbose = argv.includes('--v');
const si = argv.indexOf('--shots');
const shots = si < 0 ? null : resolve(argv.splice(si, 2)[1]);
const main = resolve(argv.find((a) => !a.startsWith('--')) ?? '');
const browser = await chromium.launch();

const STYLES = { original: {}, poster: { pack: 'poster' }, handwritten: { pack: 'handwritten' }, rounded: { pack: 'rounded' }, label: { effect: 'label' } };
const PHRASE = 'Thiruvananthapuram and Kanyakumari trips';
const HINDI = 'तिरुवनंतपुरम और कन्याकुमारी की लंबी सैर';
const WORD = 'Thiruvananthapuramkanyakumarirameswaram';
/** Each field's own place on the card: the width its template line gives it, and the ink box [left, top, right, bottom] it may use. */
const FIELDS = {
  dest: { short: 'GOA', hi: 'गोवा', w: 268, room: [42, 247, 318, 329] },
  from: { short: 'BOM', hi: 'मुंबई', w: 118, room: [44, 209, 166, 250] },
  to: { short: 'GOI', hi: 'गोवा', w: 118, room: [194, 209, 316, 250] },
  name: { short: 'YOU + 3', hi: 'तुम + 3', w: 130, room: [44, 364, 178, 407] },
  date: { short: '12 MAR', hi: '१२ मार्च', w: 130, room: [194, 364, 328, 407] },
  seat: { short: '1A', hi: '१ए', w: 130, room: [44, 414, 178, 476] },
};
const MIN = 26 / 3;

async function open(root, i) {
  if (root !== here) {
    mkdirSync(join(root, 'qa'), { recursive: true });
    copyFileSync(join(here, 'qa/long-words-ticket.ts'), join(root, 'qa/long-words-ticket.ts'));
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `long-ticket-${i}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/long.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="UTF-8"><base href="/">${fonts}<script type="module" src="/@vite/client"></script><script type="module" src="/qa/long-words-ticket.ts"></script>` }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/long.html');
  await page.waitForFunction(() => window.api, null, { timeout: 120000 });
  await page.evaluate((t) => window.api.ready(t), Object.values(STYLES));
  return { page, server };
}
const A = await open(here, 0);
const B = await open(main, 1);
const run = (side, fn, ...args) => side.page.evaluate(([f, a]) => window.api[f](...a), [fn, args]);
const fitsIn = (lines, w) => lines.every((l) => l.w <= w + 0.01);

let bad = 0;
let same = 0;
let changed = 0;
const fail = (id, why) => {
  bad++;
  console.log('FAIL', id, why);
};
for (const [style, type] of Object.entries(STYLES)) {
  for (const [field, f] of Object.entries(FIELDS)) {
    // the edge: the longest start of the phrase that fits today, and the next one
    let n = 1;
    while (n < PHRASE.length && fitsIn(await run(B, 'lines', field, PHRASE.slice(0, n + 1), type, 9), f.w)) n++;
    const cases = { short: f.short, edge: PHRASE.slice(0, n), over: PHRASE.slice(0, n + 1), forty: PHRASE, word: WORD, hindi: f.hi, hindiLong: HINDI };
    if (field === 'dest' || field === 'name') Object.assign(cases, { breaks: 'Goa with\nthe gang', breaksLong: 'Thiruvananthapuram and\nKanyakumari' });
    for (const [kind, value] of Object.entries(cases)) {
      const old = await run(B, 'case', field, value, type, 9);
      const fitted = fitsIn(old.lines, f.w);
      // the ticket flies in: a long word must also sit on the card during the first second
      for (const t of fitted ? [9, 0.7] : [9, 0.7, 1]) {
        const id = `${style} ${field} ${kind} t=${t}`;
        const was = t === 9 ? old : await run(B, 'case', field, value, type, t);
        const now = await run(A, 'case', field, value, type, t);
        const size = Math.min(...now.lines.map((l) => l.size));
        if (verbose && t === 9) console.log(id, fitted ? 'fitted' : 'OVER', '| was', was.lines.map((l) => `${l.text}@${l.size}`).join(' / '), '| now', now.lines.map((l) => `${l.text}@${l.size.toFixed(1)}`).join(' / '), '| ink', now.ink?.map(Math.round).join(','));
        if (fitted) {
          if (was.hash !== now.hash) fail(id, 'fitted before, pixels changed');
          else same++;
          continue;
        }
        changed++;
        const [l, top, r, bot] = f.room;
        // a label's pill reaches a little past its letters
        const pad = type.effect === 'label' ? size * 0.4 : 0;
        if (!fitsIn(now.lines, f.w)) fail(id, `a line is wider than ${f.w}: ${now.lines.map((x) => Math.round(x.w))}`);
        if (!now.ink) fail(id, 'nothing drawn');
        else if (t === 9 && (now.ink[0] < l - pad || now.ink[1] < top - pad || now.ink[2] > r + pad || now.ink[3] > bot + pad)) fail(id, `ink ${now.ink.map((v) => v.toFixed(1))} outside ${f.room}`);
        if (size < MIN - 0.01) fail(id, `size ${size.toFixed(2)} under 26 px`);
        if (now.lines.some((x) => x.text.includes('…')) && size > MIN + 0.05) fail(id, `cut at size ${size.toFixed(2)}`);
      }
      if (shots && ['forty', 'word', 'hindiLong'].includes(kind)) {
        mkdirSync(shots, { recursive: true });
        for (const [side, s] of [['before', B], ['after', A]]) writeFileSync(join(shots, `${style}-${field}-${kind}-${side}.png`), Buffer.from((await run(s, 'shot', field, value, type, 9)).split(',')[1], 'base64'));
      }
    }
  }
}

// typed letter by letter: never larger (but for the one step to two lines), never much smaller at once
for (const style of ['original', 'handwritten', 'poster']) {
  for (const field of Object.keys(FIELDS)) {
    for (const phrase of [PHRASE, HINDI, 'Goa Thiruvananthapuramkanyakumari beach']) {
      let prev = null;
      let steps = 0;
      const trail = [];
      for (let n = 1; n <= phrase.length; n++) {
        const lines = await run(A, 'lines', field, phrase.slice(0, n), STYLES[style], 9);
        if (!lines.length) continue;
        const now = { size: Math.min(...lines.map((l) => l.size)), rows: lines.length, over: !fitsIn(lines, FIELDS[field].w) };
        trail.push(`${n}:${now.size.toFixed(1)}x${now.rows}`);
        if (prev) {
          const step = now.rows > prev.rows;
          if (step) steps++;
          if (now.size > prev.size + 0.01 && !step) fail(`typing ${style} ${field} "${phrase.slice(0, n)}"`, `larger: ${prev.size.toFixed(1)} to ${now.size.toFixed(1)}`);
          if (now.size < prev.size * 0.8) fail(`typing ${style} ${field} "${phrase.slice(0, n)}"`, `much smaller: ${prev.size.toFixed(1)} to ${now.size.toFixed(1)}`);
        }
        if (now.over) fail(`typing ${style} ${field} "${phrase.slice(0, n)}"`, 'wider than its place');
        prev = now;
      }
      if (steps > 1) fail(`typing ${style} ${field} ${phrase.slice(0, 12)}`, `${steps} steps to more lines`);
      if (verbose && phrase === PHRASE && style === 'original') console.log('trail', field, trail.join(' '));
    }
  }
}

await A.server.close();
await B.server.close();
await browser.close();
console.log(`${same} frames as before, ${changed} with long words, ${bad} failures`);
process.exit(bad ? 1 : 0);
