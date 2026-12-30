#!/usr/bin/env node
/*
 * The photo faults of the first-time-user check (features/first-time-fixes.md F1 to F3), with real touch.
 * URL=<server> node qa/first-photo.mjs pick|span|undo|full|pickrace    W=360|412 (both without it); SHOTS=1 writes qa/shots/first-photo/
 * `pickrace` is F2 with a file that does not open, and with a second pick while the first still loads.
 * `full` needs the dev server (npx vite): it makes a Creator draft through its modules.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, makeChecker, photos, readDb, URL_ } from './drafts-lib.mjs';

const part = process.argv[2] || 'pick';
const { st, check } = makeChecker();
const SIZES = [[360, 640], [412, 915]].filter(([w]) => !process.env.W || +process.env.W === w);

for (const [w, h] of SIZES) {
  const { page, errors, close } = await launch({ w, h, dpr: 2 });
  const cdp = await page.context().newCDPSession(page);
  const pause = (ms = 700) => page.waitForTimeout(ms);
  const t = (name, ok, extra) => check(`${w} ${part}: ${name}`, ok, extra);
  const shot = async (name) => {
    if (!process.env.SHOTS) return;
    fs.mkdirSync('qa/shots/first-photo', { recursive: true });
    await page.screenshot({ path: `qa/shots/first-photo/${name}-${w}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
  };
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const tap = async (x, y) => (await touch('touchStart', [[x, y]]), await pause(40), await touch('touchEnd', []), await pause());
  /** Fingers from where they are to where they go. */
  const drag = async (from, to) => {
    await touch('touchStart', from.slice(0, 1));
    if (from.length > 1) await touch('touchStart', from);
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', from.map(([x, y], j) => [x + ((to[j][0] - x) * i) / 6, y + ((to[j][1] - y) * i) / 6]));
      await pause(20);
    }
    await touch('touchEnd', []);
    await pause(900);
  };
  const box = () => page.locator('.preview .live').first().boundingBox();
  const chips = page.locator('.pchip[aria-pressed]:not(.tog)');
  const slide = () => chips.evaluateAll((l) => l.findIndex((b) => b.classList.contains('on')));
  const goSlide = async (i) => (await chips.nth(i).click(), await pause(900));
  const ringOn = () => page.evaluate(() => !!document.querySelector('.pick-ring path')?.getAttribute('d'));
  /** The middle of the photo on the slide in view. */
  let spot = 0.42;
  const mid = async () => {
    const b = await box();
    return [b.x + b.width / 2, b.y + b.height * spot];
  };
  /** A swipe that starts on the photo; true when the slide turned. */
  const turns = async () => {
    const [x, y] = await mid();
    const was = await slide();
    const d = was >= (await chips.count()) - 1 ? -1 : 1;
    await drag([[x + 70 * d, y]], [[x - 70 * d, y]]);
    return (await slide()) !== was;
  };
  /** What the picture shows round a point. The outline is kept out of it: on a small screen it is within the 100px. */
  const lookAt = async (x, y, size = 100) => (await page.screenshot({ clip: { x: x - size / 2, y: y - size / 2, width: size, height: size }, style: '.pick-ring { visibility: hidden }' })).toString('base64');
  const look = async () => lookAt(...(await mid()));
  /** Whether two looks show something else. Coming back to a slide redraws it a grey level or so off, which is not a move. */
  const differs = (a, b) => page.evaluate(async (two) => {
    const [p, q] = await Promise.all(two.map(async (d) => {
      const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob());
      const g = new OffscreenCanvas(im.width, im.height).getContext('2d');
      g.drawImage(im, 0, 0);
      return g.getImageData(0, 0, im.width, im.height).data;
    }));
    return p.some((v, i) => Math.abs(v - q[i]) > 8);
  }, [a, b]);
  /** Where the outline is, on the screen; null without one. */
  const ringBox = () => page.evaluate(() => {
    const p = document.querySelector('.pick-ring path');
    if (!p?.getAttribute('d')) return null;
    const r = p.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  });
  /** Home's "Start with your photos". */
  const start = async (n) => {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.setInputFiles('input[data-start-photos]', photos.slice(0, n));
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(2500);
  };

  if (part === 'pick') {
    await start(8);
    await goSlide(1);
    /** Picks the photo on the slide in view. */
    const pick = async () => {
      // Designs put their photo at different heights.
      for (spot of [0.42, 0.3, 0.62, 0.75]) {
        await tap(...(await mid()));
        if (await ringOn()) return true;
      }
      return false;
    };
    t('AC1 a tapped photo is outlined', await pick());
    await shot('picked');
    const at = await slide();
    const [x, y] = await mid();
    const c0 = await look();
    await drag([[x, y]], [[x - 60, y - 30]]);
    const c1 = await look();
    t('AC4 a drag on the picked photo moves it, not the slide', c1 !== c0 && (await slide()) === at);
    await drag([[x - 20, y], [x + 20, y]], [[x - 60, y], [x + 60, y]]);
    const c2 = await look();
    t('AC4 a pinch zooms it', c2 !== c1);
    await tap(x, y);
    t('AC2 a second tap lets it go', !(await ringOn()));
    t('AC4 what was moved stays', (await look()) === c2);
    t('AC2 the next swipe turns the slide', await turns());

    const outside = async (name, how) => {
      await goSlide(1);
      await pick();
      await how();
      await pause();
      t(`AC2 ${name} lets it go`, !(await ringOn()));
      t(`AC2 swipe on the photo turns after ${name}`, await turns());
    };
    await outside('a tap round the slide', async () => {
      const s = await page.locator('.v2-stage').boundingBox();
      await tap(s.x + 3, s.y + 6);
    });
    await outside('a tap on the paper', async () => {
      // The part of the picture that shows (a small screen crops it): halfway from its top to the photo.
      const v = await page.locator('.v2-prev').boundingBox();
      const r = await ringBox();
      const [x, y] = [(r.left + r.right) / 2, (v.y + r.top) / 2];
      t('the tap on the paper is on the picture, clear of the photo', r.top - v.y > 16 && (await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.live'), [x, y])));
      await tap(x, y);
    });
    await outside('Back', () => page.goBack());
    t('AC2 Back stays in the editor', (await page.locator('.editor.v2').count()) === 1);

    // The next slide's photo peeks in at the right: a tap there takes the pick over.
    await goSlide(1);
    await pick();
    const one = await ringBox();
    const v = await page.locator('.v2-prev').boundingBox();
    // 10 px in: at 360 the photo that peeks shows only its first 18 px in some designs.
    await tap(v.x + v.width - 10, (one.top + one.bottom) / 2);
    const other = await ringBox();
    t('AC2 a tap on another photo picks that one and lets the first go', !!other && other.left > one.right && (await slide()) === 1);

    await goSlide(1);
    await pick();
    await goSlide(2);
    await goSlide(1);
    t('AC3 turning the slide lets it go', !(await ringOn()) && (await turns()));
    await goSlide(1);
    t('AC3 a swipe on a photo that is not picked turns', await turns());

    /** The rule, again, after something else was done. */
    const holds = async (name) => {
      await goSlide(1);
      if (await ringOn()) await tap(...(await mid()));
      const on = await pick();
      await tap(...(await mid()));
      const off = !(await ringOn());
      const went = await turns();
      t(`AC5 ${name}`, on && off && went, `${on} ${off} ${went}`);
    };
    await goSlide(1);
    await pick();
    await page.locator('button.chip:visible', { hasText: 'Swap' }).first().click();
    await goSlide(2);
    await tap(...(await mid()));
    t('AC5 Swap still reaches a photo on another slide', (await page.getByRole('button', { name: /^Undo/ }).first().isEnabled()) && (await ringOn()));
    await holds('after Swap');
    await page.getByRole('button', { name: /^Undo/ }).first().click();
    await pause();
    await holds('after Undo');
    await page.getByRole('button', { name: /Another design/ }).first().click();
    await pause(1500);
    await holds('after Another design');
    await page.locator('.v2-back').click();
    await page.waitForSelector('.grid .card');
    await pause(1500);
    await page.goto(URL_);
    await page.locator('.dc').first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(1500);
    await holds('after leaving and coming back');
  }
  // AC5: Window seat, slide 2: one photo starts near the right edge and runs on over slide 3.
  if (part === 'span') {
    await start(8);
    await goSlide(1);
    /** The slide in view on the screen (4:5, in the middle of the picture that shows). */
    const view = async () => {
      const v = await page.locator('.v2-prev').boundingBox();
      const sw = v.height * 0.8;
      return { left: v.x + (v.width - sw) / 2, right: v.x + (v.width + sw) / 2, top: v.y, h: v.height };
    };
    /** A point on this photo, on its half of the slide in view: `a` the right edge of slide 2, `b` the left of slide 3. */
    const on = async (half) => {
      const s = await view();
      return [half === 'a' ? s.right - 14 : s.left + 30, s.top + s.h * 0.52];
    };
    /** Outlined, and the outline runs on over the line between the two slides. */
    const outlined = async (half) => {
      const r = await ringBox();
      const s = await view();
      return !!r && (half === 'a' ? r.left < s.right && r.right > s.right + 8 : r.left < s.left - 8 && r.right > s.left);
    };
    for (const [half, at, way] of [['a', 1, -1], ['b', 2, 1]]) {
      const name = half === 'a' ? 'slide 2' : 'slide 3';
      const pickIt = async () => (await goSlide(at), await tap(...(await on(half))), outlined(half));
      const swipe = async () => {
        const [x, y] = await on(half);
        await drag([[x, y]], [[x + 140 * way, y]]);
        return (await slide()) === at - way; // the finger goes left for the next slide
      };
      t(`AC5 ${name}: a tap on its half outlines it`, await pickIt());
      await shot(`span-${half}`);
      await tap(...(await on(half)));
      t(`AC5 ${name}: a second tap lets it go`, !(await ringOn()));
      t(`AC5 ${name}: then a swipe on it turns`, await swipe());
      const outside = async (what, where) => {
        const was = await pickIt();
        await tap(...(await where()));
        const off = !(await ringOn());
        t(`AC5 ${name}: ${what} lets it go`, was && off, `${was} ${off}`);
        t(`AC5 ${name}: swipe on it turns after ${what}`, await swipe());
      };
      await outside('a tap round the slide', async () => {
        const q = await page.locator('.v2-stage').boundingBox();
        return [q.x + 3, q.y + 6];
      });
      await outside('a tap on the paper', async () => {
        const s = await view();
        return [(s.left + s.right) / 2, s.top + 8];
      });

      // A drag while picked: moves it, on both slides, and stays.
      const see = async (i, h) => (await goSlide(i), await lookAt(...(await on(h)), 24));
      const other = half === 'a' ? ['b', 2] : ['a', 1];
      const before = await see(other[1], other[0]);
      const was = await pickIt();
      const [x, y] = await on(half);
      const c0 = await lookAt(x, y, 24);
      await drag([[x, y]], [[x - 10, y + (half === 'a' ? -45 : 45)]]);
      const c1 = await lookAt(x, y, 24);
      t(`AC5 ${name}: a drag while picked moves it, not the slide`, was && c1 !== c0 && (await slide()) === at && (await outlined(half)));
      await tap(x, y);
      const off = !(await ringOn());
      t(`AC5 ${name}: what was moved stays`, off && (await lookAt(x, y, 24)) === c1);
      t(`AC5 ${name}: and shows on the other half`, await differs(await see(other[1], other[0]), before));
      t(`AC5 ${name}: and is still there on coming back`, !(await differs(await see(at, half), c1)));
    }
  }
  if (part === 'undo') {
    await start(5);
    const head = async () => (await page.locator('.editor.v2 header').first().innerText()).split('\n').filter((l) => l.length > 1)[0];
    const btn = (n) => page.getByRole('button', { name: n }).first();
    const field = () => page.locator('.editor.v2 .words textarea, .editor.v2 .words input[type=text]').first();
    const tool = async (i) => (await page.locator('.v2-bar .v2-tool').nth(i).click(), await pause(900));
    await tool(1);
    await field().fill('Our own words');
    await field().blur();
    await pause(900);
    await tool(0);
    const before = await head();
    await btn(/Another design/).click();
    await pause(7000);
    const after = await head();
    const undo = btn(/^Undo/);
    t('AC8 Another design after a word edit changes the design', after !== before, after.replace(/\n/g, ' '));
    t('AC8 Undo is on', await undo.isEnabled());
    if (await undo.isEnabled()) {
      await undo.click();
      await pause(1500);
      t('AC8 Undo brings the design before back', (await head()) === before);
      await tool(1);
      t('AC8 with the typed words', (await field().inputValue()) === 'Our own words');
      await tool(0);
      const redo = btn(/^Redo/);
      t('AC8 Redo is on', await redo.isEnabled());
      await redo.click();
      await pause(1500);
      t('AC8 Redo goes forward again', (await head()) === after);
      /** The posts in Drafts, each as its design and words. */
      const kept = async () => (await pause(2500), (await readDb(page)).drafts.map((x) => (typeof x.json === 'string' ? JSON.parse(x.json) : x.json)).map((j) => JSON.stringify([j.tpl ?? j.tplId, j.text])));
      const worded = (l) => l.filter((x) => x.includes('Our own words')).length;
      await undo.click();
      await pause(1500);
      const was = await kept();
      await btn(/Another design/).click();
      await pause(7000);
      const now = await kept();
      t('AC8 again after Undo: no second copy of the same draft', now.length === was.length && new Set(now).size === now.length, `${was.length} to ${now.length}`);
      t('AC8 again after Undo: no typed word lost', worded(now) === now.length && now.length >= 2, `${worded(now)}/${now.length}`);
      t('AC8 a new step: Redo is off, Undo is on', !(await redo.isEnabled()) && (await undo.isEnabled()));
      const third = await head();
      await undo.click();
      await pause(1500);
      t('AC8 and Undo comes back from it', (await head()) === before);
      await redo.click();
      await pause(1500);
      t('AC8 and Redo goes to it', (await head()) === third);
    }
    await shot('undo');
  }
  if (part === 'full') {
    const add = () => page.locator('.h-add:visible').first();
    /** The photos in the tray's spots, as drawn. */
    const thumbs = () => page.locator('.a-sheet .h-slot .h-thumb:not(.spare) canvas:visible').evaluateAll((l) => l.map((c) => c.toDataURL()));
    const spare = async () => +((await page.locator('.spare-badge:visible').allInnerTexts())[0]?.match(/\d+/)?.[0] ?? 0);
    const sees = (re) => page.getByText(re).first().waitFor({ timeout: 6000 }).then(() => true, () => false);
    /** Taps the Add tile and picks, where a picker opens. `line`: what should then be said. */
    const pickVia = async (files, line, name) => {
      const asked = page.waitForEvent('filechooser', { timeout: 2000 }).catch(() => null);
      await add().click();
      const c = await asked;
      if (c) await c.setFiles(files);
      const said = line ? await sees(line) : true;
      if (name) await pause(300), await shot(name);
      await pause(2500);
      return { opened: !!c, said };
    };
    const kept = (a, b, n = a.length) => a.slice(0, n).every((x, i) => x === b[i]);

    // A post that keeps no spare photos.
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.locator('.grid .card', { hasText: 'Photo booth strip' }).first().click();
    await page.waitForSelector('.editor.v2 .h-add:visible');
    await pause(2500);
    await pickVia(photos.slice(0, 1));
    const one = await thumbs();
    const some = await pickVia(photos.slice(1, 7), /3 left out/);
    const four = await thumbs();
    t('AC7 more than fit: the free places fill', one.length === 4 && kept(one, four, 1) && four.slice(1).every((x, i) => x !== one[i + 1]));
    t('AC7 the line says how many were left out', some.said);
    t('AC7 the full tile is not an add button', !/add/i.test(await add().innerText()) && !(await add().locator('svg').count()), (await add().innerText()).replace(/\n/g, ' '));
    await shot('full');
    const onFull = await pickVia(photos.slice(7, 9), /Tap a photo, then Replace/, 'full-line');
    t('AC6 Add on a full post says it is full', onFull.said);
    t('AC6 and replaces nothing', kept(four, await thumbs()));
    // The other ways in to the same picker.
    await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(9, 11));
    await pause(2500);
    t('AC6 nor do photos that reach a full post another way', kept(four, await thumbs()));

    // Tips keeps spares, and its pages hold no photo: the only photo place is the avatar.
    // It sits on Home's Creator side.
    const side = (v) => page.evaluate((v) => localStorage.setItem('postique.homeSide', v), v);
    await side('creator');
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.locator('.grid .card', { hasText: /Tips carousel/ }).first().click();
    await page.waitForSelector('.editor.v2 .h-add:visible');
    await pause(2500);
    await pickVia(photos.slice(0, 1));
    const face = await thumbs();
    const two = await pickVia(photos.slice(1, 3), /2 did not fit: kept as spare/, 'full-tips');
    t('AC6 Tips: two more on the one photo are both spare', (await spare()) === 2, `${await spare()} spare`);
    t('AC6 Tips: and the line says so', two.said);
    const after = await thumbs();
    t('AC6 Tips: and nothing is replaced', face.length === 1 && after.length === 1 && after[0] === face[0], `${face.length} to ${after.length}`);
    await side('personal');

    // A post of many slides: it grows, then keeps spares.
    await start(12);
    const twelve = await thumbs();
    // More than the post can ever hold beside the twelve it has.
    const more = await pickVia(photos.slice(12, 36), /kept as spare/);
    const grown = await thumbs();
    const set = await spare();
    const [filled, places] = (await add().locator('em').innerText()).split('/').map(Number);
    t('AC7 fewer free places than picked: they fill and the rest is spare', twelve.every((x) => grown.includes(x)) && filled === places && set > 0 && set === 36 - filled, `${filled}/${places}, ${set} spare`);
    t('AC7 the line says how many did not fit', more.said);
    t('AC7 the full tile is not an add button (with spares)', !/add/i.test(await add().innerText()) && !(await add().locator('svg').count()), (await add().innerText()).replace(/\n/g, ' '));
    await shot('full-spare');
    await pickVia(photos.slice(36, 38));
    t('AC6 a full post that keeps spares: the new ones become spare', (await spare()) === set + 2, `${await spare()}`);
    t('AC6 and replaces nothing there', kept(grown, await thumbs()));

    // A Creator draft that keeps no spares (the Offer Reel) goes through the same code. Its draft is made through the dev server.
    await page.evaluate(() => (localStorage.setItem('postique.dev.creator', '1'), localStorage.setItem('postique.homeSide', 'creator')));
    await page.goto(URL_);
    await pause(1500);
    await page.evaluate(async (src) => {
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      const ph = await Promise.all(src.map(async (u) => ({ blob: await (await fetch(u)).blob(), ow: 3000, oh: 4000 })));
      await createCreatorDraft({ job: 'cr-reel', fmt: 'reel916', photos: ph });
    }, photos.slice(0, 2).map((p) => '/samples/full/' + p.split('/').pop()));
    await page.reload();
    await page.locator('.dr .dc:not(.broken) .dc-open').first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(2000);
    /** The photo file in each spot of the newest draft. */
    const raw = async () => {
      await pause(2500);
      const top = (await readDb(page)).drafts.sort((a, b) => b.updated - a.updated)[0];
      return (typeof top.json === 'string' ? JSON.parse(top.json) : top.json).raw.map((r) => (r ? JSON.stringify(r) : ''));
    };
    const input = page.locator('input[type=file][multiple]:not([data-start-photos])').first();
    await input.setInputFiles(photos.slice(2, 40));
    const full = await raw();
    t('AC7 Creator: the free places fill', full.every(Boolean), `${full.filter(Boolean).length}/${full.length}`);
    await input.setInputFiles(photos.slice(40, 42));
    const said = await sees(/Tap a photo, then Replace/);
    t('AC6 Creator: a full draft says so and replaces nothing', said && (await raw()).join() === full.join(), `${said}`);
  }
  if (part === 'pickrace') {
    // A file that does not open, and a second pick while the first one is still loading. Each decode takes 1.5 s more while `slow` is on.
    const bad = path.join(os.tmpdir(), 'pq-not-a-picture.jpg');
    fs.writeFileSync(bad, 'not a picture');
    const P = (a, n) => [...photos, ...photos].slice(a, a + n);
    await page.addInitScript((ms) => {
      const real = window.createImageBitmap;
      const wait = () => new Promise((r) => setTimeout(r, ms));
      window.createImageBitmap = async (...a) => (window.__slow && a[0] instanceof Blob && (await wait()), real(...a));
      const dec = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = async function () { if (window.__slow) await wait(); return dec.call(this); };
      window.__said = [];
      new MutationObserver(() => {
        for (const e of document.querySelectorAll('[class*=toast], [class*=undo], .v2-say, [role=status], [role=alert]')) {
          const x = e.textContent.trim();
          if (x && x.length < 140 && !window.__said.includes(x)) window.__said.push(x);
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    }, 1500);
    const open = async (name, side = 'personal') => {
      await page.goto(URL_);
      await page.evaluate((s) => localStorage.setItem('postique.homeSide', s), side);
      await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('postique-drafts'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
      await page.reload();
      await page.waitForSelector('.grid .card');
      const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first();
      await card.scrollIntoViewIfNeeded();
      await card.click();
      await page.waitForSelector('.editor.v2 .a-sheet');
      await pause(1500);
      await page.evaluate(() => (window.__said = []));
    };
    const add = (f) => page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(f);
    const slow = (on) => page.evaluate((v) => (window.__slow = v), on);
    /** The newest draft once everything has landed and been saved, and the lines said since the last look. */
    const now = async (wait = 3000) => {
      await pause(wait);
      const top = (await readDb(page)).drafts.sort((a, b) => b.updated - a.updated)[0];
      const j = !top ? {} : typeof top.json === 'string' ? JSON.parse(top.json) : top.json;
      const raw = j.raw ?? [];
      const said = await page.evaluate(() => window.__said.splice(0));
      return { filled: raw.filter(Boolean).length, places: raw.length, first: raw.findIndex((x) => !x), spare: (j.spare ?? []).length, said: said.join(' | ') };
    };
    const show = (r) => `${r.filled}/${r.places} in places, ${r.spare} spare, said "${r.said}"`;
    const noHole = (r) => r.first === -1 || r.first === r.filled;
    const errorShown = async () => (await page.locator('.photo-error').count()) > 0;
    const stillBusy = () => page.locator('.h-thumb.loading, .pg-btn.loading').count();
    const undo = page.locator('.v2-hbtn').first();

    // 1. A file that does not open.
    await open('Birthday');
    await add([bad, ...P(0, 9)]);
    let r = await now();
    t('bad file, Birthday 1 + 9 good: all 5 places fill', r.filled === 5 && r.places === 5, show(r));
    t('bad file, Birthday: 4 left out, and it says so', /: 4 left out/.test(r.said), r.said);
    t('bad file, Birthday: the could-not-open message shows', await errorShown());
    await shot('pickrace-bad');
    await open('Birthday');
    await add([P(0, 1)[0], bad, ...P(1, 2)]);
    r = await now();
    t('bad file, Birthday 3 good + 1 bad in the middle: three places, no hole', r.filled === 3 && noHole(r) && !/left out/.test(r.said), show(r));

    await open('Sold by noon', 'creator');
    await add([bad, ...P(0, 24)]);
    r = await now(5000);
    t('bad file, Creator 1 + 24: every place fills', r.filled === r.places && r.places === 10, show(r));
    t('bad file, Creator: post + spare + left out + not opened = 25', r.filled === 10 && r.spare === 10 && /10 kept as spare, 4 left out/.test(r.said) && (await errorShown()), show(r));
    await open('Sold by noon', 'creator');
    await add(P(0, 7));
    const good = await now();
    await open('Sold by noon', 'creator');
    await add([bad, ...P(0, 7)]);
    r = await now();
    t('bad file, Creator 1 + 7: the post is the one the 7 good ones make', r.filled === good.filled && r.places === good.places && r.spare === good.spare, `${show(r)}; without the bad file ${show(good)}`);
    await open('Sold by noon', 'creator');
    const before = await page.locator('.pchip[aria-pressed]:not(.tog)').count();
    await add(Array(9).fill(bad));
    await pause(3000);
    const after = await page.locator('.pchip[aria-pressed]:not(.tog)').count();
    t('bad files only, 9 of them: no slide is added, nothing to undo, message shows', after === before && !(await undo.isEnabled()) && (await errorShown()), `${before} to ${after} slides`);

    // 2. A second pick while the first is still loading.
    await open('Birthday');
    await slow(true);
    await add(P(0, 3));
    await pause(500);
    await add(P(3, 3));
    await pause(5000);
    await slow(false);
    r = await now();
    t('two picks, Birthday 3 then 3: 5 in the post and 1 counted', r.filled === 5 && /: 1 left out/.test(r.said), show(r));
    t('two picks, Birthday: no shimmer is left', !(await stillBusy()));
    await undo.click();
    r = await now();
    t('two picks: Undo takes back the second pick only', r.filled === 3, show(r));
    await undo.click();
    r = await now();
    t('two picks: a second Undo takes back the first', r.filled === 0 && !(await undo.isEnabled()), show(r));

    /** `n` photos through Add, and one more through an empty spot's own picker while they load. */
    const both = async (n, spotAt) => {
      await open('Birthday');
      await add(P(0, 1));
      await now();
      await slow(true);
      await add(P(1, n));
      await pause(500);
      const asked = page.waitForEvent('filechooser', { timeout: 4000 });
      await page.locator('.a-sheet .h-thumb:has(.slot-tag)')[spotAt]().click();
      await (await asked).setFiles(P(7, 1));
      await pause(4000);
      await slow(false);
      const got = await now();
      t(`one more in an empty spot while ${n} load: no shimmer is left`, !(await stillBusy()));
      return got;
    };
    r = await both(4, 'last');
    t('4 loading + 1 in a spot: 5 in the post and 1 counted', r.filled === 5 && /: 1 left out/.test(r.said), show(r));
    // The two loading land first, on the very spot the single one was chosen for.
    r = await both(2, 'first');
    t('2 loading + 1 in the spot they fill first: all 4 are in the post', r.filled === 4 && noHole(r) && !/left out/.test(r.said), show(r));

    await open('Sold by noon', 'creator');
    await slow(true);
    await add(P(0, 6));
    await pause(500);
    await add(P(6, 6));
    await pause(8000);
    await slow(false);
    r = await now();
    t('two picks, Creator 6 then 6: the post grows to 10 and 2 are spare', r.filled === 10 && r.places === 10 && r.spare === 2, show(r));
    t('two picks, Creator: the line says so', /2 did not fit: kept as spare/.test(r.said), r.said);
    t('two picks, Creator: no shimmer is left', !(await stillBusy()));
    await undo.click();
    r = await now();
    t('two picks, Creator: Undo takes back the second pick only', r.filled === 6 && r.spare === 0, show(r));

    // Leaving in the middle of it.
    await open('Birthday');
    await slow(true);
    await add(P(0, 3));
    await pause(300);
    await add(P(3, 3));
    await pause(300);
    await page.locator('.v2-back').click();
    await pause(6000);
    t('leaving while two picks load: the editor is left', !(await page.locator('.editor.v2').count()));
    await slow(false);
    r = await now();
    t('leaving while two picks load: both still reach the draft', r.filled === 5, show(r));
  }
  t('no page errors', !errors.length, errors[0]?.slice(0, 120));
  await close();
}
console.log(`${st.n - st.bad}/${st.n} ok`);
process.exit(st.bad ? 1 : 0);
