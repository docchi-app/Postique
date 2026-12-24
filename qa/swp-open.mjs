/*
 * Start with your photos: the card shows its picture from the first frame of the editor, never empty paper (it looks at the pixels),
 * and the toast after Another design does not cover the slide chips.
 *   URL=http://localhost:4173 node qa/swp-open.mjs        (a built site; SHOTS=dir also saves pictures)
 */
import { launch, makeChecker, home, photos } from './drafts-lib.mjs';
const { st, check } = makeChecker();
const one = async (w, h, lang) => {
  const { page, errors, close } = await launch({ w, h, lang });
  await home(page);
  await page.evaluate(() => {
    const seen = (window.__f = []);
    const t = document.createElement('canvas');
    t.width = t.height = 24;
    const g = t.getContext('2d', { willReadFrequently: true });
    let t0 = 0;
    const tick = () => {
      const c = document.querySelector('.editor.v2 canvas.preview-canvas, .editor.v2 .preview-canvas canvas');
      if (c?.width) {
        t0 ||= performance.now();
        g.clearRect(0, 0, 24, 24);
        g.drawImage(c, 0, 0, 24, 24);
        seen.push([performance.now() - t0, [...g.getImageData(0, 0, 24, 24).data]]);
      }
      if (!t0 || performance.now() - t0 < 2500) requestAnimationFrame(tick);
    };
    tick();
  });
  await page.locator('input[data-start-photos]').first().setInputFiles(photos.slice(0, 5));
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 30000 });
  await page.waitForTimeout(3000);
  const off = await page.evaluate(() => {
    const f = window.__f, end = f.at(-1)[1];
    return f.map(([t, px]) => [Math.round(t), px.reduce((n, v, i) => n + Math.abs(v - end[i]), 0) / px.length]);
  });
  const worst = off.reduce((a, b) => (b[1] > a[1] ? b : a));
  check(`${w}x${h} ${lang}: every frame shows the settled picture`, off.length > 5 && worst[1] < 4, `${off.length} frames, worst ${worst[1].toFixed(1)} at ${worst[0]} ms`);
  check(`${w}x${h} ${lang}: no errors`, !errors.length, errors[0] ?? '');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/open-${w}-${lang}.png` });
  // Another design with typed words makes a new draft and says so: the slide chips stay in sight.
  const word = page.locator('.a-sheet .fields [data-key]').first();
  await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await word.fill('Our day');
  await page.waitForTimeout(400);
  await page.locator('.v2-bar .v2-tool:nth-child(1)').click();
  await page.locator('.a-sheet .swp-b:visible').last().click();
  const box = await page.waitForFunction(() => {
    const t = [...document.querySelectorAll('body > [role=status], body > [aria-live=polite]')].find((e) => e.textContent && e.offsetHeight && +getComputedStyle(e).opacity > 0.9);
    const c = document.querySelector('.v2-stage .v2-pager');
    return t && c && { t: t.getBoundingClientRect().toJSON(), c: c.getBoundingClientRect().toJSON(), text: t.textContent };
  }, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => null);
  check(`${w}x${h} ${lang}: the toast is off the slide chips`, !!box && (box.t.bottom <= box.c.top || box.t.top >= box.c.bottom), box ? `toast ${Math.round(box.t.top)}-${Math.round(box.t.bottom)}, chips ${Math.round(box.c.top)}-${Math.round(box.c.bottom)}` : 'no toast');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/toast-${w}-${lang}.png` });
  await close();
};
await Promise.all([one(360, 640, 'en'), one(390, 844, 'hi')]);
process.exit(st.bad ? 1 : 0);
