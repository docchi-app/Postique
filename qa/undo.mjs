#!/usr/bin/env node
/*
 * Undo and redo (basic editing 3b-2), about a minute, on the built app and a dev server (for the late photo check):
 *   npx vite build && npx vite preview --port 4173 ; npx vite --port 5199
 *   node qa/undo.mjs        (env URL, DEV)
 */
import './shell-on.mjs';
import { chromium, URL_, photos } from './drafts-lib.mjs';

const DEV = process.env.DEV || 'http://localhost:5199/';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
let bad = 0;
const check = (name, ok, extra = '') => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`));
const pause = (ms = 500) => page.waitForTimeout(ms);
/** The picture on screen and the number of the slide chips. */
const picture = () =>
  page.evaluate(() => {
    const c = [...document.querySelectorAll('.v2-prev canvas')].filter((x) => x.offsetWidth && !x.classList.contains('ghost'));
    let h = 0;
    for (const x of c) for (const ch of x.toDataURL()) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return `${h}/${document.querySelectorAll('.a-row .nums .pchip').length}`;
  });
/**
 * Waits until the picture rests: three looks in a row agree. On a slow or busy machine the filtered photos come a moment after the
 * words, so two looks can agree on a picture halfway. With `want`: until that picture is there and stays; if it never comes, the last one.
 */
const settled = async (want) => {
  let a = await picture();
  let same = 0;
  for (let i = 0; i < 40; i++) {
    if (want ? a === want && same >= 1 : same >= 2) return a;
    await pause(350);
    const b = await picture();
    same = a === b ? same + 1 : 0;
    a = b;
  }
  return a;
};
const undo = () => page.locator('.v2-top button[aria-label="Undo"]');
const redo = () => page.locator('.v2-top button[aria-label="Redo"]');
const tool = async (n) => {
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
  await pause(400);
};
const chip = (i) => page.locator('.a-row .nums .pchip').nth(i).click();
const field = () => page.locator('.fields textarea:visible, .fields input[type=text]:visible').first();

await page.goto(URL_);
await page.evaluate(() => (localStorage.setItem('postique.lang', 'en'), localStorage.setItem('postique.homeSide', 'personal')));
await page.reload();
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^Album pages$/ }) }).first().click();
await page.waitForSelector('.editor.v2 .a-sheet');
await pause(900);
check('nothing to undo or redo at the start', (await undo().isDisabled()) && (await redo().isDisabled()));
await page.locator('input[type=file][multiple]:not([data-start-photos])').setInputFiles(photos.slice(0, 5));
await pause(2500);

const words = (t) => async () => {
  await tool(2);
  await field().fill(t);
  await field().blur();
};
const colour = (i) => async () => {
  await tool(4);
  await page.locator('.swatch:visible').nth(i).click();
};
const filter = (i) => async () => {
  await tool(3);
  const tab = page.locator('.a-sheet [role=tab]', { hasText: /filter/i });
  if (await tab.count()) await tab.first().click();
  await page.locator('.a-sheet button.filter:visible').nth(i).click();
};
const pan = (dx, dy) => async () => {
  await tool(1);
  const thumb = page.locator('.a-sheet .h-thumb:not(.spare):visible').first();
  if (!/\bon\b|\bsel\b/.test((await thumb.getAttribute('class')) ?? '')) await thumb.click();
  await pause(600);
  const b = await page.locator('.v2-prev canvas >> visible=true').first().boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 6 });
  await page.mouse.up();
};
const add = () => page.locator('.a-row .pchip.add:not(.rm)').click();
const remove = async () => {
  await chip(1).then(() => pause(400));
  await page.locator('.a-row .pchip.add.rm').click();
};
const type = (i) => async () => {
  await tool(5);
  await page.locator('.a-sheet .a-scroll button.chip:visible, .a-sheet .a-scroll .pack:visible').nth(i).click();
};
const edits = [
  ['words', words('One two')], ['colour', colour(1)], ['filter', filter(1)], ['pan', pan(60, 0)], ['add', add],
  ['words', words('Three')], ['delete', remove], ['colour', colour(2)], ['filter', filter(2)], ['pan', pan(-50, 20)],
  ['type', type(1)], ['words', words('Four five')], ['delete', remove], ['add', add], ['colour', colour(3)],
  ['filter', filter(3)], ['type', type(2)], ['words', words('Six')], ['colour', colour(0)], ['filter', filter(4)],
];
// The picture is always looked at on slide 1 with Photos open, so it is the draft that is compared, not where the person stood:
// the "!" on a blurry photo is on the canvas under Photos only (Editor.tsx, `marks`).
const look = async (want) => {
  if (!(await page.locator('.v2-bar .v2-tool:nth-child(1).on').count())) await tool(1);
  await chip(0);
  return settled(want);
};
const seen = [await look()];
for (const [name, run] of edits) {
  await run();
  await pause(400);
  const now = await look();
  if (now === seen[seen.length - 1]) console.log(`     (${name} ${seen.length} did not change slide 1)`);
  seen.push(now);
}
/** Walks all the way one way, checking each picture. An edit that changes nothing on slide 1 still has to be a step. */
const walk = async (btn, want) => {
  const wrong = [];
  let n = 0;
  for (const w of want) {
    if (await btn().isDisabled()) break;
    await btn().click();
    n++;
    const got = await look(w);
    if (got !== w) wrong.push(n);
  }
  return { n, wrong };
};
// Adding the first photos is the first step; undo down to the state after it.
const back = await walk(undo, seen.slice(0, -1).reverse());
check('undo all: each picture as on the way', back.n === edits.length && !back.wrong.length, `${back.n} steps, wrong ${back.wrong}`);
const fwd = await walk(redo, seen.slice(1));
check('redo all: each picture as on the way', fwd.n === edits.length && !fwd.wrong.length && (await redo().isDisabled()), `${fwd.n} steps, wrong ${fwd.wrong}`);

// Quick taps on a slow phone: whatever is on screen in between, the picture it comes to rest on is the right one.
{
  const cpu = await page.context().newCDPSession(page);
  await cpu.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const wrong = [];
  let at = seen.length - 1;
  for (const [by, gap] of [[-20, 30], [20, 30], [-3, 80], [2, 0], [-7, 0], [8, 0]]) {
    at += by * (await page.evaluate(async ([name, n, gap]) => {
      let done = 0;
      for (let i = 0; i < n; i++) {
        const b = document.querySelector(`.v2-top button[aria-label="${name}"]`);
        if (b && !b.disabled) b.click(), done++;
        await new Promise((r) => setTimeout(r, gap));
      }
      return done / n;
    }, [by < 0 ? 'Undo' : 'Redo', Math.abs(by), gap]));
    if ((await look(seen[at])) !== seen[at]) wrong.push(`${by} to ${at}`);
  }
  check('quick undo and redo on a slow phone end on the right picture', at === seen.length - 1 && !wrong.length, `wrong ${wrong}`);
  await cpu.send('Emulation.setCPUThrottlingRate', { rate: 1 });
}

// Typing: one visit to a field is one step.
await tool(2);
const before = await field().inputValue();
await field().click();
await page.keyboard.press('End');
await page.keyboard.type(' typed here', { delay: 40 });
await field().blur();
await undo().click();
await pause();
check('typing is one step', (await field().inputValue()) === before);
check('redo is offered, a new edit clears it', !(await redo().isDisabled()));
await colour(2)();
await pause();
check('new edit clears redo', await redo().isDisabled());

// The draft saved after an undo holds the undone state.
await undo().click();
const undone = await look();
await pause(2500);
await page.reload();
await page.waitForSelector('.grid .card');
await page.locator('.dc-open, .dc').first().click();
await page.waitForSelector('.editor.v2 .a-sheet');
await pause(1500);
check('draft after undo', (await look(undone)) === undone);

// The message's own Undo button.
await remove();
await pause();
const offer = page.locator('.a-undo:visible, .v2-status button:visible').first();
const had = await chips();
await offer.click();
await pause();
check('message Undo puts the slide back', (await chips()) === had + 1);
function chips() {
  return page.locator('.a-row .nums .pchip').count();
}

// Carousel: words typed while picked photos load do not split the slides from their photos.
await page.evaluate(() => {
  const f = window.createImageBitmap;
  // Only the opening of a photo is slow: the checks that follow it use bitmaps too, and slowed down as well they took 30 s of the 40 below.
  window.createImageBitmap = async (...a) => (a[0] instanceof Blob && (await new Promise((r) => setTimeout(r, 2500))), f(...a));
});
await tool(1);
const n0 = await chips();
await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles([...photos, ...photos].slice(0, 12));
await pause(500);
await tool(2);
await field().fill('while loading');
await field().blur();
const still = await page.locator('.pg-btn.loading, .h-thumb.loading, .loading').count();
await offer.waitFor({ timeout: 40000 });
await pause(800);
const grown = await chips();
await offer.click();
await pause(800);
check('typed while loading: Undo takes out the slides and photos, words stay', grown > n0 && (await chips()) === n0 && (await field().inputValue()) === 'while loading', `${n0} to ${grown} to ${await chips()}, "${await field().inputValue()}", loading ${still}`);

// Creator: items per frame is an undo step like any other.
{
  const { openCreator } = await import('./b1/open.mjs');
  const c = await openCreator(browser, { w: 390, h: 844, job: process.env.JOB || 'cr-newin', fmt: 'status916', url: DEV });
  const p = c.page;
  await p.locator('.dc-open').first().tap();
  await p.waitForSelector('.editor.v2 .v2-bar');
  await p.waitForTimeout(1200);
  const per = () => p.locator('.cr-pn >> visible=true').evaluateAll((l) => l.findIndex((b) => b.classList.contains('on')) + 1);
  const btn = (n) => p.locator(`.v2-top button[aria-label="${n}"]`);
  const set = async (n) => (await p.locator('.cr-pn >> visible=true').nth(n - 1).click(), await p.waitForTimeout(700));
  await set(2);
  await set(3);
  const seen = [await per()];
  for (let i = 0; i < 2; i++) {
    if (await btn('Undo').isEnabled()) await btn('Undo').click();
    await p.waitForTimeout(700);
    seen.push(await per());
  }
  check('Creator: each change of items per frame is one undo step', seen.join() === '3,2,1' && (await btn('Redo').isEnabled()), seen.join());
  await c.ctx.close();
}

// A photo check that arrived after a step was recorded survives going back to it.
await page.goto(DEV);
const late = await page.evaluate(async () => {
  const { restore } = await import('/src/ui/history.ts');
  const src = new Blob(['x']);
  const old = { src, info: { state: 'pending' } };
  const now = { src, info: { state: 'done' } };
  const out = restore({ raw: [old], spare: [{ img: old }] }, { raw: [now], watermark: false });
  return out.raw[0].info === now.info && out.spare[0].img.info === now.info;
});
check('late photo check kept', late);
check('no page errors', !errors.length, errors.slice(0, 2).join(' | '));
await browser.close();
process.exit(bad ? 1 : 0);
