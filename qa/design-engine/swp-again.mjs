#!/usr/bin/env node
/*
 * The buttons of a post begun with photos (T11 without Home): Arrange again, Another design, Check again, the line, the new draft.
 * Own server, about a minute:  node qa/design-engine/swp-again.mjs [a,b,c,d,e,f]     (SHOTS=folder: pictures at 390 px)
 */
import '../shell-on.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, makeChecker, photos } from '../drafts-lib.mjs';
import { finderFiles } from './page.mjs';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const { st, check } = makeChecker();
const J = JSON.stringify;
const same = (name, a, b) => check(name, J(a) === J(b), J(a) === J(b) ? '' : Object.keys(a ?? {}).filter((k) => J(a[k]) !== J(b?.[k])).map((k) => `${k}: ${J(a[k])} <> ${J(b?.[k])}`).join(' ').slice(0, 300));
const SHOTS = process.env.SHOTS;

async function open(lang = 'en') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await finderFiles(page);
  await page.addInitScript((lang) => {
    localStorage.setItem('postique.lang', lang);
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(u, o) { super(u, o); this.face = String(u).includes('face-worker'); }
      postMessage(m, l) { if (!(this.face && window.silent && m.id)) super.postMessage(m, l); }
    };
    // Every toast that was shown, also one replaced at once.
    window.said = [];
    new MutationObserver(() => { const t = [...document.querySelectorAll('body > div[role=status], .a-title.status')].map((x) => x.textContent).join('|'); if (t && window.said.at(-1) !== t) window.said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });
  }, lang);
  const p = {
    page, ctx, errors,
    start: async () => {
      await page.goto(base + 'qa/design-engine/swp-draft.html');
      await page.waitForSelector('body[data-ready]', { state: 'attached', timeout: 30000 });
      await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'f'; document.body.prepend(i); });
    },
    begin: async (n, over = 0) => {
      await page.setInputFiles('#f', photos.slice(0, n));
      await page.evaluate(([over, lang]) => window.t.begin([...document.getElementById('f').files], over, lang), [over, lang]);
      await page.waitForSelector('.editor.v2 .swp-two');
      await page.waitForTimeout(1000);
      return p.state();
    },
    state: () => page.evaluate(() => window.t.state()),
    set: async (x) => (await page.evaluate((x) => window.t.set(x), x), await page.waitForTimeout(400)),
    btn: (i) => page.locator('.swp-two:visible .swp-b').nth(i),
    rest: async () => { await page.waitForTimeout(60); await page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true], .swp-line [aria-busy=true]'), null, { timeout: 30000 }); await page.waitForTimeout(300); },
    // A chosen photo hides the buttons in the half sheet: it is let go first.
    press: async (i) => { const on = page.locator('.h-panel.hz .h-thumb.on'); if (await on.count()) { await on.first().evaluate((b) => b.click()); await page.waitForTimeout(300); } await page.evaluate(() => (window.said = [])); await p.btn(i).evaluate((b) => b.click()); await p.rest(); return page.evaluate(() => window.said.join(' / ')); },
    top: async (n) => (await page.locator(`.v2-top button[aria-label="${n}"]`).click(), await page.waitForTimeout(500), p.state()),
    line: async () => ((await page.locator('.swp-line').count()) ? page.locator('.swp-line').innerText() : ''),
  };
  return p;
}
const noAgain = ({ again, ...x }) => x;

const parts = {
  /** Arrange again round and round, Another design round and round, Undo and Redo, a dropped answer, second taps. */
  async a() {
    const p = await open(); await p.start();
    const s0 = await p.begin(7);
    const l0 = await p.line();
    check('a: 7 photos open with a line', !!s0.line && !!l0, l0);
    let was = s0, first = false, n = 0;
    const seen = new Set([J(s0.raw)]);
    for (; n < 9; n++) {
      const said = await p.press(0);
      const now = await p.state();
      if (/Back to the first/.test(said)) { first = true; same('a: Back to the first: photos, spares and line of the first', noAgain(now), noAgain(s0)); same('a: undo of it', await p.top('Undo'), was); same('a: redo of it', await p.top('Redo'), now); break; }
      if (seen.has(J(now.raw)) || now.tpl !== s0.tpl || !/Photos moved around/.test(said) || (now.line && ![1, 2, 3, 10, 11].includes(now.line.row))) check('a: arrange again gives a new order', false, said + J(now.line));
      seen.add(J(now.raw));
      if (!n) { same('a: undo of Arrange again', await p.top('Undo'), s0); same('a: redo of it', await p.top('Redo'), now); }
      was = now;
    }
    check('a: orders, then back to the first', first && n >= 2, `${n} orders`);
    // Another design, all the way round.
    let at = await p.state(); const start = at.tpl; const tpls = [start]; const own = []; let wrapped = '';
    for (let i = 0; i < 24 && !wrapped; i++) {
      const said = await p.press(1);
      const now = await p.state();
      if (!i) { same('a: undo of Another design', await p.top('Undo'), at); same('a: redo of it', await p.top('Redo'), now); }
      if (/Back to the first: /.test(said)) wrapped = said;
      else if (tpls.includes(now.tpl)) check('a: another design is a new one', false, now.tpl);
      const best = await p.page.evaluate(() => window.t.arranged());
      if (J(now.raw.slice(0, best.length)) !== J(best)) own.push(now.tpl);
      tpls.push(now.tpl); at = now;
    }
    check('a: every design comes with its photos arranged, also past the tenth', !own.length, own.join());
    check('a: all designs once, then the first', wrapped && tpls.at(-1) === start && tpls.length - 1 === 17, `${tpls.length - 1}: ${wrapped}`);
    // Two taps in one go are one step; an edit while it works drops the answer.
    await p.page.evaluate(() => { const b = [...document.querySelectorAll('.swp-two')].find((x) => x.offsetWidth).lastChild; b.click(); b.click(); });
    await p.rest();
    check('a: a second tap while busy is ignored', (await p.state()).tpl === tpls[1], (await p.state()).tpl);
    const b4 = await p.state();
    await p.page.evaluate(() => { [...document.querySelectorAll('.swp-two')].find((x) => x.offsetWidth).firstChild.click(); setTimeout(() => window.t.set({ filter: 'mono' })); });
    await p.rest();
    const aft = await p.state();
    check('a: edited while it works: the answer is dropped, the edit stays', aft.filter === 'mono' && J(aft.raw) === J(b4.raw));
    check('a: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
  /** Holds by hand, grey buttons, 1 photo, the finder silent and then not, the rows of the pick. */
  async b() {
    const p = await open(); await p.start();
    // 14 photos are too many for some designs: go on to one with spares.
    await p.begin(14);
    for (let i = 0; i < 8 && !(await p.state()).spare.length; i++) await p.press(1);
    let s = await p.state();
    await p.page.waitForFunction(() => !document.querySelector('.a-title.status'), null, { timeout: 12000 });
    const head = await p.page.locator('.a-title').innerText();
    check('b: the header counts', head.includes(`${new Set(s.raw).size} in, ${s.spare.length} spare`), head.replace('\n', ' · '));
    const y = await p.page.evaluate(() => [document.querySelector('.h-panel.hz .pstrip').getBoundingClientRect().bottom, document.querySelector('.h-panel.hz .swp-two').getBoundingClientRect()].map((x) => x.bottom ?? x).concat(document.querySelector('.v2-bar').getBoundingClientRect().top, document.querySelector('.h-panel.hz .swp-two').getBoundingClientRect().top));
    check('b: half sheet: buttons under the photos and above the bar', y[3] >= y[0] && y[1] <= y[2] + 1, y.map(Math.round).join());
    await p.page.locator('.h-panel.hz .h-thumb.spare').first().evaluate((x) => x.click());
    await p.page.waitForTimeout(500);
    let h = await p.state();
    check('b: a spare tapped in is held, no line', h.held.length === 1 && h.raw[h.held[0]] === s.spare[0] && !h.line, J(h.held));
    let said = await p.press(0);
    let r = await p.state();
    check('b: Arrange again leaves the spare that was put in', J(r.raw) !== J(h.raw) && r.raw[h.held[0]] === h.raw[h.held[0]] && r.held.join() === h.held.join(), said);
    const slot = r.raw.findIndex((_, i) => !r.held.includes(i));
    await p.page.evaluate(() => 0);
    const thumbs = p.page.locator('.h-panel.hz .h-thumb:not(.spare)');
    await thumbs.nth(slot).click();
    await p.page.waitForTimeout(400);
    const low = await p.page.evaluate(() => [Math.max(...[...document.querySelectorAll('.h-panel.hz > *')].map((x) => x.getBoundingClientRect().bottom)), document.querySelector('.v2-bar').getBoundingClientRect().top].map(Math.round));
    check('b: a photo chosen: its actions fit in the half sheet', low[0] <= low[1] + 1 && !(await p.page.locator('.h-panel.hz .swp-two').count()), low.join());
    if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/selected.png` });
    const [fc] = await Promise.all([p.page.waitForEvent('filechooser'), p.page.locator('.h-actions .chip:visible').first().click()]);
    await fc.setFiles(photos[20]);
    await p.page.waitForTimeout(1500);
    h = await p.state();
    const put = h.raw.indexOf(photos[20].split('/').pop());
    check('b: a replaced photo is held', put >= 0 && h.held.includes(put) && h.pick.length >= 14, J([put, h.held]));
    said = await p.press(0);
    r = await p.state();
    check('b: Arrange again leaves both', J(r.raw) !== J(h.raw) && h.held.every((i) => r.raw[i] === h.raw[i]), said);
    await p.set({ held: r.raw.map((_, i) => i) });
    const b4 = await p.state();
    check('b: all held: grey, says so', (await p.btn(0).innerText()) === 'You placed them all' && (await p.btn(0).getAttribute('aria-disabled')) === 'true');
    await p.press(0);
    same('b: the grey button does nothing', await p.state(), b4);
    await p.begin(3); await p.page.evaluate(() => window.t.one()); await p.page.waitForTimeout(500);
    s = await p.state();
    check('b: 1 photo: only Another design', (await p.page.locator('.h-panel.hz .swp-b').count()) === 1, (await p.btn(0).innerText()) + ' ' + s.tpl);
    await p.begin(20, 5);
    const k = (await p.state()).spare.length;
    // Faces the finder was too late for are said after it, with the button: that depends on the machine, so it is read from the post.
    const twenty = async () => {
      const { late } = (await p.state()).line ?? {};
      return (k ? `First 20 taken, ${k} did not fit.` : 'Only the first 20 photos are used.') + (late ? ` Faces in ${late} photos were not checked.Check again` : '');
    };
    check('b: 25 files: the line', k > 0 && (await p.line()) === (await twenty()), await p.line());
    await p.press(1);
    check('b: and it stays with another design', (await p.line()) === (await twenty()), await p.line());
    // New photos for the finder: a page of its own.
    await p.start();
    await p.page.evaluate(() => (window.silent = true));
    s = await p.begin(7);
    check('b: finder silent: the line says so', s.line?.row === 3, await p.line());
    if (s.line?.row === 3) {
      const ask = p.page.locator('.swp-line button');
      await ask.click(); await p.rest();
      same('b: Check again without an answer changes nothing', await p.state(), s);
      await p.page.evaluate(() => (window.silent = false));
      await ask.click(); await p.rest();
      r = await p.state();
      check('b: Check again with an answer: same design, new line', r.tpl === s.tpl && r.line?.row !== 3, await p.line());
    }
    // A spare put in by hand, then Arrange again round to that order: it has no line of its own, and what is still left out is said.
    for (const silent of [false, true]) {
      await p.start();
      await p.page.evaluate((x) => (window.silent = x), silent);
      await p.begin(12);
      for (let i = 0; i < 8 && (await p.state()).spare.length < 2; i++) await p.press(1);
      await p.page.locator('.h-panel.hz .h-thumb.spare').first().evaluate((x) => x.click());
      await p.page.waitForTimeout(800);
      const hand = await p.state();
      let back = '';
      for (let i = 0; i < 24 && !/Back to the first/.test(back); i++) back = await p.press(0);
      const now = await p.state(), k = now.spare.length;
      // After a placement by hand nothing is said about faces (no line was on screen to carry it).
      check(`b: placed by hand${silent ? ', faces not checked' : ''}: back to that order, the line says what did not fit`, /Back to the first/.test(back) && J(now.raw) === J(hand.raw) && k > 0 && now.line?.row === 10 && now.line.n === k && !now.line.late && !!(await p.line()), J([k, now.line]));
    }
    check('b: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
  /** Faces not checked, then a photo placed by hand: no button or press may lose a photo or show it twice, and row 12 stays true. */
  async f() {
    const p = await open(); await p.start();
    /** Every photo in the post and waiting, as often as it is there. */
    const all = (x) => J([...x.raw, ...x.spare].filter((n) => n !== '-').sort());
    const replace = async (file) => {
      await p.page.locator('.h-panel.hz .h-thumb:not(.spare)').first().click();
      await p.page.waitForTimeout(400);
      const [fc] = await Promise.all([p.page.waitForEvent('filechooser'), p.page.locator('.h-actions .chip:visible').first().click()]);
      await fc.setFiles(file);
      await p.page.waitForTimeout(1500);
    };
    const asks = () => p.page.locator('.swp-line button:visible').count();
    for (const how of ['a photo replaced', 'a spare tapped in']) {
      await p.start();
      await p.page.evaluate(() => (window.silent = true));
      let s = await p.begin(how === 'a photo replaced' ? 7 : 12);
      if (how !== 'a photo replaced') {
        for (let i = 0; i < 8 && (await p.state()).spare.length < 2; i++) await p.press(1);
        s = await p.state();
      }
      check(`f: ${how}: faces not checked, Check again is offered`, !!(s.line?.row === 3 || s.line?.late) && (await asks()) === 1, J(s.line));
      if (how === 'a photo replaced') await replace(photos[20]);
      else await p.page.locator('.h-panel.hz .h-thumb.spare').first().evaluate((x) => x.click());
      await p.page.waitForTimeout(800);
      const hand = await p.state();
      await p.press(0);
      const again = await p.state();
      check(`f: ${how}: Arrange again keeps every photo and says nothing about faces`, all(again) === all(hand) && again.held.length === 1 && !(again.line?.row === 3 || again.line?.late), `${all(hand)} to ${all(again)} ${J(again.line)}`);
      await p.page.evaluate(() => (window.silent = false));
      // Offered: pressed until the finder's answer is in and the post or its line changes.
      for (let i = 0; i < 12 && (await asks()); i++) {
        await p.page.locator('.swp-line button').click(); await p.rest();
        const x = await p.state();
        if (J([x.raw, x.line]) !== J([again.raw, again.line])) break;
        await p.page.waitForTimeout(1500);
      }
      const end = await p.state();
      check(`f: ${how}: after Check again, if it is offered, none lost and none doubled`, all(end) === all(hand), `${all(hand)} to ${all(end)}`);
    }
    // A held photo and a line that asks for the faces, however they met: no button.
    await p.start(); await p.begin(7);
    await p.set({ line: { row: 3, n: 2 } });
    check('f: nothing held: the button is there', (await asks()) === 1);
    await p.set({ held: [1], line: { row: 3, n: 2 } });
    check('f: a slot held: no button', (await asks()) === 0 && (await p.state()).held.length === 1 && !!(await p.line()), await p.line());
    // "Your photos are in the order you picked." after Another design, on a post with a replaced photo and on one with two swapped.
    for (const how of ['a photo replaced', 'two swapped']) {
      await p.start(); await p.begin(5);
      if (how === 'a photo replaced') await replace(photos[20]);
      else {
        const x = await p.state();
        await p.page.evaluate(() => 0);
        const thumbs = p.page.locator('.h-panel.hz .h-thumb:not(.spare)');
        await thumbs.nth(0).click(); await p.page.waitForTimeout(400);
        await p.page.locator('.h-actions button:visible', { hasText: 'Swap' }).first().click();
        await thumbs.nth(1).click(); await p.page.waitForTimeout(600);
        check('f: two swapped: both are held', (await p.state()).held.length === 2 && J((await p.state()).raw) !== J(x.raw), J((await p.state()).held));
      }
      const bad = [];
      let said12 = 0;
      for (let i = 0; i < 6; i++) {
        await p.press(1);
        const now = await p.state();
        if (now.line?.row !== 12) continue;
        said12++;
        const read = [...new Set((await p.page.evaluate(() => window.t.read())).filter((n) => n !== '-'))];
        if (J(read) !== J(now.pick.filter((n) => read.includes(n))) || now.held.length) bad.push(`${now.tpl}: read ${read}, picked ${now.pick}, held ${now.held}`);
      }
      check(`f: ${how}, then Another design: the order line is only said when it is so`, !bad.length, bad[0] ?? `said ${said12} times`);
    }
    check('f: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
  /** The song, filter and watermark of the post go along to another design, on both ways, and Undo gives the post back exactly. */
  async d() {
    const p = await open(); await p.start();
    const mine = { filter: 'mono', strength: 40, watermark: false, reel: { len: 'short', tr: 'flash', music: { src: 'own', id: 'song', start: 3, sync: true, vol: 0.5 } } };
    const kept = (x) => ({ filter: x.filter, strength: x.strength, watermark: x.watermark, reel: x.reel });
    const s = await p.begin(5);
    await p.set(mine);
    const before = await p.state();
    await p.press(1);
    const other = await p.state();
    check('d: another design opened', other.tpl !== before.tpl, other.tpl);
    same('d: same draft: song, filter and watermark stay', kept(other), mine);
    same('d: undo of it', await p.top('Undo'), before);
    same('d: redo of it', await p.top('Redo'), other);
    const key = Object.keys(s.text)[0];
    for (const [name, x] of [['held', { held: [0] }], ['words', { text: { ...s.text, [key]: 'My own words' } }]]) {
      await p.begin(5);
      await p.set({ ...mine, ...x });
      const said = await p.press(1);
      const now = await p.state();
      check(`d: ${name}: opened as a new draft`, now.tpl !== s.tpl && /as a new draft/.test(said), said);
      same(`d: ${name}: song, filter and watermark go along`, kept(now), mine);
    }
    check('d: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
  /** From Home: "Back to the first" shows the line of the first again. */
  async e() {
    await Promise.all([['one of 4 does not open', 3, 1, '1 photo could not be opened.'], ['25 photos', 25, 0, 'First 20 taken, 1 did not fit.'], ['7 photos', 7, 0, null]].map(async ([name, n, bad, want]) => {
      const p = await open();
      const files = [...Array(n).keys()].map((i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(photos[i % photos.length]) }));
      for (let i = 0; i < bad; i++) files.push({ name: `bad${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from('no') });
      await p.page.goto(base);
      await p.page.waitForSelector('.st-photos');
      await p.page.setInputFiles('input[data-start-photos]', files);
      await p.page.waitForSelector('.editor.v2 .swp-two', { timeout: 45000 });
      await p.page.waitForTimeout(1000);
      const line = await p.line();
      // After the first 20, faces the finder was too late for are said too (it depends on the machine).
      check(`e: ${name}: a line`, want ? line === want || (/^First 20/.test(want) && line.startsWith(want) && /^ Faces in \d+ photos were not checked\.Check again$/.test(line.slice(want.length))) : !!line, line);
      let said = '';
      for (let i = 0; i < 24 && !/Back to the first/.test(said); i++) said = await p.press(0);
      check(`e: ${name}: back to the first, with its line`, /Back to the first/.test(said) && (await p.line()) === line, `${said}: "${await p.line()}"`);
      await p.ctx.close();
    }));
  },
  /** In the app itself: the new draft. */
  async c() {
    const p = await open(); await p.start();
    const recs = () => p.page.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).map((r) => ({ id: r.id, tpl: r.tplId, status: r.status, photos: r.photoIds, text: JSON.parse(r.json).text, held: JSON.parse(r.json).held ?? [] })));
    const s = await p.begin(7);
    const key = Object.keys(s.text)[0];
    const seed = async (x, id, status) => { await p.set(x); await p.page.evaluate(([id, status]) => window.t.seed(id, status), [id, status]); };
    await seed({ held: [0] }, 'held', 'saved');
    // Opened anew: two drafts never share a File.
    await p.begin(7);
    await seed({ text: { ...s.text, [key]: 'My own words' } }, 'words', 'draft');
    const go = async (id) => {
      await p.page.goto(base);
      await p.page.evaluate(async (id) => { const db = await import('/src/drafts/db.ts'); for (const r of await db.listDrafts()) if (r.id === id) await db.putDraft({ ...r, updated: Date.now() }); }, id);
      await p.page.reload();
      await p.page.locator('.dc-open, .dc').first().click();
      await p.page.waitForSelector('.editor.v2 .swp-two');
      await p.page.waitForTimeout(1200);
    };
    const leave = async () => { await p.page.evaluate(async () => (await import('/src/drafts/queue.ts')).saver.flush()); await p.page.waitForTimeout(300); };
    const apart = (l) => { const all = l.flatMap((r) => r.photos); return new Set(all).size === all.length; };
    for (const id of ['held', 'words']) {
      await go(id);
      const n = (await recs()).length;
      const said = await p.press(1); await leave();
      const l = await recs();
      const orig = l.find((r) => r.id === id), copy = l.at(-1).id === id ? l.at(-2) : l.find((r) => r.tpl === s.tpl && !['held', 'words'].includes(r.id) && (id === 'held' ? r.held.length : r.text[key] === 'My own words'));
      check(`c: ${id}: a new draft, the first one kept`, l.length === n + 1 && copy?.tpl === s.tpl && orig.tpl !== s.tpl && /as a new draft\. Your first one is saved/.test(said), said || J(l.map((r) => [r.id, r.tpl])));
      check(`c: ${id}: the copy keeps its state, the new one is unfinished`, copy?.status === (id === 'held' ? 'saved' : 'draft') && orig.status === 'draft' && !orig.held.length, J([copy?.status, orig.status]));
      check(`c: ${id}: no photo in two drafts, Undo is there`, apart(l) && (await p.page.locator('.v2-top button[aria-label="Undo"]').isEnabled()), J([apart(l), await p.page.locator('.v2-top button[aria-label="Undo"]').isDisabled()]));
      if (id === 'words') check('c: words go along where the key is there', !(key in orig.text) || orig.text[key] === 'My own words', J(orig.text[key]));
      // One goes: the other opens with all its photos.
      const [gone, stays] = id === 'held' ? [id, copy.id] : [copy.id, id];
      await p.page.evaluate(async (g) => (await import('/src/drafts/db.ts')).deleteDrafts([g]), gone);
      await go(stays);
      const missing = await p.page.locator('.h-panel.hz .slot-tag').count();
      check(`c: ${id}: the ${id === 'held' ? 'copy' : 'new one'} opens without the other`, !missing, `${missing} missing`);
    }
    // An edit while the copy is written: no stray copy, the edit stays.
    await p.page.goto(base + 'qa/design-engine/swp-draft.html'); await p.start(); await p.begin(7);
    await seed({ held: [0] }, 'late', 'draft');
    await go('late');
    const n = (await recs()).length;
    await p.page.evaluate(async () => { const { saver } = await import('/src/drafts/queue.ts'); const f = saver.flush.bind(saver); saver.flush = async () => { const r = await f(); await new Promise((r) => setTimeout(r, 700)); return r; }; });
    await p.btn(1).click();
    await p.page.waitForFunction(async (n) => (await (await import('/src/drafts/db.ts')).listDrafts()).length > n, n, { polling: 50 });
    await p.page.locator('.h-panel.hz .h-thumb:not(.spare)').nth(1).click();
    await p.page.locator('.h-actions .crop-seg button:visible').nth(1).click();
    await p.rest(); await leave();
    const l = await recs();
    check('c: edited while the copy was written: no stray copy, the post goes on', l.length === n && l.find((r) => r.id === 'late').tpl === s.tpl, `${n} to ${l.length}`);
    // Full of unfinished drafts ("Saved" ones would give way: swp-stuck.mjs): nothing changes.
    await p.page.evaluate(async () => { const db = await import('/src/drafts/db.ts'); const all = await db.listDrafts(); for (const r of all) await db.putDraft({ ...r, status: 'draft' }); for (let i = all.length; i < 10; i++) await db.putDraft({ ...all[0], id: 'x' + i, status: 'draft', photoIds: [], updated: 1 }); });
    const said = await p.press(1); await leave();
    const f = await recs();
    check('c: storage full: says so, nothing changes', f.length === 10 && f.find((r) => r.id === 'late').tpl === s.tpl && /drafts are full/.test(said), said);
    check('c: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
};
if (SHOTS) parts.shots = async () => {
  await Promise.all(['en', 'hi'].map(async (lang) => {
    const p = await open(lang); await p.start(); await p.begin(14);
    for (let i = 0; i < 8 && !(await p.state()).spare.length; i++) await p.press(1);
    await p.page.waitForTimeout(3500);
    await p.page.screenshot({ path: `${SHOTS}/${lang}-half.png` });
    await p.page.locator('.a-all').click(); await p.page.waitForTimeout(1500);
    await p.page.screenshot({ path: `${SHOTS}/${lang}-full.png` });
    await p.page.locator('.pgrid-wrap .swp-two').scrollIntoViewIfNeeded(); await p.page.waitForTimeout(300);
    await p.page.screenshot({ path: `${SHOTS}/${lang}-full-end.png` });
    await p.ctx.close();
  }));
};
const want = process.argv[2]?.split(',') ?? Object.keys(parts);
await Promise.all(want.map((k) => parts[k]().catch((e) => check(`${k}: ran to the end`, false, String(e).slice(0, 400)))));
await browser.close();
await server.close();
console.log(st.bad ? `${st.bad} failed` : 'all ok');
process.exit(st.bad ? 1 : 0);
