#!/usr/bin/env node
/*
 * The photo faults of the first-time-user check (features/first-time-fixes.md F1 to F3), with real touch.
 * URL=<server> node qa/first-photo.mjs pick|undo|full    W=360|412 (both without it); SHOTS=1 writes qa/shots/first-photo/
 */
import fs from 'node:fs';
import { launch, makeChecker, photos, URL_ } from './drafts-lib.mjs';

const part = process.argv[2] || 'pick';
const { st, check } = makeChecker();
const SIZES = [[360, 640], [412, 915]].filter(([w]) => !process.env.W || +process.env.W === w);

for (const [w, h] of SIZES) {
  const { page, errors, close } = await launch({ w, h, dpr: 2 });
  const cdp = await page.context().newCDPSession(page);
  const pause = (ms = 700) => page.waitForTimeout(ms);
  const t = (name, ok, extra) => check(`${w} ${part}: ${name}`, ok, extra);
  const shot = async (name) => {
    if (!process.env.SHOTS) return;
    fs.mkdirSync('qa/shots/first-photo', { recursive: true });
    await page.screenshot({ path: `qa/shots/first-photo/${name}-${w}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
  };
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const tap = async (x, y) => (await touch('touchStart', [[x, y]]), await pause(40), await touch('touchEnd', []), await pause());
  /** Fingers from where they are to where they go. */
  const drag = async (from, to) => {
    await touch('touchStart', from.slice(0, 1));
    if (from.length > 1) await touch('touchStart', from);
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', from.map(([x, y], j) => [x + ((to[j][0] - x) * i) / 6, y + ((to[j][1] - y) * i) / 6]));
      await pause(20);
    }
    await touch('touchEnd', []);
    await pause(900);
  };
  const box = () => page.locator('.preview .live').first().boundingBox();
  const chips = page.locator('.pchip[aria-pressed]:not(.tog)');
  const slide = () => chips.evaluateAll((l) => l.findIndex((b) => b.classList.contains('on')));
  const goSlide = async (i) => (await chips.nth(i).click(), await pause(900));
  const ringOn = () => page.evaluate(() => !!document.querySelector('.pick-ring path')?.getAttribute('d'));
  /** The middle of the photo on the slide in view. */
  let spot = 0.42;
  const mid = async () => {
    const b = await box();
    return [b.x + b.width / 2, b.y + b.height * spot];
  };
  /** A swipe that starts on the photo; true when the slide turned. */
  const turns = async () => {
    const [x, y] = await mid();
    const was = await slide();
    const d = was >= (await chips.count()) - 1 ? -1 : 1;
    await drag([[x + 70 * d, y]], [[x - 70 * d, y]]);
    return (await slide()) !== was;
  };
  /** What the photo shows, well inside its outline. */
  const look = async () => {
    const [x, y] = await mid();
    return (await page.screenshot({ clip: { x: x - 50, y: y - 50, width: 100, height: 100 } })).toString('base64');
  };
  /** Home's "Start with your photos". */
  const start = async (n) => {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.setInputFiles('input[data-start-photos]', photos.slice(0, n));
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(2500);
  };

  if (part === 'pick') {
    await start(8);
    await goSlide(1);
    /** Picks the photo on the slide in view. */
    const pick = async () => {
      // Designs put their photo at different heights.
      for (spot of [0.42, 0.3, 0.62, 0.75]) {
        await tap(...(await mid()));
        if (await ringOn()) return true;
      }
      return false;
    };
    t('AC1 a tapped photo is outlined', await pick());
    await shot('picked');
    const at = await slide();
    const [x, y] = await mid();
    const c0 = await look();
    await drag([[x, y]], [[x - 60, y - 30]]);
    const c1 = await look();
    t('AC4 a drag on the picked photo moves it, not the slide', c1 !== c0 && (await slide()) === at);
    await drag([[x - 20, y], [x + 20, y]], [[x - 60, y], [x + 60, y]]);
    const c2 = await look();
    t('AC4 a pinch zooms it', c2 !== c1);
    await tap(x, y);
    t('AC2 a second tap lets it go', !(await ringOn()));
    t('AC4 what was moved stays', (await look()) === c2);
    t('AC2 the next swipe turns the slide', await turns());

    const outside = async (name, how) => {
      await goSlide(1);
      await pick();
      await how();
      await pause();
      t(`AC2 ${name} lets it go`, !(await ringOn()));
      t(`AC2 swipe on the photo turns after ${name}`, await turns());
    };
    await outside('a tap round the slide', async () => {
      const s = await page.locator('.v2-stage').boundingBox();
      await tap(s.x + 3, s.y + 6);
    });
    await outside('a tap on the paper', async () => {
      const b = await box();
      await tap(b.x + 4, b.y + 4);
    });
    await outside('Back', () => page.goBack());
    t('AC2 Back stays in the editor', (await page.locator('.editor.v2').count()) === 1);

    await goSlide(1);
    await pick();
    await goSlide(2);
    await goSlide(1);
    t('AC3 turning the slide lets it go', !(await ringOn()) && (await turns()));
    await goSlide(1);
    t('AC3 a swipe on a photo that is not picked turns', await turns());

    /** The rule, again, after something else was done. */
    const holds = async (name) => {
      await goSlide(1);
      if (await ringOn()) await tap(...(await mid()));
      const on = await pick();
      await tap(...(await mid()));
      const off = !(await ringOn());
      const went = await turns();
      t(`AC5 ${name}`, on && off && went, `${on} ${off} ${went}`);
    };
    await goSlide(1);
    await pick();
    await page.locator('button.chip:visible', { hasText: 'Swap' }).first().click();
    await goSlide(2);
    await tap(...(await mid()));
    t('AC5 Swap still reaches a photo on another slide', (await page.getByRole('button', { name: /^Undo/ }).first().isEnabled()) && (await ringOn()));
    await holds('after Swap');
    await page.getByRole('button', { name: /^Undo/ }).first().click();
    await pause();
    await holds('after Undo');
    await page.getByRole('button', { name: /Another design/ }).first().click();
    await pause(1500);
    await holds('after Another design');
    await page.locator('.v2-back').click();
    await page.waitForSelector('.grid .card');
    await pause(1500);
    await page.goto(URL_);
    await page.locator('.dc').first().click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(1500);
    await holds('after leaving and coming back');
  }
  if (part === 'undo') {
    await start(5);
    const head = async () => (await page.locator('.editor.v2 header').first().innerText()).split('\n').filter((l) => l.length > 1)[0];
    const btn = (n) => page.getByRole('button', { name: n }).first();
    const field = () => page.locator('.editor.v2 .words textarea, .editor.v2 .words input[type=text]').first();
    const tool = async (i) => (await page.locator('.v2-bar .v2-tool').nth(i).click(), await pause(900));
    await tool(1);
    await field().fill('Our own words');
    await field().blur();
    await pause(900);
    await tool(0);
    const before = await head();
    await btn(/Another design/).click();
    await pause(7000);
    const after = await head();
    const undo = btn(/^Undo/);
    t('AC8 Another design after a word edit changes the design', after !== before, after.replace(/\n/g, ' '));
    t('AC8 Undo is on', await undo.isEnabled());
    if (await undo.isEnabled()) {
      await undo.click();
      await pause(1500);
      t('AC8 Undo brings the design before back', (await head()) === before);
      await tool(1);
      t('AC8 with the typed words', (await field().inputValue()) === 'Our own words');
      await tool(0);
      const redo = btn(/^Redo/);
      t('AC8 Redo is on', await redo.isEnabled());
      await redo.click();
      await pause(1500);
      t('AC8 Redo goes forward again', (await head()) === after);
    }
    await shot('undo');
  }
  t('no page errors', !errors.length, errors[0]?.slice(0, 120));
  await close();
}
console.log(`${st.n - st.bad}/${st.n} ok`);
process.exit(st.bad ? 1 : 0);
