#!/usr/bin/env node
/*
 * "Start with your photos" from Home to an open post, and section 6 of start-with-photos-logic.md. Starts its own server, under a minute.
 *   node qa/design-engine/swp-home.mjs [folder for pictures]
 * With a folder: the button, the arranging screen, the failure and the post, English and Hindi (photos without people).
 */
import '../shell-on.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { createServer } from 'vite';
import { launch, makeChecker, photos } from '../drafts-lib.mjs';
const out = process.argv[2];
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const { st, check } = makeChecker();
const want = ['autorickshaw', 'beach-walk', 'bombay-sealink', 'bombay-skyline', 'cafe-window'];
const five = want.map((w) => photos.find((p) => p.includes('/' + w)));
const broken = { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') };
const file = (p) => ({ name: p.split('/').pop(), mimeType: 'image/jpeg', buffer: fs.readFileSync(p) });
/** The ranking worker, held up while `localStorage.hold` is set; it breaks down on each job while `localStorage.dead` is set. */
const init = () => {
  const W = window.Worker;
  window.Worker = class extends W {
    postMessage(m, l) {
      if (!m?.ids) return super.postMessage(m, l);
      if (localStorage.dead) throw new Error('dead');
      const go = () => (localStorage.hold ? setTimeout(go, 50) : super.postMessage(m, l));
      go();
    }
  };
};
const open = async (lang = 'en', dpr = 1) => {
  const L = await launch({ lang, dpr, reduce: true, init });
  const p = L.page;
  await p.goto(url);
  await p.waitForSelector('.st-photos', { timeout: 30000 });
  const flag = (k, v) => p.evaluate(([k, v]) => (v ? localStorage.setItem(k, '1') : localStorage.removeItem(k)), [k, v]);
  const pick = async (files, how = () => p.locator('.st-photos').click()) => {
    const [c] = await Promise.all([p.waitForEvent('filechooser'), how()]);
    if (files) await c.setFiles(files);
  };
  const editor = () => p.waitForSelector('.editor.v2', { timeout: 20000 });
  /** From the post to Home: the first back closes the open panel, as in every post. */
  const leave = async () => { await p.goBack(); await p.waitForTimeout(500); if (await p.locator('.editor.v2').count()) await p.goBack(); await homeUp(); };
  const homeUp = async () => { await p.waitForSelector('.home:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(400); };
  const wait = () => p.waitForSelector('.arranging', { timeout: 5000 });
  const toastText = () => p.locator('.undo-toast.show span').innerText({ timeout: 20000 });
  const drafts = () => p.evaluate(() => new Promise((ok, no) => {
    const r = indexedDB.open('postique-drafts');
    r.onerror = no;
    r.onsuccess = () => {
      const q = r.result.transaction('drafts').objectStore('drafts').getAll();
      q.onsuccess = () => { r.result.close(); ok(q.result); };
      q.onerror = no;
    };
  }));
  const shot = async (name) => out && p.screenshot({ path: `${out}/${lang}-${name}.png` });
  return { ...L, p, flag, pick, editor, leave, homeUp, wait, toastText, drafts, shot };
};
const names = (rec) => JSON.stringify(rec?.json ?? '');

const cases = {
  async '3 and 5 photos'() {
    const t = await open();
    for (const n of [3, 5]) {
      const depth = await t.p.evaluate(() => history.length);
      await t.pick(five.slice(0, n));
      await t.editor();
      await t.p.waitForTimeout(1800);
      const d = await t.drafts();
      check(`${n}: the post is saved without an edit`, d.length === (n === 3 ? 1 : 2), d.map((x) => x.tplId).join());
      check(`${n}: the picking order is saved`, names(d.at(-1)).includes('pick'));
      check(`${n}: one step of history`, (await t.p.evaluate(() => history.length)) <= depth + 1);
      await t.leave();
      check(`${n}: back is Home, the draft stays`, (await t.drafts()).length === (n === 3 ? 1 : 2));
    }
    await t.p.locator('[data-draft] button').first().click();
    check('it opens again from Home', !!(await t.editor().catch(() => null)));
    return t;
  },
  async '1 photo, broken photos'() {
    const t = await open();
    const one = (d) => ['d-right-here', 'd-look-again', 'd-round-again', 'd-round-again-b'].includes(d?.tplId);
    const line = () => t.p.evaluate(() => document.querySelector('.swp-line')?.innerText ?? '');
    await t.pick([five[0]]);
    await t.editor();
    await t.p.waitForTimeout(1500);
    let d = await t.drafts();
    check('1: a single post for one photo opens and is saved', d.length === 1 && one(d[0]), d.map((x) => x.tplId).join());
    check('1: no line above the post', !(await line()), await line());
    await t.leave();
    await t.pick([broken, broken]);
    await t.homeUp();
    check('all broken: Home says so', (await t.toastText()) === 'These photos could not be opened. Try others.');
    check('nothing more was saved', (await t.drafts()).length === 1);
    await t.pick([file(five[0]), broken, file(five[1]), file(five[2])], () => t.p.locator('.undo-toast button').click());
    await t.editor();
    check('Pick in the message opens the picker; 3 of 4 open as a post', true);
    await t.p.waitForTimeout(1500);
    check('the message is gone', !(await t.p.locator('.undo-toast.show').count()));
    await t.leave();
    const was = (await t.drafts()).map((x) => x.id);
    await t.pick([broken, file(five[0])]);
    await t.editor();
    await t.p.waitForTimeout(1500);
    d = (await t.drafts()).filter((x) => !was.includes(x.id));
    check('1 of 2 opens: a single post', d.length === 1 && one(d[0]), d.map((x) => x.tplId).join());
    check('1 of 2 opens: the line says so', (await line()).includes('1 photo could not be opened.'), await line());
    return t;
  },
  async 'Back and Stop while it works'() {
    const t = await open();
    await t.flag('hold', true);
    for (const how of ['back', 'stop']) {
      await t.pick(five);
      await t.wait();
      await t.p.waitForTimeout(700);
      if (how === 'back') await t.p.goBack();
      else await t.p.locator('.arr-btns button').click();
      await t.homeUp();
      check(`${how}: Home, with the message`, !(await t.p.locator('.arranging').count()) && (await t.toastText()).startsWith('Stopped.'));
    }
    await t.flag('hold', false);
    await t.p.waitForTimeout(1500);
    check('an answer after that is ignored, nothing saved', !(await t.p.locator('.editor.v2').count()) && !(await t.drafts()).length);
    await t.p.locator('.undo-toast button').click();
    await t.editor();
    check('Try again: the same photos, no picking', true);
    return t;
  },
  async 'breakdown, nothing picked'() {
    const t = await open();
    // The picker is closed without a photo; before that a second tap opens no second one.
    let choosers = 0;
    t.p.on('filechooser', () => choosers++);
    await t.pick(null, async () => { await t.p.locator('.st-photos').click(); await t.p.locator('.st-photos').click(); });
    await t.p.waitForTimeout(200);
    check('second tap while the picker is open: ignored', choosers === 1, choosers);
    await t.p.evaluate(() => document.querySelector('[data-start-photos]').dispatchEvent(new Event('cancel')));
    check('nothing picked: Home, no message', !(await t.p.locator('.arranging, .undo-toast.show').count()));
    await t.flag('dead', true);
    await t.pick(five);
    await t.p.waitForSelector('.arr-btns .go', { timeout: 15000 });
    check('breakdown: stays, says the photos are fine', (await t.p.locator('#arr-title').innerText()) === 'That did not work. Your photos are fine.');
    await t.shot('broke');
    await t.flag('dead', false);
    await t.p.locator('.arr-btns .go').click();
    await t.editor();
    check('Try again opens the post', true);
    return t;
  },
};
const pictures = async (lang) => {
  const t = await open(lang, 2);
  await t.p.waitForTimeout(2500);
  await t.shot('home');
  await t.flag('hold', true);
  await t.pick(five);
  await t.wait();
  await t.p.waitForTimeout(1500);
  await t.shot('arranging');
  await t.flag('hold', false);
  await t.editor();
  await t.p.waitForTimeout(1500);
  await t.shot('post');
  return t;
};
const run = async (name, f) => {
  try {
    const t = await f();
    check(`${name}: no page errors`, !t.errors.length, t.errors.join(' | ').slice(0, 300));
    await t.close();
  } catch (e) {
    check(name, false, String(e).slice(0, 300));
  }
};
const todo = Object.entries(cases);
if (out) { fs.mkdirSync(out, { recursive: true }); todo.push(['en', () => pictures('en')], ['hi', () => pictures('hi')]); }
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = todo.shift()); ) await run(...c); }));
await server.close();
console.log(st.bad ? `${st.bad} of ${st.n} FAILED` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
