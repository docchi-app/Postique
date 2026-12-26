#!/usr/bin/env node
/*
 * The keyboard, the selected words and Back (touch-text-fixes B1 to B5), by real touch, on a single post, a carousel and a
 * Creator post. Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/keyboard.mjs 360|412 [single|carousel|creator] [b1|b2|b3|b6|android|b4|b5]
 * The phone keyboard is played by a smaller viewport. Android hides it without a blur, so most steps grow the viewport back with
 * the box still focused; a blur() would hide that bug. SHOTS=<dir outside the repo> writes the pictures selected, typing, let go.
 */
import './shell-on.mjs';
import { addPhotos, launch, makeChecker, openCard, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const h = w === 360 ? 640 : 915;
const KEYBOARD = 290;

const POSTS = {
  single: { key: 'name', card: 'Birthday wish', photo: [0.5, 0.65], empty: [0.2, 0.93] },
  // The empty spot stays clear of the handles (44 px each beside the ring): a tap on a handle is the handle's, not "outside".
  carousel: { key: 'title', card: 'Album pages', photo: [0.5, 0.35], empty: [0.87, 0.75] },
  creator: { key: 'b1.name', creator: 'cr-newin', photo: [0.45, 0.4], empty: [0.5, 0.96] },
};
const only = process.argv[3];
const group = process.argv[4];

let page;
let cdp;
const pause = (ms) => page.waitForTimeout(ms);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const tap = async (p, wait = 800) => (await page.touchscreen.tap(p.x, p.y), await pause(wait));
const drag = async (x, y, dx, dy) => {
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= 8; i++) (await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]), await pause(20));
  await touch('touchEnd');
  await pause(1100);
};
const rect = (q) =>
  page.evaluate((q) => {
    const r = document.querySelector(q)?.getBoundingClientRect();
    return r && { x: r.x + r.width / 2, y: r.y + r.height / 2, l: r.x, t: r.y, w: r.width, h: r.height };
  }, q);
/** A point of the picture, as a part of its width and height. */
const at = async ([fx, fy]) => {
  const r = await rect('.v2 .preview');
  return { x: r.l + fx * r.w, y: r.t + fy * r.h };
};
const state = () =>
  page.evaluate(() => {
    const a = document.activeElement;
    return {
      ring: !!document.querySelector('.v2 .v2-outline'),
      knobs: document.querySelectorAll('.v2 .w-grip').length,
      box: a?.dataset?.key ?? null,
      text: !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type === 'text')),
      tool: document.querySelector('.v2 .a-sheet')?.dataset.tool ?? null,
      full: !!document.querySelector('.v2 .a-sheet.full'),
      kb: !!document.querySelector('.editor.v2.kb'),
      editor: !!document.querySelector('.editor.v2'),
      picker: window.__picker ?? 0,
      slide: [...document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')].findIndex((b) => b.classList.contains('on')),
    };
  });
const say = (s) => `${s.ring ? 'ring' : 'no ring'}, ${s.knobs} knobs, focus ${s.box ?? 'none'}, ${s.tool ?? 'no sheet'}${s.kb ? ', kb' : ''}`;
/** Nothing selected: no ring, no handles, no text box with focus. */
const letGo = (s) => !s.ring && !s.knobs && !s.text;
const picked = (s) => s.ring && s.knobs > 0 && !s.text && !s.kb;
const barTool = async (name) => {
  const b = page.locator('.v2-bar .v2-tool', { hasText: name });
  if (!(await page.locator('.v2-bar .v2-tool.on', { hasText: name }).count())) await b.click();
  await pause(900);
};
const words = () => barTool('Words');
const away = () => page.locator('.v2-bar .v2-tool').first().click().then(() => pause(900));
const box = (key) => page.locator(`.v2 [data-key="${key}"]`).first();
/** The keyboard comes: the box has the focus and the screen gets short. */
const keysUp = async () => (await page.setViewportSize({ width: w, height: h - KEYBOARD }), await pause(1100));
/** The keyboard goes. No blur: this is what Android's Back does. */
const keysGone = async () => (await page.setViewportSize({ width: w, height: h }), await pause(1100));
const type = async (key) => (await box(key).focus(), await pause(300), await keysUp());
/** Selected, by way of the text box: does not lean on what a first tap on the picture does. */
const select = async (key) => {
  await words();
  await box(key).focus();
  await pause(400);
  await page.evaluate(() => document.activeElement.blur());
  await pause(900);
};
const back = async () => (await page.goBack().catch(() => undefined), await pause(900));

/** A phone of its own each time: no draft of the step before, so Home asks nothing and a step that went wrong spoils no other. */
let phone;
const errors = [];
const shut = async () => (phone && (errors.push(...phone.errors), await phone.close()), (phone = undefined));
async function open(p) {
  await shut();
  phone = await launch({ w, h });
  page = phone.page;
  cdp = await page.context().newCDPSession(page);
  await page.goto(URL_);
  await page.evaluate(() => {
    localStorage.setItem('postique.flags', '{"ladderPrefetch":false}');
    localStorage.setItem('postique.dev.hooks', '1');
    localStorage.setItem('postique.dev.creator', '1');
  });
  if (p.creator) {
    await page.evaluate(() => localStorage.setItem('postique.homeSide', 'creator'));
    await page.reload();
    await page.locator(`[data-tid^="${p.creator}"]`).first().click({ timeout: 15000 });
    await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
    await addPhotos(page, 4);
    await pause(1200);
    await words();
    await box(p.key).fill('Blue kurta set');
    await page.evaluate(() => document.activeElement.blur());
    await pause(500);
    await away();
  } else {
    await page.reload();
    await page.waitForSelector('.grid .card');
    await openCard(page, p.card);
  }
  await page.evaluate(() => {
    window.__picker = 0;
    const click = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type === 'file') window.__picker++;
      else click.call(this);
    };
  });
}

/** Where the words of `key` are on the picture. The words are let go again by leaving the Words tool. */
async function locate(p) {
  await open(p);
  await select(p.key);
  const [ring, pv] = [await rect('.v2 .v2-outline.words'), await rect('.v2 .preview')];
  if (!ring) throw new Error(`no ring for ${p.key}`);
  return [(ring.x - pv.l) / pv.w, (ring.y - pv.t) / pv.h];
}

/** The places a tap "outside the words" can land: the dark beside the picture, a photo, an empty spot of the picture. */
const outside = async (p) => {
  const pv = await rect('.v2 .preview');
  const stage = await rect('.v2 .v2-stage');
  // Where the picture fills the width, the dark is above it.
  const dark = pv.l - stage.l > 24 ? { x: stage.l + 12, y: pv.y } : { x: stage.l + 8, y: Math.max(stage.t + 3, pv.t - 6) };
  return { 'the dark round the picture': dark, 'a photo': await at(p.photo), 'an empty spot': await at(p.empty) };
};

/** A Creator post may open with its motion clip playing over the picture: a tap then only stops the clip (as before). */
const stopClip = async (on) => (await page.locator('.cr-mplay-cv').count()) && tap(await at(on), 900);

const GROUPS = {
  /** B1: the first tap selects, a tap on the selected words opens the keyboard. */
  async b1(p, on, ok) {
    await stopClip(on);
    await tap(await at(on), 1200);
    let s = await state();
    ok('B1 a first tap on the words selects them, no keyboard', s.tool === 'words' && picked(s), say(s));
    if (s.text) await page.evaluate(() => document.activeElement.blur());
    await pause(500);
    await tap(await at(on), 900);
    s = await state();
    ok('B1 a tap on the selected words opens the keyboard', s.box === p.key, say(s));
    await keysUp();
    await keysGone();
    await away();
    await words();
    s = await state();
    ok('B1 opening Words from the bar selects nothing', letGo(s), say(s));
    await tap(await at(on), 1200);
    s = await state();
    ok('B1 with Words open, a first tap selects, no keyboard', picked(s), say(s));
    if (s.text) await page.evaluate(() => document.activeElement.blur());
    await away();
    await words();
    await box(p.key).scrollIntoViewIfNeeded();
    await box(p.key).tap();
    await pause(900);
    s = await state();
    ok('B1 a tap on the text box opens the keyboard', s.box === p.key, say(s));
  },

  /** B2: a tap outside the words lets go, and does nothing else. */
  async b2(p, on, ok) {
    for (const name of ['the dark round the picture', 'a photo', 'an empty spot']) {
      await away();
      await select(p.key);
      const before = await state();
      await tap((await outside(p))[name], 1100);
      let s = await state();
      ok(`B2 selected, a tap on ${name} lets go`, before.ring && letGo(s) && s.tool === 'words', say(s));
      ok(`B2 selected, a tap on ${name} does nothing else`, s.picker === before.picker && s.tool === 'words' && s.slide === before.slide, `${say(s)}, picker ${s.picker - before.picker}`);
      await open(p);
      await select(p.key);
      await type(p.key);
      const typing = await state();
      await tap((await outside(p))[name], 500);
      await keysGone();
      s = await state();
      ok(`B2 typing, a tap on ${name} lets go and closes the keyboard`, typing.kb && letGo(s) && !s.kb, say(s));
      ok(`B2 typing, a tap on ${name} does nothing else`, s.picker === typing.picker && s.tool === 'words', `${say(s)}, picker ${s.picker - typing.picker}`);
      await open(p);
    }
    await select(p.key);
    await tap((await outside(p))['the dark round the picture'], 1100);
    if (p.key === 'title') {
      const c = await at(on);
      await drag(c.x + 40, c.y, -w * 0.4, 0);
      const s = await state();
      ok('B2 after letting go a swipe turns the slide', s.slide === 1 && letGo(s), `slide ${s.slide}, ${say(s)}`);
    }
  },

  /** B3: Back takes one step at a time: keyboard, selection, sheet, the editor. */
  async b3(p, on, ok) {
    await select(p.key);
    await type(p.key);
    await back();
    let s = await state();
    ok('B3 Back with the keyboard up closes it, the words stay selected', s.editor && !s.text && s.ring && s.tool === 'words', say(s));
    await keysGone();
    await back();
    s = await state();
    ok('B3 the next Back lets go of the words, the sheet stays', s.editor && letGo(s) && s.tool === 'words', say(s));
    await back();
    s = await state();
    ok('B3 the next Back closes the sheet', s.editor && !s.tool, say(s));
    await back();
    s = await state();
    ok('B3 the next Back leaves the editor', !s.editor);
    await open(p);
    await select(p.key);
    const head = await rect('.v2 .a-sheet');
    await drag(w / 2, head.t + 10, 0, -260);
    const full = await state();
    await back();
    s = await state();
    ok('B3 words selected, then the sheet pulled full: Back lets go of the words first', full.full && letGo(s) && s.full, `${full.full ? 'full' : 'not full'}, then ${say(s)}${s.full ? ', full' : ''}`);
    await back();
    s = await state();
    ok('B3 ... then the sheet goes to half', s.editor && !s.full && s.tool === 'words', say(s));
    await open(p);
    await stopClip(on);
    await tap(await at(on), 1200);
    await back();
    await tap((await outside(p))['an empty spot'], 1100);
    s = await state();
    ok('B3 the words of the owner: selected, Back, a tap outside: the selection is gone', letGo(s) && s.tool === 'words', say(s));
  },

  /** B2 + B3 in the owner's orders: keyboard, one Back, tap outside, swipe; and Back until nothing is selected, then a tap outside. */
  async b6(p, on, ok) {
    const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${w}-${p.key}-${n}.png` });
    await select(p.key);
    await shot('selected');
    await type(p.key);
    await shot('typing');
    await back();
    await keysGone();
    let s = await state();
    ok('B6 keyboard open, Back once: the keyboard goes, the words stay selected', s.editor && !s.text && !s.kb && s.ring && s.tool === 'words', say(s));
    await tap((await outside(p))['an empty spot'], 1100);
    s = await state();
    ok('B6 ... then a tap outside: nothing selected', letGo(s) && s.tool === 'words', say(s));
    await shot('let-go');
    if (p.key === 'title') {
      const c = (await outside(p))['an empty spot'];
      const from = s.slide;
      await drag(c.x, c.y, -w * 0.45, 0);
      s = await state();
      ok('B6 ... then one swipe turns the slide', from === 0 && s.slide === 1 && letGo(s), `slide ${from} to ${s.slide}, ${say(s)}`);
    }
    for (const name of ['the dark round the picture', 'an empty spot']) {
      await open(p);
      await stopClip(on);
      await tap(await at(on), 1200);
      const before = await state();
      let backs = 0;
      while ((await state()).ring && backs < 3) (backs++, await back());
      await tap((await outside(p))[name], 1100);
      s = await state();
      ok(`B6 selected, Back until it is gone, a tap on ${name}: nothing selected, no photo picker`, before.ring && backs === 1 && s.editor && letGo(s) && s.picker === before.picker, `${backs} Back, ${say(s)}, picker ${s.picker - before.picker}`);
    }
  },

  /** Android hides the keyboard by itself: no blur reaches the page unless the app gives one. */
  async android(p, on, ok) {
    await select(p.key);
    await type(p.key);
    await keysGone();
    let s = await state();
    ok('keyboard hidden by Android: the box has no focus any more, the words stay selected', !s.text && s.ring && !s.kb, say(s));
    await tap(await at(on), 900);
    s = await state();
    ok('keyboard hidden by Android: a tap on the words opens it again', s.box === p.key, say(s));
    await keysUp();
    await keysGone();
    await tap((await outside(p))['an empty spot'], 1100);
    s = await state();
    ok('keyboard hidden by Android: a tap outside lets go', letGo(s), say(s));
    await select(p.key);
    await type(p.key);
    await keysGone();
    await type(p.key);
    s = await state();
    ok('keyboard hidden by Android: the text box opens it again', s.box === p.key && s.kb, say(s));
    // A phone turned on its side ends the keyboard too.
    await page.setViewportSize({ width: h - KEYBOARD, height: w });
    await pause(900);
    s = await state();
    ok('the phone turned: no box keeps the focus', !s.text, say(s));
  },

  /** B4: with the keyboard up nothing is covered or jumps, and it can be opened again. */
  async b4(p, on, ok) {
    await select(p.key);
    const still = await rect('.v2 .preview');
    await tap(await at(on), 500);
    if (!(await state()).text) await box(p.key).focus();
    await keysUp();
    let s = await state();
    ok('B4 the keyboard is up', s.kb && s.box === p.key, say(s));
    const seen = await page.evaluate((key) => {
      const free = (q) => {
        const e = document.querySelector(q);
        const r = e?.getBoundingClientRect();
        if (!r || r.bottom > innerHeight + 1 || r.top < -1) return false;
        const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return t === e || e.contains(t);
      };
      const ring = document.querySelector('.v2 .v2-outline')?.getBoundingClientRect();
      const sheet = document.querySelector('.v2 .a-sheet').getBoundingClientRect();
      return { ring: !!ring && ring.top >= 0 && ring.bottom <= sheet.top + 2, box: free(`.v2 [data-key="${key}"]`), done: free('.v2 .wdone') };
    }, p.key);
    ok('B4 the selected words are above the keyboard', seen.ring);
    ok('B4 the text box and Done are not covered', seen.box && seen.done, JSON.stringify(seen));
    // (an arrow that is gone is the failure the check names, not a crash)
    const arrow = async (q) => {
      const r = await rect(q);
      if (r) await tap(r, 800);
      return state();
    };
    s = await arrow('.v2 .wnext');
    const next = s.box;
    ok('B4 the next field keeps the keyboard', s.kb && !!next && next !== p.key, say(s));
    s = await arrow('.v2 .wprev');
    ok('B4 the previous field keeps the keyboard', s.kb && s.box === p.key, say(s));
    if (s.box !== p.key) await type(p.key);
    if (await page.locator('.v2 .wdone').count()) await page.locator('.v2 .wdone').tap();
    await pause(60);
    s = await state();
    ok('B4 Done: the screen waits for the keyboard to go', s.kb && !s.text, say(s));
    await keysGone();
    s = await state();
    const now = await rect('.v2 .preview');
    const scroll = await page.evaluate(() => [scrollX, scrollY, document.querySelector('.editor.v2').getBoundingClientRect().top]);
    ok('B4 Done closes the keyboard, the words stay selected', !s.text && !s.kb && s.ring, say(s));
    ok('B4 nothing is left shifted', Math.abs(now.t - still.t) <= 2 && Math.abs(now.h - still.h) <= 2 && scroll.every((v) => Math.abs(v) < 1), `${still.t | 0}/${still.h | 0} now ${now.t | 0}/${now.h | 0}, ${scroll}`);
    for (let i = 1; i <= 2; i++) {
      await tap(await at(on), 900);
      s = await state();
      ok(`B4 the keyboard opens again (${i})`, s.box === p.key, say(s));
      await keysUp();
      await keysGone();
    }
  },

  /** B5: another slide, tool, format or screen lets go of the words and closes the keyboard. */
  async b5(p, on, ok) {
    const chip = (i) => page.locator('.pchip[aria-pressed]:not(.tog)').nth(i);
    if (p.key === 'title') {
      await select(p.key);
      await chip(1).tap();
      await pause(1200);
      let s = await state();
      ok('B5 a slide chip lets go', s.slide === 1 && letGo(s), say(s));
      await chip(0).tap();
      await pause(1200);
      s = await state();
      ok('B5 ... and back on the slide nothing is selected', s.slide === 0 && letGo(s), say(s));
      await select(p.key);
      const c = (await outside(p))['an empty spot'];
      await drag(c.x, c.y, -w * 0.45, 0);
      s = await state();
      ok('B5 a swipe to another slide lets go', s.slide === 1 && letGo(s), `slide ${s.slide}, ${say(s)}`);
      await chip(0).tap();
      await pause(1200);
    }
    await select(p.key);
    await away();
    let s = await state();
    ok('B5 another tool lets go', letGo(s), say(s));
    await words();
    s = await state();
    ok('B5 ... and Words comes back with nothing selected', letGo(s), say(s));
    await select(p.key);
    await page.locator('.v2-bar .v2-tool.on').click();
    await pause(900);
    await words();
    s = await state();
    ok('B5 closing the sheet lets go', letGo(s), say(s));
    await select(p.key);
    await page.locator('.v2-preview').tap();
    await pause(1800);
    s = await state();
    ok('B5 Preview or Share takes the focus', !s.text, say(s));
    await back();
    s = await state();
    ok('B5 ... and the words are let go when it closes', s.editor && letGo(s), say(s));
    if (p.creator) {
      await select(p.key);
      await page.locator('.vp.cr .vp-b:visible').nth(1).tap();
      await pause(1500);
      s = await state();
      ok('B5 another format lets go', letGo(s), say(s));
    }
  },
};

for (const [name, p] of Object.entries(POSTS)) {
  if (only && only !== name) continue;
  let on;
  for (const [g, run] of Object.entries(GROUPS)) {
    if (group && group !== g) continue;
    const ok = (t, good, extra) => check(`${w} ${name}: ${t}`, good, extra);
    try {
      on ??= await locate(p);
      await open(p);
      await run(p, on, ok);
    } catch (e) {
      ok(`${g} ran to its end`, false, String(e).split('\n')[0]);
    }
  }
}
await shut();
check(`${w}: no errors`, !errors.length, errors.slice(0, 2).join(' | '));
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
