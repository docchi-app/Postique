/* Shared by the editor parts of qa/photo-pan.mjs: a phone page on the built app, real CDP touches, and what the editor holds. */
import '../shell-on.mjs';
import fs from 'node:fs';
import { launch, photos, readDb } from '../drafts-lib.mjs';
import * as U from '../drafts-ui.mjs';

export const SC = process.env.SHOTS || '/tmp/pq-pan';
export const BASE = process.env.URL || 'http://localhost:4173';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { photos, U };

export async function open({ lang = 'en', dpr = 1, reduce = false } = {}) {
  const s = await launch({ lang, dpr, reduce, init: () => localStorage.setItem('postique.dev.creator', '1') });
  const cdp = await s.ctx.newCDPSession(s.page);
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 6, radiusY: 6, force: 1 })) });
  /** Fingers from `a` to `b` (lists of [x, y]); two fingers make a pinch. */
  const drag = async (a, b, steps = 12, hold) => {
    await send('touchStart', [a[0]]);
    if (a[1]) await send('touchStart', a);
    for (let i = 1; i <= steps; i++) {
      await sleep(16);
      await send('touchMove', a.map(([x, y], k) => [x + ((b[k][0] - x) * i) / steps, y + ((b[k][1] - y) * i) / steps]));
    }
    if (hold) await hold();
    await send('touchEnd', []);
    await sleep(500);
  };
  const tap = async (x, y) => (await send('touchStart', [[x, y]]), await sleep(60), await send('touchEnd', []), await sleep(600));
  await U.goHome(s.page, BASE);
  return { ...s, cdp, send, drag, tap };
}

/** Home card by its name, then photos added. */
export async function start(s, name, n = 0, from = 0) {
  const { page } = s;
  await U.goHome(page, BASE);
  await homeCard(page, name).click();
  await page.waitForSelector('.v2-bar', { timeout: 15000 });
  await sleep(900);
  if (n) await U.addPhotosFrom(page, n, from);
}

/** The post's canvas on screen. */
export const card = (page) => page.locator('.v2-prev canvas:visible').first().boundingBox();
/** A small grey picture of the preview, to tell whether and how much it moved. */
export const pic = (page) =>
  page.evaluate(() => {
    const c = [...document.querySelectorAll('.v2-prev canvas')].find((e) => e.offsetParent && e.width > 50);
    const t = document.createElement('canvas');
    t.width = 90;
    t.height = Math.round((90 * c.height) / c.width);
    const g = t.getContext('2d');
    g.drawImage(c, 0, 0, t.width, t.height);
    return Array.from(g.getImageData(0, 0, t.width, t.height).data);
  });
export const dist = (a, b) => (a.length !== b.length ? 999 : a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length);

/* Home cards are picked by their title, never by position: new templates go in at the front. */
export const CARD = { carousel: 'Till the lights came on', story: 'Photo dump story', reel: 'Flash-cut Reel' };
/** The home card whose title is `name`: a whole line of the card's text. */
export const homeCard = (page, name) => page.locator('.grid .card', { has: page.getByText(name, { exact: true }) });

/** A photo file drawn in the page: one flat colour, or `marks` with a grid so that movement shows. */
export async function makePhoto(page, file, w, h, marks = false) {
  const b64 = await page.evaluate(
    ([w, h, marks]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.fillStyle = '#e0109a';
      g.fillRect(0, 0, w, h);
      if (marks) {
        const n = 8;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            g.fillStyle = `rgb(${i * 32},${j * 32},${(i + j) % 2 ? 255 : 0})`;
            g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
          }
      }
      return c.toDataURL('image/jpeg', 0.92).split(',')[1];
    },
    [w, h, marks],
  );
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return file;
}

export async function addFiles(page, files) {
  await page.locator('input[type=file][multiple]').first().setInputFiles(files);
  await sleep(1200 + files.length * 150);
}

/** Opens a post of the given kind with `files` in it. `creator` needs a dev server (URL), the kit and draft are made through its modules. */
export async function post(s, kind, files) {
  const { page } = s;
  await U.goHome(page, BASE);
  if (kind === 'creator') {
    const b64 = fs.readFileSync(files[0]).toString('base64');
    const id = await page.evaluate(async (b64) => {
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
      await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Bakes', kind: 'food', colour: KIND_COLOUR.food, signature: KIND_SIGNATURE.food });
      const blob = await (await fetch('data:image/jpeg;base64,' + b64)).blob();
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      return createCreatorDraft({ job: 'cr-newin', fmt: 'feed45', photos: [{ blob, ow: 1600, oh: 1000 }] });
    }, b64);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.locator(`.dc[data-draft="${id}"] .dc-open, .dc[data-draft="${id}"]`).first().click();
  } else await homeCard(page, CARD[kind]).click();
  await page.waitForSelector('.v2-bar', { timeout: 15000 });
  await sleep(900);
  if (kind !== 'creator') await addFiles(page, files);
}

/** Buttons the person can really see (hidden measuring copies of the panels are left out). */
export const seen = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden]')), sel);

/** Taps the card until a photo is picked; returns the screen point that did it. */
export async function pickOnCard(s) {
  const b = await card(s.page);
  for (const [fx, fy] of [[0.5, 0.45], [0.3, 0.3], [0.7, 0.65], [0.3, 0.7], [0.7, 0.3], [0.5, 0.2], [0.5, 0.75]]) {
    const at = [b.x + b.width * fx, b.y + b.height * fy];
    await s.tap(...at);
    if (await seen(s.page, '.h-actions, .pg-actions')) {
      await sleep(500);
      const c = await card(s.page);
      return [c.x + c.width * fx, c.y + c.height * fy];
    }
  }
  return null;
}

/** Two fingers round `[x, y]`, their gap scaled by `r`. */
export const pinch = (s, [x, y], r) => {
  const g = r > 1 ? 20 : 20 / r;
  return s.drag([[x - g, y], [x + g, y]], [[x - g * r, y], [x + g * r, y]]);
};

/** The newest draft as stored. */
export async function stored(page) {
  await sleep(1600);
  const db = await readDb(page);
  const d = db.drafts.sort((a, b) => b.updated - a.updated)[0];
  return { ...d, data: typeof d.json === 'string' ? JSON.parse(d.json) : d.json };
}
