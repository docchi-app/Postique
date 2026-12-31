#!/usr/bin/env node
/*
 * Faults found by a first-time-user check, the saving side (docs/team/features/first-time-fixes.md F4, F5, F6).
 *   URL=http://localhost:5173 node qa/first-save.mjs [preview] [words] [names]      (dev server; default: all parts)
 *   W=360|412 (screen width)   BASE=<dev server of main>: preview also checks that the saved files have the same bytes there
 *   SHOTS=1: writes small JPGs to qa/shots/first-save/
 */
import './shell-on.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { addPhotos, launch, makeChecker, openCard, readDb } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const URL_ = process.env.URL || 'http://localhost:5173';
const BASE = process.env.BASE;
const W = Number(process.env.W || 360);
const H = W === 360 ? 800 : 915;
const shotDir = path.resolve(import.meta.dirname, 'shots/first-save');
const { st, check } = makeChecker();
const only = process.argv.slice(2);
const parts = {};
const pause = (page, ms) => page.waitForTimeout(ms);
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);

async function withApp(url, fn, opts = {}) {
  const L = await launch({ w: W, h: H, dpr: 2, ...opts });
  try {
    await L.page.goto(url);
    await L.page.waitForSelector('.grid .card');
    await pause(L.page, 500);
    const out = await fn(L.page, L);
    check('no page errors', !L.errors.length, L.errors.join(' | ').slice(0, 300));
    return out;
  } finally {
    await L.close();
  }
}

/** Every card Home offers, with the side it is on. */
const cards = (page) =>
  page.evaluate(async () => {
    const { SPLIT } = await import('/src/ui/homeSplit.ts');
    return Object.entries(SPLIT).flatMap(([side, list]) => list.map((c) => ({ side, id: c.t.id, name: c.name[0] })));
  });

async function open(page, id, side) {
  const c = (await cards(page)).find((x) => x.id === id && (!side || x.side === side));
  await page.evaluate((s) => localStorage.setItem('postique.homeSide', s), c.side);
  await page.reload();
  await page.waitForSelector('.grid .card');
  const exact = new RegExp('^' + c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
  const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: exact }) }).first();
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(page, 1000);
}

/* ── F4: the preview shows the slides that are saved ─────────────────────────────────────────────────────────────── */

const POSTS = [
  { what: 'Creator, 4 photos', id: 'd-sold-by-noon', side: 'creator', n: 4, shot: 'creator' },
  { what: 'Creator, full', id: 'd-sold-by-noon', side: 'creator', n: 20 },
  { what: 'Six yards, 2 photos', id: 'd-six-yards', side: 'personal', n: 2 },
  { what: 'Birthday, 2 photos', id: 'w1-birthday', side: 'personal', n: 2 },
  { what: 'Album, 3 photos', id: 'w5-album', side: 'personal', n: 3 },
  { what: 'Birthday, full', id: 'w1-birthday', side: 'personal', n: 20 },
];

/** Opens the preview; the milliseconds from the tap to the first frame with the picture in it. */
const openPreview = (page) =>
  page.evaluate(async () => {
    const t0 = performance.now();
    document.querySelector('.v2-preview').click();
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    while (!document.querySelector('.pv .preview-canvas canvas')) await frame();
    await frame();
    await frame();
    return performance.now() - t0;
  });

/** Saves the slides (no video) from the preview: the files as the person gets them. */
async function save(page) {
  const files = [];
  const got = (d) => files.push(d);
  // Listened for before the tap: the sheet makes and saves by itself.
  page.on('download', got);
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  const sheet = page.locator('.sheet');
  await sheet.waitFor();
  // A build from before the sheet started by itself (BASE=main): untick the video, Make, then Download.
  const old = (await sheet.locator('.kinds').count()) > 0;
  if (old) {
    const video = sheet.locator('.kind.tick').nth(1);
    if ((await video.count()) && (await video.getAttribute('aria-checked')) === 'true') await video.click();
    await sheet.locator('.sheet-body .primary.wide').click();
  }
  await sheet.locator('.result').waitFor({ timeout: 120000 });
  await pause(page, 900);
  if (old) await sheet.locator('.sheet-body .secondary.wide').click();
  let last = -1;
  while (files.length !== last || !files.length) {
    last = files.length;
    await pause(page, 1500);
  }
  page.off('download', got);
  const out = [];
  for (const d of files) out.push({ name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) });
  return out.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

/**
 * Mean difference per colour channel (0..255) of a shot of the preview and a saved file, both drawn small. The shot is first cut to the
 * file's shape, centred (the canvas has a band above and below the slide); a 3 % border is left out (rounded corners).
 */
const differ = (page, a, b) =>
  page.evaluate(
    async ([a, b]) => {
      const load = async (src) => {
        const i = new Image();
        i.src = src;
        await i.decode();
        return i;
      };
      const [shot, file] = [await load(a), await load(b)];
      const read = (i) => {
        const h = Math.min(i.height, (i.width * file.height) / file.width);
        const c = Object.assign(document.createElement('canvas'), { width: 135, height: 168 });
        const g = c.getContext('2d');
        g.drawImage(i, i.width * 0.03, (i.height - h) / 2 + h * 0.03, i.width * 0.94, h * 0.94, 0, 0, c.width, c.height);
        return g.getImageData(0, 0, c.width, c.height).data;
      };
      const [x, y] = [read(shot), read(file)];
      let sum = 0;
      for (let i = 0; i < x.length; i += 4) sum += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]);
      return sum / ((x.length / 4) * 3);
    },
    [a, b].map((v, k) => `data:image/${k ? 'jpeg' : 'png'};base64,${v.toString('base64')}`),
  );

/** The part of the screen that is the slide: the crop's width, the canvas's height. */
const slideRect = (page) =>
  page.evaluate(() => {
    const a = document.querySelector('.pv-clip').getBoundingClientRect();
    const b = document.querySelector('.pv .preview-canvas canvas').getBoundingClientRect();
    return { x: a.x, y: Math.max(a.y, b.y), width: a.width, height: Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) };
  });

async function previewOf(url, post) {
  return withApp(url, async (page) => {
    await open(page, post.id, post.side);
    await addPhotos(page, post.n);
    await pause(page, 1500);
    const opened = [await openPreview(page)];
    await pause(page, 4500);
    const chips = page.locator('.pv-dots .pchip');
    const pages = Math.max(1, await chips.count());
    const seen = [];
    for (let i = 0; i < pages; i++) {
      if (pages > 1) await chips.nth(i).click();
      await pause(page, 1200);
      seen.push(await page.screenshot({ clip: await slideRect(page) }));
    }
    const numbers = pages > 1 ? await chips.allTextContents() : [];
    for (let k = 0; k < 4; k++) {
      await page.locator('.pv .v2-back').click();
      await pause(page, 500);
      opened.push(await openPreview(page));
    }
    await pause(page, 1000);
    const files = await save(page);
    if (process.env.DUMP) seen.forEach((b, i) => (fs.writeFileSync(`${process.env.DUMP}/seen${i}.png`, b), files[i] && fs.writeFileSync(`${process.env.DUMP}/file${i}.jpg`, files[i].bytes)));
    const diffs = [];
    for (let i = 0; i < Math.min(seen.length, files.length); i++) diffs.push(await differ(page, seen[i], files[i].bytes));
    const ms = opened.sort((a, b) => a - b)[Math.floor(opened.length / 2)];
    return { pages, numbers, files, seen, diffs, ms };
  });
}

parts.preview = async () => {
  // N=<first n posts> or POST=<start of a post's name> to run a part of it.
  for (const post of POSTS.slice(0, Number(process.env.N || POSTS.length)).filter((p) => p.what.startsWith(process.env.POST || ''))) {
    const got = await previewOf(URL_, post);
    const name = `${W} preview: ${post.what}`;
    check(`${name}: as many slides as files`, got.pages === got.files.length, `${got.pages} shown, ${got.files.length} saved`);
    check(`${name}: page numbers count the slides`, got.numbers.every((v, i) => v === String(i + 1)), got.numbers.join(' '));
    check(`${name}: each slide is the saved one`, got.diffs.every((v) => v < 6), 'difference ' + got.diffs.map((v) => v.toFixed(1)).join(' '));
    if (BASE) {
      const was = await previewOf(BASE, post);
      const a = got.files.map((f) => sha(f.bytes));
      const b = was.files.map((f) => sha(f.bytes));
      check(`${name}: saved files have the same bytes as on main`, a.join() === b.join(), `${a.length} files here, ${b.length} on main, ${a.filter((h, i) => h === b[i]).length} equal`);
      check(`${name}: preview opens about as fast as on main`, got.ms < was.ms + 100, `median ${got.ms.toFixed(0)} ms, main ${was.ms.toFixed(0)} ms`);
    } else console.log(`     preview opens in ${got.ms.toFixed(0)} ms (median of 5)`);
    if (process.env.SHOTS && post.shot) await sheetShot(`preview-${post.shot}-${W}`, got.seen);
  }
};

/** The slides side by side in one small JPG. */
async function sheetShot(name, shots) {
  const L = await launch({ w: W, h: H });
  try {
    const url = await L.page.evaluate(
      async (list) => {
        const imgs = await Promise.all(list.map(async (src) => { const i = Object.assign(new Image(), { src }); await i.decode(); return i; }));
        const w = 200;
        const h = Math.round((w * imgs[0].height) / imgs[0].width);
        const c = Object.assign(document.createElement('canvas'), { width: (w + 8) * imgs.length + 8, height: h + 16 });
        const g = c.getContext('2d');
        g.fillStyle = '#444';
        g.fillRect(0, 0, c.width, c.height);
        imgs.forEach((i, k) => g.drawImage(i, 8 + k * (w + 8), 8, w, h));
        return c.toDataURL('image/jpeg', 0.7);
      },
      shots.map((b) => 'data:image/png;base64,' + b.toString('base64')),
    );
    fs.mkdirSync(shotDir, { recursive: true });
    fs.writeFileSync(path.join(shotDir, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  } finally {
    await L.close();
  }
}

/* ── F5: words that are cut or made smaller are said so; a full box says so ──────────────────────────────────────── */

const CUT = 'Too long: end is cut off';
const SMALLER = 'Made smaller to fit';
const LONG = 'Goa trip with the whole gang and more ok'; // 40 letters
/** Card, field, then [what is typed, the note under the box]. */
const WORDS = [
  { id: 'd-just-one-photo-b', side: 'personal', key: 'title', say: [['Goa', ''], ['Goa trip with the gang', SMALLER], [LONG, CUT], ['Goa', '']], shot: 'words-cut' },
  { id: 'd-sold-by-noon', side: 'creator', key: 'title', say: [['Goa', ''], ['Goa trip with the gang', SMALLER], [LONG, CUT]] },
  // a fixed number of letters in the header, with no "…"
  { id: 'w1-birthday', side: 'personal', key: 'handle', say: [['asha', ''], [LONG, CUT]] },
  // spaced letters: they shrink and all stay
  { id: 'd-window-seat-c', side: 'personal', key: 'title', say: [['GOA', ''], [LONG, SMALLER]] },
];

/** The Words tool with the box of `key` focused and the screen as short as with a keyboard. */
async function typeIn(page, key) {
  await page.locator('.v2-bar .v2-tool', { hasText: /Words|शब्द/ }).click();
  await pause(page, 600);
  const box = page.locator(`.a-sheet [data-key="${key}"]`);
  await box.focus();
  await page.setViewportSize({ width: W, height: 500 });
  await pause(page, 800);
  return box;
}

const notes = (page) =>
  page.evaluate(() => {
    const text = (q) => document.querySelector(q)?.textContent ?? '';
    return { line: text('.wstat'), full: text('.wfull') };
  });

parts.words = async () => {
  for (const c of WORDS) {
    await withApp(URL_, async (page) => {
      await open(page, c.id, c.side);
      await addPhotos(page, 3);
      const box = await typeIn(page, c.key);
      for (const [typed, want] of c.say) {
        await box.fill(typed);
        await pause(page, 800);
        const got = await notes(page);
        const said = got.line.split(' · ')[1] ?? '';
        check(`${c.id}: ${typed.length} letters say "${want || 'nothing'}"`, /^Line \d+ of \d+/.test(got.line) && said === want, JSON.stringify(got.line));
        check(`${c.id}: ${typed.length} letters, ${typed.length >= 40 ? 'the box is full and says so' : 'no full-box line'}`, got.full === (typed.length >= 40 ? 'No more room: 40 letters at most' : ''), JSON.stringify(got.full));
        if (process.env.SHOTS && c.shot && want === CUT) {
          fs.mkdirSync(shotDir, { recursive: true });
          await page.screenshot({ path: path.join(shotDir, `${c.shot}-${W}.jpg`), type: 'jpeg', quality: 70 });
        }
      }
      // keyboard put away: the full-box line stays with the box
      await box.fill(LONG);
      await page.evaluate(() => document.activeElement.blur());
      await page.setViewportSize({ width: W, height: H });
      await pause(page, 900);
      const under = await page.locator(`.a-sheet label.field:has([data-key="${c.key}"]) .count-warn`).allTextContents();
      check(`${c.id}: keyboard away, the full box still says so`, under.includes('No more room: 40 letters at most'), JSON.stringify(under));
    });
  }
  // the box of 90 letters, and Hindi
  await withApp(URL_, async (page) => {
    await open(page, 'w3-threelights', 'personal');
    await addPhotos(page, 3);
    const box = await typeIn(page, 'c1');
    await box.fill('mango '.repeat(15).slice(0, 89));
    await pause(page, 800);
    check('90-letter box: 89 letters, no full-box line', (await notes(page)).full === '');
    await box.press('End');
    await box.pressSequentially('abc');
    await pause(page, 800);
    const got = await notes(page);
    check('90-letter box: stops at 90 and says so', (await box.inputValue()).length === 90 && got.full === 'No more room: 90 letters at most', JSON.stringify(got));
  });
  await withApp(URL_, async (page) => {
    await page.evaluate(() => (localStorage.setItem('postique.dev.hindi', '1'), localStorage.setItem('postique.lang', 'hi')));
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
    await page.reload();
    await page.locator('.grid .card').first().waitFor();
    const name = await page.evaluate(async () => (await import('/src/ui/homeSplit.ts')).SPLIT.personal.find((c) => c.t.id === 'd-just-one-photo-b').name[1]);
    await openCard(page, name);
    await addPhotos(page, 3);
    const box = await typeIn(page, 'title');
    await box.fill(LONG);
    await pause(page, 800);
    const got = await notes(page);
    check('Hindi: the cut and the full box are said in Hindi', got.line.includes('बहुत लंबा: आख़िरी हिस्सा कटा') && got.full === 'जगह पूरी: ज़्यादा से ज़्यादा 40 अक्षर', JSON.stringify(got));
  });
};

/* ── F6: one name on Home, in the editor and on the draft ────────────────────────────────────────────────────────── */

parts.names = async () => {
  await withApp(URL_, async (page) => {
    const all = await cards(page);
    const bad = [];
    for (const c of all) {
      await open(page, c.id, c.side);
      const title = (await page.locator('.editor.v2 .title-name').innerText()).trim();
      await addPhotos(page, 1);
      let draft;
      for (let i = 0; i < 40 && !draft; i++) {
        draft = (await readDb(page)).drafts.find((d) => d.tplId === c.id);
        if (!draft) await pause(page, 250);
      }
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      const row = draft ? page.locator(`.dc[data-draft="${draft.id}"] .n`) : null;
      const saved = row ? (await row.innerText({ timeout: 5000 }).catch(() => '')).trim() : '';
      if (title !== c.name || saved !== c.name) bad.push(`${c.side} ${c.id}: card "${c.name}", editor "${title}", draft "${saved}"`);
      // The next card starts with no drafts, so the cap on them never gets in the way.
      await page.evaluate(
        () =>
          new Promise((res) => {
            const r = indexedDB.open('postique-drafts');
            r.onsuccess = () => {
              const t = r.result.transaction(['drafts', 'photos'], 'readwrite');
              t.objectStore('drafts').clear();
              t.objectStore('photos').clear();
              t.oncomplete = () => (r.result.close(), res());
            };
          }),
      );
    }
    check(`all ${all.length} cards: one name on Home, in the editor and on the draft`, all.length > 0 && !bad.length, `${bad.length} differ\n  ${bad.join('\n  ')}`);
    for (const side of ['personal', 'creator']) {
      const names = all.filter((c) => c.side === side).map((c) => c.name);
      const twice = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
      check(`${side}: no two cards share a name`, !twice.length, twice.join(', '));
    }
  });
};

for (const p of only.length ? only : Object.keys(parts)) await parts[p]();
console.log(`\n${st.bad ? st.bad + ' FAILED' : 'all passed'} of ${st.n} checks (width ${W})`);
process.exit(st.bad ? 1 : 0);
