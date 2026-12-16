#!/usr/bin/env node
/*
 * Owner screenshots for the R2 notifications (web layer), through the real UI of the APP build in desktop Chromium, with the fake Android shell of
 * qa/notify-mock.mjs in place of the phone. Frame: a Pixel-class phone, 390x844 CSS px, deviceScaleFactor 2, touch, dark theme as the app ships.
 *
 *   PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native   # app build -> dist-native/
 *   npm run build                                    # website build -> dist/ (not used here; the notification screens exist in the app only)
 *   node qa/notify-shots.mjs [outDir]                # default qa-shots/draft-nudges; starts `vite preview` on 4174 itself when nothing answers
 *
 * 01 soft-ask sheet over Home (en, hi)       02 Settings > Notifications, both on (en, hi)    03 same, Android's permission off (en, hi)
* 04 Home with a "New" badge card centred    05 Settings main list with the Notifications row
 * Exit code 1 when a frame could not be made the way it is meant to look (a check says FAIL).
 */
// Same fixed zone as qa/notify-ui.mjs.
process.env.TZ = 'Asia/Kolkata';
import fs from 'node:fs';
import path from 'node:path';
import { makeChecker } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { appHome, launchApp, serve } from './notify-mock.mjs';

const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(root, process.argv[2] || 'qa-shots/draft-nudges');
fs.mkdirSync(out, { recursive: true });
const { st, check } = makeChecker();
const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => undefined } : await serve('dist-native', 4174);
const isVT = (e) => /Transition was skipped|Blocked call to navigator.vibrate/.test(e);

const phoneApp = async (lang, opts) => {
  const L = await launchApp({ dpr: 2, lang, ...opts });
  L.page.setDefaultTimeout(15000);
  return L;
};

/** Fonts in, every canvas on screen drawn (not blank), no toast showing, nothing moving for a moment. */
async function settleFrame(page) {
  await page.evaluate(() => document.fonts.ready);
  // Each card holds two canvases (the live one and a spare); a card counts as drawn when one of them is not a flat colour.
  await page.waitForFunction(
    () => {
      const vh = innerHeight;
      const drawn = (c) => {
        try {
          const t = document.createElement('canvas');
          t.width = t.height = 12;
          const x = t.getContext('2d');
          x.drawImage(c, 0, 0, 12, 12);
          const d = x.getImageData(0, 0, 12, 12).data;
          for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 12) return true;
        } catch {
          // unreadable: not drawn
        }
        return false;
      };
      const frames = [...document.querySelectorAll('.card-frame')].filter((f) => {
        const r = f.getBoundingClientRect();
        return r.width > 8 && r.bottom > 0 && r.top < vh && f.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      });
      return frames.every((f) => [...f.querySelectorAll('canvas')].some(drawn));
    },
    null,
    { timeout: 12000 },
  );
  // Toasts are div[role=status] (qa/drafts-ui.mjs toasts()): none may be showing in a frame.
  await page.waitForFunction(() => ![...document.querySelectorAll('div[role=status]')].some((e) => (e.classList.contains('undo-toast') ? e.classList.contains('show') : e.style.position === 'fixed' && e.style.opacity === '1')), null, { timeout: 10000 });
  await page.waitForTimeout(450);
}
const shot = async (page, name) => {
  await settleFrame(page);
  const file = path.join(out, name + '.png');
  await page.screenshot({ path: file });
  const kb = Math.round(fs.statSync(file).size / 1024);
  console.log(`shot ${name}.png  ${kb} KB`);
  if (kb > 400) console.log(`note ${name}.png is ${kb} KB (over the ~400 KB wish: a full-screen grid of photo cards)`);
};

/** First draft made through the real UI (card by template id, so it works in any language): open, add photos, change a word, Back. */
async function makeFirstDraft(page, tid = 'w1-trip') {
  const c = page.locator(`.grid .card[data-tid="${tid}"]`);
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
  await U.addPhotosFrom(page, 3);
  await U.setWord(page, await U.firstWordKey(page), 'Weekend away');
  if (await page.locator('.v2-bar .v2-tool.on').count()) {
    await page.locator('.v2-bar .v2-tool.on').click();
    await U.pause(page, 450);
  }
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card', { timeout: 8000 });
}
/** The gear on Home -> Settings (main list). */
async function openSettings(page) {
  await page.locator('.gb').click();
  await page.waitForSelector('.settings');
  await page.waitForTimeout(450);
}
/** Settings main -> Notifications page (the row after Drafts; found by position so it works in Hindi). */
async function openNotifications(page) {
  await page.locator('.settings .setlist > .setrow').nth(1).click();
  await page.waitForSelector('.st-body button[role=switch]');
  await page.waitForTimeout(400);
}
const switchesOf = (page) => page.locator('.st-body button[role=switch]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-checked') === 'true'));
const noErrors = (L, name) => {
  const rest = L.errors.filter((e) => !isVT(e));
  check(`${name}: 0 page errors`, rest.length === 0, rest.join(' | ').slice(0, 300));
};

for (const lang of ['en', 'hi']) {
  const sfx = lang === 'hi' ? '-hi' : '';

  /* 01 + 02 + 05: a fresh app, the first draft, the soft-ask, "Turn on", Settings. */
  {
    const L = await phoneApp(lang, { enabled: false, canPrompt: true, answer: 'allow' });
    const { page } = L;
    await appHome(page, app.url);
    await makeFirstDraft(page);
    await page.waitForSelector('.ns-sheet', { timeout: 6000 });
    await page.waitForTimeout(500);
    check(`01${sfx} the soft-ask sheet is up over Home`, (await page.locator('.ns-sheet button').count()) === 2 && (await page.locator('.grid .card').count()) > 0);
    await shot(page, `01-soft-ask${sfx}`);

    await page.locator('.ns-sheet button').first().click(); // "Turn on" (the primary button comes first)
    await page.waitForFunction(() => !document.querySelector('.ns-sheet'));
    await page.waitForTimeout(500);
    await openSettings(page);
    // 05 (English): the main list, with the row's "2 of 2 on".
    if (lang === 'en') {
      const sub = await page.locator('.settings .setlist > .setrow').nth(1).innerText();
      check('05 the Notifications row says "2 of 2 on"', /2 of 2 on/.test(sub), sub.replace(/\n/g, ' | '));
      await shot(page, '05-settings-main-row');
    }
    await openNotifications(page);
    check(`02${sfx} both switches on, no blocked row`, JSON.stringify(await switchesOf(page)) === '[true,true]' && (await page.locator('.warnrow').count()) === 0, JSON.stringify(await switchesOf(page)));
    await shot(page, `02-settings-notifications-on${sfx}`);
    noErrors(L, `01/02${sfx}`);
    await L.close();
  }

  /* 03: Android's permission is off (refused twice: no prompt left), the app's switches had been on. */
  {
    const L = await phoneApp(lang, { enabled: false, canPrompt: false, answer: 'deny' });
    const { page } = L;
    await appHome(page, app.url);
    await page.evaluate(() => localStorage.setItem('pq.notify.prefs.v1', JSON.stringify({ draft: true, newDesigns: true, resetAt: 0 })));
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(800);
    await openSettings(page);
    await openNotifications(page);
    check(`03${sfx} the blocked row shows and the switches wait (off)`, (await page.locator('.warnrow').count()) === 1 && JSON.stringify(await switchesOf(page)) === '[false,false]', JSON.stringify(await switchesOf(page)));
    await shot(page, `03-settings-notifications-os-off${sfx}`);
    noErrors(L, `03${sfx}`);
    await L.close();
  }
}

/* 04: a template this phone has not seen: its card shows "New", centred on Home. */
{
  const L = await phoneApp('en', { enabled: true });
  const { page } = L;
  await appHome(page, app.url);
  const ids = await page.locator('.grid .card').evaluateAll((els) => els.map((e) => e.getAttribute('data-tid')));
  const staticNew = await page.locator('.grid .card:has(.card-new)').evaluateAll((els) => els.map((e) => e.getAttribute('data-tid')));
  const target = ids.filter((i) => !staticNew.includes(i))[Math.floor(ids.length / 2)];
  await page.evaluate((id) => localStorage.setItem('pq.seen.v1', JSON.stringify(JSON.parse(localStorage.getItem('pq.seen.v1')).filter((x) => x !== id))), target);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1200);
  const card = page.locator(`.grid .card[data-tid="${target}"]`);
  check('04 the unseen card shows the New badge before the tap', (await card.locator('.card-new').count()) === 1, target);
  // Park the card just below the screen so its canvas has drawn (the loader looks a little ahead) but it was never on screen for a second; the reveal then has to scroll.
  await card.evaluate((e) => window.scrollTo({ top: window.scrollY + e.getBoundingClientRect().top - innerHeight - 40 }));
  await page.waitForFunction((id) => {
    return [...document.querySelectorAll(`.grid .card[data-tid="${id}"] canvas`)].some((c) => {
      const t = document.createElement('canvas');
      t.width = t.height = 12;
      const x = t.getContext('2d');
      x.drawImage(c, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data;
      for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 12) return true;
      return false;
    });
  }, target, { timeout: 8000 });
  await page.evaluate(() => document.fonts.ready);
  // The badge goes after the card has been on screen for a second (src/notify/seen.ts: a 1000 ms timer). Frame-making is slower than that (fonts, canvases),
  // so for this one frame that timer is pushed far out; nothing else about the page changes.
  await page.evaluate(() => {
    const st = window.setTimeout.bind(window);
    window.setTimeout = (f, ms, ...a) => st(f, ms === 1000 ? 120000 : ms, ...a);
  });
  // A tap on the notification would mark the card seen at once (Home does, so its badge goes); the frame is of the other way in: the person scrolls to it.
  await card.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(150);
  const mid = () => card.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return Math.abs((r.top + r.bottom) / 2 - innerHeight / 2);
  });
  const d = await mid();
  check('04 the card is centred', d <= 24, `${Math.round(d)} px off centre`);
  await shot(page, '04-home-new-card-badge', {});
  check('04 the New badge was still on the card in the frame', (await card.locator('.card-new').count()) === 1);
  noErrors(L, '04');
  await L.close();
}

app?.stop();
console.log(`\n${st.bad ? 'FAIL' : 'ok'}: ${st.n - st.bad}/${st.n} checks passed; frames in ${path.relative(root, out)}`);
process.exit(st.bad ? 1 : 0);
