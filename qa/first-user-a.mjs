#!/usr/bin/env node
/*
 * The first-time user findings, one section per fix (docs/team/features/first-user-a.md).
 *   URL=http://localhost:5173 node qa/first-user-a.mjs [1 2 …]      (dev server or a built site)
 */
import './shell-on.mjs';
import { addPhotos, home, launch, makeChecker, openCard, photos, readDb, seed } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const { st, check } = makeChecker();
const only = process.argv.slice(2);
const pause = (page, ms = 600) => page.waitForTimeout(ms);
const tests = {};
const run = async (opts, fn) => {
  const L = await launch(opts);
  try {
    await fn(L.page, L);
    check('no page errors', !L.errors.length, L.errors.join(' | ').slice(0, 200));
  } finally {
    await L.close();
  }
};

/* #1 website: the phone's Back closes what is open on Home, it does not leave the app. */
tests[1] = () =>
  run({ w: 390, h: 844 }, async (page) => {
    await home(page);
    await seed(page, [{ tplId: (await firstTpl(page)) }]);
    await page.reload();
    await page.waitForSelector('.dc-m');
    await pause(page);
    const menu = () => page.locator('.dc-menu').count();
    const back = async () => (await page.goBack().catch(() => null), await pause(page, 800));
    const here = async () => (await page.locator('.grid .card').count()) > 0;
    await page.locator('.dc-m').first().tap();
    await pause(page);
    await back();
    check('#1 Back closes the draft menu and stays', (await menu()) === 0 && (await here()), page.url());
    if (!(await here())) return;
    // Closed by Cancel: no spare history entry is left to swallow the next Back.
    const len = () => page.evaluate(() => !!history.state?.guard);
    await page.locator('.dc-m').first().tap();
    await pause(page);
    await page.locator('.act-cancel').tap();
    await pause(page);
    check('#1 closing by Cancel steps off the entry', (await menu()) === 0 && !(await len()) && (await here()));
    // And the editor still leaves normally afterwards.
    await page.locator('.dc-open').first().tap();
    await page.waitForSelector('.editor.v2 .a-sheet');
    await pause(page, 1200);
    for (let i = 0; i < 4 && (await page.locator('.editor.v2').count()); i++) await back();
    check('#1 Back still leaves the editor for Home', (await here()) && !(await page.locator('.editor.v2').count()));
    // The Music tab: the menu or sheet closes and the tab stays.
    const tab = page.locator('nav.tabs button').nth(1);
    if (await tab.count()) {
      await tab.tap();
      await pause(page);
      // A song's sheet.
      await page.getByRole('button', { name: /^Desi Swag, /i }).tap();
      await pause(page, 900);
      check('#1 Music: a song opens its sheet', (await page.locator('[role=dialog]').count()) > 0);
      await back();
      check('#1 Music: Back closes the sheet and stays on Music', !(await page.locator('[role=dialog]').count()) && (await page.evaluate(() => history.state?.tab)) === 'music');
      await back();
      check('#1 Music: the next Back goes to Templates', (await here()) && (await page.evaluate(() => history.state?.tab)) !== 'music');
    }
  });

/** A template id, read from a draft the app itself writes. */
async function firstTpl(page) {
  await openCard(page, 0);
  await addPhotos(page, 1);
  await pause(page, 1500);
  const id = (await readDb(page)).drafts[0]?.tplId;
  await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.deleteDatabase('postique-drafts');
    r.onsuccess = r.onerror = r.onblocked = () => res(true);
  }));
  await home(page);
  return id;
}

const PHONES = [{ w: 360, h: 640 }, { w: 390, h: 844 }];
const langs = ['en', 'hi'];

/** A post made by Start with your photos, open in the editor. */
async function startWith(page, n) {
  await home(page);
  await page.getByRole('button', { name: /Start with your photos|अपनी फ़ोटो/ }).first().click().catch(() => undefined);
  await pause(page, 700);
  await page.locator('input[type=file]').first().setInputFiles(photos.slice(0, n));
  await page.waitForSelector('.editor.v2 .a-sheet');
  await pause(page, 3000);
}

/* #2 the bottom panel does not cover the slide chips. */
tests[2] = async () => {
  for (const vp of PHONES)
    for (const lang of langs)
      await run({ ...vp, lang }, async (page) => {
        await startWith(page, 3);
        const [chips, sheet] = await page.evaluate(() => [
          Math.max(...[...document.querySelectorAll('.editor.v2 .pchip')].map((e) => e.getBoundingClientRect().bottom)),
          document.querySelector('.editor.v2 .a-sheet').getBoundingClientRect().top,
        ]);
        check(`#2 chips clear of the panel ${vp.w}x${vp.h} ${lang}`, chips <= sheet + 0.5, `chips ${Math.round(chips)}, panel ${Math.round(sheet)}`);
      });
};

/* #7 "Remove" in the photo tools is on screen without sliding. */
tests[7] = async () => {
  for (const vp of [{ w: 360, h: 640 }, { w: 390, h: 844 }])
    for (const lang of langs)
      await run({ ...vp, lang }, async (page) => {
        await startWith(page, 3);
        await openPhoto(page, 0);
        const boxes = await page.evaluate(() => [...document.querySelectorAll('.h-actions > .chip')].map((e) => {
          const r = e.getBoundingClientRect();
          return { t: e.textContent, l: r.left, r: r.right, h: r.height };
        }));
        const rm = boxes.find((b) => /Remove|हटाएँ/.test(b.t));
        check(`#7 Remove on screen ${vp.w} ${lang}`, !!rm && rm.l >= 0 && rm.r <= vp.w - 8 && rm.h >= 40, JSON.stringify(rm && [Math.round(rm.l), Math.round(rm.r), rm.h]));
      });
};

/** Opens the Photos tool and chooses the n-th photo of the tray. */
async function openPhoto(page, n) {
  if (!(await page.locator('.h-thumb:not(.spare)').first().isVisible().catch(() => false))) await page.locator('.v2-bar .v2-tool').first().click();
  await pause(page);
  await page.locator('.h-thumb:not(.spare)').nth(n).click();
  await pause(page);
}

/* #3 Swap asks for the other photo; two photos swap at once. */
const thumbs = (page) => page.evaluate(() => [...document.querySelectorAll('.h-thumb:not(.spare) canvas')].map((c) => c.toDataURL().slice(-60)));
const swapChip = (page) => page.locator('.h-actions .chip', { hasText: '⇄' });
tests[3] = () =>
  run({ w: 390, h: 844 }, async (page) => {
    await startWith(page, 4);
    await openPhoto(page, 0);
    const a = await thumbs(page);
    await swapChip(page).click();
    await pause(page);
    const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    check('#3 Swap asks first', same(await thumbs(page), a) && (await page.getByText('Tap the photo to swap with').count()) === 1);
    await swapChip(page).click();
    await pause(page);
    check('#3 Swap again cancels', (await page.getByText('Tap the photo to swap with').count()) === 0 && same(await thumbs(page), a));
    await swapChip(page).click();
    await page.evaluate(() => window.__capApp.backButton());
    await pause(page);
    check('#3 Back cancels', (await page.getByText('Tap the photo to swap with').count()) === 0 && same(await thumbs(page), a) && (await page.locator('.editor.v2').count()) === 1);
    await swapChip(page).click();
    await pause(page);
    await page.locator('.h-thumb:not(.spare)').nth(3).click();
    await pause(page, 900);
    const b = await thumbs(page);
    check('#3 the tapped photo is the one swapped', a.length > 3 && b[0] === a[3] && b[3] === a[0] && b[1] === a[1] && b[2] === a[2]);
    await page.getByRole('button', { name: 'Undo' }).first().click();
    await pause(page, 900);
    check('#3 one Undo puts them back', same(await thumbs(page), a));
  });

/* #5 header, Add tile and tray agree when the number of spots follows the photos. */
tests[5] = () =>
  run({ w: 390, h: 844 }, async (page) => {
    await home(page);
    await openCard(page, 'Photo dump story');
    for (const [from, n] of [[0, 2], [2, 1], [3, 1]]) {
      await addPhotos(page, n, from);
      await pause(page, 1500);
      const header = (await page.getByText(/^\d+ of \d+ photos?$/).first().textContent()).match(/(\d+) of (\d+)/).slice(1).join('/');
      const add = await page.locator('.h-add em').first().textContent();
      // The sheet is also laid out unseen to be measured: count the spots, not the elements.
      const tray = await page.locator('.h-slot > .h-thumb:not(.spare)').evaluateAll((els) => new Set(els.map((e) => e.getAttribute('aria-label'))).size);
      check(`#5 after ${from + n} photos`, header === add && +header.split('/')[1] === tray, `header ${header}, Add ${add}, tray ${tray}`);
    }
  });

/* #4 the save sheet's one rule about empty spots is true for this post. */
tests[4] = () =>
  run({ w: 390, h: 844 }, async (page) => {
    await home(page);
    await openCard(page, 'Dabba');
    await addPhotos(page, 4);
    await pause(page, 2000);
    await page.getByRole('button', { name: /^Preview/ }).first().click();
    await pause(page, 900);
    await page.getByRole('button', { name: /Save to phone/ }).first().click();
    await anyway(page);
    // The sheet makes and saves by itself; the notes are on its result.
    await page.locator('.sheet .done').waitFor({ timeout: 120000 });
    const note = (await page.locator('.empty-note').textContent()) ?? '';
    console.log('     ' + note);
    const out = +(note.match(/(\d+) empty pages? (?:is|are) left out/)?.[1] ?? 0);
    const images = await page.locator('.sheet .result img').count();
    check('#4 the note says how many pages are left out', out > 0 && !/Empty pages are left out\./.test(note) && images === 7 - out, `out ${out}, images ${images}`);
  });

/* #8 the header shows the design's whole name. */
tests[8] = async () => {
  for (const vp of [{ w: 360, h: 640 }, { w: 390, h: 844 }])
    for (const lang of langs)
      await run({ ...vp, lang }, async (page) => {
        await home(page);
        await openCard(page, lang === 'hi' ? 'फ़ोटो डंप स्टोरी' : 'Photo dump story');
        // Devanagari marks stand a few px outside their line: that is not a cut.
        const [w, ch, h, btn] = await page.evaluate(() => {
          const e = document.querySelector('.v2-title .title-name');
          return [[e.scrollWidth, e.clientWidth], [e.scrollHeight, e.clientHeight], document.querySelector('.v2-title').getBoundingClientRect().height, document.querySelector('.v2-hbtn').getBoundingClientRect().width];
        });
        check(`#8 whole name ${vp.w} ${lang}`, w[0] <= w[1] + 1 && ch[0] <= ch[1] + 5 && h <= 56 && btn >= 44, `width ${w.join('/')}, height ${ch.join('/')}, title ${Math.round(h)}`);
      });
};

/* #9 the word tools say what Remove removes and name the size slider. */
tests[9] = async () => {
  for (const vp of PHONES)
    for (const lang of langs)
      await run({ ...vp, lang }, async (page) => {
        await home(page);
        await openCard(page, /Dabba|डब्बा/);
        await page.locator('.v2-bar .v2-tool', { hasText: lang === 'hi' ? 'शब्द' : 'Words' }).click();
        await pause(page);
        await page.locator('.a-sheet input[data-key], .a-sheet textarea[data-key]').first().focus();
        await pause(page, 900);
        const r = await page.evaluate(() => {
          const tools = [...document.querySelectorAll('.editor.v2 .w-tools')].find((e) => e.offsetParent && !e.closest('[inert]'));
          if (!tools) return null;
          const seen = (e) => !!e && e.getBoundingClientRect().width > 0;
          const rm = tools.querySelector('.chip.danger');
          const name = [...tools.querySelectorAll('.w-size span')].find(seen);
          const boxes = [...tools.querySelectorAll('button, input, span')].filter(seen).map((e) => e.getBoundingClientRect());
          return { rm: rm?.textContent, name: name?.textContent, l: Math.min(...boxes.map((b) => b.left)), r: Math.max(...boxes.map((b) => b.right)), slider: tools.querySelector('input')?.getBoundingClientRect().width };
        });
        const [rm, size] = lang === 'hi' ? ['शब्द हटाएँ', 'साइज़'] : ['Remove words', 'Size'];
        check(`#9 labels ${vp.w}x${vp.h} ${lang}`, !!r && r.rm === rm && r.name === size && r.l >= 0 && r.r <= vp.w && r.slider >= 100, JSON.stringify(r));
      });
};

/* #10 a design with one colour has no Colour tool; one with several keeps it. */
tests[10] = () =>
  run({ w: 390, h: 844 }, async (page) => {
    const has = async (name) => {
      await home(page);
      await openCard(page, name);
      return page.locator('.v2-bar .v2-tool', { hasText: 'Colour' }).count();
    };
    check('#10 one colour: no Colour tool', (await has('Dabba')) === 0);
    check('#10 several colours: the tool stays', (await has('Photo dump story')) === 1);
  });

for (const [k, t] of Object.entries(tests)) if (!only.length || only.includes(k)) await t().catch((e) => check(`#${k} ran`, false, String(e).split('\n')[0]));
console.log(`\n${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
