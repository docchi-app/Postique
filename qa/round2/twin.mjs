#!/usr/bin/env node
/* Round 2 review: the copy "Another design" makes is open in a second tab while the first tab undoes and leaves.
   ALONE=1: no second tab. QUICK=1: one tab, the copy's card is tapped at once after leaving. FAST=1: the first tab leaves just as the second opens the copy. */
import '../shell-on.mjs';
import { launch, photos } from '../drafts-lib.mjs';
const URL_ = process.env.URL || 'http://localhost:5430';
const { page, close } = await launch({ w: 360, h: 760, dpr: 1 });
const drafts = (p) => p.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).map((r) => `${r.id.slice(-4)} ${Object.values(JSON.parse(r.json).text ?? {}).filter((x) => /own words|second tab/i.test(x)).join('/') || '-'}`));
const word = async (p, t) => { await p.locator('.v2-bar .v2-tool').nth(1).click(); await p.waitForTimeout(600); const f = p.locator('.editor.v2 .words textarea, .editor.v2 .words input[type=text]').first(); await f.fill(t); await f.blur(); await p.waitForTimeout(900); };
await page.goto(URL_); await page.waitForSelector('.grid .card');
await page.setInputFiles('input[data-start-photos]', photos.slice(0, 4));
await page.waitForSelector('.editor.v2 .a-sheet'); await page.waitForTimeout(2500);
await word(page, 'Our own words');
await page.locator('.v2-bar .v2-tool').nth(0).click(); await page.waitForTimeout(500);
await page.getByRole('button', { name: /Another design/ }).first().click(); await page.waitForTimeout(5000);
await page.getByRole('button', { name: /^Undo/ }).first().click(); await page.waitForTimeout(1500);
const l = await drafts(page); console.log('after Undo', l);
if (process.env.ALONE) { await page.locator('.v2-back').click(); await page.waitForTimeout(2500); console.log('left, no second tab', await drafts(page)); await close(); process.exit(0); }
if (process.env.QUICK) {
  // The same tab: leave, and tap the copy's card in the first frame that shows it.
  const id = await page.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).sort((a, b) => a.created - b.created).at(-1).id);
  await page.evaluate((id) => { const go = () => { const b = document.querySelector(`.home [data-draft="${id}"] .dc-open`); if (b) { window.__hit = 1; b.click(); } else requestAnimationFrame(go); }; go(); }, id);
  await page.locator('.v2-back').click(); await page.waitForTimeout(3500);
  console.log('tapped', await page.evaluate(() => window.__hit), 'editor', await page.locator('.editor').count(), await drafts(page));
  if (await page.locator('.editor').count()) { await word(page, 'Typed after own words'); await page.waitForTimeout(1200); console.log('typed', await drafts(page)); }
  await close(); process.exit(0);
}
const two = await page.context().newPage();
await two.goto(URL_); await two.waitForSelector('.home [data-draft]'); await two.waitForTimeout(500);
const ids = await two.locator('.home [data-draft]').evaluateAll((e) => e.map((x) => x.dataset.draft));
const open = await page.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).sort((a, b) => a.created - b.created).map((r) => r.id));
const copy = open.at(-1); // the copy is the record made last
await two.locator(`[data-draft="${copy}"] .dc-open`).click(); if (!process.env.FAST) { await two.waitForSelector('.editor.v2 .a-sheet'); await two.waitForTimeout(2000); }
console.log('second tab has open', copy.slice(-4), 'of', ids.map((x) => x.slice(-4)).join(' '));
await page.locator('.v2-back').click(); await page.waitForTimeout(2500);
console.log('first tab left', await drafts(page));
await two.waitForSelector('.editor.v2 .a-sheet', { timeout: 8000 }).catch(() => console.log('second tab: no editor')); await two.waitForTimeout(800);
await word(two, 'Typed in the second tab'); await two.waitForTimeout(1500);
console.log('second tab typed', await drafts(two), 'says:', (await two.locator('.toast, .undo-toast.show, [role=alert]').allInnerTexts()).join(' | ').slice(0, 120));
await two.locator('.v2-back').click(); await two.waitForTimeout(2000);
console.log('second tab left', await drafts(two), 'says:', (await two.locator('[role=dialog], .toast, .undo-toast.show').allInnerTexts()).join(' | ').replace(/\s+/g, ' ').slice(0, 120));
await close(); process.exit(0);
