#!/usr/bin/env node
/*
 * The editor's Add music sheet end to end (music R1, W3b + W3a joint, AC-J2 / AC-J3 part): Flash-cut -> Music -> Add music -> My songs -> pick a file ->
 * "Finding the beat" -> ready -> Use -> the song is set in the editor -> Back closes the sheet and not the editor -> the row's menu -> Remove (the confirm
 * names the draft that uses it) -> the draft opens with the banner. English, 390 x 844.   node qa/music-add.mjs [OUT]   (fresh dev server; env URL)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { fixtures } from './fixtures/audio/make.mjs';
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos, makeChecker } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const dir = fixtures();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = await launch({ w: 390, h: 844, dpr: 2, lang: 'en', init: () => { try { localStorage.setItem('postique.dev.music', '1'); localStorage.setItem('postique.dev.reels', '1'); } catch { /* */ } } });
const { page } = L;
const shot = (n) => OUT && page.screenshot({ path: `${OUT}/add-${n}.png` });
await home(page);
await openCard(page, 'Flash-cut');
await addPhotos(page, 5);
await page.locator('.v2-tool').nth(1).tap();
await page.locator('.mu-add').tap();
await page.waitForSelector('.ms-sheet', { timeout: 5000 });
check('Add music opens the sheet over the editor', (await page.locator('.ms-sheet').count()) === 1);
await shot('sheet');
await page.evaluate(() => history.back());
await sleep(700);
check('Back closes the sheet and not the editor', (await page.locator('.ms-sheet').count()) === 0 && (await page.locator('.editor.v2').count()) === 1);
await page.locator('.mu-add').tap();
await page.waitForSelector('.ms-sheet');
await page.locator('.ms-seg [role=tab]').nth(1).tap();
await sleep(500);
await page.setInputFiles('.ms-sheet input[type=file]', `${dir}/click-128.mp3`);
await page.waitForSelector('.ms-sheet .ms-row, .ms-sheet [data-song]', { timeout: 10000 }).catch(() => {});
await sleep(1500);
const rowTxt = await page.locator('.ms-sheet .ms-list').innerText();
check('the My song row appears and is ready with its BPM', /click-128/.test(rowTxt) && /128|BPM/.test(rowTxt), rowTxt.replace(/\n/g, ' | ').slice(0, 160));
await shot('mine-row');
await page.locator('.ms-sheet .ms-hit[aria-label^=click-128]').first().tap();
await sleep(500);
await page.getByRole('button', { name: /^Use/ }).first().tap();
await sleep(1500);
check('Use closes the sheet and sets the song in the editor', (await page.locator('.ms-sheet').count()) === 0 && /click-128/.test(await page.locator('.mu-who b').innerText()));
check('the Reel is planned from the song (beats on the Short split)', /beats/.test(await page.locator('.rl-split button small').first().innerText()));
await sleep(2500);
// The Music tab's My songs list: the row's menu and Remove (the confirm names the draft that uses the song), then the draft opens with the banner.
await page.goto(process.env.URL);
await page.waitForSelector('.grid .card');
await sleep(800);
await page.locator('.tabbar button, nav button', { hasText: 'Music' }).first().tap();
await sleep(1000);
await page.locator('.ms-seg [role=tab]').nth(1).tap();
await sleep(800);
await page.locator('.ms-menu').first().tap();
await sleep(500);
await shot('menu');
await page.getByRole('menuitem', { name: /Remove/ }).tap();
await sleep(600);
const dlg = await page.locator('[role=alertdialog], [role=dialog]').last().innerText().catch(() => '');
check('Remove asks first and says a draft uses the song', /Remove this song/.test(dlg) && /Used in 1 draft/.test(dlg), dlg.replace(/\n/g, ' | '));
await shot('confirm');
await page.getByRole('button', { name: /^Remove$/ }).last().tap();
await sleep(800);
check('the row is gone after Remove', !/click-128/.test(await page.locator('.ms-list').innerText()));
await page.locator('.tabbar button, nav button', { hasText: 'Templates' }).first().tap();
await sleep(800);
await page.locator('.draft-row, .drow, [data-draft]').first().click();
await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
await sleep(1500);
if (!(await page.locator('.mu').count())) await page.locator('.v2-tool').nth(1).tap();
await sleep(800);
const ban = await page.locator('.mu-banner').innerText().catch(() => '');
check('the draft opens with the "isn\'t on this phone any more" banner and the fixed grid', /isn't on this phone any more/.test(ban) && /fixed/.test(await page.locator('.rl-split button small').first().innerText()), ban);
await shot('banner');
check('0 console errors', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
await L.close();
if (st.bad) { console.log(`\n${st.bad} FAILED of ${st.n}`); process.exit(1); }
console.log(`\nPASS music-add (${st.n} checks)`);
