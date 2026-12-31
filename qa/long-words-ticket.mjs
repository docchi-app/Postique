#!/usr/bin/env node
/*
 * Long words on Trip ticket. Every field, short / at the edge / 40 letters / one long word / typed break / Hindi, in several type styles,
 * against main: the same pixels where the words fitted, inside their own place where they did not; then typed letter by letter.
 * "Fitted" is whole and touching nothing on main: up to the ticket's edge or the next column (`free`), a little past the margin
 * width (`w`) that new lines are held to.
 *   git worktree add /tmp/x origin/main && ln -s "$PWD/node_modules" /tmp/x/node_modules
 *   node qa/long-words-ticket.mjs /tmp/x [--v] [--shots dir]
 * Parts can run side by side: ONLY='poster' (frames of one style, no typing), ONLY=typing (typing only).
 * SAME=1 draws main against main in the same way: it shows whether a difference is the browser's own.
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
const only = process.env.ONLY;
const shots = si < 0 ? null : resolve(argv.splice(si, 2)[1]);
const main = resolve(argv.find((a) => !a.startsWith('--')) ?? '');
const branch = process.env.SAME ? main : here;
const part = `${process.env.SAME ? 'same-' : ''}${only ?? 'all'}`.replace(/\W+/g, '-');
const browser = await chromium.launch();

const STYLES = { original: {}, poster: { pack: 'poster' }, handwritten: { pack: 'handwritten' }, rounded: { pack: 'rounded' }, label: { effect: 'label' } };
const PHRASE = 'Thiruvananthapuram and Kanyakumari trips';
const HINDI = 'तिरुवनंतपुरम और कन्याकुमारी की लंबी सैर';
const WORD = 'Thiruvananthapuramkanyakumarirameswaram';
/**
 * Each field's own place on the card: the margin width its template line gives it, how far words may run before they leave
 * the ticket (x 332) or come within 6 of the next column (x 196), and the ink box [left, top, right, bottom] new lines may use.
 * Place starts at x 44, From and To run into the plane past their width, the details start at x 46 and 196.
 */
const FIELDS = {
  dest: { short: 'GOA', hi: 'गोवा', w: 268, free: 288, room: [42, 247, 318, 329] },
  from: { short: 'BOM', hi: 'मुंबई', w: 118, free: 118, room: [44, 209, 166, 250] },
  to: { short: 'GOI', hi: 'गोवा', w: 118, free: 118, room: [194, 209, 316, 250] },
  name: { short: 'YOU + 3', hi: 'तुम + 3', w: 130, free: 144, room: [44, 364, 178, 407] },
  date: { short: '12 MAR', hi: '१२ मार्च', w: 130, free: 136, room: [194, 364, 328, 407] },
  seat: { short: '1A', hi: '१ए', w: 130, free: 144, room: [44, 414, 178, 476] },
};
/** Words main draws whole, a little past their margin: they must stay as on main. */
const WHOLE = {
  dest: { bhubaneswar: 'Bhubaneswar and Puri', rishikesh: 'Rishikesh and Haridwar', spaceAfter: 'Rishikesh and Haridwar ' },
  name: { mummy: 'Mummy Papa aur poori gang' },
  seat: { window: 'Whichever one has a window' },
};
/** A Hindi place that moved between one line and two as it was typed. */
const HINDI_PLACE = 'तिरुवनंतपुरम और कन्याकुमारी';
const MIN = 26 / 3;

async function open(root, i) {
  if (root !== here) {
    mkdirSync(join(root, 'qa'), { recursive: true });
    copyFileSync(join(here, 'qa/long-words-ticket.ts'), join(root, 'qa/long-words-ticket.ts'));
  }
  const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `long-ticket-${part}-${i}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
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
const A = await open(branch, 0);
const B = await open(main, 1);
const run = (side, fn, ...args) => side.page.evaluate(([f, a]) => window.api[f](...a), [fn, args]);
const fresh = [await open(branch, 2), await open(main, 3)];
async function freshSame(...args) {
  const hashes = [];
  for (const side of fresh) {
    await side.page.reload();
    await side.page.waitForFunction(() => window.api, null, { timeout: 120000 });
    await side.page.evaluate((t) => window.api.ready(t), Object.values(STYLES));
    hashes.push((await run(side, 'case', ...args)).hash);
  }
  again++;
  return hashes[0] === hashes[1];
}
let again = 0;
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
    if (only && !`${style} ${field}`.startsWith(only)) continue;
    // the edges: the longest start of the phrase within the margin, and within the free room, and the next one of each
    const edge = async (w) => {
      let n = 1;
      while (n < PHRASE.length && fitsIn(await run(B, 'lines', field, PHRASE.slice(0, n + 1), type, 9), w)) n++;
      return n;
    };
    const [n, m] = [await edge(f.w), await edge(f.free)];
    const cases = { short: f.short, edge: PHRASE.slice(0, n), over: PHRASE.slice(0, n + 1), ...(m > n && { freeEdge: PHRASE.slice(0, m), freeOver: PHRASE.slice(0, m + 1) }), forty: PHRASE, word: WORD, hindi: f.hi, hindiLong: HINDI, ...WHOLE[field] };
    if (field === 'dest') cases.hindiPlace = HINDI_PLACE;
    if (field === 'dest' || field === 'name') Object.assign(cases, { breaks: 'Goa with\nthe gang', breaksLong: 'Thiruvananthapuram and\nKanyakumari' });
    for (const [kind, value] of Object.entries(cases)) {
      const old = await run(B, 'case', field, value, type, 9);
      const fitted = fitsIn(old.lines, f.free);
      if (WHOLE[field]?.[kind] && !fitted) fail(`${style} ${field} ${kind}`, `main no longer draws it whole: ${old.lines.map((x) => Math.round(x.w))}`);
      // the ticket flies in: a long word must also sit on the card during the first second
      // (the details under the tear line only appear after the first second)
      const early = ['dest', 'from', 'to'].includes(field) ? [0.7] : [1.5];
      for (const t of [9, ...early]) {
        const id = `${style} ${field} ${kind} t=${t}`;
        const was = t === 9 ? old : await run(B, 'case', field, value, type, t);
        const now = await run(A, 'case', field, value, type, t);
        const size = Math.min(...now.lines.map((l) => l.size));
        if (verbose && t === 9) console.log(id, fitted ? 'fitted' : 'OVER', '| was', was.lines.map((l) => `${l.text}@${l.size}`).join(' / '), '| now', now.lines.map((l) => `${l.text}@${l.size.toFixed(1)}`).join(' / '), '| ink', now.ink?.map(Math.round).join(','));
        if (fitted) {
          // Chromium's letter cache makes a frame depend on what the page drew before it: a difference counts only if two fresh pages show it too
          if (was.hash !== now.hash && !(await freshSame(field, value, type, t))) fail(id, 'fitted before, pixels changed');
          else same++;
          continue;
        }
        changed++;
        const [l, top, r, bot] = f.room;
        // a label's pill reaches a little past its letters
        const pad = type.effect === 'label' ? size * 0.4 : 0;
        if (!fitsIn(now.lines, f.w)) fail(id, `a line is wider than ${f.w}: ${now.lines.map((x) => Math.round(x.w))}`);
        // (a long name at either end also moves the flight path, so there the letters' own boxes are measured, not what changed in the frame)
        const ink = field === 'from' || field === 'to' ? [Math.min(...now.lines.map((x) => x.x)), Math.min(...now.lines.map((x) => x.y)), Math.max(...now.lines.map((x) => x.x + x.bw)), Math.max(...now.lines.map((x) => x.y + x.bh))] : now.ink;
        if (!ink) fail(id, 'nothing drawn');
        else if (t === 9 && (ink[0] < l - pad || ink[1] < top - pad || ink[2] > r + pad || ink[3] > bot + pad)) fail(id, `ink ${ink.map((v) => v.toFixed(1))} outside ${f.room}`);
        if (size < MIN - 0.01) fail(id, `size ${size.toFixed(2)} under 26 px`);
        if (now.lines.some((x) => x.text.includes('…')) && size > MIN + 0.05) fail(id, `cut at size ${size.toFixed(2)}`);
      }
      if (shots && (['forty', 'word', 'hindiLong', 'hindiPlace'].includes(kind) || WHOLE[field]?.[kind])) {
        mkdirSync(shots, { recursive: true });
        for (const [side, s] of [['before', B], ['after', A]]) writeFileSync(join(shots, `${style}-${field}-${kind}-${side}.png`), Buffer.from((await run(s, 'shot', field, value, type, 9)).split(',')[1], 'base64'));
      }
    }
  }
}

// both route ends at once: they share one size, and neither may take the other under 26 px or onto its side
for (const [style, type] of Object.entries(STYLES)) {
  if (only && only !== style) continue;
  for (const [from, to] of [[PHRASE, 'Thiruvananthapur'], ['Thiruvananthapur', PHRASE], [PHRASE, PHRASE], [PHRASE, 'New York'], [WORD, HINDI]]) {
    const id = `${style} from+to "${from.slice(0, 12)}" "${to.slice(0, 12)}"`;
    const lines = await run(A, 'ends', from, to, type);
    const size = Math.min(...lines.map((l) => l.size));
    if (verbose) console.log(id, lines.map((l) => `${l.text}@${l.size.toFixed(1)}`).join(' / '));
    if (size < MIN - 0.01) fail(id, `size ${size.toFixed(2)} under 26 px`);
    const off = lines.filter((l) => !(l.x >= 43 && l.x + l.w <= 167) && !(l.x >= 193 && l.x + l.w <= 317));
    if (lines.length < 2 || off.length) fail(id, `off its side: ${off.map((l) => `${l.text} ${Math.round(l.x)}+${Math.round(l.w)}`)}`);
  }
}

// typed letter by letter: never larger, never much smaller at once. Main is typed beside it, for the only two ways out:
//  - one step up, to 26 px and no more, at the letter where words that fitted today (under 26 px, in a type style) stop fitting
//    (the one step to two lines is allowed too);
//  - a step down that today's own frames make on words that still fit: the branch must then have main's very sizes, before and after.
let todays = 0;
let ups = 0;
for (const style of only && only !== 'typing' ? [] : ['original', 'handwritten', 'poster']) {
  for (const field of Object.keys(FIELDS)) {
    const extra = field === 'dest' ? [HINDI_PLACE, WHOLE.dest.rishikesh] : Object.values(WHOLE[field] ?? {});
    for (const phrase of [PHRASE, HINDI, 'Goa Thiruvananthapuramkanyakumari beach', WORD, ...extra]) {
      let prev = null;
      let steps = 0;
      let up = 0;
      const trail = [];
      for (let n = 1; n <= phrase.length; n++) {
        const value = phrase.slice(0, n);
        const lines = await run(A, 'lines', field, value, STYLES[style], 9);
        if (!lines.length) continue;
        const was = await run(B, 'lines', field, value, STYLES[style], 9);
        const { w, free } = FIELDS[field];
        const fitted = fitsIn(was, free);
        const now = { size: Math.min(...lines.map((l) => l.size)), rows: lines.length, over: !fitsIn(lines, fitted ? free : w), fitted, was: Math.min(...was.map((l) => l.size)) };
        trail.push(`${n}:${now.size.toFixed(1)}x${now.rows}`);
        const id = `typing ${style} ${field} "${value}"`;
        const set = (all) => JSON.stringify(all.map((l) => [l.text, l.size, Math.round(l.x), Math.round(l.y)]));
        if (fitted && set(lines) !== set(was)) fail(id, `fitted before, now ${set(lines)} for ${set(was)}`);
        if (prev) {
          const step = now.rows > prev.rows;
          if (step) steps++;
          if (now.rows < prev.rows) fail(id, 'back to fewer lines');
          if (now.size > prev.size + 0.01 && !step) {
            if (prev.fitted && !now.fitted && prev.size < MIN && now.size <= MIN + 0.05 && !up++) ups++;
            else fail(id, `larger: ${prev.size.toFixed(1)} to ${now.size.toFixed(1)}`);
          }
          if (now.size < prev.size * 0.8) {
            if (prev.fitted && now.fitted && Math.abs(prev.size - prev.was) < 0.01 && Math.abs(now.size - now.was) < 0.01) todays++;
            else fail(id, `much smaller: ${prev.size.toFixed(1)} to ${now.size.toFixed(1)}`);
          }
        }
        if (now.over) fail(id, 'wider than its place');
        prev = now;
      }
      if (steps > 1) fail(`typing ${style} ${field} ${phrase.slice(0, 12)}`, `${steps} steps to more lines`);
      if (verbose && (phrase === PHRASE || phrase === WORD)) console.log('trail', style, field, trail.join(' '));
    }
  }
}
if (todays || ups) console.log(`typing: ${todays} steps down that main makes too, ${ups} allowed steps up to 26 px`);

for (const x of fresh) await x.server.close();
await A.server.close();
await B.server.close();
await browser.close();
console.log(`${same} frames as before, ${changed} with long words, ${again} rechecked in fresh pages, ${bad} failures`);
process.exit(bad ? 1 : 0);
