#!/usr/bin/env node
/*
 * Small faults, saving and opening (docs/team/features/small-fixes-2.md B1-B4).
 *   URL=http://localhost:5173 node qa/small-save.mjs [bitmaps] [cancel] [one] [jump] [silent]     (dev server; default: all)
 *   W=360|412 (screen width)
 */
import './shell-on.mjs';
import { addPhotos, launch, makeChecker, openCard } from './drafts-lib.mjs';
import { installTranscodeStub } from './slowstub.mjs';
import { anyway } from './anyway.mjs';

const URL_ = process.env.URL || 'http://localhost:5173';
const W = Number(process.env.W || 360);
const { st, check } = makeChecker();
const parts = {};

/** Watches the pictures a save makes; `__qa.decode` can hold or fail the next decode of a photo. */
const spy = () => {
  const q = (window.__qa = { on: false, bitmaps: [], canvases: [], decode: null, calls: 0, saved: [] });
  const make = window.createImageBitmap.bind(window);
  window.createImageBitmap = async (src, ...a) => {
    if (q.on && src instanceof Blob && q.decode) await q.decode(++q.calls);
    const b = await make(src, ...a);
    if (q.on) q.bitmaps.push(b);
    return b;
  };
  // The <img> fallback of decode() fails whenever the bitmap did.
  const dec = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () {
    return q.broken && this.src.startsWith('blob:') ? Promise.reject(new Error('qa')) : dec.call(this);
  };
  const el = document.createElement.bind(document);
  document.createElement = (t, o) => {
    const e = el(t, o);
    if (q.on && t === 'canvas') q.canvases.push(e);
    return e;
  };
};
const left = (page) => page.evaluate(() => ({ bitmaps: __qa.bitmaps.filter((b) => b.width).length, of: __qa.bitmaps.length, canvases: __qa.canvases.filter((c) => c.width >= 600 && c.height >= 600 && !c.isConnected).length }));

async function withApp(fn) {
  const L = await launch({ w: W, h: W === 360 ? 800 : 915, dpr: 2, init: spy });
  try {
    await L.page.goto(URL_);
    await L.page.waitForSelector('.grid .card');
    await fn(L.page, L);
  } finally {
    await L.close();
  }
}

/** A post with `n` photos on the first card, with the Save sheet open. */
async function toSheet(page, n, card = 0) {
  await openCard(page, card);
  await addPhotos(page, n);
  await page.locator('.v2-top .v2-preview').click();
  if (!(await page.locator('.sheet').count())) await page.locator('.pv-actions button.primary, .pv-actions button').last().click();
  await anyway(page);
  await page.locator('.sheet').waitFor();
}
const make = (page) => page.locator('.sheet-body .primary.wide').click();
const slidesOnly = async (page) => {
  const v = page.locator('.sheet .kind.tick').nth(1);
  if ((await v.count()) && (await v.getAttribute('aria-checked')) === 'true') await v.click();
};
/** Lets go of what the sheet itself holds before counting. */
const mark = (page) => page.evaluate(() => Object.assign(__qa, { on: true, bitmaps: [], canvases: [], calls: 0 }));

parts.bitmaps = async () => {
  for (const kind of ['slides', 'failing photo']) {
    await withApp(async (page) => {
      await toSheet(page, 4);
      await slidesOnly(page);
      await page.waitForTimeout(800);
      await mark(page);
      if (kind === 'failing photo') await page.evaluate(() => (__qa.decode = async (n) => { if (n === 3) { __qa.broken = true; throw new Error('qa'); } }));
      await make(page);
      await page.locator(kind === 'slides' ? '.sheet .result' : '.sheet-body .warn').first().waitFor({ timeout: 120000 });
      await page.waitForTimeout(1500);
      const l = await left(page);
      check(`bitmaps, ${kind}: all closed`, l.of > 0 && l.bitmaps === 0, `${l.bitmaps} of ${l.of} left open`);
      check(`bitmaps, ${kind}: no big copy left`, l.canvases === 0, `${l.canvases} left`);
    });
  }
};

parts.cancel = async () => {
  await withApp(async (page, L) => {
    await toSheet(page, 4);
    await page.evaluate(() => (__qa.on = true));
    // The first photo of the save is held; Cancel is pressed; then it fails.
    await page.evaluate(() => (__qa.decode = () => new Promise((_, no) => (window.__fail = () => ((__qa.broken = true), no(new Error('qa')))))));
    await make(page);
    await page.waitForFunction(() => window.__fail);
    await page.locator('.sheet .slow-path button').click();
    await page.evaluate(() => window.__fail());
    await page.locator('.sheet-body .kinds').waitFor({ timeout: 20000 });
    await page.waitForTimeout(600);
    const err = await page.locator('.sheet-body .warn').allInnerTexts();
    check('cancel: a photo that fails after Cancel shows no error', !err.length, err.join(' '));
  });
};

parts.one = async () => {
  await withApp(async (page) => {
    // Designs that leave empty slides out are the ones that can save very few images.
    const names = await page.evaluate(async () => (await import('/src/ui/homeSplit.ts')).SPLIT.personal.filter((c) => c.t.seq?.own).map((c) => c.name[0]));
    await toSheet(page, 1, names[0]);
    const text = await page.locator('.sheet').innerText();
    check('one: the Save sheet never says "1 images"', !/(^|\D)1 images/.test(text), (text.match(/\d+ images?/g) || []).join(', '));
  });
};

/* The space Home keeps for the drafts row (src/drafts/rowNote.ts): no hole when it is wrong, and every change to the drafts updates it. */
const NOTE = 'pq.draftrow.v1';
// Where Home's first button is in every frame, and whether the empty space was ever there.
const watch = () => {
  const seen = (window.__tops = []);
  const look = () => {
    const s = document.querySelector('.home .starts');
    if (s && !document.getElementById('opening')?.offsetParent) seen.push(Math.round(s.getBoundingClientRect().top + scrollY));
    if (document.querySelector('.home .dr-wait')) window.__held = true;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
const noteOf = (page) => page.evaluate((k) => { try { return localStorage.getItem(k); } catch { return 'blocked'; } }, NOTE);
const reloaded = async (page, wait = 1500) => {
  await page.reload();
  await page.waitForSelector('.home .starts', { timeout: 20000 });
  await page.waitForTimeout(wait);
  const r = await page.evaluate(() => ({ tops: window.__tops, held: !!window.__held, row: !!document.querySelector('.home [data-draft]'), hole: !!document.querySelector('.home .dr-wait') }));
  const first = r.tops[0];
  const last = r.tops.at(-1);
  // How many times the button went to another place.
  const moves = r.tops.filter((t, i) => i && t !== r.tops[i - 1]).length;
  return { ...r, first, last, moves, say: `first ${first}, last ${last}, ${moves} moves, held ${r.held}, row ${r.row}, hole ${r.hole}` };
};
/** A first edit, left in the editor. */
const oneDraft = async (page) => {
  await openCard(page, 0);
  await addPhotos(page, 2);
  await page.waitForTimeout(2500);
};

const rowCases = async () => {
  let bare = 0;
  await withApp(async (page) => {
    await page.addInitScript(watch);
    const none = await reloaded(page);
    bare = none.last;
    check('row: no drafts, no space kept and nothing moves', !none.held && !none.hole && !none.row && none.moves === 0, none.say);

    // The note says there are drafts and there are none (cleared, or another browser's leftovers).
    await page.evaluate((k) => localStorage.setItem(k, '1'), NOTE);
    const wrong = await reloaded(page);
    check('row: a wrong note settles once and leaves no hole', wrong.held && !wrong.hole && !wrong.row && wrong.moves === 1 && wrong.last === bare, wrong.say);
    const note = await noteOf(page);
    const after = await reloaded(page);
    check('row: ... and is put right', note === '0' && !after.held && after.moves === 0, `note ${note}, ${after.say}`);
  });

  await withApp(async (page) => {
    await oneDraft(page);
    const written = await noteOf(page);
    check('row: a draft written in the editor is noted', written === '1', `note ${written}`);
    await page.addInitScript(watch);
    const kept = await reloaded(page);
    check('row: the kept space is the row\'s height', kept.held && kept.row && !kept.hole && kept.moves === 0 && kept.last > bare, kept.say);
    const is = async (name, want) => {
      const got = await noteOf(page);
      check(`row: ${name} is noted`, got === want, `note ${got}, want ${want}`);
    };
    await page.locator('.dr .dc-m').click();
    await page.locator('.dc-menu [role=menuitem]').click();
    await page.waitForTimeout(300);
    await is('delete', '0');
    await page.locator('.undo-toast button').click();
    await page.waitForTimeout(500);
    await is('Undo of a delete', '1');
    await page.locator('.top .tr .gb').last().click();
    await page.locator('.setrow', { hasText: 'Drafts' }).click();
    await page.locator('.del-all').click();
    await page.getByRole('button', { name: 'Delete all', exact: true }).last().click();
    await page.waitForTimeout(300);
    await is('delete all', '0');
    await page.locator('.undo-toast button').click();
    await page.waitForTimeout(500);
    await is('Undo of delete all', '1');

    // Every draft "Saved": a lower row, without the progress bar.
    await page.evaluate(
      () =>
        new Promise((res) => {
          const open = indexedDB.open('postique-drafts');
          open.onsuccess = () => {
            const t = open.result.transaction('drafts', 'readwrite');
            const all = t.objectStore('drafts').getAll();
            all.onsuccess = () => all.result.forEach((r) => t.objectStore('drafts').put({ ...r, status: 'saved' }));
            t.oncomplete = () => (open.result.close(), res());
          };
        }),
    );
    await page.goto(URL_);
    await page.waitForSelector('.home [data-draft]');
    await page.waitForTimeout(800);
    await is('a row with every draft saved', '2');
    const saved = await reloaded(page);
    check('row: the kept space fits a row with every draft saved', saved.held && saved.row && saved.moves === 0, saved.say);

    // A database that never answers, with a note that says there are drafts.
    await page.addInitScript(() => (indexedDB.open = () => ({})));
    const hung = await reloaded(page, 3500);
    check('row: a database that never answers leaves no hole', hung.held && !hung.hole && hung.moves === 1 && hung.last === bare, hung.say);
  });

  await withApp(async (page) => {
    await oneDraft(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(watch);
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new DOMException('blocked', 'SecurityError'); } }));
    const blocked = await reloaded(page);
    check('row: with storage blocked the row still comes, with no space kept', blocked.row && !blocked.held && !errors.length, `${blocked.say} ${errors.join(' | ')}`);
  });
};

parts.jump = async () => {
  await withApp(async (page) => {
    await openCard(page, 0);
    await addPhotos(page, 2);
    await page.waitForTimeout(2500);
    // Where Home's first button is in every frame from the first one that shows it.
    await page.addInitScript(() => {
      // How often the whole drafts list is read.
      const all = IDBObjectStore.prototype.getAll;
      window.__reads = 0;
      IDBObjectStore.prototype.getAll = function (...a) {
        if (this.name === 'drafts') window.__reads++;
        return all.apply(this, a);
      };
      const seen = (window.__tops = []);
      const look = () => {
        const s = document.querySelector('.home .starts');
        if (s && !document.getElementById('opening')?.offsetParent) seen.push(Math.round(s.getBoundingClientRect().top + scrollY));
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.reload();
    await page.waitForSelector('.home [data-draft]', { timeout: 20000 });
    await page.waitForTimeout(1500);
    check('jump: there is no opening after a reload', await page.evaluate(() => !window.__pqOpening));
    const { reads, dev } = await page.evaluate(() => ({ reads: window.__reads, dev: !!document.querySelector('script[src*="@vite/client"]') }));
    // The dev server runs effects twice, which reads once more.
    check('jump: the drafts list is read once at a start', reads === (dev ? 2 : 1), `${reads} reads${dev ? ', dev server' : ''}`);
    const tops = await page.evaluate(() => window.__tops);
    const move = Math.max(...tops) - Math.min(...tops);
    check('jump: Home does not move when the drafts arrive (reload)', tops.length > 0 && move === 0, `${move} px, first ${tops[0]}, last ${tops.at(-1)}`);

    // A database that never answers: Home still comes, no later than the cap (300 ms) on top of what it takes today.
    await page.addInitScript(() => {
      const look = () => (document.querySelector('.home') ? (window.__shown ??= performance.now()) : requestAnimationFrame(look));
      requestAnimationFrame(look);
    });
    const shown = async () => {
      await page.reload();
      await page.waitForFunction(() => window.__shown, null, { timeout: 15000 }).catch(() => {});
      return page.evaluate(() => Math.round(window.__shown ?? -1));
    };
    const usual = await shown();
    await page.addInitScript(() => (indexedDB.open = () => ((window.__hung = true), {})));
    const hung = await shown();
    const asked = await page.evaluate(() => !!window.__hung);
    // 200 ms of room for the noise of one reload.
    check('jump: a database that never answers still shows Home', asked && hung >= 0 && hung <= usual + 300 + 200, `${hung} ms, usual ${usual} ms`);
  });
  await rowCases();
};

/** A song as a WAV file (20 s, stereo, a click twice a second), for "My songs". */
const wav = () => {
  const RATE = 44100;
  const n = RATE * 20;
  const b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0), b.writeUInt32LE(36 + n * 4, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24), b.writeUInt32LE(RATE * 4, 28), b.writeUInt16LE(4, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.round(32767 * (0.2 * Math.sin((2 * Math.PI * 220 * i) / RATE) + ((i / RATE) % 0.5 < 0.003 ? 0.7 : 0)));
    b.writeInt16LE(v, 44 + i * 4), b.writeInt16LE(v, 46 + i * 4);
  }
  return { name: 'qa-song.wav', mimeType: 'audio/wav', buffer: b };
};

// The silent copy. The test browser cannot encode sound, so the Reel with sound is made by the slow path with its stand-in transcoder (qa/slowstub.mjs,
// needs ffmpeg and the dev server). The copy itself is then made the normal way.
parts.silent = async () => {
  for (const when of ['the video is being finished', 'a photo then fails']) {
    const L = await launch({ w: W, h: W === 360 ? 800 : 915, dpr: 2, init: spy });
    try {
      const { page } = L;
      await installTranscodeStub(page);
      await page.addInitScript(() => {
        const flush = VideoEncoder.prototype.flush;
        VideoEncoder.prototype.flush = async function () {
          await flush.call(this);
          if (window.__hold) await new Promise((go) => (window.__go = go));
        };
      });
      let downloads = 0;
      page.on('download', () => downloads++);
      await page.goto(`${URL_}/?vrung=b`);
      await page.waitForSelector('.grid .card');
      await openCard(page, 'Flash-cut Reel');
      await addPhotos(page, 2);
      await page.locator('.v2-bar .v2-tool', { hasText: 'Music' }).click();
      await page.locator('.mu-add:visible, .mu-row .mu-btn:visible').first().click();
      await page.getByRole('tab', { name: /My songs/ }).click();
      await page.locator('input[type=file][accept*="audio"]').setInputFiles(wav());
      await page.locator('button[aria-label*="qa-song"]:visible').first().click();
      await page.locator('.ms-use:visible').first().click();
      await page.waitForTimeout(1500);
      await page.locator('.v2-top .v2-preview').click();
      if (!(await page.locator('.sheet').count())) await page.locator('.pv-actions button.primary, .pv-actions button').last().click();
      await anyway(page);
      await make(page);
      await page.locator('.sheet .silent-copy button').waitFor({ timeout: 250000 });
      // The copy has no sound, so it is made the normal way (the slow path looks at Cancel once more by itself, which would hide what is tested here).
      await page.evaluate(async (atEnd) => {
        (await import('/src/engine/export.ts')).forceRung(null);
        window.__pqTranscode = null;
        if (atEnd) window.__hold = true;
        else Object.assign(__qa, { on: true, decode: () => new Promise((_, no) => (window.__go = () => ((__qa.broken = true), no(new Error('qa'))))) });
      }, when === 'the video is being finished');
      await page.locator('.sheet .silent-copy button').click();
      await page.waitForFunction(() => window.__go, null, { timeout: 120000 });
      await page.locator('.sheet .progress ~ button.link, .sheet button.link', { hasText: 'Cancel' }).first().click();
      const before = downloads;
      await page.evaluate(() => window.__go());
      await page.locator('.sheet .silent-copy button').waitFor({ timeout: 20000 });
      // A message waits while the sheet is open: close it, then read what shows.
      await page.waitForTimeout(600);
      await page.locator('.sheet button', { hasText: '✕' }).first().click();
      await page.locator('.sheet').waitFor({ state: 'detached', timeout: 5000 });
      await page.waitForTimeout(900);
      const toasts = await page.evaluate(() => [...document.querySelectorAll('body > [role=status]')].filter((t) => t.style.opacity !== '0').map((t) => t.textContent).filter(Boolean));
      check(`silent copy: Cancel while ${when}: nothing saved`, downloads === before, `${downloads - before} downloads`);
      check(`silent copy: Cancel while ${when}: nothing said`, !toasts.length, toasts.join(' | '));
    } finally {
      await L.close();
    }
  }
};

const only = process.argv.slice(2);
for (const [name, fn] of Object.entries(parts)) {
  if (only.length && !only.includes(name)) continue;
  try {
    await fn();
  } catch (e) {
    check(`${name} ran`, false, String(e).split("\n").filter((l) => /waiting for|Error/.test(l)).slice(0, 2).join(" ").slice(0, 220));
  }
}
console.log(`${st.n - st.bad}/${st.n} passed (${W})`);
process.exit(st.bad ? 1 : 0);
