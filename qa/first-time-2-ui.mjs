#!/usr/bin/env node
/*
 * Faults two testers found using the app for the first time (docs/team/features/first-time-2-ui.md), with touch.
 *   URL=http://localhost:5173 node qa/first-time-2-ui.mjs [parts…]     (dev server; default: all parts)
 *   URL=http://localhost:4173 node qa/first-time-2-ui.mjs picture      (this part needs a built site)
 *   SHOTS=dir   also saves pictures there
 */
import './shell-on.mjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { anyway } from './anyway.mjs';
import { addPhotos, launch, makeChecker, openCard, seed } from './drafts-lib.mjs';

process.env.PAGE = '0';
const URL_ = process.env.URL || 'http://localhost:5173';
const SHOTS = process.env.SHOTS;
const { st, check: note } = makeChecker();
// Parts run side by side (three minutes one after another is too slow), so each line names its part.
const part = new AsyncLocalStorage();
const check = (name, ok, extra) => note(`[${part.getStore()}] ${name}`, ok, extra);
const parts = {};

async function withApp(fn, { w = 390, h = 844 } = {}) {
  const L = await launch({ w, h });
  try {
    const p = L.page;
    p.setDefaultTimeout(20000);
    // Downloads are not wanted on disk; the app only needs the click.
    await p.addInitScript(() => (HTMLAnchorElement.prototype.click = function () {}));
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    await fn(p);
    check('no page errors', !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 200));
  } catch (e) {
    check('the part ran to its end', false, String(e.message ?? e).split('\n')[0].slice(0, 200));
  } finally {
    await L.close();
  }
}
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png` });
const card = (name) => new RegExp(`^${name}$`);

/** Editor → Preview → Save to phone, past the example-words reminder. */
async function toSheet(p, on = true) {
  await p.locator('.v2-top .v2-preview').click();
  await p.locator('.pv-actions button.primary').click();
  // `on`: past the reminder; else stop at whatever comes first.
  if (on) await anyway(p);
  else await p.locator('.exw [role=dialog], .sheet-wrap:not(.exw) .sheet').first().waitFor();
}

// The result of a save shows each picture in its own shape.
parts.sheet = async () => {
  for (const [w, h] of [[390, 844], [360, 800]]) {
    await withApp(
      async (p) => {
        await openCard(p, card('Festive card'));
        await addPhotos(p, 1);
        // The picture's height in the very frame it appears, before its file has been read.
        await p.evaluate(() => {
          new MutationObserver((_, seen) => {
            const img = document.querySelector('.sheet .result img');
            if (!img) return;
            seen.disconnect();
            window.__first = img.offsetHeight;
          }).observe(document.body, { subtree: true, childList: true });
        });
        await toSheet(p);
        await p.locator('.sheet .result img').waitFor({ timeout: 40000 });
        await p.waitForTimeout(900);
        const r = await p.locator('.sheet .result img').evaluate((i) => ({ box: i.offsetWidth / i.offsetHeight, file: i.naturalWidth / i.naturalHeight, w: i.offsetWidth, room: i.parentElement.clientWidth }));
        check(`${w}: a 4:5 post is shown whole`, Math.abs(r.box - r.file) < 0.01 && r.w <= r.room, `shown ${r.box.toFixed(3)} of ${r.file.toFixed(3)}, ${r.w} of ${r.room} px`);
        const rooms = [await p.evaluate(() => window.__first), await p.locator('.sheet .result img').evaluate((i) => i.offsetHeight)];
        check(`${w}: its room is there from the first frame`, rooms[0] > 0 && Math.abs(rooms[0] - rooms[1]) <= 1, `${rooms[0]} px, then ${rooms[1]} px`);
        await shot(p, `sheet-${w}`);
      },
      { w, h },
    );
  }
  await withApp(async (p) => {
    await openCard(p, card('Trip ticket'));
    await addPhotos(p, 1);
    await toSheet(p);
    await p.locator('.sheet .result img').waitFor({ timeout: 40000 });
    await p.waitForTimeout(900);
    const r = await p.locator('.sheet .result img').evaluate((i) => [i.offsetWidth, i.offsetHeight]);
    check('a 9:16 post looks as before', r[0] === 247 && r[1] === 439, r.join('x'));
  });
};

/** A finger drag, as real touch events. */
async function drag(p, x, y, dx, dy) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
    await p.waitForTimeout(20);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(700);
}

// The crop row keeps full-size choices also when "Put back" joins it.
parts.crop = async () => {
  for (const [w, h, lang] of [[360, 800, 'en'], [390, 844, 'en'], [360, 800, 'hi']]) {
    await withApp(
      async (p) => {
        if (lang === 'hi') {
          await p.evaluate(() => localStorage.setItem('postique.lang', 'hi'));
          await p.reload();
          await p.waitForSelector('.grid .card');
        }
        await openCard(p, card('In the car'));
        await addPhotos(p, 5);
        await p.getByRole('button', { name: lang === 'hi' ? 'सभी फ़ोटो' : 'All photos', exact: true }).click();
        await p.locator('.pg-tile:not(.spare) > button').first().click();
        await p.getByRole('button', { name: lang === 'hi' ? 'क्रॉप' : 'Crop', exact: true }).click();
        await p.waitForTimeout(1200);
        const box = await p.locator('.v2-prev').first().boundingBox();
        // The picked photo, on the card: its frame is marked, a drag inside it moves the photo.
        for (const [dx, dy] of [[-70, 30], [60, -40]]) {
          if (await p.locator('.pg-actions .put-back').count()) break;
          await drag(p, box.x + box.width * 0.5, box.y + box.height * 0.55, dx, dy);
        }
        const r = await p.locator('.pg-actions .hrow').evaluate((row) => {
          const b = row.getBoundingClientRect();
          return [...row.querySelectorAll('button')].map((e) => {
            const x = e.getBoundingClientRect();
            return { t: e.textContent.trim(), w: x.width, h: x.height, cut: e.scrollWidth > e.clientWidth + 1 || x.right > b.right + 0.5 || x.left < b.left - 0.5 };
          });
        });
        const say = r.map((x) => `${x.t} ${Math.round(x.w)}x${Math.round(x.h)}${x.cut ? ' cut' : ''}`).join(', ');
        check(`${w} ${lang}: "Put back" is in the crop row`, r.length === 6, say);
        check(`${w} ${lang}: every button of the row is 44 px or more, no word cut`, r.every((x) => x.w >= 43.9 && x.h >= 43.9 && !x.cut), say);
        await shot(p, `crop-${w}-${lang}`);
      },
      { w, h },
    );
  }
  // A design that places the photo itself says so: the line must not squeeze the choices either.
  await withApp(
    async (p) => {
      await openCard(p, card('Ek Dor: the kite reel'));
      await addPhotos(p, 5);
      await p.getByRole('button', { name: 'All photos', exact: true }).click();
      await p.locator('.pg-tile:not(.spare) > button').first().click();
      await p.getByRole('button', { name: 'Crop', exact: true }).click();
      await p.waitForTimeout(900);
      const w4 = await p.locator('.pg-actions .crop-seg button').evaluateAll((b) => b.map((e) => Math.round(e.getBoundingClientRect().width)));
      check('360: a fixed-photo design keeps the choices 44 px wide', w4.length === 4 && w4.every((w) => w >= 44), w4.join(' '));
      await shot(p, 'crop-fixed');
    },
    { w: 360, h: 800 },
  );
};

// A tap on a movable word on the card: its text box is in sight, with size and turn, and no keyboard.
parts.words = async () => {
  for (const [w, h] of [[390, 844], [360, 800]]) {
    await withApp(
      async (p) => {
        await openCard(p, card('In the car'));
        await addPhotos(p, 5);
        await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
        await p.waitForTimeout(900);
        const post = await p.locator('.v2-prev').first().boundingBox();
        await p.touchscreen.tap(post.x + post.width * (w === 390 ? 0.4 : 0.32), post.y + post.height * 0.11);
        await p.waitForTimeout(1200);
        const r = await p.evaluate(() => {
          const size = document.querySelector('.v2 .w-size input');
          const panel = size?.closest('.a-scroll');
          if (!panel) return null;
          const P = panel.getBoundingClientRect();
          const inside = (q) => {
            const b = panel.querySelector(q)?.getBoundingClientRect();
            return !!b && b.top >= P.top - 0.5 && b.bottom <= P.bottom + 0.5;
          };
          return { box: inside('.field[data-at] [data-key]'), size: inside('.w-size input'), turn: inside('.w-turn input'), keyboard: /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '') };
        });
        const after = await p.locator('.v2-prev').first().boundingBox();
        check(`${w}: the tap picks the words`, !!r);
        check(`${w}: the text box, size and turn are in sight`, !!r && r.box && r.size && r.turn, JSON.stringify(r));
        check(`${w}: no keyboard, and the card stays`, !!r && !r.keyboard && Math.abs(after.y - post.y) < 1 && Math.abs(after.height - post.height) < 1);
        await shot(p, `words-${w}`);
      },
      { w, h },
    );
  }
  // Words of two lines, or a shorter panel: not everything fits, and no control is left half under the sheet's header.
  for (const [name, w, h, fx, fy] of [['Out all day', 360, 800, 0.25, 0.75], ['Out all day', 360, 640, 0.25, 0.75], ['In the car', 360, 640, 0.32, 0.11]]) {
    await withApp(
      async (p) => {
        await openCard(p, card(name));
        await addPhotos(p, 5);
        await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
        await p.waitForTimeout(900);
        const post = await p.locator('.v2-prev').first().boundingBox();
        await p.touchscreen.tap(post.x + post.width * fx, post.y + post.height * fy);
        await p.waitForTimeout(1300);
        const r = await p.evaluate(() => {
          const tools = document.querySelector('.v2 .w-tools');
          const panel = tools?.closest('.a-scroll');
          if (!panel) return null;
          const P = panel.getBoundingClientRect();
          const cut = [...tools.querySelectorAll('button, input')].filter((e) => {
            const b = e.getBoundingClientRect();
            return b.top < P.top - 0.5 && b.bottom > P.top + 0.5;
          });
          const box = panel.querySelector('.field[data-at] [data-key]').getBoundingClientRect();
          return { box: box.top >= P.top - 0.5 && box.bottom <= P.bottom + 0.5, cut: cut.map((e) => e.getAttribute('aria-label') || e.textContent) };
        });
        check(`${name} ${w}x${h}: the text box is in sight and no control is cut by the header`, !!r && r.box && !r.cut.length, JSON.stringify(r));
        await shot(p, `rows-${name.replace(/\W/g, '')}-${h}`);
      },
      { w, h },
    );
  }
};

// A single post under 900 px high: a text box is in sight as soon as Words is open, and above the keyboard the card stays readable.
parts.short = async () => {
  for (const [w, h] of [[360, 640], [360, 740], [360, 800], [412, 915]]) {
    await withApp(
      async (p) => {
        await openCard(p, card('Trip ticket'));
        await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
        await p.waitForTimeout(1200);
        const read = () =>
          p.evaluate(() => {
            const panel = [...document.querySelectorAll('.a-scroll')].find((e) => e.offsetHeight && e.querySelector('.words'));
            const P = panel.getBoundingClientRect();
            const box = panel.querySelector('[data-key]').getBoundingClientRect();
            const sw = panel.querySelector('.copyset')?.getBoundingClientRect();
            return { inside: box.top >= P.top - 0.5 && box.bottom <= P.bottom + 0.5, under: !!sw && sw.height > 0 && sw.top < box.top, card: Math.round(document.querySelector('.v2-prev').getBoundingClientRect().height) };
          });
        const open = await read();
        await shot(p, `short-${h}-open`);
        if (h === 915) return check('412x915: as before, the Example words switch stands above the first box', open.under, JSON.stringify(open));
        check(`${w}x${h}: the first box is in sight when Words opens`, open.inside, JSON.stringify(open));
        if (h !== 640) return;
        // The phone keyboard is played by a smaller window, as in qa/keyboard.mjs.
        await p.locator('.v2 .words [data-key]').first().tap();
        await p.waitForTimeout(300);
        await p.setViewportSize({ width: w, height: h - 290 });
        await p.waitForTimeout(1500);
        const typing = await read();
        check('360x640, keyboard up: the box is in sight and the card is not tiny', typing.inside && typing.card >= 170, JSON.stringify(typing));
        await shot(p, `short-${h}-keys`);
      },
      { w, h },
    );
  }
  // On such a phone "Put all back" stays with the box of the moved words.
  await withApp(
    async (p) => {
      await openCard(p, card('Birthday wish'));
      await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
      await p.waitForTimeout(1100);
      const post = await p.locator('.v2-prev').first().boundingBox();
      let ring = null;
      for (const fy of [0.75, 0.8, 0.7, 0.85, 0.65]) {
        await p.touchscreen.tap(post.x + post.width * 0.5, post.y + post.height * fy);
        await p.waitForTimeout(900);
        if (await p.locator('.v2 .w-size input').count()) ring = await p.locator('.v2-outline.words').boundingBox();
        if (ring) break;
      }
      await drag(p, ring.x + ring.width / 2, ring.y + ring.height / 2, 24, -32);
      const order = await p.evaluate(() => {
        const list = [...document.querySelectorAll('.v2 .words .fields .field, .v2 .words .fields > .w-acts > .chip')].filter((e) => e.offsetParent);
        list.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const at = list.findIndex((e) => e.matches('.chip'));
        return { at, after: list[at - 1]?.hasAttribute('data-at') ?? false };
      });
      check('360x800: "Put all back" stands right after the moved words\u2019 box', order.at > 0 && order.after, JSON.stringify(order));
    },
    { w: 360, h: 800 },
  );
};

// The "may look soft" dot takes a finger on 44 px, in the strip too.
parts.soft = async () => {
  for (const [w, h] of [[360, 640], [390, 844]]) {
    await withApp(
      async (p) => {
        await openCard(p, card('In the car'));
        await addPhotos(p, 5);
        await p.waitForTimeout(2000);
        const r = await p.evaluate(() => {
          const dot = [...document.querySelectorAll('.h-slot .slot-soft')].find((e) => e.getBoundingClientRect().right <= innerWidth && e.offsetHeight);
          if (!dot) return null;
          const b = dot.getBoundingClientRect();
          const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
          const run = (dx, dy) => {
            let n = 0;
            while (n < 60 && document.elementFromPoint(x + dx * (n + 1), y + dy * (n + 1)) === dot) n++;
            return n;
          };
          return { wide: run(-1, 0) + run(1, 0) + 1, high: run(0, -1) + run(0, 1) + 1, drawn: Math.round(b.width) };
        });
        check(`${w}x${h}: the soft dot's tap area in the strip is 44 px, drawn as before`, !!r && r.wide >= 44 && r.high >= 44 && r.wide <= 46 && r.high <= 46 && r.drawn === 36, JSON.stringify(r));
      },
      { w, h },
    );
  }
};

// The result's title never says "Ready" or "Downloaded" while the loader still says "Saving…".
parts.title = async () => {
  await withApp(async (p) => {
    await openCard(p, card('In the car'));
    await addPhotos(p, 5);
    await p.evaluate(() => {
      window.__seen = [];
      new MutationObserver(() => {
        const h = document.querySelector('.sheet:not(.exw *) .sheet-head h2');
        if (!h) return;
        const loader = h.closest('.sheet').querySelector('.bl-mk.making')?.textContent ?? '';
        const buttons = !!h.closest('.sheet').querySelector('.sheet-body .done');
        const now = `${h.textContent}|${/Saving/.test(loader) ? 'saving' : buttons ? 'buttons' : ''}`;
        if (window.__seen.at(-1) !== now) window.__seen.push(now);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await toSheet(p);
    await p.locator('.sheet .sheet-head h2', { hasText: 'Downloaded' }).waitFor({ timeout: 40000 });
    await p.waitForTimeout(1500);
    const seen = await p.evaluate(() => window.__seen);
    check('the save was watched', seen.some((x) => x.endsWith('|saving')), seen.join(' > '));
    check('no "Ready" and no "Downloaded" over "Saving…"', !seen.some((x) => /^(Ready|Downloaded)\|saving/.test(x)), seen.join(' > '));
    check('it ends on "Downloaded" with the buttons', seen.at(-1) === 'Downloaded|buttons', seen.at(-1));
  });
};

// Today's date, filled in by the app, is not one of "our example words".
parts.today = async () => {
  await withApp(async (p) => {
    await openCard(p, card('Trip ticket'));
    await addPhotos(p, 1);
    await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
    await p.waitForTimeout(900);
    const box = (key) => p.locator(`.v2 .words [data-key="${key}"]`).first();
    const today = await box('date').inputValue();
    // Everything but the date and the seat is made the person's own.
    for (const [key, text] of [['dest', 'LEH'], ['from', 'DEL'], ['to', 'IXL'], ['name', 'ASHA']]) await box(key).fill(text);
    await box('name').blur();
    await p.waitForTimeout(700);
    await toSheet(p, false);
    const listed = await p.locator('.exw li').allTextContents();
    check('the sheet still comes for a real example word, without today’s date', listed.length === 1 && listed[0] === '1A', `${listed.join(' · ')} (today ${today})`);
    await p.waitForTimeout(500);
    await p.locator('.exw button.primary').click();
    await p.waitForTimeout(900);
    await box('seat').fill('14C');
    await box('seat').blur();
    await p.waitForTimeout(700);
    await toSheet(p, false);
    check('with only today’s date left, Save goes straight on', !(await p.locator('.exw').count()) && (await p.locator('.sheet').count()) === 1);
  });
};

// Back in the drafts list's Select mode leaves Select, not the page.
parts.back = async () => {
  await withApp(async (p) => {
    await seed(p, [{ tplId: 'ticket' }, { tplId: 'ticket' }, { tplId: 'ticket' }]);
    await p.reload();
    await p.locator('.dr-h button').click();
    await p.locator('.st-body.dm').waitFor();
    await p.getByRole('button', { name: 'Select', exact: true }).click();
    await p.locator('.dm .dm-bar').getByRole('button', { name: 'Done' }).waitFor();
    await p.locator('.dm [role=checkbox]').first().click();
    await p.waitForTimeout(400);
    check('one draft is ticked', (await p.locator('.dm [role=checkbox][aria-checked=true]').count()) === 1);
    const at = async () => ({ list: await p.locator('.st-body.dm').count(), selecting: await p.locator('.dm-bar').getByRole('button', { name: 'Done' }).count() });
    await p.goBack();
    await p.waitForTimeout(800);
    let r = await at();
    check('Back leaves Select and stays on the list', r.list === 1 && r.selecting === 0, JSON.stringify(r));
    await p.goBack();
    await p.waitForTimeout(800);
    r = await at();
    check('the next Back leaves the list', r.list === 0, JSON.stringify(r));
  });
};

// A page closed while typing keeps the words; the draft's picture on Home catches up when the draft is next left.
parts.picture = async () => {
  await withApp(async (p) => {
    // The dev server runs every effect twice, which writes a reopened draft once more and hides the fault.
    if (await p.locator('script[src*="@vite/client"]').count()) return console.log('skip [picture]: needs a built site (npm run build && npx vite preview)');
    const rec = () =>
      p.evaluate(
        () =>
          new Promise((res) => {
            const r = indexedDB.open('postique-drafts');
            r.onsuccess = () => {
              const q = r.result.transaction('drafts').objectStore('drafts').getAll();
              q.onsuccess = async () => {
                const x = q.result[0];
                r.result.close();
                if (!x) return res(null);
                const hash = x.snap ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', await x.snap.arrayBuffer()))].slice(0, 6).join('.') : '';
                res({ words: JSON.parse(x.json).text?.dest ?? x.json.includes('LADAKH'), ladakh: x.json.includes('LADAKH'), updated: x.updated, hash });
              };
            };
          }),
      );
    // The sample photos only: nothing else would write the draft again when it is opened.
    await openCard(p, card('Trip ticket'));
    await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).click();
    await p.waitForTimeout(900);
    await p.locator('.v2 .words [data-key="from"]').first().fill('DEL');
    await p.waitForTimeout(5000);
    const first = await rec();
    await p.locator('.v2 .words [data-key="dest"]').first().fill('LADAKH');
    // Gone before the save: what is left for the next start holds the words.
    await p.reload();
    await p.waitForSelector('.dr .dc-open');
    await p.waitForTimeout(800);
    const reopened = await rec();
    check('the words are kept, and the picture is the old one', !!reopened && reopened.ladakh && reopened.hash === first.hash, JSON.stringify(reopened));
    await p.locator('.dr .dc-open').first().click();
    await p.waitForSelector('.editor.v2 .a-sheet');
    await p.waitForTimeout(1500);
    await p.locator('.v2-top button').first().click();
    await p.waitForSelector('.dr .dc-open');
    await p.waitForTimeout(2500);
    const left = await rec();
    check('opened and left: a new picture', !!left && left.hash !== first.hash, `${first.hash} then ${left?.hash}`);
    check('and nothing else of the draft was written', !!left && left.ladakh && left.updated === reopened.updated, `${reopened.updated} ${left?.updated}`);
  });
};

// While Swap waits, an empty spot takes the photo: one Undo step, and no picker.
parts.swap = async () => {
  await withApp(async (p) => {
    let pickers = 0;
    p.on('filechooser', () => pickers++);
    await openCard(p, card('In the car'));
    await addPhotos(p, 3);
    await p.waitForTimeout(1500);
    const filled = () =>
      p.locator('.h-slot .h-thumb:not(.spare)').evaluateAll((t) => t.map((e) => (e.querySelector('.slot-tag') ? '·' : e.getAttribute('aria-label'))).join('|'));
    const pix = () => p.locator('.h-slot .h-thumb:not(.spare) canvas').evaluateAll((c) => c.map((e) => e.toDataURL().length));
    const count = () => p.locator('.h-panel.hz em').first().textContent();
    const thumbs = p.locator('.h-slot .h-thumb:not(.spare)');
    const before = await pix();
    const head = await count();
    await thumbs.nth(0).click();
    await p.locator('.h-actions').getByRole('button', { name: '⇄ Swap' }).click();
    await p.waitForTimeout(500);
    await thumbs.nth(3).scrollIntoViewIfNeeded();
    await thumbs.nth(3).click();
    await p.waitForTimeout(1200);
    const after = await pix();
    const moved = after[3] === before[0] && after[0] !== before[0] && after[1] === before[1] && after[2] === before[2];
    check('an empty spot takes the photo, and its old spot is empty', moved && (await p.locator('.swap-ask').count()) === 0 && !pickers, `${before.slice(0, 4)} -> ${after.slice(0, 4)}, pickers ${pickers}`);
    check('the count stays', (await count()) === head, `${head} / ${await count()}`);
    await p.locator('.v2-hist button').first().click();
    await p.waitForTimeout(1200);
    const back = await pix();
    check('one Undo puts it back', String(back.slice(0, 4)) === String(before.slice(0, 4)), `${back.slice(0, 4)}`);
  });
};

// The wide photo behind a carousel is named as the optional background, not shown as a ninth of eight.
parts.background = async () => {
  await withApp(
    async (p) => {
      await openCard(p, card('Out all day'));
      await addPhotos(p, 8);
      await p.waitForTimeout(2000);
      await p.getByRole('button', { name: 'All photos', exact: true }).click();
      await p.waitForTimeout(900);
      const last = await p.locator('.pg-tile:not(.spare) > .pg-btn').last().evaluate((e) => ({ text: e.innerText.replace(/\s+/g, ' ').trim(), cut: [...e.querySelectorAll('span')].some((x) => x.scrollWidth > x.clientWidth + 1) }));
      check('the last tile reads "Background", "Optional" and has no number', last.text === 'Background Optional' && !last.cut, JSON.stringify(last));
      await shot(p, 'background');
    },
    { w: 360, h: 800 },
  );
};

/** True on the dev server: these parts import the app's own modules. */
const dev = async (p, name) => (await p.locator('script[src*="@vite/client"]').count()) > 0 || console.log(`skip [${name}]: needs the dev server`);

// A job made only for a new picture does not keep the draft; one edited meanwhile saves as usual.
parts.queue = async () => {
  await withApp(async (p) => {
    if (!(await dev(p, 'queue'))) return;
    await seed(p, [{ tplId: 'ticket' }, { tplId: 'ticket' }]);
    await p.evaluate(async () => {
      const { saver } = await import('/src/drafts/queue.ts');
      const db = await import('/src/drafts/db.ts');
      const { decode } = await import('/src/drafts/codec.ts');
      const q = (window.__q = { saver, db });
      q.open = async (id) => {
        const rec = await db.getDraft(id);
        return { rec, d: await decode(rec.json, rec.v, new Map()) };
      };
      const a = await q.open('seed1');
      q.first = a.rec.updated;
      q.ref = new WeakRef(a.d);
      saver.repicture('seed1', a.d, a.rec.updated);
    });
    await p.waitForTimeout(3000);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.collectGarbage');
    const left = await p.evaluate(async () => {
      const { saver, db, ref, first } = window.__q;
      const rec = await db.getDraft('seed1');
      return { jobs: saver.jobs.size, held: !!ref.deref(), pictured: rec.snapAt === first };
    });
    check('the new picture is written', left.pictured, JSON.stringify(left));
    check('then no job and no draft stay in memory', left.jobs === 0 && !left.held, JSON.stringify(left));
    const edit = await p.evaluate(async () => {
      const { saver, db, open } = window.__q;
      const b = await open('seed2');
      saver.repicture('seed2', b.d, b.rec.updated);
      // Opened again and typed in while that picture is being made.
      saver.save('seed2', { ...b.d, text: { ...b.d.text, dest: 'LADAKH' } }, undefined, 'draft');
      await saver.flush();
      await new Promise((r) => setTimeout(r, 3000));
      const rec = await db.getDraft('seed2');
      return { jobs: saver.jobs.size, saved: rec.json.includes('LADAKH') && rec.updated > b.rec.updated, pictured: rec.snapAt === rec.updated };
    });
    check('an edit meanwhile is saved with its picture, and its job lives on', edit.saved && edit.pictured && edit.jobs === 1, JSON.stringify(edit));
  });
};

// Two tabs: an older picture never replaces a newer one.
parts.setsnap = async () => {
  await withApp(async (p) => {
    if (!(await dev(p, 'setsnap'))) return;
    await seed(p, [{ tplId: 'ticket' }]);
    const r = await p.evaluate(async () => {
      const db = await import('/src/drafts/db.ts');
      const rec = await db.getDraft('seed1');
      const at = rec.updated;
      const put = (name, when) => db.setSnap('seed1', new Blob([name], { type: 'image/jpeg' }), when);
      const now = async () => (await db.getDraft('seed1')).snap.text();
      const out = {};
      await put('mine', at);
      out.usual = await now();
      await put('older', at - 1000);
      out.older = await now();
      await db.putDraft({ ...rec, snap: undefined, updated: at + 5000 });
      await put('late', at);
      out.late = await now();
      await put('newer', at + 5000);
      out.newer = await now();
      // Another tab's older words written over newer ones: the newer picture is not theirs, so theirs can still come.
      await db.putDraft({ ...rec, snap: undefined, updated: at + 1000 });
      await put('theirs', at + 1000);
      out.theirs = await now();
      return out;
    });
    check('a picture is written for the state on record', r.usual === 'mine' && r.newer === 'newer', JSON.stringify(r));
    check('an older one does not replace it', r.older === 'mine' && r.late === 'mine', JSON.stringify(r));
    check('older words written over newer get their own picture', r.theirs === 'theirs', JSON.stringify(r));
  });
};

const want = process.argv.slice(2);
// Four at a time.
const todo = Object.keys(parts).filter((n) => !want.length || want.includes(n));
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let name = todo.shift(); name; name = todo.shift()) await part.run(name, parts[name]);
  }),
);
console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
