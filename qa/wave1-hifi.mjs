#!/usr/bin/env node
/*
 * Phone-framed screenshots and videos from the REAL app (Home Personal | Creator, each wave-1 editor, post previews),
 * driven in a phone-sized browser and framed with an Android status bar and nav bar.
 *
 *   node qa/wave1-hifi.mjs OUTDIR        (URL = the app, best a built site: npm run build && npx vite preview; HARNESS_URL = the dev server for the frames, default URL)
 *
 * Writes (deviceScaleFactor 2):
 *   home-personal-top.jpg, home-personal-scrolled.jpg, home-creator-top.jpg, home-personal-hindi.jpg  (390 × 844 phone)
 *   editor-<template>.jpg   each wave-1 editor on its default look; editor-<template>-looks.jpg the Look tool with its Layout chips (templates with look chips)
 *   (editor v2: leaving the editor is its back arrow, because the browser's back first closes the open tool sheet)
 *   home-lowend-360.jpg                                                                             (360 × 800, 3-button nav)
 *   home-split.webm   switching tabs, scrolling, opening a wave-1 card and coming back
 *   swipe-<template>.webm   the live preview swiped through the slides of a carousel
 *   post-<template>.jpg   each wave-1 hero slide as a feed post (generic feed UI, no app logos) in the same phone frame
 */
import './shell-on.mjs';
import { openOld } from './drafts-lib.mjs';
import { createRequire } from 'node:module';
import { mkdirSync, renameSync, rmSync, writeFileSync, statSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/wave1-hifi.mjs OUTDIR');
mkdirSync(out, { recursive: true });
const url = process.env.URL || 'http://localhost:5173';
// The frames and the post previews are drawn on the QA harness page, which only the dev server serves (a built site has no qa/).
const harness = process.env.HARNESS_URL || url;
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });

/** Phone: total size, status bar and nav bar heights (CSS px), nav style. */
const PHONE = { w: 390, h: 844, status: 32, nav: 24, navKind: 'gesture' };
const LOW = { w: 360, h: 800, status: 24, nav: 48, navKind: 'buttons' };

async function newPage(ph, video) {
  const ctx = await browser.newContext({
    viewport: { width: ph.w, height: ph.h - ph.status - ph.nav },
    deviceScaleFactor: video ? 1 : 2,
    isMobile: true,
    hasTouch: true,
    ignoreHTTPSErrors: true,
    // Stills: carousel cards then hold slide 1 (the cover) until their first pan at 2.4 s; shots are taken before it.
    ...(video ? {} : { reducedMotion: 'reduce' }),
    ...(video ? { recordVideo: { dir: out + '/.video', size: { width: ph.w, height: ph.h - ph.status - ph.nav } } } : {}),
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  return { ctx, page };
}
const settle = (page, ms = 1200) => page.waitForTimeout(ms);
const cardNamed = (page, name) => page.locator('.card', { has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first();
// Templates Home no longer offers open from an old draft of them.
const OLD = { Trip: 'w1-trip', Besties: 'w1-besties', 'Scrapbook page': 'w1-scrapbook' };
const openShown = (page, name) => (OLD[name] ? openOld(page, OLD[name]) : cardNamed(page, name).click());
async function openHome(page) {
  await page.goto(url + '/');
  await page.evaluate(() => (localStorage.clear(), localStorage.setItem('postique.guide.skip', '1'), localStorage.setItem('postique.lang', 'en')));
  await page.reload();
  await page.waitForSelector('.split');
  await page.evaluate(() => document.fonts.ready);
  await settle(page, 1800);
}

// One page (not recorded) that frames screenshots: status bar, the shot, nav bar, rounded corners.
const { page: framer } = await newPage(PHONE, false);
await framer.goto(harness + '/qa/harness.html');
await framer.waitForFunction(() => window.qa);
async function frame(png, ph, name, kb = 420) {
  const d = await framer.evaluate(
    async ({ b64, ph, kb }) => {
      const img = await new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, src: 'data:image/png;base64,' + b64 }));
      const s = 2;
      const pad = 24;
      const c = document.createElement('canvas');
      c.width = ph.w * s + pad * 2;
      c.height = ph.h * s + pad * 2;
      const g = c.getContext('2d');
      g.fillStyle = '#2a2a2e';
      g.fillRect(0, 0, c.width, c.height);
      g.save();
      g.translate(pad, pad);
      g.beginPath();
      g.roundRect(0, 0, ph.w * s, ph.h * s, 40 * s);
      g.clip();
      g.fillStyle = '#0b0b0c';
      g.fillRect(0, 0, ph.w * s, ph.h * s);
      g.drawImage(img, 0, ph.status * s, ph.w * s, (ph.h - ph.status - ph.nav) * s);
      // Status bar: time left, signal / wifi / battery right.
      g.fillStyle = '#f5f5f5';
      g.font = `600 ${14 * s}px Geist, system-ui, sans-serif`;
      g.textBaseline = 'middle';
      const cy = (ph.status / 2) * s;
      g.fillText('9:41', 20 * s, cy);
      let x = (ph.w - 20) * s;
      // battery
      g.strokeStyle = '#f5f5f5';
      g.lineWidth = 1.2 * s;
      g.strokeRect(x - 22 * s, cy - 5.5 * s, 20 * s, 11 * s);
      g.fillRect(x - 20.5 * s, cy - 4 * s, 13 * s, 8 * s);
      g.fillRect(x - 1.5 * s, cy - 2.5 * s, 2 * s, 5 * s);
      x -= 32 * s;
      // wifi
      g.beginPath();
      for (let r = 3; r <= 9; r += 3) {
        g.moveTo(x + Math.cos(-Math.PI * 0.75) * r * s, cy + 4 * s + Math.sin(-Math.PI * 0.75) * r * s);
        g.arc(x, cy + 4 * s, r * s, -Math.PI * 0.75, -Math.PI * 0.25);
      }
      g.stroke();
      x -= 22 * s;
      // signal
      for (let i = 0; i < 4; i++) g.fillRect(x + i * 4 * s, cy + (4 - i * 3) * s, 3 * s, (2 + i * 3) * s);
      // Nav bar.
      const ny = (ph.h - ph.nav) * s;
      g.fillStyle = '#0b0b0c';
      g.fillRect(0, ny, ph.w * s, ph.nav * s);
      g.fillStyle = '#f5f5f5';
      g.strokeStyle = '#f5f5f5';
      if (ph.navKind === 'gesture') {
        g.beginPath();
        g.roundRect((ph.w / 2 - 54) * s, ny + (ph.nav / 2 - 2) * s, 108 * s, 4 * s, 2 * s);
        g.fill();
      } else {
        const my = ny + (ph.nav / 2) * s;
        g.lineWidth = 1.6 * s;
        // back, home, recents
        g.beginPath();
        g.moveTo((ph.w * 0.25 + 6) * s, my - 7 * s);
        g.lineTo((ph.w * 0.25 - 6) * s, my);
        g.lineTo((ph.w * 0.25 + 6) * s, my + 7 * s);
        g.closePath();
        g.stroke();
        g.beginPath();
        g.arc((ph.w * 0.5) * s, my, 7 * s, 0, Math.PI * 2);
        g.stroke();
        g.strokeRect((ph.w * 0.75 - 6) * s, my - 6 * s, 12 * s, 12 * s);
      }
      g.restore();
      for (let q = 0.92; q > 0.4; q -= 0.04) {
        const u = c.toDataURL('image/jpeg', q);
        if ((u.length - 23) * 0.75 <= kb * 1024) return u;
      }
      return c.toDataURL('image/jpeg', 0.4);
    },
    { b64: png.toString('base64'), ph, kb },
  );
  const buf = Buffer.from(d.split(',')[1], 'base64');
  writeFileSync(`${out}/${name}`, buf);
  console.log(`${name} ${Math.round(buf.length / 1024)} kB`);
}

// ── Screenshots on the 390 × 844 phone.
{
  const { ctx, page } = await newPage(PHONE, false);
  await openHome(page);
  await frame(await page.screenshot(), PHONE, 'home-personal-top.jpg');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await settle(page, 1600);
  await frame(await page.screenshot(), PHONE, 'home-personal-scrolled.jpg');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('.split button:nth-of-type(2)');
  await settle(page, 1600);
  await frame(await page.screenshot(), PHONE, 'home-creator-top.jpg');
  // Hindi Home.
  await page.click('.split button:nth-of-type(1)');
  await page.evaluate(() => (localStorage.setItem('postique.lang', 'hi')));
  await page.reload();
  await page.waitForSelector('.split');
  await settle(page, 1800);
  await frame(await page.screenshot(), PHONE, 'home-personal-hindi.jpg');
  await page.evaluate(() => (localStorage.setItem('postique.lang', 'en')));
  await page.reload();
  await page.waitForSelector('.split');
  await settle(page, 1200);
  // Each wave-1 editor with the real draw code, on its default look; templates with look chips also get the Layout tab.
  const EDITORS = [
    ['Trip', 'trip', 'personal', false],
    ['Birthday', 'birthday', 'personal', false],
    ['Besties', 'besties', 'personal', false],
    ['Scrapbook page', 'scrapbook', 'personal', true],
    ['Festive card', 'festive', 'personal', true],
    ['Before / after', 'beforeafter', 'creator', true],
  ];
  for (const [name, short, side, looks] of EDITORS) {
    await page.click(`.split button:nth-of-type(${side === 'personal' ? 1 : 2})`);
    await settle(page, 1200);
    await openShown(page, name);
    await page.waitForSelector('.home', { state: 'detached' });
    await settle(page, 3200);
    await frame(await page.screenshot(), PHONE, `editor-${short}.jpg`);
    if (looks) {
      await page.locator('.v2-bar .v2-tool:nth-child(3)').click(); // Look = Layout + Filter; the Layout | Filter chips switch at the half detent
      await settle(page, 900);
      const sub = page.locator('.a-sheet [role=tab]').filter({ hasText: /layout/i });
      if ((await sub.count()) && (await sub.first().getAttribute('aria-selected')) !== 'true') await sub.first().click();
      await settle(page, 500);
      await page.locator('.layouts').scrollIntoViewIfNeeded();
      await settle(page, 300);
      await frame(await page.screenshot(), PHONE, `editor-${short}-looks.jpg`);
    }
    await page.locator('.v2-top .v2-back').click();
    await page.waitForSelector('.split');
    await settle(page, 900);
  }
  await ctx.close();
}
// ── Low-end check: 360 × 800, 3-button nav.
{
  const { ctx, page } = await newPage(LOW, false);
  await openHome(page);
  await frame(await page.screenshot(), LOW, 'home-lowend-360.jpg');
  await ctx.close();
}
// ── Screen recording (content area, 1×): switch tabs, scroll, open a card, back.
{
  const { ctx, page } = await newPage(PHONE, true);
  await openHome(page);
  const scroll = async (to) => {
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'smooth' }), to);
    await settle(page, 1400);
  };
  await scroll(900);
  await scroll(2000);
  await scroll(0);
  await page.click('.split button:nth-of-type(2)');
  await settle(page, 1500);
  await scroll(900);
  await scroll(0);
  await page.click('.split button:nth-of-type(1)');
  await settle(page, 1200);
  await cardNamed(page, 'Birthday').click();
  await settle(page, 3000);
  await page.locator('.v2-top .v2-back').click();
  await settle(page, 1500);
  const v = page.video();
  await ctx.close();
  const p = await v.path();
  renameSync(p, `${out}/home-split.webm`);
  console.log(`home-split.webm ${Math.round(statSync(`${out}/home-split.webm`).size / 1024)} kB`);
  rmSync(out + '/.video', { recursive: true, force: true });
}

// ── Swipe videos: the live preview of a carousel dragged through its slides.
for (const [name, short] of [['Trip', 'trip'], ['Besties', 'besties']]) {
  const { ctx, page } = await newPage(PHONE, true);
  await openHome(page);
  await openShown(page, name);
  await page.waitForSelector('.home', { state: 'detached' });
  await settle(page, 2500);
  const box = await page.locator('.editor.v2 .v2-prev canvas').first().boundingBox();
  const y = box.y + box.height / 2;
  const drag = async (from, to) => {
    await page.mouse.move(box.x + box.width * from, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, y, { steps: 14 });
    await page.mouse.up();
    await settle(page, 1100);
  };
  for (let i = 0; i < 4; i++) await drag(0.85, 0.15);
  for (let i = 0; i < 4; i++) await drag(0.15, 0.85);
  const v = page.video();
  await ctx.close();
  renameSync(await v.path(), `${out}/swipe-${short}.webm`);
  console.log(`swipe-${short}.webm ${Math.round(statSync(`${out}/swipe-${short}.webm`).size / 1024)} kB`);
  rmSync(out + '/.video', { recursive: true, force: true });
}

// ── Post previews: each wave-1 hero slide in a generic feed post, in the phone frame.
{
  const { ctx, page } = await newPage(PHONE, false);
  await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
  await page.goto(harness + '/qa/harness.html');
  await page.waitForFunction(() => window.qa);
  await page.evaluate(() => window.qa.init());
  await page.evaluate(() => window.qa.loadSamples());
  // The harness page has no viewport meta: without it a mobile browser lays out at 980 px and the feed UI shrinks.
  await page.evaluate(() => document.head.append(Object.assign(document.createElement('meta'), { name: 'viewport', content: 'width=device-width, initial-scale=1' })));
  const POSTS = [
    ['w1-scrapbook', 'scrapbook', 'lore of my life, vol. 1 ✨ tag who was there'],
    ['w1-trip', 'trip', 'long weekend tha, poora trip kar diya 🏔️ swipe for the route'],
    ['w1-besties', 'besties', 'yeh log hi meri family hai (unfortunately)'],
    ['w1-birthday', 'birthday', 'birthday week chal raha hai, sab maaf hai 🎂'],
    ['w1-beforeafter', 'beforeafter', 'pehle vs baad: farak khud dekh lo. DM for bookings'],
    ['w1-festive', 'festive', 'lohri di lakh lakh vadhaiyan 🔥'],
  ];
  for (const [id, short, caption] of POSTS) {
    const pages = await page.evaluate((id) => {
      const d = window.qa.drafts().find((x) => x.id === id);
      return d.layouts[0]?.pages ?? d.pages;
    }, id);
    await page.evaluate(
      async ({ id, caption, pages }) => {
        const src = window.qa.shot({ id, scale: 2 });
        const img = await new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, src }));
        const c = document.createElement('canvas');
        c.width = 720;
        c.height = 900;
        c.getContext('2d').drawImage(img, 0, 0, 720, 900, 0, 0, 720, 900);
        const icon = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#f5f5f5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
        const heart = icon('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>');
        const bubble = icon('<path d="M20 12a8 8 0 1 1-3.3-6.5A8 8 0 0 1 20 12z"/><path d="M20 20l-2.6-2.6"/>');
        const send = icon('<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>');
        const save = icon('<path d="M6 3h12v18l-6-4-6 4z"/>');
        const dots = pages > 1 ? `<div class="pp-dots">${Array.from({ length: pages }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : '';
        document.body.innerHTML = `
          <style>
            body { margin:0; background:#0b0b0c; color:#f5f5f5; font-family: Geist, 'Anek Devanagari', system-ui, sans-serif; }
            .pp-top { display:flex; align-items:center; justify-content:space-between; height:52px; padding:0 14px; font-weight:700; font-size:20px; }
            .pp-top span { font-family: 'Instrument Serif', serif; font-style: italic; font-weight: 400; font-size: 26px; }
            .pp-head { display:flex; align-items:center; gap:10px; padding:8px 12px; font-size:14px; font-weight:600; }
            .pp-av { width:32px; height:32px; border-radius:50%; background:linear-gradient(135deg,#d7ff3d,#5ccfc6); }
            .pp-head .more { margin-left:auto; letter-spacing:2px; color:#a1a1a6; }
            .pp-img { position:relative; }
            .pp-img img { display:block; width:100%; }
            .pp-count { position:absolute; top:12px; right:12px; background:rgba(0,0,0,.6); border-radius:999px; font-size:12px; font-weight:600; padding:4px 9px; }
            .pp-act { display:flex; gap:16px; padding:10px 12px 6px; align-items:center; position:relative; }
            .pp-act .sv { margin-left:auto; }
            .pp-dots { position:absolute; left:50%; transform:translateX(-50%); display:flex; gap:4px; }
            .pp-dots i { width:6px; height:6px; border-radius:50%; background:#4a4a50; }
            .pp-dots i.on { background:#5ca8ff; }
            .pp-cap { padding:2px 12px; font-size:14px; line-height:1.4; }
            .pp-cap b { margin-right:6px; }
            .pp-meta { padding:6px 12px; font-size:13px; color:#a1a1a6; }
            .pp-next { margin-top:14px; padding:8px 12px; display:flex; align-items:center; gap:10px; font-size:14px; font-weight:600; opacity:.5; }
          </style>
          <div class="pp-top"><span>feed</span>${heart}</div>
          <div class="pp-head"><div class="pp-av"></div>you<span class="more">•••</span></div>
          <div class="pp-img"><img src="${c.toDataURL('image/jpeg', 0.92)}">${pages > 1 ? `<span class="pp-count">1/${pages}</span>` : ''}</div>
          <div class="pp-act">${heart}${bubble}${send}${dots}<span class="sv">${save}</span></div>
          <div class="pp-meta">128 likes</div>
          <div class="pp-cap"><b>you</b>${caption}</div>
          <div class="pp-meta">View all 24 comments</div>
          <div class="pp-next"><div class="pp-av"></div>a friend</div>`;
        await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = r)))));
      },
      { id, caption, pages },
    );
    await settle(page, 300);
    await frame(await page.screenshot(), PHONE, `post-${short}.jpg`, 360);
  }
  await ctx.close();
}
await browser.close();
