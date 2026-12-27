#!/usr/bin/env node
/*
 * Design DA UI audit: phone-real screenshots of every overlay / scroller screen of the APP build (fake Android shell), plus a geometry probe per shot
 * (small tap targets, clipped text, scrollers without end padding, rings/shadows clipped by an overflow parent, page scrollable behind an overlay).
 *   PQ_COMMIT_TIME=1 npm run build:native && node qa/audit-ui.mjs qa-shots/audit     (CFG=a,b,c,d to pick viewports)
 *   MUSIC=1 node qa/audit-ui.mjs qa-shots/audit-on    the Music tab flag on (localStorage postique.dev.music): hero, tab bar over the cards, Music placeholder; toasts and sheets over the bar
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { seed } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';
import { launchApp, serve } from './notify-mock.mjs';
import { anyway } from './anyway.mjs';

const OUT = process.argv[2] || 'qa-shots/audit';
fs.mkdirSync(OUT, { recursive: true });
const app = process.env.APP_URL ? { url: process.env.APP_URL, stop: () => {} } : await serve('dist-native', 4174);
const CFGS = { a: { w: 390, h: 844, lang: 'en' }, b: { w: 360, h: 800, lang: 'en' }, c: { w: 360, h: 800, lang: 'hi' }, d: { w: 390, h: 844, lang: 'hi' } };
const pick = (process.env.CFG || 'a,b,c,d').split(',');
const MUSIC = process.env.MUSIC === '1';
const report = [];

function probe() {
  const out = [];
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const name = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + (e.textContent ? ' "' + e.textContent.trim().slice(0, 24) + '"' : '')).slice(0, 90);
  // Top-most layer only: elements under an open dialog are not what the person can tap.
  const dlg = [...document.querySelectorAll('[role=dialog],[aria-modal=true],.note-wrap,.a-sheet.full')].filter(vis).pop();
  const scope = dlg || document.body;
  for (const e of scope.querySelectorAll('button,a,[role=button],[role=switch],input,select,[role=tab],label.chk')) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 44 - 0.5 || r.height < 44 - 0.5) out.push(`tap<44 ${Math.round(r.width)}x${Math.round(r.height)} ${name(e)}`);
  }
  for (const e of scope.querySelectorAll('*')) {
    if (!vis(e) || e.children.length) continue;
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push(`clipped-text ${name(e)}`);
    const r = e.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) {
      let p = e.parentElement, inScroller = false;
      while (p) {
        if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) inScroller = true;
        p = p.parentElement;
      }
      if (!inScroller) out.push(`off-screen ${Math.round(r.left)}..${Math.round(r.right)} ${name(e)}`);
    }
  }
  for (const e of scope.querySelectorAll('*')) {
    const cs = getComputedStyle(e);
    if (!vis(e) || !/(auto|scroll)/.test(cs.overflowX) || e.scrollWidth <= e.clientWidth + 2) continue;
    const kids = [...e.children].filter((k) => getComputedStyle(k).display !== 'none');
    if (!kids.length) continue;
    const er = e.getBoundingClientRect();
    const first = kids[0].getBoundingClientRect();
    const sl = e.scrollLeft;
    const startPad = first.left + sl - er.left;
    const endPad = er.right - (kids.at(-1).getBoundingClientRect().right + (e.scrollWidth - e.clientWidth - sl));
    out.push(`h-scroller ${name(e).slice(0, 40)} start=${Math.round(startPad)} end=${Math.round(endPad)} snap=${cs.scrollSnapType} osb=${cs.overscrollBehaviorX} x=${Math.round(er.left)}..${Math.round(er.right)}`);
  }
  // A ring/shadow on a child of a clipping box that touches the box's edge.
  for (const e of scope.querySelectorAll('*')) {
    if (!vis(e)) continue;
    const cs = getComputedStyle(e);
    const ring = (cs.boxShadow !== 'none' && cs.boxShadow) || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && 'outline');
    if (!ring) continue;
    let p = e.parentElement;
    while (p && getComputedStyle(p).overflow === 'visible') p = p.parentElement;
    if (!p || p === document.body || p === document.documentElement) continue;
    const r = e.getBoundingClientRect(), pr = p.getBoundingClientRect();
    const gap = Math.min(r.top - pr.top, pr.bottom - r.bottom, r.left - pr.left + p.scrollLeft * 0, pr.right - r.right);
    if (gap < 3) out.push(`ring-clip? gap=${Math.round(gap)} ${name(e).slice(0, 50)} in ${name(p).slice(0, 30)}`);
  }
  const se = document.scrollingElement;
  out.push(`page scrollH=${se.scrollHeight} vh=${innerHeight} bodyOverflow=${getComputedStyle(document.body).overflow} htmlOsb=${getComputedStyle(document.documentElement).overscrollBehaviorY} dialog=${dlg ? name(dlg).slice(0, 40) : '-'}`);
  return [...new Set(out)];
}

async function run(key) {
  const cfg = CFGS[key];
  const L = await launchApp({ lang: cfg.lang, dpr: 2, enabled: false });
  const { page, ctx } = L;
  await page.setViewportSize({ width: cfg.w, height: cfg.h });
  let n = 0;
  const shot = async (label, { full = false, wait = 450 } = {}) => {
    await page.waitForTimeout(wait);
    const f = `${key}-${String(++n).padStart(2, '0')}-${label}.png`;
    await page.screenshot({ path: path.join(OUT, f), fullPage: full });
    const p = await page.evaluate(probe).catch((e) => ['probe failed ' + e]);
    report.push(`## ${f}\n` + p.join('\n'));
    console.log('shot', f);
  };
  const tryDo = async (label, fn) => {
    try {
      await fn();
    } catch (e) {
      report.push(`## ${key} ${label} FAILED: ${String(e).split('\n')[0]}`);
      console.log('FAIL', label, String(e).split('\n')[0]);
    }
  };
  /** Does the page behind move? Wheel + touch-ish scroll on the backdrop, report scrollY before/after. */
  const chain = async (label, x, y) => {
    const before = await page.evaluate(() => [scrollY, ...[...document.querySelectorAll('.grid,.home,.v2-stage,.st-body,.settings,.a-scroll')].map((e) => e.scrollTop)]);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => [scrollY, ...[...document.querySelectorAll('.grid,.home,.v2-stage,.st-body,.settings,.a-scroll')].map((e) => e.scrollTop)]);
    report.push(`## ${key} chain ${label}: before=${before} after=${after} ${JSON.stringify(before) === JSON.stringify(after) ? 'LOCKED' : 'MOVED'}`);
  };

  if (MUSIC)
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('postique.dev.music', '1');
      } catch {
        // no storage
      }
    });
  await U.goHome(page, app.url);
  await shot('home-top');
  if (MUSIC)
    await tryDo('music tab', async () => {
      await page.locator('.tabs button').nth(1).click();
      await shot('music-tab');
      await page.locator('.music-top .gb').click();
      await page.waitForSelector('.settings');
      await shot('music-settings');
      await page.goBack();
      await page.waitForTimeout(500);
      await page.locator('.tabs button').nth(0).click();
      await page.waitForTimeout(500);
    });
  await tryDo('home scrolled', async () => {
    await page.mouse.wheel(0, 1400);
    await shot('home-scrolled');
    await page.mouse.wheel(0, 99999);
    await shot('home-bottom');
    await page.mouse.wheel(0, -99999);
  });
  await tryDo('creator side', async () => {
    await page.locator('.split button, .split [role=tab]').nth(1).click();
    await shot('home-creator');
    await page.locator('.split button, .split [role=tab]').nth(0).click();
  });
  // Drafts on Home.
  await seed(page, [
    { tplId: 'w0-dump', have: 4, total: 8, updatedAgo: 12 },
    { tplId: 'w1-trip', status: 'saved', updatedAgo: 600, bytes: 31 * 1048576 },
    { tplId: 'w1-birthday', have: 1, total: 6, updatedAgo: 1500 },
    { tplId: 'w1-besties', have: 3, total: 5, updatedAgo: 3000 },
    { tplId: 'booth', v: 9, updatedAgo: 6000, snap: false },
    { tplId: 'w1-scrapbook', have: 2, total: 8, updatedAgo: 9000 },
  ]);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await shot('home-drafts', { wait: 1200 });
  await tryDo('drafts row end', async () => {
    await page.locator('.dr').first().evaluate((e) => {
      const s = e.querySelector('.dr-row, [class*=row]') || e;
      [s, ...s.querySelectorAll('*')].forEach((x) => x.scrollWidth > x.clientWidth + 2 && (x.scrollLeft = 99999));
    });
    await shot('home-drafts-row-end');
  });
  await tryDo('card menu', async () => {
    await page.locator('.dr .dc').first().locator('.dc-m').click();
    await shot('home-card-menu');
    await chain('card-menu', cfg.w / 2, cfg.h - 100);
    await page.keyboard.press('Escape');
    await page.mouse.click(5, cfg.h - 5);
  });

  // Settings.
  await tryDo('settings', async () => {
    await page.locator('.gb').click();
    await page.waitForSelector('.settings');
    await shot('settings');
    await chain('settings', cfg.w / 2, cfg.h - 60);
    const rows = page.locator('.settings .setrow');
    await rows.nth(0).click();
    await shot('settings-drafts');
    await page.mouse.wheel(0, 2000);
    await shot('settings-drafts-scrolled');
    const sel = page.locator('.settings button', { hasText: /^(Select|चुनें)/ }).first();
    if (await sel.count()) {
      await sel.click();
      await page.locator('.settings .dm-row, .settings [role=checkbox], .settings .chk').first().click().catch(() => {});
      await shot('settings-drafts-select');
    } else report.push(`## ${key} no Select button found`);
    await page.goBack();
    await page.waitForTimeout(400);
    const nrow = page.locator('.settings .setrow').nth(1);
    await nrow.click();
    await shot('settings-notify');
    await page.goBack();
    await page.waitForTimeout(400);
    await page.goBack();
    await page.waitForTimeout(500);
  });

  // Editor.
  await tryDo('editor', async () => {
    const c = page.locator('.grid .card').nth(2);
    await c.scrollIntoViewIfNeeded();
    await c.click();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await page.waitForTimeout(1400);
    await shot('ed-open');
    for (const [t, i] of Object.entries(U.TOOL)) {
      await tryDo('tool ' + t, async () => {
        await U.useTool(page, i);
        await shot(`ed-${t}-half`);
        if (t === 'look' || t === 'photos') await chain(`ed-${t}-half`, cfg.w / 2, cfg.h * 0.8);
        await page.locator('.a-head .a-exp').last().click();
        await shot(`ed-${t}-full`);
        await page.locator('.a-head .a-exp').last().click();
        await page.waitForTimeout(250);
      });
    }
    await tryDo('photos added', async () => {
      await U.useTool(page, 1);
      await U.addPhotosFrom(page, 5);
      await shot('ed-photos-added');
      const all = page.locator('.a-head .a-all').first();
      if (await all.count()) {
        await all.click();
        await shot('ed-all-photos');
        await chain('all-photos', cfg.w / 2, cfg.h * 0.6);
      }
      const undo = page.locator('.a-undo');
      if (await undo.count()) await shot('ed-undo-visible');
    });
    await tryDo('help', async () => {
      await page.locator('.a-head .a-q').first().click();
      await shot('ed-help');
      await page.locator('.a-head .a-exp').first().click();
    });
    await tryDo('keyboard words', async () => {
      await U.useTool(page, 2);
      await page.locator('.fields .field input, .fields .field textarea').first().focus();
      await shot('ed-words-focus');
      await page.locator('.fields .field input, .fields .field textarea').first().evaluate((e) => e.blur());
    });
    await tryDo('preview', async () => {
      await page.locator('.v2-top .v2-preview').click();
      await page.waitForTimeout(900);
      await shot('ed-preview');
      await page.goBack();
      await page.waitForTimeout(500);
    });
    await tryDo('export', async () => {
      await page.locator('.v2-top .v2-preview').click();
      await page.waitForTimeout(900);
      // The sheet starts by itself, and a post that is saved or shared gets no soft ask after Home. So: Share, and the phone's
      // share list is dismissed (the plugin then rejects "Share canceled"), which the app does not count as a save.
      await page.evaluate(() => {
        const from = window.Capacitor.fromNative;
        window.Capacitor.fromNative = (r) =>
          from.call(window.Capacitor, r.pluginId === 'Share' && r.methodName === 'share' ? { ...r, success: false, error: { message: 'Share canceled' } } : r);
      });
      await page.locator('.pv-actions button:not(.primary)').click();
      await anyway(page);
      // The sheet starts by itself: wait for the result, which is what stays on screen (Back does nothing while it makes).
      await page.waitForSelector('.sheet .result', { timeout: 90000 });
      await shot('ed-export', { wait: 900 });
      await chain('export', cfg.w / 2, 100);
      // Export sits on top of Preview: Back (up to three times) until neither is open and the editor is reachable.
      for (let i = 0; i < 3 && (await page.locator('.pv, .sheet-wrap').count()); i++) {
        await page.goBack();
        await page.waitForTimeout(600);
      }
    });
    await page.locator('.v2-top .v2-back').click({ timeout: 5000 });
    await shot('home-saved-toast', { wait: 700 });
    await page.waitForTimeout(4200);
    await shot('home-soft-ask', { wait: 300 });
    if (await page.locator('.ns-sheet').count()) await chain('soft-ask', cfg.w / 2, 80);
  });
  // Cap picker: 10 drafts, then a new template.
  await tryDo('cap picker', async () => {
    await page.goto(app.url);
    await page.waitForSelector('.grid .card');
    const tpl = ['w0-dump', 'w1-trip', 'w1-birthday', 'w1-besties', 'w1-scrapbook', 'w1-festive', 'w0-wrapped', 'monthrecap', 'booth', 'ticket'];
    await seed(page, tpl.map((tplId, i) => ({ id: 'cap' + i, tplId, have: 2, total: 8, updatedAgo: 30 + i * 200, bytes: (4 + i * 7) * 1048576 })));
    await page.reload();
    await page.waitForSelector('.grid .card');
    await page.waitForTimeout(900);
    const c = page.locator('.grid .card').nth(5);
    await c.scrollIntoViewIfNeeded();
    await c.click();
    await page.waitForTimeout(1500);
    await U.setWord(page, await U.firstWordKey(page), 'Cap test');
    await page.waitForTimeout(2500);
    await shot('cap-picker');
    await chain('cap-picker', cfg.w / 2, 60);
  });
  // Discard dialog: words changed then Back with saving off? Use the free-space/fail route only if present; else the delete-all Confirm.
  await tryDo('confirm delete all', async () => {
    await page.goto(app.url);
    await page.waitForSelector('.grid .card');
    await page.locator('.gb').click();
    await page.waitForSelector('.settings');
    await page.locator('.settings .setrow').nth(0).click();
    await page.waitForTimeout(500);
    const del = page.locator('.settings button', { hasText: /Delete all|सब/ }).first();
    if (await del.count()) {
      await del.click();
      await shot('confirm-delete-all');
      await chain('confirm', cfg.w / 2, 60);
    } else report.push(`## ${key} no Delete all button`);
  });
  await shot('end');
  const errs = L.errors.filter((e) => !/Transition was skipped|vibrate/.test(e));
  report.push(`## ${key} page errors: ${errs.length} ${errs.join(' | ').slice(0, 300)}`);
  await L.close();
}

for (const k of pick) await run(k);
fs.writeFileSync(path.join(OUT, 'probe.txt'), report.join('\n\n') + '\n');
app.stop();
console.log('done');
