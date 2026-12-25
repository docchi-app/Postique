#!/usr/bin/env node
/*
 * The main path of words by finger on every carousel, first, middle and last slide, 360 px: tap, drag, pinch, side handle to the next
 * line, undo, swipe, then Save and each saved slide against the screen. Against the dev server:
 *   URL=http://localhost:5199/ node qa/word-carousels.mjs "White room" "Long view" ...   (SHOTS=<dir>: pictures of each step)
 *   W=412 HI=1: the app in Hindi, give the Hindi names. Also: Put back, and the places after reopening.
 */
import './shell-on.mjs';
import { differs, save, snap } from './photo-pan/outputs.mjs';
import { photos, launch, makeChecker, openCard, readDb, URL_ } from './drafts-lib.mjs';
import { openDraftCard } from './drafts-ui.mjs';

const { st, check } = makeChecker();
const w = Number(process.env.W || 360);
const names = process.argv.slice(2);
const part = 'sweep';
const [h, lang] = [w === 360 ? 640 : 915, process.env.HI ? 'hi' : 'en'];
const { page, errors, close } = await launch({ w, h, dpr: process.env.SHOTS ? 2 : 1, lang });
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${lang}: ${t}`, good, extra);
const rect = (q) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const knobs = () => page.locator('.w-grip').count();
const slide = () => page.evaluate(() => [...document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')].findIndex((b) => b.classList.contains('on')));
const slides = () => page.locator('.pchip[aria-pressed]:not(.tog)').count();
const goTo = async (i) => (await page.locator('.pchip[aria-pressed]:not(.tog)').nth(i).click(), await pause(1100));
const near = (a, b, by = 1.5) => !!a && !!b && ['cx', 'cy', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= by);
const say = (r) => (r ? [r.cx, r.cy, r.w, r.h].map((v) => v.toFixed(0)).join(',') : 'no ring');
const drag = async (x, y, dx, dy, wait = 900) => {
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]), await pause(20));
  await touch('touchEnd');
  await pause(wait);
};
const pinch = async (r, to) => {
  const at = (d) => [[r.cx - d, r.cy], [r.cx + d, r.cy]];
  await touch('touchStart', at(20)[0]);
  await touch('touchStart', ...at(20));
  for (let i = 1; i <= 8; i++) (await touch('touchMove', ...at(20 + ((to - 20) * i) / 8)), await pause(20));
  await touch('touchEnd');
  await pause(600);
};
/**
 * The first of `ys` where a finger at `x` is on the picture itself: not on the selected words, not on one of their handles (44 px, they
 * stick out of the ring, and a swipe from there sizes the words) and not where the preview is cut off.
 */
const photoAt = (x, ys) => page.evaluate(([x, ys]) => {
  const r = document.querySelector('.v2-outline.words')?.getBoundingClientRect();
  return ys.find((y) => document.elementFromPoint(x, y)?.closest('.v2-prev .live') && !(r && x > r.x - 8 && x < r.right + 8 && y > r.y - 8 && y < r.bottom + 8));
}, [x, ys]);
const words = async () => (await page.locator('.v2-bar .v2-tool:nth-child(2).on').count()) || (await page.locator('.v2-bar .v2-tool:nth-child(2)').click(), await pause(900));
const blur = async () => (await page.evaluate(() => document.activeElement?.blur()), await pause(700));
const tapAt = async (r) => (await page.touchscreen.tap(r.cx, r.cy), await pause(500), await blur());
/** Selects a field by its text box. */
const pick = async (key) => (await page.locator(`[data-key="${key}"]`).first().focus(), await pause(300), await blur(), await pause(500));
const hist = async (n) => (await page.locator('.v2-hist button').nth(n).click(), await pause(700));
const keys = () => page.evaluate(() => [...document.querySelectorAll('.v2 [data-key]')].map((e) => e.dataset.key));
const shown = (key) => page.evaluate((k) => document.querySelector(`.v2 [data-key="${k}"]`)?.value, key);
const open = async (name) => {
  await page.goto(URL_);
  await page.evaluate(() => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.dev.hooks', '1')));
  // the tips carousel is a card of the creator side of Home
  await page.evaluate((v) => localStorage.setItem('postique.homeSide', v), String(name).includes('Tips') ? 'creator' : 'personal');
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openCard(page, name, String(name).includes('Tips') ? 'creator' : 'personal');
};

const SHOTS = process.env.SHOTS;
const sizedUp = (a, b) => !!a && !!b && (b.h > a.h * 1.04 || b.w > a.w * 1.04);
const sizedDown = (a, b) => !!a && !!b && (b.h < a.h * 0.96 || b.w < a.w * 0.96);
/** The preview cut down to the slide `ref` (its saved file) shows, and the selected ring as fractions of that slide. */
const slideShot = async (ref) => {
  const url = await snap(page);
  const r = await ring();
  const c = await rect('.v2-prev canvas:not(.ghost)');
  return page.evaluate(async ([url, ref, r, c]) => {
    const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
    const [i, f] = [await load(url), await load(ref)];
    const t = document.createElement('canvas');
    t.height = i.height;
    t.width = Math.round((i.height * f.width) / f.height);
    const g = t.getContext('2d', { willReadFrequently: true });
    g.drawImage(f, 0, 0, t.width, t.height);
    const want = g.getImageData(0, 0, t.width, t.height).data;
    let best = Infinity, at = 0;
    for (let x = 0; x <= Math.max(0, i.width - t.width); x++) {
      g.clearRect(0, 0, t.width, t.height);
      g.drawImage(i, -x, 0);
      const d = g.getImageData(0, 0, t.width, t.height).data;
      let sum = 0;
      for (let k = 0; k < d.length; k += 16) sum += Math.abs(d[k] - want[k]) + Math.abs(d[k + 1] - want[k + 1]);
      if (sum < best) (best = sum), (at = x);
    }
    g.clearRect(0, 0, t.width, t.height);
    g.drawImage(i, -at, 0);
    const k = i.width / c.w;
    const box = r && { x: ((r.x - c.x) * k - at) / t.width, y: ((r.y - c.y) * k) / t.height, w: (r.w * k) / t.width, h: (r.h * k) / t.height };
    return { url: t.toDataURL(), box };
  }, [url, ref, r, c]);
};
/** Mean difference of two pictures of a slide inside `box` (fractions). */
const inBox = (a, b, box) =>
  page.evaluate(async ([a, b, box]) => {
    const px = async (u) => {
      const i = new Image(); i.src = u; await i.decode();
      const c = document.createElement('canvas');
      c.width = 360; c.height = Math.round((360 * i.height) / i.width);
      const g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height);
      return g.getImageData(Math.max(0, box.x * c.width), Math.max(0, box.y * c.height), Math.max(1, box.w * c.width), Math.max(1, box.h * c.height)).data;
    };
    const [x, y] = [await px(a), await px(b)];
    let s = 0;
    for (let k = 0; k < x.length; k += 4) s += Math.abs(x[k] - y[k]) + Math.abs(x[k + 1] - y[k + 1]) + Math.abs(x[k + 2] - y[k + 2]);
    return s / ((x.length / 4) * 3);
  }, [a, b, box]);
const shot = async (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${n}.png` });

/** The field of slide `i` whose words take fingers: selected, on this slide, with handles. */
const fieldOf = async (i) => {
  await goTo(i);
  const all = await keys();
  const mine = (k) => (k.includes(`${i}.`) ? 0 : 1);
  let locked = null;
  for (const k of [...all].sort((a, b) => mine(a) - mine(b))) {
    await pick(k);
    if ((await slide()) === i && (await ring())) {
      if (await knobs()) return { key: k };
      locked ??= k;
    }
    await goTo(i);
  }
  return { key: null, locked, all };
};

for (const name of names) {
  const tag = name.toLowerCase().replace(/ /g, '-');
  const t = (s, good, extra) => ok(`${name}: ${s}`, good, extra);
  try {
    await open(new RegExp(`^${name}$`, 'i'));
    await page.locator("input[type=file][multiple]").first().setInputFiles(Array.from({ length: 40 }, (_, k) => photos[k % photos.length]));
    await pause(12000);
    await words();
    const n = await slides();
    const done = [];
    for (const i of [...new Set([0, Math.floor(n / 2), n - 1])]) {
      const f = await fieldOf(i);
      if (!f.key) {
        console.log(`note ${name} slide ${i}: no words take fingers (${f.locked ? 'locked ' + f.locked : 'fields ' + f.all.join(' ')})`);
        continue;
      }
      let text = await shown(f.key);
      if (process.env.HI || !/\S \S/.test(text ?? '')) (await page.locator(`[data-key="${f.key}"]`).first().fill((text = process.env.HI ? 'कुछ अच्छे दिन' : 'Our best day')), await pause(700), await blur());
      const at = i === n - 1 ? -1 : 1;
      const other = i + at;
      await goTo(other);
      await goTo(i);
      await pick(f.key);
      const sel = await ring();
      await goTo(other);
      await goTo(i);
      // tap
      await tapAt(sel);
      const home = await ring();
      t(`slide ${i} (${f.key}): a tap selects`, (await knobs()) > 0 && (await slide()) === i, say(home));
      if (!(await knobs())) continue;
      await shot(`${tag}-${i}-1sel`);
      const before = home;
      // drag
      await drag(home.cx, home.cy, 14, home.cy > h * 0.28 ? -26 : 26);
      let moved = await ring();
      if (near(moved, home, 4)) (await drag(moved.cx, moved.cy, -14, moved.cy > h * 0.28 ? 26 : -26), (moved = await ring()));
      t(`slide ${i}: a drag moves the words`, !near(moved, home, 4) && (await slide()) === i, `${say(home)} to ${say(moved)}`);
      await shot(`${tag}-${i}-2moved`);
      // pinch
      await pinch(moved, 34);
      let big = await ring();
      let how = 'out';
      if (!sizedUp(moved, big)) {
        const a = [[moved.cx - 40, moved.cy], [moved.cx + 40, moved.cy]];
        await touch('touchStart', a[0]);
        await touch('touchStart', ...a);
        for (let k = 1; k <= 8; k++) (await touch('touchMove', [moved.cx - 40 + k * 2.5, moved.cy], [moved.cx + 40 - k * 2.5, moved.cy]), await pause(20));
        await touch('touchEnd');
        await pause(600);
        big = await ring();
        how = 'in';
      }
      t(`slide ${i}: a pinch sizes (${how})`, (how === 'out' ? sizedUp(moved, big) : sizedDown(moved, big)) && (await slide()) === i && (await knobs()) > 0, `${say(moved)} to ${say(big)}`);
      // side handle
      let last = big;
      if (await page.locator('.w-grip.right').count()) {
        const g = await rect('.w-grip.right');
        await drag(g.cx, g.cy, -big.w * 0.55, 0);
        const thin = await ring();
        t(`slide ${i}: the side handle wraps to the next line`, thin.w < big.w - 4 && thin.h > big.h * 1.3 && (await slide()) === i, `${say(big)} to ${say(thin)} "${text}"`);
        await shot(`${tag}-${i}-3wrap`);
        await hist(0);
        t(`slide ${i}: undo`, near(await ring(), big, 2), `${say(big)} now ${say(await ring())}`);
        await hist(1);
        last = await ring();
      } else {
        console.log(`note ${name} slide ${i}: ${f.key} has no side handles`);
        await hist(0);
        t(`slide ${i}: undo`, near(await ring(), moved, 2), `${say(moved)} now ${say(await ring())}`);
        await hist(1);
        last = await ring();
      }
      // Put back ("reset the word"), and undo of it
      const at_ = await ring();
      await page.locator('.w-back').first().click();
      await pause(700);
      t(`slide ${i}: Put back`, near(await ring(), home, 2), `${say(home)} now ${say(await ring())}`);
      await hist(0);
      t(`slide ${i}: undo of Put back`, near(await ring(), at_, 2), `${say(at_)} now ${say(await ring())}`);
      t(`slide ${i}: redo of the side pull or drag`, near(at_, last, 2), `${say(last)} and ${say(at_)}`);
      // swipe beside the words
      const c = await rect('.preview');
      const ys = (last.cy > c.cy ? [0.15, 0.25, 0.85, 0.75, 0.95] : [0.85, 0.75, 0.15, 0.25, 0.95]).map((v) => c.y + c.h * v);
      // Large words can fill that whole column: then from another one. Never from the words themselves, a swipe there drags them.
      let [x, y] = [c.cx, undefined];
      for (const by of [60, 100, 30, 0, 140]) if ((y = await photoAt((x = c.cx + at * by), ys)) !== undefined) break;
      if (y !== undefined) await drag(x, y, -at * 130, 0);
      t(`slide ${i}: a swipe turns the slide and lets go`, y !== undefined && (await slide()) !== i && !(await knobs()), await slide());
      done.push({ i, key: f.key, before, last });
    }
    await words();
    await pause(500);
    const out = await save(page, false, true);
    t(`Save gives ${n} files`, out.length === n, out.length);
    await page.goto(URL_);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await pause(900);
    await openDraftCard(page, 0);
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(2000);
    for (const { i, key } of done) {
      await words();
      await goTo(i);
      await pick(key);
      await goTo(i === 0 ? 1 : i - 1);
      await goTo(i);
      await pause(1500);
      const kept = done.find((d) => d.i === i).last;
      t(`slide ${i}: reopened, the words are where they were`, near(await ring(), kept, 2), `${say(kept)} now ${say(await ring())}`);
      const s = await slideShot(out[i].url);
      const all = await differs(page, s.url, out[i].url);
      const word = s.box ? await inBox(s.url, out[i].url, s.box) : 0;
      t(`slide ${i}: the saved picture is the screen`, all < 10 && word < 30, `whole ${all.toFixed(1)}, at the words ${word.toFixed(1)}`);
      if (SHOTS) (await import('node:fs')).writeFileSync(`${SHOTS}/${tag}-${i}-4saved.jpg`, Buffer.from(out[i].url.split(',')[1], 'base64'));
    }
  } catch (e) {
    t('ran to the end', false, String(e).slice(0, 200));
  }
}
ok('no errors', !errors.length, errors.slice(0, 2).join(' | '));
await close();
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
