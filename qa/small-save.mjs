#!/usr/bin/env node
/*
 * Small faults, saving and opening (docs/team/features/small-fixes-2.md B1-B4).
 *   URL=http://localhost:5173 node qa/small-save.mjs [bitmaps] [cancel] [one] [jump]     (dev server; default: all)
 *   W=360|412 (screen width)
 */
import './shell-on.mjs';
import { addPhotos, launch, makeChecker, openCard } from './drafts-lib.mjs';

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

parts.jump = async () => {
  await withApp(async (page) => {
    await openCard(page, 0);
    await addPhotos(page, 2);
    await page.waitForTimeout(2500);
    // Where Home's first button is in every frame from the first one that shows it.
    await page.addInitScript(() => {
      const seen = (window.__tops = []);
      const look = () => {
        const s = document.querySelector('.home .starts');
        if (s && !document.getElementById('opening')?.offsetParent) seen.push(Math.round(s.getBoundingClientRect().top + scrollY));
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto(URL_);
    await page.waitForSelector('.home [data-draft]', { timeout: 20000 });
    await page.waitForTimeout(1500);
    const tops = await page.evaluate(() => window.__tops);
    const move = Math.max(...tops) - Math.min(...tops);
    check('jump: Home does not move when the drafts arrive (reload)', tops.length > 0 && move === 0, `${move} px, first ${tops[0]}, last ${tops.at(-1)}`);
  });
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
