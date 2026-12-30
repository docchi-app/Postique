#!/usr/bin/env node
/*
 * Editor v2 (direction A) geometry: AC1 (preview floor, never covered), AC2 (detents, drag, flick, close threshold, back), AC4 (keyboard at 360x640).
 * Run against a built site: npm run build && npm run preview -- --port 4173, then  node qa/editor-v2.mjs   (env URL, default http://localhost:4173)
 */
import './shell-on.mjs';
import { openOld } from './drafts-lib.mjs';
import { createRequire } from 'node:module';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4173';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
const errors = [];

async function open(w, h, card, lang = 'en') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  await page.goto(url);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l)), lang);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(900);
  // A number is the card's place in Home (names are in the page language).
  if (card === 'Wrapped') {
    await openOld(page, 'w0-wrapped'); // no longer offered: opens from an old draft of it
    await page.waitForTimeout(300);
    return { ctx, page };
  }
  const c = typeof card === 'number' ? page.locator('.grid .card').nth(card) : page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: card }) }).first();
  await c.scrollIntoViewIfNeeded();
  await c.click();
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(1500);
  return { ctx, page };
}
const rect = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom } : null; }, sel);
const settle = (page, ms = 800) => page.waitForTimeout(ms);
const CARD = '.v2-prev .preview';
/** Pull the sheet header from its centre by dy px over steps, optionally fast (flick). */
async function dragHead(page, dy, { ms = 400, hold = true } = {}) {
  const r = await rect(page, '.a-head');
  const x = r.x + r.w / 2 - 60;
  const y = r.y + r.h / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const n = 8;
  for (let i = 1; i <= n; i++) {
    await page.mouse.move(x, y + (dy * i) / n);
    await page.waitForTimeout(ms / n);
  }
  return { up: async () => { await page.mouse.up(); await settle(page); }, probe: async () => ({ card: await rect(page, CARD), sheet: await rect(page, '.a-sheet') }) };
}
const detentOf = (page) => page.evaluate(() => (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? (document.querySelector('.editor.v2.is-open') ? '?' : 'closed'));

/** No zoom with the keyboard up: no transform scale above 1 on the card or its wrapper, and the whole card sits inside the stage (shrinks, never crops). */
async function noZoom(page, tag) {
  const r = await page.evaluate((card) => {
    const scale = (el) => { const t = getComputedStyle(el).transform; if (!t || t === 'none') return 1; const m = new DOMMatrix(t); return Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)); };
    const c = document.querySelector(card);
    const wrap = document.querySelector('.v2-prev');
    const fit = document.querySelector('.v2-fit').getBoundingClientRect();
    const cr = wrap.getBoundingClientRect(); // the wrapper: a carousel slide is cropped by design inside it
    return { sc: Math.max(scale(c), scale(wrap)), inside: cr.top >= fit.top - 1 && cr.bottom <= fit.bottom + 1 && cr.left >= -1 && cr.right <= innerWidth + 1 };
  }, CARD);
  check(`${tag}: no transform scale > 1 on the card`, r.sc <= 1.001, `scale ${r.sc.toFixed(3)}`);
  check(`${tag}: the whole card is visible (not cropped)`, r.inside);
}

/** AC1: the preview is never smaller than 60 % (65 % on a 360 px phone) of today's card height. */
const previewFloor = (h, narrow) => {
  const today = Math.min(0.58 * h, 640);
  return { today, need: (narrow ? 0.65 : 0.6) * today - 1 };
};

async function floors(w, h, narrow) {
  const { ctx, page } = await open(w, h, 'Photo dump story');
  const { today, need } = previewFloor(h, narrow);
  const tag = `${w}x${h}`;
  const half = await rect(page, CARD);
  check(`${tag} story half: preview ≥ ${narrow ? 65 : 60}% of today's (${Math.round(today)})`, half.h >= need, `${Math.round(half.h)}px = ${Math.round((half.h / today) * 100)}%`);
  const sh = await rect(page, '.a-sheet');
  check(`${tag} half: sheet below the card`, sh.y >= half.b - 0.5, `gap ${Math.round(sh.y - half.b)}`);
  await page.click('.a-head .a-exp:not(.a-q)');
  await settle(page);
  const full = await rect(page, CARD);
  const shf = await rect(page, '.a-sheet');
  check(`${tag} story full: preview ≥ ${narrow ? 65 : 60}% of today's`, full.h >= need, `${Math.round(full.h)}px = ${Math.round((full.h / today) * 100)}%`);
  check(`${tag} full: sheet below the card`, shf.y >= full.b - 0.5, `gap ${Math.round(shf.y - full.b)}`);
  check(`${tag} full: Preview-as row hidden`, !(await page.locator('.a-row').count()), '');
  check(`${tag} full: ↻ in the header`, (await page.locator('.v2-top [aria-label="Replay"]').count()) === 1);
  // closed
  await page.click('.v2-tool.on');
  await settle(page);
  const closed = await rect(page, CARD);
  check(`${tag} closed: preview bigger than half`, closed.h > half.h, `${Math.round(closed.h)}px`);
  await ctx.close();
}
await floors(390, 844, false);
await floors(412, 915, false);
await floors(360, 640, true);

// AC1 + AC9 (S6): at the half detent every tool shows its first full row and keeps the preview floor; en + hi, a story and a carousel.
async function halfFit(w, h, narrow, lang, card, nm, tools) {
  const { ctx, page } = await open(w, h, card, lang);
  const { need } = previewFloor(h, narrow);
  const bar = await page.locator('.v2-tool').count();
  check(`${w}x${h} ${lang} ${nm}: the bar has its ${tools.length} tools`, bar === tools.length, `${bar}`);
  for (const [i, t] of tools.entries()) {
    if (i > 0) await page.locator('.v2-tool').nth(i).tap();
    await page.waitForTimeout(600);
    const on = await page.locator('.a-sheet').getAttribute('data-tool');
    check(`${w}x${h} ${lang} ${nm}: tool ${i + 1} is ${t}`, on === t.toLowerCase(), on ?? 'no sheet');
    const r = await page.evaluate(() => {
      const sh = document.querySelector('.a-sheet');
      const sc = document.querySelector('.a-scroll');
      const bottom = sc.getBoundingClientRect().bottom + 0.5;
      // Words: the first field. Type (B-041): the style row; Type half scrolls on purpose, the row after it must peek (below). Others: the body must not overflow.
      const isType = sh.dataset.tool === 'type';
      const f = sh.dataset.tool === 'words' ? document.querySelector('.a-sheet .fields label.field') : isType ? document.querySelector('.a-sheet .tstyles') : null;
      const next = isType ? document.querySelector('.a-sheet .type-opts .seg-row, .a-sheet .type-opts .tblock') : null;
      const overflow = Math.max(0, sc.scrollHeight - sc.clientHeight);
      return {
        over: f ? Math.round(f.getBoundingClientRect().bottom - bottom) : overflow,
        // Type half: how much of the next row shows under the first one (B-041 AC5: at least 24 px, a fade at the bottom edge, or the body fits whole).
        peek: next ? Math.round(Math.min(bottom, next.getBoundingClientRect().bottom) - Math.max(f.getBoundingClientRect().bottom, next.getBoundingClientRect().top)) : null,
        overflow,
        fade: sh.hasAttribute('data-more'), // the bottom-edge fade the half sheet shows while a scrolling body has more below
      };
    });
    const ch = (await rect(page, CARD)).h;
    const peekOk = r.peek === null || r.overflow === 0 || r.peek >= 24 || r.fade;
    check(`${w}x${h} ${lang} ${nm} ${t} half: first row fits${r.peek === null ? '' : ', more below shows (peek ≥ 24 px or the fade)'}, preview ≥ floor`, (await detentOf(page)) === 'half' && r.over <= 1 && peekOk && ch >= need, `over ${r.over}px${r.peek === null ? '' : ', peek ' + r.peek + 'px'}, card ${Math.round(ch)} ≥ ${Math.round(need)}`);
  }
  await ctx.close();
}
// Cards by name (Home's order changes), each with the tools its design has: a design with one accent has no Colour, one without words no Words or Type.
const ALL = ['Photos', 'Words', 'Look', 'Colour', 'Type'];
const NO_COLOUR = ['Photos', 'Words', 'Look', 'Type'];
for (const lang of ['en', 'hi']) {
  for (const [card, nm, tools] of [
    ['Photo dump story', 'story', ALL],
    ['Closer', 'story without words', ['Photos', 'Look']],
    ['Till the lights came on', 'carousel', NO_COLOUR],
    ['Everyone stayed', 'second carousel', NO_COLOUR],
    ['Scrapbook page', 'scrapbook', ALL],
  ]) {
    const name = (lang === 'hi' && { 'Photo dump story': 'फ़ोटो डंप स्टोरी', 'Scrapbook page': 'स्क्रैपबुक पेज' }[card]) || card;
    await halfFit(360, 640, true, lang, name, nm, tools);
    await halfFit(390, 844, false, lang, name, nm, tools);
  }
}

// AC2: drag behaviour at 390x844.
{
  const { ctx, page } = await open(390, 844, 'Photo dump story');
  const tag = '390x844 drag';
  const base = await rect(page, CARD);
  // slow drag up half-way: the card never overlaps the sheet, the sheet stays clamped
  const dr = await dragHead(page, -150, { ms: 500 });
  let p = await dr.probe();
  check(`${tag}: card above sheet mid-drag`, p.sheet.y >= p.card.b - 0.5, `gap ${Math.round(p.sheet.y - p.card.b)}`);
  check(`${tag}: card shrinks with the finger`, p.card.h < base.h, `${Math.round(base.h)}→${Math.round(p.card.h)}`);
  await dr.up();
  check(`${tag}: pull past half-way lands on full`, (await detentOf(page)) === 'full');
  // overshoot is clamped (0.3x rubber-band, ≤6 px past the detent)
  const sFull = await rect(page, '.a-sheet');
  const d2 = await dragHead(page, -300, { ms: 500 });
  p = await d2.probe();
  check(`${tag}: drag clamped at full (rubber-band ≤ 8 px)`, sFull.y - p.sheet.y <= 8, `${Math.round(sFull.y - p.sheet.y)}px past`);
  await d2.up();
  // short pull down from full is a snap back; long goes to half
  const d3 = await dragHead(page, 120, { ms: 500 });
  await d3.up();
  check(`${tag}: pull down from full → half`, (await detentOf(page)) === 'half');
  // close from half: 40 px slow = stays; 90 px = closes; fast flick of 40 px = closes
  const d4 = await dragHead(page, 40, { ms: 600 });
  await d4.up();
  check(`${tag}: 40 px slow pull from half does not close`, (await detentOf(page)) === 'half');
  const d5 = await dragHead(page, 200, { ms: 600 });
  await d5.up();
  check(`${tag}: a long pull (200 px) from half closes`, (await detentOf(page)) === 'closed');
  await page.click('.v2-tool:nth-child(1)');
  await settle(page);
  const d6 = await dragHead(page, 70, { ms: 40 });
  await d6.up();
  check(`${tag}: fast flick of 70 px from half closes`, (await detentOf(page)) === 'closed');
  await ctx.close();
}

// AC2: body pull-down at scrollTop 0 collapses (touch), and Android back goes full → half → closed.
{
  const { ctx, page } = await open(390, 844, 'Photo dump story');
  await page.click('.a-head .a-exp:not(.a-q)');
  await settle(page);
  check('back: starts full', (await detentOf(page)) === 'full');
  const back = async () => (await page.evaluate(() => history.back()), await settle(page, 600));
  await back();
  check('back: full → half', (await detentOf(page)) === 'half');
  await back();
  check('back: half → closed', (await detentOf(page)) === 'closed');
  await back();
  check('back: closed → leaves the editor', (await page.locator('.editor.v2').count()) === 0 || (await page.locator('.discard, [aria-label="Discard your changes?"], .grid .card').count()) > 0);
  await ctx.close();
}

// AC4: keyboard at 360x640 (≈290 px): the header hides, the card never zooms (fits the room, no scale above 1), ring + pulse on the box, ✓ in the field row.
{
  const { ctx, page } = await open(360, 640, 'Photo dump story');
  await page.click('.v2-tool:nth-child(2)');
  await settle(page);
  const before = await rect(page, CARD);
  const cdp = await ctx.newCDPSession(page);
  await page.locator('.a-sheet input, .a-sheet textarea').first().focus();
  // a soft keyboard of 290 px: shrink the visual viewport the way Chrome does
  await page.setViewportSize({ width: 360, height: 350 });
  await settle(page, 900);
  check('360x640 keyboard: header hidden', !(await page.locator('.v2-top').isVisible()));
  check('360x640 keyboard: ✓ in the field row', (await page.locator('.a-sheet .wdone').count()) === 1);
  await noZoom(page, '360x640 keyboard');
  check('360x640 keyboard: active box outlined', (await page.locator('.v2-outline').count()) === 1);
  const inView = await page.evaluate(() => { const i = document.activeElement; const r = i?.getBoundingClientRect(); return !!r && r.bottom <= innerHeight && r.top >= 0; });
  check('360x640 keyboard: the field stays in view', inView);
  void cdp;
  void before;
  await ctx.close();
}
// AC2/AC3: carousel with the keyboard up: focusing words on slide 3 scrolls the strip there (no zoom), the card stays put while typing, the ring follows.
{
  const { ctx, page } = await open(390, 844, 'Wrapped');
  await page.click('.v2-tool:nth-child(2)');
  await settle(page);
  const inputs = page.locator('.a-sheet input, .a-sheet textarea');
  const n = await inputs.count();
  const chip = async (i) => (await page.evaluate(() => document.querySelector('.v2-prev')?.dataset.slide)) === String(i); // the chips row is hidden with the keyboard up
  await inputs.first().focus();
  await page.setViewportSize({ width: 390, height: 500 });
  await settle(page, 900);
  await noZoom(page, 'carousel keyboard');
  check('carousel keyboard: starts on slide 1', await chip(0));
  const r0 = await rect(page, CARD);
  let at = -1;
  for (let i = 0; i < n && at < 0; i++) {
    await inputs.nth(i).focus();
    await settle(page, 700);
    if (await chip(2)) at = i;
  }
  check('carousel keyboard: a field on slide 3 scrolls the strip to slide 3', at > 0, `field ${at}`);
  await settle(page, 700);
  const r1 = await rect(page, CARD);
  await noZoom(page, 'carousel keyboard, other slide');
  check('carousel keyboard: card does not move or resize when switching field', Math.abs(r1.y - r0.y) < 1 && Math.abs(r1.h - r0.h) < 1 && Math.abs(r1.x - r0.x) < 1, `dy ${Math.round(r1.y - r0.y)} dh ${Math.round(r1.h - r0.h)}`);
  check('carousel keyboard: the slide chips row is hidden (more room for the card)', (await page.locator('.v2-pager').count()) === 0);
  const stat = await page.locator('.wstat').textContent();
  check('carousel keyboard: "Line n of m" (+ a note only when the words are cut or made smaller) under the field', /^Line \d+ of \d+( · (Too long: end is cut off|Made smaller to fit))?$/.test((stat ?? '').trim()), stat ?? '');
  const ff = await page.evaluate(() => getComputedStyle(document.querySelector('.field.cur input, .field.cur textarea')).fontFamily);
  check('carousel keyboard: Original pack keeps the app input font (no Anton stand-in)', !/Anton/.test(ff), ff);
  check('carousel keyboard: ring on the active words, once-pulse element present', (await page.locator('.v2-outline .v2-ping').count()) === 1);
  const before = await rect(page, CARD);
  await page.keyboard.type('ab');
  await settle(page, 600);
  const after = await rect(page, CARD);
  check('carousel keyboard: typing does not shift the card', Math.abs(after.y - before.y) < 1 && Math.abs(after.h - before.h) < 1);
  check('carousel keyboard: the strip stays on its slide while typing (no scroll per keystroke)', await chip(2));
  await ctx.close();
}
// O1: no Save button in the editor; Preview opens the full-screen preview and its actions open the Save sheet on top.
{
  const { ctx, page } = await open(390, 844, 'Photo dump story');
  check('header has Preview and ↻, no Save button', (await page.locator('.v2-top .v2-preview').count()) === 1 && (await page.locator('.v2-top [aria-label="Replay"]').count()) === 1 && (await page.locator('.v2-top').getByText(/^Save$/).count()) === 0);
  await page.locator('.v2-preview').tap();
  await page.waitForTimeout(700);
  check('Preview opens full screen', (await page.locator('.pv').count()) === 1);
  const pvr = await rect(page, '.pv');
  check('Preview covers the screen', pvr.w >= 389 && pvr.h >= 843);
  check('Preview has Story·Status·Reels', (await page.locator('.pv .fmt-b').count()) >= 3);
  await page.locator('.pv-actions .primary').tap();
  await anyway(page);
  await page.waitForTimeout(900);
  const top = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 40)?.closest('.sheet-wrap, .pv')?.className ?? '');
  check('Save sheet opens above the Preview', /sheet-wrap/.test(top), top);
  await ctx.close();
}
check('0 console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
