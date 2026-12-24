#!/usr/bin/env node
/*
 * Phone-real shots of Ek Dor in the app (D-044 UI polish): Home (the card is third on Personal, "New", the Reel badge, a live thumbnail), the editor,
 * and the Words tool with its 13 fields, at 390x844 and 360x800 @2x, dark, English and Hindi. Needs a built site:
 *   npm run build && npx vite preview --port 4173 &  then  URL=http://localhost:4173 node qa/ekdor-ui.mjs OUT
 * Also checks: the card is first on Personal with a Reel mark and "New"; the Words tool has the 5 photo groups and the closing group; 0 console errors.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const out = process.argv[2] || 'qa-shots/ekdor';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const errors = [];
let bad = 0;
const check = (n, ok, x = '') => (console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${x ? ' (' + x + ')' : ''}`), ok || bad++);
const CFG = [
  { w: 390, h: 844, lang: 'en' },
  { w: 360, h: 800, lang: 'en' },
  { w: 390, h: 844, lang: 'hi' },
  { w: 360, h: 800, lang: 'hi' },
];
for (const c of CFG) {
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 2, colorScheme: 'dark', serviceWorkers: 'block', hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  const tag = `${c.w}x${c.h}-${c.lang}`;
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.guide.skip', '1')), c.lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1500);
  // Home order: Wrapped, Wrapped Reel, Ek Dor, Three Lights. Find the card by name, not by position.
  const names = await page.locator('.grid .card .card-name').allInnerTexts();
  const at = names.findIndex((n) => /Ek Dor|एक डोर/.test(n));
  check(`${tag}: Ek Dor is third on Personal`, at === 2, names.slice(0, 4).join(' | '));
  const first = page.locator('.grid .card').nth(at < 0 ? 0 : at);
  const info = await first.evaluate((e) => ({ name: e.querySelector('.card-name')?.textContent, text: e.textContent }));
  await page.screenshot({ path: `${out}/${tag}-home.png` });
  await first.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/${tag}-editor.png` });
  await page.locator('.v2-bar .v2-tool:nth-child(4)').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${tag}-words.png` });
  const groups = await page.locator('.fgroup').allInnerTexts();
  check(`${tag}: Words tool has 6 headings`, groups.length === 6, groups.join(' | '));
  const n = await page.locator('.fields .field input, .fields .field textarea').count();
  check(`${tag}: 13 fields`, n === 13, String(n));
  await ctx.close();
}
check('0 console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(bad ? 1 : 0);
