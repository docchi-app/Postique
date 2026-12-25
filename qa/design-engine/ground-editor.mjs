#!/usr/bin/env node
/*
 * The photo behind the whole post in the real editor: node qa/design-engine/ground-editor.mjs      (SHOTS=folder: pictures at 390 px)
 * For this test only, "sea-line" is designs/ground-photo.json and every second other design gets a photo ground.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, makeChecker, photos } from '../drafts-lib.mjs';
import { finderFiles } from './page.mjs';
import { FILES } from './files.mjs';

const example = JSON.parse(readFileSync(new URL('./designs/ground-photo.json', import.meta.url), 'utf8'));
const names = FILES.filter((f) => f.includes('/templates/')).map((f) => basename(f));
const given = new Set(names.filter((f, i) => i % 2 === 0 && JSON.parse(readFileSync(FILES.find((x) => basename(x) === f), 'utf8')).slides.length > 1));
const grounds = {
  name: 'test-grounds',
  enforce: 'pre',
  transform(code, id) {
    const f = basename(id);
    if (!id.includes('/templates/designs/') || !names.includes(f)) return null;
    const d = JSON.parse(code);
    if (f === 'sea-line.json') return JSON.stringify({ ...example, id: d.id, about: d.about, plainName: d.plainName, slides: example.slides.map((s) => ({ ...s, parts: s.parts.map((p) => (p.kind === 'word' ? { ...p, plain: p.text } : p)) })) });
    return given.has(f) ? JSON.stringify({ ...d, ground: { ...example.ground, dim: 0.4 } }) : null;
  },
};
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, plugins: [grounds] });
await server.listen();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const { st, check } = makeChecker();
const J = JSON.stringify;
const file = (name) => photos.find((p) => basename(p).startsWith(name + '.'));
const six = ['dupatta-turned', 'hands-linked', 'friends-two-now', 'sand-feet', 'bangles-hands', 'friends-roadtrip'].map(file);
const [BACK, OTHER] = ['friends-beach-backs', 'friends-sunset-backs'].map(file);

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
page.on('pageerror', (e) => check('no page error', false, e.message));
await finderFiles(page);
const state = () => page.evaluate(() => window.t.state());
const pic = async () => (await page.waitForTimeout(1500), page.locator('.v2 .preview-canvas canvas').first().evaluate((c) => c.toDataURL()));
const shot = async (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/ground-${n}.png` });
const tile = () => page.locator('button[aria-label="Background"]:visible').first();
const choose = async (button, f) => {
  const [c] = await Promise.all([page.waitForEvent('filechooser'), button.click()]);
  await c.setFiles(f);
  await page.waitForTimeout(1200);
};
// The half sheet and the open one each have their own row of buttons for the chosen photo.
const act = (name) => page.locator('.h-actions:visible, .pg-actions:visible').getByRole('button', { name, exact: true });
const pick = async () => (await act('Remove').count()) || (await tile().click(), await page.waitForTimeout(400));
const off = async () => { if (await act('Remove').count()) { await tile().click(); await page.waitForTimeout(400); } };
const rest = () => page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: 40000 }).then(() => page.waitForTimeout(500));
const press = async (i) => { await off(); await page.locator('.swp-two:visible .swp-b').nth(i).click(); await page.waitForTimeout(80); await rest(); return state(); };
const last = (s) => s.raw.at(-1);
const front = (s) => J(s.raw.slice(0, -1));

try {
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/swp-draft.html');
  await page.waitForSelector('body[data-ready]', { state: 'attached', timeout: 60000 });
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'f'; document.body.prepend(i); });
  await page.setInputFiles('#f', six);
  await page.evaluate(() => window.t.open([...document.getElementById('f').files], 'sea-line', {}));
  await page.waitForSelector('.editor.v2 .swp-two');
  await rest();

  const s0 = await state(), p0 = await pic();
  const sub = () => page.locator('.v2-sub b').first().innerText();
  const n0 = await sub();
  check('opens with an empty spot for the ground, last', last(s0) === '-' && s0.raw.slice(0, -1).every((r) => r !== '-'), J(s0.raw));
  await shot('empty');
  await choose(tile(), BACK);
  const s1 = await state(), p1 = await pic();
  check('added: it is last, the slides keep their photos, the count is the same', last(s1) === basename(BACK) && front(s1) === front(s0) && (await sub()) === n0, await sub());
  check('added: the picture shows it', p1 !== p0);
  await shot('added');
  await pick();
  await choose(act('Replace'), OTHER);
  const s2 = await state(), p2 = await pic();
  check('replaced', last(s2) === basename(OTHER) && front(s2) === front(s0) && p2 !== p1);
  await pick();
  await act('Remove').click();
  const s3 = await state();
  check('removed: the drawn ground is back', last(s3) === '-' && front(s3) === front(s0) && (await pic()) === p0, J(s3.raw));
  await choose(tile(), BACK);
  await off();

  /** The post drawn from the draft itself: the same however the view stands. */
  const seen = () => page.evaluate(async () => {
    const [{ draftInput }, { slotImages }, { renderFrame, STILL_TIME }, { withCrop }] = await Promise.all(['/src/ui/draftInput.ts', '/src/ui/Editor.tsx', '/src/engine/render.ts', '/src/engine/crop.ts'].map((p) => import(p)));
    const [d, c] = [window.t.draft(), document.createElement('canvas')];
    [c.width, c.height] = [d.seq.length * 720 + 1440, 900];
    renderFrame(c, { ...draftInput(d), photos: slotImages(d).map((im, i) => withCrop(im, d.crop?.[i])), watermark: false }, STILL_TIME, { x: 0, w: c.width / 2 });
    return c.toDataURL();
  });
  const apart = (a, b) => page.evaluate(async (two) => {
    const [x, y] = await Promise.all(two.map(async (u) => {
      const i = new Image(); i.src = u; await i.decode();
      const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }).getContext('2d');
      c.drawImage(i, 0, 0);
      return c.getImageData(0, 0, i.width, i.height).data;
    }));
    return x.length === y.length ? x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0) / x.length : 255;
  }, [a, b]);
  // Moved with one finger, zoomed with two, taken back, and opened again as it was.
  const pan = async () => J((await state()).crop);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
  const box = await page.locator('.v2 .preview-canvas canvas').first().boundingBox();
  // Low on slide 1, under its print: only the ground is there.
  const [gx, gy] = [box.x + box.width * 0.3, box.y + box.height * 0.88];
  await touch('touchStart', [gx, gy]); await touch('touchEnd'); await page.waitForTimeout(500);
  check('a tap beside the prints chooses the ground', (await page.locator('.h-thumb.on').getAttribute('aria-label')) === 'Background');
  const k0 = await seen();
  const g0 = await pan(), m0 = await pic();
  await touch('touchStart', [gx, gy]); await page.waitForTimeout(300);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [gx + i * 5, gy - i * 7]);
  await touch('touchEnd');
  const m1 = await pic(), g1 = await pan();
  check('moved with one finger', g1 !== g0 && m1 !== m0, g1.slice(-120));
  await touch('touchStart', [gx, gy], [gx + 60, gy]); await page.waitForTimeout(200);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [gx - i * 3, gy], [gx + 60 + i * 8, gy]);
  await touch('touchEnd');
  const m2 = await pic(), g2 = await pan();
  check('zoomed with two fingers', g2 !== g1 && m2 !== m1, g2.slice(-120));
  await shot('zoomed');
  await off();
  const kept = await pan(), k1 = await state(), k2 = await seen();
  await page.evaluate(() => window.t.reopen()); await page.waitForTimeout(1200);
  // Opened again, photos are prepared at another size: the same picture, not the same bytes.
  const off2 = await apart(k2, await seen());
  check('moved and zoomed: saved and opened again the same', (await pan()) === kept && J((await state()).raw) === J(k1.raw) && off2 * 10 < (await apart(k0, k2)), `mean difference ${off2.toFixed(2)} of 255; the picture before the move is ${(await apart(k0, k2)).toFixed(2)} off`);


  const add = page.locator('.a-row .pchip.add:not(.rm)'), rm = page.locator('.a-row .pchip.add.rm');
  await add.click(); await page.waitForTimeout(700);
  const s4 = await state();
  check('a slide added: the ground stays last', last(s4) === basename(BACK) && s4.raw.length > s0.raw.length && s4.seq !== s0.seq, J(s4.raw));
  check('slides added and removed by hand keep what was held', (await page.evaluate(() => window.t.slides())).filter((x) => x === 'bad').length === 0, J([await page.evaluate(() => window.t.slides()), (await state()).seq]));
  await rm.click(); await page.waitForTimeout(700);
  const s5 = await state();
  check('a slide removed: the ground stays last', last(s5) === basename(BACK) && s5.raw.length === s0.raw.length && front(s5) === front(s0), J(s5.raw));

  // The editor moves photos, not slides: the ground changes places with the last slide's photo, and back.
  await pick();
  await page.locator('.h-actions:visible').getByRole('button', { name: /Swap/ }).click();
  await page.locator('.h-thumb:visible').nth(s0.raw.length - 2).click(); await page.waitForTimeout(500);
  const s6 = await state();
  const went = s6.raw.indexOf(basename(BACK));
  check('changed places with a slide photo: that photo is the ground now', went >= 0 && went < s6.raw.length - 1 && last(s6) === s5.raw[went] && s6.raw.filter((r, i) => r !== s5.raw[i]).length === 2, J(s6.raw));
  await page.locator('.v2-top button[aria-label="Undo"]').click(); await page.waitForTimeout(500);
  check('moved back by Undo', J((await state()).raw) === J(s5.raw));
  await off();

  const a1 = await press(0);
  check('Arrange again: other places, the same ground', last(a1) === basename(BACK) && front(a1) !== front(s5) && a1.tpl === s5.tpl && !a1.raw.slice(0, -1).includes(basename(BACK)), J(a1.raw));

  // A photo placed by hand makes "Another design" keep the open post as a copy: the ground must be in the new one all the same.
  await page.locator('.h-thumb[aria-label^="1 of "]:visible').first().click(); await page.waitForTimeout(400);
  await choose(act('Replace'), file('bangles-hands'));
  if (await page.locator('.h-thumb.on:visible').count()) await page.locator('.h-thumb.on:visible').first().click();
  const h1 = await press(1);
  check('Another design with a photo placed by hand: the ground is still there', h1.tpl !== a1.tpl && [h1.raw.at(-1), ...h1.spare].includes(basename(BACK)), J([h1.tpl, h1.raw, h1.spare]));

  // Another design, some with a place for it and some without.
  const met = { yes: 0, no: 0 };
  const has = (id) => given.has(id.replace(/^d-/, '') + '.json') || id === 'd-sea-line';
  let wrong = '';
  // On past the first without one: the photo that waited there goes behind the next design with a place for it.
  let after = false;
  for (let i = 0; i < 14; i++) {
    const s = await press(1);
    const y = !!(await page.evaluate(() => [...document.querySelectorAll('button[aria-label="Background"]')].length));
    const ok = has(s.tpl) ? y && last(s) === basename(BACK) && !s.raw.slice(0, -1).includes(basename(BACK)) : !y && s.spare.includes(basename(BACK)) && !s.raw.includes(basename(BACK));
    met[has(s.tpl) ? 'yes' : 'no']++;
    if (!ok) { wrong = `${s.tpl} ${J(s.raw)} ${J(s.spare)}`; break; }
    if (met.no && has(s.tpl)) { after = true; break; }
  }
  check('Another design: the ground goes along, or waits where the design has none', !wrong && after, wrong || J(met));
  await shot('another');

  // Only the ground: saved, opened again.
  await page.evaluate(() => window.t.old('sea-line'));
  await page.waitForTimeout(1200);
  await choose(tile(), BACK);
  const o1 = await state(), q1 = await seen();
  await page.evaluate(() => window.t.reopen()); await page.waitForTimeout(1200);
  const o2 = await state();
  check('only the ground: saved and opened again the same', last(o1) === basename(BACK) && o1.raw.slice(0, -1).every((r) => r === '-') && J(o1.raw) === J(o2.raw) && (await seen()) === q1, J(o2.raw));
  await shot('only');

  // A record written before the spot existed. Compared once the photos are ready and nothing changes any more.
  const rested = async () => {
    await page.waitForTimeout(1000);
    for (let i = 0, was = ''; i < 12; i++) { const now = await seen(); if (now === was) return; was = now; await page.waitForTimeout(700); }
  };
  await page.evaluate(() => window.t.open([...document.getElementById('f').files], 'sea-line', {}));
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.t.reopen()); await rested();
  const b1 = await state(), r1 = await seen();
  const len = await page.evaluate(() => window.t.early()); await rested();
  const b2 = await state();
  check('a draft from before: every photo, crop and word as it was, the ground empty', len === b1.raw.length - 1 && J(b1) === J(b2) && last(b2) === '-' && (await seen()) === r1, `${len} stored, ${b2.raw.length} opened`);
} catch (e) {
  check('ran to the end', false, e.message.split('\n').slice(0, 3).join(' '));
  await shot('error');
}
await browser.close();
await server.close();
console.log(`${st.n} checks, ${st.bad} bad`);
process.exit(st.bad ? 1 : 0);
