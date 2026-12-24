#!/usr/bin/env node
/*
 * QA for the R2 notifications, through the real UI of the APP build in desktop Chromium (390x844), with a fake Android shell (qa/notify-mock.mjs) in place
 * of the phone. What the PHONE does (alarms, the shade, real taps) is the emulator's job (android/ci/notify.sh); this checks what the web layer decides and shows.
 *
 *   npm run build                                   # website build  -> dist/        (section WEB)
 *   PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native  # app build      -> dist-native/ (every other section)
 *   node qa/notify-ui.mjs                           # starts `vite preview` on 4173 / 4174 itself when nothing answers there
 *   ONLY=ASK,TAP node qa/notify-ui.mjs              # sections: WEB BASE ASK ASKB SETTINGS LEAVE TAP NEW
 *   APP_URL=http://localhost:4174 WEB_URL=http://localhost:4173 to use servers you already run
 *
 *   WEB       the website build has no Notifications row, no soft-ask, and no notify code in dist/
 *   BASE      an old APK (native API 1, or no plugin) with this bundle: nothing about notifications, no errors
 *   ASK       fresh app: no sheet; after the first saved draft the sheet shows ~4.4 s after Home (after the toast); "Turn on" asks Android, both switches on, no second sheet; "Not now" path
 *   ASKB      Android refuses its prompt twice: never asked again, Settings shows the blocked row and "Open Android settings"
 *   SETTINGS  the two switches persist across a reload (pq.notify.prefs.v1)
 *   LEAVE     leaving the app plans: one schedule call, wording from src/notify/copy.ts, time in the 10:00-20:00 window; coming back cancels
 *   TAP       a tap on a notification routes: warm, inside another draft, missing/finished draft, cold start, unknown kinds
 *   NEW       "New designs": the seen list, the New chip, scroll-to-seen, tap reveal, the 'new' item
 *
 * Exit code 1 when any check says FAIL.
 */
// The fake clock and the expected times below are in one fixed time zone, so a run anywhere gives the same answer (Chromium inherits this).
import './shell-on.mjs';
process.env.TZ = 'Asia/Kolkata';
import fs from 'node:fs';
import path from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { launch, makeChecker, readDb, seed } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { appHome, calls, clearCalls, deliver, fireTap, launchApp, leaveApp, openNotifyPage, phone, retainTap, returnToApp, serve, setOs, switches } from './notify-mock.mjs';

const root = path.resolve(import.meta.dirname, '..');
const { st, check } = makeChecker();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const t0 = Date.now();
const HOUR = 3600000;

/* The real wording, from the real file (compiled on the fly, like qa/notify-plan.mjs does), so a copy change is followed, not copied. */
const tmp = mkdtempSync(path.join(tmpdir(), 'pq-copy-'));
await build({ entryPoints: [path.join(root, 'src/notify/copy.ts')], outdir: tmp, bundle: false, format: 'esm', outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const C = await import(pathToFileURL(path.join(tmp, 'copy.mjs')).href);
rmSync(tmp, { recursive: true, force: true });

// "Transition was skipped" (src/ui/motion.ts, known) and Chromium warning about vibrate() before any tap on a reloaded page (no phone here) are not errors.
const isVT = (e) => /Transition was skipped|Blocked call to navigator.vibrate/.test(e);
/** Page errors of a launched page; an unhandled "Transition was skipped" is reported as a note (it is in src/ui/motion.ts, intermittent, loses nothing). */
const noErr = (L, name) => {
  const rest = L.errors.filter((e) => !isVT(e));
  check(`${name}: 0 page errors`, rest.length === 0, rest.join(' | ').slice(0, 300));
  if (L.errors.length > rest.length) console.log(`note ${name}: ${L.errors.length - rest.length} unhandled "Transition was skipped" (src/ui/motion.ts, known)`);
};
const section = async (name, fn) => {
  if (only.length && !only.includes(name)) return;
  console.log(`\n── ${name} (${Math.round((Date.now() - t0) / 1000)} s)`);
  try {
    await fn();
  } catch (e) {
    check(`${name} ran to the end`, false, String(e?.stack || e).split('\n').slice(0, 3).join(' | '));
  }
};
const waitFor = async (fn, ms = 6000, every = 150) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      // not yet
    }
    await new Promise((r) => setTimeout(r, every));
  }
  return false;
};

const web = process.env.WEB_URL ? { url: process.env.WEB_URL, stop: () => undefined } : only.length && !only.includes('WEB') ? null : await serve('dist', 4173);
const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => undefined } : only.length && only.every((o) => o === 'WEB') ? null : await serve('dist-native', 4174);

/** A fresh app (nothing stored); console lines are collected in `logs`. */
async function freshApp(opts = {}) {
  const L = await launchApp(opts);
  L.logs = [];
  L.page.on('console', (m) => L.logs.push(m.text()));
  return L;
}
const prefsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pq.notify.prefs.v1') || 'null'));
const sheetUp = (page) => page.locator('.ns-sheet').count().then((n) => n > 0);
/** True when no sheet shows during `ms` (the sheet comes ~4.4 s after Home is up (after the 4 s toast), so 5.2 s is a fair wait). */
const noSheetFor = async (page, ms = 5200) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await sheetUp(page)) return false;
    await page.waitForTimeout(150);
  }
  return true;
};

/** A template card by its exact name. */
const openTpl = async (page, name) => {
  const c = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + U.esc(name) + '$') }) }).first();
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await U.pause(page, 1200);
};
/**
 * A draft made the way a person makes one: open a card, (add photos), change the first word, Back. Ends on Home after the "Saved as draft" toast.
 * Returns when Home is showing (ms since then are what the soft-ask timing is measured from).
 */
async function makeDraft(page, { tpl = 'Birthday', photos = 0, word = 'Notify QA' } = {}) {
  await openTpl(page, tpl);
  if (photos) await U.addPhotosFrom(page, photos);
  await U.setWord(page, await U.firstWordKey(page), word);
  if (await page.locator('.v2-bar .v2-tool.on').count()) {
    await page.locator('.v2-bar .v2-tool.on').click();
    await U.pause(page, 450);
  }
  await page.locator('.v2-top .v2-back').click();
  const toast = await U.waitToast(page, /^Saved as draft$/, 4000);
  await page.waitForSelector('.grid .card', { timeout: 8000 });
  return { toast, homeAt: Date.now() };
}
const draftCount = async (page) => (await readDb(page)).drafts.length;
/**
 * A further draft that must really be a new one, checked: without this, "no sheet" after it proves nothing. Use a template that has no draft yet,
 * because opening one that has continues that draft (tools closed, as it was left).
 */
const anotherDraft = async (page, label, tpl) => {
  const before = await draftCount(page);
  const { toast } = await makeDraft(page, { tpl });
  const after = await draftCount(page);
  check(`${label}: a new draft was saved`, toast && after === before + 1, `toast=${!!toast} drafts ${before} -> ${after}`);
};

/* ═════════════════════════════════════════════════════════════════ WEB: the website build has nothing */
await section('WEB', async () => {
  const L = await launch({});
  const { page } = L;
  await U.goHome(page, web.url);
  await page.locator('.gb').click();
  await page.waitForSelector('.settings');
  await U.pause(page, 500);
  const rows = await page.locator('.settings .setrow').evaluateAll((els) => els.map((e) => e.textContent.trim()));
  check('WEB Settings rows are Drafts and Language only (no Notifications row)', rows.length === 2 && !rows.some((r) => /notif/i.test(r)), JSON.stringify(rows));
  const text = await page.locator('body').innerText();
  check('WEB nothing about notifications in Settings or Home text', !/notif|nudge|reminder/i.test(text));
  await page.keyboard.press('Escape');
  await page.goto(web.url);
  await page.waitForSelector('.grid .card');
  await makeDraft(page, { photos: 1 });
  check('WEB a draft was saved (toast path ran)', (await draftCount(page)) === 1);
  check('WEB no soft-ask sheet after the first saved draft', await noSheetFor(page, 3000));
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => /notify|seen/.test(k)));
  check('WEB no notification keys in localStorage', keys.length === 0, keys.join(','));
  // AC10: the website bundle carries none of the notification code (the stand-in web.ts has no strings of its own).
  const dist = path.join(root, 'dist/assets');
  const js = fs.readdirSync(dist).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dist, f), 'utf8')).join('\n');
  const hits = ['pq.notify', 'pq.seen', 'NotifyPlugin', '"Notify"', 'cancelForDrafts', 'ackDelivered'].filter((n) => js.includes(n));
  check('WEB dist/ has none of the notify code (grep)', hits.length === 0, hits.join(','));
  noErr(L, 'WEB');
  await L.close();
});

/* ═════════════════════════════════════════════════════════════════ BASE: old APK / no plugin */
await section('BASE', async () => {
  for (const [label, opts] of [['native API 1', { nativeApi: 1 }], ['no Notify plugin', { notify: false }]]) {
    const L = await freshApp({ ...opts, enabled: true });
    const { page } = L;
    await appHome(page, app.url);
    const hasSettingsRow = await openNotifyPage(page);
    check(`BASE [${label}] Settings has no Notifications row`, !hasSettingsRow);
    await page.keyboard.press('Escape');
    await page.goto(app.url);
    await page.waitForSelector('.grid .card');
    await makeDraft(page);
    check(`BASE [${label}] no soft-ask after a saved draft`, await noSheetFor(page, 5200));
    await leaveApp(page);
    await page.waitForTimeout(500);
    check(`BASE [${label}] leaving the app calls nothing on Notify (but getInfo)`, (await calls(page)).every((c) => c.method === 'getInfo'), JSON.stringify((await calls(page)).map((c) => c.method)));
    // The list of seen templates is kept regardless (spec 3): the first run stores the baseline.
    check(`BASE [${label}] pq.seen.v1 baseline is still written`, (await page.evaluate(() => JSON.parse(localStorage.getItem('pq.seen.v1') || 'null')))?.length > 10);
    noErr(L, `BASE [${label}]`);
    await L.close();
  }
});

/* ═════════════════════════════════════════════════════════════════ ASK: the soft-ask */
await section('ASK', async () => {
  const L = await freshApp({ enabled: false, canPrompt: true, answer: 'allow' });
  const { page } = L;
  await appHome(page, app.url);
  check('ASK fresh profile: no soft-ask on Home', await noSheetFor(page, 5200));
  check('ASK ... and nothing asked of Android yet', (await calls(page, 'requestPermission')).length === 0);

  // The first draft, with a photo, made through the real UI.
  const { toast, homeAt } = await makeDraft(page, { tpl: 'Birthday', photos: 3, word: 'Weekend away' });
  check('ASK the draft saves with the "Saved as draft" toast and one record', toast && (await draftCount(page)) === 1);
  const shown = await waitFor(() => sheetUp(page), 8000, 50);
  const dt = Date.now() - homeAt;
  check('ASK the soft-ask sheet shows after Home is back, ~4.4 s later (after the toast has gone, not in the editor)', shown && dt >= 4000 && dt <= 7000 && (await U.toasts(page)).length === 0, `${dt} ms`);
  check('ASK ... it reads "Want a nudge now and then?" with Turn on / Not now', /Want a nudge now and then\?/.test(await page.locator('.ns-sheet').innerText()) && (await page.locator('.ns-sheet button', { hasText: 'Turn on' }).count()) === 1 && (await page.locator('.ns-sheet button', { hasText: 'Not now' }).count()) === 1);
  check('ASK ... Android was not asked before the person said yes', (await calls(page, 'requestPermission')).length === 0);

  await page.locator('.ns-sheet button', { hasText: 'Turn on' }).click();
  await page.waitForTimeout(700);
  check('ASK "Turn on" calls Notify.requestPermission once', (await calls(page, 'requestPermission')).length === 1);
  check('ASK ... the sheet closes', !(await sheetUp(page)));
  check('ASK ... both kinds are on (pq.notify.prefs.v1)', JSON.stringify(await prefsOf(page)) && (await prefsOf(page))?.draft === true && (await prefsOf(page))?.newDesigns === true);
  check('ASK ... Android now says enabled', (await phone(page)).os.enabled === true);
  await openNotifyPage(page);
  check('ASK Settings › Notifications shows both switches on', JSON.stringify(await switches(page)) === '[true,true]', JSON.stringify(await switches(page)));
  check('ASK ... and no blocked warning', (await page.locator('.warnrow').count()) === 0);
  await page.goto(app.url);
  await page.waitForSelector('.grid .card');
  check('ASK the sheet does not come back after a reload', await noSheetFor(page, 5200));
  await anotherDraft(page, 'ASK draft 2', 'Trip ticket');
  check('ASK ... nor after the 2nd saved draft', await noSheetFor(page, 5200));
  noErr(L, 'ASK');
  await L.close();

  // Android 12 and older: no prompt exists; the sheet only switches the app's own switches on.
  const O = await freshApp({ sdk: 32, enabled: true, canPrompt: false });
  await appHome(O.page, app.url);
  await makeDraft(O.page);
  check('ASK [Android 12] the sheet shows', await waitFor(() => sheetUp(O.page), 8000, 50));
  await O.page.locator('.ns-sheet button', { hasText: 'Turn on' }).click();
  await O.page.waitForTimeout(500);
  check('ASK [Android 12] "Turn on" switches both on without calling requestPermission', (await calls(O.page, 'requestPermission')).length === 0 && (await prefsOf(O.page))?.draft === true && (await prefsOf(O.page))?.newDesigns === true);
  await O.close();

  // "Not now": once more after the 3rd saved draft, then never.
  const N = await freshApp({ enabled: false, canPrompt: true, answer: 'allow' });
  const np = N.page;
  await appHome(np, app.url);
  await makeDraft(np);
  check('NOTNOW draft 1: the sheet shows', await waitFor(() => sheetUp(np), 8000, 50));
  await np.locator('.ns-sheet button', { hasText: 'Not now' }).click();
  await np.waitForTimeout(500);
  check('NOTNOW "Not now" closes the sheet and asks Android nothing', !(await sheetUp(np)) && (await calls(np, 'requestPermission')).length === 0);
  const pf = await prefsOf(np);
  check('NOTNOW ... both switches stay off', !pf?.draft && !pf?.newDesigns, JSON.stringify(pf));
  await anotherDraft(np, 'NOTNOW draft 2', 'Trip ticket');
  check('NOTNOW draft 2: no sheet', await noSheetFor(np, 5200));
  await makeDraft(np, { tpl: 'Festive card' });
  check('NOTNOW draft 3: the sheet shows again', await waitFor(() => sheetUp(np), 8000, 50));
  await np.locator('.ns-sheet button', { hasText: 'Not now' }).click();
  await np.waitForTimeout(500);
  await anotherDraft(np, 'NOTNOW draft 4', 'Album pages');
  check('NOTNOW draft 4: never again', await noSheetFor(np, 5200));
  await anotherDraft(np, 'NOTNOW draft 5', 'You & me');
  check('NOTNOW draft 5: never again', await noSheetFor(np, 5200));
  await np.goto(app.url);
  await np.waitForSelector('.grid .card');
  check('NOTNOW after a reload: never again', await noSheetFor(np, 5200));
  noErr(N, 'NOTNOW');
  await N.close();
});

/* ═════════════════════════════════════════════════════════════════ ASKB: Android refuses twice */
await section('ASKB', async () => {
  const L = await freshApp({ enabled: false, canPrompt: true, answer: 'deny' });
  const { page } = L;
  await appHome(page, app.url);
  await makeDraft(page);
  check('ASKB draft 1: the sheet shows', await waitFor(() => sheetUp(page), 8000, 50));
  await page.locator('.ns-sheet button', { hasText: 'Turn on' }).click();
  await page.waitForTimeout(700);
  let rq = await calls(page, 'requestPermission');
  check('ASKB Android\'s prompt was shown and refused once', rq.length === 1 && (await phone(page)).os.denied === 1);
  check('ASKB ... the switches stay off and the sheet closes', !(await sheetUp(page)) && !(await prefsOf(page))?.draft);
  await anotherDraft(page, 'ASKB draft 2', 'Trip ticket');
  check('ASKB draft 2: no sheet', await noSheetFor(page, 5200));
  await makeDraft(page, { tpl: 'Festive card' });
  check('ASKB draft 3: the sheet shows once more', await waitFor(() => sheetUp(page), 8000, 50));
  await page.locator('.ns-sheet button', { hasText: 'Turn on' }).click();
  await page.waitForTimeout(700);
  rq = await calls(page, 'requestPermission');
  check('ASKB Android refused a second time (2 prompts in all, none after)', rq.length === 2 && (await phone(page)).os.canPrompt === false, `prompts=${rq.length}`);
  await anotherDraft(page, 'ASKB draft 4', 'Album pages');
  check('ASKB draft 4: never asked again', await noSheetFor(page, 5200));
  await anotherDraft(page, 'ASKB draft 5', 'You & me');
  check('ASKB draft 5: never asked again', await noSheetFor(page, 5200));
  check('ASKB ... Android was not asked a third time', (await calls(page, 'requestPermission')).length === 2);

  await openNotifyPage(page);
  const warn = page.locator('.warnrow');
  check('ASKB Settings › Notifications shows the blocked warning row', (await warn.count()) === 1 && /off for Postique in Android settings/i.test(await warn.innerText()));
  const open = warn.locator('button', { hasText: 'Open Android settings' });
  check('ASKB ... with an "Open Android settings" button', (await open.count()) === 1);
  await open.click();
  await page.waitForTimeout(400);
  check('ASKB ... it calls Notify.openAppSettings', (await calls(page, 'openAppSettings')).length === 1 && (await phone(page)).settingsOpened === 1);
  // Flipping a switch while Android has them off sends the person to Android's settings (no prompt left to show).
  await page.locator('.st-body button[role=switch]').first().click();
  await page.waitForTimeout(500);
  check('ASKB ... a switch tapped while blocked opens Android settings, not another prompt', (await calls(page, 'openAppSettings')).length === 2 && (await calls(page, 'requestPermission')).length === 2);
  // Back from Android's settings with notifications now on: the warning goes.
  await setOs(page, { enabled: true });
  await leaveApp(page);
  await returnToApp(page);
  await page.waitForTimeout(700);
  check('ASKB coming back with Android\'s switch on: the warning row goes', (await page.locator('.warnrow').count()) === 0);
  noErr(L, 'ASKB');
  await L.close();
});

/* ═════════════════════════════════════════════════════════════════ SETTINGS: the switches persist */
await section('SETTINGS', async () => {
  const L = await freshApp({ enabled: true });
  const { page } = L;
  await appHome(page, app.url);
  check('SETTINGS the Notifications row is there (app build, plugin present)', await openNotifyPage(page));
  check('SETTINGS both switches start off', JSON.stringify(await switches(page)) === '[false,false]');
  const sw = (i) => page.locator('.st-body button[role=switch]').nth(i);
  await sw(0).click();
  await page.waitForTimeout(300);
  check('SETTINGS Draft reminders on, New designs still off', JSON.stringify(await switches(page)) === '[true,false]');
  check('SETTINGS ... no Android prompt when Android already allows them', (await calls(page, 'requestPermission')).length === 0);
  const stored = await prefsOf(page);
  check('SETTINGS ... pq.notify.prefs.v1 has draft:true, newDesigns:false', stored?.draft === true && stored?.newDesigns === false, JSON.stringify(stored));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openNotifyPage(page);
  check('SETTINGS after a reload: [on, off]', JSON.stringify(await switches(page)) === '[true,false]', JSON.stringify(await switches(page)));
  await sw(1).click();
  await sw(0).click();
  await page.waitForTimeout(300);
  check('SETTINGS flipped to [off, on]', JSON.stringify(await switches(page)) === '[false,true]');
  await page.reload();
  await page.waitForSelector('.grid .card');
  await openNotifyPage(page);
  check('SETTINGS after another reload: [off, on]', JSON.stringify(await switches(page)) === '[false,true]', JSON.stringify(await switches(page)));
  const p2 = await prefsOf(page);
  check('SETTINGS ... pq.notify.prefs.v1 agrees', p2?.draft === false && p2?.newDesigns === true, JSON.stringify(p2));
  // The main Settings page summarises them.
  await page.locator('.st-top button').first().click();
  await page.waitForTimeout(450);
  const sub = await page.locator('.settings .setrow', { hasText: 'Notifications' }).first().innerText();
  check('SETTINGS the main Settings row says "1 of 2 on"', /1 of 2 on/.test(sub), sub.replace(/\n/g, ' | '));
  noErr(L, 'SETTINGS');
  await L.close();

  // Android has them off, but can still ask: a switch turned on shows Android's prompt, and stays off when it is refused.
  for (const [answer, want] of [['allow', true], ['deny', false]]) {
    const P = await freshApp({ enabled: false, canPrompt: true, answer });
    await appHome(P.page, app.url);
    await openNotifyPage(P.page);
    check(`SETTINGS [Android off, prompt ${answer}] the blocked row shows`, (await P.page.locator('.warnrow').count()) === 1);
    await P.page.locator('.st-body button[role=switch]').nth(1).click();
    await P.page.waitForTimeout(700);
    const on = (await prefsOf(P.page))?.newDesigns === true;
    check(`SETTINGS [Android off, prompt ${answer}] a switch tapped calls requestPermission; it is ${want ? 'on' : 'still off'}`, (await calls(P.page, 'requestPermission')).length === 1 && on === want);
    await P.close();
  }
});

/* ═════════════════════════════════════════════════════════════════ LEAVE: what gets planned */
const prefsOn = { draft: true, newDesigns: true, resetAt: 0 };
/** An app with the given switches / Android state / seeded drafts, ready on Home. `at` fakes the clock (local time, Date). */
async function readyApp(o = {}) {
  const L = await freshApp({ enabled: o.enabled ?? true });
  const { page } = L;
  if (o.at) await L.ctx.clock.install({ time: o.at });
  await appHome(page, app.url);
  await page.evaluate(([p, unseen]) => {
    if (p) localStorage.setItem('pq.notify.prefs.v1', JSON.stringify(p));
    // "A template this phone has not seen yet", as after an update (the baseline was written on the first run above).
    const seen = JSON.parse(localStorage.getItem('pq.seen.v1') || '[]');
    localStorage.setItem('pq.seen.v1', JSON.stringify(seen.filter((x) => !(unseen || []).includes(x))));
  }, [o.prefs === undefined ? prefsOn : o.prefs, o.unseen]);
  if (o.drafts) await seed(page, o.drafts);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  await clearCalls(page);
  return L;
}
/** The first 19:00 (local) strictly after `ms`: where a draft nudge goes when its time is outside the window. */
const next19 = (ms) => {
  const d = new Date(ms);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19).getTime();
  return t > ms ? t : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 19).getTime();
};
const expectedDraftAt = (callAt) => {
  const t = callAt + 3 * HOUR;
  const h = new Date(t).getHours();
  return h >= 10 && h < 20 ? t : next19(t);
};
const scheduleCalls = (page) => calls(page, 'schedule');
const waitSchedule = (page, n = 1) => waitFor(async () => (await scheduleCalls(page)).length >= n, 4000, 100);
const draftsSeed = [{ id: 'lv1', tplId: 'w1-trip', have: 3, total: 8, updatedAgo: 5 }];

await section('LEAVE', async () => {
  // 1. Both switches on, a draft on disk: leaving plans one draft item with the real wording.
  let L = await readyApp({ at: new Date(2026, 11, 16, 12, 0, 0), drafts: draftsSeed });
  let page = L.page;
  await leaveApp(page);
  check('LEAVE hidden: Notify.schedule is called', await waitSchedule(page));
  await page.waitForTimeout(400);
  let sc = await scheduleCalls(page);
  check('LEAVE ... exactly once', sc.length === 1, `${sc.length} calls`);
  let items = sc[0]?.options.items ?? [];
  check('LEAVE ... one item, a draft nudge for that draft', items.length === 1 && items[0].kind === 'draft' && items[0].draftId === 'lv1', JSON.stringify(items.map((i) => [i.kind, i.draftId])));
  const it = items[0] ?? {};
  const want = C.draftCopy('Trip', 5, 8, C.rotationOf('lv1'));
  check('LEAVE ... title and body are the wording of copy.ts (Trip, 5 of 8 photos left)', it.title === want.title && it.body === want.body, `${it.title} / ${it.body}`);
  check("LEAVE ... lock-screen version is 'Your draft is still buffering 👀' / 'Tap to pick it back up.'", it.publicTitle === 'Your draft is still buffering 👀' && it.publicBody === 'Tap to pick it back up.', `${it.publicTitle} / ${it.publicBody}`);
  const callAt = sc[0]?.at ?? 0;
  check('LEAVE ... due ~3 h from leaving (12:00 -> about 15:00)', Math.abs(it.at - (callAt + 3 * HOUR)) < 6000 && new Date(it.at).getHours() === 15, new Date(it.at).toString().slice(16, 24));
  check('LEAVE ... the phone now holds that one item', (await phone(page)).items.length === 1);
  const ledger = await page.evaluate(() => JSON.parse(localStorage.getItem('pq.notify.v1') || '[]'));
  check('LEAVE ... the ledger (pq.notify.v1) has it as scheduled', ledger.length === 1 && ledger[0].state === 'scheduled' && ledger[0].draftId === 'lv1');
  // Back to the front: everything waiting is cancelled, the shade cleared.
  await clearCalls(page);
  await returnToApp(page);
  await page.waitForTimeout(700);
  const cancel = await calls(page, 'cancelAll');
  check('LEAVE visible again: cancelAll({showing:true})', cancel.length === 1 && cancel[0].options?.showing === true, JSON.stringify(cancel.map((c) => c.options)));
  check('LEAVE ... nothing is left waiting on the phone', (await phone(page)).items.length === 0);
  // The alarm rang while away (delivered), the person comes back: ledger says delivered, phone is told, and the same draft is never nudged again.
  await leaveApp(page);
  await waitSchedule(page);
  const pend = (await phone(page)).items[0];
  await deliver(page, pend.id);
  await clearCalls(page);
  await returnToApp(page);
  await page.waitForTimeout(700);
  const ack = await calls(page, 'ackDelivered');
  const led2 = await page.evaluate(() => JSON.parse(localStorage.getItem('pq.notify.v1') || '[]'));
  check('LEAVE a delivered nudge is acknowledged to the phone and kept in the ledger as delivered', ack.length === 1 && ack[0].options.ids[0] === pend.id && led2.some((e) => e.id === pend.id && e.state === 'delivered'), JSON.stringify(led2.map((e) => e.state)));
  await clearCalls(page);
  await leaveApp(page);
  await waitSchedule(page);
  await page.waitForTimeout(300);
  sc = await scheduleCalls(page);
  check('LEAVE leaving again: a draft is nudged once in its life, so the list is empty', sc.length >= 1 && (sc.at(-1).options.items ?? []).length === 0, JSON.stringify((sc.at(-1)?.options.items ?? []).map((i) => i.kind)));
  noErr(L, 'LEAVE');
  await L.close();

  // 2. The time lands inside 10:00-20:00 whatever the time of day (clock faked, local time).
  for (const [label, at] of [
    ['17:00 -> 20:00 is outside (end excluded): tomorrow 19:00', new Date(2026, 11, 16, 17, 0, 0)],
    ['04:00 -> 07:00 is too early: today 19:00', new Date(2026, 11, 16, 4, 0, 0)],
    ['16:50 -> 19:50 is inside: +3 h', new Date(2026, 11, 16, 16, 50, 0)],
    ['23:30 -> 02:30 is night: tomorrow 19:00 (from 02:30 that is the 17th)', new Date(2026, 11, 16, 23, 30, 0)],
  ]) {
    const W = await readyApp({ at, drafts: draftsSeed, prefs: { draft: true, newDesigns: false, resetAt: 0 } });
    await leaveApp(W.page);
    await waitSchedule(W.page);
    const s = await scheduleCalls(W.page);
    const got = s[0]?.options.items?.[0]?.at;
    const exp = expectedDraftAt(s[0]?.at ?? 0);
    const h = new Date(got).getHours();
    check(`LEAVE window [${label}]`, got != null && h >= 10 && h < 20 && Math.abs(got - exp) < 6000, got ? `${new Date(got).toString().slice(0, 24)} (wanted ${new Date(exp).toString().slice(0, 24)})` : 'no item');
    await W.close();
  }

  // 3. Nothing planned when it should not be.
  const quiet = [
    ['both switches off', { enabled: true, prefs: { draft: false, newDesigns: false, resetAt: 0 } }],
    ['no switch stored at all', { enabled: true, prefs: null }],
    ['switches on but Android has notifications off', { enabled: false }],
  ];
  for (const [label, o] of quiet) {
    const Q = await readyApp({ ...o, drafts: draftsSeed, unseen: ['puzzle'] });
    await leaveApp(Q.page);
    await Q.page.waitForTimeout(1500);
    check(`LEAVE no schedule call when ${label}`, (await scheduleCalls(Q.page)).length === 0, `${(await scheduleCalls(Q.page)).length} calls`);
    await returnToApp(Q.page);
    await Q.page.waitForTimeout(500);
    check(`LEAVE ... and coming back still clears what is waiting [${label}]`, (await calls(Q.page, 'cancelAll')).length === 1);
    await Q.close();
  }
  // Only the draft switch on: no 'new' item even with an unseen design; only 'new' on: no draft item.
  let D = await readyApp({ drafts: draftsSeed, unseen: ['puzzle'], prefs: { draft: true, newDesigns: false, resetAt: 0 } });
  await leaveApp(D.page);
  await waitSchedule(D.page);
  check("LEAVE only 'Draft reminders' on: just the draft item", (await scheduleCalls(D.page))[0]?.options.items.map((i) => i.kind).join() === 'draft');
  await D.close();
  D = await readyApp({ drafts: draftsSeed, unseen: ['puzzle'], prefs: { draft: false, newDesigns: true, resetAt: 0 } });
  await leaveApp(D.page);
  await waitSchedule(D.page);
  check("LEAVE only 'New designs' on: just the 'new' item", (await scheduleCalls(D.page))[0]?.options.items.map((i) => i.kind).join() === 'new');
  await D.close();
});

/* ═════════════════════════════════════════════════════════════════ TAP: routing */
await section('TAP', async () => {
  const L = await freshApp({ enabled: true });
  const { page, logs } = L;
  await appHome(page, app.url);
  await seed(page, [
    { id: 'tapA', tplId: 'w1-trip', have: 3, total: 8, updatedAgo: 10 },
    { id: 'tapB', tplId: 'w1-birthday', have: 2, total: 8, updatedAgo: 20 },
    { id: 'tapS', tplId: 'w1-trip', status: 'saved', have: 8, total: 8, updatedAgo: 30 },
  ]);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForSelector('.dr .dc');
  await page.waitForTimeout(800);
  const mark = () => logs.length;
  const since = (k) => logs.slice(k);
  const editorUp = () => page.locator('.editor.v2').count().then((n) => n > 0);
  const homeUp = () => page.locator('.grid .card').count().then((n) => n > 0);
  const toastGone = () => U.waitToast(page, /That draft is already done, or gone/, 3000);
  const tap = (draftId, extra = {}) => fireTap(page, { v: 1, id: 'd-' + draftId + '-1', kind: 'draft', draftId, ids: [], ...extra });

  // Warm, on Home.
  let k = mark();
  await tap('tapA');
  check('TAP on Home: that draft opens in the editor', (await waitFor(() => since(k).some((l) => l.includes('[postique] draft opened tapA')), 8000)) && (await waitFor(editorUp, 8000)));
  await U.pause(page, 1500);

  // Inside another draft (with an unsaved-looking edit): it is left (saved) and the tapped one opens.
  await U.setWord(page, await U.firstWordKey(page), 'QA edit before tap');
  await page.waitForTimeout(300);
  k = mark();
  await page.evaluate(() => {
    window.__pqSawHome = false;
    new MutationObserver(() => (window.__pqSawHome ||= !!document.querySelector('.grid .card'))).observe(document.body, { childList: true, subtree: true });
  });
  await tap('tapB');
  const opened = await waitFor(() => since(k).some((l) => l.includes('[postique] draft opened tapB')), 10000);
  check('TAP inside another draft: the tapped draft opens', opened && (await editorUp()));
  // Home between two drafts cost many seconds on a slow phone (about 20 of 30 on the CI emulator): it must not be shown on the way.
  check('TAP ... straight across: Home is not mounted between the two drafts', (await page.evaluate(() => window.__pqSawHome)) === false);
  const recA = (await readDb(page)).drafts.find((d) => d.id === 'tapA');
  check('TAP ... and the draft that was left kept its edit (saved)', !!recA && recA.json.includes('QA edit before tap'));
  check('TAP ... (still one record per draft: 3 on disk)', (await draftCount(page)) === 3);
  await U.pause(page, 1200);

  // Back from the draft that took its place goes Home (one press for an open panel first, as anywhere in the editor).
  for (let i = 0; i < 3 && (await editorUp()); i++) {
    await page.evaluate(() => history.back());
    await page.waitForTimeout(900);
  }
  check('TAP ... Back from the tapped draft goes Home', (await homeUp()) && !(await editorUp()));
  if (await sheetUp(page)) await page.getByRole('button', { name: 'Not now' }).click();
  await page.waitForTimeout(600);
  await tap('tapB');
  await waitFor(editorUp, 8000);
  await U.pause(page, 1200);

  // A tap for the draft that is already open does nothing.
  k = mark();
  await tap('tapB');
  await page.waitForTimeout(1200);
  check('TAP on the draft that is already open: stays, does not reopen', (await editorUp()) && !since(k).some((l) => l.includes('draft opened')));

  // Missing draft while in the editor: back to Home and the toast.
  await tap('nope');
  check('TAP missing draft (from the editor): Home and the toast "That draft is already done, or gone"', (await waitFor(homeUp, 8000)) && !(await editorUp()) && (await toastGone()));
  check('TAP ... it logs that the draft is gone', logs.some((l) => /notify tap: draft nope is gone/.test(l)));
  await page.waitForTimeout(4500);

  // A toast waits behind an open sheet or dialog (here the soft-ask, which the steps above left open): "Not now" closes it, then the toast can show.
  if (await sheetUp(page)) {
    await page.locator('.ns-sheet button', { hasText: 'Not now' }).click();
    await page.waitForTimeout(600);
  }
  // Finished draft ("Saved ✓") from Home.
  await tap('tapS');
  check('TAP a finished (saved) draft: stays on Home with the toast', (await toastGone()) && !(await editorUp()) && (await homeUp()));
  await page.waitForTimeout(4500);
  await tap('nope');
  check('TAP a missing draft from Home: stays on Home with the toast', (await toastGone()) && !(await editorUp()) && (await homeUp()));
  await page.waitForTimeout(4500);

  // Unknown version / kind / empty: Home, no toast, no error.
  const errs0 = L.errors.length;
  for (const [label, ev] of [
    ['v 2', { v: 2, id: 'x1', kind: 'draft', draftId: 'tapA' }],
    ['kind "weird"', { v: 1, id: 'x2', kind: 'weird', draftId: 'tapA' }],
    ['no v', { id: 'x3', kind: 'draft', draftId: 'tapA' }],
    ['draft without draftId', { v: 1, id: 'x4', kind: 'draft' }],
    ['null', null],
  ]) {
    k = mark();
    await fireTap(page, ev);
    await page.waitForTimeout(1200);
    check(`TAP unknown [${label}]: Home, no editor, no toast`, (await homeUp()) && !(await editorUp()) && (await U.toasts(page)).length === 0 && !since(k).some((l) => l.includes('draft opened')));
  }
  // ... and from inside the editor an unknown tap goes to Home.
  // The soft-ask sheet comes up on Home after a draft was saved; it would cover the cards.
  if (await sheetUp(page)) await page.getByRole('button', { name: 'Not now' }).click();
  await U.openDraftCard(page, 0);
  await fireTap(page, { v: 9, id: 'x5', kind: 'draft', draftId: 'tapA' });
  check('TAP unknown version from inside the editor: back to Home', await waitFor(async () => (await homeUp()) && !(await editorUp()), 8000));
  check('TAP ... none of the unknown taps raised an error', L.errors.slice(errs0).filter((e) => !isVT(e)).length === 0, L.errors.slice(errs0).join(' | ').slice(0, 300));
  noErr(L, 'TAP');

  // Cold start: the tap came BEFORE the app listened (the plugin holds it, delivers it when the listener is added).
  await retainTap(page, { v: 1, id: 'd-tapA-cold', kind: 'draft', draftId: 'tapA', ids: [] });
  logs.length = 0;
  await page.reload();
  const cold = await waitFor(() => logs.some((l) => l.includes('[postique] draft opened tapA')), 15000);
  check('TAP cold start (retained tap handed over at addListener): the draft opens', cold && (await waitFor(editorUp, 8000)));
  check('TAP ... the retained tap was used up (it does not come again on the next start)', (await phone(page)).retained.length === 0);
  // Cold start, draft gone: Home + toast.
  await retainTap(page, { v: 1, id: 'd-gone-cold', kind: 'draft', draftId: 'gone-draft', ids: [] });
  await page.reload();
  check('TAP cold start with a missing draft: Home and the toast', (await toastGone()) && (await waitFor(homeUp, 8000)) && !(await editorUp()));
  // Cold start, unknown kind.
  await retainTap(page, { v: 7, id: 'u', kind: 'draft', draftId: 'tapA' });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1500);
  check('TAP cold start with an unknown version: Home, nothing opens', (await homeUp()) && !(await editorUp()));
  noErr(L, 'TAP (cold)');
  await L.close();
});

/* ═════════════════════════════════════════════════════════════════ NEW: new designs */
await section('NEW', async () => {
  const seenOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pq.seen.v1') || 'null'));
  const staticNew = (() => {
    // The "New" chips that are always on (isNew in src/ui/homeSplit.ts): rows with isNew: true, and the festive card.
    const src = fs.readFileSync(path.join(root, 'src/ui/homeSplit.ts'), 'utf8');
    // Rows of a design Home no longer offers (templates/retired.ts) keep their flag but have no card, so no chip.
    const retired = fs.readFileSync(path.join(root, 'src/templates/retired.ts'), 'utf8').match(/RETIRED: [^\n]*new Set\(\[([^\]]*)\]/)[1];
    const gone = new Set([...retired.matchAll(/'([\w-]+)'/g)].map((m) => m[1]));
    return [...new Set([...src.matchAll(/\['([\w-]+)',[^\n]*isNew: true/g)].map((m) => m[1]).concat(/festive\('/.test(src) ? ['w1-festive'] : []))].filter((id) => !gone.has(id)).sort();
  })();
  const chipsOn = (page) => page.locator('.grid .card:has(.card-new)').evaluateAll((els) => els.map((e) => e.getAttribute('data-tid')).sort());
  const idsOf = (page) => page.locator('.grid .card').evaluateAll((els) => els.map((e) => e.getAttribute('data-tid')));
  const side = async (page, name) => {
    await page.locator('.split button', { hasText: name }).click();
    await page.waitForTimeout(700);
  };

  // First launch: the baseline.
  let L = await freshApp({ enabled: true });
  let page = L.page;
  await appHome(page, app.url);
  const personal = await idsOf(page);
  await side(page, 'Creator');
  const creator = await idsOf(page);
  await side(page, 'Personal');
  const everyId = [...new Set([...personal, ...creator])].sort();
  const seen0 = await seenOf(page);
  check('NEW first launch: pq.seen.v1 holds every template id on Home', Array.isArray(seen0) && JSON.stringify([...seen0].sort()) === JSON.stringify(everyId), `seen=${seen0?.length} home=${everyId.length}`);
  await side(page, 'Personal');
  const chips0 = [...new Set([...(await chipsOn(page)), ...(await (async () => (await side(page, 'Creator'), chipsOn(page)))())])].sort();
  check('NEW ... only the built-in New chips show (static isNew), nothing from the seen list', JSON.stringify(chips0) === JSON.stringify(staticNew), `chips=${chips0.join()} static=${staticNew.join()}`);
  await page.reload();
  await page.waitForSelector('.grid .card');
  check('NEW a second launch does not rewrite the list (still every id)', JSON.stringify([...(await seenOf(page))].sort()) === JSON.stringify(everyId));
  noErr(L, 'NEW baseline');

  // One id taken out: its card shows the chip; seeing it for a second clears it.
  await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
  await page.evaluate(() => localStorage.setItem('pq.seen.v1', JSON.stringify(JSON.parse(localStorage.getItem('pq.seen.v1')).filter((x) => x !== 'puzzle'))));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  const dg = page.locator('.grid .card[data-tid="puzzle"]');
  check('NEW with "puzzle" unseen: that card shows the New chip', (await dg.locator('.card-new').count()) === 1);
  check('NEW ... and it is not marked seen while off screen', !(await seenOf(page)).includes('puzzle'));
  await dg.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(500);
  check('NEW ... half a second on screen is not enough', (await dg.locator('.card-new').count()) === 1 && !(await seenOf(page)).includes('puzzle'));
  await page.waitForTimeout(1200);
  check('NEW ... after a second on screen: the chip is gone', (await dg.locator('.card-new').count()) === 0);
  check('NEW ... and "puzzle" is in pq.seen.v1', (await seenOf(page)).includes('puzzle'));
  noErr(L, 'NEW seen');
  await L.close();

  // A tap on "new designs": the side that holds the card, scrolled to it, marked seen.
  L = await freshApp({ enabled: true });
  page = L.page;
  await appHome(page, app.url);
  const unsee = (ids) => page.evaluate((ids) => localStorage.setItem('pq.seen.v1', JSON.stringify(JSON.parse(localStorage.getItem('pq.seen.v1')).filter((x) => !ids.includes(x)))), ids);
  const inView = (id) => page.evaluate((id) => {
    const r = document.querySelector(`.grid .card[data-tid="${id}"]`)?.getBoundingClientRect();
    return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), mid: Math.round((r.top + r.bottom) / 2), vh: innerHeight } : null;
  }, id);
  const sideNow = () => page.locator('.split button.on').innerText().then((t) => t.replace(/\d+/g, '').trim());
  // Same side (puzzle is last on Personal).
  await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
  await unsee(['puzzle']);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  await fireTap(page, { v: 1, id: 'n-1', kind: 'new', ids: ['puzzle'] });
  await page.waitForTimeout(1800);
  let v = await inView('puzzle');
  check('NEW tap (same side): Home stays on Personal and scrolls the card into view', (await sideNow()) === 'Personal' && v && v.top >= 0 && v.bottom <= v.vh, JSON.stringify(v));
  check('NEW ... it is marked seen and the chip is gone', (await seenOf(page)).includes('puzzle') && (await page.locator('.grid .card[data-tid="puzzle"] .card-new').count()) === 0);
  // Other side: "catalogue" is on Creator only; Home is on Personal.
  await unsee(['catalogue']);
  await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  check('NEW (Home starts on Personal)', (await sideNow()) === 'Personal');
  await fireTap(page, { v: 1, id: 'n-2', kind: 'new', ids: ['catalogue'] });
  await page.waitForTimeout(1800);
  v = await inView('catalogue');
  check('NEW tap (other side): Home switches to Creator, the card is in view', (await sideNow()) === 'Creator' && v && v.top >= 0 && v.bottom <= v.vh, `${await sideNow()} ${JSON.stringify(v)}`);
  check('NEW ... it is marked seen', (await seenOf(page)).includes('catalogue'));
  check('NEW ... the side is remembered for the next launch', (await page.evaluate(() => localStorage.getItem('postique.homeSide'))) === 'creator');
  // A tap whose ids are all seen / empty: Home, no error.
  await fireTap(page, { v: 1, id: 'n-3', kind: 'new', ids: [] });
  await page.waitForTimeout(800);
  check('NEW a tap with no ids: Home, no error', (await page.locator('.grid .card').count()) > 0);
  noErr(L, 'NEW tap');
  // Cold start: the tap arrives before the listener. ("birthday" is on Personal only; puzzle is on both sides, so Home could stay on Creator.)
  await unsee(['birthday']);
  await page.evaluate(() => localStorage.setItem('postique.homeSide', 'creator'));
  await retainTap(page, { v: 1, id: 'n-cold', kind: 'new', ids: ['birthday'] });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(2200);
  v = await inView('birthday');
  check('NEW cold start with a retained tap: Personal, scrolled to the card, seen', (await sideNow()) === 'Personal' && v && v.top >= 0 && v.bottom <= v.vh && (await seenOf(page)).includes('birthday'), `${await sideNow()} ${JSON.stringify(v)}`);
  await L.close();

  // What leaving plans for new designs.
  const newItem = async (o) => {
    const W = await readyApp(o);
    await leaveApp(W.page);
    await W.page.waitForTimeout(1500);
    const s = await scheduleCalls(W.page);
    const items = s.at(-1)?.options.items ?? [];
    await W.close();
    return { items, n: s.length, callAt: s[0]?.at };
  };
  let r = await newItem({ at: new Date(2026, 11, 16, 12, 0, 0), unseen: ['puzzle'], prefs: { draft: false, newDesigns: true, resetAt: 0 } });
  const n1 = C.newCopy(['Profile puzzle']);
  let ni = r.items.find((i) => i.kind === 'new');
  check("NEW leaving with one unseen design: schedule has a 'new' item", !!ni && r.items.length === 1, JSON.stringify(r.items.map((i) => i.kind)));
  check("NEW ... title 'Your feed is about to get a glow-up', body names the card as Home does", ni?.title === 'Your feed is about to get a glow-up' && ni?.title === n1.title && ni?.body === n1.body && ni?.body === 'Profile puzzle just dropped. Tap to try it with your photos.', `${ni?.title} / ${ni?.body}`);
  check("NEW ... carries the ids and the plain lock-screen version", JSON.stringify(ni?.ids) === '["puzzle"]' && ni?.publicTitle === C.PUBLIC_NEW.title && ni?.publicBody === C.PUBLIC_NEW.body, `${ni?.publicTitle} / ${ni?.publicBody}`);
  const hh = ni ? new Date(ni.at).getHours() : -1;
  check('NEW ... due inside 10:00-20:00, after leaving (clock 12:00)', !!ni && hh >= 10 && hh < 20 && ni.at > (r.callAt ?? 0), ni ? new Date(ni.at).toString().slice(0, 24) : '');
  r = await newItem({ at: new Date(2026, 11, 16, 12, 0, 0), unseen: ['puzzle', 'catalogue'], prefs: { draft: false, newDesigns: true, resetAt: 0 } });
  ni = r.items.find((i) => i.kind === 'new');
  check("NEW two unseen designs: '2 new designs just dropped' / '<first card> and more. Tap to see them.'", ni?.title === '2 new designs just dropped' && /^Profile puzzle and more\. Tap to see them\.$/.test(ni?.body ?? ''), `${ni?.title} / ${ni?.body}`);
  r = await newItem({ unseen: [], prefs: { draft: false, newDesigns: true, resetAt: 0 } });
  check("NEW everything seen: no 'new' item (nothing to announce)", !r.items.some((i) => i.kind === 'new'), JSON.stringify(r.items.map((i) => i.kind)));
  // A design seen on screen before leaving is not announced.
  const W = await readyApp({ unseen: ['puzzle'], prefs: { draft: false, newDesigns: true, resetAt: 0 } });
  await W.page.evaluate(() => document.querySelector('.grid .card[data-tid="puzzle"]').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await W.page.waitForTimeout(1700);
  await leaveApp(W.page);
  await W.page.waitForTimeout(1500);
  const s = await scheduleCalls(W.page);
  check("NEW scrolled to the new card for a second, then leaving: no 'new' item", s.length >= 1 && !(s.at(-1).options.items ?? []).some((i) => i.kind === 'new'), JSON.stringify((s.at(-1)?.options.items ?? []).map((i) => i.kind)));
  await W.close();
  // Draft wins: with a draft planned for today, new designs move to another day.
  r = await newItem({ at: new Date(2026, 11, 16, 12, 0, 0), drafts: draftsSeed, unseen: ['puzzle'] });
  const dn = r.items.find((i) => i.kind === 'draft');
  const nn = r.items.find((i) => i.kind === 'new');
  const day = (ms) => new Date(ms).toDateString();
  check('NEW both a draft nudge and new designs: two items, never on the same day (the draft wins)', !!dn && !!nn && day(dn.at) !== day(nn.at) && dn.at < nn.at, dn && nn ? `${new Date(dn.at).toString().slice(0, 21)} / ${new Date(nn.at).toString().slice(0, 21)}` : JSON.stringify(r.items.map((i) => i.kind)));
});

web?.stop();
app?.stop();
console.log(`\n${st.bad ? 'FAIL' : 'ok'}: ${st.n - st.bad}/${st.n} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(st.bad ? 1 : 0);
