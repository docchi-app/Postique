#!/usr/bin/env node
/* Customer love: "Hide a line", "Blur the first line" and the frame's soft ends, on chats drawn in a canvas (made-up name and number).
 *   node qa/chat-cover.mjs [OUT]   (own vite server + Chromium). PART=light | dark | ui runs one part, so the parts can run side by side. OUT gets the saved pictures. Exit 1 on any failure. */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';

const OUT = process.argv[2];
const PART = process.env.PART;
const srv = await serve(5196 + ['light', 'dark', 'ui'].indexOf(PART) * 10);
const { browser, page } = await openPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => (localStorage.setItem('postique.dev.creator', '1'), localStorage.setItem('postique.homeSide', 'creator')));
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(srv.url + '/');
await page.waitForSelector('.card', { timeout: 120000 });
const res = await page.evaluate(async (PART) => {
  const load = (p) => import(/* @vite-ignore */ p).catch(() => ({}));
  const { kitStore } = await load('/src/creator/kitStore.ts');
  const { NEUTRAL_KIT } = await load('/src/creator/neutral.ts');
  const { buildCreatorDraft } = await load('/src/creator/draft.ts');
  const { renderDraft } = await load('/src/creator/share/render.ts');
  const { snapshot } = await load('/src/drafts/snap.ts');
  const { switchCreatorFmt } = await load('/src/creator/panels/format.ts');
  const { encode, decode } = await load('/src/drafts/codec.ts');
  const { chatLayersOf, CHAT_CROP } = await load('/src/engine/doc/chatLayouts.ts');
  const { fxImg } = await load('/src/engine/doc/photofx.ts');
  const { lineAt } = await load('/src/engine/doc/chatlines.ts');
  await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Shop', priceLists: [] });
  const out = [];
  const pics = {};
  const ok = (name, pass, note = '') => out.push({ name, pass: !!pass, note });
  /** A chat, 1080 wide. `fs` = text size; `gap` = empty wall under the header. Returns the file and where every line of text is. */
  window.chat = async ({ dark, fs = 46, long, gap = 40 }) => {
    const h = long ? 2340 : 1500;
    const c = Object.assign(document.createElement('canvas'), { width: 1080, height: h });
    const g = c.getContext('2d');
    const C = dark ? { wall: '#0B141A', head: '#1F2C34', a: '#1F2C34', b: '#005C4B', t: '#E9EDEF' } : { wall: '#ECE5DD', head: '#075E54', a: '#FFFFFF', b: '#DCF8C6', t: '#111B21' };
    g.fillStyle = C.wall; g.fillRect(0, 0, 1080, h);
    g.fillStyle = C.head; g.fillRect(0, 0, 1080, 240);
    g.fillStyle = '#fff'; g.font = '600 48px sans-serif'; g.fillText('Asha Test', 200, 170);
    const lines = [];
    const said = [['a', ['The sweets were so fresh', 'Call her on 98765 00000', 'she wants two boxes']], ['b', ['Thank you so much']], ['a', ['मेरा नंबर 98765 00000 है', 'पता: 12 Test Road']], ['b', ['Total 1,250 paid']], ['a', ['Best shop in town']]];
    let y = Math.max(240, h * 0.12) + gap;
    for (let k = 0; y < h - 60; k++) {
      const [who, ls] = said[k % said.length];
      g.font = `${fs}px sans-serif`;
      const w = Math.min(900, Math.max(...ls.map((l) => g.measureText(l).width)) + 60);
      const x = who === 'a' ? 30 : 1050 - w;
      const lh = Math.round(fs * 1.36);
      const bh = ls.length * lh + 36;
      g.fillStyle = C[who]; g.beginPath(); g.roundRect(x, y, w, bh, 24); g.fill();
      g.fillStyle = C.t;
      ls.forEach((t, i) => { const base = y + 18 + lh * (i + 0.76); g.fillText(t, x + 30, base); const m = g.measureText(t); lines.push({ t, x: x + 30, w: m.width, top: base - m.actualBoundingBoxAscent, bot: base + m.actualBoundingBoxDescent, bx: x, bw: w }); });
      y += bh + 26;
    }
    g.fillStyle = C.head; g.fillRect(0, h * 0.94, 1080, h * 0.06);
    return { blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)), ow: 1080, oh: h, lines };
  };
  const px = async (blob) => { const im = await createImageBitmap(blob); const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }); const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; };
  const url = (blob) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  const save = async (d, fmt) => (await renderDraft(d, fmt))[0].blob;
  const put = (d, covers) => ({ ...d, raw: d.raw.map((r) => r && { ...r, covers }) });
  const diff = async (a, b) => { const p = await px(a); const q = await px(b); let n = 0; for (let i = 0; i < p.d.length; i += 4) if (Math.abs(p.d[i] - q.d[i]) + Math.abs(p.d[i + 1] - q.d[i + 1]) + Math.abs(p.d[i + 2] - q.d[i + 2]) > 90) n++; return n; };

  const themes = [false, true].filter((dark) => !PART || PART === (dark ? 'dark' : 'light'));
  for (const dark of themes) for (const fs of [30, 46, 66]) for (const long of [false, true]) {
    const tag = `${dark ? 'dark' : 'light'} ${fs}px ${long ? 'long' : 'short'}`;
    try {
      const f = await window.chat({ dark, fs, long });
      const d = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [f] });
      const im = d.raw[0];
      const H = f.oh;
      if (fs === 46) {
        const L = d.tpl && chatLayersOf('card', 1, { x: 72, y: 330, w: 936, h: 900 });
        pics[tag] = await url(await save(d, 'feed45'));
        ok(`${tag}: no loose fade layer over the frame`, !L.some((l) => l.name === 'chatFade'));
      }
      let bad = [];
      const picked = f.lines.slice(0, 7);
      const covers = picked.map((l) => {
        const c = lineAt(im, (l.x + l.w / 2) / 1080, (l.top + l.bot) / 2 / H);
        const [t, b] = [c[1] * H, (c[1] + c[3]) * H];
        const others = f.lines.filter((o) => o !== l && o.top < b - 2 && o.bot > t + 2 && o.bx === l.bx);
        if (t > l.top + 1 || b < l.bot - 1 || others.length || c[0] * 1080 > l.x || (c[0] + c[2]) * 1080 < l.x + l.w || Math.abs(c[2] * 1080 - l.bw) > 24) bad.push(`${l.t}: ${t | 0}-${b | 0} for ${l.top | 0}-${l.bot | 0}, width ${(c[2] * 1080) | 0}/${l.bw | 0}, touches ${others.length}`);
        return c;
      });
      ok(`${tag}: a tap covers the whole line, only that line, as wide as its bubble`, !bad.length, bad.join(' | '));
      const pic = fxImg({ ...im, covers }, CHAT_CROP);
      const g = pic.el.getContext('2d');
      const sy = Math.round(im.h * (Math.max(0.12, Math.min(0.3, (0.32 * im.w) / im.h))));
      let ink = 0;
      for (const l of picked) { const k = im.w / 1080; const t = Math.round(l.top * k) - sy; if (t < 0) continue; const q = g.getImageData(l.x * k, t, l.w * k, (l.bot - l.top) * k).data; for (let i = 0; i < q.length; i += 4) if (q[i] !== q[0] || q[i + 1] !== q[1] || q[i + 2] !== q[2]) ink++; }
      ok(`${tag}: one flat colour where the letters were`, ink === 0, `${ink} px differ`);
      if (fs === 46 || long) pics[tag + ' covered'] = await url(await save(put(d, covers.slice(1, 2).concat(covers.slice(4, 6))), 'feed45'));
      if (fs === 46 && long) {
        const c = put(d, [covers[1]]);
        ok(`${tag}: draft card shows it`, (await diff(await snapshot(d), await snapshot(c))) > 20);
        const rec = encode(c, () => 'p1');
        ok(`${tag}: kept in the draft record`, /covers\\*":\[\[/.test(JSON.stringify(rec)), JSON.stringify(rec).slice(0, 150));
        const im2 = d.raw[0];
        const back = await decode(rec, 1, new Map([['p1', { id: 'p1', draftId: 'x', blob: im2.src, name: 'a.jpg', type: 'image/jpeg', modified: 0 }]])).catch((e) => String(e));
        ok(`${tag}: comes back from the record`, JSON.stringify(back.raw?.[0]?.covers) === JSON.stringify([covers[1]]), String(back).slice(0, 120));
        const s = switchCreatorFmt(c, 'status916');
        ok(`${tag}: follows to Status`, s.raw[0].covers?.length === 1 && (await diff(await save({ ...s, raw: d.raw }, 'status916'), await save(s, 'status916'))) > 200);
        pics[tag + ' status'] = await url(await save(s, 'status916'));
        const b = { ...d, creator: { ...d.creator, show: { ...d.creator.show, hideName: true } } };
        ok(`${tag}: blur finds the first line`, (await diff(await save(d, 'feed45'), await save(b, 'feed45'))) > 200);
      }
    } catch (e) { ok(tag, false, String(e).slice(0, 200)); }
  }
  for (const dark of themes) try {
    const f = await window.chat({ dark, long: true, gap: 330 });
    const d = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [f] });
    const b = { ...d, creator: { ...d.creator, show: { ...d.creator.show, hideName: true } } };
    const n = await diff(await save(d, 'feed45'), await save(b, 'feed45'));
    ok(`${dark ? 'dark' : 'light'}, empty top: blur changes the first line`, n > 200, `${n} px`);
    pics[`${dark ? 'dark' : 'light'} blur empty top`] = await url(await save(b, 'feed45'));
    for (const frame of ['print', 'stack', 'deckle', 'scallop', 'ticket', 'tag', 'stamp']) pics[`${dark ? 'dark' : 'light'} frame ${frame}`] = await url(await save({ ...d, creator: { ...d.creator, look: { ...d.creator.look, frame } } }, 'feed45'));
    const two = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [f, await window.chat({ dark: !dark, long: true })] });
    pics[`${dark ? 'dark' : 'light'} two`] = await url(await save({ ...two, creator: { ...two.creator, perFrame: 2 } }, 'feed45'));
  } catch (e) { ok('empty top', false, String(e).slice(0, 200)); }
  return { out, pics, file: await url((await window.chat({ dark: true, long: true })).blob) };
}, PART);
const ok = (name, pass, note = '') => res.out.push({ name, pass: !!pass, note });
// by hand: the editor at 390
if (!PART || PART === 'ui') try {
  const png = Buffer.from(res.file.split(',')[1], 'base64');
  await page.waitForSelector('.cr-grid .card');
  await page.locator('.cr-grid .card[data-tid="cr-love"]').click();
  await page.waitForSelector('.v2-top', { timeout: 15000 });
  const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.ci-thumb.empty:visible').first().click()]);
  await ch.setFiles({ name: 'chat.jpg', mimeType: 'image/jpeg', buffer: png });
  const btn = page.locator('.ci-items button:visible', { hasText: 'Hide a line' }).first();
  await btn.waitFor({ timeout: 15000 });
  const bb = await btn.boundingBox();
  ok('button on screen, at least 40 px', bb.height >= 40 && bb.x >= 0 && bb.x + bb.width <= 390, JSON.stringify(bb));
  ok('no Top / Middle / Bottom', (await page.locator('.ci-items .cr-seg button:visible').count()) === 0);
  if (OUT) await page.screenshot({ path: path.join(OUT, 'ui-items.png') });
  await btn.click();
  const pic = page.locator('.hl-pic');
  const at = async (y) => { const b = await pic.boundingBox(); await pic.click({ position: { x: b.width * 0.3, y } }); };
  const n = () => page.locator('.hl-pic i').count();
  await page.waitForTimeout(300);
  const b = await pic.boundingBox();
  const top = Math.max(0.32 * 1080, 0.12 * 2340);
  const yOf = (row) => ((row - top) / 1080) * b.width;
  await at(yOf(410)); await at(yOf(490));
  ok('two taps, two covers', (await n()) === 2, String(await n()));
  if (OUT) await page.screenshot({ path: path.join(OUT, 'ui-hide.png') });
  await at(yOf(490));
  ok('a tap on a cover shows the line again', (await n()) === 1);
  await at(yOf(490));
  await page.locator('.hl-top button').click();
  ok('Done closes', (await page.locator('.hl').count()) === 0);
  await page.locator('.v2-hist button').first().click();
  await btn.click();
  ok('one Undo takes back one cover', (await n()) === 1, String(await n()));
  await page.goBack();
  await page.waitForTimeout(300);
  ok('Back closes only this', (await page.locator('.hl').count()) === 0 && (await page.locator('.editor').count()) > 0);
  await page.waitForTimeout(2500);
  await page.reload();
  await page.waitForTimeout(3000);
  ok('stored draft keeps the cover', await page.evaluate(async () => { for (const { name } of await indexedDB.databases()) { const db = await new Promise((r) => { const q = indexedDB.open(name); q.onsuccess = () => r(q.result); }); for (const s of db.objectStoreNames) { const all = await new Promise((r) => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => r(q.result); }); if (all.some((x) => /covers\\*":\[\[/.test(JSON.stringify(x)))) return true; } } return false; }));
} catch (e) { ok('editor walk', false, String(e).slice(0, 300)); if (OUT) await page.screenshot({ path: path.join(OUT, 'ui-fail.png') }); }
ok('no page errors', !errors.length, errors.join(' | ').slice(0, 300));
if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (const [k, v] of Object.entries(res.pics)) { fs.writeFileSync(path.join(OUT, k.replace(/[ ,]+/g, '-') + '.png'), Buffer.from(v.split(',')[1], 'base64')); } }
for (const r of res.out) console.log(r.pass ? 'PASS' : 'FAIL', r.name, r.pass ? '' : r.note);
await browser.close();
srv.stop?.();
process.exit(res.out.every((r) => r.pass) ? 0 : 1);
