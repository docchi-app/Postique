#!/usr/bin/env node
/*
 * Phone-real screenshots for the UI polish pass (dark, 390x844 and 412x915 at 2x): the notifications soft-ask, and every editor tool at the half and full
 * detent (a story with photos, the same with the sample photos showing, a carousel).
 *   node qa/polish-shots.mjs OUT [WEB_URL] [APP_URL]
 * WEB_URL = website build served (default http://localhost:4173), APP_URL = app build (`build:native`, default http://localhost:4174, for the soft-ask).
 */
import fs from 'node:fs';
import { launch } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { launchApp, appHome } from './notify-mock.mjs';

const OUT = process.argv[2] || 'qa-shots/polish';
const WEB = process.argv[3] || 'http://localhost:4173';
const APP = process.argv[4] || 'http://localhost:4174';
fs.mkdirSync(OUT, { recursive: true });
const DEVICES = [
  [390, 844],
  [412, 915],
];
const TOOLS = ['photos', 'words', 'look', 'colour', 'type'];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });

async function openTpl(page, name) {
  const c = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + U.esc(name) + '$') }) }).first();
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1300);
}

for (const [w, h] of DEVICES) {
  const dev = `${w}x${h}`;
  if (want('ask')) {
    const L = await launchApp({ w, h, dpr: 2, enabled: false, canPrompt: true });
    // launch() takes w/h from launchApp opts only via drafts-lib; resize to be sure
    await L.page.setViewportSize({ width: w, height: h });
    await appHome(L.page, APP);
    await openTpl(L.page, 'Trip');
    await U.addPhotosFrom(L.page, 3);
    await U.setWord(L.page, await U.firstWordKey(L.page), 'Weekend away');
    if (await L.page.locator('.v2-bar .v2-tool.on').count()) (await L.page.locator('.v2-bar .v2-tool.on').click(), await U.pause(L.page, 450));
    await L.page.locator('.v2-top .v2-back').click();
    await L.page.waitForSelector('.ns-sheet', { timeout: 12000 });
    await U.pause(L.page, 900);
    await shot(L.page, `${dev}-ask-sheet`);
    await L.close();
  }
  if (want('editor')) {
    for (const [label, tpl, photos] of [
      ['story', 'You & me', 2],
      ['story-sample', 'You & me', 0],
      ['carousel', 'Photo dump', 5],
    ]) {
      const L = await launch({ w, h, dpr: 2 });
      await U.goHome(L.page, WEB);
      await openTpl(L.page, tpl);
      if (photos) await U.addPhotosFrom(L.page, photos);
      for (const t of TOOLS) {
        await U.useTool(L.page, t);
        await U.pause(L.page, 700);
        await shot(L.page, `${dev}-${label}-${t}-half`);
        if (t !== 'colour') continue;
      }
      for (const t of TOOLS) {
        await U.useTool(L.page, t);
        if ((await U.detent(L.page)) !== 'full') await L.page.locator('.a-exp:not(.a-q)').last().click();
        await U.pause(L.page, 700);
        await shot(L.page, `${dev}-${label}-${t}-full`);
        await L.page.locator('.a-exp:not(.a-q)').last().click();
        await U.pause(L.page, 600);
      }
      await L.close();
    }
  }
}
console.log('shots in', OUT);
