#!/usr/bin/env node
/* First-time user fixes C2: back closes one sheet at a time, short WhatsApp number, "Starts at" matches the box, still-post Music words, colour name, setup card.
 *   node qa/first-user-c2.mjs        (URL= a running server; SHOTS=dir for pictures; LANG_=hi; W=360 H=640) */
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5213);
const { browser, page: first } = await openPage();
await first.close();
const hi = process.env.LANG_ === 'hi';
const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
await ctx.addInitScript((l) => {
  localStorage.setItem('postique.dev.creator', '1');
  localStorage.setItem('postique.lang', l);
}, hi ? 'hi' : 'en');
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
let bad = 0;
const check = (ok, what) => (ok || bad++, console.log(ok ? 'ok  ' : 'FAIL', what));
const wait = (ms = 700) => page.waitForTimeout(ms);
const shot = async (n) => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `${n}-${hi ? 'hi' : 'en'}-${process.env.W || 390}.png`) });
const back = async () => (await page.evaluate(() => history.back()), await wait());
const n = (sel) => page.locator(sel).count();
const part = async (name, f) => {
  try {
    await f();
  } catch (e) {
    check(false, `${name}: ${String(e).split('\n').slice(0, 6).join(' | ')}`);
  }
};
const home = async () => (await page.goto(srv.url), await page.locator('.cr-tile, .card').first().waitFor());
const openShop = async () => {
  await home();
  await page.getByRole('button', { name: /^(Settings|सेटिंग)/ }).first().click();
  await page.locator('.settings .setrow').first().click();
  await page.locator('.cr-kit').waitFor();
  await wait();
};

await home();
await part('setup', async () => {
  await page.locator('.cr-tile-c').click();
  await wait();
  check((await n('.cr-kind.on')) === 0, 'setup card: nothing ticked at first');
  check((await n('.cr-card .cr-tag')) === 0, 'setup card: no second "Creator" label');
  await shot('setup');
  await page.locator('.cr-field input').fill('Asha Bakes');
  check((await n('.cr-kind.on')) === 1, 'setup card: a guessed kind is ticked');
  await page.locator('.cr-go').click();
  await page.locator('.cr-later').click();
  await wait();
});

await part('back', async () => {
  await openShop();
  await page.locator('.cr-fbtn').click();
  await wait();
  await back();
  check((await n('.sheet-wrap')) === 0 && (await n('.settings .cr-kit')) === 1, 'back: colour sheet closes, Your shop stays');
  await page.locator('.cr-lists').click();
  await back();
  check((await n('.cr-back')) === 0 && (await n('.cr-fbtn')) === 1, 'back: price lists close, Your shop stays');
  await page.locator('.del-all').click();
  await wait();
  await back();
  check((await n('.sheet-wrap, [role=alertdialog]')) === 0 && (await n('.settings .cr-kit')) === 1, 'back: delete dialog closes, Your shop stays');
  await back();
  check((await n('.settings .cr-kit')) === 0 && (await n('.settings')) === 1, 'back: then Settings');
  await page.locator('.about button.link').click();
  await wait();
  await back();
  check((await n('.sheet-wrap')) === 0 && (await n('.settings')) === 1, 'back: licences close, Settings stays');
  await back();
  check((await n('.settings')) === 0, 'back: then Home');
});

await part('number and colour', async () => {
  await openShop();
  const num = page.locator('input[type=tel]');
  await num.fill('98765');
  await num.blur();
  const hint = () => page.locator('input[type=tel] + small').innerText();
  check(/10-digit number|10 अंकों/.test(await hint()), `number: hint says "${await hint()}"`);
  await num.scrollIntoViewIfNeeded();
  await shot('number');
  await back();
  await openShop();
  check((await num.inputValue()) === '98765' && (await num.getAttribute('aria-invalid')) === 'true', 'number: still in the box after leaving, marked');
  await num.fill('9876543210');
  await num.blur();
  await openShop();
  check((await num.inputValue()) === '98765 43210' && (await num.getAttribute('aria-invalid')) === 'false', 'number: a full one is saved');
  await page.locator('.cr-fbtn').click();
  await page.locator('.cr-sw').nth(7).click();
  await page.locator('.cr-sheet .primary').click();
  await wait();
  const row = await page.locator('.cr-fbtn small').innerText();
  check(row === (hi ? 'नीला' : 'Blue'), `colour row: "${row}"`);
  await shot('colour');
});

/* an own song of 20 s: clicks at 120 bpm */
const wav = path.join(os.tmpdir(), 'c2-song-20s.wav');
{
  const sr = 22050;
  const len = sr * 20;
  const b = Buffer.alloc(44 + len * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + len * 2, 4);
  b.write('WAVEfmt ', 8);
  [16, 1 | (1 << 16), sr, sr * 2, 2 | (16 << 16)].forEach((v, i) => b.writeUInt32LE(v >>> 0, 16 + i * 4));
  b.write('data', 36);
  b.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const beat = t % 0.5;
    // louder from 10 s on, so the best part is late in the song
    b.writeInt16LE(Math.round(Math.sin(t * 2 * Math.PI * 180) * Math.exp(-beat * 30) * (t > 10 ? 30000 : 6000)), 44 + i * 2);
  }
  fs.writeFileSync(wav, b);
}
const open = async (job) => {
  await home();
  await page.locator('.card', { hasText: job }).first().click();
  await page.locator('.v2-bar').waitFor();
  await wait();
};
const music = async () => {
  await page.locator('.v2-bar .v2-tool', { hasText: /Music|म्यूज़िक|संगीत/ }).click();
  await wait();
};
/** Label seconds, and the latest start at which this length still ends inside a song of `len` seconds. */
const startCheck = async (what) => {
  const label = await page.locator('.mu-bar b:visible').first().innerText();
  const [, m, s] = /(\d+):(\d\d)/.exec(label);
  const secs = parseFloat((await page.locator('.mu-bar span:visible').first().innerText()).match(/[\d.]+/)[0]);
  const box = page.locator('[role=slider]:visible').first();
  const len = +(await box.getAttribute('aria-valuemax'));
  const at = +m * 60 + +s;
  check(at + secs <= len + secs * (len < 20 ? 1 : 0) + 0.6 && at + secs <= 20.6, `${what}: ${label} + ${secs} s within the song`);
};
await part('starts at', async () => {
  await open(/Product reel|प्रोडक्ट रील/);
  await music();
  await page.locator('.mu-add:visible, .mu-row .mu-btn:visible').first().click();
  await page.getByRole('tab', { name: /My songs|मेरे गाने/ }).click();
  await page.locator('input[type=file][accept*="audio"]').setInputFiles(wav);
  await wait(4000);
  await page.locator('button[aria-label*="c2-song-20s"]:visible').first().click();
  await page.locator('.ms-use:visible').first().click();
  await wait(1500);
  await page.locator('.mu-bar').first().waitFor();
  const split = page.locator('.a-sheet [role=radio]:visible, .a-sheet .ls-opt:visible, .a-sheet button:visible', { hasText: /^(Short|Long|छोटी|लंबी)/ });
  await split.nth(0).click();
  await wait();
  await startCheck('own song, Short');
  await split.nth(1).click();
  await wait();
  await startCheck('own song, Long');
  await shot('long');
});

await part('still post words', async () => {
  await open(/Customer love|ग्राहक/);
  await music();
  const text = await page.locator('.a-sheet').innerText();
  check(!/Reel|Story|0\.8|रील|स्टोरी/.test(text), 'still post: no Reel, Story or timer in the Music words');
  await shot('still');
});

check(!errors.length, 'no page errors ' + errors.slice(0, 3));
await browser.close();
await srv.close();
process.exit(bad ? 1 : 0);
