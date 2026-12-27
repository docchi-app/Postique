#!/usr/bin/env node
/*
 * Variable slide count in the real editor (templates with `seq`: Photo dump, Tips carousel), against a built site
 * (npm run build && npm run preview, URL=http://localhost:4173; the dev server has a React StrictMode photo bug).
 *
 *   AC1  "+" chip after the last slide appends and moves the camera there; "Remove slide" only on a body slide; both stop at the
 *        limits with a hint; cover and end cannot be removed
 *   AC2  removing keeps the slide's photos ("Not in your post"), a new slide fills from them first, Undo restores the exact draft,
 *        a multi-pick with more photos than spots adds slides ("Added 2 slides…"), and Save ignores the spare ones
 *   AC3  counted copy follows the count while it is the default; an edited one warns ("Your cover says 3; you have 4 tips")
 *   AC4  new slides get words from the bank (never empty), in English, Hinglish and Hindi
 *   AC6  any add/remove counts as an edit for the discard prompt; adding then removing is back to "not edited"
 *   Hindi labels for the buttons, hints, headings and the warning; 0 console errors
 *
 * Editor v2: the slide chips live in `.a-row` ("+" = `.pchip.add`, "−" = `.pchip.add.rm`, always present and aria-disabled when they cannot act), the
 * limit hints and the undo offer show in the sheet header (`.a-title.status` + `.a-undo`, or `.v2-status` when the sheet is closed), the words are
 * in the Words tool, the spare photos ("Not in your post") in the Photos tool (`.h-thumb.spare` at half, `.pg-tile.spare` at full), Save is Preview > "Save to phone".
 *
 *   node qa/seq-editor.mjs [OUT_DIR]      (env URL, default http://localhost:4173; OUT_DIR gets phone-size screenshots)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const photoDir = path.resolve(import.meta.dirname, '../public/samples/full');
const photos = fs.readdirSync(photoDir).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(photoDir, f));

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
// Drafts save every edit and leave without asking. These checks are about the leave prompt itself, which now only appears when the
// draft cannot be kept, so this run makes storage unavailable (as in a private window). The drafts flow is covered by qa/drafts.mjs.
await ctx.addInitScript(() => {
  indexedDB.open = () => {
    const r = { error: new DOMException('not allowed in this window', 'SecurityError') };
    setTimeout(() => r.onerror?.(), 0);
    return r;
  };
});
const page = await ctx.newPage();
// Photo dump is retired (src/templates/retired.ts) and, with storage off, no old draft of it can be opened. So this run takes that one id out of the
// built RETIRED list: its card is on Home as it was, and everything below runs the app's own code.
let listed = 0;
await page.route('**/*.js', async (route) => {
  const res = await route.fetch();
  const body = (await res.text()).replace(/(new Set\(\[[^\]]*?["'`]w5-by-hand["'`][^\]]*?)["'`]w0-dump["'`],/g, (_, a) => (listed++, a));
  await route.fulfill({ response: res, body });
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const pause = (ms = 350) => page.waitForTimeout(ms);
const shot = async (name) => out && (await page.screenshot({ path: path.join(out, name + '.png') }));

async function open(name, lang = 'en') {
  await page.goto('about:blank');
  await page.goto(url);
  // Tips sits on Home's Creator side, the dump on Personal (the side is remembered on the device).
  await page.evaluate(([l, side]) => (localStorage.clear(), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', side)), [lang, /Tips|टिप्स/.test(name) ? 'creator' : 'personal']);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(900);
}
const chips = () => page.locator('.a-row .nums .pchip').count();
const onChip = async () => (await page.locator('.a-row .nums .pchip.on').innerText()).trim();
const add = () => page.locator('.a-row .pchip.add:not(.rm)');
const removeBtn = () => page.locator('.a-row .pchip.add.rm');
const isOff = async (loc) => (await loc.getAttribute('aria-disabled')) === 'true'; // the +/− chips stay in the row and say aria-disabled
const goChip = (i) => page.locator('.a-row .nums .pchip').nth(i - 1).click().then(() => pause(500));
// The tool bar: 1 Photos, 2 Words, 3 Look, 4 Colour, 5 Type. A tool already open is left alone (tapping it again would close the sheet).
const useTool = async (n) => {
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) {
    await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
    await pause();
  }
};
const tab = () => useTool(2); // the old "Text" tab is now the Words tool
const count = () => page.locator('.v2-sub b').innerText();
// Spare photos ("Not in your post"): thumbs in the Photos tool, half or full.
const spareN = async () => (await useTool(1), page.locator('.a-sheet .h-thumb.spare:visible, .a-sheet .pg-tile.spare:visible').count());
// The undo offer / hint: in the sheet header while the sheet is open.
const status = () => page.locator('.a-title.status, .v2-status span').first().innerText().catch(() => '');
const undoBtn = () => page.locator('.a-undo, .v2-status button').first();
const pick = async (n) => {
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, n));
  await page.waitForFunction(() => !document.querySelector('.h-thumb.loading, .pg-btn.loading'), null, { timeout: 20000 });
  await pause(500);
};
const back = async () => {
  await page.locator('.v2-top .v2-back').click();
  await pause(500);
};
const saveSheet = async () => {
  await page.locator('.v2-top .v2-preview').click();
  await pause(600);
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  await pause(700);
};
const fieldValues = () => page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.value));
const groups = () => page.locator('.fgroup').allInnerTexts();

// ── AC1: the pager
await open('Photo dump');
check('AC1 dump opens with 4 slide chips and a "+" chip after them', (await chips()) === 4 && (await add().count()) === 1);
check('AC1 on the cover "Remove slide" cannot act (aria-disabled)', await isOff(removeBtn()));
await goChip(2);
check('AC1 on a body slide there is an enabled "Remove slide"', (await removeBtn().count()) === 1 && !(await isOff(removeBtn())));
await goChip(4);
check('AC1 on the end slide "Remove slide" cannot act (aria-disabled)', await isOff(removeBtn()));
await add().click();
await pause(900);
check('AC1 "+" adds a slide and the camera moves to it (chip 4 is on, 5 chips)', (await chips()) === 5 && (await onChip()) === '4', `${await chips()} chips, on ${await onChip()}`);
await shot('01-added');
for (let i = 0; i < 5; i++) if (!(await isOff(add()))) await add().click();
await pause(900);
await add().click({ force: true }); // a tap on the disabled "+" says why (a flash in the sheet header); force: Playwright treats aria-disabled as not enabled
await pause(300);
check('AC1 "+" stops at 10 slides: aria-disabled, and tapping it says "Up to 10 slides"', (await chips()) === 10 && (await isOff(add())) && (await page.getByText('Up to 10 slides').count()) === 1, `${await chips()} chips`);
await shot('02-max');
await goChip(2);
while ((await chips()) > 3 && !(await isOff(removeBtn()))) {
  await removeBtn().click();
  await pause(250);
  if ((await onChip()) === '1' || (await isOff(removeBtn()))) await goChip(2);
}
await goChip(2); // the one body slide: only the minimum stops it now (the cover and end have their own hint)
await pause(6500); // the undo offer from the last removal owns the header for 6 s and hides the hint (editor v2), so wait for it
await removeBtn().click({ force: true }); // a tap on the disabled "−" says why
await pause(300);
check('AC1 "Remove slide" stops at 3 slides: aria-disabled, and tapping it says "At least 3 slides"', (await chips()) === 3 && (await isOff(removeBtn())) && (await page.getByText('At least 3 slides').count()) === 1, `${await chips()} chips`);
await shot('03-min');

// ── AC2: photos are never lost
await open('Photo dump');
await pick(8);
check('AC2 8 photos fill the 8 spots', (await count()).startsWith('8 of 8'), await count());
await goChip(2);
await removeBtn().click();
await pause(500);
check('AC2 removing a page: 3 slides, undo offer "Slide 2 removed · Undo"', (await chips()) === 3 && /Slide 2 removed/.test(await status()) && (await undoBtn().innerText()) === 'Undo', await status());
await shot('04-removed-snackbar');
check('AC2 its 3 photos are kept: "Not in your post" (3 spare thumbs, badge "3 spare")', (await spareN()) === 3 && (await page.getByText('3 spare').count()) >= 1);
check('AC2 the count shows the photos still in the post (5 of 5)', (await count()).startsWith('5 of 5'), await count());
await undoBtn().click();
await pause(500);
check('AC2 Undo puts the exact draft back: 4 slides, 8 of 8, nothing set aside', (await chips()) === 4 && (await count()).startsWith('8 of 8') && (await spareN()) === 0);
await goChip(2);
await removeBtn().click();
await pause(400);
await undoBtn().waitFor({ state: 'visible' });
await add().click();
await pause(700);
// The new slide is the removed one coming back (lowest free id: b1, a 3-print page), so it takes all 3 set-aside photos.
check('AC2 a new slide fills from the spare photos first (all 3 used, none left set aside, 8 of 8)', (await spareN()) === 0 && (await count()).startsWith('8 of 8'), await count());
// remove again and check Save ignores spare
await goChip(2);
await removeBtn().click();
await pause(400);
await saveSheet(); // Preview > "Save to phone" (the editor has no Save button of its own)
// The sheet starts by itself and shows what it saved (no choice screen with a count on it).
await page.locator('.sheet .result').waitFor({ timeout: 120000 });
check('AC2 Save counts only the slides in the post (3 images)', (await page.locator('.sheet .result img').count()) === 3, String(await page.locator('.sheet .result img').count()));
await page.locator('.sheet .ghost').first().click();
await pause(500);

// ── AC2 auto-grow
await open('Photo dump');
await pick(12);
check('AC2 12 photos for 8 spots add 2 slides (6 slides, 12 of 13 spots)', (await chips()) === 6, `${await chips()} chips, ${await count()}`);
check('AC2 the undo offer says "Added 2 slides for your photos"', /Added 2 slides for your photos/.test(await status()), await status());
await shot('05-autogrow');
check('AC2 the pick fills 12 of the 13 spots (reading order: the new pages come before the end slide)', (await count()).startsWith('12 of 13'), await count());
// (v2: the "Choose up to 23 photos" button is gone; the Photos tool's Add button carries used/spots, "12/13" here and "23/23" at the 10-slide limit.)
await useTool(1);
check('Add button shows the photos used out of the spots (12/13 at 6 slides)', (await page.locator('.a-sheet .h-add em').innerText().catch(() => '')) === '12/13', await page.locator('.a-sheet .h-add em').innerText().catch(() => ''));
check('The undo offer sits in the sheet header and does not cover the tool bar', await page.evaluate(() => {
  const a = document.querySelector('.a-undo')?.getBoundingClientRect();
  const b = document.querySelector('.v2-bar')?.getBoundingClientRect();
  return !!a && !!b && (a.bottom <= b.top || a.top >= b.bottom);
}));
await undoBtn().click();
await pause(500);
check('S2 Undo takes the whole pick back: 4 slides, no photos placed or set aside', (await chips()) === 4 && (await count()).startsWith('0 of 8') && (await spareN()) === 0, `${await chips()} chips, ${await count()}, ${await spareN()} spare`);

// ── S1: a pick that overflows a full post never replaces a placed photo
await open('Photo dump');
await pick(23);
check('S1 23 photos fill the 10-slide post', (await chips()) === 10 && (await count()).startsWith('23 of 23'), `${await chips()} chips, ${await count()}`);
await useTool(1);
const coverThumb = () => page.locator('.a-sheet .h-thumb:not(.spare)').first().locator('canvas, img').first().evaluate((e) => (e.toDataURL ? e.toDataURL().length : e.src.length)).catch(() => 0);
check('S1 the Add button reads 23/23 at the 10-slide limit (the old "Choose up to 23 photos" cap)', (await page.locator('.a-sheet .h-add em').innerText().catch(() => '')) === '23/23', await page.locator('.a-sheet .h-add em').innerText().catch(() => ''));
const firstThumb = await coverThumb();
await pick(3);
check('S1 3 more photos on a full post go to "Not in your post" (3 spare) and replace nothing', (await spareN()) === 3 && (await count()).startsWith('23 of 23'), await count());
const firstThumb2 = await coverThumb();
check('S1 the cover photo is the same one as before', firstThumb === firstThumb2 && firstThumb !== 0, `${firstThumb} / ${firstThumb2}`);

// ── reading order: the first picked photo lands on the cover
await open('Photo dump');
await pick(2);
await useTool(1);
const realThumbs = await page.locator('.a-sheet .h-thumb:not(.spare)').evaluateAll((els) => els.map((e) => !e.querySelector('.slot-tag')));
check('Photos fill in reading order: the cover first, then the pages', realThumbs.filter(Boolean).length === 2 && realThumbs[0] === true && realThumbs[1] === true, realThumbs.join());

// ── polish-1 AC1: a removed slide comes back as itself (its id, its words, its spare photos) even after the undo is gone
await open('Photo dump');
await pick(12);
check('polish AC1 12 photos grow the dump to 6 slides', (await chips()) === 6, `${await chips()} chips, ${await count()}`);
const full = await count();
await undoBtn().click().catch(() => {});
await pause(400);
await open('Photo dump');
await pick(12);
await tab();
const heads = await groups();
const b4Words = 'my own b4 words';
await page.locator('.fields .field', { has: page.locator('input, textarea') }).evaluateAll((els, args) => {
  // The first input after the heading of slide 5 (index 4).
  const fields = document.querySelector('.fields');
  const head = fields.querySelector('.fgroup[data-slide="4"]');
  let n = head;
  while (n && !(n.querySelector && n.querySelector('input, textarea')) && n !== null) n = n.nextElementSibling;
  const input = (head.querySelector && head.querySelector('input, textarea')) || n?.querySelector('input, textarea');
  if (!input) throw new Error('no input under slide 5');
  const set = Object.getOwnPropertyDescriptor(input.constructor.prototype, 'value').set;
  set.call(input, args);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}, b4Words);
await pause(300);
const withEdit = await fieldValues();
check('polish AC1 the words of slide 5 (b4) are edited', withEdit.includes(b4Words), heads.join('|'));
await goChip(5);
await removeBtn().click();
await pause(400);
check('polish AC1 b4 is removed (5 slides)', (await chips()) === 5);
await page.waitForTimeout(7000);
check('polish AC1 the undo offer is gone after 6 s', (await page.locator('.a-undo, .v2-status button').count()) === 0);
await add().click();
await pause(800);
const b4Back = (await chips()) === 6 && (await fieldValues()).includes(b4Words) && (await count()) === full;
check('polish AC1 "+" brings b4 back: 6 slides, the edited words, and its photos', b4Back && (await spareN()) === 0, `${await chips()} chips, ${await count()} (was ${full})`);

// ── polish-1 AC9: two chip rows are reserved from the start: the 7th chip does not move anything below it
await open('Photo dump');
// What sits below / around the chips must not move: the chip row's own height, the sheet's top edge, the card's box.
const rowTop = () => page.evaluate(() => {
  const r = (q) => document.querySelector(q)?.getBoundingClientRect();
  const row = r('.a-row'), sheet = r('.a-sheet'), card = r('.v2-prev .preview');
  return row && sheet && card ? [row.height, row.top, sheet.top, card.top, card.height].map(Math.round).join(',') : '';
});
const top4 = await rowTop();
await add().click();
await pause(500);
await add().click();
await pause(500);
const top6 = await rowTop();
await shot('08-chips-6');
await add().click();
await pause(500);
const top7 = await rowTop();
await shot('09-chips-7');
check('polish AC9 4, 6 and 7 slides: the chip row, the sheet and the card stay put (no layout jump at the 7th chip)', top4 !== '' && top4 === top6 && top6 === top7, `${top4} / ${top6} / ${top7}`);
check('polish AC9 the "+" chip is visible on every count (7 chips)', await add().isVisible());

// A removed slide's words do not come back in the wrong language: switching the example words starts every slide's words over
await open('Photo dump');
await add().click();
await pause(500);
await removeBtn().click();
await pause(400);
await tab();
await page.getByRole('button', { name: /^Hinglish$/ }).click();
await pause(400);
await add().click();
await pause(600);
const hinglishSlide = await fieldValues();
check('polish: a slide added after switching to Hinglish has Hinglish words (the removed English ones are not brought back)', !hinglishSlide.includes('no sleep, no regrets') && hinglishSlide.includes('neend nahi, pachtava nahi'), hinglishSlide.join(' | '));

// polish S1: a removed slide's words are kept only if the person wrote them
await open('Tips carousel');
await tab();
await goChip(3);
await removeBtn().click();
await pause(400);
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('कैरोसेल की गलतियाँ');
await pause(300);
await add().click();
await pause(600);
const hindiTip = await fieldValues();
check('polish S1 Tips: remove b2 unedited, type Devanagari, "+": b2 comes back in the Hindi bank', /[\u0900-\u097F]/.test(hindiTip[hindiTip.length - 4]) && /[\u0900-\u097F]/.test(hindiTip[hindiTip.length - 3]), hindiTip.slice(-4, -2).join(' / '));

// ── AC6: discard prompt
await open('Photo dump');
await add().click();
await pause(500);
await back();
check('AC6 adding a slide counts as an edit: leaving asks first', (await page.getByRole('dialog', { name: /Discard your changes\?|Couldn't save your draft/ }).count()) === 1 && (await page.locator('.editor.v2').count()) === 1);
await page.keyboard.press('Escape');
await pause(400);
// The editor is still on the slide that was just added.
await removeBtn().click();
await pause(400);
await back();
check('AC6 add then remove is back to "not edited": leaving does not ask', (await page.locator('.editor.v2').count()) === 0, `${await page.locator('.editor.v2').count()} editors`);

// ── AC3 + AC4: tips (counted copy, bank)
await open('Tips carousel');
await tab();
let v = await fieldValues();
check('AC3 tips cover says "3 carousel mistakes to stop making" at 3 tips', v[1] === '3 carousel mistakes to stop making', v[1]);
check('AC3 headings: Cover, Slide 2 · Tip, Slide 3 · Tip, Slide 4 · Tip, Last slide', (await groups()).join('|').toLowerCase() === 'cover|slide 2 · tip|slide 3 · tip|slide 4 · tip|last slide', (await groups()).join('|'));
await add().click();
await pause(600);
v = await fieldValues();
check('AC3 after "+", the unedited cover statement follows the count ("4 …")', v[1] === '4 carousel mistakes to stop making', v[1]);
check('AC4 the new tip has words from the bank (not empty)', v[v.length - 4].length > 3 && v[v.length - 3].length > 3, v.slice(-4, -2).join(' / '));
check('AC3 headings now include Slide 5 · Tip', (await groups()).join('|').toLowerCase().includes('slide 5 · tip'), (await groups()).join('|'));
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('3 big mistakes');
await pause(300);
check('AC3 an edited statement warns: "Your cover says 3; you have 4 tips."', (await page.getByText('Your cover says 3; you have 4 tips.').count()) === 1);
await shot('06-count-warning');
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('big mistakes');
await pause(300);
check('AC3 no number in the words, no warning', (await page.locator('.count-warn').count()) === 0);
// Hinglish: the example-words switch fills every box, new slides follow it
await page.getByRole('button', { name: /^Hinglish$/ }).click();
await pause(400);
v = await fieldValues();
check('AC4 Hinglish fills the cover with the count ("yeh 4 carousel galtiyan mat karna")', v[1] === 'yeh 4 carousel galtiyan mat karna', v[1]);
await add().click();
await pause(600);
v = await fieldValues();
check('AC4 a slide added on Hinglish gets Hinglish words', /[a-z]/.test(v[v.length - 4]) && !/carousel/.test(v[v.length - 4]) && v[1] === 'yeh 5 carousel galtiyan mat karna', `${v[1]} | ${v.slice(-4, -2).join(' / ')}`);

// ── S3 and the singular wording
await open('Photo dump');
await tab();
const askSub = page.locator('.fields .field input, .fields .field textarea').last();
await askSub.fill('comment a number, 1 to 8 :)');
await pause(300);
check('S3 "1 to 8" on an 8-photo post does not warn (the last number is compared, not the first)', (await page.locator('.count-warn').count()) === 0);
await askSub.fill('comment 1 to 5');
await pause(300);
check('S3 "1 to 5" on an 8-photo post warns "says 5; you have 8 photos"', (await page.getByText('Your last slide says 5; you have 8 photos.').count()) === 1);
await askSub.fill('comment 1 to ८');
await pause(300);
check('S3 a Devanagari 8 counts as 8 (no warning)', (await page.locator('.count-warn').count()) === 0);
await open('Tips carousel');
await tab();
await goChip(2);
await removeBtn().click();
await pause(300);
await goChip(2);
await removeBtn().click();
await pause(400);
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('3 big mistakes');
await pause(300);
check('Singular: "you have 1 tip." at one tip', (await page.getByText('Your cover says 3; you have 1 tip.').count()) === 1, await page.locator('.count-warn').allInnerTexts().then((a) => a.join('|')));

// ── a template whose pages hold no photos must not grow when the avatar is replaced
await open('Tips carousel');
await pick(1);
await pick(1);
check('Tips: picking an avatar twice does not add tip slides (5 slides)', (await chips()) === 5, `${await chips()} chips`);
check('Tips: the second pick replaces the avatar (still 1 of 1) and the first one is kept in "Not in your post" (1 spare)', (await count()).startsWith('1 of 1') && (await spareN()) === 1, await count());

// ── Hindi labels
await open('फ़ोटो डंप', 'hi');
check('Hindi: the "+" chip is labelled स्लाइड जोड़ें', (await add().getAttribute('aria-label')) === 'स्लाइड जोड़ें');
await goChip(2);
check('Hindi: the remove button says स्लाइड हटाएँ', (await removeBtn().getAttribute('aria-label')) === 'स्लाइड हटाएँ' && !(await isOff(removeBtn())));
for (let i = 0; i < 6; i++) if (!(await isOff(add()))) await add().click();
await pause(500);
await add().click({ force: true }); // the disabled "+" says why
await pause(300);
check('Hindi: the limit hint says 10 स्लाइड तक', (await page.getByText('10 स्लाइड तक').count()) === 1);
await tab();
check('Hindi: slide headings read "स्लाइड 2 · पेज"', (await groups()).some((g) => /स्लाइड 2 · पेज/.test(g)), (await groups()).join('|'));
await open('टिप्स कैरोसेल', 'hi');
await tab();
await add().click();
await pause(500);
await page.locator('.fields .field input, .fields .field textarea').nth(1).fill('3 गलतियाँ');
await pause(300);
check('Hindi: the count warning is in Hindi', (await page.getByText('आपके कवर पर 3 लिखा है; आपके पास 4 टिप्स हैं।').count()) === 1, await page.locator('.count-warn').allInnerTexts().then((a) => a.join('|')));
await shot('07-hindi');

check('0 console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
