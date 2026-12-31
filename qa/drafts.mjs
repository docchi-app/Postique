#!/usr/bin/env node
/*
 * QA for DRAFTS (autosave on the device, Home "Continue editing", Settings), against a built site:
 *   npx vite build --outDir /tmp/pqA-dist && npx vite preview --outDir /tmp/pqA-dist --port 4180 &
 *   URL=http://localhost:4180 node qa/drafts.mjs            (ONLY=AC1,AC3 runs just those sections; names: AC1 AC2 AC3 AC4 AC5 MISC1 MISC2 ONE)
 *
 *   AC1  a draft restored after a COLD START (persistent profile, context closed and reopened) is pixel-identical
 *   AC2  open + back without a real edit keeps nothing; one real edit makes a draft
 *   AC3  a kill mid-save never corrupts (kill -9 during bursts; a put that dies between the photos and the record)
 *   AC4  records from a newer app / unknown template / damaged json show "can't open"; an old minimal record opens
 *   AC5  private window and out-of-space fallbacks: "Not saved", the failure dialog, Free up space
 *   MISC back / Android back / browser back, Saved ✓, delete + Undo, caps, one record per draft, Home scroll
 *
 * Why Math.random is seeded in AC1: film grain is drawn from it once per page load, so two page loads never match byte for byte even
 * with no drafts involved (a baseline of "open the template, reload, open it again" differs by up to 5/255 in 68k pixels).
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch, readDb, seed, clearDb, addPhotos, tmpProfile, makeChecker, photos, URL_ } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { anyway } from './anyway.mjs';

const { st, check } = makeChecker();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const noteLine = (msg) => console.log(`note ${msg}`);
// An unhandled "Transition was skipped" (View Transitions API: a newer transition replaced a running one) is reported as a note, not counted:
// it is in src/ui/motion.ts (only `finished` is caught), shows up intermittently under load, and loses no data.
const isVT = (e) => /Transition was skipped/.test(e);
const noErr = (L, name) => {
  const vt = L.errors.filter(isVT);
  const rest = L.errors.filter((e) => !isVT(e));
  check(`${name}: 0 page errors`, rest.length === 0, rest.join(' | ').slice(0, 300));
  if (vt.length) noteLine(`${name}: ${vt.length} unhandled "AbortError: Transition was skipped. New ViewTransition started" (intermittent, src/ui/motion.ts transition() does not catch vt.ready)`);
};
const waitFor = async (fn, ms = 6000, every = 250) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      // not yet
    }
    await new Promise((r) => setTimeout(r, every));
  }
  return false;
};
const section = async (name, fn) => {
  if (only.length && !only.includes(name)) return;
  console.log(`\n── ${name} (${Math.round((Date.now() - t0) / 1000)} s)`);
  try {
    await fn();
  } catch (e) {
    check(`${name} ran to the end`, false, String(e?.stack || e).split('\n').slice(0, 3).join(' | '));
  }
};
const shotOf = async (page, name) => OUT && (await page.screenshot({ path: path.join(OUT, name + '.png') }).catch(() => undefined));

/** Opens a template card on Home by its name. */
async function openTpl(page, name) {
  const c = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + U.esc(name) + '$') }) }).first();
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
}
const nativeBack = async (page) => (await page.evaluate(() => window.__capApp.backButton()), U.pause(page, 700));
const editorUp = (page) => page.locator('.editor.v2').count().then((n) => n > 0);
const homeUp = (page) => page.locator('.grid .card').count().then((n) => n > 0);
const draftCount = async (page) => (await readDb(page)).drafts.length;
/** The first word field's key (every template has one) and a way to type into it. */
const editFirstWord = async (page, text) => {
  const k = await U.firstWordKey(page);
  await U.setWord(page, k, text);
  return k;
};
const closeTools = async (page) => {
  if (await page.locator('.v2-bar .v2-tool.on').count()) {
    await page.locator('.v2-bar .v2-tool.on').click();
    await U.pause(page, 450);
  }
};
const diffObj = (a, b) => Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));


// Run against a built site. On the Vite dev server two checks go red with a healthy app: AC1's picture compare (the live preview can end up
// drawing from a photo copy of another size) and MISC2's "updated" time (React's development double-run of effects writes the draft again).
if (!process.env.PQ_CHILD && (await fetch(URL_).then((r) => r.text()).catch(() => '')).includes('/@vite/client'))
  console.log('WARNING: ' + URL_ + ' is the Vite dev server. Red lines in AC1 or MISC2 may be false: npm run build && npx vite preview');

// Sections are independent (each has its own browser and storage), so a plain run spreads them over five processes.
if (!only.length && !process.env.PQ_CHILD) {
  const groups = [['AC1'], ['AC3', 'AC2'], ['AC4', 'AC5'], ['MISC1', 'MISC2'], ['ONE']];
  const results = await Promise.all(
    groups.map(
      (g) =>
        new Promise((res) => {
          const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, ONLY: g.join(','), PQ_CHILD: '1' } });
          let o = '';
          c.stdout.on('data', (d) => (o += d));
          c.stderr.on('data', (d) => (o += d));
          c.on('close', (code) => res({ o, code }));
        }),
    ),
  );
  let n = 0;
  let ok = 0;
  let fail = 0;
  for (const r of results) {
    console.log(r.o.replace(/\n\d+ of \d+ checks passed.*\n?$/, '\n').trimEnd());
    const m = r.o.match(/(\d+) of (\d+) checks passed/);
    if (m) (ok += +m[1]), (n += +m[2]);
    else fail++;
    if (r.code) fail++;
  }
  console.log(`\n${ok} of ${n} checks passed in ${Math.round((Date.now() - t0) / 1000)} s${fail ? ` (${fail} section process(es) failed)` : ''}`);
  process.exit(n - ok || fail ? 1 : 0);
}

/* ═══════════════════════════════════════════════════════════════════ AC1 */
await section('AC1', async () => {
  // Each scenario builds a post, records what is on screen, goes Back; then the profile is closed (a cold start) and every draft is opened.
  const specs = [
    {
      id: 'a', name: 'Album pages', label: 'variable-slide carousel (8 photos, +slide, -slide so 3 are spare, words, crop Top, filter Film)',
      build: async (p) => {
        await U.addPhotosFrom(p, 8, 0);
        await U.addBtn(p).click();
        await U.pause(p, 900);
        await U.goChip(p, 2);
        await U.rmBtn(p).click();
        await U.pause(p, 600);
        await U.setWord(p, 'title', 'QA trip title 2026');
        await U.setCrop(p, 2, 'Top');
        await U.pickFilter(p, 'Film');
      },
      expect: async (p, sum) => sum.chips.length === 7 && /^3 spare/.test(sum.spare.badge) && sum.look.filter === 'Film' && sum.words.some((w) => w === 'title=QA trip title 2026'),
    },
    {
      id: 'b1', name: 'Photo dump story', label: 'story with a layout choice (2nd layout)',
      build: async (p) => {
        await U.addPhotosFrom(p, 4, 8);
        await U.pickLayout(p, 1);
        await editFirstWord(p, 'story words');
        await U.useTool(p, 'look');
      },
      expect: async (p, sum) => sum.look.layout !== null,
    },
    {
      id: 'b2', name: 'Festive card', label: 'story with 8 layouts (5th layout + Vivid filter)',
      build: async (p) => {
        await U.addPhotosFrom(p, 3, 12);
        await U.pickLayout(p, 4);
        await editFirstWord(p, 'Happy festive days');
        await U.pickFilter(p, 'Vivid');
      },
      expect: async (p, sum) => sum.look.filter === 'Vivid',
    },
    {
      id: 'b3', name: 'Photo booth strip', label: 'photo booth strip (Mono filter, words)',
      build: async (p) => {
        await U.addPhotosFrom(p, 4, 16);
        await editFirstWord(p, 'booth words');
        await U.pickFilter(p, 'Mono');
      },
      expect: async (p, sum) => sum.look.filter === 'Mono',
    },
    {
      id: 'c', name: 'Profile puzzle', label: 'puzzle (5 photos, 3-posts layout, Soft filter, sheet at full)',
      build: async (p) => {
        await U.addPhotosFrom(p, 5, 20);
        await U.pickLayout(p, 2);
        await U.pickFilter(p, 'Soft');
        await p.locator('.a-sheet .a-exp[aria-label="More room"]').click();
        await U.pause(p, 700);
      },
      expect: async (p, sum) => sum.sheet === 'full' && sum.look.filter === 'Soft',
    },
    {
      id: 'e', name: 'Birthday', label: 'sample photos only (a word edit, no user photos)',
      build: async (p) => {
        await editFirstWord(p, 'only my words');
      },
      expect: async (p, sum) => sum.count.startsWith('0 of') && sum.words.some((w) => w.endsWith('=only my words')),
    },
  ];

  const compare = async (page, tag, before, after) => {
    const sameSum = JSON.stringify(before.sum) === JSON.stringify(after.sum);
    check(`AC1${tag} structure survives the cold start (photo count, slide chips, spare badge, words, filter, layout, tool, sheet)`, sameSum, sameSum ? `${before.sum.count}; chips ${before.sum.chips.join(',')}; tool ${before.sum.tool}` : 'differs: ' + diffObj(before.sum, after.sum).map((k) => `${k} ${JSON.stringify(before.sum[k])} -> ${JSON.stringify(after.sum[k])}`).join('; '));
    for (const k of ['canvas', 'frame']) {
      const same = before.shots[k].equals(after.shots[k]);
      let extra = `${before.shots[k].length} bytes; settled in ${before.shots.settleMs} ms before, ${after.shots.settleMs} ms after`;
      if (!same) {
        const d = await U.diffPng(page, before.shots[k], after.shots[k]);
        extra = JSON.stringify(d);
        if (OUT) {
          fs.writeFileSync(path.join(OUT, `ac1-${tag}-${k}-before.png`), before.shots[k]);
          fs.writeFileSync(path.join(OUT, `ac1-${tag}-${k}-after.png`), after.shots[k]);
        }
      }
      check(`AC1${tag} preview ${k === 'canvas' ? 'canvas bitmap' : '.v2-prev .preview screenshot'} is byte-identical after the cold start`, same, extra);
    }
  };

  const capture = async (page) => {
    const sum = await U.fullSummary(page);
    const shots = await U.previewShots(page, sum.tool, sum.sheet === 'full');
    await U.pause(page, 700); // the editor state (tool, sheet) is saved 500 ms after it changes
    return { sum, shots };
  };

  // ---- English profile, five post types
  const dir = tmpProfile('ac1');
  const before = {};
  let L = await launch({ dir, reduce: true, init: U.seedRandom });
  await U.goHome(L.page, URL_);
  for (const sp of specs) {
    await openTpl(L.page, sp.name);
    await sp.build(L.page);
    before[sp.id] = await capture(L.page);
    check(`AC1${sp.id} built: ${sp.label}`, await sp.expect(L.page, before[sp.id].sum), JSON.stringify(before[sp.id].sum).slice(0, 220));
    await U.backToHome(L.page);
    if (sp.id === 'a') check('AC1a Back shows the "Saved as draft" toast', await U.waitToast(L.page, /Saved as draft/, 3500));
  }
  const rec0 = await readDb(L.page);
  check('AC1 6 draft records written before the cold start', rec0.drafts.length === specs.length, `${rec0.drafts.length} drafts, ${rec0.photos.length} photos`);
  noErr(L, 'AC1 build session');
  await L.close();

  L = await launch({ dir, reduce: true, init: U.seedRandom }); // a real cold start: new browser process, same profile on disk
  await U.goHome(L.page, URL_);
  check('AC1 after the cold start Home shows 6 "Continue editing" cards', (await U.cards(L.page)) === specs.length, `${await U.cards(L.page)}`);
  for (const sp of specs) {
    await U.openDraftCard(L.page, sp.name);
    const after = await capture(L.page);
    await compare(L.page, sp.id, before[sp.id], after);
    await U.backToHome(L.page);
  }
  const rec1 = await readDb(L.page);
  check('AC1 opening and leaving every draft without an edit adds no records', rec1.drafts.length === specs.length);
  noErr(L, 'AC1 restore session');
  await L.close();

  // ---- Hindi UI + Devanagari word edit
  const dirH = tmpProfile('ac1h');
  const HI = 'नमस्ते दोस्तों, यह मेरी यात्रा है';
  L = await launch({ dir: dirH, lang: 'hi', reduce: true, init: U.seedRandom });
  await U.goHome(L.page, URL_);
  await L.page.locator('.grid .card').nth(0).click();
  await L.page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(L.page, 1200);
  await U.addPhotosFrom(L.page, 3, 24);
  await U.setWord(L.page, 'title', HI);
  await U.pickFilter(L.page, 2);
  const bh = await capture(L.page);
  check('AC1d Hindi UI: the Devanagari word is in the field and the UI is Hindi', bh.sum.words.some((w) => w === 'title=' + HI) && /[ऀ-ॿ]/.test(bh.sum.count), `${bh.sum.count}`);
  await U.backToHome(L.page);
  await L.close();
  L = await launch({ dir: dirH, lang: 'hi', reduce: true, init: U.seedRandom });
  await U.goHome(L.page, URL_);
  await U.openDraftCard(L.page, 0);
  const ah = await capture(L.page);
  await compare(L.page, 'd', bh, ah);
  check('AC1d the Devanagari word is intact after the restore', ah.sum.words.some((w) => w === 'title=' + HI));
  noErr(L, 'AC1d');
  await L.close();
});

/* ═══════════════════════════════════════════════════════════════════ AC2 */
await section('AC2', async () => {
  const L = await launch({});
  const { page } = L;
  await U.goHome(page, URL_);
  const toastsNow = async () => (await U.toasts(page)).join('|');
  // 1. nothing touched
  await openTpl(page, 'Birthday');
  await U.pause(page, 1500);
  await U.backToHome(page);
  let db = await readDb(page);
  check('AC2 open a template, wait, Back: no draft record and no photo copies', db.drafts.length === 0 && db.photos.length === 0, `${db.drafts.length} drafts`);
  check('AC2 ... no "Continue editing" row, no "Saved as draft" toast', (await U.cards(page)) === 0 && !/Saved as draft/.test(await toastsNow()));

  // 2. only tools, detents, slides, Preview, "the same value again"
  await openTpl(page, 'Album pages');
  for (const n of [2, 3, 4, 5, 1]) await U.useTool(page, n);
  const more = page.locator('.a-head .a-exp:not(.a-q)');
  await more.click();
  await U.pause(page, 600);
  const d1 = await U.detent(page);
  await more.click();
  await U.pause(page, 600);
  const d2 = await U.detent(page);
  check('AC2 sheet detents change (half -> full -> half)', d1 === 'full' && d2 === 'half', `${d1} -> ${d2}`);
  for (const i of [2, 3, 4, 1]) await U.goChip(page, i);
  await page.locator('.v2-top .v2-preview').click();
  await U.pause(page, 700);
  await page.locator('.pv-top .v2-back').click();
  await U.pause(page, 500);
  // The value that is already on: tapping the filter that is on, "Reset text" with nothing changed, the example-words chip that is on.
  await U.useTool(page, 'look');
  await page.locator('.a-sheet .filters .filter.on').first().click();
  await U.pause(page, 300);
  await U.useTool(page, 'words');
  await page.locator('.a-sheet .copyset .seg button.on').first().click();
  await U.pause(page, 300);
  await page.locator('.a-sheet button.link', { hasText: /reset text/i }).click();
  await U.pause(page, 300);
  await U.pause(page, 2600); // longer than the 800 ms debounce + the 500 ms editor-state debounce
  db = await readDb(page);
  check('AC2 only tools / detents / slides / Preview / re-tapping the value that is on: still no draft record', db.drafts.length === 0 && db.photos.length === 0, `${db.drafts.length} drafts`);
  await U.backToHome(page);
  check('AC2 ... and Back leaves with no toast and no card', (await U.cards(page)) === 0 && !/Saved as draft/.test(await toastsNow()));

  // Android back, same: nothing kept
  await openTpl(page, 'Birthday');
  for (let i = 0; i < 4 && !(await homeUp(page)); i++) await nativeBack(page);
  await U.pause(page, 500);
  db = await readDb(page);
  check('AC2 Android back from an untouched editor: Home, no draft', (await homeUp(page)) && db.drafts.length === 0);

  // 3. one real edit
  await openTpl(page, 'Birthday');
  const k = await editFirstWord(page, 'my first real edit');
  const rec = await waitFor(async () => (await readDb(page)).drafts[0], 5000, 300);
  check('AC2 one real edit (a word): a draft record exists within 5 s', !!rec && rec.tplId === 'w1-birthday' && JSON.parse(rec.json).text[k] === 'my first real edit', rec ? `${rec.tplId}, status ${rec.status}` : 'none');
  await U.backToHome(page);
  check('AC2 ... and it is on Home as a card', (await U.cards(page)) === 1);
  noErr(L, 'AC2');
  await L.close();
});

/* ═══════════════════════════════════════════════════════════════════ AC3 */
await section('AC3', async () => {
  const dir = tmpProfile('ac3');
  const orphansOf = (db) => {
    const used = new Set(db.drafts.flatMap((d) => d.photoIds));
    return db.photos.filter((p) => !used.has(p.id));
  };
  const kill = async (L) => {
    try {
      execFileSync('pkill', ['-9', '-f', '--', `--user-data-dir=${dir}`], { stdio: 'ignore' });
    } catch {
      // nothing left to kill
    }
    await Promise.race([L.ctx.close().catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]);
    for (const f of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) fs.rmSync(path.join(dir, f), { force: true });
  };
  /** Relaunch invariants. `open` = how many of the newest drafts to open in the editor (all of them when 0 < n < 0 ...). */
  const verify = async (tag, L, { open = 1, titleRe, minRecords = 1 }) => {
    const { page } = L;
    await U.goHome(page, URL_);
    check(`${tag}: Home loads after the kill with 0 page errors`, L.errors.filter((e) => !isVT(e)).length === 0 && (await homeUp(page)), L.errors.join(' | ').slice(0, 200));
    const db0 = await readDb(page);
    const orph0 = orphansOf(db0).length;
    const t = Date.now();
    const cleared = await waitFor(async () => orphansOf(await readDb(page)).length === 0, 7000, 300);
    const took = Date.now() - t;
    const db = await readDb(page);
    check(`${tag}: orphan photos removed within ~6 s of Home being idle`, !!cleared, `${orph0} orphan photo(s) at start, ${orphansOf(db).length} left after ${took} ms`);
    check(`${tag}: at least ${minRecords} record survives and every record is whole (json parses, every listed photo is stored, no empty blob)`,
      db.drafts.length >= minRecords &&
        db.drafts.every((d) => {
          try {
            JSON.parse(d.json);
          } catch {
            return false;
          }
          return d.photoIds.every((id) => db.photos.some((p) => p.id === id && p.size > 0));
        }),
      `${db.drafts.length} records, ${db.photos.length} photos`);
    const titles = db.drafts.map((d) => JSON.parse(d.json).text?.title);
    check(`${tag}: every record's text is one of the complete saves (${titleRe})`, titles.every((x) => titleRe.test(x)), titles.join(','));
    const n = Math.min(open || db.drafts.length, db.drafts.length);
    const order = [...db.drafts].sort((a, b) => b.updated - a.updated);
    let allOpen = true;
    for (let i = 0; i < n; i++) {
      const rec = order[i];
      await U.openDraftCard(page, i);
      const w = await U.words(page);
      const want = JSON.parse(rec.json).text.title;
      const cnt = await page.locator('.v2-sub b').innerText();
      const ok = w.includes('title=' + want) && cnt.startsWith(`${rec.have} of`);
      if (!ok) allOpen = false;
      await U.backToHome(page);
      if (!ok) check(`${tag}: draft ${rec.id} opens equal to its stored record`, false, `editor ${w[0]} / ${cnt} vs record ${want} have ${rec.have}`);
    }
    check(`${tag}: ${n} draft(s) open in the editor showing exactly the stored text and photo count`, allOpen);
    return db;
  };

  // (i) kill -9 in the middle of bursts
  const delays = [0, 0, 900, 3000];
  for (let k = 1; k <= delays.length; k++) {
    const L = await launch({ dir });
    const { page } = L;
    if (k > 1) await verify(`AC3 kill #${k - 1}`, L, { open: 1, titleRe: /^it\d-[ABC]$/ });
    else await U.goHome(page, URL_);
    await openTpl(page, 'Album pages');
    await U.addPhotosFrom(page, 6, k * 3);
    await U.setWord(page, 'title', `it${k}-A`);
    const okA = await waitFor(async () => (await readDb(page)).drafts.some((d) => JSON.parse(d.json).text?.title === `it${k}-A`), 6000, 250);
    if (!okA) check(`AC3 kill #${k}: the first complete save (A) reached the database before the burst`, false);
    // the burst: edit, add photos, edit; then the process is killed
    const base = (await readDb(page)).photos.length;
    await U.setWord(page, 'title', `it${k}-B`);
    await page.locator('input[type=file][multiple]').first().setInputFiles(U.pick(6, k * 3 + 6));
    await U.setWord(page, 'title', `it${k}-C`);
    // #1 and #2 are killed the moment the new photo copies show up in the database (the record is written ~800 ms later: that is the window),
    // #3 and #4 a fixed time after the burst (mid-record, or after it).
    if (k <= 2) await waitFor(async () => (await readDb(page)).photos.length >= base + (k === 1 ? 1 : 6), 8000, 60);
    else await U.pause(page, delays[k - 1]);
    await kill(L);
  }
  const L = await launch({ dir });
  await verify(`AC3 kill #${delays.length}`, L, { open: 0, titleRe: /^it\d-[ABC]$/, minRecords: delays.length });
  noErr(L, 'AC3 kill loop');
  await L.close();

  // (ii) the record write dies after the photos were copied (put on `drafts` throws), then the process is killed
  const dir2 = tmpProfile('ac3b');
  const kill2 = async (LL) => {
    try {
      execFileSync('pkill', ['-9', '-f', '--', `--user-data-dir=${dir2}`], { stdio: 'ignore' });
    } catch {
      // gone
    }
    await Promise.race([LL.ctx.close().catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]);
    for (const f of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) fs.rmSync(path.join(dir2, f), { force: true });
  };
  const brk = () => {
    const orig = IDBObjectStore.prototype.put;
    window.__qaBreak = false;
    IDBObjectStore.prototype.put = function (...a) {
      if (window.__qaBreak && this.name === 'drafts') throw new DOMException('simulated death between the photos and the record', 'AbortError');
      return orig.apply(this, a);
    };
  };
  const B = await launch({ dir: dir2, init: brk });
  await U.goHome(B.page, URL_);
  await openTpl(B.page, 'Album pages');
  await U.addPhotosFrom(B.page, 4, 40);
  await U.setWord(B.page, 'title', 'brk-A');
  await waitFor(async () => (await readDb(B.page)).drafts.some((d) => JSON.parse(d.json).text?.title === 'brk-A'), 6000, 250);
  await B.page.evaluate(() => (window.__qaBreak = true));
  await U.addPhotosFrom(B.page, 3, 50);
  await U.setWord(B.page, 'title', 'brk-B');
  await U.pause(B.page, 2500);
  const dbB = await readDb(B.page);
  check('AC3 break: the photos reached the database but the record write failed (orphans exist, record still brk-A)', orphansOf(dbB).length >= 1 && JSON.parse(dbB.drafts[0].json).text.title === 'brk-A', `${dbB.photos.length} photos stored, ${dbB.drafts[0]?.photoIds.length} listed`);
  check('AC3 break: the editor says "Not saved" meanwhile', (await B.page.locator('.v2-sig.err').count()) === 1);
  await kill2(B);
  const C = await launch({ dir: dir2 });
  const dbC = await verify('AC3 break', C, { open: 1, titleRe: /^brk-A$/ });
  check('AC3 break: the draft is the last complete save (brk-A, 4 photos)', dbC.drafts.length === 1 && dbC.drafts[0].photoIds.length === 4 && dbC.photos.length === 4, `${dbC.drafts[0]?.photoIds.length} listed, ${dbC.photos.length} stored`);
  noErr(C, 'AC3 break');
  await C.close();
});

/* ═══════════════════════════════════════════════════════════════════ AC4 */
await section('AC4', async () => {
  const L = await launch({});
  const { page } = L;
  await U.goHome(page, URL_);
  await seed(page, [
    { id: 'new99', tplId: 'w1-trip', v: 99, updatedAgo: 10 },
    { id: 'unk1', tplId: 'no-such-template', updatedAgo: 20, snap: false },
    { id: 'dmg1', tplId: 'w1-trip', json: '{"v":1,"tpl":"w1-trip","raw":[{"p":"x"', updatedAgo: 30 },
    { id: 'old1', tplId: 'w0-dump', json: JSON.stringify({ v: 1, tpl: 'w0-dump', raw: [], filter: 'film' }), updatedAgo: 40 },
    { id: 'ok1', tplId: 'w1-trip', status: 'saved', updatedAgo: 50 },
  ]);
  await page.reload();
  await page.waitForSelector('.dr .dc');
  await U.pause(page, 600);
  check('AC4 Home shows 5 cards with this mix and 0 page errors', (await U.cards(page)) === 5 && L.errors.length === 0, `${await U.cards(page)} cards ${L.errors.join('|').slice(0, 150)}`);
  check('AC4 v:99 (newer app) and unknown template are "Can\'t open" cards with a Delete button', (await page.locator('.dc.broken').count()) === 2 && (await page.locator('.dc.broken .dc-x').count()) === 2, `${await page.locator('.dc.broken').count()} broken`);
  const why = await page.locator('.dc.broken .m').allInnerTexts();
  const ttl = await page.locator('.dc.broken .n').allInnerTexts();
  check('AC4 the newer one is titled "Needs app update", the unknown one "Can\'t open this draft" with "Older app version" (one look, S12)', ttl[0] === 'Needs app update' && ttl[1] === "Can't open this draft" && why[1] === 'Older app version', ttl.join(' / ') + ' | ' + why.join(' / '));
  check('AC4 the damaged-json draft still looks normal until it is tapped', (await page.locator('.dc[data-draft=dmg1]:not(.broken)').count()) === 1);
  await page.locator('.dc[data-draft=dmg1] .dc-open').click();
  const t = await U.waitToast(page, /couldn't be opened/, 6000);
  await U.pause(page, 500);
  check('AC4 tapping the damaged draft: toast "That draft couldn\'t be opened.", editor does not open, the card turns into Can\'t open', t && !(await editorUp(page)) && (await page.locator('.dc.broken[data-draft=dmg1]').count()) === 1);
  check('AC4 ... and Home still works (history intact: no editor, no Settings)', (await homeUp(page)) && (await page.locator('.settings').count()) === 0);
  // the minimal old-format record opens with defaults
  await U.openDraftCard(page, 'Photo dump');
  const sum = await U.summary(page);
  await U.useTool(page, 'words');
  const w = await U.words(page);
  await U.useTool(page, 'look');
  const look = await U.lookState(page);
  check('AC4 minimal old record {v:1,tpl,raw:[],filter} opens: right template, 4 slides, no photos, filter Film, template default words', sum.title === 'Photo dump' && sum.chips.length === 4 && sum.count.startsWith('0 of') && look.filter === 'Film' && w.includes('title=the month, mostly'), `${sum.title} ${sum.count} filter ${look.filter} words ${w.slice(0, 2).join(',')}`);
  await U.backToHome(page);
  // delete on a broken card + Undo
  const before = await readDb(page);
  await page.locator('.dc.broken[data-draft=new99] .dc-x').click();
  await U.pause(page, 400);
  check('AC4 Delete on a broken card removes it from Home at once and shows the Undo toast', (await page.locator('.dc[data-draft=new99]').count()) === 0 && (await U.toasts(page)).some((x) => /Draft deleted/.test(x)));
  await page.locator('.undo-toast.show button').click();
  await U.pause(page, 400);
  check('AC4 Undo brings the broken card back and nothing was removed from the database', (await page.locator('.dc.broken[data-draft=new99]').count()) === 1 && (await readDb(page)).drafts.length === before.drafts.length);
  await page.locator('.dc.broken[data-draft=new99] .dc-x').click();
  await U.pause(page, 5800);
  const after = await readDb(page);
  check('AC4 Delete again and wait 5 s: the record is really gone, the other 4 stay', !after.drafts.some((d) => d.id === 'new99') && after.drafts.length === before.drafts.length - 1, `${after.drafts.length} left`);
  // Settings list copes with the same mix
  await page.locator('.gb').click();
  await page.locator('.setrow').first().click();
  await page.waitForSelector('.dm');
  const rows = await page.locator('.dm-row .tx b').allInnerTexts();
  check('AC4 Settings > Drafts lists them too ("Can\'t open this draft" rows) with 0 page errors', rows.filter((r) => /Can't open|Needs app update/.test(r)).length === 2 && L.errors.length === 0, rows.join(' | '));
  noErr(L, 'AC4');
  await L.close();
});

/* ═══════════════════════════════════════════════════════════════════ AC5 */
await section('AC5', async () => {
  // (i) private window: IndexedDB refuses to open (two ways browsers do it)
  const variants = [
    ['open() throws', () => (IDBFactory.prototype.open = function () { throw new DOMException('The operation is insecure.', 'SecurityError'); })],
    ['open() request fires an error', () => (IDBFactory.prototype.open = function () { const r = {}; setTimeout(() => { Object.defineProperty(r, 'error', { value: new DOMException('denied', 'UnknownError') }); r.onerror && r.onerror(new Event('error')); }, 20); return r; })],
  ];
  for (const [label, init] of variants) {
    const L = await launch({ init });
    const { page } = L;
    await U.goHome(page, URL_);
    check(`AC5i [${label}] Home loads, no drafts row, no errors`, (await homeUp(page)) && (await U.cards(page)) === 0 && L.errors.length === 0, L.errors.join('|').slice(0, 150));
    await openTpl(page, 'Birthday');
    await editFirstWord(page, 'private window');
    const err = await waitFor(() => page.locator('.v2-sig.err').count(), 6000, 250);
    check(`AC5i [${label}] the editor shows "Not saved" (.v2-sig.err)`, !!err);
    await page.locator('.v2-sig.err button').first().click();
    await U.pause(page, 300);
    const note = await page.locator('.v2-sig-note').innerText().catch(() => '');
    check(`AC5i [${label}] its note is the generic one (not "out of space")`, /could not be saved on this phone/.test(note) && !/out of space/.test(note), note.replace(/\n/g, ' / '));
    if (/Free up space/.test(note)) noteLine(`AC5i [${label}]: the generic "Not saved" note still offers "Free up space", which cannot help when the browser refuses storage`);
    await page.locator('.v2-top .v2-back').click();
    await U.pause(page, 700);
    const dlg = page.locator('[role=dialog].note');
    const txt = await dlg.innerText().catch(() => '');
    const btns = await dlg.locator('button').allInnerTexts().catch(() => []);
    check(`AC5i [${label}] Back opens the failure dialog with the private-window text`, /Couldn't save your draft/.test(txt) && /doesn't allow saving drafts/.test(txt), txt.replace(/\n/g, ' / ').slice(0, 160));
    check(`AC5i [${label}] its buttons are Keep editing and Discard only`, btns.join('|') === 'Keep editing|Discard', btns.join('|'));
    await dlg.locator('button', { hasText: 'Keep editing' }).click();
    await U.pause(page, 500);
    check(`AC5i [${label}] Keep editing stays in the editor`, (await editorUp(page)) && (await dlg.count()) === 0);
    await closeTools(page);
    await nativeBack(page);
    check(`AC5i [${label}] Android back asks the same way`, (await dlg.count()) === 1);
    await nativeBack(page); // the dialog treats back as "Keep editing"
    check(`AC5i [${label}] ... and a second back means Keep editing`, (await dlg.count()) === 0 && (await editorUp(page)));
    await page.locator('.v2-top .v2-back').click();
    await U.pause(page, 600);
    await dlg.locator('button', { hasText: 'Discard' }).click();
    await U.pause(page, 800);
    check(`AC5i [${label}] Discard leaves to Home`, (await homeUp(page)) && !(await editorUp(page)));
    noErr(L, `AC5i [${label}]`);
    await L.close();
  }

  // (ii) out of space
  const quotaAsync = () => {
    // What a full disk does: the request is accepted, then the transaction aborts with QuotaExceededError. Cleared once a draft is deleted.
    window.__qaQuota = false;
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) {
      const r = put.apply(this, a);
      if (window.__qaQuota && this.name === 'photos') {
        const t = this.transaction;
        Object.defineProperty(t, 'error', { get: () => new DOMException('The quota has been exceeded.', 'QuotaExceededError') });
        queueMicrotask(() => t.abort());
      }
      return r;
    };
    const del = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function (...a) {
      if (this.name === 'drafts') window.__qaQuota = false; // space was freed
      return del.apply(this, a);
    };
  };
  const quotaSync = () => {
    window.__qaQuota = false;
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) {
      if (window.__qaQuota && this.name === 'drafts') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return put.apply(this, a);
    };
    const del = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function (...a) {
      if (this.name === 'drafts') window.__qaQuota = false;
      return del.apply(this, a);
    };
  };
  for (const [label, init, how] of [['photos put aborts with QuotaExceededError', quotaAsync, 'photos'], ['drafts put() throws QuotaExceededError', quotaSync, 'word']]) {
    const L = await launch({ init });
    const { page } = L;
    await U.goHome(page, URL_);
    await seed(page, [
      { id: 'big1', tplId: 'w1-trip', bytes: 60 * 1048576, updatedAgo: 90 },
      { id: 'small1', tplId: 'w0-dump', bytes: 2 * 1048576, updatedAgo: 30 },
    ]);
    await page.reload();
    await page.waitForSelector('.dr .dc');
    await openTpl(page, 'Album pages');
    await page.evaluate(() => (window.__qaQuota = true));
    if (how === 'photos') await U.addPhotosFrom(page, 3, 60);
    else await editFirstWord(page, 'no room');
    const err = await waitFor(() => page.locator('.v2-sig.err').count(), 7000, 250);
    check(`AC5ii [${label}] the editor shows "Not saved"`, !!err);
    await page.locator('.v2-sig.err button').first().click();
    await U.pause(page, 300);
    const note = await page.locator('.v2-sig-note').innerText().catch(() => '');
    check(`AC5ii [${label}] the note says the phone is out of space and offers "Free up space"`, /out of space/.test(note) && /Free up space/.test(note), note.replace(/\n/g, ' / '));
    await page.locator('.v2-top .v2-back').click();
    await U.pause(page, 700);
    const dlg = page.locator('[role=dialog].note');
    const btns = await dlg.locator('button').allInnerTexts().catch(() => []);
    const txt = await dlg.innerText().catch(() => '');
    check(`AC5ii [${label}] Back opens the failure dialog with the out-of-space text and Keep editing / Free up space / Discard`, /Couldn't save your draft/.test(txt) && /out of space/.test(txt) && btns.join('|') === 'Keep editing|Free up space|Discard', btns.join('|') + ' :: ' + txt.replace(/\n/g, ' / ').slice(0, 100));
    await dlg.locator('button', { hasText: 'Free up space' }).click();
    await page.waitForSelector('.settings .dm', { timeout: 5000 });
    await U.pause(page, 500);
    const ban = await page.locator('.free-ban').count();
    const sel = await page.locator('.dm-act .primary').count();
    const first = await page.locator('.dm-row .tx').first().innerText();
    check(`AC5ii [${label}] Free up space opens Settings > Drafts in select mode, with the banner, biggest draft first`, ban === 1 && sel === 1 && /Trip/.test(first) && /60 MB/.test(first), first.replace(/\n/g, ' '));
    await page.locator('.dm-row .dm-main').first().click();
    await page.locator('.dm-act .primary').click();
    await U.pause(page, 500);
    check(`AC5ii [${label}] deleting it shows the Undo toast and the row leaves the list`, (await U.toasts(page)).some((x) => /Draft deleted/.test(x)) && (await page.locator('.dm-row').count()) === 1);
    await page.locator('.st-top .ib').click(); // back to the editor (this also commits the delete)
    await U.pause(page, 600);
    check(`AC5ii [${label}] back in the editor, the post is still there`, await editorUp(page));
    const saved = await waitFor(async () => /Saved/.test(await page.locator('.v2-sig:not(.err)').innerText().catch(() => '')), 9000, 150);
    const stillErr = await page.locator('.v2-sig.err').count();
    check(`AC5ii [${label}] after the delete the retry succeeds on its own (indicator turns to Saved, within 9 s, no further edit)`, !!saved, saved ? 'Saved' : stillErr ? 'indicator still says "Not saved"' : 'no indicator');
    // whatever happened, the next edit must save
    await editFirstWord(page, 'now there is room');
    const rec = await waitFor(async () => (await readDb(page)).drafts.some((d) => d.tplId === 'w5-album'), 6000, 250);
    check(`AC5ii [${label}] the next edit saves the post (record in the database)`, !!rec);
    noErr(L, `AC5ii [${label}]`);
    await L.close();
  }
});

/* ═══════════════════════════════════════════════════════════════════ MISC1: leaving, Settings, Saved ✓ */
await section('MISC1', async () => {
  const L = await launch({});
  const { page } = L;
  const dlgUp = () => page.locator('[role=dialog].note').count();
  await U.goHome(page, URL_);
  // back arrow = silent save + toast
  await openTpl(page, 'Birthday');
  await editFirstWord(page, 'back arrow test');
  await closeTools(page);
  await page.locator('.v2-top .v2-back').click();
  await U.pause(page, 150);
  const sawDlg = (await dlgUp()) > 0;
  const toast1 = await U.waitToast(page, /^Saved as draft$/, 3000);
  await page.waitForSelector('.grid .card');
  check('MISC back arrow: leaves at once with no dialog, toast "Saved as draft", Home shows the card', !sawDlg && toast1 && (await homeUp(page)) && (await U.cards(page)) === 1);
  check('MISC ... the record is in the database', (await readDb(page)).drafts.length === 1);

  // Android back from the editor goes one step at a time (decision B3): the keyboard, the selected words, the tool sheet, then Home with a silent save.
  await U.openDraftCard(page, 0);
  await U.useTool(page, 'words');
  await editFirstWord(page, 'android back test');
  const step = async () => ({
    editor: await editorUp(page),
    typing: await page.evaluate(() => !!document.activeElement?.matches('input, textarea')),
    picked: (await page.locator('.a-sheet .field.cur').count()) > 0,
    sheet: (await page.locator('.a-sheet.half, .a-sheet.full').count()) > 0,
  });
  const steps = [await step()];
  for (let i = 0; i < 3; i++) {
    await nativeBack(page);
    steps.push(await step());
  }
  const is = (s, typing, picked, sheet) => s.editor && s.typing === typing && s.picked === picked && s.sheet === sheet;
  const told = steps.map((s) => `${+s.editor}${+s.typing}${+s.picked}${+s.sheet}`).join(' ');
  check('MISC Android back from the editor, while typing: 1st press puts the keyboard away, 2nd lets the words go, 3rd closes the tool sheet, the editor stays', is(steps[0], true, true, true) && is(steps[1], false, true, true) && is(steps[2], false, false, true) && is(steps[3], false, false, false), `editor/typing/picked/sheet ${told}`);
  // The first leave's toast must be gone, or it would pass for this one's.
  const quiet = !(await U.toasts(page)).some((t) => /^Saved as draft$/.test(t));
  await nativeBack(page);
  const toast2 = await U.waitToast(page, /^Saved as draft$/, 3000);
  check('MISC ... and the 4th leaves to Home with the "Saved as draft" toast, no dialog', quiet && (await homeUp(page)) && !(await editorUp(page)) && toast2 && (await dlgUp()) === 0, `quiet before=${quiet} toast=${toast2}`);
  const rec = (await readDb(page)).drafts[0];
  check('MISC ... and the edit made just before the press was saved', JSON.parse(rec.json).text.title === 'android back test' || Object.values(JSON.parse(rec.json).text).includes('android back test'));

  // Settings: Android back one level at a time
  await page.locator('.gb').click();
  await U.pause(page, 500);
  check('MISC the gear on Home opens Settings', (await page.locator('.settings').count()) === 1 && /Settings/.test(await page.locator('.settings h1').innerText()));
  await nativeBack(page);
  check('MISC Android back from Settings returns to Home', (await page.locator('.settings').count()) === 0 && (await homeUp(page)));
  await page.locator('.gb').click();
  await U.pause(page, 400);
  await page.locator('.setrow').first().click();
  await page.waitForSelector('.dm');
  check('MISC Settings > Drafts shows the manager', /Drafts/.test(await page.locator('.settings h1').innerText()));
  await nativeBack(page);
  const lvl1 = (await page.locator('.dm').count()) === 0 && (await page.locator('.settings').count()) === 1 && /Settings/.test(await page.locator('.settings h1').innerText());
  await nativeBack(page);
  check('MISC Android back from Settings > Drafts: one level to Settings, then Home', lvl1 && (await page.locator('.settings').count()) === 0 && (await homeUp(page)));

  // Browser back
  await page.locator('.gb').click();
  await U.pause(page, 400);
  await page.goBack();
  await U.pause(page, 600);
  check('MISC browser back from Settings returns to Home', (await page.locator('.settings').count()) === 0 && (await homeUp(page)));
  await page.locator('.gb').click();
  await U.pause(page, 300);
  await page.locator('.setrow').first().click();
  await page.waitForSelector('.dm');
  await page.goBack();
  await U.pause(page, 500);
  const l1 = (await page.locator('.settings').count()) === 1 && (await page.locator('.dm').count()) === 0;
  await page.goBack();
  await U.pause(page, 500);
  check('MISC browser back from Settings > Drafts: one level to Settings, then Home', l1 && (await page.locator('.settings').count()) === 0 && (await homeUp(page)));
  // See all
  await seed(page, [{ id: 'sa1', tplId: 'w0-dump', updatedAgo: 400 }]);
  await page.reload();
  await page.waitForSelector('.dr .dc');
  await page.locator('.dr-h button').click();
  await page.waitForSelector('.dm');
  check('MISC "See all" opens Settings > Drafts (2 drafts listed)', (await page.locator('.dm-row').count()) === 2);
  // open a draft from Settings > Drafts
  await page.locator('.dm-row .dm-main').first().click();
  await page.waitForSelector('.editor.v2', { timeout: 15000 });
  await U.pause(page, 1200);
  check('MISC opening a draft from Settings > Drafts shows the editor and closes Settings', (await editorUp(page)) && (await page.locator('.settings').count()) === 0);
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 700);
  check('MISC ... Back from it lands on the Drafts list it was opened from', (await page.locator('.settings .dm').count()) === 1 && !(await editorUp(page)));
  await page.goBack();
  await U.pause(page, 500);
  check('MISC ... and one more Back on Home (no stale Settings page)', (await homeUp(page)) && (await page.locator('.settings').count()) === 0 && !(await editorUp(page)));
  noErr(L, 'MISC1 leaving + Settings');
  await L.close();

  // Saved ✓ after an export, back to unfinished after another edit
  const S = await launch({});
  const sp = S.page;
  await U.goHome(sp, URL_);
  await openTpl(sp, 'Birthday');
  await U.addPhotosFrom(sp, 5, 70);
  const k = await editFirstWord(sp, 'to be exported');
  await sp.locator('.v2-top .v2-preview').click();
  await U.pause(sp, 600);
  // "Save to phone" makes the file and saves it with no second tap.
  const download = sp.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  await sp.locator('.pv-actions .primary').click();
  await anyway(sp);
  await sp.waitForSelector('.sheet .result', { timeout: 60000 });
  const dl = await download;
  check('MISC "Save to phone" in the web build downloads a file', !!dl, dl ? dl.suggestedFilename() : 'no download');
  const marked = await waitFor(async () => (await readDb(sp)).drafts[0]?.status === 'saved', 15000, 300);
  check('MISC after the export the draft record has status "saved"', !!marked);
  await sp.locator('.sheet .ghost').first().click();
  await U.pause(sp, 500);
  await sp.locator('.pv-top .v2-back').click();
  await U.pause(sp, 500);
  await sp.locator('.v2-top .v2-back').click();
  await sp.waitForSelector('.grid .card');
  await U.pause(sp, 500);
  check('MISC Home card now says "Saved ✓" (and no "Saved as draft" toast: nothing is unfinished)', (await sp.locator('.dr .dc .m.ok', { hasText: 'Saved ✓' }).count()) === 1 && !(await U.toasts(sp)).some((x) => /Saved as draft/.test(x)));
  await U.openDraftCard(sp, 0);
  await U.pause(sp, 300);
  check('MISC opening the Saved ✓ draft keeps it Saved ✓ (open alone is no edit)', (await readDb(sp)).drafts[0].status === 'saved');
  await U.setWord(sp, k, 'edited after export');
  const back = await waitFor(async () => (await readDb(sp)).drafts[0]?.status === 'draft', 6000, 250);
  check('MISC another edit turns it back to "draft"', !!back);
  await U.backToHome(sp);
  check('MISC ... Home card shows the unfinished line again, not Saved ✓; still ONE record', (await sp.locator('.dr .dc .m.ok').count()) === 0 && (await readDb(sp)).drafts.length === 1);
  noErr(S, 'MISC1 Saved ✓');
  await S.close();
});

/* ═══════════════════════════════════════════════════════════════════ MISC2: delete, caps, one record, scroll */
await section('MISC2', async () => {
  const L = await launch({});
  const { page } = L;
  const reload = async () => {
    await page.reload();
    await page.waitForSelector('.grid .card');
    await U.pause(page, 600);
  };
  const reset = async (items) => {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('postique-drafts'); q.onsuccess = q.onerror = q.onblocked = () => r(1); }));
    await page.reload();
    await page.waitForSelector('.grid .card');
    if (items) await seed(page, items);
    await reload();
  };
  const ids = async () => (await readDb(page)).drafts.map((d) => d.id).sort();

  // delete + Undo from the card menu
  await reset([{ id: 'd1', tplId: 'w1-trip', updatedAgo: 10 }, { id: 'd2', tplId: 'w0-dump', updatedAgo: 20 }, { id: 'd3', tplId: 'dump', updatedAgo: 30 }]);
  await page.locator('.dc[data-draft=d2] .dc-m').click();
  await page.locator('.dc-menu button').click();
  await U.pause(page, 400);
  check('MISC card menu Delete: the card leaves Home at once and the toast "Draft deleted · Undo" shows', (await U.cards(page)) === 2 && (await U.toasts(page)).some((x) => /Draft deleted/.test(x)));
  await page.locator('.undo-toast.show button').click();
  await U.pause(page, 500);
  check('MISC Undo brings it back (3 cards) and the database never lost it', (await U.cards(page)) === 3 && (await ids()).join() === 'd1,d2,d3');
  await page.locator('.dc[data-draft=d2] .dc-m').click();
  await page.locator('.dc-menu button').click();
  await U.pause(page, 5900);
  check('MISC without Undo, the record is really deleted after 5 s', (await ids()).join() === 'd1,d3');
  // Settings: per-row, select N, delete all, each with Undo
  await page.locator('.gb').click();
  await page.locator('.setrow').first().click();
  await page.waitForSelector('.dm');
  await page.locator('.dm-more').first().click();
  await page.locator('.dm-menu button').click();
  await U.pause(page, 400);
  check('MISC Settings per-row menu Delete hides the row and shows Undo', (await page.locator('.dm-row').count()) === 1 && (await page.locator('.undo-toast.show').count()) === 1);
  await page.locator('.undo-toast.show button').click();
  await U.pause(page, 400);
  check('MISC ... Undo restores the row', (await page.locator('.dm-row').count()) === 2);
  await page.locator('.dlink', { hasText: /^Select$/ }).click();
  await page.locator('.dlink', { hasText: /Select all/ }).click();
  const lbl = await page.locator('.dm-act .primary').innerText();
  await page.locator('.dm-act .primary').click();
  await U.pause(page, 400);
  check('MISC Select all + "Delete 2 selected": both rows leave, toast "2 drafts deleted" with Undo', lbl === 'Delete 2 selected' && (await page.locator('.dm-row').count()) === 0 && (await U.toasts(page)).some((x) => /2 drafts deleted/.test(x)), lbl);
  await page.locator('.undo-toast.show button').click();
  await U.pause(page, 400);
  await page.locator('.dlink', { hasText: /^Done$/ }).click();
  check('MISC Undo brings both back', (await page.locator('.dm-row').count()) === 2 && (await ids()).length === 2);
  await page.locator('.del-all').click();
  await U.pause(page, 300);
  check('MISC "Delete all drafts" asks first (confirm dialog, nothing deleted yet)', (await page.locator('[role=dialog].note').count()) === 1 && (await page.locator('.dm-row').count()) === 2);
  await page.locator('[role=dialog].note button', { hasText: 'Cancel' }).click();
  await U.pause(page, 300);
  check('MISC Cancel keeps everything', (await page.locator('.dm-row').count()) === 2 && (await page.locator('[role=dialog].note').count()) === 0);
  await page.locator('.del-all').click();
  await page.locator('[role=dialog].note button', { hasText: 'Delete all' }).click();
  await U.pause(page, 500);
  check('MISC Delete all: list empties, toast "All drafts deleted" with Undo', (await page.locator('.dm-row').count()) === 0 && (await U.toasts(page)).some((x) => /All drafts deleted/.test(x)));
  await page.locator('.undo-toast.show button').click();
  await U.pause(page, 500);
  check('MISC Undo restores all drafts and the database still has them', (await page.locator('.dm-row').count()) === 2 && (await ids()).length === 2);
  await page.locator('.del-all').click();
  await page.locator('[role=dialog].note button', { hasText: 'Delete all' }).click();
  await U.pause(page, 5900);
  check('MISC Delete all without Undo: database is empty after 5 s', (await ids()).length === 0 && (await readDb(page)).photos.length === 0);

  // caps
  const ten = (n, extra = () => ({})) => Array.from({ length: n }, (_, i) => ({ id: 'c' + (i + 1), tplId: i % 2 ? 'w1-trip' : 'w0-dump', updatedAgo: (i + 1) * 10, photoIds: ['x'], ...extra(i + 1) }));
  // A: 10 unfinished -> picker; Delete & continue
  await reset(ten(10));
  await openTpl(page, 'Album pages');
  await editFirstWord(page, 'cap A');
  const picker = await waitFor(() => page.locator('.cap-list').count(), 6000, 200);
  const radios = await page.locator('.cap-list button[role=radio]').count();
  check('MISC 10 unfinished drafts + first edit of a new post: the picker (.cap-list) lists all 10, oldest first', !!picker && radios === 10);
  const goDisabled = await page.locator('.note.cap .primary').isDisabled();
  await page.locator('.cap-list button[role=radio]').first().click();
  await page.locator('.note.cap .primary', { hasText: 'Delete & continue' }).click();
  const t1 = await U.waitToast(page, /Draft deleted\. This post will be saved as a draft\./, 4000);
  const stored = await waitFor(async () => (await readDb(page)).drafts.length === 10 && (await ids()).includes('c10') === false, 7000, 300);
  check('MISC picker: "Delete & continue" is disabled until one is picked, then deletes the chosen (oldest) draft, toasts, and the new post is saved (still 10 records)', goDisabled && t1 && !!stored, `disabled=${goDisabled} toast=${t1} ids=${(await ids()).join()}`);
  await U.backToHome(page);
  // B: Don't save this one
  await reset(ten(10));
  await openTpl(page, 'Album pages');
  await editFirstWord(page, 'cap B');
  await waitFor(() => page.locator('.cap-list').count(), 6000, 200);
  await page.locator('.note.cap .secondary', { hasText: "Don't save this one" }).click();
  await U.pause(page, 600);
  const chip = await page.locator('.ns-chip').innerText().catch(() => '');
  await editFirstWord(page, 'cap B again');
  await U.pause(page, 2500);
  const idsB = await ids();
  check('MISC picker: "Don\'t save this one" shows the "Not saved as a draft" chip, no indicator, nothing new stored after more edits', chip === 'Not saved as a draft' && idsB.length === 10 && (await page.locator('.v2-sig').count()) === 0, `${chip}; ${idsB.length} records`);
  await page.locator('.v2-top .v2-back').click();
  await U.pause(page, 700);
  const dtxt = await page.locator('[role=dialog].note').innerText().catch(() => '');
  check('MISC ... Back on that post asks "Discard your changes?"', /Discard your changes\?/.test(dtxt), dtxt.replace(/\n/g, ' / ').slice(0, 80));
  await page.locator('[role=dialog].note button', { hasText: 'Discard' }).click();
  await U.pause(page, 800);
  check('MISC ... Discard leaves to Home; the 10 drafts are untouched, no toast', (await homeUp(page)) && (await ids()).join() === ten(10).map((x) => x.id).sort().join() && !(await U.toasts(page)).some((x) => /Saved as draft/.test(x)));
  // C: oldest Saved ✓ goes quietly
  await reset(ten(10, (i) => (i === 9 || i === 8 ? { status: 'saved' } : {})));
  await openTpl(page, 'Album pages');
  await editFirstWord(page, 'cap C');
  const t3 = await U.waitToast(page, /Oldest saved draft removed to make room/, 6000);
  await U.pause(page, 2500);
  const idsC = await ids();
  check('MISC full with Saved ✓ drafts: the OLDEST Saved ✓ one (c9, not the older unfinished c10) is removed quietly with a toast, no picker, new post saved', t3 && !idsC.includes('c9') && idsC.includes('c10') && idsC.includes('c8') && idsC.length === 10 && (await page.locator('.cap-list').count()) === 0, idsC.join());
  await U.backToHome(page);

  // D: the size cap (about 400 MB) uses the same picker, with the size wording
  await reset([1, 2, 3, 4].map((i) => ({ id: 'z' + i, tplId: i % 2 ? 'w1-trip' : 'w0-dump', bytes: 101 * 1048576, updatedAgo: i * 10, photoIds: ['x'] })));
  await openTpl(page, 'Album pages');
  await editFirstWord(page, 'cap D');
  const pickerD = await waitFor(() => page.locator('.cap-list').count(), 6000, 200);
  const bodyD = await page.locator('.note.cap p').first().innerText().catch(() => '');
  check('MISC 4 drafts of 101 MB (over ~400 MB, under 10 drafts): the picker appears with the size wording', !!pickerD && /400 MB/.test(bodyD), bodyD);

  // open draft -> edit -> back keeps ONE record (id reused, photos not duplicated)
  await reset(null);
  await openTpl(page, 'Album pages');
  await U.addPhotosFrom(page, 3, 80);
  const key = await editFirstWord(page, 'v1');
  await U.backToHome(page);
  const r1 = (await readDb(page));
  await U.openDraftCard(page, 0);
  await U.backToHome(page);
  const rNo = await readDb(page);
  check('MISC open a draft and leave without an edit: same record, same content, same photo copies', rNo.drafts.length === 1 && rNo.drafts[0].id === r1.drafts[0].id && rNo.drafts[0].json === r1.drafts[0].json && JSON.stringify(rNo.photos.map((p) => p.id).sort()) === JSON.stringify(r1.photos.map((p) => p.id).sort()));
  check('MISC ... and it is not rewritten (the "updated" time, which orders Home and says "Just now", does not move)', rNo.drafts[0].updated === r1.drafts[0].updated, `updated +${rNo.drafts[0].updated - r1.drafts[0].updated} ms`);
  await U.openDraftCard(page, 0);
  await U.setWord(page, key, 'v2');
  await U.backToHome(page);
  const r2 = await readDb(page);
  check('MISC open -> edit -> Back keeps ONE record with the same id, new text, newer time', r2.drafts.length === 1 && r2.drafts[0].id === r1.drafts[0].id && JSON.parse(r2.drafts[0].json).text[key] === 'v2' && r2.drafts[0].updated > r1.drafts[0].updated, `${r2.drafts.length} records`);
  check('MISC ... and its photos are the same 3 copies (not copied again)', r2.photos.length === 3 && JSON.stringify(r2.photos.map((p) => p.id).sort()) === JSON.stringify(r1.photos.map((p) => p.id).sort()), `${r2.photos.length} photos`);
  check('MISC ... a Home card count of 1', (await U.cards(page)) === 1);

  // Home scroll survives Settings
  await reset([{ id: 's1', tplId: 'w1-trip' }]);
  await page.evaluate(() => window.scrollTo(0, 520));
  await U.pause(page, 400);
  const y0 = await page.evaluate(() => Math.round(window.scrollY));
  await page.locator('.gb').click();
  await U.pause(page, 500);
  await page.locator('.st-top .ib').click();
  await U.pause(page, 600);
  const y1 = await page.evaluate(() => Math.round(window.scrollY));
  check('MISC Home scroll is kept when going to Settings and back with the arrow', y0 > 300 && Math.abs(y1 - y0) <= 2, `${y0} -> ${y1}`);
  await page.locator('.gb').click();
  await U.pause(page, 400);
  await nativeBack(page);
  const y2 = await page.evaluate(() => Math.round(window.scrollY));
  check('MISC ... and with Android back', Math.abs(y2 - y0) <= 2, `${y0} -> ${y2}`);
  noErr(L, 'MISC2');
  await L.close();
});


// ONE: one unfinished draft per template (opening a template again continues it, unless the draft has the person's own photos)
await section('ONE', async () => {
  const L = await launch();
  const { page } = L;
  await U.goHome(page, URL_);
  const card = () => page.locator('.grid .card[data-tid]:not([data-tid^="d-"])').first();
  const tpl = await card().getAttribute('data-tid');
  const opened = async () => {
    await page.waitForSelector('.editor.v2 .a-sheet');
    await U.pause(page, 1200);
  };
  const open = async () => (await card().click(), await opened());
  // Back goes one step at a time (decision B3): the keyboard, the selected words, the tool sheet, then it leaves: four presses at most.
  const leaveEditor = async (p) => {
    for (let i = 0; i < 4 && (await p.locator('.editor').count()); i++) {
      await p.goBack();
      await U.pause(p, 350);
    }
  };
  const back = async (wait = 900) => {
    await leaveEditor(page);
    await page.waitForSelector('.grid .card');
    if (wait) await U.pause(page, wait);
  };
  const colour = async (n) => {
    await U.useTool(page, 'colour');
    await page.locator('.a-sheet .swatch').nth(n).click();
    await U.pause(page, 500);
  };
  const drafts = async () => (await readDb(page)).drafts.sort((a, b) => a.updated - b.updated);
  const word = async (text) => U.setWord(page, await U.firstWordKey(page), text);

  await open();
  await back();
  check('ONE open and leave without a change makes no draft', (await drafts()).length === 0);
  await open();
  await colour(1);
  await back();
  const accent = JSON.parse((await drafts())[0].json).accent;
  await open();
  await word('second visit');
  await back();
  let d = await drafts();
  const j = JSON.parse(d[d.length - 1].json);
  check('ONE colour, back, reopen, words, back: 1 draft', d.length === 1, d.length);
  check('ONE ... with both changes in it', j.accent === accent && Object.values(j.text).includes('second visit'), j.accent);

  await open();
  await word('third');
  await back(0);
  await open();
  await word('fast reopen');
  await back();
  d = await drafts();
  check('ONE reopen right after Back: still 1 draft, both kept', d.length === 1 && JSON.parse(d[0].json).accent === accent && d[0].json.includes('fast reopen'), d.length);

  const before = (await drafts()).length;
  await card().click();
  await page.goBack();
  await U.pause(page, 1500);
  check('ONE Back during opening cancels', (await page.locator('.editor.v2').count()) === 0 && (await drafts()).length === before);

  await clearDb(page);
  await seed(page, [{ tplId: tpl, json: '{broken' }]);
  await U.goHome(page, URL_);
  await open();
  check('ONE an unreadable draft: the template opens fresh, no error', !(await U.toasts(page)).length, (await U.toasts(page)).join('|'));
  await back();

  await clearDb(page);
  await U.goHome(page, URL_);
  await open();
  await addPhotos(page, 1);
  await back(1500);
  const first = (await drafts())[0];
  await open();
  await word('another post');
  await back();
  d = await drafts();
  check('ONE a draft with a photo stays; the template opens fresh: 2 drafts', d.length === 2 && d.find((x) => x.id === first.id)?.json === first.json, d.length);
  await open();
  await word('again');
  await back();
  check('ONE ... and the one without a photo is the one continued', (await drafts()).length === 2);

  await clearDb(page);
  await U.goHome(page, URL_);
  // Seeded as the export leaves it (MISC drives the real Save to phone and checks the record turns "saved").
  await seed(page, [{ tplId: tpl, status: 'saved' }]);
  await U.goHome(page, URL_);
  await open();
  await word('after save');
  await back();
  d = await drafts();
  check('ONE after Save the template opens fresh: 2 drafts', d.length === 2 && d[0].status === 'saved' && !d[0].json.includes('after save'), d.length);
  noErr(L, 'ONE');
  await L.close();

  // Creator: a card built from the shop kit follows the same rule (today's draft is still offered by its own "Continue" sheet).
  const C = await launch({ init: () => { try { localStorage.setItem('postique.dev.creator', '1'); } catch { /* about:blank */ } } });
  const p = C.page;
  await p.goto(URL_);
  await p.waitForSelector('.cr-tile-c');
  await p.click('.cr-tile-c');
  await p.fill('.cr-field input', 'Gulmohar Bakes');
  await p.click('.cr-go');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.cr-add')]);
  await fc.setFiles(photos.slice(0, 3));
  await p.waitForSelector('.cr-today');
  await U.pause(p, 2000);
  const all = async () => (await readDb(p)).drafts;
  const tids = await p.locator('.cr-grid .card[data-tid]').evaluateAll((els) => els.map((e) => e.dataset.tid).filter((t) => t !== 'cr-prices'));
  const visit = async (tid, text) => {
    await p.locator(`.cr-grid .card[data-tid="${tid}"]`).click();
    await p.waitForSelector('.editor.v2 .a-sheet');
    await U.pause(p, 1200);
    await U.setWord(p, await U.firstWordKey(p), text);
    await leaveEditor(p);
    await p.waitForSelector('.cr-grid .card');
    await U.pause(p, 1200);
  };
  const yesterday = () =>
    p.evaluate(
      () =>
        new Promise((ok) => {
          const r = indexedDB.open('postique-drafts');
          r.onsuccess = () => {
            const t = r.result.transaction('drafts', 'readwrite');
            const st = t.objectStore('drafts');
            st.getAll().onsuccess = (e) => e.target.result.forEach((x) => st.put({ ...x, updated: x.updated - 2 * 86400000 }));
            t.oncomplete = () => (r.result.close(), ok(true));
          };
        }),
    );
  // The first card whose post holds no photo (the kit has none of its own to put in it).
  let bare = null;
  for (const t of tids) {
    await p.evaluate(() => 0);
    await visit(t, 'one');
    const x = (await all()).find((r) => r.tplId === t);
    if (x && !x.photoIds.length) {
      bare = t;
      break;
    }
  }
  if (bare) {
    const n = (await all()).length;
    await yesterday();
    await U.goHome(p, URL_).catch(() => undefined);
    await visit(bare, 'two');
    const same = (await all()).filter((r) => r.tplId === bare);
    check('ONE Creator card without photos, older draft: continued, still 1 draft', same.length === 1 && same[0].json.includes('two') && (await all()).length === n, `${bare} ${same.length}`);
  } else check('ONE found a Creator card without photos', false, tids.join(','));
  noErr(C, 'ONE Creator');
  await C.close();
});


console.log(`\n${st.n - st.bad} of ${st.n} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(st.bad ? 1 : 0);
