#!/usr/bin/env node
// Product reel in the real editor on a phone screen: Photo size and Motion change the preview; chip and song button never collide.
//   node qa/reel-phone.mjs                one pass (360x740 en), about 1 minute; needs a vite dev server (URL, default :5199)
//   ALL=1 node qa/reel-phone.mjs          360x740 and 412x915, English and Hindi
//   JOBS=1 ...                            the chip/button check on Photo dump and the other song reels
import './shell-on.mjs';
import { chromium, open, wait, openProductReel, tool, look, addSong, SCRATCH } from './reel-phone-lib.mjs';

let n = 0, fails = 0;
const ok = (name, cond, extra = '') => { n++; if (!cond) fails++; console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  (' + extra + ')' : '')); };
const errors = [];
const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

/** The stage canvas, small: grey-free RGB bytes. */
const grab = (page) => page.evaluate(() => {
  const c = [...document.querySelectorAll('.preview-canvas canvas')].find((e) => !e.classList.contains('ghost') && e.getBoundingClientRect().width > 0);
  const s = document.createElement('canvas'); s.width = 90; s.height = 160;
  const g = s.getContext('2d'); g.drawImage(c, 0, 0, 90, 160);
  return Array.from(g.getImageData(0, 0, 90, 160).data).filter((_, i) => i % 4 !== 3);
});
/** Mean absolute difference of two pictures (or of two runs of pictures), 0..255. */
const diff = (a, b) => (Array.isArray(a[0]) ? a.reduce((s, x, i) => s + diff(x, b[i]), 0) / a.length : a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length);

async function taps(size, lang, tag) {
  const { ctx, page } = await open(browser, { ...size, lang, errors, clock: true });
  await openProductReel(page);
  const settle = () => wait(page, 1800);
  const shots = [];
  for (let i = 0; i < 3; i++) { await look(page, 1, i); await settle(); shots.push(await grab(page)); }
  const d = [diff(shots[0], shots[1]), diff(shots[1], shots[2]), diff(shots[0], shots[2])];
  ok(`${tag} Photo size S, M, L each change the preview`, d.every((x) => x > 1), d.map((x) => x.toFixed(1)).join(' '));

  // Motion: the replay is sampled on a held clock, so the same moments are compared for every choice.
  const run = async (i) => {
    await look(page, 4, i); await settle();
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
    await page.locator('.v2-hbtn:visible').first().click({ force: true });
    const seq = [];
    await page.clock.runFor(300);
    for (let k = 0; k < 14; k++) { await page.clock.runFor(130); seq.push(await grab(page)); }
    await page.clock.resume();
    return seq;
  };
  // Choices: 0 Calm, 1 Lively, 2 Bold, 3 None. None first after Calm so every run is a real change of choice.
  const seqs = {};
  for (const i of [3, 1, 2, 0]) seqs[i] = await run(i);
  await run(3);
  const again = await run(1);
  const same = diff(seqs[1], again);
  const names = ['calm', 'lively', 'bold', 'none'];
  const pairs = [];
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) pairs.push([names[a] + '/' + names[b], diff(seqs[a], seqs[b])]);
  ok(`${tag} every Motion choice plays differently`, pairs.every(([, x]) => x > Math.max(0.3, same * 2)), pairs.map(([k, x]) => k + ' ' + x.toFixed(2)).join(', ') + '; same choice twice ' + same.toFixed(2));
  await ctx.close();
}

/** Chip and button: apart, whole, inside the preview, on top, and no words under them. */
const boxes = (page) => page.evaluate(() => {
  const cv = [...document.querySelectorAll('.preview-canvas canvas')].find((e) => !e.classList.contains('ghost') && e.getBoundingClientRect().width > 0);
  const R = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
  const c = R(cv);
  const g = cv.getContext('2d'), k = cv.width / c.w;
  const items = [...document.querySelectorAll('.mu-pill, .cr-pchip, .cr-mplay')].filter((e) => e.offsetParent).map((e) => {
    const b = R(e);
    const hit = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2);
    const x = Math.max(0, Math.round((b.x - c.x) * k)), y = Math.max(0, Math.round((b.y - c.y) * k));
    const w = Math.min(cv.width - x, Math.round(b.w * k)), h = Math.min(cv.height - y, Math.round(b.h * k));
    // Sharp light-to-dark steps in the picture under the control: what lettering looks like.
    let edges = 0;
    if (w > 1 && h > 0) {
      const d = g.getImageData(x, y, w, h).data;
      const L = (i) => d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1;
      for (let py = 0; py < h; py++) for (let px = 1; px < w; px++) if (Math.abs(L((py * w + px) * 4) - L((py * w + px - 1) * 4)) > 50) edges++;
    }
    return { ...b, name: e.classList.contains('mu-pill') ? 'button' : e.classList.contains('cr-mplay') ? 'play' : 'chip', onTop: hit === e || e.contains(hit), cut: [e, ...e.children].some((x) => x.scrollWidth > x.clientWidth + 1) || e.scrollHeight > e.clientHeight + 1, edges: edges / Math.max(1, w * h) };
  });
  return { canvas: c, items };
});
// words: the lettering check is only meaningful where the control sits on a plain background (not on a photo).
// With the sheet all the way up the preview is tiny, so the chip steps aside there.
function judge(tag, res, { both = true, words = true, top = true } = {}) {
  const { canvas: c, items } = res;
  const names = items.map((i) => i.name);
  const bad = [];
  const full = tag.endsWith(' full');
  if (both && (!names.includes('button') || names.includes('chip') === full)) bad.push('shown: ' + names.join('+'));
  for (const [i, a] of items.entries()) {
    if (a.x < c.x - 0.5 || a.r > c.r + 0.5 || a.y < c.y - 0.5 || a.b > c.b + 0.5) bad.push(a.name + ' outside the preview');
    if (top && !a.onTop) bad.push(a.name + ' covered');
    if (a.cut) bad.push(a.name + ' text cut');
    if (words && a.edges > 0.01) bad.push(a.name + ' over lettering ' + a.edges.toFixed(3));
    for (const b of items.slice(i + 1)) if (a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b) bad.push(a.name + ' overlaps ' + b.name);
  }
  ok(tag, !bad.length, bad.join('; ') || `preview ${Math.round(c.w)}x${Math.round(c.h)}`);
}
const detent = (page) => page.evaluate(() => (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? 'closed');
/** The three sheet positions, each at the still picture and through a replay. */
async function states(page, tag, opts, shot) {
  const check = async (s) => {
    let worst = await boxes(page);
    if (opts.still) { judge(`${tag} ${s}`, worst, opts); await page.screenshot({ path: `${SCRATCH}/${shot}-${s}.png` }); return; }
    // A whole replay on a held clock, every 200 ms, so no moment of the reel is skipped.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
    await page.locator('.v2-hbtn:visible').first().click({ force: true });
    for (let t = 0; t < 11000; t += 200) {
      await page.clock.runFor(200);
      const r = await boxes(page);
      if (r.items.some((i) => i.edges > 0.01) && !worst.items.some((i) => i.edges > 0.01)) {
        worst = r;
        await page.screenshot({ path: `${SCRATCH}/${shot}-${s}-over.png` });
      }
    }
    await page.clock.resume();
    judge(`${tag} ${s}`, worst, opts);
    await page.screenshot({ path: `${SCRATCH}/${shot}-${s}.png` });
  };
  await check(await detent(page));
  await page.locator('.a-exp:not(.a-q):visible').first().click(); await wait(page, 700);
  await check(await detent(page));
  await page.locator('.a-exp:not(.a-q):visible').first().click(); await wait(page, 700);
  if ((await detent(page)) === 'full') { await page.locator('.a-exp:not(.a-q):visible').first().click(); await wait(page, 700); }
  await page.locator('.v2-bar .v2-tool.on').click(); await wait(page, 700);
  await check(await detent(page));
}

async function overlap(size, lang, tag, shot, opts = {}) {
  const { ctx, page } = await open(browser, { ...size, lang, errors, dsf: 2, clock: true });
  await openProductReel(page, { small: true });
  await look(page, 2, /Full bleed|^फ़ुल$/); await wait(page, 600);
  await addSong(page);
  if (opts.status) { await page.locator('.vp-b:visible').nth(1).click(); await wait(page, 900); }
  for (const i of [2, 0]) { // the biggest and smallest photo
    await look(page, 1, i); await wait(page, 700);
    await states(page, `${tag} size ${i === 2 ? 'L' : 'S'} sheet`, opts, `${shot}-${i === 2 ? 'L' : 'S'}`);
  }
  await ctx.close();
}

/** A Personal reel from Home with its song: only the button is there (the sharper chip is a Creator thing). */
async function other(size, lang, name) {
  const { ctx, page } = await open(browser, { ...size, lang, errors, dsf: 2, clock: true });
  await page.locator('.card', { hasText: name }).first().click();
  await page.waitForSelector('.v2-bar');
  await wait(page, 900);
  await addSong(page);
  await states(page, `${size.w}x${size.h} ${lang} ${name.source} sheet`, { both: false, words: false }, `other-${size.w}-${name.source.replace(/\W+/g, '-')}`);
  await ctx.close();
}

const sizes = process.env.ALL || process.env.JOBS ? [{ w: 360, h: 740 }, { w: 412, h: 915 }] : [{ w: 360, h: 740 }];
const langs = process.env.ALL ? ['en', 'hi'] : ['en'];
// Home card words of five Personal reels with a song.
const NAMES = { en: [/Photo dump reel/, /Flash-cut/, /kite reel/, /Big reveals/, /Twelve frames/], hi: [/फ़ोटो डंप रील/, /फ़्लैश-कट/, /एक डोर/, /ऐलान/, /बारह तस्वीरें, एक रील/] };
if (process.env.JOBS) {
  for (const size of sizes) {
    for (const lang of ['en', 'hi']) for (const name of NAMES[lang]) await other(size, lang, name);
    await overlap(size, 'en', `${size.w}x${size.h} en Status`, `status-${size.w}`, { status: true, both: false, words: false, top: false, still: true });
  }
} else for (const s of sizes) for (const lang of langs) {
  const tag = `${s.w}x${s.h} ${lang}`;
  if (process.env.ONLY && !tag.startsWith(process.env.ONLY)) continue;
  if (!process.env.NOTAPS) await taps(s, lang, tag);
  await overlap(s, lang, tag, `reel-${s.w}-${lang}`);
}
await browser.close();
ok('no page errors', !errors.length, errors.slice(0, 2).join(' | '));
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
