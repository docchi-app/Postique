#!/usr/bin/env node
/*
 * Words moved by hand in Creator posts. Against the dev server:
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/word-creator.mjs 360|412 <template id> [slide] [field]   (SHOTS=<dir outside the repo>)
 * PART (default hands):
 *   hands   tap, drag, pinch, wrap, undo, redo, reopen
 *   save    the same moves, then the saved pictures against the screen, slide by slide (VIDEO=1: the first and last frame of each saved video)
 *   shared  words of several slides: moved on all of them, the note, undo, redo, and saved so
 *   locked  a price sticker, a label that is on the print too, then item words with 2 per frame: taps and drags leave them, and the reason shows
 *   play    a tap on words picks them, the play button plays, a tap beside words does what it did
 * ONLY=price|label|two   one check of `locked`; FRESH=undo|redo  `shared` ends by opening the post anew after that step, in place of saving
 * PHOTOS=<n> photos to add (4), SLIDES=<n> the slides the post must then have, LANG_=hi.
 */
import './shell-on.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { addPhotos, launch, makeChecker, readDb, URL_ } from './drafts-lib.mjs';
import { openDraftCard } from './drafts-ui.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const id = process.argv[3] || 'cr-newin';
const on = Number(process.argv[4] || 0);
const part = process.env.PART || 'hands';
const lang = process.env.LANG_ || 'en';
const hi = lang === 'hi';
const { page, errors, close } = await launch({ w, h: w === 360 ? 640 : 915, dpr: process.env.SHOTS || part !== 'hands' ? 2 : 1, lang });
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${id}${hi ? ' hi' : ''} ${part}: ${t}`, good, extra);
const rect = (q) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const near = (a, b, by = 2) => !!a && !!b && ['cx', 'cy', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= by);
const say = (r) => (r ? [r.cx, r.cy, r.w, r.h].map((v) => v.toFixed(0)).join(',') : 'no ring');
const glide = async (at) => {
  for (let i = 0; i <= 8; i++) (await touch(i ? 'touchMove' : 'touchStart', ...at(i / 8)), await pause(20));
  await touch('touchEnd');
  await pause(900);
};
const hist = async (n) => (await page.locator('.v2-hist button').nth(n).click(), await pause(700));
const words = async () => ((await page.locator('.v2-bar .v2-tool:nth-child(2).on').count()) || (await page.locator('.v2-bar .v2-tool:nth-child(2)').click()), await pause(1200));
const goTo = async () => { const c = page.locator('.pchip[aria-pressed]:not(.tog)'); if (await c.count()) (await c.nth(on).click(), await pause(1100)); };
const tap = async (r) => (await page.touchscreen.tap(r.cx, r.cy), await pause(500), await page.evaluate(() => document.activeElement?.blur()), await pause(1000));
const shot = async (n) => process.env.SHOTS && (await page.screenshot({ path: `${process.env.SHOTS}/${id}-${w}${hi ? '-hi' : ''}-${n}.png` }));

await page.goto(URL_);
await page.evaluate(() => { localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.dev.hooks', '1'); localStorage.setItem('postique.homeSide', 'creator'); });
await page.reload();
// Home has one card per job: the Status of a job is picked in the editor
const job = id.replace(/-status916$/, '');
await page.locator(`[data-tid^="${job}"]`).first().click({ timeout: 15000 });
await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
await addPhotos(page, Number(process.env.PHOTOS || 4));
await pause(1500);
if (job !== id) (await page.locator('.vp.cr .vp-b:visible').nth(1).click(), await pause(1500));
let box, home, moved, big, last;
/** Fills the words, picks them, and moves, sizes and wraps them with fingers. */
async function moveWords() {
  await words();
  await goTo();
  // a new post has empty boxes: the first that is not a price
  box = page.locator(process.argv[5] ? `.v2 [data-key="${process.argv[5]}"]` : '.v2 .words [data-key]:not([data-key$="price"])').first();
  await box.fill(hi ? 'नीला सूती कुर्ता सेट' : 'Blue cotton kurta set');
  await page.evaluate(() => document.activeElement?.blur());
  await pause(1500);
  home = await ring();
  ok('Words open: a ring', !!home, say(home));
  await tap(home);
  home = await ring();
  ok('a tap selects: handles', (await page.locator('.w-grip').count()) > 0, say(home));
  await shot('home');
  const dy = home.cy > (await rect('.preview')).cy ? -30 : 30;
  await glide((t) => [[home.cx + 14 * t, home.cy + dy * t]]);
  moved = await ring();
  ok('drag moves', Math.abs(moved.cy - home.cy) > 8, `${say(home)} to ${say(moved)}`);
  await glide((t) => [[moved.cx - 20 - 8 * t, moved.cy], [moved.cx + 20 + 8 * t, moved.cy]]);
  big = await ring();
  ok('pinch sizes', Math.abs(big.h - moved.h) > 1, `${say(moved)} to ${say(big)}`);
  last = big;
  if (await page.locator('.w-grip.right').count()) {
    const g = await rect('.w-grip.right');
    await glide((t) => [[g.cx - big.w * 0.45 * t, g.cy]]);
    last = await ring();
    ok('side pull wraps', last.h > big.h * 1.3, `${say(big)} to ${say(last)}`);
  }
  await shot('moved');
}

/* ---------- Pictures ---------- */
const chips = page.locator('.pchip[aria-pressed]:not(.tog)');
const slideCount = async () => Math.max(1, await chips.count());
/** Ends the motion, also the one that starts by itself 0.4 s after a change. */
const stop = async () => { await pause(900); if (await page.locator('.cr-mplay.on').count()) (await page.locator('.cr-mplay.on').click(), await pause(300)); };
let slideRect, clip;
/**
 * Every slide as the screen shows it: the panel closed, the motion stopped, the buttons over it hidden. Base64 PNGs.
 * Without motion the camera is exactly on the slide. With it, the camera comes to rest over seconds: 1 s after a change of slide it is still 0.02 units off,
 * and the tilted handwriting of the print then has a letter drawn a quarter of a pixel away (spots of 5x15 px over 40 of 255, with nothing changed).
 * The clip is cut on whole pixels (a file laid over the clip itself was 1 px off, moved or not); `slideRect` says where in it the slide really lies.
 */
async function screen() {
  await page.evaluate(() => document.activeElement?.blur());
  const tool = page.locator('.v2-bar .v2-tool.on');
  if (await tool.count()) (await tool.first().click(), await pause(1200));
  await stop();
  if (!slideRect) {
    // the clip lies exactly over the slide
    await page.locator('.cr-mplay').click();
    await page.waitForSelector('.cr-mplay-cv');
    await pause(400);
    slideRect = await rect('.cr-mplay-cv');
    await stop();
  }
  const [x, y] = [Math.ceil(slideRect.x), Math.ceil(slideRect.y)];
  clip = { x, y, width: Math.floor(slideRect.x + slideRect.w) - x, height: Math.floor(slideRect.y + slideRect.h) - y };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const css = await page.addStyleTag({ content: '.badge,.cr-mplay,.v2-intro,.v2-outline{visibility:hidden!important}' });
  const out = [];
  const n = await slideCount();
  for (let i = 0; i < n; i++) {
    if (await chips.count()) await chips.nth(i).click();
    await stop();
    out.push((await page.screenshot({ clip })).toString('base64'));
  }
  await css.evaluate((e) => e.remove());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  return out;
}
/**
 * Two pictures of a slide, at the size of the first; `whole`: the second is a file, the whole slide, and is laid where the slide is on the screen. `box`: where they differ (`by` of 255). With `at` (such a box): their mean difference in it,
 * the shift of the second that makes it smallest, and that smallest difference. `all`: the mean over the slide, its edge left out.
 */
const compare = (a, b, at, whole) =>
  page.evaluate(async ([a, b, at, lie]) => {
    const im = await Promise.all([a, b].map((s) => createImageBitmap(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]))));
    const [W, H] = [im[0].width, im[0].height];
    const [p, q] = im.map((m, i) => { const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(m, ...(i && lie ? lie.map((v) => v * W) : [0, 0, W, H])); const d = c.getImageData(0, 0, W, H).data; return Float32Array.from({ length: W * H }, (_, i) => 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2]); });
    const mean = (r, dx = 0, dy = 0) => { let s = 0, n = 0; for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) (s += Math.abs(p[y * W + x] - q[Y * W + X]), n++); } return n ? s / n : 0; };
    const e = Math.round(W * 0.03);
    const d = [W, H, 0, 0];
    for (let y = e; y < H - e; y++) for (let x = e; x < W - e; x++) if (Math.abs(p[y * W + x] - q[y * W + x]) > 40) (d[0] = Math.min(d[0], x), d[1] = Math.min(d[1], y), d[2] = Math.max(d[2], x + 1), d[3] = Math.max(d[3], y + 1));
    const out = { size: [im[1].width, im[1].height], box: d[2] ? d : null, all: mean([e, e, W - e, H - e]) };
    if (!at) return out;
    let best = [Infinity, 0, 0];
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const m = mean(at, dx, dy); if (m < best[0] - 1e-6) best = [m, dx, dy]; }
    return { ...out, here: mean(at), best };
  }, [a, b, at, whole ? [slideRect.x - clip.x, slideRect.y - clip.y, slideRect.w, slideRect.h].map((v) => v / clip.width) : null]);
const same = (r) => r.all < 0.3 && !r.box;
const num = (v) => v.toFixed(1);

/** The files of Save, in slide order, as pictures (of a video, its first and last frame). */
async function save(video) {
  await page.evaluate((mode) => localStorage.setItem('postique.creator.share', JSON.stringify({ mode })), video ? 'video' : 'photo');
  const got = [];
  const more = (dl) => got.push(dl);
  page.on('download', more);
  await page.locator('.v2-preview').click();
  await page.waitForSelector('.shd');
  await pause(1500);
  await shot('share');
  // 'Save' always writes the job's first format (the Post): a Status is sent from its own button, as photos
  if (job === id) await page.locator('.shd-tile, .shd-row, .shd-lead', { hasText: hi ? /सेव/ : /Save/ }).last().click();
  else {
    if (!video) await page.getByRole('button', { name: 'Photo instead' }).click();
    await page.locator('.shd-lead').first().click();
  }
  await page.waitForSelector('.shd-busy', { timeout: 15000 }).catch(() => undefined);
  await page.waitForFunction(() => !document.querySelector('.shd-busy'), null, { timeout: 400000 });
  await pause(2500);
  page.off('download', more);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-word-'));
  const out = [];
  for (const dl of got.sort((a, b) => a.suggestedFilename().localeCompare(b.suggestedFilename(), 'en', { numeric: true }))) {
    const f = path.join(dir, dl.suggestedFilename());
    await dl.saveAs(f);
    if (!video) { out.push({ name: path.basename(f), pics: [fs.readFileSync(f).toString('base64')] }); continue; }
    execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-frames:v', '1', `${dir}/first.png`, '-y']);
    // the last frame that decodes
    execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-update', '1', `${dir}/last.png`, '-y']);
    out.push({ name: path.basename(f), pics: ['first', 'last'].map((n) => fs.readFileSync(`${dir}/${n}.png`).toString('base64')) });
  }
  if (process.env.SHOTS && out.length) fs.writeFileSync(`${process.env.SHOTS}/${id}-${w}${hi ? '-hi' : ''}-saved${video ? '-video.png' : '.jpg'}`, Buffer.from(out[Math.min(on, out.length - 1)].pics[0], 'base64'));
  fs.rmSync(dir, { recursive: true });
  if (await page.locator('.shd').count()) await page.locator('.shd .sheet-head .ghost').click();
  await pause(800);
  return out;
}
/**
 * Saved pictures against the screen: `was` is the screen before the words were moved, which must not fit. `first`: the files saved then. Screen and file have
 * different densities (1.5 and 3 pixels a unit), so small letters are never set alike: with `first`, the moved words may be no further off than the same words at home, and no more shifted.
 */
async function checkSaved(was, now, video, first) {
  const files = await save(video);
  ok(`${video ? 'videos' : 'pictures'} saved: one per slide`, files.length === now.length, files.map((f) => f.name).join(' '));
  for (const [i, f] of files.entries()) {
    if (!now[i]) break;
    const { box } = await compare(was[i], now[i]);
    for (const [k, pic] of f.pics.entries()) {
      const name = `slide ${i + 1}${video ? [', first frame', ', last frame'][k] : ''}`;
      const r = await compare(now[i], pic, box ?? undefined, true);
      ok(`${name}: the slide as on the screen`, r.all < 5, `${r.size.join('x')}, off by ${num(r.all)}`);
      if (!box) continue;
      const old = await compare(was[i], pic, box, true);
      const rest = first?.[i] && (await compare(was[i], first[i].pics[k], box, true));
      if (rest) console.log(`     ${name}: at home off by ${num(rest.here)}, best ${num(rest.best[0])}, shift ${rest.best.slice(1)}`);
      const fits = rest ? [1, 2].every((n) => r.best[n] === rest.best[n]) && r.here < rest.here + 1 : Math.abs(r.best[1]) <= 1 && Math.abs(r.best[2]) <= 1 && r.best[0] < old.here / 2;
      ok(`${name}: the words where the screen has them`, fits, `off by ${num(r.here)}, best ${num(r.best[0])}, shift ${r.best.slice(1)}, before the move ${num(old.here)}`);
    }
  }
}
const typed = async (q, text) => (await q.fill(text), await page.evaluate(() => document.activeElement?.blur()), await pause(1300));
const reason = page.getByText(hi ? 'ये शब्द अपनी जगह पर ही रहते हैं' : 'These words stay on their shape');
const places = async () => { await pause(2500); const d = (await readDb(page)).drafts[0]; const j = typeof d?.json === 'string' ? JSON.parse(d.json) : d?.json; return j ? Object.values(j.edit?.place ?? {}).flatMap(Object.keys).join(' ') : 'no draft'; };

/** Look: the frame called `name`. */
const frameTo = async (name) => {
  await page.locator('.v2-bar .v2-tool').nth(2).click();
  await pause(1000);
  const tab = page.locator('[role=tab]:visible', { hasText: hi ? 'फ़्रेम' : 'Frame' });
  if (await tab.count()) (await tab.first().click(), await pause(500));
  const b = page.locator('.cr-frame:visible', { hasText: name });
  await b.first().click();
  await pause(900);
  ok(`frame ${name}`, (await b.first().getAttribute('aria-pressed')) === 'true');
};
/** The same post drawn from nothing: saved, the page loaded anew, opened. */
const reopen = async () => {
  await pause(2500);
  await page.goto(URL_);
  await page.waitForSelector('.dc[data-draft], .grid .card');
  await pause(900);
  await openDraftCard(page, 0);
  await page.waitForSelector('.editor.v2 .v2-bar');
  await pause(1500);
};
const pick = async (q) => (await words(), await goTo(), await q.focus(), await page.evaluate(() => document.activeElement?.blur()), await pause(1200));

/* ---------- Parts ---------- */
const parts = {
  async hands() {
    await moveWords();
    await hist(0);
    ok('undo', near(await ring(), last === big ? moved : big), say(await ring()));
    await hist(1);
    ok('redo', near(await ring(), last), say(await ring()));
    await reopen();
    await words();
    await goTo();
    await box.focus();
    await page.evaluate(() => document.activeElement?.blur());
    await pause(1000);
    ok('reopened: same place', near(await ring(), last), say(await ring()));
  },
  async save() {
    await words();
    await goTo();
    const q = page.locator(process.argv[5] ? `.v2 [data-key="${process.argv[5]}"]` : '.v2 .words [data-key]:not([data-key$="price"])').first();
    await typed(q, hi ? 'नीला सूती कुर्ता सेट' : 'Blue cotton kurta set');
    const was = await screen();
    await moveWords();
    const now = await screen();
    for (const [i] of now.entries()) { const r = await compare(was[i], now[i]); ok(`slide ${i + 1} ${i === on ? 'changed' : 'did not change'} on the screen`, i === on ? !!r.box : same(r), `${num(r.all)} ${r.box ?? ''}`); }
    await checkSaved(was, now, !!process.env.VIDEO);
  },
  async shared() {
    const key = process.argv[5] || 'label';
    // on the print the label is written twice and stays (see `locked`)
    if (key === 'label' && id.startsWith('cr-newin')) await frameTo(process.env.FRESH ? (hi ? 'स्कैलप' : 'Scallop') : hi ? 'फटा' : 'Torn'); // (a saved post does not keep Torn: codec.ts takes the job's own frames only)
    await words();
    await goTo();
    const q = page.locator(`.v2 .words [data-key="${key}"]`).first();
    await typed(q, hi ? 'इस हफ़्ते नया' : 'New this week');
    const was = await screen();
    const fresh = process.env.FRESH;
    const first = fresh ? undefined : await save(false);
    await pick(q);
    home = await ring();
    ok('a ring on the shared words', !!home, say(home));
    await tap(home);
    home = await ring();
    const note = page.getByText(hi ? 'हर स्लाइड पर साथ हिलता है' : 'Moves on every slide');
    ok('the note shows', (await note.count()) === 1 && (await note.isVisible()));
    const dy = home.cy > (await rect('.preview')).cy ? -45 : 45;
    await glide((t) => [[home.cx + 18 * t, home.cy + dy * t]]);
    last = await ring();
    ok('drag moves', Math.abs(last.cy - home.cy) > 15, `${say(home)} to ${say(last)}`);
    await shot('shared');
    const n = await slideCount();
    for (let i = 0; i < n; i++) { await chips.nth(i).click(); await pause(1300); await q.focus(); await page.evaluate(() => document.activeElement?.blur()); await pause(1200); /* a slide change lets go of the words (B5): select them again, staying on this slide */ ok(`slide ${i + 1}: the ring is at the same place`, near(await ring(), last) && (await chips.nth(i).getAttribute('aria-pressed')) === 'true', say(await ring())); }
    const now = await screen();
    let at;
    for (let i = 0; i < n; i++) {
      const { box } = await compare(was[i], now[i]);
      at ??= box;
      ok(`slide ${i + 1}: the words moved, as on the first`, !!box && box.every((v, k) => Math.abs(v - at[k]) <= 6), String(box));
    }
    await hist(0);
    const back = await screen();
    for (let i = 0; i < n; i++) { const r = await compare(was[i], back[i]); ok(`slide ${i + 1}: undo puts them back`, same(r), `${num(r.all)}, against the moved ${num((await compare(now[i], back[i])).all)}, ${r.box ?? ''}`); }
    if (process.env.DUMP) for (const [k, v] of Object.entries({ was, now, back })) fs.writeFileSync(`${process.env.DUMP}/${k}.png`, Buffer.from(v[0], 'base64'));
    const anew = async (then) => { const old = say(slideRect); await reopen(); slideRect = undefined; const now = await screen(); console.log(`     the slide on the screen: ${old}, opened anew ${say(slideRect)}`); if (process.env.DUMP) [then[0], now[0]].forEach((v, k) => fs.writeFileSync(`${process.env.DUMP}/anew${k}.png`, Buffer.from(v, 'base64'))); for (let i = 0; i < n; i++) { const r = await compare(then[i], now[i]); ok(`slide ${i + 1}: after ${fresh}, as the post opened anew`, same(r), `${num(r.all)} ${r.box ?? ''}`); } };
    if (fresh === 'undo') return anew(back);
    await hist(1);
    const again = await screen();
    for (let i = 0; i < n; i++) { const r = await compare(now[i], again[i]); ok(`slide ${i + 1}: redo`, same(r), `${num(r.all)} ${r.box ?? ''}`); }
    if (fresh) return anew(again);
    await checkSaved(was, again, false, first);
  },
  async locked() {
    /** Taps the words of `q`, then drags them: nothing may move. */
    const stays = async (name, q, text, why = reason, own = /./) => {
      await words();
      await goTo();
      await typed(q, text);
      await q.focus();
      await page.evaluate(() => document.activeElement?.blur());
      await pause(1000);
      const r = (await ring()) ?? (await rect('.v2-outline'));
      ok(`${name}: a ring`, !!r, say(r));
      if (!r) return;
      await tap(r);
      ok(`${name}: picked, no handles`, (await page.locator('.w-grip').count()) === 0 && (await q.isVisible()));
      ok(`${name}: the reason shows at its box`, (await page.locator('.w-fixed').count()) === 1 && (await why.count()) > 0 && (await page.locator('.w-fixed').isVisible()));
      const pic = async () => { const v = await rect('.preview-canvas'); return (await page.screenshot({ clip: { x: v.x, y: v.y, width: v.w, height: v.h } })).toString('base64'); };
      const css = await page.addStyleTag({ content: '.badge,.cr-mplay{visibility:hidden!important}' });
      const before = await pic();
      const said = await why.count();
      // mostly up and down: across, the finger turns the slide
      for (let i = 0; i <= 8; i++) (await touch(i ? 'touchMove' : 'touchStart', [r.cx + i / 2, r.cy - 5 * i]), await pause(20));
      ok(`${name}: a drag says why`, (await why.count()) > said, `${said} to ${await why.count()}`);
      await shot(`locked-${name.replaceAll(' ', '-')}`);
      await touch('touchEnd');
      await pause(4000);
      const d = await compare(before, await pic());
      ok(`${name}: a drag leaves them`, same(d), `${num(d.all)} ${d.box ?? ''}`);
      await css.evaluate((e) => e.remove());
      const kept = await places();
      // `own`: another check's waiting place may be there
      ok(`${name}: no place is kept`, kept !== 'no draft' && !kept.split(' ').some((k) => own.test(k)), kept);
    };
    const only = process.env.ONLY;
    if (!only || only === 'price') await stays('price', page.locator(process.argv[5] ? `.v2 [data-key="${process.argv[5]}"]` : '.v2 .words [data-key$=".price"]').first(), '499');
    if ((!only || only === 'label') && id.startsWith('cr-newin')) {
      const q = page.locator('.v2 .words [data-key="label"]').first();
      const [print, torn] = hi ? ['प्रिंट', 'फटा'] : ['Print', 'Torn'];
      await frameTo(print);
      await stays('label on the print', q, hi ? 'इस हफ़्ते नया' : 'New this week', page.getByText(hi ? 'यह लेबल प्रिंट पर भी है, इसलिए यहीं रहेगा' : 'This label is also on the print, so it stays'));
      const was = await screen();
      await frameTo(torn);
      await pick(q);
      home = await ring();
      await tap(home);
      home = await ring();
      await glide((t) => [[home.cx - 14 * t, home.cy + 45 * t]]);
      last = await ring();
      ok('another frame: the label moves', !!last && last.cy - home.cy > 15, `${say(home)} to ${say(last)}`);
      const moved = await screen();
      await frameTo(print);
      const now = await screen();
      for (const [i] of now.entries()) { const r = await compare(was[i], now[i]); ok(`slide ${i + 1}: back on the print, the label is at home`, same(r), `${num(r.all)} ${r.box ?? ''}`); }
      ok('the place waits in the draft', (await places()).includes('label@'), await places());
      const files = await save(!!process.env.VIDEO);
      for (const [i, f] of files.entries()) for (const pic of f.pics) {
        // where the moved label is on the other frame
        const at = [clip.width * 1.2, 20, clip.width * 2 - 20, clip.height * 0.36].map(Math.round);
        const r = await compare(now[i], pic, at, true);
        ok(`slide ${i + 1}: saved as on the screen, the label at home`, r.all < 5 && !r.best[1] && !r.best[2] && r.here < 5, `off by ${num(r.all)}, there ${num(r.here)}, shift ${r.best.slice(1)}`);
      }
      await frameTo(torn);
      await pick(q);
      ok('the other frame again: the label is where it was moved', near(await ring(), last), say(await ring()));
      const again = await screen();
      for (const [i] of again.entries()) { const r = await compare(moved[i], again[i]); ok(`slide ${i + 1}: and the picture too`, same(r), `${num(r.all)} ${r.box ?? ''}`); }
    }
    if (only && only !== 'two') return;
    const n = await slideCount();
    if (!(await page.locator('.v2-bar .v2-tool:nth-child(1).on').count())) await page.locator('.v2-bar .v2-tool').nth(0).click();
    await pause(1200);
    const two = page.locator('.cr-pn:visible', { hasText: /^2$/ });
    ok('2 per frame is offered', (await two.count()) === 1);
    if (!(await two.count())) return;
    await two.click();
    await pause(1500);
    ok('2 per frame: fewer slides', (await slideCount()) === Math.ceil(n / 2), `${n} to ${await slideCount()}`);
    await stays('name at 2 per frame', page.locator('.v2 .words [data-key$=".name"]').first(), 'Blue kurta', reason, /\.name/);
  },
  async play() {
    const playing = async () => (await page.locator('.cr-mplay.on').count()) > 0;
    await words();
    await goTo();
    const q = page.locator('.v2 .words [data-key]:not([data-key$="price"])').first();
    await typed(q, 'Blue cotton kurta set');
    home = await ring();
    await stop();
    await page.touchscreen.tap(home.cx, home.cy);
    await pause(250);
    const early = await playing();
    await page.evaluate(() => document.activeElement?.blur());
    await pause(1200);
    ok('Words open, a tap on words: picked, not played', !early && !(await playing()) && (await page.locator('.w-grip').count()) > 0);
    const btn = async (name) => {
      const r = await rect('.cr-mplay');
      ok(`${name}: the play button is there, 44 wide, nothing over it`, !!r && r.w >= 44 && r.h >= 44 && (await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.cr-mplay'), [r.cx, r.cy])), say(r));
      await page.touchscreen.tap(r.cx, r.cy);
      await pause(400);
      ok(`${name}: it plays`, (await playing()) && (await page.locator('.cr-mplay-cv').count()) === 1);
      await page.touchscreen.tap(r.cx, r.cy);
      await pause(400);
      ok(`${name}: and stops`, !(await playing()));
    };
    await btn('words picked');
    await screen();
    const r = slideRect;
    await btn('panel closed');
    // a photo: as before, it is picked and the post plays
    await page.touchscreen.tap(r.x + r.w * 0.5, r.y + r.h * 0.45);
    await pause(700);
    ok('a tap beside words opens Photos and plays', (await playing()) && (await page.locator('.v2-bar .v2-tool').nth(0).evaluate((e) => e.classList.contains('on'))));
    await screen();
    ok('no words picked after it', !(await ring()));
  },
};
if (!parts[part]) throw new Error('PART: ' + Object.keys(parts).join(' '));
{
  const n = await slideCount();
  const want = Number(process.env.SLIDES || 0);
  if (want) ok(`${want} slide${want > 1 ? 's' : ''}`, n === want, String(n));
  else console.log(`${n} slides`);
}
await parts[part]();
ok('no errors', !errors.length, errors.slice(0, 2).join(' | ').slice(0, 300));
await close();
console.log(`${st.n - st.bad} of ${st.n} pass`);
process.exit(st.bad ? 1 : 0);
