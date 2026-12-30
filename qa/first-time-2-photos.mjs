#!/usr/bin/env node
/*
 * The photo faults of the second first-time check (features/first-time-2-photos.md), in the app with real photos.
 * URL=<dev server> node qa/first-time-2-photos.mjs    (npx vite: it reads the engine's modules)
 * Three browsers side by side, each with drafts of its own, then one alone for what a loaded machine would upset.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { home, launch, makeChecker, photoDir, photos, readDb, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-ft2-'));
const sample = (name) => path.join(photoDir, fs.readdirSync(photoDir).find((f) => f.startsWith(name + '.') && f.endsWith('.jpg')));

/** One browser and what this script does in it. */
async function open() {
  const { page, errors, close } = await launch({ w: 390, h: 844 });
  page.setDefaultTimeout(30000);
  await home(page);
  const wait = (ms) => page.waitForTimeout(ms);
  /** The newest draft. */
  const draft = async () => JSON.parse((await readDb(page)).drafts.sort((a, b) => b.updated - a.updated)[0].json);
  const stored = async () => (await readDb(page)).drafts.map((d) => JSON.parse(d.json));
  const editor = () => page.waitForSelector('.editor.v2 .a-sheet', { timeout: 60000 });
  const start = async (files) => {
    await home(page);
    await page.locator('input[data-start-photos]').first().setInputFiles(files);
    await editor();
    await wait(1800);
  };
  const tool = (name) => page.getByRole('button', { name, exact: true }).click();
  /** "Another design", and the draft it leaves. */
  const another = async () => {
    const was = (await draft()).tpl;
    const button = page.getByRole('button', { name: 'Another design', exact: true });
    // A tap on the tool that is open closes it, so only when the button is not there.
    if (!(await button.isVisible())) await tool('Photos');
    await button.click();
    for (let i = 0; i < 60 && (await draft()).tpl === was; i++) await wait(300);
    await wait(600);
    return draft();
  };
  /** Types `words` into the box that holds the post's title. */
  const typeTitle = async (words) => {
    const { text } = await draft();
    await tool('Words');
    await wait(500);
    const boxes = page.locator('.editor.v2 textarea');
    const at = (await boxes.evaluateAll((l) => l.map((e) => e.value))).indexOf(text.title);
    await boxes.nth(at).fill(words);
    await boxes.nth(at).blur();
    await wait(1500);
  };
  const undo = async () => (await page.locator('.editor.v2 button[aria-label="Undo"]').first().click(), await wait(1200));
  const reopen = async () => {
    await page.locator('.v2-back').click();
    await page.waitForSelector('.dc-open, .dc');
    await wait(700);
    await page.locator('.dc-open, .dc').first().click();
    await editor();
    await wait(1500);
  };
  return { page, errors, close, wait, draft, stored, editor, start, tool, another, typeTitle, undo, reopen };
}
const shows = (d) => `${d.tpl}=${d.text.title ?? '(no title)'}`;

/** A copy of a sample at this share of its brightness, as a file. */
async function darkened(page, name, share) {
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

async function darkPhoto({ page, start, draft }) {
  const dim = await darkened(page, 'lake-palace', 0.18);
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
  const at = d.raw.flatMap((r, i) => (r?.p && d.pick.indexOf(r.p) === 5 ? [large[i] ? `spot ${i} large` : `spot ${i} small`] : []));
  check('the dark photo is in no large print', at.every((s) => s.endsWith('small')), `${d.tpl}: ${at.join(', ') || 'not used'}`);
  check('and the line does not say a clearer one is shown big', !(await page.locator('.editor.v2').innerText()).includes('clearer one'));
}

async function typedWords({ start, draft, another, typeTitle, undo }) {
  await start(photos.slice(0, 8));
  const own = (await draft()).text.title;
  await typeTitle('Typed by me');
  await undo();
  const b = await another();
  check('words that were undone do not come to the next design', own !== undefined && (b.text.title ?? '') !== 'Typed by me', shows(b));

  await typeTitle('Typed by me');
  const seen = [];
  let lacked = false, after = false;
  for (let i = 0; i < 9 && !after; i++) {
    const d = await another();
    seen.push(d);
    if (d.text.title === undefined) lacked = true;
    else after = lacked;
  }
  check('a typed title is there again after a design with no title field', after && seen.every((d) => d.text.title === undefined || d.text.title === 'Typed by me'), seen.map(shows).join(', '));
  await typeTitle('Typed again');
  const next = [await another(), await another()];
  check('a title typed in between wins over the one before', next.some((d) => d.text.title === 'Typed again') && !next.some((d) => d.text.title === 'Typed by me'), next.map(shows).join(', '));
}

/** Typed on a design reached after one with no title field, then undone all the way back to that one. */
async function undoneFurtherBack({ start, draft, another, typeTitle, undo }) {
  await start(photos.slice(0, 8));
  for (let i = 0; i < 9 && (await draft()).text.title !== undefined; i++) await another();
  const without = await draft();
  const b = await another();
  await typeTitle('Third words');
  await another();
  await undo();
  await undo();
  await undo();
  const back = await draft();
  const again = await another();
  check('words typed and then undone past a design without a title field stay undone', without.text.title === undefined && back.tpl === without.tpl && again.tpl === b.tpl && again.text.title === b.text.title, `${shows(b)}, undone to ${shows(back)}, then ${shows(again)}`);
}

async function closedAndReopened({ page, start, draft, stored, another, typeTitle, reopen }) {
  await start(photos.slice(0, 8));
  await typeTitle('Kept words');
  await another();
  const made = await draft();
  const n = (await stored()).length;
  // Closed and opened again: the editor remembers nothing, only the draft does.
  await reopen();
  const back = await draft();
  const seen = [await another(), await another()];
  const now = (await stored()).length;
  check('a title that came along, closed and reopened: Another design twice makes no new draft', back.tpl === made.tpl && back.text.title === 'Kept words' && now === n, `${shows(back)}, ${seen.map(shows).join(', ')}; drafts ${n} then ${now}`);
  check('and the title is still there where the design has one', seen.every((d) => d.text.title === undefined || d.text.title === 'Kept words') && seen.some((d) => d.text.title === 'Kept words'), seen.map(shows).join(', '));
  for (let i = 0; i < 3 && (await draft()).text.title === undefined; i++) await another();
  const before = (await stored()).length;
  await typeTitle('Changed by hand');
  await another();
  check('a title changed by hand after that makes a copy again', (await stored()).length === before + 1, `drafts ${before} then ${(await stored()).length}`);
}

/** A change made before closing: the post is the person's own, words that came along or not. */
async function changedThenReopened({ page, wait, start, draft, stored, another, typeTitle, tool, reopen }) {
  await start(photos.slice(0, 8));
  await typeTitle('Kept words');
  await another();
  await tool('Type');
  await page.getByRole('button', { name: /Poster/ }).first().click();
  await wait(1500);
  const styled = await draft();
  const n = (await stored()).length;
  await reopen();
  await another();
  const all = await stored();
  const kept = all.some((d) => d.tpl === styled.tpl && d.type.pack === styled.type.pack);
  check('a post restyled, closed and reopened: Another design keeps it in a draft', styled.type.pack === 'poster' && kept && all.length === n + 1, `${styled.tpl} ${styled.type.pack}: ${kept ? 'kept' : 'in no draft'}; drafts ${n} then ${all.length}`);
}

/** In the page, with the hook itself and a `set` that lets a photo placed by hand land just before the press's own change, as an edit not yet redrawn does. */
async function theHook({ page }) {
  await home(page);
  await page.evaluate(() => document.body.append(Object.assign(document.createElement('input'), { type: 'file', multiple: true, id: 'ft2-pick' })));
  await page.setInputFiles('#ft2-pick', photos.slice(0, 8));
  const got = await page.evaluate(async () => {
    const from = async (file, name) => (await (await fetch(file)).text()).match(new RegExp(`"([^"]*/deps/${name}\\.js[^"]*)"`))[1];
    const React = (await import(await from('/src/ui/useAgain.ts', 'react'))).default;
    const { createRoot } = (await import(await from('/src/main.tsx', 'react-dom_client'))).default;
    const { loadFiles } = await import('/src/engine/photo.ts');
    const { chooseDesigns } = await import('/src/engine/design/choose.ts');
    const { forAny } = await import('/src/engine/design/rank.ts');
    const { OFFERED } = await import('/src/templates/designs/index.ts');
    const { openChoice, replaceChoice } = await import('/src/ui/fromPhotos.ts');
    const { settle } = await import('/src/ui/draftEdits.ts');
    const { addSlide, removeSlide } = await import('/src/ui/seqEdit.ts');
    const { useAgain } = await import('/src/ui/useAgain.ts');
    const opened = await loadFiles([...document.querySelector('#ft2-pick').files]);
    // Six spots for eight photos: two wait.
    const first = await chooseDesigns(opened, forAny(OFFERED).filter((t) => t.id === 'd-roll-3')).first;

    /** Is the note of the words that came along still there after this change? */
    const noted = { ...openChoice(opened, first), came: { title: 'Kept words' } };
    const after = (change) => !!settle(noted, change(noted)).came;
    const came = {
      nothing: after((x) => ({ ...x })),
      arranged: after((x) => replaceChoice(x, opened, { design: x.tpl, seq: x.seq, order: [...first.order].reverse(), unused: first.unused })),
      filter: after((x) => ({ ...x, filter: 'mono' })),
      colour: after((x) => ({ ...x, accent: '#123456' })),
      added: after((x) => addSlide(x, 'en')),
      removed: after((x) => removeSlide(x, x.seq[0].id)),
    };

    /** A waiting photo put into the first spot. */
    const place = (x) => ({ ...x, raw: [x.spare[0].img, ...x.raw.slice(1)], spare: [{ img: x.raw[0], crop: 'auto' }, ...x.spare.slice(1)], held: [0], line: undefined });
    const pressed = {};
    for (const button of ['check', 'arrange']) {
      let api, post, hand = null, told = 0, failed = 0;
      const none = () => {};
      const say = () => told++;
      function Host() {
        const [d, setD] = React.useState(() => openChoice(opened, first));
        post = d;
        const set = (fn) => { if (hand) { setD(hand); hand = null; } setD(fn); };
        api = useAgain(d, set, () => null, { moved: say, first: say, design: none, copied: none, failed: () => failed++, full: none });
        return null;
      }
      const root = createRoot(document.body.appendChild(document.createElement('div')));
      const press = async () => (await (button === 'check' ? api.check() : api.arrange()), await new Promise((r) => setTimeout(r, 200)));
      root.render(React.createElement(Host));
      await new Promise((r) => setTimeout(r, 100));
      hand = place;
      await press();
      const there = new Set([...post.raw.map((i) => i?.src), ...post.spare.map((x) => x.img.src)]);
      pressed[button] = { pick: post.pick.length, there: post.pick.filter((f) => there.has(f)).length, held: String(post.held), landed: !hand, told, failed, busy: api.busy };
      // A press whose change is made still says so.
      if (button === 'arrange') (await press(), (pressed[button].then = told));
      root.unmount();
    }
    return { came, pressed };
  });
  const { came, pressed } = got;
  check('the note of words that came along stays with no change and with photos arranged again', came.nothing && came.arranged, JSON.stringify(came));
  check('and goes with a filter, a colour, an added slide and a removed one', !came.filter && !came.colour && !came.added && !came.removed, JSON.stringify(came));
  for (const [button, p] of Object.entries(pressed)) check(`${button === 'check' ? 'Check again' : 'Arrange again'}: a photo placed by hand in that moment stays, and none is lost`, p.landed && p.there === p.pick && p.held === '0', JSON.stringify(p));
  check('Arrange again says photos moved only when they did', pressed.arrange.told === 0 && pressed.arrange.then === 1, JSON.stringify(pressed.arrange));
  check('and each of the two says it did not work, and is ready again', Object.values(pressed).every((p) => p.failed === 1 && !p.busy), JSON.stringify(pressed));
}

const errors = [];
/** One browser for these parts, one after the other. */
const run = async (parts) => {
  const at = await open();
  for (const part of parts) await part(at).catch((e) => check(`${part.name}: ran to the end`, false, String(e).slice(0, 300)));
  errors.push(...at.errors);
  await at.close();
};
await Promise.all([[darkPhoto], [typedWords, undoneFurtherBack], [closedAndReopened, changedThenReopened]].map(run));
// By itself: beside other browsers the faces of some photos can come too late, and then the app rightly turns the press down.
await run([theHook]);
check('no page errors', !errors.length, errors.join(' | '));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${st.n - st.bad}/${st.n} passed (${URL_})`);
process.exit(st.bad ? 1 : 0);
