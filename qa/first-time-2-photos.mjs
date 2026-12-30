#!/usr/bin/env node
/*
 * The photo faults of the second first-time check (features/first-time-2-photos.md), in the app with real photos.
 * URL=<dev server> node qa/first-time-2-photos.mjs    (npx vite: it reads the engine's modules)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { home, launch, makeChecker, photoDir, photos, readDb, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-ft2-'));
const sample = (name) => path.join(photoDir, fs.readdirSync(photoDir).find((f) => f.startsWith(name + '.') && f.endsWith('.jpg')));

const { page, errors, close } = await launch({ w: 390, h: 844 });
page.setDefaultTimeout(30000);
await home(page);

/** A copy of a sample at this share of its brightness, as a file. */
async function darkened(name, share) {
  const data = await page.evaluate(async ([url, k]) => {
    const bm = await createImageBitmap(await (await fetch(url)).blob());
    const c = Object.assign(document.createElement('canvas'), { width: bm.width, height: bm.height });
    const g = c.getContext('2d');
    g.drawImage(bm, 0, 0);
    g.fillStyle = `rgba(0,0,0,${1 - k})`;
    g.fillRect(0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [`/samples/full/${path.basename(sample(name))}`, share]);
  const file = path.join(tmp, `${name}-dark.jpg`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  return file;
}
/** The newest draft. */
const draft = async () => JSON.parse((await readDb(page)).drafts.sort((a, b) => b.updated - a.updated)[0].json);
/** The number of the picked photo in each spot, from 1. */
const spotsNow = (d) => d.raw.map((r) => (r?.p ? d.pick.indexOf(r.p) + 1 : 0));
const editor = () => page.waitForSelector('.editor.v2 .a-sheet', { timeout: 60000 });
const said = () => page.locator('.editor.v2').innerText();
async function start(files) {
  await home(page);
  await page.locator('input[data-start-photos]').first().setInputFiles(files);
  await editor();
  await page.waitForTimeout(1800);
}

const dim = await darkened('lake-palace', 0.18);
{
  const lights = await page.evaluate(async (urls) => {
    const { loadFile } = await import('/src/engine/photo.ts');
    const { readPhoto } = await import('/src/engine/design/read.ts');
    const out = [];
    for (const url of urls) out.push((await readPhoto(await loadFile(new File([await (await fetch(url)).blob()], 'p.jpg', { type: 'image/jpeg' })), 100)).light);
    return out;
  }, ['cake-candles', 'night-city-neon', 'diya-diwali', 'sparkler', 'friends-three'].map((n) => `/samples/full/${path.basename(sample(n))}`));
  check('a night, candles, lamps and a silhouette are not read as dark', lights.every((l) => l !== 'dark'), lights.join(' '));

  // The set of the check: the dark one sixth.
  const set = ['friends-three', 'goa-beach-wide', 'selfie-best', 'biryani', 'call-her-laugh', null, 'walk-park', 'friends-dhaba', 'mehndi-face', 'concert-crowd', 'bride-feet', 'call-them-dance'];
  await start(set.map((n) => (n ? sample(n) : dim)));
  const d = await draft();
  const large = await page.evaluate(async ([id, seq]) => {
    const { OFFERED } = await import('/src/templates/designs/index.ts');
    const { forAny } = await import('/src/engine/design/rank.ts');
    const { spotsOf } = await import('/src/engine/design/arrange.ts');
    return spotsOf(forAny(OFFERED).find((t) => t.id === id), seq).map((s) => s.large);
  }, [d.tpl, d.seq]);
  const at = spotsNow(d).flatMap((p, i) => (p === 6 ? [large[i] ? `spot ${i} large` : `spot ${i} small`] : []));
  check('the dark photo is in no large print', at.every((s) => s.endsWith('small')), `${d.tpl}: ${at.join(', ') || 'not used'}`);
  check('and the line does not say a clearer one is shown big', !(await said()).includes('clearer one'));
}

const tool = (name) => page.getByRole('button', { name, exact: true }).click();
/** "Another design", and the draft it leaves. */
async function another() {
  const was = (await draft()).tpl;
  const button = page.getByRole('button', { name: 'Another design', exact: true });
  // A tap on the tool that is open closes it, so only when the button is not there.
  if (!(await button.isVisible())) await tool('Photos');
  await button.click();
  for (let i = 0; i < 60 && (await draft()).tpl === was; i++) await page.waitForTimeout(300);
  await page.waitForTimeout(600);
  return draft();
}
/** Types `words` into the box that holds the post's title. */
async function typeTitle(words) {
  const { text } = await draft();
  await tool('Words');
  await page.waitForTimeout(500);
  const boxes = page.locator('.editor.v2 textarea');
  const at = (await boxes.evaluateAll((l) => l.map((e) => e.value))).indexOf(text.title);
  await boxes.nth(at).fill(words);
  await boxes.nth(at).blur();
  await page.waitForTimeout(1500);
}
{
  await start(photos.slice(0, 8));
  const own = (await draft()).text.title;
  await typeTitle('Typed by me');
  await page.locator('.editor.v2 button[aria-label="Undo"]').first().click();
  await page.waitForTimeout(1500);
  const b = await another();
  check('words that were undone do not come to the next design', own !== undefined && (b.text.title ?? '') !== 'Typed by me', `${b.tpl}: ${b.text.title}`);

  await typeTitle('Typed by me');
  const seen = [];
  let lacked = false, want = 'Typed by me', after = false;
  for (let i = 0; i < 9 && !after; i++) {
    const d = await another();
    seen.push(`${d.tpl}=${d.text.title ?? '(no title)'}`);
    if (d.text.title === undefined) lacked = true;
    else after = lacked;
  }
  check('a typed title is there again after a design with no title field', after && seen.every((x) => x.endsWith('(no title)') || x.endsWith(want)), seen.join(', '));
  want = 'Typed again';
  await typeTitle(want);
  const next = [await another(), await another()].map((d) => `${d.tpl}=${d.text.title ?? '(no title)'}`);
  check('a title typed in between wins over the one before', next.some((x) => x.endsWith(want)) && !next.some((x) => x.endsWith('Typed by me')), next.join(', '));
}

check('no page errors', !errors.length, errors.join(' | '));
await close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${st.n - st.bad}/${st.n} passed (${URL_})`);
process.exit(st.bad ? 1 : 0);
