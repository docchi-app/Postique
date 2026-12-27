#!/usr/bin/env node
/*
 * Small editor bugs, by real touch. Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/editor-small.mjs 360|412 [kb|putback|remove|badge|count]
 * SHOTS=<dir> writes a picture of each place.
 */
import './shell-on.mjs';
import { launch, makeChecker, openCard, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const h = w === 360 ? 640 : 915;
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

const GROUPS = {
  /** The phone turned, the keyboard resized or swapped, while typing. */
  async kb() {
    const key = 'name';
    const tall = w === 360 ? 640 : 915;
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
