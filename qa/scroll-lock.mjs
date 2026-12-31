#!/usr/bin/env node
/*
 * Scroll chaining and the page lock: with ANY sheet, dialog, menu or full-screen page open, a swipe inside it (and on its dimmed backdrop) must not scroll the page
 * behind it, and closing it must put the page back exactly where it was. Scrolling with the wheel (down, up, down, up, far past the
 * end of the inner scroller so the rest would chain to the page) on a Home page that is scrolled down 500 px.
 *
 *   npm run build && PQ_COMMIT_TIME=1 npm run build:native      # dist/ (website) and dist-native/ (app, for the soft-ask)
 *   node qa/scroll-lock.mjs                                     # starts `vite preview` on 4173 / 4174 itself when nothing answers (env WEB_URL / APP_URL to use your own)
 *   ONLY=settings,editor node qa/scroll-lock.mjs                # cases: settings drafts menu confirm credits editor preview export cap ask
 *
 * Exit code 1 when any check says FAIL.
 */
import { launch, makeChecker, seed } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { appHome, launchApp, serve } from './notify-mock.mjs';
import { anyway } from './anyway.mjs';

const { st, check } = makeChecker();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const W = process.env.WEB_URL ? { url: process.env.WEB_URL, stop: () => undefined } : await serve('dist', 4173);
const wantApp = !only.length || only.includes('ask');
const A = wantApp ? (process.env.APP_URL ? { url: process.env.APP_URL, stop: () => undefined } : await serve('dist-native', 4174)) : null;

/** Where the page is: while it is held (body fixed at top: -Npx) window.scrollY reads 0 and the page's own position is that N. */
const sy = (page) => page.evaluate(() => (document.body.style.position === 'fixed' ? Math.round(-parseFloat(document.body.style.top || '0')) : Math.round(window.scrollY)));
const bodyLock = (page) => page.evaluate(() => document.body.style.position);

/** Scrolling at (x,y), far enough to run past the end of whatever scrolls there, both ways. */
async function swipe(cdp, x, y, page) {
  const seen = [];
  // A mouse wheel chains exactly like a finger does (the rest of the scroll goes to the nearest scrollable ancestor, in the end the page); Chromium's
  // synthetic touch gestures do not scroll the page at all in this headless setup, so they could not show a leak.
  await page.mouse.move(x, y);
  for (const d of [1500, -1500, 1500, -1500]) {
    await page.mouse.wheel(0, d);
    await U.pause(page, 250);
    seen.push(await sy(page));
  }
  return seen;
}
/** The middle of the part of the element that is on screen. */
const centre = async (page, sel) => {
  const vp = page.viewportSize();
  const b = await page.locator(sel).first().boundingBox();
  const top = Math.max(b.y, 0);
  const bottom = Math.min(b.y + b.height, vp.height - 1);
  const left = Math.max(b.x, 0);
  const right = Math.min(b.x + b.width, vp.width - 1);
  return { x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2) };
};

/** Runs one overlay case: Home scrolled 500, open, swipe inside + on the backdrop, close, back at 500. */
async function run(name, page, cdp, { prep, open, inside, backdrop, close, atTop = false, expectHeld = true, inEditor = false }) {
  if (only.length && !only.includes(name)) return;
  const label = name.toUpperCase();
  const start = atTop ? 0 : 500;
  if (!inEditor) await page.evaluate((y) => window.scrollTo(0, y), start);
  await prep?.();
  await U.pause(page, 300);
  // In the editor the page behind (Home) is not drawn at all: it is held at 0 for the whole time.
  const before = inEditor ? 0 : await sy(page);
  await open();
  await U.pause(page, 700);
  const held = await bodyLock(page);
  if (expectHeld) check(`${label}: the page is held while it is open (body fixed)`, held === 'fixed', `position=${held}`);
  for (const [what, p] of [['inside', inside && (await inside())], ['backdrop', backdrop && (await backdrop())]]) {
    if (!p) continue;
    const seen = await swipe(cdp, p.x, p.y, page);
    check(`${label}: a swipe ${what} (wheel down, up, down, up) does not scroll the page (page at ${before}, after each swipe: ${seen.join(', ')})`, seen.every((v) => v === before));
  }
  await close();
  await U.pause(page, 600);
  const back = await sy(page);
  const lockNow = await bodyLock(page);
  check(
    inEditor ? `${label}: closed, the editor still holds the page (${back}) and nothing else does` : `${label}: closed, the page is back where it was (${before} -> ${back}) and no lock is left`,
    Math.abs(back - before) <= 1 && lockNow === (inEditor ? 'fixed' : ''),
    `page at ${back}, position=${lockNow}`,
  );
}

const seeds = (n) => Array.from({ length: n }, (_, k) => ({ tplId: 'w0-dump', updatedAgo: 10 + k * 40, bytes: 7 * 1048576 }));

/* ── Home overlays ─────────────────────────────────────────────────────────────── */
{
  const L = await launch({ w: 390, h: 844, dpr: 1 });
  const { page, ctx } = L;
  const cdp = await ctx.newCDPSession(page);
  await U.goHome(page, W.url);
  await seed(page, seeds(10));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 900);
  check('Home is tall enough to scroll', (await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) > 600);

  await run('settings', page, cdp, {
    open: () => page.locator('.gb').click(),
    inside: () => centre(page, '.settings'),
    close: async () => page.goBack(),
  });
  await run('drafts', page, cdp, {
    open: async () => {
      await page.locator('.gb').click();
      await U.pause(page, 500);
      await page.locator('.setrow').first().click();
    },
    inside: () => centre(page, '.settings'),
    close: async () => {
      // Back twice: Drafts -> Settings -> Home
      await page.goBack();
      await U.pause(page, 300);
      await page.goBack();
    },
  });
  await run('confirm', page, cdp, {
    open: async () => {
      await page.locator('.gb').click();
      await U.pause(page, 500);
      await page.locator('.setrow').first().click();
      await U.pause(page, 500);
      await page.locator('.del-all').click();
    },
    inside: () => centre(page, '.note'),
    backdrop: async () => ({ x: 20, y: 40 }),
    close: async () => {
      await page.locator('.note button').first().click(); // "Cancel"/no
      await U.pause(page, 300);
      await page.goBack();
      await U.pause(page, 300);
      await page.goBack();
    },
  });
  await run('menu', page, cdp, {
    open: async () => {
      await page.locator('.dc-m').first().scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator('.dc-m').first().click();
    },
    inside: () => centre(page, '.dc-menu'),
    backdrop: async () => ({ x: 190, y: 600 }),
    close: async () => page.keyboard.press('Escape'),
    atTop: true,
  });
  await run('credits', page, cdp, {
    prep: () => page.locator('button.link').first().scrollIntoViewIfNeeded(),
    open: () => page.locator('button.link').first().click(),
    inside: () => centre(page, '.sheet.credits .sheet-body'),
    backdrop: async () => ({ x: 190, y: 40 }),
    close: async () => page.locator('.sheet.credits .ghost').click(),
  });
  check('Home: 0 page errors', L.errors.filter((e) => !/Transition was skipped|vibrate/.test(e)).length === 0, L.errors.join(' | ').slice(0, 300));
  await L.close();
}

/* ── Editor overlays ───────────────────────────────────────────────────────────── */
{
  const L = await launch({ w: 390, h: 844, dpr: 1 });
  const { page, ctx } = L;
  const cdp = await ctx.newCDPSession(page);
  await U.goHome(page, W.url);
  await page.locator('.grid .card').nth(8).scrollIntoViewIfNeeded();
  await U.pause(page, 300);
  const homeY = await sy(page);
  const tapped = await page.locator('.grid .card').nth(8).getAttribute('data-tid');
  /** How far down the screen the tapped card is. */
  const cardY = () => page.locator(`.grid .card[data-tid="${tapped}"]`).first().evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const cardWas = await cardY();
  await page.locator('.grid .card').nth(8).click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
  await U.addPhotosFrom(page, 4);
  check('EDITOR: the page is held while the editor is open', (await bodyLock(page)) === 'fixed');
  await run('editor', page, cdp, {
    open: async () => {
      await U.useTool(page, 'words');
      await page.locator('.a-exp:not(.a-q)').last().click(); // full
    },
    inside: () => centre(page, '.a-sheet .a-scroll'),
    backdrop: () => centre(page, '.v2-stage'),
    close: async () => {
      await page.locator('.a-exp:not(.a-q)').last().click();
    },
    inEditor: true,
  });
  await run('preview', page, cdp, {
    inEditor: true,
    open: () => page.locator('.v2-preview').click(),
    inside: () => centre(page, '.pv'),
    close: async () => page.keyboard.press('Escape'),
  });
  await run('export', page, cdp, {
    inEditor: true,
    open: async () => {
      await page.locator('.v2-preview').click();
      await U.pause(page, 600);
      await page.locator('.pv button', { hasText: /Save to phone/ }).first().click();
      await anyway(page);
    },
    inside: () => centre(page, '.sheet .sheet-body'),
    backdrop: async () => ({ x: 190, y: 40 }),
    close: async () => {
      await page.locator('.sheet .ghost').first().click();
      await U.pause(page, 500);
      await page.keyboard.press('Escape');
    },
  });
  // Leaving the editor: the tapped card is where it was, and nothing is held any more. (Not the page's px: the first draft's row comes in above.)
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 900);
  const cardBack = await cardY();
  check(`EDITOR: Back to Home shows the tapped card where it was (${cardWas} -> ${cardBack} px down) and nothing is held`, homeY > 500 && Math.abs(cardBack - cardWas) <= 1 && (await bodyLock(page)) === '', `page at ${await sy(page)} (was ${homeY}), position=${await bodyLock(page)}`);
  check('EDITOR: 0 page errors', L.errors.filter((e) => !/Transition was skipped|vibrate/.test(e)).length === 0, L.errors.join(' | ').slice(0, 300));
  await L.close();
}

/* ── "Delete an unfinished draft?" (10 drafts, first edit of a new post) ───────── */
{
  const L = await launch({ w: 390, h: 844, dpr: 1 });
  const { page, ctx } = L;
  const cdp = await ctx.newCDPSession(page);
  await U.goHome(page, W.url);
  await seed(page, seeds(10));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await U.pause(page, 900);
  await run('cap', page, cdp, {
    inEditor: true,
    open: async () => {
      await page.locator('.grid .card').nth(8).click();
      await page.waitForSelector('.editor.v2 .a-sheet');
      await U.pause(page, 1200);
      await U.setWord(page, await U.firstWordKey(page), 'Scroll lock');
      await page.waitForSelector('.cap-list', { timeout: 8000 });
    },
    inside: () => centre(page, '.cap-list'),
    backdrop: async () => ({ x: 190, y: 40 }),
    close: () => page.locator('.note.cap .secondary').click(),
  });
  await L.close();
}

/* ── The soft-ask (app build with the fake Android shell) ──────────────────────── */
if (A) {
  const L = await launchApp({ dpr: 1, enabled: false, canPrompt: true });
  const { page, ctx } = L;
  const cdp = await ctx.newCDPSession(page);
  await appHome(page, A.url);
  await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^Birthday$/ }) }).first().click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
  await U.addPhotosFrom(page, 3);
  await U.setWord(page, await U.firstWordKey(page), 'Weekend away');
  if (await page.locator('.v2-bar .v2-tool.on').count()) (await page.locator('.v2-bar .v2-tool.on').click(), await U.pause(page, 450));
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card');
  await page.waitForSelector('.ns-sheet', { timeout: 12000 });
  check('ASK: the soft-ask shows no sample notification card', (await page.locator('.ns-prev').count()) === 0 && !/buffering/.test(await page.locator('.ns-sheet').innerText()));
  await page.evaluate(() => window.scrollTo(0, 0));
  await run('ask', page, cdp, {
    open: async () => undefined,
    inside: () => centre(page, '.ns-sheet'),
    backdrop: async () => ({ x: 190, y: 60 }),
    close: async () => page.locator('.ns-sheet button', { hasText: 'Not now' }).click(),
    atTop: true,
  });
  await L.close();
}
W.stop();
A?.stop();
console.log(`\n${st.n - st.bad} passed, ${st.bad} failed`);
process.exit(st.bad ? 1 : 0);
