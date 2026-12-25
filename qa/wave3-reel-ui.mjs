#!/usr/bin/env node
/*
 * "Twelve frames, one year" in the real app on a phone: Home (both sides, English and Hindi), the editor, the Words tool (groups, the
 * Hinglish switch), the Reel's length and transition controls, and phone-real shots (390x844 and 360x800 at 2x, dark scheme).
 * Needs a built site (npm run build && npx vite preview --port 4173; the dev server has a React StrictMode photo bug that stops cards from opening):
 *
 *   URL=http://localhost:4173 node qa/wave3-reel-ui.mjs OUTDIR
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/wave3-reel-ui.mjs OUTDIR');
mkdirSync(out, { recursive: true });
const url = process.env.URL || 'http://localhost:4173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const errors = [];
const NAME = { en: 'Twelve frames, one year', hi: 'बारह तस्वीरें, एक रील' };
for (const vp of [{ w: 390, h: 844 }, { w: 360, h: 800 }]) {
  for (const lang of ['en', 'hi']) {
    const tag = `${vp.w}-${lang}`;
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
    const pause = (ms = 500) => page.waitForTimeout(ms);
    await page.goto(url);
    await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.guide.skip', '1')), lang);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await pause(1200);
    // Home: Personal. The card leads (or sits next to the carousel card when that is merged), has the New chip and says "Reel · 13 photos".
    const names = await page.locator('.grid .card .card-name').allInnerTexts();
    check(`${tag} Home Personal: lists ${NAME[lang]}`, names.includes(NAME[lang]), names.slice(0, 3).join(' | '));
    const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + NAME[lang] + '$') }) }).first();
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    check(`${tag} Home: the card carries a New chip and the Reel line with 13 photos`, /13/.test(text) && (lang === 'hi' ? /रील/.test(text) : /Reel/.test(text)) && (lang === 'hi' ? /नया/.test(text) : /New/i.test(text)), text);
    await page.screenshot({ path: `${out}/home-personal-${tag}.png` });
    await page.locator('.split button').nth(1).click();
    await pause(700);
    const cre = await page.locator('.grid .card .card-name').allInnerTexts();
    check(`${tag} Home Creator: lists ${NAME[lang]}`, cre.includes(NAME[lang]), cre.slice(0, 3).join(' | '));
    await page.screenshot({ path: `${out}/home-creator-${tag}.png` });
    await page.locator('.split button').nth(0).click();
    await pause(500);
    // The editor.
    await card.click();
    await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
    await pause(1500);
    await page.screenshot({ path: `${out}/editor-${tag}.png` });
    // Words tool.
    // A Reel's tool bar: Photos, Music, Look, Words, Colour, Type.
    const WORDS = 4;
    await page.locator(`.v2-bar .v2-tool:nth-child(${WORDS})`).click();
    await pause(700);
    const heads = (await page.locator('.fgroup').allInnerTexts()).map((x) => x.trim());
    check(`${tag} Words: 4 group headings (Cover, Month captions, Last frame)`, heads.length === 3, heads.join(' | '));
    const vals = await page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.value));
    check(`${tag} Words: 19 fields (year, 2 cover, 12 months, 4 last frame)`, vals.length === 19, String(vals.length));
    await page.screenshot({ path: `${out}/words-${tag}.png` });
    if (lang === 'en') {
      const seg = page.locator('.copyset .seg');
      await seg.locator('button', { hasText: 'Hinglish' }).click();
      await pause(600);
      const hv = await page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.value));
      check(`${tag} Hinglish: the example words fill every box`, hv[1].startsWith('Saal bhar ka hisaab') && hv[3] === 'Dheere shuru, garam rahe.', hv.slice(0, 4).join(' | '));
      await page.screenshot({ path: `${out}/words-hinglish-${tag}.png` });
      await seg.locator('button', { hasText: 'English' }).click();
      await pause(400);
    }
    // The Reel controls: length and transition.
    const tools = await page.locator('.v2-bar .v2-tool').allInnerTexts();
    console.log(`  ${tag} tools: ${tools.map((x) => x.trim()).join(' | ')}`);
    for (let i = 1; i <= tools.length; i++) {
      if (i === WORDS) continue;
      await page.locator(`.v2-bar .v2-tool:nth-child(${i})`).click();
      await pause(700);
      await page.screenshot({ path: `${out}/tool${i}-${tag}.png` });
    }
    await ctx.close();
  }
}
check('0 console errors', errors.length === 0, [...new Set(errors)].join('; '));
await browser.close();
console.log(bad ? `${bad} FAILED` : 'all checks passed');
process.exit(bad ? 1 : 0);
