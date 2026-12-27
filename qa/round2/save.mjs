#!/usr/bin/env node
/* Round 2 review: saving. URL=<dev server> node qa/round2/save.mjs same|cancel  "<card>" [photos] [filter]
   same: the hash of every saved file, twice, and the editor's picture after it (run on both versions and compare).
   cancel: Cancel at many moments, Save again at once; every error, and the last files against an untouched save. */
import '../shell-on.mjs';
import { addPhotos, launch, openCard } from '../drafts-lib.mjs';
import { installTranscodeStub } from '../slowstub.mjs';
const URL_ = process.env.URL || 'http://localhost:5430';
const [mode, cardArg = '0', nPhotos = '3', filter = ''] = process.argv.slice(2);
const card = /^\d+$/.test(cardArg) ? +cardArg : cardArg;
const L = await launch({ w: 360, h: 760, dpr: 1, init: () => {
  window.__rej = []; addEventListener('unhandledrejection', (e) => __rej.push(String(e.reason))); 
  window.__blobs = []; const mk = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { if (b instanceof Blob && !(b instanceof File) && /jpeg|video/.test(b.type)) __blobs.push(b); return mk(b); };
  window.__open = []; const ib = createImageBitmap.bind(window); window.createImageBitmap = async (...a) => { const b = await ib(...a); if (window.__spy) __open.push(b); return b; };
  const ce = document.createElement.bind(document); document.createElement = (t, o) => { const e = ce(t, o); if (window.__spy && t === 'canvas') __open.push(e); return e; };
} });
const { page, errors, close } = L;
const log = await installTranscodeStub(page);
await page.goto(URL_); await page.waitForSelector('.grid .card');
await openCard(page, card); await addPhotos(page, +nPhotos); await page.waitForTimeout(1500);
if (filter) { // on the first tool that shows it
  for (let i = 0; i < (await page.locator('.v2-bar .v2-tool').count()) && !(await page.locator('.editor button', { hasText: filter }).count()); i++) { await page.locator('.v2-bar .v2-tool').nth(i).click(); await page.waitForTimeout(500); }
  await page.evaluate((f) => { const b = [...document.querySelectorAll('.editor button')].find((b) => b.textContent.trim() === f); b?.click(); window.__f = !!b; }, filter); await page.waitForTimeout(800); console.log('filter set', await page.evaluate(() => window.__f)); }
const shot = () => page.evaluate(() => { const c = [...document.querySelectorAll('.editor canvas')].filter((c) => c.width > 200 && c.getBoundingClientRect().width > 80)[0]; if (!c) return 'none'; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 404) { s += d[i] + d[i + 1] + d[i + 2]; n++; } return `${c.width}x${c.height} mean ${(s / n / 3).toFixed(1)}`; });
const before = await shot();
const toSheet = async () => { await page.locator('.v2-top .v2-preview').click(); await page.waitForTimeout(700); if (!(await page.locator('.sheet').count())) await page.locator('.pv-actions button').last().click(); await page.locator('.sheet').waitFor(); await page.waitForTimeout(300); };
await toSheet();
const save = () => page.locator('.sheet-body .primary.wide').first().click();
const done = () => page.locator('.sheet .result').first().waitFor({ timeout: 45000 });
const files = () => page.evaluate(async () => { const l = [...new Set(__blobs.splice(0))]; const o = []; for (const b of l) { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', await b.arrayBuffer()))].slice(0, 5).map((x) => x.toString(16).padStart(2, '0')).join(''); let d = ''; if (/jpeg/.test(b.type)) { const i = await createImageBitmap(b); d = `${i.width}x${i.height}`; i.close(); } o.push(`${b.type.slice(6)} ${d} ${b.size > 0 ? h : 'EMPTY'}`); } return o; });
const slidesOnly = async () => { const v = page.locator('.sheet .kind.tick').nth(1); if ((await v.count()) && (await v.getAttribute('aria-checked')) === 'true') await v.click(); };
const again = async () => { await page.evaluate(() => [...document.querySelectorAll('.sheet button')].forEach((b) => 0)); await page.keyboard.press('Escape'); await page.goBack().catch(() => {}); await page.waitForTimeout(900); };
if (mode === 'same') {
  await slidesOnly();
  await page.evaluate(() => (__blobs.length = 0));
  for (let i = 0; i < 2; i++) { if (i) { await again(); if (!(await page.locator('.sheet').count())) await toSheet(); await slidesOnly(); await page.evaluate(() => (__blobs.length = 0)); } await save(); await done(); await page.waitForTimeout(700); console.log('save', i + 1, JSON.stringify((await files()).filter((x) => !/x(0|undefined)/.test(x)))); }
  await again(); await page.waitForTimeout(600);
  console.log('editor before', before, '| after', await shot());
} else {
  const cancelBtn = page.locator('.sheet .slow-path button');
  const out = [];
  await page.evaluate(() => (window.__spy = true));
  for (const ms of (process.env.AT || '0,60,150,300,500,800,1200,2000,3000').split(',').map(Number)) {
    await save();
    await cancelBtn.waitFor({ timeout: 5000 }).catch(() => {});
    if (!(await cancelBtn.count())) { out.push(`${ms}:no cancel button`); await done().catch(() => {}); break; }
    await page.waitForTimeout(ms);
    if (await page.locator('.sheet .result').count()) { out.push(`${ms}:finished first`); break; }
    const t = Date.now();
    await cancelBtn.click({ timeout: 2000 }).catch(() => out.push(`${ms}:cancel gone`));
    await page.locator('.sheet-body .primary.wide').first().waitFor({ timeout: 20000 });
    out.push(`${ms}:${Date.now() - t}ms${(await page.locator('.sheet-body .warn').count()) ? ' WARN ' + (await page.locator('.sheet-body .warn').first().innerText()) : ''}`);
  }
  console.log('cancels', out.join('  '));
  await page.evaluate(() => (__blobs.length = 0));
  if (!(await page.locator('.sheet .result').count())) await save(); // at once after the last cancel
  await done(); await page.waitForTimeout(800);
  console.log('then saved', JSON.stringify(await files()), 'text:', (await page.locator('.sheet .result').first().innerText()).replace(/\s+/g, ' ').slice(0, 80));
  await page.waitForTimeout(500);
  console.log('left open', await page.evaluate(() => ({ bitmaps: __open.filter((b) => b instanceof ImageBitmap && b.width).length, big: __open.filter((c) => c.tagName && !c.isConnected && c.width >= 600 && c.height >= 600).map((c) => `${c.width}x${c.height}`) })));
}
const rej = await page.evaluate(() => __rej);
console.log('errors', JSON.stringify([...new Set([...errors, ...rej])].slice(0, 4)).slice(0, 400));
await close(); process.exit(0);
