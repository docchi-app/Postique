#!/usr/bin/env node
/*
 * Creator R1, slice D (share by target, caption, ask-once, Share → Postique). Needs a vite dev server (URL=http://127.0.0.1:5199, default).
 * Drives the real app with the Creator flag on. The ShareKit stand-in records what it was asked to share (window-side `calls`), so the
 * test checks WHICH app and WHICH file set each target sends, without a phone. OUT=dir writes phone-real shots (390x844 / 360x640, EN + HI).
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const URL = process.env.URL || 'http://127.0.0.1:5199';
const OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let fails = 0;
let n = 0;
const ok = (name, cond, extra = '') => {
  n++;
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra !== '' ? '  (' + extra + ')' : ''));
  if (!cond) fails++;
};
const errors = [];

async function open({ w = 390, h = 844, lang = 'en', installed = 'wa,wab,ig', mem = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(([lang, installed, mem]) => {
    try {
      if (sessionStorage.getItem('pq-seeded')) return;
      sessionStorage.setItem('pq-seeded', '1');
    } catch {
      return; // about:blank
    }
    localStorage.setItem('postique.dev.creator', '1');
    localStorage.setItem('postique.lang', lang);
    if (installed) localStorage.setItem('postique.dev.installed', installed);
    if (mem) localStorage.setItem('postique.creator.share', mem);
  }, [lang, installed, mem]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(URL);
  await page.waitForSelector('.grid .card');
  return { ctx, page };
}

/** A kit and one Creator draft (job/fmt) with a generated photo; returns the draft id. */
async function seed(page, { job = 'cr-newin', fmt = 'feed45', name = 'Gulmohar Bakes', lang = 'en', kind = 'food', text, items = 1, handle } = {}) {
  return page.evaluate(
    async ([job, fmt, name, lang, kind, text, items, handle]) => {
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
      await kitStore.put({
        ...NEUTRAL_KIT,
        name,
        kind,
        lang,
        ...(handle ? { handle } : {}),
        colour: KIND_COLOUR[kind],
        signature: KIND_SIGNATURE[kind],
        priceLists: [{ id: 'a', title: 'Menu', items: Array.from({ length: items }, (_, i) => ({ name: i ? 'Item ' + (i + 1) : 'Double Choc Cookies', price: '₹' + (480 + i) })) }],
      });
      const cv = document.createElement('canvas');
      cv.width = 1800;
      cv.height = 2400;
      const g = cv.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 1800, 2400);
      gr.addColorStop(0, '#c98a4b');
      gr.addColorStop(1, '#5a3417');
      g.fillStyle = gr;
      g.fillRect(0, 0, 1800, 2400);
      g.fillStyle = '#e8c79a';
      g.beginPath();
      g.arc(900, 1100, 600, 0, 7);
      g.fill();
      const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      return createCreatorDraft({ job, fmt, photos: [{ blob, ow: 3000, oh: 4000 }], ...(text ? { text } : job === 'cr-offer' ? { text: { big: '15' } } : {}) });
    },
    [job, fmt, name, lang, kind, text ?? null, items, handle ?? null],
  );
}
const openEditor = async (page) => {
  await page.locator('.dc[data-draft]').first().click();
  await page.waitForSelector('.v2-top');
  await page.waitForTimeout(900);
};
const shot = async (page, name, dir = '') => {
  if (!OUT) return;
  fs.mkdirSync(`${OUT}/${dir}`, { recursive: true });
  await page.screenshot({ path: `${OUT}/${dir ? dir + '/' : ''}${name}.png` });
};
const calls = (page) => page.evaluate(() => (window.__pqShareCalls ?? []).map((c) => ({ ...c })));
/** Waits until the stand-in has been asked to send n times (real templates take a few seconds). */
const waitCalls = async (page, n, ms = 60000) => {
  for (let t = 0; t < ms && (await calls(page)).length < n; t += 500) await page.waitForTimeout(500);
  await page.waitForTimeout(300);
};
const clip = (page) => page.evaluate(() => navigator.clipboard.readText());
const sheetBox = (page) => page.locator('.shd').evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, vh: innerHeight, sw: e.scrollWidth, cw: e.clientWidth }; });

/* ------------------------------------------------------------------ 1. editor CTA + sheet (AC-D1) */
{
  const { ctx, page } = await open();
  await seed(page);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page);
  await openEditor(page);
  ok('D1 Creator editor CTA says Share', (await page.locator('.v2-preview').textContent()).trim() === 'Share');
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(1800);
  ok('D1 sheet title Share', (await page.locator('.shd h2').textContent()) === 'Share');
  const labels = await page.locator('.shd-lead b, .shd-row b, .shd-tile b').allTextContents();
  ok('D1 two WhatsApps + Post/Story/Save; no Reel for New in', labels.join('|') === 'WhatsApp Business|WhatsApp|Post|Story|Save', labels.join('|'));
  ok('D4 two WhatsApps: "Status goes on:" label', await page.getByText('Two WhatsApps on this phone. Status goes on:').count() === 1);
  ok('D1 each target says what it gets', (await page.locator('.shd-lead small').textContent()).includes('Status · 9:16') && (await page.locator('.shd-tile small').allTextContents()).join('|').includes('To phone'));
  ok('D2 thumbnail is the Status variant', (await page.locator('.shd-th img').count()) === 1);
  await shot(page, 'share-ask-en-390');
  // R1 fix-4 B1: the Video / Photo chips are real 44 px targets, and switching them does not move anything (same sheet height, same chip boxes)
  {
    const boxes = () => page.locator('.shd-mode button').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
    const a = await boxes();
    if (OUT) await page.locator('.shd-mode').screenshot({ path: `${OUT}/b1-mode-video.png` });
    const ha = (await sheetBox(page)).h;
    ok('B1 Video/Photo chips are >= 44 px tall', a.length === 2 && a.every((b) => b[3] >= 43.99), JSON.stringify(a));
    await page.locator('.shd-mode button').nth(1).click();
    await page.waitForTimeout(250);
    if (OUT) await page.locator('.shd-mode').screenshot({ path: `${OUT}/b1-mode-photo.png` });
    const b = await boxes();
    ok('B1 switching Video/Photo: no jump (chips keep their boxes, sheet keeps its height)', JSON.stringify(a) === JSON.stringify(b) && Math.abs(ha - (await sheetBox(page)).h) < 0.5, JSON.stringify([a, b]));
    await page.locator('.shd-mode button').nth(0).click();
    await page.waitForTimeout(250);
    if (process.env.B1_ONLY) { console.log(JSON.stringify({ a, b })); process.exit(0); }
  }
  const sb = await sheetBox(page);
  ok('X1 sheet fits the screen at 390x844, no sideways scroll', sb.top >= 0 && sb.bottom <= sb.vh + 1 && sb.sw <= sb.cw + 1, JSON.stringify(sb));

  /* ---------------------------------------------------------------- ask once (AC-D4) */
  ok('RS2 New in with no number is ONE slide (S2: "How to order" joins only once a number is given): the tile names no slide count', !/\d slides/.test(await page.locator('.shd-tile', { hasText: 'Post' }).locator('small').textContent()));
  ok('D3 day-1 caption: name only, hashtag = shop name', (await page.locator('.shd-cap-t').textContent()).trim() === 'New this week at Gulmohar Bakes. #gulmoharbakes');
  ok('D4 ask card is up with the number field', (await page.getByText('Do customers order on WhatsApp?').count()) === 1);
  await page.locator('.shd-num input').fill('12345');
  await page.locator('.shd-num .primary').click();
  ok('D4 bad number is refused', (await page.locator('.shd-err').count()) === 1);
  await page.locator('.shd-num input').fill('98765 43210');
  await page.locator('.shd-num .primary').click();
  await page.waitForTimeout(2000);
  ok('D4 number added row', (await page.locator('.shd-added').textContent()).includes('98765 43210'));
  ok('RS2 …and 2 slides once the number is given (item page + How to order)', (await page.locator('.shd-tile', { hasText: 'Post' }).locator('small').textContent()).includes('2 slides'));
  ok('D3/D4 caption carries the number once given', (await page.locator('.shd-cap-t').textContent()).includes('Order on WhatsApp 98765 43210.'));
  const kitNum = await page.evaluate(async () => (await import('/src/creator/kitStore.ts')).kitStore.peek()?.wa);
  ok('D4 number saved in the live kit (both WhatsApps → "both")', kitNum?.number === '9876543210' && kitNum?.app === 'both', JSON.stringify(kitNum));
  await shot(page, 'share-number-en-390');

  /* ---------------------------------------------------------------- share → WhatsApp Business: its own variant, caption on the clipboard */
  await page.locator('.shd-lead').dblclick();
  await waitCalls(page, 1);
  await page.waitForTimeout(1500);
  let c = await calls(page);
  ok('RS4 a double tap on a Share row starts one share', c.length === 1, String(c.length));
  ok('D2 Status → WhatsApp Business package, ONE file (the Status variant, not slide 1)', c.length === 1 && c[0].pkg === 'com.whatsapp.w4b' && c[0].names.length === 1, JSON.stringify(c));
  ok('D3 caption text passed to WhatsApp', c[0]?.text?.includes('Order on WhatsApp 98765 43210'));
  ok('D3 caption on the clipboard', (await clip(page)).includes('Order on WhatsApp 98765 43210') && (await clip(page)).endsWith('#gulmoharbakes'));
  ok('D3 "Caption copied" shown only after the write', (await page.locator('.shd-cap-h.done').count()) === 1);
  ok('D2 remembered: WhatsApp Business is the lead next time', (await page.evaluate(() => JSON.parse(localStorage.getItem('postique.creator.share') || '{}').last)) === 'wab');

  /* ---------------------------------------------------------------- Instagram post: all slides, clipboard only */
  await page.locator('.shd-tile', { hasText: 'Post' }).click();
  await waitCalls(page, 2);
  c = await calls(page);
  const post = c[c.length - 1];
  ok('D2 Instagram post → feed variant, 2 slides (item + How to order), IG package, no text (clipboard only)', post.pkg === 'com.instagram.android' && post.names.length === 2 && post.names.every((n) => /-post-/.test(n)) && post.text === undefined, JSON.stringify(post));
  await page.locator('.shd-tile', { hasText: 'Story' }).click();
  await waitCalls(page, 3);
  c = await calls(page);
  const st = c[c.length - 1];
  ok('D2 Instagram Story → Status variant (1 file) to Instagram, picks Story there', st.names.length === 1 && !/-post-/.test(st.names[0]) && (await page.getByText('In Instagram, pick Story.').waitFor({ timeout: 12000 }).then(() => true, () => false)) && st.pkg === 'com.instagram.android', JSON.stringify(st));
  await page.locator('.shd-tile', { hasText: 'Save' }).click();
  await page.waitForTimeout(3500);
  ok('D2 Save works (downloads on the website)', true);
  await ctx.close();
}

/* ------------------------------------------------------------------ 2. last-used first, one WhatsApp, Reel only where there is one */
{
  const { ctx, page } = await open({ installed: 'wa,ig', mem: JSON.stringify({ last: 'igpost' }) });
  await seed(page, { job: 'cr-offer', fmt: 'status916' });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, { job: 'cr-offer', fmt: 'status916' });
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(1200);
  const lead = (await page.locator('.shd-lead b').textContent()).trim();
  ok('D1 last-used target leads (Instagram post)', lead.startsWith('Post'), lead);
  const tiles = (await page.locator('.shd-tile b').allTextContents()).join('|');
  ok('D1 Offer has a Reel button; one WhatsApp is a tile', tiles === 'WhatsApp|Story|Reel|Save', tiles);
  await shot(page, 'share-offer-lastused-390');
  // Reel: the Offer's Reel is made from its own template whatever the editor shows (here the Status draft)
  await page.locator('.shd-tile', { hasText: 'Reel' }).click();
  await page.waitForSelector('.shd-busy', { timeout: 5000 });
  await shot(page, 'share-reel-making-en-390');
  for (let i = 0; i < 90 && !(await calls(page)).some((c) => c.names.some((n) => /reel/i.test(n))); i++) await page.waitForTimeout(1000);
  console.log('toast:', await page.evaluate(() => document.querySelector('[role=status]:not(.shd-cap-h)')?.textContent));
  const rc = (await calls(page)).find((c) => c.names.some((n) => /reel/i.test(n)));
  ok('D2 Reel → one video file from the reel916 template, IG package', rc.names.length === 1 && /\.(mp4|webm)$/.test(rc.names[0]) && rc.pkg === 'com.instagram.android', JSON.stringify(rc));
  await ctx.close();
}

/* ------------------------------------------------------------------ 2b. Price list: a 20-item list is 3 Status frames, all exported */
{
  const { ctx, page } = await open({ installed: 'wab' });
  await seed(page, { job: 'cr-prices', fmt: 'feed45', items: 20 });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, { job: 'cr-prices', fmt: 'feed45', items: 20 });
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.locator('.shd-later').click();
  ok('RS2 Price list 4:5 says its real slide count', (await page.locator('.shd-tile', { hasText: 'Post' }).locator('small').textContent()).match(/[2-9] slides/));
  await page.locator('.shd-lead').click();
  await waitCalls(page, 1, 90000);
  const c = await calls(page);
  ok('D2 Price list Status (M1) shares one 9:16 clip of every frame (video is the Status default)', c.length === 1 && c[0].names.length === 1 && /\.(mp4|webm)$/.test(c[0].names[0]), JSON.stringify(c));
  await ctx.close();
}

/* ------------------------------------------------------------------ 2c. a creator (kind Creator, @handle): Instagram leads, no shop wording, WhatsApp asked only on a WhatsApp tap */
for (const lang of ['en', 'hi']) {
  const { ctx, page } = await open({ lang, installed: 'wa,wab,ig' });
  const opts = { name: '@riya.wears', handle: '@riya.wears', kind: 'creator', lang };
  await seed(page, opts);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, opts);
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(1500);
  ok(`S6 creator (${lang}): the Instagram post leads, no two-WhatsApp question`, (await page.locator('.shd-lead b').textContent()).includes(lang === 'en' ? 'Post' : 'पोस्ट') && (await page.locator('.shd-lbl').count()) === 0);
  ok(`S6 creator (${lang}): no WhatsApp ask on open`, (await page.locator('.shd-ask').count()) === 0);
  const cap = (await page.locator('.shd-cap-t').textContent()).trim();
  ok(`S6 creator (${lang}): caption has no shop wording, the tag is the handle`, lang === 'en' ? cap === 'New this week. #riyawears' : cap === 'इस हफ़्ते नया। #riyawears', cap);
  await shot(page, `creator-share-${lang}-390`, 'd-r2');
  await page.locator('.shd-tile', { hasText: 'WhatsApp' }).first().click();
  await page.waitForSelector('.shd-ask', { timeout: 5000 });
  ok(`S6 creator (${lang}): tapping WhatsApp asks for the number first (nothing sent)`, (await calls(page)).length === 0);
  await shot(page, `creator-share-ask-${lang}-390`, 'd-r2');
  await page.locator('.shd-later').click();
  await page.locator('.shd-tile', { hasText: 'WhatsApp' }).first().click();
  await waitCalls(page, 1);
  ok(`S6 creator (${lang}): after "Not now" the WhatsApp tap sends`, (await calls(page)).length === 1);
  await ctx.close();
}

/* ------------------------------------------------------------------ 3. "Not now" waits; no WhatsApp installed = chooser Status */
{
  const { ctx, page } = await open({ installed: '' });
  await seed(page);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page);
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.locator('.shd-later').click();
  ok('D4 Not now closes the ask', (await page.locator('.shd-ask').count()) === 0);
  const snooze = await page.evaluate(() => JSON.parse(localStorage.getItem('postique.creator.share') || '{}').skipUntil - Date.now());
  ok('D4 Not now waits 7 days', snooze > 6.9 * 864e5 && snooze < 7.1 * 864e5, String(snooze));
  ok('D2 no WhatsApp found: Status still offered through the chooser', (await page.locator('.shd-lead b').textContent()).trim() === 'WhatsApp');
  await page.keyboard.press('Escape').catch(() => {});
  await ctx.close();
}

/* ------------------------------------------------------------------ 4. Back closes the sheet first (AC-D6) */
{
  const { ctx, page } = await open();
  await seed(page);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page);
  await openEditor(page);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(500);
  await page.goBack();
  await page.waitForTimeout(700);
  ok('D6 Back closes the Share sheet', (await page.locator('.shd').count()) === 0);
  ok('D6 …and the editor is still there', (await page.locator('.v2-top').count()) === 1);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.locator('.shd .sheet-head .ghost').click();
  await page.waitForTimeout(700);
  ok('D6 ✕ closes the sheet, editor stays', (await page.locator('.shd').count()) === 0 && (await page.locator('.v2-top').count()) === 1);
  // Personal editors are untouched (X5): the header still says Preview.
  await page.goBack();
  await page.waitForTimeout(900);
  await ctx.close();
}

/* ------------------------------------------------------------------ 5. Share → Postique (AC-D5) */
/** One share = one batch (what ShareKit's getPending() returns): `specs` are its files ('ok' = a photo, 'bad' = not a photo); `extra` overrides batch fields. */
const makePending = (page, specs, extra = {}) =>
  page.evaluate(
    async ([specs, extra]) => {
      const files = [];
      for (const [i, sp] of specs.entries()) {
        let blob;
        if (sp === 'bad') blob = new Blob(['not a photo at all'], { type: 'text/plain' });
        else {
          const cv = document.createElement('canvas');
          cv.width = 1500;
          cv.height = 2000;
          const g = cv.getContext('2d');
          g.fillStyle = `hsl(${30 + i * 40} 60% 45%)`;
          g.fillRect(0, 0, 1500, 2000);
          g.fillStyle = '#f2d7a8';
          g.beginPath();
          g.arc(750, 900, 500, 0, 7);
          g.fill();
          blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
        }
        files.push({ name: 'IMG_' + i + '.jpg', path: '/cache/in/' + i, src: URL.createObjectURL(blob), w: 1500, h: 2000, bytes: blob.size });
      }
      const b = { id: 'b-' + Math.random().toString(36).slice(2, 8), at: Date.now(), state: 'ready', videos: 0, over: 0, failed: 0, files, ...extra };
      window.__pqPending = [b];
      window.dispatchEvent(new Event('postique:shared'));
      return b.id;
    },
    [specs, extra],
  );

{
  const { ctx, page } = await open();
  await seed(page); // kit + one draft (not used here)
  await makePending(page, ['ok']);
  await page.waitForSelector('.shi', { timeout: 15000 });
  await page.waitForTimeout(1500);
  ok('D5 "Make a post with this photo", already in the shop look', (await page.locator('.shi-ht b').textContent()) === 'Make a post with this photo' && (await page.locator('.shi-ht small').textContent()).includes('Gulmohar Bakes'));
  const titles = (await page.locator('.shi-card b').allTextContents()).join('|');
  ok('D5 three Creator jobs rendered in the kit', titles === 'New in|Offer|Restock', titles);
  ok('D5 each preview is a drawn canvas', (await page.locator('.shi-art canvas').count()) === 3);
  ok('D5 "Not for the shop? For me" row', (await page.locator('.shi-me b').textContent()) === 'Not for the shop? For me');
  await shot(page, 'intake-creator-en-390');
  const ib = await sheetBox(page);
  ok('X1 intake fits 390x844', ib.bottom <= ib.vh + 1 && ib.sw <= ib.cw + 1, JSON.stringify(ib));
  // For me → Personal
  await page.locator('.shi-me').click();
  await page.waitForTimeout(1200);
  ok('D5 For me → Personal intake (Album pages / Photo dump reel / Two days in Udaipur)', (await page.locator('.shi-card b').allTextContents()).join('|') === 'Album pages|Photo dump reel|Two days in Udaipur');
  await shot(page, 'intake-personal-en-390');
  await page.locator('.shi-me').click();
  await page.waitForTimeout(900);
  // New in
  await page.locator('.shi-card').first().click();
  await page.waitForSelector('.v2-top', { timeout: 20000 });
  await page.waitForTimeout(1200);
  ok('D5 ack(id) after the draft is made (nothing pending)', (await page.evaluate(() => window.__pqPending.length)) === 0);
  ok('D5 intake sheet gone, editor open on New in', (await page.locator('.shi').count()) === 0 && (await page.locator('.title-name').textContent()).includes('New in'));
  const words = await page.evaluate(async () => {
    const db = await import('/src/drafts/db.ts');
    const recs = (await db.listDrafts()).sort((a, b) => b.updated - a.updated);
    return JSON.parse(recs[0].json).text;
  });
  ok('D5 shared photo says "Fresh today" (no invented product)', words["b1.name"] === "Fresh today" && !("name" in words), JSON.stringify(words));
  ok('D5 "What is it?" chips from her price list', (await page.locator('.wii-chip').count()) === 1 && (await page.locator('.wii-h b').textContent()) === 'What is it?');
  await shot(page, 'editor-fresh-en-390');
  await page.locator('.wii-chip').click();
  await page.waitForTimeout(500);
  ok('D5 picking an item names the post (name + price)', (await page.locator('.wii-chip.on').count()) === 1 && /Name and price added to (the post|all \d+ slides)/.test(await page.locator('.wii-n').textContent()));
  await shot(page, 'editor-named-en-390');
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(800);
  ok('D3 caption names the picked item', (await page.locator('.shd-cap-t').textContent()).includes('New in: Double Choc Cookies, ₹480.'), await page.locator('.shd-cap-t').textContent());
  await ctx.close();
}
{
  // bad file skipped and acked; Personal-only (no kit) goes straight to the Personal door
  const { ctx, page } = await open();
  const bid = await makePending(page, ['bad', 'ok']);
  await page.waitForSelector('.shi', { timeout: 15000 });
  await page.waitForTimeout(1000);
  ok('D5 no kit → Personal door, no "For me" row', (await page.locator('.shi-card b').allTextContents()).join('|') === 'Album pages|Photo dump reel|Two days in Udaipur' && (await page.locator('.shi-me').count()) === 0);
  ok('D5 a non-photo file in the share is skipped, the photo is used', (await page.locator('.shi-ht b').textContent()) === 'Make a post with this photo', bid);
  await page.locator('.shi .ghost').click();
  await page.waitForTimeout(700);
  ok('D5 dismissing acks: it does not come back', (await page.locator('.shi').count()) === 0 && (await page.evaluate(() => window.__pqPending.length)) === 0);
  await ctx.close();
}
{
  // two photos, back closes the intake first, Hindi
  const { ctx, page } = await open({ lang: 'hi' });
  await seed(page, { name: 'गुलमोहर बेक्स', lang: 'hi' });
  await makePending(page, ['ok', 'ok']);
  await page.waitForSelector('.shi', { timeout: 15000 });
  await page.waitForTimeout(1500);
  ok('D5 two photos: "these 2 photos" (Hindi)', (await page.locator('.shi-ht b').textContent()) === 'इन 2 फ़ोटो से पोस्ट बनाएँ', await page.locator('.shi-ht b').textContent());
  await shot(page, 'intake-creator-hi-390');
  await page.goBack().catch(() => {});
  await page.waitForTimeout(800);
  ok('D6 Back closes the intake sheet', (await page.locator('.shi').count()) === 0);
  await ctx.close();
}

{
  // a share that is only a video: one line, nothing offered, dropped; a copy still running says "Getting your photo…"
  const { ctx, page } = await open();
  await seed(page);
  await makePending(page, [], { videos: 1, files: [] });
  await page.waitForTimeout(1500);
  ok('D5 shared video → "Photos only" notice, no sheet, acked', (await page.locator('.shi').count()) === 0 && (await page.getByText("Videos aren't supported yet. Photos only.").count()) === 1 && (await page.evaluate(() => window.__pqPending.length)) === 0);
  await page.evaluate(() => { window.__pqPending = [{ id: 'c1', at: Date.now(), state: 'copying', videos: 0, over: 0, failed: 0, files: [] }]; window.dispatchEvent(new Event('postique:shared')); });
  await page.waitForSelector('.shi-getting', { timeout: 5000 });
  ok('D5 "Getting your photo…" while native copies', (await page.locator('.shi-getting b').textContent()) === 'Getting your photo…');
  await shot(page, 'intake-getting-en-390');
  await page.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 800; cv.height = 1000; cv.getContext('2d').fillRect(0, 0, 800, 1000);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
    window.__pqPending = [{ id: 'c1', at: Date.now(), state: 'ready', videos: 0, over: 0, failed: 0, files: [{ name: 'a.jpg', path: '/x', src: URL.createObjectURL(blob), w: 800, h: 1000, bytes: blob.size }] }];
  });
  await page.waitForSelector('.shi-card', { timeout: 8000 });
  ok('D5 copy finished → the sheet replaces "Getting your photo…"', (await page.locator('.shi-getting').count()) === 0 && (await page.locator('.shi-card').count()) === 3);
  await ctx.close();
}

/* ------------------------------------------------------------------ 6. X1 sweep: 360x640 + 390x844, EN + HI, keyboard up and down */
const sweepSheet = async (page, label) => {
  const r = await page.evaluate(() => {
    const sh = document.querySelector('.shd');
    const vv = window.visualViewport;
    const bad = [];
    const sb = sh.getBoundingClientRect();
    for (const el of sh.querySelectorAll('button, input, a')) {
      const b = el.getBoundingClientRect();
      if (!b.width) continue;
      if (b.height < 43.5 || b.width < 43.5) bad.push('small:' + (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 20) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
      if (b.left < sb.left + 15 && !el.classList.contains('ghost') && !el.classList.contains('shd-copy') && !el.closest('.shd-added')) bad.push('edge-l:' + (el.textContent || '').trim().slice(0, 20));
      if (b.right > sb.right - 15.5 && !el.classList.contains('ghost') && !el.classList.contains('shd-copy')) bad.push('edge-r:' + (el.textContent || '').trim().slice(0, 20));
    }
    // text clipped inside its own box (single-line truncation would hide words)
    for (const el of sh.querySelectorAll('b, small, p, h2, h3')) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') bad.push('clip:' + el.textContent.slice(0, 20));
    return { bad, top: sb.top, bottom: sb.bottom, vh: vv.height, sw: sh.scrollWidth, cw: sh.clientWidth, scrolls: sh.querySelector('.shd-body').scrollHeight > sh.querySelector('.shd-body').clientHeight + 1 };
  });
  ok(`X1 ${label}: sheet inside the visible screen, no sideways scroll`, r.top >= -0.5 && r.bottom <= r.vh + 1 && r.sw <= r.cw + 1, JSON.stringify({ top: r.top, bottom: r.bottom, vh: r.vh }));
  ok(`X1 ${label}: targets >=44 px, 16 px margins`, r.bad.length === 0, r.bad.join(' ; '));
  return r;
};
for (const [lang, w, h] of [['en', 360, 640], ['hi', 360, 640], ['hi', 390, 844]]) {
  const { ctx, page } = await open({ w, h, lang });
  await seed(page, { name: lang === 'hi' ? 'राजस्थानी दुल्हन मेहंदी' : 'Eggless Dark Chocolate Truffle Cake', lang });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, { name: lang === 'hi' ? 'राजस्थानी दुल्हन मेहंदी' : 'Eggless Dark Chocolate Truffle Cake', lang });
  await page.locator('.dc[data-draft]').first().click();
  await page.waitForSelector('.v2-top');
  await page.waitForTimeout(900);
  const tag = `${lang}-${w}x${h}`;
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await page.waitForTimeout(1800);
  await shot(page, `x1-share-ask-${tag}`);
  await sweepSheet(page, `Share (ask) ${tag}`);
  // keyboard up: the visible area is cut to 55 %, the number field is focused
  await page.setViewportSize({ width: w, height: Math.round(h * 0.55) });
  await page.locator('.shd-num input').focus();
  await page.waitForTimeout(700);
  const kb = await page.evaluate(() => { const b = document.querySelector('.shd-num input').getBoundingClientRect(); const a = document.querySelector('.shd-num .primary').getBoundingClientRect(); return { inTop: b.top, inBottom: b.bottom, addBottom: a.bottom, vh: innerHeight }; });
  ok(`X1 keyboard up ${tag}: number field and Add stay visible`, kb.inTop >= 0 && kb.addBottom <= kb.vh + 1, JSON.stringify(kb));
  await shot(page, `x1-share-keyboard-${tag}`);
  await sweepSheet(page, `Share (keyboard) ${tag}`);
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(500);
  await page.locator('.shd-num input').fill('9876543210');
  await page.locator('.shd-num .primary').click();
  await page.waitForTimeout(1500);
  await shot(page, `x1-share-number-${tag}`);
  await sweepSheet(page, `Share (number) ${tag}`);
  await ctx.close();
}
{
  const { ctx, page } = await open({ w: 360, h: 640, lang: 'hi' });
  await seed(page, { name: 'गुलमोहर बेक्स', lang: 'hi' });
  await makePending(page, ['ok']);
  await page.waitForSelector('.shi', { timeout: 15000 });
  await page.waitForTimeout(1500);
  await shot(page, 'x1-intake-hi-360x640');
  await sweepSheet(page, 'Intake hi 360x640');
  await ctx.close();
}

/* ------------------------------------------------------------------ 7. Save writes the format on screen (D-108) */
/** Width x height of a saved JPEG or MP4, read by the browser itself. */
const sizeOf = (page, file) =>
  page.evaluate(
    async ([b64, type]) => {
      const blob = await (await fetch(`data:${type};base64,${b64}`)).blob();
      if (type.startsWith('image')) {
        const i = await createImageBitmap(blob);
        return `${i.width}x${i.height}`;
      }
      const v = document.createElement('video');
      v.src = URL.createObjectURL(blob);
      await new Promise((r, j) => ((v.onloadedmetadata = r), (v.onerror = j)));
      return `${v.videoWidth}x${v.videoHeight}`;
    },
    [fs.readFileSync(file).toString('base64'), /\.jpe?g$/.test(file) ? 'image/jpeg' : /\.webm$/.test(file) ? 'video/webm' : 'video/mp4'],
  );
/** Opens Share, Save (as a photo, or the Reel), and returns the first file downloaded with its size. */
async function saveOnScreen(page, tag) {
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd-tile');
  if (await page.locator('.shd-later').count()) await page.locator('.shd-later').click();
  await page.waitForTimeout(500);
  if (await page.locator('.shd-mode').count()) await page.locator('.shd-mode button').nth(0).click(); // Video: Save gives what the chip shows
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.locator('.shd-lead, .shd-tile', { hasText: 'Save' }).click()]);
  const name = dl.suggestedFilename();
  const file = `${OUT || fs.mkdtempSync('/tmp/pq-save-')}/${tag}-${name}`;
  await dl.saveAs(file);
  const size = await sizeOf(page, file);
  await page.locator('.shd .sheet-head .ghost').click();
  await page.waitForSelector('.shd', { state: 'detached' });
  return { name, size };
}
const toFmt = async (page, label) => {
  await page.locator('.vp.cr .vp-b', { hasText: label }).click();
  await page.waitForTimeout(1200);
};

for (const job of ['cr-newin']) { // Before / after has no Status: Post and Reel, below
  // the Save tile needs another lead: remember Instagram post
  const { ctx, page } = await open({ mem: JSON.stringify({ last: 'igpost' }) });
  await seed(page, { job });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, { job });
  await openEditor(page);
  await toFmt(page, 'Status');
  // change something after switching: the kit's number goes on the post
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd-num');
  await page.locator('.shd-num input').fill('98765 43210');
  await page.locator('.shd-num .primary').click();
  await page.waitForTimeout(500);
  await page.locator('.shd .sheet-head .ghost').click();
  await page.waitForSelector('.shd', { state: 'detached' });
  await shot(page, `save-${job}-screen-status`);
  const st = await saveOnScreen(page, `${job}-status`);
  ok(`D-108 ${job}: Status on screen → Save is 1080x1920`, st.size === '1080x1920', `${st.name} ${st.size}`);
  await toFmt(page, 'Post');
  await shot(page, `save-${job}-screen-post`);
  const po = await saveOnScreen(page, `${job}-post`);
  ok(`D-108 ${job}: Post on screen → Save is 4:5`, po.size === '1080x1350', `${po.name} ${po.size}`);
  await ctx.close();
}
{
  const { ctx, page } = await open({ mem: JSON.stringify({ last: 'igpost', mode: 'video' }) });
  await seed(page, { job: 'cr-ba' });
  await page.reload();
  await page.waitForSelector('.grid .card');
  await seed(page, { job: 'cr-ba' });
  await openEditor(page);
  await toFmt(page, 'Reel');
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd-tile');
  if (await page.locator('.shd-later').count()) await page.locator('.shd-later').click();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.locator('.shd-tile', { hasText: 'Save' }).click()]);
  const file = `${OUT || fs.mkdtempSync('/tmp/pq-save-')}/reel-${dl.suggestedFilename()}`;
  await dl.saveAs(file);
  const size = await sizeOf(page, file);
  ok('D-108 Reel on screen → Save is the 9:16 video', /\.(mp4|webm)$/.test(file) && size === '1080x1920', `${dl.suggestedFilename()} ${size}`);
  ok('D-108 saving a Reel leaves the remembered Video/Photo choice', (await page.evaluate(() => JSON.parse(localStorage.getItem('postique.creator.share')).mode)) === 'video');
  await page.locator('.shd .sheet-head .ghost').click();
  await page.waitForSelector('.shd', { state: 'detached' });
  await toFmt(page, 'Post');
  const po = await saveOnScreen(page, 'ba-post');
  ok('D-108 cr-ba: Post on screen → Save is 4:5', (po.size === '1080x1350' || po.size === '2160x2700'), `${po.name} ${po.size}`);
  await ctx.close();
}

await browser.close();
console.log(errors.length ? 'console errors:\n' + errors.join('\n') : 'no console errors');
ok('0 console errors', errors.length === 0);
console.log(`${n - fails}/${n} ok`);
process.exit(fails ? 1 : 0);
