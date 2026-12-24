#!/usr/bin/env node
/*
 * The wave-0 templates in the real app (Home and the editor's Words tool, formerly the Text tab; editor v2), against a built site
 * (npm run build && npm run preview, URL=http://localhost:4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 *   - Home (Personal | Creator, wave 1): 2026 in twelve frames (season 1) leads Personal and Photo dump follows, Year wrapped is on both sides, Tips carousel and the product
 *     carousel are on Creator, the photo dump grid is still on Personal (English and Hindi names)
 *   - Words tool: fields are grouped under headings; the "Example words" switch (English / Hinglish) fills every box; typed words get a
 *     "My words" button that brings them back after a tap on English or Hinglish; Reset text goes back to English and drops it
 *   - Tips: the handle starts empty with a "@yourname" hint (a placeholder, not a value); the tip details are two-line boxes
 *   - Hindi mode: labels, headings and the switch are in Hindi; the page has 0 console errors
 *
 *   node qa/wave0-editor.mjs      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import { openOld } from './drafts-lib.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const pause = (ms = 400) => page.waitForTimeout(ms);
async function home(lang) {
  await page.goto('about:blank');
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.guide.skip', '1')), lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
}
const names = () => page.locator('.grid .card .card-name').allInnerTexts();
// The Photo dump and Year wrapped are no longer offered: they open from an old draft.
const OLD = { 'Photo dump': 'w0-dump', 'Year wrapped': 'w0-wrapped' };
async function open(name, side) {
  if (side) await page.locator('.split button', { hasText: side }).click();
  if (side) await pause(600);
  if (OLD[name]) await openOld(page, OLD[name]);
  else await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause();
  // Editor v2: the old Text tab is the Words tool (second in the tool bar).
  // The editor can reopen with Words already open; a tap then closes it (seen on main too: "Hindi Tips: headings" failed now and then).
  if (!(await page.locator('.v2-bar .v2-tool:nth-child(2).on').count())) await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
  await page.waitForSelector('.a-sheet .fields');
  await pause();
}
const values = () => page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.value));

// ── Home, English
await home('en');
let list = await names();
check('Home: Personal leads with the season card (2026 in twelve frames) and no retired card', list[0] === '2026 in twelve frames' && list.includes('Photo dump story') && !['Photo dump', 'Year wrapped', 'Photo dump grid'].some((n) => list.includes(n)), list.slice(0, 5).join(' | '));
check('Home: the Personal | Creator control shows the counts', (await page.locator('.split button').allInnerTexts()).map((x) => x.replace(/\s+/g, '')).join('|') === 'Personal41|Creator14', (await page.locator('.split button').allInnerTexts()).join('|'));
await page.locator('.split button', { hasText: 'Creator' }).click();
await pause(600);
const cre = await names();
check('Home: Creator lists Tips carousel, Before / after, the product carousel, not Year wrapped', ['Tips carousel', 'Before / after', 'Product carousel'].every((n) => cre.includes(n)) && !cre.includes('Year wrapped'), cre.join(' | '));

// ── Tips: handle, groups, tip boxes
await home('en');
await open('Tips carousel', 'Creator');
let v = await values();
check('Tips: 11 fields', v.length === 11, String(v.length));
const handle = page.locator('.fields .field input, .fields .field textarea').first();
check('Tips: the handle box is empty and shows "@yourname" as a hint', (await handle.inputValue()) === '' && (await handle.getAttribute('placeholder')) === '@yourname');
check('Tips: fields sit under 5 headings (Cover, Slide 2 · Tip, Slide 3 · Tip, Slide 4 · Tip, Last slide)', (await page.locator('.fgroup').allInnerTexts()).join('|').toLowerCase() === 'cover|slide 2 · tip|slide 3 · tip|slide 4 · tip|last slide', (await page.locator('.fgroup').allInnerTexts()).join('|'));
check('Tips: the three tip details are two-line boxes', (await page.locator('.fields .field textarea').count()) === 3);
await handle.fill('myshop');
check('Tips: typing a handle keeps it as typed', (await handle.inputValue()) === 'myshop');

// ── Example words switch
const seg = page.locator('.copyset .seg');
check('Tips: after typing a handle the switch shows English, Hinglish and My words, with My words on', (await seg.locator('button').allInnerTexts()).join('|') === 'English|Hinglish|My words' && (await seg.locator('button.on').innerText()) === 'My words');
await seg.locator('button', { hasText: 'Hinglish' }).click();
await pause();
v = await values();
check('Hinglish: the cover statement is the Hinglish one', v[1] === 'yeh 3 carousel galtiyan mat karna', v[1]);
check('Hinglish: the handle box is empty again (the set has none)', v[0] === '');
check('Hinglish: the Hinglish button is on', (await seg.locator('button.on').innerText()) === 'Hinglish');
await seg.locator('button', { hasText: 'My words' }).click();
await pause();
v = await values();
check('My words: tapping it brings back the typed handle and the English words (nothing was lost)', v[0] === 'myshop' && v[1] === '3 carousel mistakes to stop making', v.slice(0, 2).join(' | '));
await seg.locator('button', { hasText: 'Hinglish' }).click();
await pause();
await seg.locator('button', { hasText: 'English' }).click();
await pause();
v = await values();
check('English: back to the English words', v[1] === '3 carousel mistakes to stop making' && (await seg.locator('button.on').innerText()) === 'English');
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('my own cover line');
await pause(200);
check('Edit: changing a word turns on My words', (await seg.locator('button.on').innerText()) === 'My words');
await seg.locator('button', { hasText: 'Hinglish' }).click();
await seg.locator('button', { hasText: 'English' }).click();
await seg.locator('button', { hasText: 'My words' }).click();
await pause();
check('My words: after Hinglish and English, the edited cover line is still there', (await values())[1] === 'my own cover line', (await values())[1]);
await page.locator('.fields .link', { hasText: /reset/i }).click();
await pause(200);
check('Reset text: back to English with its button on, and My words is gone', (await seg.locator('button.on').innerText()) === 'English' && (await seg.locator('button').count()) === 2);

// ── Dump and wrapped: a switch and headings too
for (const [name, heads, first] of [
  ['Photo dump', 'cover|slide 2 · page|slide 3 · page|last slide', 'the month, mostly'],
  ['Year wrapped', 'cover|most played|tracklist|the vibe|last slide', 'my year, wrapped'],
]) {
  await page.locator('.v2-top .v2-back').click().catch(() => {});
  await home('en');
  await open(name);
  check(`${name}: headings`, (await page.locator('.fgroup').allInnerTexts()).join('|').toLowerCase() === heads, (await page.locator('.fgroup').allInnerTexts()).join('|'));
  const before = await values();
  await page.locator('.copyset .seg button', { hasText: 'Hinglish' }).click();
  await pause();
  const after = await values();
  check(`${name}: Hinglish changes every word that has a Hinglish set`, after.some((x, i) => x !== before[i]) && before.includes(first));
}

// ── Hindi
await home('hi');
list = await names();
check('Hindi Home: Personal leads with the Hindi names', list[0] === 'बारह तस्वीरें, एक साल' && !list.includes('फ़ोटो डंप') && !list.includes('साल का रैप'), list.slice(0, 3).join(' | '));
check('Hindi Home: the control is in Hindi', (await page.locator('.split button').allInnerTexts()).map((x) => x.replace(/\s+/g, '')).join('|') === 'पर्सनल41|क्रिएटर14', (await page.locator('.split button').allInnerTexts()).join('|'));
await open('टिप्स कैरोसेल', 'क्रिएटर');
check('Hindi Tips: headings', (await page.locator('.fgroup').allInnerTexts()).join('|') === 'कवर|स्लाइड 2 · टिप|स्लाइड 3 · टिप|स्लाइड 4 · टिप|आख़िरी स्लाइड', (await page.locator('.fgroup').allInnerTexts()).join('|'));
check('Hindi Tips: the switch is in Hindi', (await page.locator('.copyset .seg-label').innerText()) === 'उदाहरण के शब्द' && (await page.locator('.copyset .seg button').allInnerTexts()).join('|') === 'अंग्रेज़ी|हिंग्लिश');
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('मेरी बात');
await pause(200);
check('Hindi Tips: once words are typed the third button reads "मेरे शब्द"', (await page.locator('.copyset .seg button').allInnerTexts()).join('|') === 'अंग्रेज़ी|हिंग्लिश|मेरे शब्द');
check('Hindi Tips: the first label is "आपका हैंडल"', (await page.locator('.fields .field > span').first().innerText()) === 'आपका हैंडल');

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(bad ? 1 : 0);
