#!/usr/bin/env node
/*
 * Music R1 W1 (Look step 1): Home in the mockup look, and the Templates | Music tab bar behind a flag.
 * Needs a built site (npm run build && npx vite preview --port 4173; URL=...) and, for section APP, the app build
 * (PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native; served here on 4175 unless APP_URL is set).
 *
 *   node qa/home-tabs.mjs                ONLY=OFF,ON,APP to pick sections
 *   OFF  flag off (what users get): no tab bar, no hero, no tagline paragraph; a section head with the side's tagline; drafts row, Personal | Creator
 *        with counts, New chips, gear > Settings, EN / हिं, every card of SPLIT in order (AC1)
 *   ON   flag on (localStorage postique.dev.music = '1'): bar with 2 tabs, 44 px targets, 60 px + safe area, opaque; the hero opens Music; the Music
 *        placeholder has no buttons; tapping the active tab scrolls to top (AC2). Overlays cover the bar, toasts sit above it (AC4). Music draws no
 *        card frames (AC5). Left edges, footer above the bar, hero text uncut in hi at 360 (AC6)
 *   APP  the app build: a "new designs" notification tap while on Music goes to Templates and the card is in view (AC3 g); NotifySheet covers the bar (AC4)
 * (AC3 a-f and h are in qa/back.mjs; AC5 scroll p95 is qa/feed.mjs with DEV_MUSIC=1; AC7 is qa/same.mjs.)
 */
import path from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { launch, makeChecker, seed, URL_ } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { fireTap, launchApp, serve } from './notify-mock.mjs';

const root = path.resolve(import.meta.dirname, '..');
const { st, check } = makeChecker();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
const isNoise = (e) => /Transition was skipped|Blocked call to navigator.vibrate/.test(e);

/* The real lists and words, from the real files (compiled on the fly), so a change is followed, not copied. */
const tmp = mkdtempSync(path.join(tmpdir(), 'pq-home-'));
const entry = path.join(tmp, 'entry.ts');
writeFileSync(entry, `export { SPLIT } from ${JSON.stringify(path.join(root, 'src/ui/homeSplit.ts'))};\nexport { STRINGS } from ${JSON.stringify(path.join(root, 'src/i18n.ts'))};\n`);
await build({ entryPoints: [entry], outfile: path.join(tmp, 'entry.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'error', define: { __PQ_LOG__: 'false' } });
// Reels are hidden by default (D-122): this script checks the app with them on, in the lists read here and in the page.
globalThis.localStorage = { getItem: (k) => (k === 'postique.dev.reels' ? '1' : null) };
const { SPLIT, STRINGS } = await import(pathToFileURL(path.join(tmp, 'entry.mjs')).href);
rmSync(tmp, { recursive: true, force: true });

const FLAG_ON = () => {
  try {
    localStorage.setItem('postique.dev.music', '1');
    localStorage.setItem('postique.dev.reels', '1');
  } catch {
    // about:blank has no storage
  }
};
const FLAG_OFF = () => {
  try {
    localStorage.setItem('postique.dev.music', '0');
    localStorage.setItem('postique.dev.reels', '1');
  } catch {
    // about:blank has no storage
  }
};
/** A fresh phone-sized context on the website build; the flag is set before any app code runs. */
async function open({ flag, w = 390, h = 844, lang = 'en', dpr = 1 } = {}) {
  // The compiled-in default is on since W3a, so "off" is asked for through the override.
  const L = await launch({ w, h, lang, dpr, init: flag ? FLAG_ON : FLAG_OFF });
  await L.page.goto(URL_);
  await L.page.waitForSelector('.grid .card');
  await L.page.waitForTimeout(1500);
  return L;
}
const rect = (page, sel) =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height };
  }, sel);
const visible = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length > 0), sel);
const count = (page, sel) => page.locator(sel).count();
const tids = (page) => page.locator('.grid .card').evaluateAll((els) => els.map((e) => e.dataset.tid));
const safeBottom = (page) =>
  page.evaluate(() => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;padding-bottom:env(safe-area-inset-bottom)';
    document.body.append(d);
    const v = parseFloat(getComputedStyle(d).paddingBottom) || 0;
    d.remove();
    return v;
  });
const noErr = (name, L) => {
  const e = L.errors.filter((x) => !isNoise(x));
  check(`${name}: 0 console errors`, e.length === 0, e.join(' | ').slice(0, 200));
};
/** The topmost element at the centre of the tab bar is inside `sel` (the overlay covers the bar). */
const covers = (page, sel) =>
  page.evaluate((s) => {
    const b = document.querySelector('.tabs');
    if (!b) return false;
    const r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!el?.closest(s);
  }, sel);

/* ---------------------------------------------------------------- OFF */
if (want('OFF')) {
  const L = await open({ flag: false });
  const { page } = L;
  check('OFF no tab bar', (await count(page, '.tabs')) === 0);
  check('OFF no hero', (await count(page, '.hero')) === 0);
  check('OFF <html> does not carry has-tabs', !(await page.evaluate(() => document.documentElement.classList.contains('has-tabs'))));
  check('OFF the tagline <p> is gone', (await count(page, '.tagline')) === 0);
  check('OFF the section head shows the Personal tagline', (await page.locator('.sechead:not(.ms-sec-head) h2').innerText()) === STRINGS.en.tagline);
  const sh = await rect(page, '.sechead:not(.ms-sec-head)');
  check('OFF the section head is a compact row (<= 40 px tall for one line)', sh && sh.h <= 40, `h=${sh?.h}`);
  for (const [side, label] of [['personal', 'Personal'], ['creator', 'Creator']]) {
    if (side === 'creator') {
      await page.locator('.split button', { hasText: 'Creator' }).click();
      await page.waitForTimeout(700);
    }
    const want_ = SPLIT[side].map((c) => c.t.id);
    const got = await tids(page);
    check(`OFF ${label}: every card of SPLIT renders, in order`, JSON.stringify(got) === JSON.stringify(want_), `${got.length} of ${want_.length}`);
    const counts = await page.locator('.split button small').allInnerTexts();
    check(`OFF ${label}: the split counts match`, counts.join() === `${SPLIT.personal.length},${SPLIT.creator.length}`, counts.join());
    const tag = side === 'personal' ? STRINGS.en.tagline : STRINGS.en.taglineCreator;
    check(`OFF ${label}: section head = that side's tagline`, (await page.locator('.sechead:not(.ms-sec-head) h2').innerText()) === tag);
    const chips = await page.locator('.grid .card-new:not(.card-trend)').count();
    const isNew = SPLIT[side].filter((c) => c.isNew).length;
    check(`OFF ${label}: a "New" chip on every isNew card`, chips >= isNew, `${chips} chips, ${isNew} isNew`);
  }
  // Reel badge: flashcut (kind reel) carries the play glyph + "Reel" in its badge.
  await page.locator('.split button', { hasText: 'Personal' }).click();
  await page.waitForTimeout(700);
  const reel = SPLIT.personal.find((c) => c.kind === 'reel');
  const badge = await page.locator(`.grid .card[data-tid="${reel.t.id}"] .card-badge`).innerText();
  check('OFF a kind:reel card shows "Reel" in its badge', /Reel/.test(badge), badge);
  check('OFF ...with a play glyph (svg), not a note', (await count(page, `.grid .card[data-tid="${reel.t.id}"] .card-badge svg path[d^="M7 4.5"]`)) === 1);
  // Gear > Settings (Back closes), EN / हिं.
  await page.locator('.gb').click();
  await page.waitForSelector('.settings');
  check('OFF the gear opens Settings', await visible(page, '.settings'));
  await page.locator('.settings .lang button.hi').first().click();
  await page.waitForTimeout(400);
  const hiOn = await page.evaluate(() => document.documentElement.lang);
  check('OFF हिं in Settings switches the language', hiOn === 'hi', hiOn);
  await page.goBack();
  await page.waitForTimeout(500);
  check('OFF Back closes Settings', !(await visible(page, '.settings')));
  check('OFF in hi the section head and split are Hindi', (await page.locator('.sechead:not(.ms-sec-head) h2').innerText()) === STRINGS.hi.tagline && (await page.locator('.split button').first().innerText()).includes(STRINGS.hi.personal));
  check('OFF the history stack never got a tab entry', (await page.evaluate(() => history.state?.tab ?? null)) === null);
  noErr('OFF', L);
  await L.close();

  // Drafts row sits above the split.
  const L2 = await open({ flag: false });
  await seed(L2.page, [{ tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 12 }]);
  await L2.page.reload();
  await L2.page.waitForSelector('.grid .card');
  await L2.page.waitForTimeout(900);
  const dr = await rect(L2.page, '.dr');
  const sp = await rect(L2.page, '.split');
  check('OFF "Continue editing" shows one draft above the split', dr && sp && dr.bottom <= sp.top && (await count(L2.page, '.dr .dc')) === 1);
  await L2.page.locator('.dr .dc-open').click();
  check('OFF ...its card opens the editor', !!(await L2.page.waitForSelector('.editor.v2', { timeout: 8000 }).catch(() => null)));
  await L2.close();
}

/* ---------------------------------------------------------------- ON */
if (want('ON')) {
  for (const [w, h, lang] of [[390, 844, 'en'], [360, 800, 'hi']]) {
    const tag = `ON ${w}x${h} ${lang}`;
    const L = await open({ flag: true, w, h, lang });
    const { page } = L;
    const S = STRINGS[lang];
    const safe = await safeBottom(page);
    const bar = await page.evaluate(() => {
      const n = document.querySelector('.tabs');
      if (!n) return null;
      const r = n.getBoundingClientRect();
      const cs = getComputedStyle(n);
      return {
        h: r.height,
        bottom: r.bottom,
        vh: innerHeight,
        bg: cs.backgroundColor,
        bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
        z: cs.zIndex,
        btns: [...n.querySelectorAll('button')].map((b) => {
          const q = b.getBoundingClientRect();
          return { w: q.width, h: q.height, cur: b.getAttribute('aria-current'), t: b.textContent.trim() };
        }),
      };
    });
    check(`${tag}: the bar shows with 2 tabs`, !!bar && bar.btns.length === 2, JSON.stringify(bar?.btns));
    check(`${tag}: labels = ${S.tabTemplates} / ${S.tabMusic}`, bar?.btns.map((b) => b.t).join() === `${S.tabTemplates},${S.tabMusic}`, bar?.btns.map((b) => b.t).join());
    check(`${tag}: aria-current on Templates only`, bar?.btns[0].cur === 'page' && bar?.btns[1].cur === null);
    check(`${tag}: each tab >= 44x44`, bar?.btns.every((b) => b.w >= 44 && b.h >= 44), bar?.btns.map((b) => `${Math.round(b.w)}x${Math.round(b.h)}`).join());
    check(`${tag}: bar height = 60 + safe area (${safe})`, Math.abs(bar?.h - (60 + safe)) < 0.5, `h=${bar?.h}`);
    check(`${tag}: the bar sits at the bottom edge`, Math.abs(bar?.bottom - bar?.vh) < 0.5);
    const opaque = /^rgb\(/.test(bar?.bg ?? '') || /,\s*1\)$/.test(bar?.bg ?? '');
    check(`${tag}: opaque background, no backdrop-filter`, opaque && bar?.bf === 'none', `${bar?.bg} / ${bar?.bf}`);
    check(`${tag}: <html> carries has-tabs`, await page.evaluate(() => document.documentElement.classList.contains('has-tabs')));
    // Order down the page.
    const ys = await page.evaluate(() => {
      const t = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1;
      return { top: t('header.top'), hero: t('.hero'), split: t('.split'), sech: t('.sechead:not(.ms-sec-head)'), grid: t('.grid') };
    });
    check(`${tag}: order header < hero < split < section head < grid`, ys.top < ys.hero && ys.hero < ys.split && ys.split < ys.sech && ys.sech < ys.grid, JSON.stringify(ys));
    // Left edges at the 16 px gutter (AC6).
    const lefts = await page.evaluate(() => ({
      logo: document.querySelector('.logo')?.getBoundingClientRect().left,
      hero: document.querySelector('.st-photos')?.getBoundingClientRect().left,
      split: document.querySelector('.split')?.getBoundingClientRect().left,
      sech: document.querySelector('.sechead:not(.ms-sec-head) h2')?.getBoundingClientRect().left,
      card: document.querySelector('.grid .card')?.getBoundingClientRect().left,
    }));
    check(`${tag}: left edges of logo, hero, split, section head and grid are all 16`, Object.values(lefts).every((v) => Math.abs(v - 16) < 0.6), JSON.stringify(lefts));
    // The two ways to begin: song title and photo button uncut.
    const hero = await page.evaluate(() => {
      const [b, p, q] = ['.hero b', '.st-photos b', '.st-photos small'].map((s) => document.querySelector(s));
      return { fit: [b, p, q].every((e) => e.scrollWidth <= e.clientWidth + 1), title: b.textContent, photos: p.textContent };
    });
    check(`${tag}: both ways to begin: nothing cut`, hero.fit, JSON.stringify(hero));
    check(`${tag}: their words are the string table's`, hero.title === S.heroTitle && hero.photos === S.swp.home);
    check(`${tag}: hero tap target is the whole card (>= 44)`, (await rect(page, '.hero')).h >= 44);
    // Hero > Music.
    const len0 = await page.evaluate(() => history.length);
    await page.locator('.hero').click();
    await page.waitForTimeout(500);
    check(`${tag}: the hero opens the Music tab`, (await visible(page, '.music-tab')) && !(await visible(page, '.home')));
    check(`${tag}: ...aria-current moved to Music, history gained one entry`, (await page.locator('.tabs button[aria-current=page]').innerText()) === S.tabMusic && (await page.evaluate(() => history.length)) === len0 + 1);
    check(`${tag}: ...Music has its header (the placeholder gave way to the real tab, W3a)`, (await page.locator('.music-top h1').innerText()) === S.musicTitle && (await count(page, '.ms-head .ms-search input')) === 1);
    check(`${tag}: ...the bar stays`, await visible(page, '.tabs'));
    const lastRow = await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      return new Promise((res) => setTimeout(() => res(document.querySelector('.ms-tab .ms-list')?.lastElementChild?.getBoundingClientRect().bottom ?? 0), 300));
    });
    const barTop = (await rect(page, '.tabs')).top;
    check(`${tag}: ...the end of the list clears the bar`, lastRow <= barTop + 0.5, `${lastRow} vs ${barTop}`);
    noErr(tag, L);
    await L.close();
  }

  // Tapping the active tab scrolls to the top; tab hopping does not grow history.
  {
    const L = await open({ flag: true });
    const { page } = L;
    const len0 = await page.evaluate(() => history.length);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForTimeout(500);
    check('ON the page is scrolled down before the tap', (await page.evaluate(() => scrollY)) > 1000);
    await page.locator('.tabs button').nth(0).click();
    await page.waitForTimeout(1200);
    check('ON tapping the active tab (Templates) scrolls to the top', (await page.evaluate(() => scrollY)) === 0);
    check('ON ...and pushes no history entry', (await page.evaluate(() => history.length)) === len0);
    await page.locator('.tabs button').nth(1).click();
    await page.waitForTimeout(400);
    await page.locator('.tabs button').nth(1).click();
    await page.waitForTimeout(500);
    check('ON tapping Music while on Music pushes nothing', (await page.evaluate(() => history.length)) === len0 + 1);
    await page.locator('.tabs button').nth(0).click();
    await page.waitForTimeout(600);
    check('ON Templates tab from Music = a back step (no push, no Music entry on top)', (await visible(page, '.home')) && (await page.evaluate(() => history.state?.tab ?? null)) === null);
    // Opening the editor takes the bar away; it returns with Home.
    await page.locator('.grid .card').nth(2).click();
    await page.waitForSelector('.editor.v2');
    check('ON the editor has no tab bar', (await count(page, '.tabs')) === 0 && !(await page.evaluate(() => document.documentElement.classList.contains('has-tabs'))));
    await page.locator('.v2-top .v2-back').click();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(500);
    check('ON the bar is back with Home', await visible(page, '.tabs'));
    // Footer credits fully above the bar.
    await page.evaluate(() => window.scrollTo(0, 1e6));
    await page.waitForTimeout(600);
    const foot = await rect(page, '.foot .link');
    const bt = (await rect(page, '.tabs')).top;
    check('ON the footer credits link is fully above the bar at the bottom of Home', foot.bottom <= bt - 8, `credits bottom ${foot.bottom}, bar top ${bt}`);
    const ver = await rect(page, '.foot .ver');
    check('ON ...and so is the version label', !ver || ver.bottom <= bt - 8);
    // AC4: overlays cover the bar.
    await page.locator('.foot .link').click();
    await page.waitForTimeout(600);
    check('ON the credits sheet covers the bar', await covers(page, '.sheet-wrap'));
    await page.locator('.sheet-wrap .ghost').click();
    await page.waitForTimeout(500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.gb').click();
    await page.waitForSelector('.settings');
    check('ON Settings covers the bar', await covers(page, '.settings'));
    await page.goBack();
    await page.waitForTimeout(500);
    // The z-order of everything that opens over Home (and over the editor): all above the bar. CapHost and the export sheet open inside the editor, where the bar is gone.
    const z = await page.evaluate(() => {
      const probe = (cls) => {
        const d = document.createElement('div');
        d.className = cls;
        document.body.append(d);
        const v = parseInt(getComputedStyle(d).zIndex, 10);
        d.remove();
        return v;
      };
      return { bar: parseInt(getComputedStyle(document.querySelector('.tabs')).zIndex, 10), sheet: probe('sheet-wrap'), note: probe('note-wrap'), settings: probe('settings'), act: probe('act-wrap'), restore: probe('restore'), header: probe('top') };
    });
    check('ON z-order: sheets, dialogs, Settings, action sheet and restore overlay are all above the bar', [z.sheet, z.note, z.settings, z.act, z.restore].every((v) => v > z.bar), JSON.stringify(z));
    check('ON ...and the bar is above the sticky header', z.bar > z.header);
    noErr('ON tabs', L);
    await L.close();
  }

  // Toasts sit above the bar: the undo toast (draft delete) and the plain one ("Saved as a draft").
  {
    const L = await open({ flag: true });
    const { page } = L;
    await seed(page, [
      { tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 12 },
      { tplId: 'w1-trip', have: 2, total: 8, updatedAgo: 30 },
    ]);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(1200);
    await page.locator('.dr .dc-m').first().click();
    await page.waitForTimeout(500);
    check('ON the draft menu (action sheet) covers the bar', await covers(page, '.act-wrap'));
    await page.locator('.act-wrap [role=menuitem]').first().click();
    await page.waitForSelector('.undo-toast.show');
    await page.waitForTimeout(500);
    const ut = await rect(page, '.undo-toast');
    const bt = await rect(page, '.tabs');
    check('ON the undo toast is entirely above the bar', ut.bottom <= bt.top - 8, `toast bottom ${ut.bottom}, bar top ${bt.top}`);
    await page.waitForTimeout(5400);
    await page.locator('.grid .card').nth(3).click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await page.waitForTimeout(1200);
    await U.setWord(page, await U.firstWordKey(page), 'Bar test');
    await page.waitForTimeout(500);
    await page.locator('.v2-top .v2-back').click();
    await page.waitForSelector('.grid .card');
    const shown = await U.waitToast(page, /./, 3000);
    const tr = await page.evaluate(() => {
      const e = [...document.querySelectorAll('div[role=status]')].find((x) => !x.classList.contains('undo-toast') && x.style.opacity === '1');
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    });
    const bt2 = await rect(page, '.tabs');
    check('ON the plain toast ("Saved as a draft") is entirely above the bar', shown && tr && tr.bottom <= bt2.top - 8, JSON.stringify({ tr, bar: bt2?.top }));
    noErr('ON toasts', L);
    await L.close();
  }

  // AC5: Music draws no card frames; Templates does.
  {
    const L = await launch({ init: FLAG_ON });
    const { page } = L;
    await page.addInitScript(() => {
      window.__draws = 0;
      const P = CanvasRenderingContext2D.prototype;
      for (const m of ['clearRect', 'fillRect', 'drawImage', 'putImageData']) {
        const f = P[m];
        P[m] = function (...a) {
          if (this.canvas?.isConnected && this.canvas.closest?.('.card')) window.__draws++;
          return f.apply(this, a);
        };
      }
    });
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(2500);
    const rest = async (ms) => {
      const a = await page.evaluate(() => window.__draws);
      await page.waitForTimeout(ms);
      return (await page.evaluate(() => window.__draws)) - a;
    };
    const live = await rest(2000);
    check('ON control: the cards draw on Templates (the counter works)', live > 20, `${live} draws in 2 s`);
    await page.locator('.tabs button').nth(1).click();
    await page.waitForTimeout(600);
    const idle = await rest(2000);
    check('ON AC5: Music showing: 0 card draws over 2 s', idle === 0, `${idle} draws`);
    await page.locator('.tabs button').nth(0).click();
    await page.waitForTimeout(800);
    const back = await rest(2000);
    check('ON ...the cards draw again when Templates is back', back > 20, `${back} draws`);
    noErr('ON frames', L);
    await L.close();
  }
}

/* ---------------------------------------------------------------- APP */
if (want('APP')) {
  const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => {} } : await serve('dist-native', 4175);
  const L = await launchApp({ enabled: true });
  const { page } = L;
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  await page.goto(app.url);
  await page.evaluate(() => {
    localStorage.setItem('postique.dev.music', '1');
    localStorage.setItem('postique.homeSide', 'personal');
  });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1000);
  check('APP the bar shows in the app build with the flag on', await visible(page, '.tabs'));
  check('APP the log says "screen home" for Templates', logs.some((l) => l.includes('[postique] screen home')));
  const unsee = (ids) => page.evaluate((ids) => localStorage.setItem('pq.seen.v1', JSON.stringify(JSON.parse(localStorage.getItem('pq.seen.v1')).filter((x) => !ids.includes(x)))), ids);
  await unsee(['catalogue']);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(1000);
  await page.locator('.tabs button').nth(1).click();
  await page.waitForTimeout(600);
  check('APP on Music', await visible(page, '.music-tab'));
  check('APP the log says "screen music"', logs.some((l) => l.includes('[postique] screen music')));
  await fireTap(page, { v: 1, id: 'n-1', kind: 'new', ids: ['catalogue'] });
  await page.waitForTimeout(2200);
  const v = await page.evaluate(() => {
    const r = document.querySelector('.grid .card[data-tid="catalogue"]')?.getBoundingClientRect();
    const bar = document.querySelector('.tabs')?.getBoundingClientRect();
    return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, barTop: Math.round(bar?.top ?? innerHeight) } : null;
  });
  const side = (await page.locator('.split button.on').innerText()).replace(/\d+/g, '').trim();
  check('APP AC3 g: a "new designs" tap on Music goes to Templates', (await visible(page, '.home')) && !(await visible(page, '.music-tab')));
  check('APP ... on the right side (Creator) with the card in view above the bar', side === 'Creator' && v && v.top >= 0 && v.bottom <= v.barTop + 1, `${side} ${JSON.stringify(v)}`);
  check('APP ... the log is back to "screen home"', logs.filter((l) => l.includes('[postique] screen')).at(-1)?.includes('screen home'));
  check('APP ... and no Music entry is left on the stack (one back leaves the app)', (await page.evaluate(() => history.state?.tab ?? null)) === null);
  await L.close();

  // The soft-ask sheet (NotifySheet) over the bar: the first saved draft asks ~4.4 s after Home.
  const L2 = await launchApp({ enabled: false });
  const p2 = L2.page;
  await p2.goto(app.url);
  await p2.evaluate(() => localStorage.setItem('postique.dev.music', '1'));
  await p2.reload();
  await p2.waitForSelector('.grid .card');
  await p2.waitForTimeout(800);
  await p2.locator('.grid .card').nth(2).click();
  await p2.waitForSelector('.editor.v2 .a-sheet');
  await p2.waitForTimeout(1200);
  await U.setWord(p2, await U.firstWordKey(p2), 'Bar test');
  await p2.waitForTimeout(700);
  await p2.locator('.v2-top .v2-back').click();
  await p2.waitForSelector('.grid .card');
  await p2.waitForSelector('.ns-sheet', { timeout: 9000 }).catch(() => undefined);
  const up = await count(p2, '.ns-sheet');
  check('APP the notification soft-ask sheet comes up over Home', up === 1);
  if (up) check('APP AC4: NotifySheet covers the bar', await covers(p2, '.note-wrap'));
  await L2.close();
  app.stop();
}

console.log(st.bad ? `\n${st.bad} of ${st.n} check(s) FAILED` : `\nall ${st.n} checks passed`);
process.exit(st.bad ? 1 : 0);
