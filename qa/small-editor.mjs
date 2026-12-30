#!/usr/bin/env node
/*
 * Small faults, round 2, part A (features/small-fixes-2.md A1 to A4), with real touch,
 * `tray`: a tap on a photo's thumbnail also turns the carousel to the slide that photo is on.
 * `x`: the small ✕ on a thumbnail, and `panel`: the sheet's own panel, not the hidden copy that measures the half height
 * (no copy left behind; a tool starts at its first row; a pull on the body moves the sheet; the fade that says there is more),
 * and `height`: one post has one half height, new, on any tool, measured again, and after a cold start (also at 390; runs on a built site too).
 * and `endwords`: words on a carousel's end slide are selected by a tap, outlined, shown in the panel and typed into there.
 * and `spare`: in the grid of all photos, a tap in the middle of a spare photo places it or says the post is full, and only the ✕ drops it.
 * URL=<dev server: npx vite> node qa/small-editor.mjs tips|x|twice|swap|tray|undo|panel|height|endwords|gap|spare (all eleven without a part)    W=360|390|412 (390: height only)
 * The dev server is needed: the drafts are read through its modules.
 */
import { launch, makeChecker, openCard, photos, throughPage, tmpProfile, URL_ } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';

const PARTS = process.argv[2] ? [process.argv[2]] : ['tips', 'x', 'twice', 'swap', 'tray', 'undo', 'panel', 'height', 'endwords', 'gap', 'spare'];
const { st, check } = makeChecker();
const SIZES = [[360, 640], [390, 844], [412, 915]].filter(([w]) => !process.env.W || +process.env.W === w);
const WORDS = 'Our own words';

/** One post, one half height. The measuring copy is read again on every width change, so a width change and back is "measure now", with this tool open. */
async function height(w, h) {
  for (const name of ['Photo dump story', 'Photo booth strip', 'Festive card', 'Profile puzzle', 'Offer']) {
    const creator = name === 'Offer'; // a Creator post (behind its flag): its Items tool has a half of its own, by design
    const dir = tmpProfile('height');
    const errors = [];
    let L;
    let page;
    const pause = (ms = 800) => page.waitForTimeout(ms);
    const t = (what, ok, extra) => check(`${w} height, ${name}: ${what}`, ok, extra);
    const boot = async () => {
      L = await launch({ dir, w, h, dpr: 2 });
      page = L.page;
      page.on('pageerror', (e) => errors.push(e.message));
      if (creator) await page.context().addInitScript(() => localStorage.setItem('postique.dev.creator', '1'));
      await page.goto(URL_);
    };
    /** The half height (the sheet's) and the preview's size. */
    const size = () => page.evaluate(() => {
      const sheet = document.querySelector('.a-sheet');
      const r = document.querySelector('.v2-prev .preview-canvas > canvas:not(.ghost)').getBoundingClientRect();
      return `half ${sheet.style.getPropertyValue('--a-fit') || '(cap)'}, sheet ${sheet.offsetHeight}, preview ${Math.round(r.width)}x${Math.round(r.height)}`;
    });
    const tools = () => page.locator('.v2-bar .v2-tool').count();
    const on = () => page.locator('.a-sheet').getAttribute('data-tool');
    const open = async (i) => (await U.useTool(page, i + 1), await pause(), await on());
    const measureAgain = async () => {
      await page.setViewportSize({ width: w + 24, height: h });
      await pause(500);
      await page.setViewportSize({ width: w, height: h });
      await pause(1200);
    };

    await boot();
    if (creator) {
      await page.locator('.cr-tile-c').click();
      await pause(1500);
      await page.getByText('An offer, loud and clear').first().click();
    } else {
      await page.waitForSelector('.grid .card');
      await page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: new RegExp('^' + name + '$') }) }).first().click();
      await throughPage(page);
    }
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(2500);
    const made = await size();
    await U.addPhotosFrom(page, creator ? 1 : 4, 8);
    await pause(3000); // the filter thumbnails are made at idle
    /** tool → what it showed first; every later look at that tool must show the same. */
    const first = {};
    const bad = [];
    const same = async (when) => {
      const tool = await on();
      const now = await size();
      first[tool] ??= now;
      if (now !== first[tool]) bad.push(`${when} ${tool}: ${now} (was ${first[tool]})`);
    };
    const report = (what) => (t(what, !bad.length, bad.length ? bad.slice(0, 3).join(' | ') : Object.entries(first).map(([k, v]) => `${k}: ${v}`)[0]), (bad.length = 0));

    const start = await on();
    const added = await size();
    // A puzzle's preview changes shape with the photos; the half itself must not.
    t('adding photos keeps the half height', made.split(', preview')[0] === added.split(', preview')[0], `${made} then ${added}`);
    await same('new');
    for (let i = 0; i < (await tools()); i++) (await open(i), await same('opened'));
    if (!creator) t('every tool has the same half height and preview', new Set(Object.values(first)).size === 1, JSON.stringify(first));
    report('the same after opening each tool in turn');
    for (let i = 0; i < (await tools()); i++) (await open(i), await measureAgain(), await same('measured on'));
    report('the same when measured again with each tool open');
    const exp = page.locator('.a-head .a-exp[aria-pressed]:not(.a-q)');
    await exp.click();
    await pause();
    await measureAgain();
    await exp.click();
    await pause();
    await same('measured at full,');
    report('the same when measured with the sheet at full');
    // Leave with Look open (a new post is measured on its first tool), then a cold start.
    const toLook = async () => {
      if ((await page.locator('.a-sheet[data-tool="look"]').count()) === 0) await page.locator('.v2-bar .v2-tool', { hasText: 'Look' }).click();
      await pause(1500);
      return 'look';
    };
    const look = await toLook();
    await same('before leaving');
    await page.locator('.v2-back').click();
    await page.waitForSelector('.dr .dc, .grid .card, .cr-tile-c');
    await pause(2500);
    await L.close();
    await boot();
    await page.waitForSelector('.dr .dc');
    await U.openDraftCard(page);
    await page.waitForSelector('.editor.v2');
    await pause(4000);
    await toLook();
    t('it was left on another tool than it was made on', look !== start, `made on ${start}, left on ${look}`);
    await same('cold start');
    report('the same after a cold start');
    for (let i = 0; i < (await tools()); i++) (await open(i), await same('then'));
    report('and on each tool after the cold start');
    t('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
    await L.close();
  }
}

/** A widely spaced title ("LAST STOP" on Window seat is drawn letter by letter): the space between its words is part of it. */
async function gap(w, h) {
  const L = await launch({ w, h, dir: tmpProfile('gap') });
  await L.page.goto(URL_);
  await L.page.waitForSelector('.grid .card');
  const got = await L.page.evaluate(async () => {
    const { TEMPLATES } = await import('/src/templates/index.ts');
    const { newDraft } = await import('/src/ui/Editor.tsx');
    const { draftInput } = await import('/src/ui/draftInput.ts');
    const P = await import('/src/engine/placed.ts');
    const t = TEMPLATES.find((t) => t.id === 'd-window-seat');
    await t.ready?.({});
    await document.fonts.ready;
    const d = newDraft(t);
    for (let n = 0; n < 8; n++) {
      const boxes = P.wordBoxes({ ...draftInput(d), photos: d.raw, watermark: false }, n);
      const b = boxes.find((b) => /^LASTSTOP$/i.test(b.pieces.map((q) => q.text).join('').replace(/ /g, '')));
      if (!b) continue;
      const q = [...b.pieces].sort((a, c) => a.x - c.x);
      const wide = q.slice(1).map((c, i) => ({ from: q[i].x + q[i].w, to: c.x })).sort((a, c) => c.to - c.from - (a.to - a.from))[0];
      const at = (x, y) => P.wordAt(boxes, () => undefined, x, y)?.key ?? 'nothing';
      return { key: b.key, space: Math.round(wide.to - wide.from), middle: at((wide.from + wide.to) / 2, q[0].y + q[0].h / 2), past: at(b.x + b.w + 30, q[0].y + q[0].h / 2) };
    }
    return null;
  });
  check(`${w} gap: a tap in the space between two words selects the title`, got?.middle === got?.key && got.space > 12, JSON.stringify(got));
  check(`${w} gap: well past the title nothing is taken for it`, !!got && got.past !== got.key, got?.past);
  await L.close();
}

for (const [w, h] of SIZES) for (const part of PARTS) {
  if (part === 'gap') { await gap(w, h); continue; }
  if (part === 'height') { await height(w, h); continue; }
  if (w === 390) continue;
  const { page, errors, close } = await launch({ w, h, dpr: 2 });
  const cdp = await page.context().newCDPSession(page);
  const pause = (ms = 700) => page.waitForTimeout(ms);
  const t = (name, ok, extra) => check(`${w} ${part}: ${name}`, ok, extra);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const press = async (x, y) => (await touch('touchStart', [[x, y]]), await pause(40), await touch('touchEnd', []), await pause());
  /** A finger on the middle of this. */
  const tap = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await press(b.x + b.width / 2, b.y + b.height / 2);
  };
  const chips = page.locator('.pchip[aria-pressed]:not(.tog)');
  const slide = () => chips.evaluateAll((l) => l.findIndex((b) => b.classList.contains('on')));
  const goSlide = async (i) => (await tap(chips.nth(i)), await pause(900));
  const btn = (n) => page.getByRole('button', { name: n }).first();
  const editor = async () => (await page.waitForSelector('.editor.v2 .a-sheet'), await pause(2500));
  /** Home's "Start with your photos". */
  const start = async (n) => {
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.setInputFiles('input[data-start-photos]', photos.slice(0, n));
    await editor();
  };
  const leave = async () => (await tap(page.locator('.v2-back')), await page.waitForSelector('.grid .card'), await pause(2500));
  /** The stored posts: design, words, how many photos each owns, and which photo (by its size) is in which place. */
  const drafts = () => page.evaluate(async () => {
    const db = await import('/src/drafts/db.ts');
    return Promise.all((await db.listDrafts()).map(async (r) => {
      const doc = JSON.parse(r.json);
      const places = (await db.getPhotos(doc.raw.map((x) => x?.p ?? ''))).map((p) => p?.blob.size ?? 0).join(',');
      return { id: r.id, tpl: r.tplId, status: r.status, photos: r.photoIds.length, text: Object.values(doc.text ?? {}), places };
    }));
  });
  const brief = (l) => l.map((r) => `${r.tpl}:${r.photos}${r.text.includes(WORDS) ? ':worded' : ''}`).join(' ');

  /** Tips keeps spares, and its pages hold no photo: the only photo place is the portrait. It sits on Home's Creator side. */
  const tips = async (n) => {
    await page.goto(URL_);
    await page.evaluate(() => localStorage.setItem('postique.homeSide', 'creator'));
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');
    await page.locator('.grid .card', { hasText: 'Tips carousel' }).first().click();
    await throughPage(page);
    await page.waitForSelector('.editor.v2 .h-add:visible');
    await pause(2500);
    await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(0, n));
    await pause(3000);
  };

  if (part === 'x') {
    await tips(3);
    const strip = '.a-sheet .h-panel.hz';
    const spare = page.locator(`${strip} .h-thumb.spare`);
    const placed = page.locator(`${strip} .h-thumb:not(.spare):has(.slot-img)`);
    const have = async () => `${await placed.count()} placed, ${await spare.count()} spare`;
    const before = await have();
    t('one photo is placed and two are spare', before === '1 placed, 2 spare', before);
    /** The part of the screen that reaches this thumbnail's ✕, from the thumbnail's top left corner: [left, right, top, bottom]. */
    const area = (loc) => loc.evaluate((thumb) => {
      const x = thumb.parentElement.querySelector('.h-x');
      const b = thumb.getBoundingClientRect();
      let [l, r, u, d] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let dx = -30; dx < b.width + 40; dx++) for (let dy = -40; dy < b.height + 10; dy++)
        if (document.elementFromPoint(b.left + dx + 0.5, b.top + dy + 0.5) === x) [l, r, u, d] = [Math.min(l, dx), Math.max(r, dx + 1), Math.min(u, dy), Math.max(d, dy + 1)];
      return { l, r, u, d, mid: b.width / 2 };
    });
    for (let i = 0; i < 2; i++) {
      await spare.nth(i).scrollIntoViewIfNeeded();
      const a = await area(spare.nth(i));
      const size = `x ${a.l} to ${a.r}, y ${a.u} to ${a.d}, centre ${a.mid}`;
      t(`spare ${i + 1}: the ✕ can be touched over 44 px or more each way`, a.r - a.l >= 44 && a.d - a.u >= 44, size);
      t(`spare ${i + 1}: and that ends 6 px or more before the centre`, a.l - a.mid >= 6, size);
    }
    /** A finger on this point of a thumbnail, counted from its centre. */
    const at = async (loc, dx = 0, dy = 0) => {
      await loc.scrollIntoViewIfNeeded();
      const b = await loc.boundingBox();
      await press(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy);
    };
    for (const [name, loc] of [['the first spare', spare.first()], ['the last spare', spare.last()], ['the placed photo', placed.first()]]) {
      for (const [where, dx, dy] of [['in the centre', 0, 0], ['5 px up and right of the centre', 5, -5]]) {
        // A photo already lost would move the others under the finger.
        if ((await have()) !== before) await tips(3);
        await at(loc, dx, dy);
        t(`a tap ${where} of ${name} removes nothing`, (await have()) === before, await have());
      }
    }
    if ((await have()) !== before) await tips(3);
    // The black disc is 26 px, its centre 8 px in from the thumbnail's right and 8 px below its top.
    await at(spare.first(), 28, -28);
    t('a tap on the ✕ removes that spare', (await spare.count()) === 1 && (await placed.count()) === 1, await have());
  }

  /** The grid of all photos (the sheet at full): a spare photo's tile, its ✕, and a finger in the middle of it. */
  if (part === 'spare') {
    const grid = '.a-sheet > .a-scroll';
    const spares = page.locator(`${grid} .pg-tile.spare`);
    const mine = page.locator(`${grid} .pg-tile:not(.spare) .pg-btn`);
    const filled = () => mine.evaluateAll((l) => l.filter((b) => !b.querySelector('.slot-tag')).length);
    const have = async () => `${await filled()} placed, ${await spares.count()} spare`;
    await tips(3);
    await tap(page.getByRole('button', { name: 'All photos', exact: true }));
    await pause(900);
    const before = await have();
    t('one photo is placed and two are spare', before === '1 placed, 2 spare', before);
    const other = await mine.first().evaluate((b) => b.querySelector('.slot-img').getBoundingClientRect().width);
    for (let i = 0; i < 2; i++) {
      await spares.nth(i).scrollIntoViewIfNeeded();
      /** Sizes, and the part of the screen that reaches the ✕, counted from the tile's top left corner. */
      const a = await spares.nth(i).evaluate((tile) => {
        const x = tile.querySelector('.pg-x');
        const b = tile.getBoundingClientRect();
        const img = tile.querySelector('.slot-img').getBoundingClientRect();
        let [l, r, u, d] = [Infinity, -Infinity, Infinity, -Infinity];
        for (let dx = -20; dx < b.width + 30; dx++) for (let dy = -30; dy < b.height + 10; dy++)
          if (document.elementFromPoint(b.left + dx + 0.5, b.top + dy + 0.5) === x) [l, r, u, d] = [Math.min(l, dx), Math.max(r, dx + 1), Math.min(u, dy), Math.max(d, dy + 1)];
        return { tile: b.width, img: [img.width, img.height], l, r, u, d };
      });
      const size = `tile ${a.tile.toFixed(1)}, photo ${a.img.map((v) => v.toFixed(1)).join('x')}, ✕ x ${a.l} to ${a.r}, y ${a.u} to ${a.d}`;
      t(`spare ${i + 1}: the photo fills its tile like the others`, a.img.every((v) => Math.abs(v - a.tile) < 1) && Math.abs(a.tile - other) < 1, size);
      t(`spare ${i + 1}: the ✕ can be touched over 44 px or more each way`, a.r - a.l >= 44 && a.d - a.u >= 44, size);
      t(`spare ${i + 1}: and that ends 6 px or more before the centre`, a.l - a.tile / 2 >= 6 && a.tile / 2 - a.d >= 6, size);
    }
    for (let i = 0; i < 2; i++) {
      // A photo already lost would leave no second tile to tap.
      if ((await spares.count()) <= i) break;
      await tap(spares.nth(i));
      t(`a tap in the middle of spare ${i + 1} removes nothing`, (await have()) === before, await have());
      const said = await page.locator('body > [role=status]').allTextContents();
      t(`spare ${i + 1}: and says the post is full`, said.some((s) => s.startsWith('Post is full')), said.join('|'));
    }
    await tap(spares.first().locator('.pg-x'));
    t('a tap on the ✕ removes that spare', (await have()) === '1 placed, 1 spare', await have());
    // With room in the post, the same tap in the middle places it.
    await tap(mine.first());
    await tap(page.locator('button:visible', { hasText: 'Remove' }).first());
    await pause(900);
    const freed = await have();
    const n = await spares.count();
    t('the placed photo is removed, so there is room', (await filled()) === 0 && n >= 1, freed);
    if (n) await tap(spares.first());
    await pause(900);
    t('a tap in the middle of a spare now places it', (await filled()) === 1 && (await spares.count()) === n - 1, `${freed} to ${await have()}`);
  }

  if (part === 'tips') {
    await tips(2);
    const spare = page.locator('.a-sheet .h-thumb.spare');
    const slides = await chips.count();
    t('the portrait is filled and one photo is spare', (await spare.count()) === 1, `${await spare.count()} spare, ${slides} slides`);
    await tap(spare.first());
    const said = await page.getByText(/Post is full\. Tap a photo, then Replace\./).filter({ visible: true }).first().isVisible().catch(() => false);
    await pause(900);
    t('a tap on the spare photo adds no slide', (await chips.count()) === slides, `${slides} to ${await chips.count()}`);
    t('the photo stays under "Not in your post"', (await spare.count()) === 1, `${await spare.count()} spare`);
    t('and the person is told', said);
    const hint = await page.locator('.pgrid-wrap .hint').allTextContents();
    t('the grid does not offer to place it', hint.length === 1 && hint[0] === 'Post is full. Tap a photo, then Replace.', hint.join('|'));
  }

  if (part === 'twice') {
    const head = async () => (await page.locator('.editor.v2 header').first().innerText()).split('\n').filter((l) => l.length > 1)[0];
    const field = () => page.locator('.editor.v2 .words textarea, .editor.v2 .words input[type=text]').first();
    const tool = async (i) => (await tap(page.locator('.v2-bar .v2-tool').nth(i)), await pause(900));
    /** A post from photos with words of the person's, then Another design. */
    const worded = async () => {
      await page.evaluate(async () => {
        const db = await import('/src/drafts/db.ts');
        await db.deleteDrafts((await db.listDrafts()).map((r) => r.id));
      });
      await start(5);
      await tool(1);
      await field().fill(WORDS);
      await field().blur();
      await pause(900);
      await tool(0);
      const before = await head();
      await tap(btn(/Another design/));
      await pause(7000);
      t('Another design changes the design and keeps the first as a draft', (await head()) !== before && (await drafts()).length === 2, brief(await drafts()));
      return before;
    };
    const hist = async (name) => (await tap(btn(new RegExp('^' + name))), await pause(1500));
    await page.goto(URL_);
    await page.waitForSelector('.grid .card');

    const first = await worded();
    await hist('Undo');
    t('Undo brings the design before back', (await head()) === first);
    await leave();
    let l = await drafts();
    t('after Undo there is one post', l.length === 1, brief(l));
    t('with the typed words and all its photos', l.some((r) => r.text.includes(WORDS) && r.photos === 5), brief(l));
    t('and Home shows one', (await page.locator('.dc').count()) === 1, `${await page.locator('.dc').count()} cards`);
    await tap(page.locator('.dc-open').first());
    await editor();
    t('which opens with every photo', !(await page.locator('.h-panel.hz .slot-tag').count()) && (await head()) === first);

    await worded();
    await hist('Undo');
    await hist('Redo');
    await leave();
    l = await drafts();
    t('Undo then Redo keeps both posts, the words in them', l.length === 2 && new Set(l.map((r) => r.tpl)).size === 2 && l.every((r) => r.photos === 5 && r.text.includes(WORDS)), brief(l));

    await worded();
    await hist('Undo');
    await tap(btn(/Another design/));
    await pause(7000);
    await leave();
    l = await drafts();
    t('Undo then Another design leaves two posts, not three, the words in them', l.length === 2 && new Set(l.map((r) => r.tpl)).size === 2 && l.every((r) => r.photos === 5 && r.text.includes(WORDS)), brief(l));

    // Anything changed after Undo: the two are no longer the same post, so both stay.
    await worded();
    await hist('Undo');
    await tool(1);
    await field().fill(WORDS + ' later');
    await field().blur();
    await pause(900);
    await tool(0);
    await leave();
    l = await drafts();
    t('a word changed after Undo keeps both', l.length === 2 && l.some((r) => r.text.includes(WORDS)) && l.some((r) => r.text.includes(WORDS + ' later')), brief(l));

    await worded();
    await hist('Undo');
    const ring = () => page.evaluate(() => !!document.querySelector('.pick-ring path')?.getAttribute('d'));
    const pick = async () => {
      const b = await page.locator('.preview .live').first().boundingBox();
      // Designs put their photo at different heights.
      for (const spot of [0.42, 0.3, 0.62, 0.75]) {
        await press(b.x + b.width / 2, b.y + b.height * spot);
        if (await ring()) return true;
      }
      return false;
    };
    await goSlide(1);
    await pick();
    await tap(page.locator('button.chip:visible', { hasText: 'Swap' }).first());
    await goSlide(2);
    await pick();
    await pause(900);
    await leave();
    l = await drafts();
    t('a photo changed after Undo keeps both', l.length === 2 && l[0].places !== l[1].places, `${brief(l)} | ${l.map((r) => r.places).join(' / ')}`);

    // The open post cannot be written: the copy is the only one that holds the post as it was.
    const firstAgain = await worded();
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...a) {
        if (this.name === 'drafts') throw new DOMException('full', 'QuotaExceededError');
        return put.apply(this, a);
      };
    });
    await hist('Undo');
    t('(the design before is back)', (await head()) === firstAgain);
    await tap(page.locator('.v2-back'));
    await tap(btn(/^Discard/));
    await page.waitForSelector('.grid .card');
    await pause(2500);
    l = await drafts();
    t('when the save fails both stay', l.length === 2 && new Set(l.map((r) => r.tpl)).size === 2, brief(l));

    // A post already saved to the phone keeps that mark when its copy goes.
    const savedOne = async () => {
      // A fresh page: writing works again.
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      await page.evaluate(async () => {
        const db = await import('/src/drafts/db.ts');
        const all = await db.listDrafts();
        await db.deleteDrafts(all.slice(1).map((r) => r.id));
        await db.putDraft({ ...all[0], status: 'saved' });
      });
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      await pause(2500);
      await tap(page.locator('.dc-open').first());
      await editor();
    };
    await savedOne();
    await tap(btn(/Another design/));
    await pause(7000);
    l = await drafts();
    t('Another design on a saved post keeps the saved one', l.length === 2 && l.some((r) => r.status === 'saved'), l.map((r) => r.status).join(' '));
    await hist('Undo');
    await leave();
    l = await drafts();
    t('after Undo one post, still marked saved', l.length === 1 && l[0].status === 'saved', `${brief(l)} ${l.map((r) => r.status).join(' ')}`);

    await savedOne();
    // Words typed now: a step to undo, and words of the person's.
    await tool(1);
    await field().fill(WORDS + ' again');
    await field().blur();
    await pause(900);
    await tool(0);
    await tap(btn(/Another design/));
    await pause(7000);
    await hist('Undo');
    await leave();
    l = await drafts();
    t('one post again after Undo on a reopened draft', l.length === 1, brief(l));
  }

  if (part === 'swap') {
    await start(8);
    await goSlide(1);
    const picked = () => page.locator('.a-sheet .h-thumb.on').count();
    const asking = () => page.locator('.swap-ask').count();
    const ring = () => page.evaluate(() => !!document.querySelector('.pick-ring path')?.getAttribute('d'));
    const pick = async () => {
      const b = await page.locator('.preview .live').first().boundingBox();
      // Designs put their photo at different heights.
      for (const spot of [0.42, 0.3, 0.62, 0.75]) {
        await press(b.x + b.width / 2, b.y + b.height * spot);
        if (await ring()) return true;
      }
      return false;
    };
    t('a photo is picked', await pick());
    await tap(page.locator('button.chip:visible', { hasText: 'Swap' }).first());
    await goSlide(2);
    t('Swap waits on another slide', (await asking()) === 1 && (await slide()) === 2);
    await page.goBack();
    await pause(900);
    t('one Back ends Swap', !(await asking()));
    t('and lets the photo go', !(await picked()), `${await picked()} still picked`);
    t('in the editor', (await page.locator('.editor.v2').count()) === 1);

    await goSlide(1);
    await pick();
    await tap(page.locator('button.chip:visible', { hasText: 'Swap' }).first());
    await page.goBack();
    await pause(900);
    t('on its own slide Back ends Swap and keeps the photo picked', !(await asking()) && (await picked()) === 1 && (await ring()));
    await page.goBack();
    await pause(900);
    t('and the next Back lets it go', !(await picked()) && (await page.locator('.editor.v2').count()) === 1);
  }

  if (part === 'tray') {
    const thumbs = page.locator('.a-sheet .h-panel.hz .h-thumb:not(.spare)');
    const ring = () => page.evaluate(() => !!document.querySelector('.pick-ring path')?.getAttribute('d'));
    const picked = () => thumbs.evaluateAll((l) => l.findIndex((b) => b.classList.contains('on')));
    const thumb = async (k) => (await tap(thumbs.nth(k)), await pause(900));
    const letGo = async () => (await picked()) >= 0 && (await thumb(await picked()));
    const card = async (name, n) => {
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      await openCard(page, name);
      await pause(1500);
      await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(0, n));
      await pause(3000);
    };
    /** Each photo, tapped from the slide `from`: the strip goes where the outline on the picture can be seen, and the photo is picked. */
    const each = async (what, n, from) => {
      const at = [];
      const bad = [];
      for (let k = 0; k < n; k++) {
        await letGo();
        await goSlide(from);
        await thumb(k);
        at.push(await slide());
        if ((await picked()) !== k || !(await ring())) bad.push(`photo ${k + 1}: slide ${at[k] + 1}, picked ${(await picked()) + 1}, outline ${await ring()}`);
      }
      t(`${what}: from slide ${from + 1}, every photo is picked and in view`, !bad.length, bad.slice(0, 3).join(' | '));
      return at;
    };

    await start(8);
    const count = await thumbs.count();
    const at = await each('a post from photos', count, 0);
    const off = at.findIndex((a) => a > 0);
    t('some photos are on the first slide and some are not', at.includes(0) && off > 0, at.map((a) => a + 1).join(' '));
    /** A photo that is not on the first slide. */
    const far = off > 0 ? off : 1;
    // Already on the photo's slide: the strip stays.
    await letGo();
    await goSlide(at[far]);
    await thumb(far);
    t('a photo on the slide in view moves nothing', (await slide()) === at[far] && (await picked()) === far, `slide ${(await slide()) + 1}`);
    // Swap waiting for its second photo: the two change places where the person is.
    await letGo();
    await goSlide(0);
    await thumb(at.indexOf(0));
    await tap(page.locator('button.chip:visible', { hasText: 'Swap' }).first());
    await thumb(far);
    t('Swap’s second photo does not move the strip', !(await page.locator('.swap-ask').count()) && (await slide()) === 0 && (await picked()) === far, `slide ${(await slide()) + 1}, picked ${(await picked()) + 1}`);

    // The grid of all photos (the sheet at full) does the same.
    await letGo();
    await goSlide(0);
    await tap(page.getByRole('button', { name: 'All photos', exact: true }));
    await pause(900);
    await tap(page.locator('.a-sheet > .a-scroll .pg-btn:visible').nth(far));
    await pause(900);
    t('a tap in the grid of all photos turns the strip too', (await slide()) === at[far] && (await page.locator('.a-sheet > .a-scroll .pg-tile.on').count()) === 1, `slide ${(await slide()) + 1}, want ${at[far] + 1}`);

    // A carousel of fixed pages.
    await card('Three lights', 3);
    const pages = await chips.count();
    const on = await each('fixed pages', 3, pages - 1);
    t('fixed pages: the photos are on different slides', new Set(on).size > 1, on.map((a) => a + 1).join(' '));
    await letGo();
    await goSlide(on[0]);
    await thumb(0);
    t('fixed pages: a photo on the slide in view moves nothing', (await slide()) === on[0] && (await picked()) === 0);

    // A photo that is big over two slides, where it cannot be dragged, and small on a later one, where it can: the big one counts.
    await card('2026 in twelve frames', 12);
    await letGo();
    await goSlide(2);
    await thumb(4);
    t('a photo big on the slide in view and small on a later one moves nothing', (await slide()) === 2 && (await picked()) === 4, `slide ${(await slide()) + 1}, picked ${(await picked()) + 1}`);
    for (const from of [0, 5]) {
      await letGo();
      await goSlide(from);
      await thumb(4);
      t(`from slide ${from + 1}, its thumbnail goes to the big picture`, [2, 3].includes(await slide()) && (await picked()) === 4, `slide ${(await slide()) + 1}, picked ${(await picked()) + 1}`);
    }

    // The photo behind the whole post belongs to no one slide.
    await card('Out all day', 4);
    const back = page.locator('.a-sheet .h-panel.hz .h-thumb[aria-label="Background"]');
    t('the post has a place behind all its slides', (await back.count()) === 1);
    const chooser = page.waitForEvent('filechooser');
    await tap(back);
    await (await chooser).setFiles(photos[5]);
    await pause(3000);
    await letGo();
    await goSlide(2);
    await tap(back);
    await pause(900);
    t('the background photo moves nothing and is picked', (await slide()) === 2 && (await back.getAttribute('class')).includes(' on'), `slide ${(await slide()) + 1}`);
  }

  if (part === 'undo') {
    await start(3);
    await leave();
    const cards = () => page.locator('.dc').count();
    const offer = () => page.locator('.undo-toast.show button');
    const seen = (v) => page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
    const del = async () => {
      await tap(page.locator('.dc-m').first());
      await tap(page.getByRole('menuitem', { name: /Delete/ }));
    };
    t('one draft on Home', (await cards()) === 1);
    await del();
    t('deleting it offers Undo', (await offer().count()) === 1 && !(await cards()));
    await seen('hidden');
    await pause(800);
    await seen('visible');
    await pause(300);
    const there = await offer().count();
    if (there) await tap(offer());
    await pause(1500);
    const back = await cards();
    t('back from the background, Undo works or is gone', !there || back === 1, there ? `offered, ${back} drafts after the tap` : 'not offered');

    // Without the background it brings the draft back, as before.
    await start(3);
    await leave();
    const n = await cards();
    await del();
    await tap(offer());
    await pause(1500);
    t('Undo brings a deleted draft back', (await cards()) === n, `${await cards()}/${n}`);
  }

  if (part === 'panel') {
    /** The sheet's own panel: the hidden copy that measures the half height has panels of the same class. */
    const panel = () => page.evaluate(() => {
      const sh = document.querySelector('.a-sheet');
      const sc = sh?.querySelector(':scope > .a-scroll');
      return sc ? { top: Math.round(sc.scrollTop), over: sc.scrollHeight - sc.clientHeight, fade: sh.hasAttribute('data-more') } : null;
    });
    /** A finger on the panel, moved by `dy` and held still before it lifts; `mid` is read while it is down. */
    const swipe = async (dy, mid) => {
      const b = await page.locator('.a-sheet > .a-scroll').boundingBox();
      const x = b.x + b.width / 2;
      const y = dy < 0 ? b.y + b.height - 12 : b.y + 12;
      await touch('touchStart', [[x, y]]);
      for (let i = 1; i <= 10; i++) (await touch('touchMove', [[x, y + (dy * i) / 10]]), await pause(30));
      await pause(200);
      const seen = await mid?.();
      await touch('touchEnd', []);
      await pause(900);
      return seen;
    };
    const sheetTop = () => page.evaluate(() => document.querySelector('.a-sheet')?.getBoundingClientRect().top ?? innerHeight);
    /** A single post has the hidden copy, a carousel has none. */
    const singleIds = ['photos', 'words', 'look', 'colour', 'type'];
    for (const [kind, card, ids] of [['single post', 'Photo dump story', singleIds], ['carousel', 'Till the lights came on', singleIds.filter((x) => x !== 'colour')]]) {
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      await page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: card }) }).first().click();
      await throughPage(page);
      await page.waitForSelector('.editor.v2 .a-sheet');
      await pause(2500);
      const left = await page.locator('.a-ghost').count();
      t(`${kind}: no hidden copy left 2.5 s after opening`, !left, `${left} left`);
      const tool = async (id) => {
        await tap(page.locator('.v2-bar .v2-tool').nth(ids.indexOf(id)));
        await pause(900);
        const on = await page.locator('.a-sheet').getAttribute('data-tool');
        if (on !== id) throw new Error(`asked for ${id}, got ${on}`);
      };
      // (c) The fade at the bottom edge, with Words and Type at the half height.
      let scrolling = 0;
      for (const id of ['words', 'type']) {
        await tool(id);
        const p = await panel();
        scrolling += p.over > 2;
        t(`${kind}: (c) ${id} shows the fade exactly when there is more below`, p.fade === p.over > 2, `${p.over}px below, fade ${p.fade}`);
      }
      t(`${kind}: (c) Words and Type both have more below, so the fade was looked for`, scrolling === 2, `${scrolling} of 2`);
      // (a) Scroll Type, then open Words: it starts at its first row.
      await swipe(-90);
      const was = await panel();
      t(`${kind}: (a) a finger scrolls Type`, was.top > 0, `at ${was.top}px`);
      await tool('words');
      const now = await panel();
      t(`${kind}: (a) Words then starts at its first row`, now.top === 0 && now.over > 2, `at ${now.top}px of ${now.over}`);
      // (b) At the first row, a pull down on the body takes the sheet with it.
      await page.locator('.a-sheet > .a-scroll').evaluate((e) => (e.scrollTop = 0));
      await pause(300);
      const from = await sheetTop();
      const held = await swipe(150, sheetTop);
      t(`${kind}: (b) a pull on the body moves the sheet`, held - from > 60, `moved ${Math.round(held - from)}px`);
      const shut = !(await page.locator('.a-sheet').count());
      t(`${kind}: (b) and closes it from the half height`, shut);
    }
    // The half height is measured again after a later change (here the width): the same as a post opened at that size.
    const open = async () => {
      await page.goto(URL_);
      await page.waitForSelector('.grid .card');
      await page.locator('.grid .card').filter({ has: page.locator('.card-name', { hasText: 'Photo dump story' }) }).first().click();
      await throughPage(page);
      await page.waitForSelector('.editor.v2 .a-sheet');
      await pause(2500);
    };
    const height = () => page.locator('.a-sheet').evaluate((e) => e.offsetHeight);
    const [w2, h2] = w === 360 ? [412, 915] : [360, 640];
    await open();
    await page.setViewportSize({ width: w2, height: h2 });
    await pause(2500);
    const after = await height();
    await open();
    const fresh = await height();
    t(`at ${w2} px wide the half height is measured again`, after === fresh, `${after}px, opened at that size ${fresh}px`);
  }

  if (part === 'endwords') {
    const ring = page.locator('.v2-outline');
    // A tool that is open is left open: tapping it again would shut the sheet.
    const tool = async (i) => {
      const b = page.locator('.v2-bar .v2-tool').nth(i);
      if (!(await b.evaluate((e) => e.classList.contains('on')))) await tap(b);
      await pause(900);
    };
    const box = (k) => page.locator(`.editor.v2 .a-sheet [data-key="${k}"]`).first();
    const picture = async () => `data:image/png;base64,${(await page.locator('.editor.v2 .preview').first().screenshot()).toString('base64')}`;
    /** Where two pictures of the preview differ, on the screen. */
    const differs = async (a, b) => {
      const r = await page.locator('.editor.v2 .preview').first().boundingBox();
      const d = await page.evaluate(async ([a, b]) => {
        const px = async (u) => {
          const i = new Image();
          i.src = u;
          await i.decode();
          const c = new OffscreenCanvas(i.width, i.height).getContext('2d');
          c.drawImage(i, 0, 0);
          return c.getImageData(0, 0, i.width, i.height);
        };
        const [x, y] = [await px(a), await px(b)];
        let [l, t, r, u] = [Infinity, Infinity, -1, -1];
        for (let k = 0; k < x.data.length; k += 4) {
          if (Math.abs(x.data[k] - y.data[k]) + Math.abs(x.data[k + 1] - y.data[k + 1]) + Math.abs(x.data[k + 2] - y.data[k + 2]) < 60) continue;
          const [cx, cy] = [(k / 4) % x.width, Math.floor(k / 4 / x.width)];
          [l, t, r, u] = [Math.min(l, cx), Math.min(t, cy), Math.max(r, cx), Math.max(u, cy)];
        }
        return r < 0 ? null : { l: l / x.width, t: t / x.height, r: (r + 1) / x.width, b: (u + 1) / x.height };
      }, [a, b]);
      return d && { x: r.x + d.l * r.width, y: r.y + d.t * r.height, width: (d.r - d.l) * r.width, height: (d.b - d.t) * r.height };
    };
    /** The words of field `k` as the panel's box puts them, with nothing picked after, on slide `i`. */
    const put = async (k, i, words) => {
      await tool(1);
      await box(k).fill(words);
      await box(k).blur();
      await pause(900);
      await tool(0);
      await goSlide(i);
      await pause(1500);
    };
    /** A finger on the words of field `k` on slide `i`. Where they are comes from the picture, not from the editor's own ring. */
    const onWords = async (name, k, i) => {
      const words = 'Our own words';
      await put(k, i, 'mmmm mmmm');
      const a = await picture();
      await put(k, i, words);
      const at = await differs(a, await picture());
      t(`${name}: the words are on slide ${i + 1}`, !!at && (await slide()) === i, `slide ${(await slide()) + 1}`);
      if (!at) return;
      const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
      t(`${name}: nothing is picked before the tap`, !(await ring.count()));
      await press(x, y);
      await pause(900);
      const r = (await ring.count()) ? await ring.first().boundingBox() : null;
      t(`${name}: a tap on the words selects and outlines them`, !!r && x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height, r ? `ring ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}, tap ${Math.round(x)},${Math.round(y)}` : 'no ring');
      const cur = page.locator('.editor.v2 .a-sheet .field.cur [data-key]');
      const shown = (await cur.count()) ? `${await cur.first().getAttribute('data-key')}: ${await cur.first().inputValue()}` : 'no field';
      t(`${name}: the panel shows those words`, shown === `${k}: ${words}`, shown);
      t(`${name}: and the strip stays on their slide`, (await slide()) === i, `slide ${(await slide()) + 1}`);
      if (!r) return;
      // A second tap on the picked words brings the box to type in.
      const r2 = await ring.first().boundingBox();
      const before = await picture();
      await press(r2.x + r2.width / 2, r2.y + r2.height / 2);
      const typing = await page.evaluate(() => document.activeElement?.getAttribute('data-key'));
      t(`${name}: a second tap types into them`, typing === k, `${typing}`);
      if (typing !== k) return;
      await page.keyboard.press('End');
      await page.keyboard.type(' now');
      await pause(900);
      const value = await box(k).inputValue();
      await box(k).blur();
      await pause(900);
      await tool(0);
      await goSlide(i);
      await pause(1500);
      const changed = await differs(before, await picture());
      t(`${name}: typing changes them there`, value === `${words} now` && !!changed && changed.y < at.y + at.height && changed.y + changed.height > at.y, `${value}, ${changed ? `changed at y ${Math.round(changed.y)}, words at ${Math.round(at.y)}` : 'nothing changed'}`);
    };
    /** The design's end slide words, and the first body slide's words with their slide. */
    const fieldsFor = (id) => page.evaluate(async (id) => {
      const { TEMPLATES } = await import('/src/templates/index.ts');
      const { tailOf } = await import('/src/engine/seq.ts');
      const spec = TEMPLATES.find((x) => x.id === id).seq;
      return { tail: tailOf(spec, {}).at(-1).fields.map((f) => f.key), head: spec.head.length };
    }, id);
    let bodies = 0;
    for (const id of ['w5-album', 'd-two-days-udaipur-b', 'w0-tips']) {
      const lengths = [];
      // Tips holds one photo (its portrait): the two counts are for the carousels of photos.
      for (const n of id === 'w0-tips' ? [1] : [8, 20]) {
        await page.goto(URL_);
        await page.evaluate((side) => localStorage.setItem('postique.homeSide', side), id === 'w0-tips' ? 'creator' : 'personal');
        await page.goto(URL_);
        await page.waitForSelector('.grid .card');
        await page.locator(`.grid .card[data-tid="${id}"]`).first().click();
        await throughPage(page);
        await page.waitForSelector('.editor.v2 .a-sheet');
        await pause(1500);
        await page.locator('input[type=file][multiple]:not([data-start-photos])').first().setInputFiles(photos.slice(0, n));
        await pause(3500);
        const f = await fieldsFor(id);
        const last = (await chips.count()) - 1;
        lengths.push(last + 1);
        for (const k of f.tail) await onWords(`${id}, ${n} photos, end slide, ${k}`, k, last);
        await tool(1);
        const inBody = await page.locator('.editor.v2 .a-sheet [data-key*="."]').evaluateAll((l) => l.map((e) => e.dataset.key));
        await tool(0);
        if (inBody.length) {
          bodies++;
          const ids = [...new Set(inBody.map((k) => k.split('.')[0]))];
          // the second body slide, so a slide off by one shows
          const j = Math.min(1, ids.length - 1);
          await onWords(`${id}, ${n} photos, body slide, ${inBody.find((k) => k.startsWith(`${ids[j]}.`))}`, inBody.find((k) => k.startsWith(`${ids[j]}.`)), f.head + j);
        }
      }
      if (lengths.length > 1) t(`${id}: the two photo counts make posts of different length`, lengths[0] !== lengths[1], `${lengths.join(' and ')} slides`);
    }
    t('words on a body slide were tried too', bodies > 0, `${bodies} times`);
  }

  t('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  await close();
}
console.log(`${st.n - st.bad}/${st.n} ok`);
process.exit(st.bad ? 1 : 0);
