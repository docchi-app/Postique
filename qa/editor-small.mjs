#!/usr/bin/env node
/*
 * Small editor bugs, by real touch. Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/editor-small.mjs 360|390|412 [kb|wide|putback|remove|badge]
 * SHOTS=<dir> writes a picture of each place.
 */
import './shell-on.mjs';
import { addPhotos, launch, makeChecker, openCard, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const h = w === 360 ? 640 : w === 390 ? 844 : 915;
const only = process.argv[3];

let page;
let phone;
const errors = [];
const pause = (ms) => page.waitForTimeout(ms);
const shut = async () => (phone && (errors.push(...phone.errors), await phone.close()), (phone = undefined));
async function open(card) {
  await shut();
  phone = await launch({ w, h });
  page = phone.page;
  await page.goto(URL_);
  await page.evaluate(() => localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openCard(page, card);
  await pause(600);
}
const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${w}-${n}.png` });
const words = async () => {
  await page.locator('.v2-bar .v2-tool', { hasText: 'Words' }).tap();
  await pause(900);
};
const size = async (width, height, wait = 1100) => (await page.setViewportSize({ width, height }), await pause(wait));
const ok = (t, good, extra) => check(`${w}: ${t}`, good, extra);

/** Typing into `key`: the box has the focus and takes letters, the words stay selected, the box is in view. */
async function typingOn(key, what) {
  const s = await page.evaluate((key) => {
    const e = document.querySelector(`.v2 [data-key="${key}"]`);
    const r = e.getBoundingClientRect();
    const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return {
      focus: document.activeElement === e,
      ring: !!document.querySelector('.v2 .v2-outline'),
      seen: r.top >= -1 && r.bottom <= innerHeight + 1 && t === e,
      box: `${r.top | 0}..${r.bottom | 0} of ${innerHeight}`,
      value: e.value,
    };
  }, key);
  await page.keyboard.type('q');
  await pause(200);
  const after = await page.locator(`.v2 [data-key="${key}"]`).first().inputValue();
  ok(`${what}: typing goes on`, s.focus && after.length === s.value.length + 1, s.focus ? `'${s.value}' then '${after}'` : 'the box lost the focus');
  ok(`${what}: the words stay selected`, s.ring);
  ok(`${what}: the text box is in view`, s.seen, s.box);
}

const drag = async (x, y, dx, dy) => {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x, y }]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }]), await pause(20));
  await touch('touchEnd', []);
  await pause(1100);
};
/** How much of the control is on screen and on top: its corners just inside, and its middle. */
const whole = (q) =>
  page.evaluate((q) => {
    // (the .a-ghost copy of a panel is never on screen)
    const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.closest('.a-ghost'));
    if (!e) return { there: false };
    // Below the fold of the half sheet is a scroll away; sideways is what this looks at, so the row is never slid.
    const panel = e.closest('.a-scroll');
    const under = panel ? e.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom : 0;
    if (under > 0) panel.scrollTop += under + 2;
    const r = e.getBoundingClientRect();
    const hit = (x, y) => {
      const t = document.elementFromPoint(x, y);
      return t === e || e.contains(t);
    };
    const pts = [[0.5, 0.5], [0.5, 0.1], [0.5, 0.9], [0.1, 0.5], [0.9, 0.5]].map(([a, b]) => hit(r.x + a * r.width, r.y + b * r.height));
    return { there: true, all: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && pts.every(Boolean), at: `x ${r.left | 0}..${r.right | 0}, y ${r.top | 0}..${r.bottom | 0} of ${innerWidth}x${innerHeight}` };
  }, q);

const GROUPS = {
  /** "Put back" on the photo sheet, after a photo was moved. */
  async putback() {
    for (const [card, n] of [['Birthday wish', 1], ['Birthday wish', 3], ['Album pages', 4]]) {
      await open(card);
      await addPhotos(page, n);
      await pause(1500);
      const pv = await page.locator('.v2 .preview').boundingBox();
      // A tap selects the photo, a drag moves it: then there is something to put back.
      const [fx, fy] = card === 'Album pages' ? [0.5, 0.35] : [0.5, 0.62];
      const x = pv.x + fx * pv.width;
      const y = pv.y + fy * pv.height;
      await page.touchscreen.tap(x, y);
      await pause(1100);
      await drag(x, y, 40, 45);
      await shot(`putback-${card.split(' ')[0]}-${n}`);
      const s = await whole('.v2 .chip.put-back');
      ok(`${card}, ${n} photo(s): "Put back" is whole on the screen`, s.there && s.all, s.there ? s.at : 'no button');
    }
  },

  /** "Sample photos" is said outside the picture, so it can cover no word; the picture stays put. */
  async badge() {
    const read = () =>
      page.evaluate(() => {
        const R = (q) => document.querySelector(q)?.getBoundingClientRect();
        const c = R('.sample-chip');
        const p = R('.v2-prev');
        const t = R('.v2-title');
        const e = document.querySelector('.sample-chip');
        const b = document.querySelector('.v2-sub b');
        return {
          chip: !!c,
          whole: !!c && c.width > 40 && c.left >= t.left - 1 && c.right <= t.right + 1 && c.top >= t.top - 1 && c.bottom <= R('.v2-top').bottom && document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2) === e,
          off: !!c && (c.bottom <= p.top || c.top >= p.bottom),
          at: c && `label ${c.left | 0}..${c.right | 0} x ${c.top | 0}..${c.bottom | 0}, title ${t.left | 0}..${t.right | 0}, picture from ${p.top | 0}`,
          pic: [p.x, p.y, p.width, p.height].map(Math.round).join(','),
          count: b.getBoundingClientRect().width,
        };
      });
    // one post, a carousel, and the longest name (two lines in the header)
    for (const card of ['Birthday wish', 'Album pages', '2026 in twelve frames', 'Everyone stayed']) {
      await open(card);
      const s = await read();
      await shot(`badge-${card.split(' ')[0]}`);
      ok(`${card}: "Sample photos" is whole and not on the picture`, s.whole && s.off, s.at ?? 'no label');
      await addPhotos(page, 1);
      await pause(1500);
      // "Saved ✓" has the line to itself for a moment, as before.
      await page.waitForFunction(() => !document.querySelector('.v2-sig'), null, { timeout: 8000 }).catch(() => {});
      const after = await read();
      ok(`${card}: with a photo the label is gone, the count shows, the picture has not moved`, !after.chip && after.count > 20 && after.pic === s.pic, `${s.pic} then ${after.pic}, count ${after.count | 0} px`);
    }
  },

  /** "Remove words" on the Words sheet. */
  async remove() {
    for (const [card, key] of [['Birthday wish', 'name'], ['Album pages', 'title']]) {
      await open(card);
      await words();
      await page.locator(`.v2 [data-key="${key}"]`).first().focus();
      await pause(400);
      await page.evaluate(() => document.activeElement.blur());
      await pause(1200);
      await shot(`remove-${card.split(' ')[0]}`);
      const s = await whole('.v2 .w-acts .chip.danger');
      ok(`${card}: "Remove words" is whole on the screen`, s.there && s.all, s.there ? s.at : 'no button');
    }
  },


  /** The phone turned, the keyboard resized or swapped, while typing. */
  async kb() {
    const key = 'name';
    const tall = h;
    const up = tall - 290;
    const side = w - 190; // keyboard up on a phone on its side
    const type = async () => {
      await open('Birthday wish');
      await words();
      await page.locator(`.v2 [data-key="${key}"]`).tap();
      await pause(300);
      await size(w, up);
      await page.locator(`.v2 [data-key="${key}"]`).fill('Meera');
    };
    await type();
    await size(w, up - 60);
    await typingOn(key, 'a taller keyboard');
    await size(w, up + 40);
    await typingOn(key, 'a shorter keyboard');
    await type();
    await size(w, tall, 150);
    await size(w, up - 40);
    await typingOn(key, 'the keyboard swapped for another');
    await type();
    await size(tall, side);
    await shot('turned');
    await typingOn(key, 'turned with the keyboard up');
    await size(w, up);
    await typingOn(key, 'turned back');
    await type();
    await size(tall, w, 200);
    await size(tall, side);
    await typingOn(key, 'turned, the keyboard a moment later');
    // Gone for good: the box lets go, as before.
    await size(tall, w);
    const gone = await page.evaluate(() => ({ box: document.activeElement?.dataset.key ?? null, ring: !!document.querySelector('.v2 .v2-outline'), kb: !!document.querySelector('.editor.v2.kb') }));
    ok('keyboard gone after the turn: the box has no focus, the words stay selected', !gone.box && gone.ring && !gone.kb, JSON.stringify(gone));
    // Back shuts the keyboard, and a tap on the words comes before the box has let go: only a new focus brings the keyboard again.
    await type();
    await size(w, tall, 120);
    await page.evaluate(() => ((window.__focus = 0), document.addEventListener('focusin', () => window.__focus++)));
    const r = await page.locator('.v2 .v2-outline').first().boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await pause(150);
    const fresh = await page.evaluate(() => window.__focus);
    ok('a tap on the words just after the keyboard closed: the box is focused anew', fresh > 0, `${fresh} new focus`);
    await size(w, up);
    await typingOn(key, 'and the keyboard is back');
    // Left alone, it lets go after a moment.
    await size(w, tall);
    const left = await page.evaluate(() => ({ box: document.activeElement?.dataset.key ?? null, kb: !!document.querySelector('.editor.v2.kb') }));
    ok('keyboard closed with Back: the box lets go', !left.box && !left.kb, JSON.stringify(left));
    // Back twice, fast: the keyboard, then the selection.
    await type();
    await size(w, tall, 100);
    await page.goBack();
    await pause(700);
    ok('Back right after the keyboard closed lets go of the words', !(await page.locator('.v2 .v2-outline').count()));
  },

  /** A tablet turned or put in split screen while typing: once the keyboard is gone nothing may go on as if it were there. */
  async wide() {
    const type = async () => {
      await open('Birthday wish');
      await size(1280, 752);
      await words();
      await page.locator('.v2 [data-key="name"]:visible').first().tap();
      await pause(300);
      await size(1280, 400);
    };
    const free = async (what) => {
      const s = await page.evaluate(() => ({ box: document.activeElement?.dataset.key ?? null, kb: !!document.querySelector('.editor.v2.kb'), wide: !!document.querySelector('.editor.v2.wide') }));
      ok(`${what}: the box lets go, the layout is the narrow one`, !s.box && !s.kb && !s.wide, JSON.stringify(s));
      await page.evaluate(() => ((window.__focus = 0), document.addEventListener('focusin', () => window.__focus++)));
      const r = await page.locator('.v2 .v2-outline').first().boundingBox();
      await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      await pause(300);
      ok(`${what}: a tap on the words brings the keyboard`, (await page.evaluate(() => window.__focus)) > 0);
    };
    // The browser's own bars take 169 of the 1280.
    await type();
    await size(800, 760);
    await size(800, 1111, 1500);
    await free('tablet turned upright, then the keyboard closed');
    await type();
    await size(800, 1111, 1500);
    await free('tablet turned upright, the keyboard gone with it');
    await type();
    await size(640, 400);
    await size(640, 752, 1500);
    await free('split screen, then the keyboard closed');
    await type();
    await size(640, 752, 1500);
    await free('split screen, the keyboard gone with it');
  },
};

for (const [name, run] of Object.entries(GROUPS)) {
  if (only && only !== name) continue;
  try {
    await run();
  } catch (e) {
    ok(`${name} ran to its end`, false, String(e).split('\n')[0]);
  }
}
await shut();
check(`${w}: no errors`, !errors.length, errors.slice(0, 2).join(' | '));
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
