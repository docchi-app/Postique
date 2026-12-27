#!/usr/bin/env node
/*
 * Drag the words with a finger (basic-editing spec, Accept 3a: 4 (reopen and save), 6, 7, 9 to 12, and undo). Against the dev server:
 *   npx vite --port 5199 ; node qa/word-drag.mjs [360] [412]        (env URL, SHOTS=<dir outside the repo>, MAIN=<URL of a main build's dev server> to run compare and swipe there too)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { chromium, makeChecker, openOld, photos } from './drafts-lib.mjs';
import { diffPng, openDraftCard, seedRandom, settle } from './drafts-ui.mjs';
import { anyway } from './anyway.mjs';

const URL_ = process.env.URL || 'http://localhost:5199/';
const { st, check } = makeChecker();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
for (const [w, h, lang] of [[360, 640, 'en'], [412, 915, 'hi']]) {
  if (process.argv[2] && !process.argv.includes(String(w))) continue;
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
  await page.addInitScript(seedRandom); // film grain the same after a reload
  page.on('pageerror', (e) => check('no page error', false, String(e)));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const pause = (ms) => page.waitForTimeout(ms);
  const tag = (t) => `${w} ${lang}: ${t}`;
  const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}-${w}-${lang}.png` });
  const open = async (name, l = lang, url = URL_) => {
    await page.goto(url);
    await page.evaluate((l) => (localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', 'personal')), l);
    await page.reload();
    // The Photo dump is no longer offered: it opens from an old draft of it.
    if (String(name) === '/^Photo dump$/') await openOld(page, 'w0-dump');
    else await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: name }) }).first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(1500);
  };
  const tool = async (n) => {
    if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
    await pause(900);
  };
  /** The ring round the selected words: on screen (cx, cy) and in design units. */
  const ring = () =>
    page.evaluate(() => {
      const e = document.querySelector('.v2-outline.words');
      const c = document.querySelector('.v2 .preview').getBoundingClientRect();
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const k = 360 / c.width;
      return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, x: (r.x - c.x) * k + 4, y: (r.y - c.y) * k + 4, w: r.width * k - 8, h: r.height * k - 8, k };
    });
  const key = () => page.evaluate(() => document.querySelector('.fields .field.cur [data-key]')?.dataset.key);
  const drag = async (x, y, dx, dy, { stop, steps = 8 } = {}) => {
    await touch('touchStart', [x, y]);
    for (let i = 1; i <= steps; i++) (await touch('touchMove', [x + (dx * i) / steps, y + (dy * i) / steps]), await pause(20));
    if (stop) await stop();
    await touch('touchEnd');
    await pause(500);
  };
  const near = (a, b, by = 1) => !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) <= by;
  const say = (r) => (r ? `${r.x.toFixed(1)},${r.y.toFixed(1)}` : 'no ring');
  /** Words from the bar selects nothing (B1): select the first field's words through its box, then put the box down. */
  const pickFirst = async () => {
    await page.locator('.fields [data-key]').first().focus();
    await pause(300);
    await page.evaluate(() => document.activeElement.blur());
    await pause(600);
  };
  const finds = () => page.evaluate(async () => (await import('/src/engine/placed.ts')).placeStats.finds);
  const undo = (n) => page.locator('.v2-hist button').nth(n);

  await open(/^(Birthday wish|बर्थडे विश)$/i);
  await tool(2);
  await page.locator('[data-key=note]').first().focus();
  await page.evaluate(() => document.activeElement.blur());
  await pause(700);
  const home = await ring();
  await tool(1);
  await page.touchscreen.tap(home.cx, home.cy);
  await pause(900);
  check(tag('9 a tap picks the words at home'), (await key()) === 'note', await key());
  await page.evaluate(() => document.activeElement.blur());
  await pause(500);
  let r = await ring();
  const n0 = await finds();
  const scroll0 = await page.evaluate(() => scrollY);
  await drag(r.cx, r.cy, 17, -61, {
    stop: async () => {
      check(tag('the box shows under the finger'), await page.evaluate(() => getComputedStyle(document.querySelector('.v2-outline.words')).opacity === '1' && getComputedStyle(document.querySelector('.v2-outline.words')).position === 'absolute'));
      await shot('drag');
    },
  });
  const at = await ring();
  check(tag('12 no dry run during a drag'), (await finds()) === n0);
  check(tag('no page scroll'), (await page.evaluate(() => scrollY)) === scroll0);
  check(tag('moved with the finger, within the snap'), Math.abs(at.x - r.x - 17 * r.k) <= 6.5 && Math.abs(at.y - r.y + 61 * r.k) <= 6.5, `${say(r)} to ${say(at)}`);
  await shot('moved');
  await undo(0).click();
  await pause(500);
  check(tag('undo takes the whole drag back'), near(await ring(), r));
  await undo(1).click();
  await pause(500);
  check(tag('redo'), near(await ring(), at));
  await tool(1);
  await page.touchscreen.tap(at.cx, at.cy);
  await pause(900);
  check(tag('9 a tap picks the same words after the move'), (await key()) === 'note', await key());
  await page.evaluate(() => document.activeElement.blur());
  await pause(500);
  for (const [dx, dy] of [[-400, -700], [400, -700], [400, 700], [-400, 700]]) {
    r = await ring();
    await drag(r.cx, r.cy, dx, dy, { steps: 4 });
    const c = await ring();
    check(tag('7 inside the limits'), c.x >= 11.4 && c.x + c.w <= 348.6 && c.y >= 82.6 && c.y + c.h <= 557.4, say(c));
  }
  await page.locator('.w-back').click();
  await pause(500);
  check(tag('Put back'), near(await ring(), home) && !(await page.locator('.w-back').count()), say(await ring()));
  r = await ring();
  await touch('touchStart', [r.cx, r.cy]);
  await pause(400);
  check(tag('no compare while words are selected'), !(await page.locator('.badge.show').count()));
  await touch('touchCancel');

  await open(/^(Trip ticket|Boarding pass|ट्रिप टिकट)$/i);
  await tool(2);
  await pickFirst();
  r = await ring();
  check(tag('10 the note shows'), (await page.locator('.w-fixed').count()) === 1);
  await shot('locked');
  await drag(r.cx, r.cy, 0, 60);
  check(tag('10 locked words stay'), near(await ring(), r, 0.5));
  // ---- The rest runs in English at both sizes. ----
  const en = (t) => `${w} en: ${t}`;
  const blur = async () => (await page.evaluate(() => document.activeElement?.blur?.()), await pause(600));
  const card = () => page.locator('.v2 .preview').boundingBox();
  const bitmap = () => page.evaluate(() => document.querySelector('.v2-prev .preview-canvas > canvas:not(.ghost)').toDataURL());
  /** Screen point of a design point (360 wide) on the card. */
  const onCard = async (x, y) => {
    const c = await card();
    return [c.x + (x * c.width) / 360, c.y + (y * c.width) / 360];
  };
  /** Hold a finger still and say whether "compare" came up, and went away again. */
  const holds = async ([x, y]) => {
    await touch('touchStart', [x, y]);
    await pause(500);
    const on = (await page.locator('.badge.show').count()) > 0;
    await touch('touchEnd');
    await pause(500);
    return `${on}/${(await page.locator('.badge.show').count()) > 0}`;
  };
  const layout = async (i) => {
    await tool(3);
    if (!(await page.locator('.layouts .layout:visible').count())) await page.locator('[role=tab]:visible', { hasText: 'Layout' }).first().click();
    await page.locator('.layouts .layout:visible').nth(i).click();
    await pause(900);
  };
  /** "Original" shows while held only when a filter is on. */
  const filter = async () => {
    await tool(3);
    if (!(await page.locator('.filters .filter:visible').count())) await page.locator('[role=tab]:visible').nth(1).click();
    await page.locator('.filters .filter:visible').nth(1).click();
    await pause(900);
    await tool(1);
    await pause(900);
  };
  /** A sample photo, or with `big` the same one drawn large, so no "may look soft" dot comes up on the picture. */
  const addPhoto = async (big) => {
    let file = photos[0];
    if (big) {
      const b64 = await page.evaluate(async (src) => {
        const im = new Image();
        im.src = src;
        await im.decode();
        const k = Object.assign(document.createElement('canvas'), { width: im.width * 3, height: im.height * 3 });
        k.getContext('2d').drawImage(im, 0, 0, k.width, k.height);
        return k.toDataURL('image/jpeg', 0.9).split(',')[1];
      }, `data:image/jpeg;base64,${fs.readFileSync(photos[0]).toString('base64')}`);
      file = { name: 'big.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') };
    }
    await page.locator('input[type=file][multiple]').first().setInputFiles([file]);
    await pause(2500);
  };
  const slide = () => page.evaluate(() => document.querySelector('.v2-prev')?.dataset.slide);

  // Accept 6: a move in one layout stays there.
  await open(/^Photo dump story$/, 'en');
  await tool(2);
  await page.locator('.fields .field input, .fields .field textarea').first().focus();
  await blur();
  const d4home = await ring();
  const field = await key();
  await drag(d4home.cx, d4home.cy, 25, 90);
  const d4moved = await ring();
  check(en(`6 moved in layout A (${field})`), !!d4moved && !near(d4moved, d4home, 10), `${say(d4home)} to ${say(d4moved)}`);
  await layout(1);
  await tool(2);
  await page.locator(`[data-key="${field}"]`).first().focus();
  await blur();
  const other = await ring();
  check(en('6 layout B is untouched'), !!other && !(await page.locator('.w-back').count()), say(other));
  await shot('layout-b');
  await layout(0);
  await tool(2);
  await page.locator(`[data-key="${field}"]`).first().focus();
  await blur();
  check(en('6 back to A, the move is there'), near(await ring(), d4moved) && (await page.locator('.w-back').count()) === 1, say(await ring()));
  await shot('layout-a');

  // A photo picked in Photos: words win where they are, the photo moves elsewhere.
  await open(/^Solo cover$/, 'en');
  await page.locator('input[type=file][multiple]').first().setInputFiles([photos[0]]);
  await pause(2500);
  await tool(1);
  await page.touchscreen.tap(...(await onCard(180, 130)));
  await pause(900);
  const mkey = await key();
  await blur();
  const mhome = await ring();
  await tool(1);
  await page.touchscreen.tap(...(await onCard(180, 420)));
  await pause(1200);
  check(en('photo picked'), (await page.locator('.crop-seg').count()) > 0);
  let pic = await bitmap();
  await drag(...(await onCard(120, 420)), 60, 40);
  await pause(1200);
  check(en('a drag off the words moves the photo'), (await bitmap()) !== pic && (await page.locator('.v2-bar .v2-tool:nth-child(1).on').count()) === 1);
  await shot('photo-panned');
  await tool(2);
  await page.locator(`[data-key="${mkey}"]`).first().focus();
  await blur();
  check(en('... and the words stay'), near(await ring(), mhome) && !(await page.locator('.w-back').count()), say(await ring()));
  await tool(1);
  await page.touchscreen.tap(...(await onCard(180, 420)));
  await pause(1200);
  check(en('photo picked again'), (await page.locator('.crop-seg').count()) > 0);
  // since the last fixes a finger on a picked photo moves the photo, also where words lie over it
  pic = await bitmap();
  await drag(mhome.cx, mhome.cy, 10, 150);
  await pause(1200);
  check(en('a drag on the words of a picked photo moves the photo'), (await bitmap()) !== pic && (await page.locator('.v2-bar .v2-tool:nth-child(1).on').count()) === 1);
  await tool(2);
  await page.locator(`[data-key="${mkey}"]`).first().focus();
  await blur();
  check(en('... the words stay again'), near(await ring(), mhome) && !(await page.locator('.w-back').count()), `${mkey}: ${say(mhome)} to ${say(await ring())}`);
  await shot('photo-words');

  // A second finger during a word drag makes it a pinch (slice 3b): the drag so far stays, the size follows both fingers.
  await open(/^Birthday wish$/, 'en');
  await tool(2);
  await page.locator('[data-key=note]').first().focus();
  await blur();
  r = await ring();
  await page.evaluate(() => {
    window.__downs = [];
    document.addEventListener('pointerdown', (e) => window.__downs.push(e.isPrimary), true);
    window.__ups = 0;
    document.addEventListener('pointerup', () => window.__ups++, true);
  });
  const p1 = (f) => [r.cx + 30 * f, r.cy - 70 * f];
  const far = await onCard(60, 200);
  await touch('touchStart', p1(0));
  await touch('touchMove', p1(0.3));
  await pause(60);
  await touch('touchStart', p1(0.3), far);
  await touch('touchMove', p1(0.5), [far[0] + 80, far[1] + 60]);
  await pause(400);
  check(en('second finger: no compare'), !(await page.locator('.badge.show').count()));
  const two = await ring();
  check(en('second finger: a pinch, the words get smaller'), !!two && two.w < r.w * 0.95 && two.cy < r.cy - 5, `${say(r)} to ${say(two)}`);
  // Lifting only the second finger.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: far[0] + 80, y: far[1] + 60, id: 1 }] });
  await pause(100);
  const lifted = await page.evaluate(() => [window.__downs.join(), window.__ups]);
  await touch('touchMove', p1(0.8));
  await pause(60);
  await touch('touchMove', p1(1));
  await pause(60);
  await touch('touchEnd');
  await pause(600);
  check(en('second finger went down and up alone'), lifted[0] === 'true,false' && lifted[1] === 1, lifted.join(' | '));
  check(en('one finger lifted ends the pinch: the other changes nothing more'), near(await ring(), two, 1.5), `${say(two)} vs ${say(await ring())}`);
  await page.locator('.w-back').click();
  await pause(600);

  // Words over other words: the note (in the sheet's title, or a toast) comes and goes.
  const over = () => page.locator('[role=status]:visible', { hasText: 'over other words' }).count();
  let noted = false;
  for (let dy = 60; dy <= 420 && !noted; dy += 45) {
    r = await ring();
    await drag(r.cx, r.cy, 0, -dy * (w / 412), { steps: 4 });
    noted = (await over()) > 0;
    if (noted) await shot('overlap');
    else if (await page.locator('.w-back').count()) (await page.locator('.w-back').click(), await pause(500));
  }
  check(en('overlap note shows'), noted);
  await pause(3600);
  check(en('... and goes away'), noted && !(await over()));
  if (await page.locator('.w-back').count()) await page.locator('.w-back').click();
  await pause(600);

  // Keyboard up on the Words sheet.
  const rest = await ring();
  await page.locator('[data-key=note]').first().focus();
  await page.setViewportSize({ width: w, height: h - 290 });
  await pause(1500);
  check(en('keyboard: up'), !(await page.locator('.v2-top').isVisible()));
  const up = await ring();
  await shot('keyboard');
  check(en('keyboard: the ring is on the same words'), !!up && Math.hypot(up.x - rest.x, up.y - rest.y) <= 2 && Math.abs(up.w - rest.w) <= 3, `${say(rest)} ${rest.w.toFixed(0)} vs ${up && say(up)} ${up?.w.toFixed(0)}`);
  if (up) {
    const sc = await page.evaluate(() => scrollY);
    await drag(up.cx, up.cy, 0, -30);
    await pause(900);
    const k1 = await ring();
    await shot('keyboard-dragged');
    const moved = !!k1 && Math.abs(k1.y - (up.y - 30 * up.k)) <= 7;
    check(en('keyboard: a drag works or does nothing'), moved || near(k1, up, 1), `${moved ? 'works' : 'off'}: ${say(up)} to ${k1 && say(k1)}`);
    check(en('keyboard: no scroll, no compare, box stays focused'), (await page.evaluate(() => scrollY)) === sc && !(await page.locator('.badge.show').count()) && (await page.evaluate(() => document.activeElement?.dataset.key)) === 'note');
  }
  await page.setViewportSize({ width: w, height: h });
  await blur();

  // Compare and swipe with no words touched, here and (MAIN) on main.
  const same = {};
  for (const [name, url] of [['branch', URL_], ['main', process.env.MAIN]]) {
    if (!url) continue;
    const got = (same[name] = []);
    await open(/^Birthday wish$/, 'en', url);
    await filter();
    got.push(await holds(await onCard(40, 600)));
    await tool(2);
    await blur();
    await tool(1);
    got.push(await holds(await onCard(180, 560)));
    await open(/^Solo cover$/, 'en', url);
    await filter();
    got.push(await holds(await onCard(180, 420)));
    got.push(await holds(await onCard(180, 130))); // on movable words that are not selected: holding still compares, as before
    await open(/^Photo dump$/, 'en', url);
    await filter();
    const s0 = await slide();
    const [sx, sy] = await onCard(270, 300);
    got.push(await holds([sx, sy]));
    await drag(sx, sy, -150, 4);
    await pause(900);
    const s1 = await slide();
    await drag(...(await onCard(90, 300)), 150, 4);
    await pause(900);
    got.push(`${s0}>${s1}>${await slide()}`);
  }
  check(en('hold to compare on a story and on a carousel'), same.branch.slice(0, 5).every((v) => v === 'true/false'), same.branch.join(' '));
  check(en('swipe between slides'), same.branch[5] === '0>1>0', same.branch[5]);
  if (same.main) check(en('compare and swipe as on main'), same.main.join() === same.branch.join(), `main ${same.main.join(' ')}`);

  // A moved word after leaving the editor: same picture and same saved file.
  const save = async () => {
    await page.locator('.v2-preview').click();
    await pause(2500);
    await page.getByRole('button', { name: 'Save to phone' }).click();
    await anyway(page);
    await pause(1500);
    // The image (a video file is not the same byte for byte from one run to the next).
    await page.locator('button:visible', { hasText: 'Image' }).first().click();
    await page.getByRole('button', { name: 'Make it' }).click();
    const down = page.getByRole('button', { name: 'Download', exact: true });
    await down.waitFor({ timeout: 60000 });
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), down.click()]);
    const file = [dl.suggestedFilename(), fs.readFileSync(await dl.path())];
    await pause(800);
    return file;
  };
  const leave = async () => {
    await page.goto(URL_);
    await page.waitForSelector('.dr .dc .dc-open', { timeout: 15000 });
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The preview draws the photo from whichever shrunk copy was ready first (resize.ts `covered`), so two visits can settle on copies of
  // other sizes: the same place, other pixels (up to about 33 of 255). Copies made on the spot are always the same size, so any difference is real.
  await page.evaluate(() => localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'));
  await open(/^Birthday wish$/, 'en');
  await page.evaluate(() => new Promise((res) => ((indexedDB.deleteDatabase('postique-drafts').onsuccess = res), setTimeout(res, 1500))));
  await open(/^Birthday wish$/, 'en');
  await addPhoto(true);
  await tool(2);
  await page.locator('[data-key=note]').first().focus();
  await blur();
  r = await ring();
  await drag(r.cx, r.cy, 30, -90);
  const kept = await ring();
  await pause(2000);
  /** The post's own canvas with the sheet closed (no hints or dots over it), once it holds still. */
  const still = async () => {
    await blur();
    if (await page.locator('.v2-bar .v2-tool.on').count()) await page.locator('.v2-bar .v2-tool.on').click();
    await pause(1500);
    await settle(page);
    return Buffer.from((await bitmap()).split(',')[1], 'base64');
  };
  const before = await still();
  const file1 = await save();
  await leave();
  await openDraftCard(page, 0);
  const after = await still();
  const diff = await diffPng(page, before, after);
  // The photo may come back 1 to 2 shades of 255 off on some runs; one that moved or was cropped anew differs far more at its edges.
  check(en('reopened: the same picture'), before.equals(after) || (!diff.size && diff.max <= 3), JSON.stringify(diff));
  if (process.env.SHOTS) for (const [n, f] of [['before', before], ['after', after]]) fs.writeFileSync(`${process.env.SHOTS}/reopen-${n}-${w}.png`, f);
  const file2 = await save();
  check(en('reopened: Save to phone gives the same file'), file1[1].equals(file2[1]), `${file1[0]} ${file1[1].length} / ${file2[0]} ${file2[1].length}`);
  if (process.env.SHOTS) fs.writeFileSync(`${process.env.SHOTS}/saved-${w}-${file2[0]}`, file2[1]);
  await page.goto(URL_);
  await openDraftCard(page, 0);
  await tool(2);
  await page.locator('[data-key=note]').first().focus();
  await blur();
  check(en('reopened: the word is where it was left'), near(await ring(), kept), `${say(kept)} vs ${say(await ring())}`);

  // the layout follows the photos: words the person moved stay where they are when it changes
  await open(/^(Photo dump story|फ़ोटो डंप स्टोरी)$/);
  const add = async (from, to) => {
    await tool(1);
    await page.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(from, to));
    await pause(2000);
  };
  const pickWords = async () => {
    await tool(2);
    await page.locator('.fields [data-key]').first().focus();
    await blur();
    return ring();
  };
  await add(0, 3);
  const h0 = await pickWords();
  await tool(1);
  await drag(h0.cx, h0.cy, 12, 90);
  const moved = await pickWords();
  await add(3, 4);
  const later = await pickWords();
  check(en('auto layout changes: moved words stay'), !near(h0, moved, 20) && near(later, moved, 2), `home ${say(h0)}, moved ${say(moved)}, after a 4th photo ${say(later)}`);
  await undo(0).click();
  await pause(700);
  const back = await pickWords();
  await undo(1).click();
  await pause(700);
  check(en('layout change and photo are one step'), near(back, moved, 2) && near(await pickWords(), later, 2), `${say(back)}; ${say(await ring())}`);
  await pause(2500);
  await page.goto(URL_);
  await openDraftCard(page, 0);
  check(en('reopened after the layout change: words where they were'), near(await pickWords(), later, 2), `${say(later)} vs ${say(await ring())}`);
}
await browser.close();
console.log(st.bad ? `${st.bad} FAILED of ${st.n}` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
