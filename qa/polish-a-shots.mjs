#!/usr/bin/env node
/*
 * UI polish A2 shots: the editor sheet (Photos, Colour, Type; half + full) at 390x844 and 360x800 @2x, en + hi, cropped to the sheet, plus the lock-step probes.
 *   PQ_COMMIT_TIME=1 npm run build:native && node qa/polish-a-shots.mjs qa-shots/polish-a
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import * as U from './drafts-ui.mjs';
import { launchApp, serve } from './notify-mock.mjs';

const OUT = process.argv[2] || 'qa-shots/polish-a';
fs.mkdirSync(OUT, { recursive: true });
const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => {} } : await serve('dist-native', 4175);
const CFGS = { a: { w: 390, h: 844, lang: 'en' }, b: { w: 360, h: 800, lang: 'en' }, c: { w: 360, h: 800, lang: 'hi' } };
const pick = (process.env.CFG || 'a,b,c').split(',');
const TOOLS = (process.env.TOOLS || 'photos,colour,type').split(',');
for (const key of pick) {
  const cfg = CFGS[key];
  const L = await launchApp({ lang: cfg.lang, dpr: 2, enabled: false });
  const { page } = L;
  await page.setViewportSize({ width: cfg.w, height: cfg.h });
  await U.goHome(page, app.url);
  const c = page.locator('.grid .card').nth(2);
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1400);
  for (const t of TOOLS) {
    await U.useTool(page, t);
    for (const d of ['half', 'full']) {
      if ((await U.detent(page)) !== d) {
        await page.locator('.a-head .a-exp').last().click();
        await page.waitForTimeout(450);
      }
      const f = `${key}-${t}-${d}.png`;
      const box = await page.locator('.a-sheet').boundingBox();
      await page.screenshot({ path: path.join(OUT, f), clip: { x: 0, y: Math.max(0, box.y - 8), width: cfg.w, height: cfg.h - Math.max(0, box.y - 8) } });
      console.log('shot', f);
    }
    if ((await U.detent(page)) === 'full') {
      await page.locator('.a-head .a-exp').last().click();
      await page.waitForTimeout(300);
    }
  }
  await L.close();
}
app.stop();
