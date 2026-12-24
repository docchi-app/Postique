/*
 * Start with your photos: the card shows its picture from the first frame of the editor, never empty paper (it looks at the pixels),
 * and the message after Another design covers neither the slide chips nor the card (it is on the sheet's status line).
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
  // Where everything is before the message: nothing of it may move when the message comes or goes.
  await page.waitForTimeout(1500);
  const places = () => page.evaluate(() => ['.a-sheet', '.a-head', '.v2-stage .v2-pager', '.v2-stage canvas', '.a-sheet .swp-two'].map((q) => {
    const r = document.querySelector(`.editor.v2 ${q}`)?.getBoundingClientRect();
    return r ? [r.top, r.height].map(Math.round).join() : '-';
  }).join(' '));
  const before = await places();
  await page.locator('.a-sheet .swp-b:visible').last().click();
  const said = /as a new draft|नए ड्राफ़्ट/i;
  const box = await page.waitForFunction((src) => {
    const re = new RegExp(src, 'i');
    const t = [...document.querySelectorAll('.a-title.status, body > [role=status]')].find((e) => re.test(e.textContent) && e.offsetHeight && +getComputedStyle(e).opacity > 0.9);
    const c = document.querySelector('.v2-stage .v2-pager');
    const card = document.querySelector('.editor.v2 .v2-prev canvas');
    return t && c && card && { t: t.getBoundingClientRect().toJSON(), c: c.getBoundingClientRect().toJSON(), card: card.getBoundingClientRect().toJSON(), own: t.classList.contains('a-title'), cut: t.scrollHeight > t.clientHeight + 1, text: t.textContent };
  }, said.source, { timeout: 10000 }).then((h) => h.jsonValue(), () => null);
  const off2 = (a, b) => a.bottom <= b.top || a.top >= b.bottom;
  const span = (r) => `${Math.round(r.top)}-${Math.round(r.bottom)}`;
  const where = box ? `message ${span(box.t)}, chips ${span(box.c)}, card ${span(box.card)}` : 'no message';
  check(`${w}x${h} ${lang}: the message is off the slide chips`, !!box && off2(box.t, box.c), where);
  check(`${w}x${h} ${lang}: the message is off the card`, !!box && off2(box.t, box.card), where);
  check(`${w}x${h} ${lang}: the whole message is on the sheet's status line`, !!box?.own && !box.cut, box?.text ?? '');
  await page.waitForTimeout(1500);
  const during = await places();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/toast-${w}-${lang}.png` });
  await page.waitForFunction((src) => !new RegExp(src, 'i').test(document.querySelector('.a-title')?.textContent ?? ''), said.source, { timeout: 8000 });
  await page.waitForTimeout(500);
  const after = await places();
  check(`${w}x${h} ${lang}: nothing moves when the message comes or goes`, before === during && during === after, `${before} | ${during} | ${after}`);
  await close();
};
/** The chevron up ("full"): a post begun with photos has pages, so its sheet stays as high and the chips stay: the message is clear of them there too. */
const tall = async (w, h, lang, pick) => {
  const { page, errors, close } = await launch({ w, h, lang });
  await home(page);
  await page.locator('input[data-start-photos]').first().setInputFiles(photos.slice(0, pick));
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await page.locator('.a-sheet .fields [data-key]').first().fill('Our day');
  await page.waitForTimeout(400);
  await page.locator('.v2-bar .v2-tool:nth-child(1)').click();
  await page.locator('.a-sheet .a-exp[aria-pressed="false"]:not(.a-q)').click();
  await page.waitForTimeout(700);
  await page.locator('.a-sheet .swp-b:visible').last().click();
  const box = await page.waitForFunction(() => {
    const t = [...document.querySelectorAll('.a-title.status, body > [role=status]')].find((e) => /as a new draft|नए ड्राफ़्ट/.test(e.textContent) && +getComputedStyle(e).opacity > 0.9);
    const r = (q) => document.querySelector(`.editor.v2 ${q}`)?.getBoundingClientRect();
    return t && { t: t.getBoundingClientRect().toJSON(), c: r('.v2-stage .v2-pager')?.toJSON(), card: r('.v2-prev canvas')?.toJSON(), full: !!document.querySelector('.a-sheet .a-exp[aria-pressed="true"]:not(.a-q)') };
  }, null, { timeout: 10000 }).then((x) => x.jsonValue(), () => null);
  const clear = (r) => !!r && (box.t.bottom <= r.top || box.t.top >= r.bottom);
  check(`${w}x${h} ${lang} ${pick} photos, full sheet: the message is off the chips and the card`, !!box && box.full && clear(box.c) && clear(box.card), box ? `message ${Math.round(box.t.top)}, chips ${Math.round(box.c?.top)}, full ${box.full}` : 'no message');
  check(`${w}x${h} ${lang} ${pick} photos, full sheet: no errors`, !errors.length, errors[0] ?? '');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/full-${w}-${lang}-${pick}.png` });
  await close();
};
await Promise.all([one(360, 640, 'en'), one(390, 844, 'hi')]);
await tall(360, 640, 'en', 5);
await tall(390, 844, 'hi', 2);
// The other two sizes and languages, for the pictures of the message.
if (process.env.ALL) await Promise.all([one(390, 844, 'en'), one(360, 640, 'hi')]);
process.exit(st.bad ? 1 : 0);
