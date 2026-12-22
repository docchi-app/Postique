/* Shared by the editor parts of qa/photo-pan.mjs: a phone page on the built app, real CDP touches, and what the editor holds. */
import { launch, photos } from '../drafts-lib.mjs';
import * as U from '../drafts-ui.mjs';

export const SC = process.env.SHOTS || '/tmp/pq-pan';
export const BASE = process.env.URL || 'http://localhost:4173';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { photos, U };

export async function open({ lang = 'en', dpr = 1 } = {}) {
  const s = await launch({ lang, dpr });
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
  await page.locator('.grid .card', { hasText: name }).first().click();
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
