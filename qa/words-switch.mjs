#!/usr/bin/env node
/*
 * Creator, Words: a tap on a line's name goes to its box; only the switch and "Hidden · tap to add" turn the line on and off.
 * Against the dev server: npx vite --port 5199 ; URL=http://localhost:5199 node qa/words-switch.mjs [width]   (LANG_=hi)
 */
import { addPhotos, launch, makeChecker, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const lang = process.env.LANG_ || 'en';
const { page, errors, close } = await launch({ w, h: w === 390 ? 844 : 740, lang });
const ok = (t, good, extra) => check(`${w} ${lang}: ${t}`, good, extra);
const pause = (ms = 700) => page.waitForTimeout(ms);

/** A new post of one job, two photos, Words open. */
async function openWords(job) {
  await page.goto(URL_);
  await page.evaluate(() => { localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.homeSide', 'creator'); });
  await page.reload();
  await page.locator(`[data-tid^="${job}"]`).first().click({ timeout: 15000 });
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
  await addPhotos(page, 2);
  await pause(1500);
  await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await pause(1200);
}
await openWords('cr-newin');

const box = page.locator('.a-sheet .words [data-key$="price"]').first();
const field = page.locator('.a-sheet .words label.field', { has: page.locator('[role=switch]') }).filter({ hasText: /Price|दाम|कीमत|Hidden|छिपा/ }).first();
const sw = field.locator('[role=switch]');
const name = field.locator(':scope > span').first();
const state = async () => ({ on: (await sw.getAttribute('aria-checked')) === 'true', boxes: await box.count(), value: (await box.count()) ? await box.inputValue() : null });
const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-key') || '');
const blur = async () => (await page.evaluate(() => document.activeElement?.blur()), await pause());
const tap = async (loc) => {
  await loc.scrollIntoViewIfNeeded();
  await loc.tap();
  await pause();
};

await box.scrollIntoViewIfNeeded();
let s = await state();
ok('the price line starts on, with its box', s.on && s.boxes === 1);

await tap(name);
s = await state();
ok('a tap on its name leaves it on', s.on && s.boxes === 1);
ok('a tap on its name goes to its box', (await focused()).endsWith('price'), await focused());
await blur();

if (!(await state()).on) await tap(sw);
await tap(sw);
s = await state();
ok('the switch turns it off', !s.on && s.boxes === 0);
await tap(name);
s = await state();
ok('a tap on the name of a hidden line changes nothing', !s.on && s.boxes === 0);
if ((await state()).on) await tap(sw); // (a broken build turns it on by the tap above)
await tap(field.locator('.cr-hid'));
s = await state();
ok('"Hidden, tap to add" turns it on, and it stays on', s.on && s.boxes === 1, `on ${s.on}`);
await tap(sw);
ok('the switch turns it off again', !(await state()).on);
await tap(sw);
ok('and on again', (await state()).on);
// with Put back showing (words typed, then emptied): a tap on the name must not press it. (A price has no Put back, so another line.)
await openWords('cr-love');
const other = page.locator('.a-sheet .words label.field', { has: page.locator('[data-key="head"]') });
const otherBox = other.locator('[data-key]');
await otherBox.scrollIntoViewIfNeeded();
await otherBox.fill('Blue kurta');
await otherBox.fill('');
await pause();
ok('Put back shows after a box is emptied', (await other.locator('.w-back').count()) === 1);
await tap(other.locator(':scope > span').first());
ok('a tap on that name does not press Put back', (await otherBox.inputValue()) === '', `value "${await otherBox.inputValue()}"`);
await blur();

const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id));
ok('no id twice', new Set(ids).size === ids.length);

ok('no page errors', errors.length === 0, errors.join(' | '));
await close();
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
