#!/usr/bin/env node
/*
 * Basic editing, Accept 1a lines 4, 6, 7, 8, 9, 10 in the real editor (plus undo/redo across an Enter).
 *   npm run build && npx vite preview --port 4173;  npx vite --port 5199 (Creator part only)
 *   node qa/enter-ui.mjs draw|creator|export      env: URL, DEV
 * Export compare: the saved file is scaled to the preview canvas's size; "same" = mean channel difference <= MEAN
 * and share of pixels off by more than 48 <= BIG. A one-line control must score clearly worse.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { addPhotos, launch, makeChecker, seed } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const URL_ = process.env.URL || 'http://localhost:4173';
const DEV = process.env.DEV || 'http://localhost:5199';
const part = process.argv[2] || 'draw';
const MEAN = 6;
const BIG = 0.03;
const { st, check } = makeChecker();
const CANVAS = '.v2-prev .preview-canvas > canvas:not(.ghost)';

const wait = (p, ms = 500) => p.waitForTimeout(ms);
async function openRow(p) {
  await p.locator('.dc[data-draft] .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await wait(p, 1500);
}
async function openDraft(p, tplId, text = {}, url = URL_) {
  await p.goto(url);
  await p.waitForSelector('.grid .card');
  await p.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('postique-drafts'); q.onsuccess = q.onerror = q.onblocked = r; }));
  await p.reload();
  await p.waitForSelector('.grid .card');
  await wait(p, 300);
  await seed(p, [{ id: 't', tplId, json: JSON.stringify({ tpl: tplId, raw: [], filter: 'original', strength: 70, watermark: true, text }) }]);
  await p.reload();
  await openRow(p);
}
const toolBtn = (p) => p.locator('.v2-bar .v2-tool', { hasText: 'Words' });
async function words(p, open = true) {
  const on = await p.locator('.v2-bar .v2-tool.on', { hasText: 'Words' }).count();
  if (!!on !== open) {
    await toolBtn(p).click();
    await wait(p, 600);
  }
}
const field = (p, key) => p.locator(`.fields [data-key="${key}"]`);
/** Types into a field with real key presses; "\n" is the Enter key. */
async function type(p, key, value) {
  await words(p);
  const f = field(p, key);
  await f.click();
  await f.press('Control+a');
  await f.press('Backspace');
  for (const [i, line] of value.split('\n').entries()) {
    if (i) await p.keyboard.press('Enter');
    if (line) await p.keyboard.type(line);
  }
  await wait(p, 700);
}
const shot = (p) => p.evaluate((s) => document.querySelector(s).toDataURL('image/png'), CANVAS);
/** Pixel comparison of two images (data URLs); b is scaled to a's size. bbox is in a's pixels. */
const diff = (p, a, b) =>
  p.evaluate(async ([a, b]) => {
    const load = async (u) => createImageBitmap(await (await fetch(u)).blob());
    const [x, y] = [await load(a), await load(b)];
    const data = (img) => {
      const c = new OffscreenCanvas(x.width, x.height);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, x.width, x.height);
      return g.getImageData(0, 0, x.width, x.height).data;
    };
    const [m, n] = [data(x), data(y)];
    let sum = 0, big = 0, any = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < m.length; i += 4) {
      const d = [0, 1, 2].map((k) => Math.abs(m[i + k] - n[i + k]));
      const worst = Math.max(...d);
      sum += d[0] + d[1] + d[2];
      if (worst > 0) any++;
      if (worst > 48) {
        big++;
        const px = (i / 4) % x.width, py = Math.floor(i / 4 / x.width);
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
    }
    const np = m.length / 4;
    return { any, mean: sum / np / 3, big: big / np, w: x.width, h: x.height, box: x1 < 0 ? null : { x0, y0, x1, y1 } };
  }, [a, b]);
const fmt = (d) => `mean ${d.mean.toFixed(2)}, big ${(d.big * 100).toFixed(2)}%, ${d.any}px`;

// ── 4, 6, 7, 8, undo/redo, old one-line drafts
async function draw() {
  const L = await launch({ reduce: true });
  const p = L.page;
  await L.ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const [tpl, key] of [['chrome', 'title'], ['w5-album', 'title']]) {
    await openDraft(p, tpl);
    await type(p, key, 'Chai time\nby the sea');
    const clean = await shot(p);
    await type(p, key, 'Chai time by the sea');
    check(`4 ${tpl} control: two lines differ from one`, (await diff(p, clean, await shot(p))).any > 500);
    for (const [name, v] of [['leading', '\nChai time\nby the sea'], ['trailing', 'Chai time\nby the sea\n'], ['triple', 'Chai time\n\n\nby the sea']]) {
      await type(p, key, v);
      const d = await diff(p, clean, await shot(p));
      check(`4 ${tpl} ${name} Enter draws as clean`, d.any === 0, fmt(d));
    }
    // chrome's shine never stops, so two identical drafts differ frame to frame: pass if any two frames are identical
    const frames = async (value) => {
      await openDraft(p, tpl, { [key]: value });
      await words(p);
      await field(p, key).click();
      await wait(p, 700);
      await words(p, false);
      const out = [];
      for (let i = 0; i < 8; i++) (await wait(p, 370), out.push(await shot(p)));
      return out;
    };
    const lf = await frames('Chai time\nby the sea');
    const crlf = await frames('Chai time\r\nby the sea');
    let best = null;
    for (const a of crlf) for (const b of lf) {
      if (best?.any === 0) break;
      const d = await diff(p, a, b);
      if (!best || d.any < best.any) best = d;
    }
    check(`4 ${tpl} stored \\r\\n draws as \\n`, best.any === 0, fmt(best));
  }

  // 6: one-line fields
  for (const [tpl, key] of [['w5-album', 'date'], ['ticket', 'from']]) {
    await openDraft(p, tpl);
    await words(p);
    const f = field(p, key);
    check(`6 ${tpl}.${key} is an <input>`, (await f.evaluate((e) => e.tagName)) === 'INPUT');
    await f.fill('Goa');
    await f.press('End');
    await f.press('Enter');
    check(`6 ${tpl}.${key} Enter adds nothing`, (await f.inputValue()) === 'Goa', JSON.stringify(await f.inputValue()));
    await f.press('Control+a');
    await p.evaluate(() => navigator.clipboard.writeText('North\r\nGoa\n\nbeach'));
    await f.press('Control+v');
    check(`6 ${tpl}.${key} pasted breaks become spaces`, (await f.inputValue()) === 'North Goa beach', JSON.stringify(await f.inputValue()));
  }

  // 7: tap either line, ring holds both
  for (const [tpl, key] of [['chrome', 'title'], ['w5-album', 'title'], ['countdown', 'title']]) {
    await openDraft(p, tpl);
    const v = async (s) => (await type(p, key, s), await words(p, false), await shot(p));
    const both = await v('MANGO\nLASSI');
    const l1 = await diff(p, both, await v('PEDAS\nLASSI'));
    const l2 = await diff(p, both, await v('MANGO\nCURDS'));
    await v('MANGO\nLASSI');
    check(`7 ${tpl} both lines drawn`, !!l1.box && !!l2.box && l2.box.y0 > l1.box.y0);
    if (!l1.box || !l2.box) continue;
    await words(p);
    await field(p, key).click();
    await wait(p, 900);
    const ring = await p.locator('.v2-outline').boundingBox().catch(() => null);
    const cv = await p.locator(CANVAS).boundingBox();
    const scr = (b, d) => ({ x0: cv.x + (b.x0 / d.w) * cv.width, x1: cv.x + (b.x1 / d.w) * cv.width, y0: cv.y + (b.y0 / d.h) * cv.height, y1: cv.y + (b.y1 / d.h) * cv.height });
    const s = [scr(l1.box, l1), scr(l2.box, l2)];
    check(`7 ${tpl} ring holds both lines`, !!ring && s.every((b) => (b.y0 + b.y1) / 2 >= ring.y && (b.y0 + b.y1) / 2 <= ring.y + ring.height), ring ? `ring y ${ring.y | 0}-${(ring.y + ring.height) | 0}, lines ${s.map((b) => `${b.y0 | 0}-${b.y1 | 0}`)}` : 'no ring');
    await words(p, false);
    for (const [i, lb] of [l1, l2].entries()) {
      await p.evaluate(() => document.activeElement?.blur());
      await words(p, false);
      const b = scr(lb.box, lb);
      const box = await p.locator(CANVAS).boundingBox();
      // the canvas may sit elsewhere once the sheet closed: map again
      const x = box.x + ((b.x0 + b.x1) / 2 - cv.x) * (box.width / cv.width);
      const y = box.y + ((b.y0 + b.y1) / 2 - cv.y) * (box.height / cv.height);
      await p.mouse.click(x, y);
      await wait(p, 900);
      const got = await p.evaluate(() => document.activeElement?.dataset?.key ?? document.querySelector('.field.cur [data-key]')?.dataset.key ?? null);
      check(`7 ${tpl} tap on line ${i + 1} selects ${key}`, got === key, String(got));
    }
  }

  // 8: leave, reopen, reload (Hindi)
  const hi = 'चाय का समय\nसमंदर किनारे';
  await openDraft(p, 'w5-album');
  await words(p);
  await field(p, 'title').fill(hi);
  await wait(p, 2500);
  const before = await shot(p);
  for (const how of ['back', 'reload']) {
    if (how === 'back') await p.locator('.v2-top button').first().click();
    else await p.reload();
    await p.waitForSelector('.dc[data-draft]');
    await openRow(p);
    await words(p);
    const got = await field(p, 'title').inputValue();
    check(`8 Hindi break kept after ${how}`, got === hi, JSON.stringify(got));
  }
  await field(p, 'title').click();
  await wait(p, 700);
  const d8 = await diff(p, before, await shot(p));
  check('8 reopened draft draws the same', d8.big < 0.002, fmt(d8));

  // undo and redo across an Enter
  await openDraft(p, 'chrome');
  await type(p, 'title', 'Uno\nDos');
  const f = field(p, 'title');
  const two = await shot(p);
  let n = 0;
  while (n < 12 && (await f.inputValue()).includes('\n')) (await f.press('Control+z'), n++);
  const un = await f.inputValue();
  check('undo takes the Enter back', !un.includes('\n'), JSON.stringify(un));
  await wait(p, 600);
  check('undo redraws', (await diff(p, two, await shot(p))).any > 100);
  for (let i = 0; i < n; i++) await f.press('Control+Shift+Z');
  await wait(p, 700);
  check('redo brings the break back', (await f.inputValue()) === 'Uno\nDos', JSON.stringify(await f.inputValue()));
  const dr = await diff(p, two, await shot(p));
  check('redo draws the same', dr.any === 0, fmt(dr));

  // 9: an old draft with a break in a one-line field
  for (const [tpl, key] of [['w5-album', 'date'], ['ticket', 'from']]) {
    await openDraft(p, tpl, { [key]: 'North\nGoa' });
    check(`9 old break in ${tpl}.${key}: opens`, (await p.locator(CANVAS).count()) === 1);
    await words(p);
    const got = await field(p, key).inputValue();
    check(`9 old break in ${tpl}.${key}: both words, not glued`, got === 'North Goa', JSON.stringify(got));
  }
  check('no page errors', !L.errors.length, L.errors.slice(0, 3).join(' | '));
  await L.close();
}

// ── Creator post: lines 4, 8, 9 (dev server: the kit and draft are made through the app's own modules)
async function creator() {
  const L = await launch({ reduce: true, init: () => { try { localStorage.setItem('postique.dev.creator', '1'); } catch { /* about:blank */ } } });
  const p = L.page;
  const make = async (job, text, item = 'Double Choc Cookies') => {
    await p.goto(DEV);
    await p.waitForSelector('.grid .card', { timeout: 90000 });
    await p.evaluate(async ([job, text, item]) => {
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
      await kitStore.put({ ...NEUTRAL_KIT, name: 'Gulmohar Bakes', kind: 'food', lang: 'en', colour: KIND_COLOUR.food, signature: KIND_SIGNATURE.food, priceLists: [{ id: 'a', title: 'Menu', items: [{ name: item, price: '₹480' }] }] });
      const c = document.createElement('canvas');
      c.width = 900; c.height = 1200;
      const g = c.getContext('2d');
      g.fillStyle = '#8a5a30';
      g.fillRect(0, 0, 900, 1200);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      await createCreatorDraft({ job, fmt: 'feed45', photos: [{ blob, ow: 3000, oh: 4000 }], ...(text ? { text } : {}) });
    }, [job, text ?? null, item]);
    await p.reload();
    await openRow(p);
  };
  const caption = async () => {
    await words(p, false);
    await p.locator('.v2-top .v2-preview').click();
    await p.waitForSelector('.shd-cap-t', { timeout: 30000 });
    return (await p.locator('.shd-cap-t').textContent()).trim();
  };
  await make('cr-newin');
  const KEY = 'b1.name';
  await type(p, KEY, 'Double\nChoc Cookies');
  const two = await shot(p);
  await type(p, KEY, '\nDouble\n\n\nChoc Cookies\n');
  const d4 = await diff(p, two, await shot(p));
  check('4 Creator outer and triple Enter draw as clean', d4.any === 0, fmt(d4));
  await type(p, KEY, 'Double Choc Cookies');
  check('4 Creator control: two lines differ from one', (await diff(p, two, await shot(p))).any > 500);
  await type(p, KEY, 'Double\nChoc Cookies');
  await wait(p, 2000);
  await p.reload();
  await p.waitForSelector('.dc[data-draft]');
  await openRow(p);
  await words(p);
  check('8 Creator break kept after reload', (await field(p, KEY).inputValue()) === 'Double\nChoc Cookies');
  // 9: the caption reads the draft's headline (`name`) against the price list; a break on either side must not lose the item
  for (const [what, text, item] of [['headline', { name: 'Double Choc\nCookies' }, undefined], ['price list name', { name: 'Double Choc Cookies' }, 'Double Choc\nCookies']]) {
    await make('cr-newin', text, item);
    const cap = await caption();
    check(`9 break in the ${what}: caption has item and price`, cap.includes('Double Choc Cookies, ₹480'), cap);
  }
  // old drafts with a break in a field that is one line now
  for (const [job, key] of [['cr-prices', 'b1.name'], ['cr-restock', 'b1.name'], ['cr-restock', 'name']]) {
    await make(job, { [key]: 'Double Choc\nCookies' });
    check(`9 old break in ${job} ${key}: opens`, (await p.locator(CANVAS).count()) === 1);
    await words(p);
    if (await field(p, key).count()) {
      const got = await field(p, key).first().inputValue();
      check(`9 old break in ${job} ${key}: both words, not glued`, /^Double Choc\sCookies$/.test(got), JSON.stringify(got));
    }
    const c = await caption().catch((e) => 'NO CAPTION ' + e.message.slice(0, 80));
    check(`9 old break in ${job} ${key}: caption still made`, !c.startsWith('NO ') && c.length > 5, c);
  }
  check('no page errors', !L.errors.length, L.errors.slice(0, 3).join(' | '));
  await L.close();
}

// ── 10: the saved file against the preview
async function exportPart() {
  const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
  const save = async (p) => {
    const dls = [];
    p.on('download', (d) => dls.push(d));
    await p.locator('.v2-top .v2-preview').click();
    await wait(p, 800);
    await p.locator('.pv-actions .primary').click();
    await anyway(p);
    await wait(p, 800);
    const vid = p.locator('button.kind.tick[aria-checked=true]', { hasText: 'Swipe video' });
    if (await vid.count()) await vid.click();
    await p.locator('.sheet-body .primary.wide').click();
    await p.waitForSelector('.sheet-body .result', { timeout: 600000 });
    await p.locator('.sheet-body .secondary.wide').click();
    await wait(p, 3000);
    return Promise.all(dls.map(async (d) => ({ name: d.suggestedFilename(), path: await d.path() })));
  };
  // A carousel's canvas has margins and a dimmed neighbour round the slide: cut out the 4:5 slide (its top and bottom found on the middle column).
  const slideOnly = (p, url) =>
    p.evaluate(async (u) => {
      const img = await createImageBitmap(await (await fetch(u)).blob());
      const c = new OffscreenCanvas(img.width, img.height);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const col = g.getImageData(img.width >> 1, 0, 1, img.height).data;
      const lit = [...Array(img.height).keys()].filter((y) => col[y * 4 + 3] > 200 && col[y * 4] + col[y * 4 + 1] + col[y * 4 + 2] > 30);
      const h = lit.at(-1) - lit[0] + 1;
      const w = Math.round(h * 0.8);
      const out = new OffscreenCanvas(w, h);
      out.getContext('2d').drawImage(img, (img.width - w) / 2, lit[0], w, h, 0, 0, w, h);
      const b = new Uint8Array(await (await out.convertToBlob()).arrayBuffer());
      let t = '';
      for (const x of b) t += String.fromCharCode(x);
      return 'data:image/png;base64,' + btoa(t);
    }, url);
  const lastFrame = async (file) => {
    const { execFileSync } = await import('node:child_process');
    execFileSync('ffmpeg', ['-v', 'error', '-sseof', '-0.2', '-i', file, '-frames:v', '1', '-f', 'image2', '-c:v', 'png', '-y', file + '.png']);
    return dataUrl(file + '.png', 'image/png');
  };
  const same = (d) => d.mean <= MEAN && d.big <= BIG;
  const text = { title: 'चाय का समय\nby the sea' };
  for (const [kind, tpl] of [['story', 'bento'], ['carousel', 'w5-album']]) {
    const L = await launch({ reduce: true });
    const p = L.page;
    await openDraft(p, tpl, { title: 'चाय का समय by the sea' });
    await addPhotos(p, 8);
    await wait(p, 2500);
    const look = async () => (kind === 'carousel' ? slideOnly(p, await shot(p)) : shot(p));
    const one = await look();
    await openDraft(p, tpl, text);
    await addPhotos(p, 8);
    await wait(p, 2500);
    const pv = await look();
    const files = await save(p);
    // a carousel saves pictures (compare slide 1), a story with motion saves a video (compare its last frame)
    const out = files.find((f) => (kind === 'carousel' ? /\.(jpe?g|png)$/i : /\.(mp4|webm|jpe?g|png)$/i).test(f.name));
    check(`10 ${kind} ${tpl} saved a file`, !!out, files.map((f) => f.name).join(','));
    if (out) {
      const url = /\.(mp4|webm)$/i.test(out.name) ? await lastFrame(out.path) : dataUrl(out.path, /png$/i.test(out.name) ? 'image/png' : 'image/jpeg');
      const d = await diff(p, pv, url);
      const c = await diff(p, one, url);
      check(`10 ${kind} export equals preview`, same(d), fmt(d));
      check(`10 ${kind} control: one-line preview scores worse`, c.big > d.big * 1.5 && c.mean > d.mean, fmt(c));
    }
    await L.close();
  }
  if (process.env.STILLS) return;
  // Reel: the preview on a stopped clock against the video's frame at the same time.
  const L = await launch({});
  const p = L.page;
  // times when the title is on screen and the photo is between cuts (at 3 s the photo is moving fast and the title is not up: frame timing alone moves 4% of pixels)
  const T = [4, 5];
  const frames = async (t) => {
    await p.clock.install();
    await openDraft2(p, t);
    const out = [];
    await p.clock.pauseAt(Date.now() + 3600_000);
    await p.locator('.v2-top .v2-hbtn[aria-label]').last().click();
    let at = 0;
    for (const s of T) {
      await p.clock.runFor((s - at) * 1000);
      at = s;
      out.push(await shot(p));
    }
    await p.clock.resume();
    return out;
  };
  const openDraft2 = async (p, t) => {
    await p.goto(URL_);
    await p.clock.runFor(2000);
    await openDraft(p, 'countdown', t);
    await addPhotos(p, 8);
    await p.clock.runFor(4000);
    await wait(p, 2500);
  };
  const one = await frames({ title: 'चाय का समय by the sea' });
  const two = await frames(text);
  const files = await save(p);
  const vid = files.find((f) => /\.(mp4|webm)$/i.test(f.name));
  check('10 reel countdown saved a video', !!vid, files.map((f) => f.name).join(','));
  if (vid) {
    const { execFileSync } = await import('node:child_process');
    for (const [i, s] of T.entries()) {
      const out = `${vid.path}.${s}.png`;
      execFileSync('ffmpeg', ['-v', 'error', '-ss', String(s), '-i', vid.path, '-frames:v', '1', '-f', 'image2', '-c:v', 'png', '-y', out]);
      const url = dataUrl(out, 'image/png');
      const d = await diff(p, two[i], url);
      const c = await diff(p, one[i], url);
      check(`10 reel frame ${s}s equals preview`, same(d), fmt(d));
      check(`10 reel frame ${s}s control: one-line scores worse`, c.big > d.big && c.mean > d.mean, fmt(c));
    }
  }
  check('no page errors', !L.errors.length, L.errors.slice(0, 3).join(' | '));
  await L.close();
}

await { draw, creator, export: exportPart }[part]();
console.log(`\n${part}: ${st.n} checks, ${st.bad} failed`);
process.exit(st.bad || !st.n ? 1 : 0);
