#!/usr/bin/env node
/*
 * "Save to phone" saves at once (docs/team/features/save-and-first.md A1-A8).
 *   URL=http://localhost:5173 node qa/save-now.mjs [parts…]     (dev server; default: all parts)
 *   W=360|412 (screen width)   SHOTS=1 (390x844 pictures into qa/shots/save-now/)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { anyway } from './anyway.mjs';
import { addPhotos, launch, makeChecker, openCard } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://localhost:5173';
const SHOTS = !!process.env.SHOTS;
const W = SHOTS ? 390 : Number(process.env.W || 360);
const H = SHOTS ? 844 : W === 360 ? 800 : 915;
const { st, check } = makeChecker();

/** Records every download (name, hash) and share call; `__qa.decode` can hold or fail a photo decode; `__qa.share` = 'refuse' | 'ok'. */
const spy = () => {
  const q = (window.__qa = { files: [], shares: [], share: '', decode: null });
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) {
      if (q.failAt === q.files.length) {
        q.failAt = undefined;
        throw new Error('qa');
      }
      const f = { name: this.download, hash: '' };
      q.files.push(f);
      fetch(this.href).then((r) => r.arrayBuffer()).then((b) => crypto.subtle.digest('SHA-256', b)).then((d) => (f.hash = [...new Uint8Array(d)].join('.')));
    }
    return click.call(this);
  };
  const make = window.createImageBitmap.bind(window);
  window.createImageBitmap = async (src, ...a) => {
    if (src instanceof Blob && q.decode) await q.decode();
    return make(src, ...a);
  };
  const dec = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () {
    return q.broken && this.src.startsWith('blob:') ? Promise.reject(new Error('qa')) : dec.call(this);
  };
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => !!q.share });
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    value: async (d) => {
      q.shares.push(d.files.map((f) => f.name));
      if (q.share === 'refuse') throw new DOMException('qa', 'NotAllowedError');
    },
  });
};

async function withApp(fn, opts = {}) {
  const L = await launch({ w: W, h: H, dpr: 2, init: spy, ...opts });
  try {
    await L.page.goto(URL_);
    await L.page.waitForSelector('.grid .card');
    await fn(L.page);
    check('no page errors', !L.errors.filter((e) => !/qa/.test(e)).length, L.errors.filter((e) => !/qa/.test(e)).join(' | ').slice(0, 200));
  } finally {
    await L.close();
  }
}

/** The name of a card of one kind. */
const cardName = (page, kind) =>
  page.evaluate(async (kind) => {
    const { SPLIT } = await import('/src/ui/homeSplit.ts');
    const { isCarousel, isPuzzle } = await import('/src/engine/types.ts');
    const is = {
      carousel: (t) => isCarousel(t) && !t.seq,
      own: (t) => !!t.seq?.own,
      puzzle: (t) => isPuzzle(t),
      single: (t) => !isCarousel(t) && !isPuzzle(t) && !t.beat,
    }[kind];
    return SPLIT.personal.find((c) => is(c.t)).name[0];
  }, kind);

async function toPreview(page, kind, photos) {
  await openCard(page, await cardName(page, kind));
  if (photos) await addPhotos(page, photos);
  await page.waitForTimeout(600);
  await page.locator('.v2-top .v2-preview').click();
  await page.locator('.pv-actions').waitFor();
}
const saveBtn = (page) => page.locator('.pv-actions button').first();
const shareBtn = (page) => page.locator('.pv-actions button').last();
// The post may still show our example words: then the reminder stands between the tap and the sheet.
const tap = async (page, button) => {
  await button.click();
  await anyway(page);
};
const result = (page) => page.locator('.sheet .result').waitFor({ timeout: 120000 });
/** The result, its save finished. */
const saved = async (page) => {
  await result(page);
  await page.locator('.sheet-body .done').waitFor({ timeout: 60000 });
  await page.waitForTimeout(1200);
};
const files = (page) => page.evaluate(() => __qa.files.map((f) => f.name));
const hashes = (page) => page.evaluate(() => __qa.files.map((f) => f.hash));
const sheetText = (page) => page.locator('.sheet').innerText();
const videos = (l) => l.filter((n) => /\.(mp4|webm)$/.test(n)).length;
const pictures = (l) => l.length - videos(l);
const shot = async (page, name) => SHOTS && (await page.screenshot({ path: `qa/shots/save-now/${name}.png` }));
/** Holds photo decodes until `release()`. */
const hold = (page) => page.evaluate(() => { const gate = new Promise((r) => (__qa.release = r)); __qa.decode = () => gate; });
const release = (page) => page.evaluate(() => { __qa.decode = null; __qa.release(); });
const tall = async (page, loc) => ((await loc.boundingBox())?.height ?? 0) >= 44;

const parts = {};

parts.single = () =>
  withApp(async (page) => {
    await toPreview(page, 'single', 4);
    const sw = page.locator('.pv-mark');
    check('single: the preview has the Made with Postique switch', (await sw.count()) === 1 && /Made with Postique/.test(await sw.innerText()));
    check('single: the switch is at least 44 px tall', await tall(page, sw));
    if (SHOTS) await page.waitForTimeout(7000);
    await shot(page, '1-preview-switch');
    await hold(page);
    await tap(page, saveBtn(page));
    await page.locator('.sheet').waitFor();
    check('single: Cancel is there from the start', await page.getByRole('button', { name: 'Cancel' }).isVisible());
    check('single: the switch is not in the sheet', !(await page.locator('.sheet .toggle').count()));
    await page.waitForTimeout(700);
    await shot(page, '2-saving');
    await release(page);
    await saved(page);
    let f = await files(page);
    check('single: one picture saved by the one tap, once, no video', pictures(f) === 1 && videos(f) === 0, f.join(', '));
    check('single: says Downloaded', /Downloaded/.test(await page.locator('.sheet h2').innerText()));
    check('single: no "Slides", "images" or "carousel"', !/Slides|images|carousel/i.test(await sheetText(page)));
    for (const n of ['Share', 'Make a video too', 'Done']) check(`single: result has ${n}, 44 px`, await tall(page, page.locator('.sheet').getByRole('button', { name: n, exact: true })));
    await shot(page, '4-result-one');
    await page.getByRole('button', { name: 'Make a video too' }).click();
    await saved(page);
    f = await files(page);
    check('single: the video is made only now, and the picture is not saved again', pictures(f) === 1 && videos(f) === 1, f.join(', '));
    await page.getByRole('button', { name: 'Done' }).click();
    await page.locator('.sheet').waitFor({ state: 'detached' });
    check('single: Done closes the sheet, the preview stays', (await page.locator('.pv-actions').count()) === 1);
  });

// The switch: off changes the preview at once and the saved picture. Reduced motion holds the preview still, so two looks can be compared.
parts.switch = () =>
  withApp(async (page) => {
    await toPreview(page, 'single', 4);
    const canvas = async () => (await page.locator('.pv-clip').screenshot()).toString('base64');
    await tap(page, saveBtn(page));
    await saved(page);
    const on = (await hashes(page))[0];
    await page.getByRole('button', { name: 'Done' }).click();
    await page.locator('.sheet').waitFor({ state: 'detached' });
    await page.waitForTimeout(3000);
    const before = await canvas();
    await page.waitForTimeout(700);
    check('switch: the preview is still before the tap', (await canvas()) === before);
    await page.locator('.pv-mark').click();
    await page.waitForTimeout(1500);
    check('switch: off', !(await page.locator('.pv-mark input').isChecked()));
    check('switch: the preview shows it at once', (await canvas()) !== before);
    await tap(page, saveBtn(page));
    await saved(page);
    const last = (await hashes(page)).at(-1);
    check('switch: the saved picture follows it', !!on && !!last && last !== on);
  }, { reduce: true });

parts.carousel = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 4);
    await tap(page, saveBtn(page));
    await saved(page);
    let f = await files(page);
    const n = await page.locator('.sheet .result img').count();
    check('carousel: every slide saved once, no video', n > 1 && pictures(f) === n && videos(f) === 0, `${f.length} files, ${n} slides`);
    check('carousel: Make a video too is offered', await page.getByRole('button', { name: 'Make a video too' }).isVisible());
    await shot(page, '3-result-carousel');
    await page.getByRole('button', { name: 'Make a video too' }).click();
    await page.getByRole('button', { name: 'Cancel' }).waitFor();
    await saved(page);
    f = await files(page);
    check('carousel: one swipe video added, slides not saved again', pictures(f) === n && videos(f) === 1, f.join(', '));
  });

parts.one = () =>
  withApp(async (page) => {
    await toPreview(page, 'own', 1);
    await tap(page, saveBtn(page));
    await saved(page);
    const f = await files(page);
    const t = await sheetText(page);
    check('one slide: saved pictures match the result', pictures(f) === (await page.locator('.sheet .result img').count()), f.join(', '));
    if (f.length === 1) check('one slide: no "Slides", "1 images" or "carousel"', !/Slides|(^|\D)1 images|carousel/i.test(t));
  });

parts.puzzle = () =>
  withApp(async (page) => {
    await toPreview(page, 'puzzle', 4);
    await tap(page, saveBtn(page));
    await saved(page);
    const f = await files(page);
    const n = await page.locator('.sheet .result.tiles img').count();
    check('puzzle: every tile saved once', n >= 3 && pictures(f) === n && videos(f) === 0, `${f.length} files, ${n} tiles`);
    check('puzzle: the posting order is said, no video offered', /1 first/.test(await sheetText(page)) && !(await page.getByRole('button', { name: 'Make a video too' }).count()));
  });

parts.cancel = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 4);
    await hold(page);
    await tap(page, saveBtn(page));
    await page.getByRole('button', { name: 'Cancel' }).click();
    await release(page);
    await page.locator('.sheet-body .primary.wide').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    check('cancel while making: nothing saved', !(await files(page)).length);
    check('cancel while making: nothing alarming', !(await page.locator('.sheet .warn, .toast').count()));
    // Start again from the same sheet, and cancel while the files are being written.
    await page.locator('.sheet-body .primary.wide').click();
    await page.waitForFunction(() => __qa.files.length === 1, null, { timeout: 120000 });
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.locator('.sheet-body .done').waitFor();
    await page.waitForTimeout(1500);
    const n = (await files(page)).length;
    const slides = await page.locator('.sheet .result img').count();
    check('cancel while saving: nothing more is written', n >= 1 && n < slides, `${n} of ${slides}`);
    check('cancel while saving: says how many', (await page.locator('body').innerText()).includes(n === 1 ? '1 file was already saved' : `${n} files were already saved`));
    check('cancel while saving: not "Downloaded", no error', (await page.locator('.sheet h2').innerText()) === 'Ready' && !(await page.locator('.sheet .warn').count()));
    await page.locator('.sheet').getByRole('button', { name: 'Download' }).click();
    await page.waitForFunction(() => document.querySelector('.sheet h2')?.textContent === 'Downloaded', null, { timeout: 30000 });
    check('cancel while saving: Download writes only the rest', (await files(page)).length === slides, `${(await files(page)).length} of ${slides}`);
  });

// ✕ while the files are being written is that moment's Cancel.
parts.xcancel = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 4);
    await tap(page, saveBtn(page));
    await page.waitForFunction(() => __qa.files.length === 1, null, { timeout: 120000 });
    await page.locator('.sheet-head').getByRole('button', { name: 'Close' }).click();
    await page.locator('.sheet-body .done').waitFor();
    await page.waitForTimeout(1500);
    const n = (await files(page)).length;
    const slides = await page.locator('.sheet .result img').count();
    check('✕ while saving: nothing more is written', n >= 1 && n < slides, `${n} of ${slides}`);
    check('✕ while saving: the sheet stays', (await page.locator('.sheet').count()) === 1 && (await page.locator('.sheet h2').innerText()) === 'Ready');
    check('✕ while saving: says how many', (await page.locator('body').innerText()).includes(n === 1 ? '1 file was already saved' : `${n} files were already saved`));
    await page.locator('.sheet-head').getByRole('button', { name: 'Close' }).click();
    await page.locator('.sheet').waitFor({ state: 'detached' });
  });

parts.share = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 3);
    await page.evaluate(() => (__qa.share = 'refuse'));
    await tap(page, shareBtn(page));
    await result(page);
    await page.locator('.sheet-body .done').waitFor();
    await page.waitForTimeout(1500);
    check('share refused: nothing downloaded', !(await files(page)).length);
    check('share refused: one Share button, no Download, no error', (await page.locator('.sheet').getByRole('button', { name: 'Share' }).count()) === 1 && !(await page.locator('.sheet').getByRole('button', { name: 'Download' }).count()) && !(await page.locator('.sheet .warn, .toast').count()));
    await shot(page, '5-share-ready');
    await page.evaluate(() => Object.assign(__qa, { share: 'ok', shares: [] }));
    await page.locator('.sheet').getByRole('button', { name: 'Share' }).click();
    await page.waitForTimeout(600);
    check('share: the tap opens the share list with the slides', await page.evaluate(() => __qa.shares.length === 1 && __qa.shares[0].length > 1));
    await page.getByRole('button', { name: 'Done' }).click();
    await page.locator('.sheet').waitFor({ state: 'detached' });
    await page.evaluate(() => (__qa.shares = []));
    await tap(page, shareBtn(page));
    await result(page);
    await page.waitForTimeout(2000);
    check('share allowed: the share list opens by itself, exactly once', await page.evaluate(() => __qa.shares.length === 1), await page.evaluate(() => String(__qa.shares.length)));
    check('share: does not save to the gallery first', !(await files(page)).length);
  });

parts.none = () =>
  withApp(async (page) => {
    await toPreview(page, 'single', 0);
    await tap(page, saveBtn(page));
    await page.locator('.sheet').waitFor();
    await page.waitForTimeout(1500);
    check('no photos: add photos first, nothing made', /Add your photos first/.test(await sheetText(page)) && !(await files(page)).length && !(await page.locator('.sheet .result, .sheet .making').count()));
  });

parts.soft = () =>
  withApp(async (page) => {
    await openCard(page, await cardName(page, 'single'));
    const small = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 400;
      const g = c.getContext('2d');
      for (let i = 0; i < 40; i++) ((g.fillStyle = `hsl(${i * 37} 60% 50%)`), g.fillRect((i % 5) * 60, Math.floor(i / 5) * 50, 60, 50));
      return c.toDataURL('image/jpeg').split(',')[1];
    });
    await page.locator('input[type=file][multiple]').first().setInputFiles([{ name: 'small.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(small, 'base64') }]);
    await page.waitForTimeout(1500);
    await page.locator('.v2-top .v2-preview').click();
    await tap(page, saveBtn(page));
    await saved(page);
    check('soft photo: saved anyway', (await files(page)).length === 1);
    check('soft photo: said on the result, with its link', /may look soft/.test(await sheetText(page)) && (await page.locator('.sheet .soft-note .link').count()) === 1);
  });

parts.fail = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 3);
    await page.evaluate(() => (__qa.decode = async () => ((__qa.broken = true), Promise.reject(new Error('qa')))));
    await tap(page, saveBtn(page));
    await page.locator('.sheet-body .warn').waitFor({ timeout: 60000 });
    check('failure: a warning and Try again, nothing saved', (await page.getByRole('button', { name: 'Try again' }).count()) === 1 && !(await files(page)).length, await page.locator('.sheet-body .warn').innerText());
    await page.evaluate(() => Object.assign(__qa, { decode: null, broken: false }));
    await page.getByRole('button', { name: 'Try again' }).click();
    await saved(page);
    check('retry: saved', (await files(page)).length > 1);
  });

// A Reel draft (a design with a beat): the video is made by itself, no picture is offered, Cancel works. Reels are hidden on Home;
// shell-on.mjs (above) shows them.
parts.reel = () =>
  withApp(async (page) => {
    await openCard(page, 'Flash-cut');
    await addPhotos(page, 5);
    await page.waitForTimeout(600);
    await page.locator('.v2-top .v2-preview').click();
    await page.locator('.pv-actions').waitFor();
    await hold(page);
    await saveBtn(page).click();
    await anyway(page);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await release(page);
    await page.locator('.sheet-body .primary.wide').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    check('reel: cancel while making: nothing saved', !(await files(page)).length);
    check('reel: cancel while making: nothing alarming', !(await page.locator('.sheet .warn, .toast').count()));
    await page.locator('.sheet-body .primary.wide').click();
    await saved(page);
    const f = await files(page);
    check('reel: one video saved by itself, no picture', f.length === 1 && videos(f) === 1, f.join(', '));
    check('reel: the result is the video, with no picture', (await page.locator('.sheet .result video').count()) === 1 && !(await page.locator('.sheet .result img').count()));
    check('reel: no choice screen and no other kind offered', !(await page.locator('.sheet .kind, .sheet .video-too').count()));
    await shot(page, 'reel');
  });

// Cancel while the sheet is still asking whether the Postique song is on the phone: no video is made. The test holds that question's answer.
parts.reelwait = () =>
  withApp(async (page) => {
    let held = false;
    await page.route('**/src/ui/ExportSheet.tsx*', async (route) => {
      const res = await route.fetch();
      const code = await res.text();
      const body = code.replace('isCached(mctx.m.id)', 'window.__qa.ask().then(() => isCached(mctx.m.id))');
      held = body !== code;
      await route.fulfill({ response: res, body });
    });
    await page.reload();
    await page.waitForSelector('.grid .card');
    check('reel, held: the question is wrapped in the test gate', held);
    await openCard(page, 'Flash-cut');
    await addPhotos(page, 5);
    await page.locator('.v2-bar .v2-tool', { hasText: /Music/ }).click();
    await page.locator('.mu-tile').first().click();
    await page.locator('.mu-track').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.locator('.v2-top .v2-preview').click();
    await page.locator('.pv-actions').waitFor();
    await page.evaluate(() => {
      const gate = new Promise((r) => (__qa.answer = r));
      __qa.ask = () => ((__qa.asked = true), gate);
    });
    await saveBtn(page).click();
    await anyway(page);
    await page.waitForFunction(() => __qa.asked, null, { timeout: 20000 });
    await page.getByRole('button', { name: 'Cancel' }).click();
    const idle = page.locator('.sheet').getByRole('button', { name: 'Save to phone', exact: true });
    await idle.waitFor();
    await page.evaluate(() => __qa.answer());
    await page.waitForTimeout(500);
    check('reel, held: cancel while asking: no making view', !(await page.locator('.sheet .bl-mk').count()) && (await idle.isVisible()));
    // Long enough for a video that was made after all to be saved.
    await page.locator('.sheet .bl-mk').first().waitFor({ state: 'detached', timeout: 120000 });
    await page.waitForTimeout(3000);
    check('reel, held: cancel while asking: nothing saved', !(await files(page)).length, (await files(page)).join(', '));
    // If the video was made after all, its result is here and this button is not.
    if (await idle.count()) await idle.click();
    await saved(page);
    const f = await files(page);
    check('reel, held: the button then saves one video', f.length === 1 && videos(f) === 1, f.join(', '));
  });

/** A 20 s song of the person's own: clicks at 120 bpm (a much shorter one is refused). */
function ownSong() {
  const sr = 22050;
  const len = sr * 20;
  const b = Buffer.alloc(44 + len * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + len * 2, 4);
  b.write('WAVEfmt ', 8);
  [16, 1 | (1 << 16), sr, sr * 2, 2 | (16 << 16)].forEach((v, i) => b.writeUInt32LE(v >>> 0, 16 + i * 4));
  b.write('data', 36);
  b.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) b.writeInt16LE(Math.round(Math.sin((i / sr) * 2 * Math.PI * 180) * Math.exp(-((i / sr) % 0.5) * 30) * 20000), 44 + i * 2);
  const file = path.join(os.tmpdir(), 'save-now-song.wav');
  fs.writeFileSync(file, b);
  return file;
}

// A Reel with the person's own song: the silent copy's messages, done and failed, sit at the top, over none of the sheet's buttons.
parts.silent = () =>
  withApp(async (page) => {
    await openCard(page, 'Flash-cut');
    await addPhotos(page, 5);
    await page.locator('.v2-bar .v2-tool', { hasText: /Music/ }).click();
    await page.locator('.mu-add:visible, .mu-row .mu-btn:visible').first().click();
    await page.getByRole('tab', { name: /My songs/ }).click();
    await page.locator('input[type=file][accept*="audio"]').setInputFiles(ownSong());
    await page.locator('button[aria-label*="save-now-song"]:visible').first().click({ timeout: 30000 });
    await page.locator('.ms-use:visible').first().click();
    await page.waitForTimeout(1500);
    await page.locator('.v2-top .v2-preview').click();
    await page.locator('.pv-actions').waitFor();
    await tap(page, saveBtn(page));
    await saved(page);
    const copy = page.locator('.silent-copy button');
    for (const [how, words] of [['saved', 'Silent copy saved'], ['not saved', "Couldn't save"], ['not made', "Couldn't save"]]) {
      if (how === 'not saved') await page.evaluate(() => (__qa.failAt = __qa.files.length));
      if (how === 'not made') await page.evaluate(() => (__qa.decode = async () => ((__qa.broken = true), Promise.reject(new Error('qa')))));
      const before = (await files(page)).length;
      await copy.click();
      const msg = page.locator('body > [role=status]').filter({ hasText: words });
      await msg.waitFor({ timeout: 120000 });
      await copy.waitFor();
      check(`silent copy ${how}: ${how === 'saved' ? 'one file more' : 'no file'}`, (await files(page)).length === before + (how === 'saved' ? 1 : 0));
      const at = await msg.boundingBox();
      const over = await page.locator('.sheet button').evaluateAll((l, a) => l.filter((b) => { const r = b.getBoundingClientRect(); return r.top < a.y + a.height && r.bottom > a.y && r.left < a.x + a.width && r.right > a.x; }).map((b) => b.innerText), at);
      check(`silent copy ${how}: the message is at the top`, at.y < 40 && !over.length, `top ${Math.round(at.y)}, over: ${over.join(', ') || 'nothing'}`);
      // Gone before the next run.
      await msg.evaluate((e) => (e.textContent = ''));
    }
  });

// A carousel of one slide (a one-picture post in the carousel shape): the words are about one picture.
parts.oneslide = () =>
  withApp(async (page) => {
    const name = await page.evaluate(async () => {
      const { SPLIT } = await import('/src/ui/homeSplit.ts');
      const { isCarousel } = await import('/src/engine/types.ts');
      const { inputPages } = await import('/src/engine/render.ts');
      return SPLIT.personal.find((c) => isCarousel(c.t) && !c.t.seq && inputPages({ template: c.t }) === 1).name[0];
    });
    await openCard(page, name);
    await addPhotos(page, 4);
    await page.waitForTimeout(600);
    await page.locator('.v2-top .v2-preview').click();
    await page.locator('.pv-actions').waitFor();
    await hold(page);
    await saveBtn(page).click();
    await anyway(page);
    await page.locator('.sheet .bl-mk').getByText(/Making your picture/).first().waitFor({ timeout: 10000 }).catch(() => {});
    const making = await sheetText(page);
    check('one slide: while making, it says one picture', /Making your picture…/.test(making) && !/slides|images|tiles|1 of 1/i.test(making), making.replace(/\s+/g, ' ').slice(0, 120));
    await release(page);
    await saved(page);
    const f = await files(page);
    const t = await sheetText(page);
    check('one slide: one picture saved, once, and one in the result', f.length === 1 && pictures(f) === 1 && (await page.locator('.sheet .result img').count()) === 1, `${name}: ${f.join(', ')}`);
    check('one slide: says Downloaded', (await page.locator('.sheet h2').innerText()) === 'Downloaded');
    check('one slide: no "slides", "images", "files", "tiles" or "carousel"', !/slides|images|files|tiles|carousel/i.test(t), t.replace(/\s+/g, ' ').slice(0, 160));
  });

// A save that fails (the download throws), before the first file and after it: a message, Try again, and every file once.
parts.failsave = () =>
  withApp(async (page) => {
    await toPreview(page, 'carousel', 3);
    for (const at of [0, 1]) {
      const when = at ? 'after one file' : 'before any file';
      await page.evaluate((at) => Object.assign(__qa, { files: [], failAt: at }), at);
      await saveBtn(page).click();
      await anyway(page);
      await saved(page);
      const warn = page.locator('.sheet-body .warn').filter({ hasText: 'save' });
      check(`save fails ${when}: says so`, (await warn.count()) === 1 && (await warn.innerText()) === "Couldn't save — try Share");
      check(`save fails ${when}: not called saved, Try again is there`, (await page.locator('.sheet h2').innerText()) === 'Ready' && (await tall(page, page.getByRole('button', { name: 'Try again' }))));
      check(`save fails ${when}: ${at} file(s) out`, (await files(page)).length === at, (await files(page)).join(', '));
      await page.getByRole('button', { name: 'Try again' }).click();
      await page.locator('.sheet h2').getByText('Downloaded').waitFor({ timeout: 30000 });
      await page.waitForTimeout(1500);
      const f = await files(page);
      const n = await page.locator('.sheet .result img').count();
      check(`save fails ${when}: Try again saves every file once`, f.length === n && new Set(f).size === n && n > 1, `${n} in the result, saved: ${f.join(', ')}`);
      check(`save fails ${when}: the message is gone`, !(await warn.count()));
      await page.getByRole('button', { name: 'Done' }).click();
      await page.locator('.sheet').waitFor({ state: 'detached' });
    }
  });

// Pictures that were never written still wait after a video is saved: one more press saves exactly those, once.
parts.rest = async () => {
  for (const how of ['cancel after 2', 'failure on file 3', 'cancel, then video cancelled'])
    await withApp(async (page) => {
      await toPreview(page, 'carousel', 4);
      if (how.startsWith('failure')) await page.evaluate(() => (__qa.failAt = 2));
      await tap(page, saveBtn(page));
      if (how.startsWith('cancel')) {
        await page.waitForFunction(() => __qa.files.length === 2, null, { timeout: 120000 });
        await page.getByRole('button', { name: 'Cancel' }).click();
      }
      await saved(page);
      const total = await page.locator('.sheet .result img').count();
      const video = !how.endsWith('video cancelled');
      if (!video) await hold(page);
      await page.getByRole('button', { name: 'Make a video too' }).click();
      if (video) await page.waitForFunction(() => __qa.files.some((f) => /\.(mp4|webm)$/.test(f.name)), null, { timeout: 180000 });
      else {
        await page.getByRole('button', { name: 'Cancel' }).click();
        await release(page);
      }
      await saved(page);
      const title = await page.locator('.sheet h2').innerText();
      const more = page.locator('.sheet .row button').nth(1);
      const there = await more.count();
      check(`rest, ${how}: not called saved, a button for the rest`, title === 'Ready' && there === 1, `"${title}", ${there} button`);
      if (there) await more.click();
      await page.waitForTimeout(4000);
      const f = await files(page);
      check(`rest, ${how}: every picture downloaded exactly once`, pictures(f) === total && new Set(f).size === f.length && videos(f) === (video ? 1 : 0), `${total} pictures; got ${f.join(', ')}`);
      check(`rest, ${how}: then it says Downloaded`, (await page.locator('.sheet h2').innerText()) === 'Downloaded');
    });
};

// A video that fails leaves the pictures already made, with Share and Download, and can be tried again.
parts.videofail = async () => {
  // The third run: a small phone with the browser's bars, where the line starts below the fold.
  for (const [how, opts] of [['all saved'], ['cancelled after 2'], ['cancelled after 1, 360x560', { w: 360, h: 560 }]])
    await withApp(async (page) => {
      await toPreview(page, 'carousel', 4);
      await tap(page, saveBtn(page));
      if (how !== 'all saved') {
        await page.waitForFunction((k) => __qa.files.length === k, opts ? 1 : 2, { timeout: 120000 });
        await page.getByRole('button', { name: 'Cancel' }).click();
      }
      await saved(page);
      const n = await page.locator('.sheet .result img').count();
      const title = await page.locator('.sheet h2').innerText();
      // On the short screen it fails late, with the loader up (it comes after 0.4 s): the line must still be brought into view.
      await page.evaluate((ms) => (__qa.decode = async () => {
        __qa.broken = true;
        if (ms) await new Promise((r) => setTimeout(r, ms));
        throw new Error('qa');
      }), opts ? 550 : 0);
      await page.getByRole('button', { name: 'Make a video too' }).click();
      await page.locator('.sheet-body .warn').waitFor({ timeout: 60000 });
      await page.waitForTimeout(1000);
      const warn = await page.locator('.sheet-body .warn').innerText();
      check(`video fails, ${how}: the pictures stay`, (await page.locator('.sheet .result img').count()) === n && n > 1, `${await page.locator('.sheet .result img').count()} of ${n}`);
      check(`video fails, ${how}: with their Share`, await page.locator('.sheet').getByRole('button', { name: 'Share', exact: true }).isVisible());
      const dl = await page.locator('.sheet').getByRole('button', { name: 'Download' }).count();
      check(`video fails, ${how}: ${how === 'all saved' ? 'nothing left to download' : 'with Download for the rest'}`, dl === (how === 'all saved' ? 0 : 1), `${dl}`);
      check(`video fails, ${how}: the line says it, the title is as before`, warn === 'Something went wrong. Try again.' && (await page.locator('.sheet h2').innerText()) === title, `"${warn}"`);
      const seen = await page.locator('.sheet-body .warn').evaluate((e) => {
        const r = e.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight + 1;
      });
      check(`video fails, ${how}: the line is in view`, seen);
      if (opts)
        for (const name of ['Share', 'Download']) {
          // Reachable without a scroll of the person's own: on the screen, and nothing lies over it.
          const b = page.locator('.sheet').getByRole('button', { name, exact: name === 'Share' });
          const reach = await b.evaluate((e) => {
            const r = e.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= innerHeight + 1 && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          });
          check(`video fails, ${how}: ${name} can be reached`, reach);
        }
      await page.evaluate(() => Object.assign(__qa, { decode: null, broken: false }));
      await page.getByRole('button', { name: 'Make a video too' }).click();
      await page.waitForFunction(() => __qa.files.some((f) => /\.(mp4|webm)$/.test(f.name)), null, { timeout: 180000 });
      await saved(page);
      check(`video fails, ${how}: tried again, the video is made and the line is gone`, (await page.locator('.sheet .result video').count()) === 1 && (await page.locator('.sheet .result img').count()) === n && !(await page.locator('.sheet-body .warn').filter({ hasText: 'went wrong' }).count()));
    }, opts);
};

const want = process.argv.slice(2);
for (const [name, fn] of Object.entries(parts)) {
  if (want.length && !want.includes(name)) continue;
  console.log(`— ${name} (W=${W})`);
  try {
    await fn();
  } catch (e) {
    check(`${name}: ran to the end`, false, String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 250));
  }
}
console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
