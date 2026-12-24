#!/usr/bin/env node
/*
 * The wave-1 templates in the real app (Home and the editor), against a built site
 * (npm run build && npx vite preview --port 4173, URL=http://localhost:4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 *   - Home: Personal | Creator with the counts, the remembered side (and Home still opens when storage is blocked), real counts on the
 *     cards ("5 slides", "1 or 3 slides", "Story · 4 photos"), the New chip on wave-1 cards, Hindi strings
 *   - Scrapbook, Before / after and the Festive card are ONE card each; "1 slide / 3 slides" are look chips, the 1-slide look is the default
 *   - Festive occasions are look chips (not the colour): the default is the next upcoming occasion by date (Lohri until 13 Jan, Sankranti
 *     14 Jan, Republic Day until 26 Jan, General after; from 1 Dec it is Lohri), the words and the swatch follow a chosen occasion only
 *     while they are still the previous occasion's defaults, typed words and a picked swatch stay, Example words and Reset follow the occasion
 *
 *   node qa/wave1-editor.mjs      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import { seed } from './drafts-lib.mjs';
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
const errors = [];
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};

/** A fresh page on Home with the clock at `time` (an ISO date), the language set, and optionally storage that throws. */
async function open({ time = '2026-12-15T10:00:00', lang = 'en', blocked = false } = {}) {
  // The phone's own time zone is far from India's on purpose: the default occasion goes by the date in India.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', timezoneId: 'America/Los_Angeles' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  await page.clock.install({ time: new Date(time) });
  await page.addInitScript(
    ([l, blocked]) => {
      localStorage.setItem('postique.lang', l);
      localStorage.setItem('postique.guide.skip', '1');
      if (blocked) {
        // Home's own key throws, as private browsing or a full quota would make it (the rest of the app keeps working).
        const get = Storage.prototype.getItem;
        const set = Storage.prototype.setItem;
        Storage.prototype.getItem = function (k) {
          if (k === 'postique.homeSide') throw new Error('blocked');
          return get.call(this, k);
        };
        Storage.prototype.setItem = function (k, v) {
          if (k === 'postique.homeSide') throw new Error('blocked');
          return set.call(this, k, v);
        };
      }
    },
    [lang, blocked],
  );
  await page.goto(url);
  await page.waitForSelector('.grid .card');
  await page.clock.resume();
  return { ctx, page };
}
const names = (page) => page.locator('.grid .card .card-name').allInnerTexts();
async function card(page, name) {
  await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(500);
}
// Editor v2: the old tabs are tools in the bar (Photos, Words, Look, Colour, Type). Layout lives in Look: at the half detent its Layout | Filter chips switch.
const tool = async (page, n) => {
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
};
const tab = async (page, re) => {
  const src = String(re);
  if (/layout|लेआउट/.test(src)) {
    await tool(page, 3);
    const t = page.locator('.a-sheet [role=tab]').filter({ hasText: /layout|लेआउट/i });
    if ((await t.count()) && (await t.first().getAttribute('aria-selected')) !== 'true') await t.first().click();
  } else if (/colour/.test(src)) await tool(page, 4);
  else await tool(page, 2); // /^text$/i is the Words tool
  await page.waitForTimeout(300);
};
const headCount = (page) => page.locator('.v2-top .v2-sub b').innerText();
const values = (page) => page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.value));
const chipNames = (page) => page.locator('.layouts .layout .layout-name').allInnerTexts();
const onChip = async (page) => (await page.locator('.layouts .layout.on .layout-name').innerText()).replace(/\s+/g, ' ');
const swatchOn = (page) => page.locator('.swatches .swatch.on').evaluate((e) => getComputedStyle(e).getPropertyValue('--c') || e.style.background || e.getAttribute('style'));
const pagerCount = (page) => page.locator('.a-row .nums .pchip').count();

// ── Home
{
  const { ctx, page } = await open();
  const list = await names(page);
  check('Home: Personal has 41 cards, 2026 in twelve frames first, no category chips', list.length === 41 && list[0] === '2026 in twelve frames' && (await page.locator('.chips').count()) === 0, list.slice(0, 4).join(' | '));
  check('Home: the control shows Personal 41 | Creator 14 (Reels on; 37 | 12 without)', (await page.locator('.split button').allInnerTexts()).map((x) => x.replace(/\s+/g, '')).join('|') === 'Personal41|Creator14');
  const cards = await page.locator('.grid .card').evaluateAll((els) =>
    Object.fromEntries(els.map((e) => [e.querySelector('.card-name').textContent, { badge: e.querySelector('.card-badge')?.textContent ?? '', sub: e.querySelector('.card-sub').textContent, isNew: !!e.querySelector('.card-new') }])),
  );
  check('Home: real counts', cards['Birthday'].sub === '5 photos' && cards['Birthday'].badge.includes('4 slides'), JSON.stringify(cards['Birthday']));
  check('Home: the Festive card is one card, "1 or 3 slides"; no retired card is listed', !list.some((n) => ['Trip', 'Besties', 'Month recap', 'Year wrapped', 'Photo dump', 'Photo dump grid'].includes(n)) && cards['Festive card'].badge.includes('1 or 3 slides') && list.filter((n) => /scrapbook|festive/i.test(n)).length === 2, list.filter((n) => /scrapbook|festive/i.test(n)).join(' | '));
  check('Home: stories say "Story · N photos"', cards['Photo dump story'].sub === 'Story · 3–4 photos' && cards['Flash-cut Reel'].sub === 'Reel · 5 photos', cards['Photo dump story'].sub);
  check('Home: wave-1 cards carry a New chip, older ones do not', cards['Birthday'].isNew && cards['Festive card'].isNew && !cards['Photo dump story'].isNew);
  await page.locator('.split button', { hasText: 'Creator' }).click();
  await page.waitForTimeout(600);
  const cre = await names(page);
  check('Home: Creator has 14 cards; Festive card is on both sides, Before / after is Creator only', cre.length === 14 && cre.includes('Festive card') && !cre.includes('Year wrapped') && cre.includes('Before / after') && !list.includes('Before / after'), cre.join(' | '));
  await page.reload();
  await page.waitForSelector('.grid .card');
  check('Home: the side is remembered across a reload', (await page.locator('.split button.on').innerText()).startsWith('Creator'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ blocked: true });
  check('Home: with storage blocked it still opens, on Personal', (await page.locator('.split button.on').innerText()).startsWith('Personal') && (await page.locator('.grid .card').count()) === 23);
  await page.locator('.split button', { hasText: 'Creator' }).click();
  await page.waitForTimeout(500);
  check('Home: with storage blocked the tabs still switch', (await page.locator('.split button.on').innerText()).startsWith('Creator'));
  await ctx.close();
}
{
  const { ctx, page } = await open({ lang: 'hi' });
  const l = await names(page);
  const sub = await page.locator('.grid .card', { hasText: 'स्क्रैपबुक' }).locator('.card-sub').innerText();
  const badge = await page.locator('.grid .card', { hasText: 'स्क्रैपबुक' }).locator('.card-badge').innerText();
  check('Hindi Home: names, control, counts and New chip are in Hindi', l[0] === 'बारह तस्वीरें, एक साल' && l.includes('त्योहार कार्ड') && sub === '3 या 7 फ़ोटो' && /1 या 3 स्लाइड/.test(badge) && (await page.locator('.card-new').first().innerText()) === 'नया' && (await page.locator('.split button').allInnerTexts()).join('|').includes('पर्सनल'), `${l[0]} | ${sub} | ${badge}`);
  await ctx.close();
}

// ── Legacy keepers open with the D-029 copy the Home cards show (no sample names, an empty handle)
for (const [name, side, want] of [
  ['You & me', 'Personal', (v) => v.includes('you') && v.includes('me') && !v.some((x) => /riya|anu/i.test(x))],
  ['Trip ticket', 'Personal', (v) => v.includes('YOU + 3')],
  ['Solo cover', 'Personal', (v) => v.includes('main character, no notes')],
  ['Birthday wish', 'Personal', (v) => v.includes('Happy birthday to me')],
  ['Product drop story', 'Creator', (v) => v.every((x) => !/studio\.kaya/.test(x))],
  ['Product carousel', 'Creator', (v) => v.every((x) => !/studio\.kaya/.test(x))],
]) {
  const { ctx, page } = await open();
  if (side === 'Creator') {
    await page.locator('.split button', { hasText: 'Creator' }).click();
    await page.waitForTimeout(500);
  }
  await card(page, name);
  await tab(page, /^text$/i);
  const v = await values(page);
  check(`${name}: opens with the D-029 copy`, want(v), v.join(' | '));
  await ctx.close();
}

// ── Scrapbook: a new one has 1 slide and nothing to choose; a draft saved with the 3-slide look keeps both chips
{
  const { ctx, page } = await open();
  await card(page, 'Scrapbook page');
  check('Scrapbook, new: 1 slide, "of 3 photos"', (await pagerCount(page)) === 1 && /of 3 photo/.test(await headCount(page)), await headCount(page));
  await tool(page, 3);
  await page.waitForTimeout(400);
  check('Scrapbook, new: Look has no Layout tab and no look chips', (await page.locator('.a-sheet [role=tab]').filter({ hasText: /layout/i }).count()) === 0 && (await page.locator('.layouts .layout').count()) === 0);
  await ctx.close();
}
{
  const { ctx, page } = await open();
  await seed(page, [{ id: 'old-sb3', tplId: 'w1-scrapbook', updatedAgo: 0, json: JSON.stringify({ v: 1, tpl: 'w1-scrapbook', raw: [], filter: 'original', strength: 70, watermark: true, grid: { layout: 'sb-3' } }) }]);
  await page.reload();
  await page.locator('.dr .dc:not(.broken) .dc-open').first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1200);
  check('Scrapbook, old draft: opens on its 3 slides and 7 photo spots', (await pagerCount(page)) === 3 && /of 7 photo/.test(await headCount(page)), `${await pagerCount(page)} / ${await headCount(page)}`);
  await tab(page, /layout/i);
  check('Scrapbook, old draft: two look chips "1 slide" and "3 slides", the 3-slide look on', (await chipNames(page)).join('|') === '1 slide|3 slides' && (await onChip(page)) === '3 slides', (await chipNames(page)).join('|'));
  await page.locator('.layouts .layout', { hasText: '1 slide' }).click();
  await page.waitForTimeout(600);
  check('Scrapbook, old draft: the 1-slide look makes 1 slide', (await pagerCount(page)) === 1 && /of 3 photo/.test(await headCount(page)), await headCount(page));
  await page.locator('.layouts .layout', { hasText: '3 slides' }).click();
  await page.waitForTimeout(600);
  check('Scrapbook, old draft: and back, 3 slides (pager) and 7 photo spots', (await pagerCount(page)) === 3 && /of 7 photo/.test(await headCount(page)), `${await pagerCount(page)} / ${await headCount(page)}`);
  check('Scrapbook: no spacing / corners / background toggles', !/spacing|border|corners|background/i.test((await page.locator('.seg-row').allInnerTexts()).join(' ')));
  await ctx.close();
}

// ── Festive: occasions
for (const [time, want] of [
  ['2026-12-15T10:00:00Z', 'Lohri'],
  ['2026-11-30T18:00:00Z', 'General'], // 23:30 on 30 Nov in India
  ['2026-11-30T18:31:00Z', 'Lohri'], // 00:01 on 1 Dec in India
  ['2027-01-13T18:00:00Z', 'Lohri'], // 23:30 on 13 Jan
  ['2027-01-13T18:31:00Z', 'Sankranti'], // 00:01 on 14 Jan
  ['2027-01-15T18:00:00Z', 'Sankranti'], // 23:30 on 15 Jan (Makar Sankranti 2027)
  ['2027-01-15T18:31:00Z', 'Republic Day'], // 00:01 on 16 Jan
  ['2027-01-26T18:00:00Z', 'Republic Day'], // 23:30 on 26 Jan
  ['2027-01-26T18:31:00Z', 'General'], // 00:01 on 27 Jan
  ['2027-03-22T08:00:00Z', 'General'],
]) {
  const { ctx, page } = await open({ time });
  await card(page, 'Festive card');
  await tab(page, /layout/i);
  const on = await onChip(page);
  check(`Festive on ${time.slice(0, 10)}: opens on ${want} (1 slide)`, on === want, on);
  await ctx.close();
}
{
  const { ctx, page } = await open({ time: '2026-12-15T10:00:00' });
  await card(page, 'Festive card');
  await tab(page, /layout/i);
  const chips = await chipNames(page);
  check('Festive: 8 look chips, the 1-slide occasions then the 3-slide ones', chips.length === 8 && chips.slice(0, 4).every((c) => !/slides?/.test(c)) && chips.slice(4).every((c) => /3\s*slides/.test(c)), chips.map((c) => c.replace(/\s+/g, ' ')).join(' | '));
  check('Festive: no flag, emblem or chakra words anywhere in the chips', !chips.some((c) => /flag|emblem|chakra/i.test(c)));
  await tab(page, /^text$/i);
  let v = await values(page);
  check('Festive: starts with the Lohri words (date default)', v[0] === 'happy lohri' && v[2] === '13 January', v.join(' | '));
  const s0 = await page.locator('.swatches .swatch.on').count();
  await tab(page, /colour/i);
  const lohriSwatch = await page.locator('.swatches .swatch').evaluateAll((els) => els.map((e) => e.className.includes('on')));
  check('Festive: the swatch on is the first (Lohri\'s gold)', lohriSwatch[0] === true && lohriSwatch.filter(Boolean).length === 1, JSON.stringify(lohriSwatch));
  // Choose Sankranti: untouched words and swatch follow.
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Sankranti$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: choosing Sankranti changes the untouched words', v[0] === 'happy sankranti' && v[1] === 'may your kite never get cut' && v[2] === 'Makar Sankranti', v.join(' | '));
  await tab(page, /colour/i);
  const sank = await page.locator('.swatches .swatch').evaluateAll((els) => els.map((e) => e.className.includes('on')));
  check('Festive: ...and moves the swatch to Sankranti\'s (white)', sank[1] === true && sank.filter(Boolean).length === 1, JSON.stringify(sank));
  // Pick a swatch of my own, then another occasion: the swatch stays.
  await page.locator('.swatches .swatch').nth(3).click();
  await page.waitForTimeout(300);
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Republic Day$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /colour/i);
  const mine = await page.locator('.swatches .swatch').evaluateAll((els) => els.map((e) => e.className.includes('on')));
  check('Festive: a picked swatch stays when the occasion changes', mine[3] === true && mine.filter(Boolean).length === 1, JSON.stringify(mine));
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: the words followed to Republic Day', v[0] === 'happy republic day' && v[1] === 'jai hind, from our family to yours' && v[2] === '26 January', v.join(' | '));
  // Type a handle first (an optional field), then change the occasion: the words still follow.
  await tab(page, /^text$/i);
  await page.locator('.fields .field input, .fields .field textarea').nth(3).fill('myhandle');
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Sankranti$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: typing a handle does not stop the words following the occasion', v[3] === 'myhandle' && v[0] === 'happy sankranti' && v[2] === 'Makar Sankranti', v.join(' | '));
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Republic Day$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /^text$/i);
  await page.locator('.fields .field input, .fields .field textarea').nth(3).fill('');
  // Type a word, change the occasion: typed words stay (every field).
  await page.locator('.fields .field input, .fields .field textarea').nth(0).fill('my own greeting');
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^General$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: a typed word stays when the occasion changes, the untouched fields still follow', v[0] === 'my own greeting' && v[2] === '22 March' && v[1] === 'colour first, questions later', v.join(' | '));
  const seg = page.locator('.copyset .seg');
  check('Festive: the Example words switch shows My words on', (await seg.locator('button.on').innerText()) === 'My words', (await seg.locator('button').allInnerTexts()).join('|'));
  // Reset text: back to the current occasion's English.
  await page.locator('.fields .link', { hasText: /reset/i }).click();
  await page.waitForTimeout(300);
  v = await values(page);
  check('Festive: Reset text goes to the current occasion\'s English words', v[0] === 'happy holi from us' && (await seg.locator('button.on').innerText()) === 'English', v.join(' | '));
  // Example words: Hinglish of this occasion; change the occasion while on Hinglish: the new occasion's Hinglish.
  await seg.locator('button', { hasText: 'Hinglish' }).click();
  await page.waitForTimeout(300);
  v = await values(page);
  check('Festive: Hinglish gives this occasion\'s Hinglish', v[0] === 'happy holi' && v[1] === 'rang laga, tension bhaga', v.join(' | '));
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Sankranti$/ }).click();
  await page.waitForTimeout(500);
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: changing the occasion on Hinglish follows to its Hinglish', v[1] === 'patang kati, mood nahi' && v[2] === 'Makar Sankranti' && (await seg.locator('button.on').innerText()) === 'Hinglish', v.join(' | '));
  // 3 slides: the same occasion in 3 slides keeps the words.
  await tab(page, /layout/i);
  await page.locator('.layouts .layout', { hasText: /^Sankranti\s*·\s*3\s*slides$/ }).click();
  await page.waitForTimeout(600);
  check('Festive: Sankranti · 3 slides makes 3 slides and 3 photo spots', (await pagerCount(page)) === 3 && /of 3 photo/.test(await headCount(page)), `${await pagerCount(page)} / ${await headCount(page)}`);
  await tab(page, /^text$/i);
  v = await values(page);
  check('Festive: ...and keeps the Hinglish words', v[1] === 'patang kati, mood nahi', v.join(' | '));
  void s0;
  await ctx.close();
}
// ── polish-1 AC7 (N2): "My words" after an occasion switch brings back only what was typed; the rest is the current occasion's
for (const order of ['occasion first', 'English first']) {
  const { ctx, page } = await open({ time: '2026-12-15T10:00:00' });
  await card(page, 'Festive card');
  await tab(page, /^text$/i);
  const seg = page.locator('.copyset .seg');
  const typed = 'my own greeting';
  await page.locator('.fields .field input, .fields .field textarea').nth(0).fill(typed);
  const switchOccasion = async (name) => {
    await tab(page, /layout/i);
    await page.locator('.layouts .layout', { hasText: new RegExp('^' + name + '$') }).click();
    await page.waitForTimeout(500);
    await tab(page, /^text$/i);
  };
  const english = async () => {
    await seg.locator('button', { hasText: 'English' }).click();
    await page.waitForTimeout(300);
  };
  if (order === 'occasion first') {
    await switchOccasion('Republic Day');
    await english();
  } else {
    await english();
    await switchOccasion('Republic Day');
  }
  let v = await values(page);
  const republic = v.slice();
  check(`N2 (${order}): English on Republic Day shows its defaults, not the typed word`, v[0] !== typed && /republic/i.test(v.join(' ')), v.join(' | '));
  await seg.locator('button', { hasText: 'My words' }).click();
  await page.waitForTimeout(300);
  v = await values(page);
  check(`N2 (${order}): My words = the typed greeting + the other fields' Republic Day defaults (no Lohri words)`, v[0] === typed && v.slice(1).every((x, i) => x === republic[i + 1]) && !/lohri|bonfire/i.test(v.join(' ')), v.join(' | '));
  await ctx.close();
}
{
  const { ctx, page } = await open({ lang: 'hi' });
  await page.locator('.split button').first().waitFor();
  await card(page, 'त्योहार कार्ड');
  await tab(page, /लेआउट/);
  const chips = await chipNames(page);
  check('Hindi: the festive look chips are in Hindi', chips.length === 8 && chips[4].includes('स्लाइड') && /लोहड़ी|संक्रांति|गणतंत्र|आम/.test(chips.join(' ')), chips.map((c) => c.replace(/\s+/g, ' ')).join(' | '));
  await ctx.close();
}

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
