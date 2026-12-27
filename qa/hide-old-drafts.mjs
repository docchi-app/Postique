#!/usr/bin/env node
/*
 * Old drafts with Reels, music and Hindi hidden. Drafts made on a build of origin/main are copied (stores `drafts` and `photos`) into a build of this
 * branch that has postique.dev.reels / .music / .hindi all '0'. For each: it opens from Home, the pictures are main's, its words are kept, an edit
 * survives Home and back, and it saves the same files. Main is measured twice the same way, so main 1 against main 2 is the normal noise.
 *   sb   Scrapbook page, 3 slides, 7 photos, one Hindi word typed in      fc   Flash-cut Reel, no song
 *   pd   Photo dump carousel (retired)                                    fcm  the same Reel with a song
 *   hi   Photo dump made by someone who used the app in Hindi, words untouched
 *   tone byhand trip besties wrapped dumpgrid recap    the other retired carousels        beatdump ekdor twelve countdown    the other Reels, no song
 *
 *   git worktree add <dir> origin/main; build both; then, from this folder (two servers):
 *     npx vite preview --port 4173 --strictPort --outDir <branch dist>      npx vite preview --port 4174 --strictPort --outDir <main dist>
 *   node qa/hide-old-drafts.mjs <OUT> sb|pd|fc|fcm|hi|tone|... ...    one or more cases; separate processes may run at the same time
 *   node qa/hide-old-drafts.mjs <OUT> sheet <file.jpg>       one combined picture from OUT
 *   env: URL (branch, 4173), MAIN_URL (4174). Needs ffmpeg and ffprobe. Does NOT import shell-on or drafts-lib: they turn the three switches on.
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const BRANCH = process.env.URL || 'http://localhost:4173';
const MAIN = process.env.MAIN_URL || 'http://localhost:4174';
const root = path.resolve(import.meta.dirname, '..');
const PH = path.join(root, 'public/samples/full');
const photos = fs.readdirSync(PH).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(PH, f));
const [OUT, ...args] = process.argv.slice(2);
if (!OUT || !args.length) {
  console.error('usage: node qa/hide-old-drafts.mjs <OUT> <case...> | sheet <file.jpg>');
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HINDI = 'घर की चाय';
const CASES = {
  sb: { card: /^Scrapbook page$/, tpl: 'w1-scrapbook', n: 7, look: '3 slides', type: { n1: HINDI }, edit: 'title', slides: 3 },
  pd: { card: /^Photo dump$/, n: 8, edit: 0, slides: 0 },
  hi: { card: /^Photo dump$/, n: 8, edit: 0, slides: 0, lang: 'hi' },
  fc: { card: /^Flash-cut/, tpl: 'flashcut', n: 5, edit: 'title', reel: true },
  fcm: { card: /^Flash-cut/, tpl: 'flashcut', n: 5, edit: 'title', reel: true, song: true },
  // Every other design no longer offered (templates/retired.ts) and the other Reels, each with all its photo places filled.
  tone: { tpl: 'w5-tone', n: 17, edit: 'title', slides: 6 },
  byhand: { tpl: 'w5-by-hand', n: 11, edit: 'title', slides: 6 },
  trip: { tpl: 'w1-trip', n: 5, edit: 'title', slides: 5 },
  besties: { tpl: 'w1-besties', n: 5, edit: 'title', slides: 3 },
  wrapped: { tpl: 'w0-wrapped', n: 4, edit: 'title', slides: 5 },
  dumpgrid: { tpl: 'dumpgrid', n: 7, edit: 'label', slides: 2 },
  recap: { tpl: 'monthrecap', n: 6, edit: 'month', slides: 3 },
  beatdump: { tpl: 'w2-beatdump', n: 8, edit: 'title', reel: true },
  ekdor: { tpl: 'w3-ekdor', n: 5, edit: 'sub', reel: true },
  twelve: { tpl: 'w3-wrapped12-reel', n: 13, edit: 'end', reel: true },
  countdown: { tpl: 'countdown', n: 1, edit: 'title', reel: true, side: 'creator' },
};
let bad = 0;
let ran = 0;
const check = (name, ok, extra = '') => {
  ran++;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? ' (' + extra + ')' : ''}`);
};
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The grain tile comes from Math.random once per page load (qa/drafts-export.mjs, seedGrain): seeded here, so two page loads can be byte-equal. */
const seedGrain = () => {
  let on = false;
  let a = 0;
  const real = Math.random;
  Math.random = () => {
    if (!on) return real();
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (const C of [CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].filter(Boolean)) {
    const make = C.prototype.createImageData;
    C.prototype.createImageData = function (...x) {
      if (x[0] === 256 && x[1] === 256) {
        on = true;
        a = 0x9e3779b9;
      }
      return make.apply(this, x);
    };
    const put = C.prototype.putImageData;
    C.prototype.putImageData = function (...x) {
      on = false;
      return put.apply(this, x);
    };
  }
};

/** A phone with an empty profile. `sw`: the value of the three switches ('0' = as people get it on the branch). */
async function phone(browser, base, sw, lang = 'en') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true });
  await ctx.addInitScript(
    ([v, l]) => {
      for (const k of ['reels', 'music', 'hindi']) localStorage.setItem('postique.dev.' + k, v);
      localStorage.setItem('postique.lang', l);
      localStorage.setItem('postique.dev.hooks', '1'); // the canvas then says its moment in data-t
    },
    [sw, lang],
  );
  await ctx.addInitScript(seedGrain);
  await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.head.appendChild(document.createElement('style')).append('.v2-intro{visibility:hidden!important}')));
  await ctx.route('**/music/v1/**', (r) => {
    const f = path.join(root, 'music/v1', path.basename(new globalThis.URL(r.request().url()).pathname));
    return fs.existsSync(f) ? r.fulfill({ contentType: f.endsWith('.m4a') ? 'audio/mp4' : 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  const home = async () => {
    await page.goto(base);
    await page.waitForSelector('.grid .card');
    await sleep(500);
  };
  await home();
  return { ctx, page, errors, home };
}

/** Every record of the drafts database; blobs as base64. */
const dump = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('postique-drafts');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const t = db.transaction(['drafts', 'photos']);
    const all = (s) => new Promise((ok) => (t.objectStore(s).getAll().onsuccess = (e) => ok(e.target.result)));
    const [drafts, pics] = await Promise.all([all('drafts'), all('photos')]);
    const version = db.version;
    db.close();
    const pack = async (o) => {
      const out = {};
      for (const [k, v] of Object.entries(o)) {
        if (v instanceof Blob) {
          const url = await new Promise((ok) => {
            const f = new FileReader();
            f.onload = () => ok(f.result);
            f.readAsDataURL(v);
          });
          out[k] = { __b64: url.slice(url.indexOf(',') + 1), type: v.type };
        } else if (v && typeof v === 'object' && Object.values(v).some((x) => x instanceof Blob)) throw new Error('a nested blob in ' + k);
        else out[k] = v;
      }
      return out;
    };
    return { version, drafts: await Promise.all(drafts.map(pack)), photos: await Promise.all(pics.map(pack)) };
  });

/** Puts main's records into the page's own (app-made) database. */
const restore = (page, data) =>
  page.evaluate(async (data) => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('postique-drafts', data.version);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains('drafts')) r.result.createObjectStore('drafts', { keyPath: 'id' });
        if (!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos', { keyPath: 'id' }).createIndex('draft', 'draftId');
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const open = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.__b64 !== undefined ? new Blob([Uint8Array.from(atob(v.__b64), (c) => c.charCodeAt(0))], { type: v.type }) : v]));
    const t = db.transaction(['drafts', 'photos'], 'readwrite');
    for (const s of ['drafts', 'photos']) for (const o of data[s]) t.objectStore(s).put(open(o));
    await new Promise((ok, no) => {
      t.oncomplete = ok;
      t.onerror = () => no(t.error);
    });
    db.close();
  }, data);

const light = (page) =>
  page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open('postique-drafts');
        r.onsuccess = () => {
          const db = r.result;
          db.transaction('drafts').objectStore('drafts').getAll().onsuccess = (e) => {
            db.close();
            ok(e.target.result.map((d) => ({ tplId: d.tplId, json: d.json, n: d.photoIds.length, snap: !!d.snap })));
          };
        };
      }),
  );
/** Waits until the one draft on disk satisfies `ok`. */
async function onDisk(page, ok) {
  for (let i = 0; i < 60; i++) {
    const d = await light(page);
    if (d.length === 1 && ok(d[0])) return d[0];
    await sleep(250);
  }
  throw new Error('the draft on disk never got there: ' + JSON.stringify(await light(page)).slice(0, 400));
}
const drawn = async (page) => {
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForFunction(() => document.querySelector('.v2-fit .preview-canvas.ready') && !document.querySelector('.h-thumb.loading, .pg-btn.loading'), null, { timeout: 30000 });
  await sleep(900);
};
const picture = (page) => page.locator('.v2-fit canvas:not(.ghost)').first();
/** With reduced motion a Reel plays once and stays on its last frame: waits for it, so two pictures show the same moment. Returns that moment. */
async function atRest(page) {
  let last = '';
  let since = Date.now();
  for (const end = Date.now() + 40000; Date.now() < end; await sleep(100)) {
    const t = await picture(page).getAttribute('data-t');
    if (t !== last) [last, since] = [t, Date.now()];
    else if (t && Date.now() - since > 1000) return t;
  }
  throw new Error('the picture never came to rest');
}
/** Opens a tool by its icon position (works in both languages). A Reel has Music second; Words is then fourth. */
const tool = async (page, i) => {
  const t = page.locator('.v2-bar .v2-tool').nth(i);
  if (!/\bon\b/.test(await t.getAttribute('class'))) await t.click();
  await sleep(500);
};
/** Opens Words, wherever it stands: the first tool that shows text fields. Reels: 3 with Music in the bar, 2 without. */
async function words(page, reel) {
  for (const i of reel ? [3, 2] : [1]) {
    await tool(page, i);
    if (await page.locator('.a-sheet .fields [data-key]').count()) return;
  }
  throw new Error('no Words tool');
}
const field = (page, key) => (typeof key === 'number' ? page.locator('.a-sheet .fields [data-key]').nth(key) : page.locator(`.a-sheet .fields [data-key="${key}"]`));
const values = (page) => page.locator('.a-sheet .fields [data-key]').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.dataset.key, e.value])));
const toHome = async (page) => {
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card', { timeout: 20000 });
  await page.waitForSelector('.dr .dc-open');
  await sleep(600);
};

/** Makes the draft on main, by hand. Returns its records. */
async function make(browser, id) {
  const c = CASES[id];
  const P = await phone(browser, MAIN, '1', 'en');
  const { page } = P;
  if (c.side) {
    await page.evaluate((v) => localStorage.setItem('postique.homeSide', v), c.side);
    await P.home();
  }
  const i = c.card
    ? (await page.locator('.grid .card .card-name').allInnerTexts()).findIndex((t) => c.card.test(t))
    : (await page.locator('.grid .card').evaluateAll((els) => els.map((e) => e.dataset.tid))).indexOf(c.tpl);
  if (i < 0) throw new Error('main does not offer ' + (c.card ?? c.tpl));
  if (c.lang) {
    await P.ctx.addInitScript((l) => localStorage.setItem('postique.lang', l), c.lang);
    await P.home();
  }
  await page.locator('.grid .card').nth(i).click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await sleep(800);
  if (c.look) {
    await tool(page, 2);
    await page.locator('.layouts .layout', { hasText: c.look }).click();
    await sleep(400);
  }
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, c.n));
  await drawn(page);
  if (c.type) {
    await words(page, c.reel);
    for (const [k, v] of Object.entries(c.type)) await field(page, k).fill(v);
  }
  if (c.song) {
    await tool(page, 1);
    await page.locator('.mu-tile').first().click();
    await page.waitForSelector('.mu-track', { timeout: 20000 });
  }
  await onDisk(page, (d) => d.n === c.n && d.snap && (!c.type || d.json.includes(HINDI)) && (!c.song || !!JSON.parse(d.json).reel?.music));
  await sleep(1200);
  await toHome(page);
  const data = await dump(page);
  await P.ctx.close();
  return data;
}

/** Opens the copied draft from Home, looks, saves, edits a word, goes Home and back. */
async function run(browser, id, who, data) {
  const c = CASES[id];
  const branch = who === 'branch';
  const P = await phone(browser, branch ? BRANCH : MAIN, branch ? '0' : '1', c.lang);
  const { page } = P;
  const shot = async (name, loc) => {
    const f = path.join(OUT, `${id}-${who}-${name}.png`);
    await loc.screenshot({ path: f });
    return f;
  };
  const r = { looks: [], files: [] };
  await restore(page, data);
  await P.home();
  await page.waitForSelector('.dr .dc-open');
  r.rows = await page.locator('.dr .dc:not(.broken) .dc-open').count();
  await shot('home', page);
  await page.locator('.dr .dc-open').first().click();
  await drawn(page);
  r.look = await shot('editor', page);
  r.tools = (await page.locator('.v2-bar .v2-tool').allInnerTexts()).join(',');
  r.slides = await page.locator('.a-row .nums .pchip').count();
  await words(page, c.reel);
  r.words = await values(page);
  await shot('words', page);
  // The picture itself, at rest. The first-open tap hints fade on a timer: they are hidden (the stylesheet in phone()).
  r.at = await atRest(page);
  r.looks.push(await shot('fit', picture(page)));

  // Preview and Save.
  await page.locator('.v2-top .v2-preview').click();
  await page.waitForSelector('.pv .preview-canvas.ready');
  await sleep(1000);
  if (!c.reel)
    for (let k = 0; k < r.slides; k++) {
      await page.locator('.pv button').filter({ hasText: new RegExp(`^${k + 1}$`) }).click();
      await sleep(700);
      r.looks.push(await shot('pv' + (k + 1), page.locator('.pv .pv-clip')));
    }
  const want = c.reel ? 1 : r.slides;
  const dls = [];
  page.on('download', (d) => dls.push(d));
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  // The sheet makes the files and downloads them by itself. A MAIN_URL from before that still waits for a Make tap.
  await page.waitForSelector('.sheet-body .result, .sheet-body .making, .sheet-body .primary.wide');
  const asks = (await page.locator('.sheet-body .primary.wide').count()) > 0 && !(await page.locator('.sheet-body .result').count());
  if (asks) {
    await sleep(600);
    r.sheet = (await page.locator('.sheet-body').innerText()).replace(/\n+/g, ' | ');
    // The swipe video is left out: it is a second copy of the same slides. (The second tick; the first is the slides.)
    const ticks = page.locator('button.kind.tick');
    if (!c.reel && (await ticks.count()) > 1 && (await ticks.nth(1).getAttribute('aria-checked')) === 'true') await ticks.nth(1).click();
    await page.locator('.sheet-body .primary.wide').click();
  }
  await page.waitForSelector('.sheet-body .result, .sound-status', { timeout: 180000 });
  await sleep(500);
  if (!asks) r.sheet = (await page.locator('.sheet-body').innerText()).replace(/\n+/g, ' | ');
  r.status = (await page.locator('.sound-status').allInnerTexts()).join(' ').replace(/\n+/g, ' ');
  await shot('made', page);
  if (asks) await page.locator('.sheet-body .secondary.wide').click();
  for (let i = 0; i < 80 && dls.length < want; i++) await sleep(250);
  await sleep(300);
  r.want = want;
  for (const [k, d] of dls.entries()) {
    const f = path.join(OUT, `${id}-${who}-file${k + 1}${path.extname(d.suggestedFilename())}`);
    await d.saveAs(f);
    r.files.push(f);
  }
  await page.locator('.sheet-wrap .ghost').first().click();
  await sleep(600);
  await page.locator('.pv-top button').first().click();
  await sleep(600);

  // One word edited, Home and back.
  await words(page, c.reel);
  const f = field(page, c.edit);
  const key = await f.getAttribute('data-key');
  await f.fill('QA EDIT');
  await onDisk(page, (d) => d.json.includes('QA EDIT'));
  await toHome(page);
  r.disk = await onDisk(page, (d) => d.json.includes('QA EDIT'));
  await page.locator('.dr .dc-open').first().click();
  await drawn(page);
  await words(page, c.reel);
  r.after = await values(page);
  r.key = key;
  if (branch) {
    await atRest(page);
    r.control = await shot('control', picture(page));
  }
  await shot('edited', page);
  r.errors = P.errors;
  await P.ctx.close();
  return r;
}

const raw = (f, vf = []) => execFileSync('ffmpeg', ['-v', 'error', '-i', f, ...vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
/** Largest and mean difference of two pictures, in levels (0..255); null when the sizes differ. */
function diff(a, b, vf) {
  const [x, y] = [raw(a, vf), raw(b, vf)];
  if (x.length !== y.length) return null;
  let max = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    const d = Math.abs(x[i] - y[i]);
    sum += d;
    if (d > max) max = d;
  }
  return { max, mean: sum / x.length };
}
const FW = 270;
const FH = 480;
/** Two videos, frame by frame, at 270x480: the frame counts and the worst frame's mean difference. */
function frames(a, b) {
  const vf = ['-an', '-fps_mode', 'passthrough', '-vf', `scale=${FW}:${FH}`];
  const [x, y] = [raw(a, vf), raw(b, vf)];
  const size = FW * FH * 3;
  let worst = 0;
  let at = 0;
  const n = Math.min(x.length, y.length) / size;
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = k * size; i < (k + 1) * size; i++) s += Math.abs(x[i] - y[i]);
    if (s / size > worst) [worst, at] = [s / size, k];
  }
  return { a: x.length / size, b: y.length / size, worst, at };
}
const probe = (f) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]));
/** The sound of a file as mono 8 kHz samples; null without an audio track. */
function sound(f) {
  if (!probe(f).streams.some((s) => s.codec_type === 'audio')) return null;
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1)));
}
const rms = (s) => Math.sqrt(s.reduce((t, v) => t + v * v, 0) / s.length);
const show = (d) => (d ? `max ${d.max}, mean ${d.mean.toFixed(3)}` : 'sizes differ');

async function one(browser, id) {
  const c = CASES[id];
  const t0 = Date.now();
  const data = await make(browser, id);
  const [m1, m2, b] = await Promise.all(['main1', 'main2', 'branch'].map((w) => run(browser, id, w, data)));
  const say = (n, ok, x) => check(`${id}: ${n}`, ok, x);
  say('made on main, one draft in the copy', data.drafts.length === 1 && (!c.tpl || data.drafts[0].tplId === c.tpl) && data.photos.length === c.n, `${data.drafts[0].tplId}, ${data.photos.length} photos`);
  say('the branch lists it on Home and opens it', b.rows === 1, `tools ${b.tools}; main ${m1.tools}`);
  if (!c.reel) say('same number of slides as main', b.slides === m1.slides && b.slides > 1 && (!c.slides || b.slides === c.slides), `${b.slides} / ${m1.slides}`);
  say('same words as main', JSON.stringify(b.words) === JSON.stringify(m1.words), JSON.stringify(b.words).slice(0, 220));
  if (c.type) say('the Hindi word is still there', b.words.n1 === HINDI && b.after.n1 === HINDI && b.disk.json.includes(HINDI), b.words.n1);
  /*
   * On the screen a photo is drawn a little sharper or softer depending on when its copies were ready (on main too), so the pictures are compared at
   * a quarter of their size, where that is at most about 12 levels. LIMIT is fixed, never taken from the noise. The control (one edited word) must fail it.
   */
  const LIMIT = 24;
  const small = ['-vf', 'scale=iw/4:ih/4:flags=area'];
  const same = (d) => !!d && d.max <= LIMIT && d.mean <= 0.6;
  m1.looks.forEach((f, i) => {
    const [d, n] = [diff(f, b.looks[i], small), diff(f, m2.looks[i], small)];
    say(`preview ${i ? 'slide ' + i : 'in the editor'} looks as on main`, same(d) && same(n), `branch ${show(d)}; main twice ${show(n)}`);
  });
  if (c.reel) say('the Reel comes to rest at the same moment as on main', b.at === m1.at && m1.at === m2.at, `${b.at} s`);
  const ctl = diff(m1.looks[0], b.control, small);
  say('control: the same comparison sees one edited word', !same(ctl), show(ctl));
  say('it saves every file', b.files.length === b.want && m1.files.length === m1.want && m2.files.length === m2.want, `${b.files.length} of ${b.want}`);
  if (!c.reel)
    m1.files.forEach((f, i) => {
      const [x, y, z] = [f, m2.files[i], b.files[i]].map((q) => sha(fs.readFileSync(q)));
      say(`saved picture ${i + 1} is main's, byte for byte`, x === z, `${probe(f).streams[0].width}x${probe(f).streams[0].height}; main twice ${x === y ? 'equal' : 'NOT equal, ' + show(diff(f, m2.files[i]))}${x === z ? '' : '; branch ' + show(diff(f, b.files[i]))}`);
    });
  else {
    const n = frames(m1.files[0], m2.files[0]);
    const d = frames(m1.files[0], b.files[0]);
    say('the saved Reel has the same frames as main', d.a === d.b && d.b > 30 && d.worst <= n.worst + 0.5, `${d.b} / ${d.a} frames, worst frame differs ${d.worst.toFixed(3)} levels; main twice ${n.b} / ${n.a}, ${n.worst.toFixed(3)}`);
    const [s1, s2, sb] = [m1, m2, b].map((r) => sound(r.files[0]));
    if (c.song) {
      const dist = (p, q) => {
        let t = 0;
        for (let i = 0; i < Math.min(p.length, q.length); i++) t += (p[i] - q[i]) ** 2;
        return Math.sqrt(t / Math.min(p.length, q.length));
      };
      say('the saved Reel still has its sound', !!sb && rms(sb) > 200, sb ? `loudness ${rms(sb).toFixed(0)}, ${(sb.length / 8000).toFixed(2)} s; main ${rms(s1).toFixed(0)}, ${(s1.length / 8000).toFixed(2)} s` : 'no audio track');
      if (sb) say("the sound is main's", sb.length === s1.length && dist(s1, sb) <= dist(s1, s2) + 1, `differs ${dist(s1, sb).toFixed(2)}; main twice ${dist(s1, s2).toFixed(2)}`);
      say('the edit kept the song in the draft', JSON.stringify(JSON.parse(b.disk.json).reel) === JSON.stringify(JSON.parse(data.drafts[0].json).reel), JSON.stringify(JSON.parse(b.disk.json).reel));
    } else say('no sound, as on main', !sb && !s1);
    console.log(`     ${id} Save sheet, branch: ${b.sheet.slice(0, 160)} ;; ${b.status}`);
    console.log(`     ${id} Save sheet, main:   ${m1.sheet.slice(0, 160)} ;; ${m1.status}`);
  }
  const rest = (r) => JSON.stringify({ ...r.after, [r.key]: '' });
  say('an edited word is kept after Home and back, the others too', b.after[b.key] === 'QA EDIT' && rest(b) === JSON.stringify({ ...b.words, [b.key]: '' }) && b.disk.n === c.n, `${b.key}`);
  say('0 page errors', b.errors.length === 0, b.errors.slice(0, 2).join(' | '));
  if (m1.errors.length) console.log(`     ${id} errors on main too: ${m1.errors.slice(0, 2).join(' | ')}`);
  console.log(`     ${id} took ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

/** Main next to branch, one row per case, from the pictures in OUT. */
async function sheet(browser, to) {
  const url = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(f).toString('base64');
  let html = '';
  for (const id of Object.keys(CASES)) {
    if (!fs.existsSync(path.join(OUT, `${id}-branch-editor.png`))) continue;
    for (const who of ['main1', 'branch']) {
      const pics = ['home', 'editor', 'words', 'made', 'edited'].map((n) => `${id}-${who}-${n}.png`);
      const file = fs.readdirSync(OUT).filter((f) => f.startsWith(`${id}-${who}-file`) && !f.includes('.frame.')).sort();
      for (const f of file) {
        if (!f.endsWith('.mp4')) pics.push(f);
        else
          for (const s of [0.5, 3, 6]) {
            const g = f.replace('.mp4', `-${s}.frame.jpg`);
            execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(s), '-i', path.join(OUT, f), '-frames:v', '1', '-vf', 'scale=540:-2', path.join(OUT, g)]);
            pics.push(g);
          }
      }
      html += `<h2>${id} · ${who === 'main1' ? 'main' : 'branch, all three hidden'}</h2><div>${pics.slice(0, 9).map((f) => `<img src="${url(path.join(OUT, f))}">`).join('')}</div>`;
    }
  }
  const page = await browser.newPage({ viewport: { width: 1900, height: 800 } });
  await page.setContent(`<style>body{margin:12px;background:#ddd;font:14px sans-serif}h2{font-size:15px;margin:8px 0 4px}div{display:flex;gap:6px}img{height:330px}</style>${html}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
  await page.screenshot({ path: to, type: 'jpeg', quality: 72, fullPage: true });
  console.log('wrote ' + to);
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  if (args[0] === 'sheet') await sheet(browser, args[1]);
  else
    for (const id of args) {
      if (!CASES[id]) throw new Error('unknown case ' + id);
      await one(browser, id).catch((e) => check(`${id}: ran to the end`, false, String(e).slice(0, 500)));
    }
} finally {
  await browser.close();
}
if (args[0] !== 'sheet') console.log(bad ? `\n${bad} FAILED of ${ran}` : `\nPASS hide-old-drafts (${ran} checks)`);
process.exit(bad ? 1 : 0);
