#!/usr/bin/env node
/*
 * "Still our example words" (docs/team/features/save-and-first.md, part C) in a real browser, with touch.
 *   URL=http://localhost:5173 W=360|412 node qa/example-words.mjs [gate] [double] [change] [done] [close] [again] [never] [layout]   (dev server; default: all)
 *   node qa/example-words.mjs shots     pictures at 390x844 in qa/shots/example-words/
 */
import './shell-on.mjs';
import { mkdirSync } from 'node:fs';
import { addPhotos, launch, makeChecker, openCard, photos } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://localhost:5173';
const W = Number(process.env.W || 360);
const H = W === 360 ? 800 : 915;
const { st, check } = makeChecker();
const parts = {};

async function withApp(fn, size = { w: W, h: H }) {
  const L = await launch({ ...size, dpr: 2 });
  try {
    L.page.setDefaultTimeout(20000);
    await L.page.goto(URL_);
    await L.page.waitForSelector('.grid .card');
    await fn(L.page);
    check('no page errors', !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 200));
  } finally {
    await L.close();
  }
}

// Card names. The older carousel is the fixed-page birthday one, not "Birthday wish".
const DABBA = 'Dabba'; // design carousel, price and order words on slide 7
const ROLL = 'Roll 3'; // design carousel, only example word on slide 2
const CAR = 'In the car'; // design carousel, four example words over three slides
const OLD = /^Birthday$/; // older carousel, not a design
const ONE = 'Trip ticket'; // single post

async function design(page, name, n) {
  await openCard(page, name);
  if (n) await addPhotos(page, n);
  await page.waitForTimeout(500);
}
const count = (page, sel) => page.locator(sel).count();
const REMINDER = '.exw [role=dialog]';
const SAVE = '.sheet-wrap:not(.exw) .sheet';
const state = async (page) => ({ reminder: await count(page, REMINDER), save: await count(page, SAVE), preview: await count(page, '.pv') });
const say = (s) => `reminder ${s.reminder}, save sheet ${s.save}, preview ${s.preview}`;
async function preview(page) {
  if (!(await count(page, '.pv'))) await page.locator('.v2-top .v2-preview').tap();
  await page.locator('.pv-actions button.primary').waitFor();
  await page.waitForTimeout(400);
}
async function press(page, sel) {
  await page.locator(sel).tap();
  await page.waitForTimeout(600);
}
const save = (page) => press(page, '.pv-actions button.primary');
const share = (page) => press(page, '.pv-actions button.chip');
const change = async (page) => {
  await press(page, '.exw button.primary');
  await page.waitForTimeout(1200);
};
const anyway = (page) => press(page, '.exw button.secondary');
const listed = (page) => page.locator('.exw li').allInnerTexts();
async function closeSave(page) {
  // The sheet saves by itself, and its ✕ does nothing until the files are written: wait for the result.
  await page.locator(`${SAVE} .done`).waitFor({ timeout: 90000 });
  await page.locator(`${SAVE} .sheet-head button`).tap();
  await page.locator(SAVE).waitFor({ state: 'detached' });
  await page.waitForTimeout(400);
}

/** The editor after "Change them": what is selected, whether its outline can be seen, whether a text box has the keyboard. */
const look = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('.v2 .field[data-at] [data-key]');
    const o = [...document.querySelectorAll('.v2-outline')].find((e) => e.getBoundingClientRect().width > 4);
    const sheet = document.querySelector('.a-sheet')?.getBoundingClientRect().top ?? innerHeight;
    let seen = false;
    let where = 'no outline';
    if (o) {
      const b = o.getBoundingClientRect();
      const x = b.left + b.width / 2;
      const y = b.top + b.height / 2;
      const hit = document.elementFromPoint(x, y);
      // Its middle must be on screen, above the panel and under nothing else; a turned or wide box may touch an edge by a few px.
      seen = b.left >= -8 && b.right <= innerWidth + 8 && b.top >= 0 && b.bottom <= sheet + 4 && !!hit && !hit.closest('.a-sheet, .sheet-wrap, .pv, .v2-top');
      where = `x ${Math.round(b.left)}..${Math.round(b.right)} of ${innerWidth}, y ${Math.round(b.top)}..${Math.round(b.bottom)}, panel at ${Math.round(sheet)}`;
    }
    const a = document.activeElement;
    return { key: box?.dataset.key, value: box?.value ?? box?.textContent ?? '', seen, where, keyboard: !!a && (a.matches('input:not([type=file]), textarea') || a.isContentEditable) };
  });
const flat = (t) => t.replace(/\s+/g, ' ').trim();

/** From the reminder: "Change them", then the four things that must hold. Returns the key that got selected. */
async function changeThem(page, label) {
  const want = flat((await listed(page))[0] ?? '');
  await change(page);
  const s = await state(page);
  const l = await look(page);
  check(`change, ${label}: the preview and the reminder close`, !s.reminder && !s.preview && !s.save, say(s));
  check(`change, ${label}: the first word "${want.slice(0, 24)}" is the one selected`, !!l.key && flat(l.value) === want, `${l.key} = "${flat(l.value).slice(0, 30)}"`);
  check(`change, ${label}: it is visible on its slide`, l.seen, l.where);
  check(`change, ${label}: the keyboard is down`, !l.keyboard);
  return l.key;
}
/** Types `text` into the selected words' box and puts the keyboard away. */
async function type(page, key, text) {
  await page.locator(`.v2 [data-key="${key}"]`).fill(text);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(700);
}

parts.gate = async () => {
  await withApp(async (page) => {
    await design(page, DABBA, 6);
    await preview(page);
    await save(page);
    let s = await state(page);
    check('gate: Save to phone opens the reminder, not the Save sheet', s.reminder === 1 && !s.save && s.preview === 1, say(s));
    const first = (await listed(page))[0] ?? '';
    check('gate: a price or contact is listed first', /₹|\bDM\b/.test(first), flat(first));
    const all = await page.locator('.exw .sheet').innerText();
    check('gate: three words written, the rest counted', (await listed(page)).length === 3 && /and \d+ more/.test(all), (all.match(/and \d+ more/) || ['no count'])[0]);
    check('gate: its second button says "Save anyway"', (await page.locator('.exw button.secondary').innerText()).trim() === 'Save anyway');
    await page.locator('.exw h2').tap();
    check('gate: a tap inside the reminder leaves it open', (await count(page, REMINDER)) === 1);
    await page.touchscreen.tap(20, 20);
    await page.waitForTimeout(500);
    await share(page);
    s = await state(page);
    check('gate: Share opens the reminder, not the Save sheet', s.reminder === 1 && !s.save, say(s));
    const b = (await page.locator('.exw button.secondary').innerText().catch(() => '')).trim();
    check('gate: with "Share anyway"', b === 'Share anyway', b);
    await anyway(page);
    s = await state(page);
    check('gate: "Share anyway" goes on to the Save sheet', !s.reminder && s.save === 1, say(s));
  });
  await withApp(async (page) => {
    await design(page, DABBA, 6);
    await preview(page);
    await save(page);
    await anyway(page);
    let s = await state(page);
    check('gate: "Save anyway" goes on to the Save sheet', !s.reminder && s.save === 1, say(s));
    await closeSave(page);
    await preview(page);
    await save(page);
    s = await state(page);
    check('gate: a second Save of the same post does not ask again', !s.reminder && s.save === 1, say(s));
    await closeSave(page);
    await preview(page);
    await share(page);
    s = await state(page);
    check('gate: nor does Share after it', !s.reminder && s.save === 1, say(s));
  });
};

// The second tap of a double tap on "Save to phone" lands on a button that has just appeared under the finger: it is ignored.
parts.double = async () => {
  for (const [sel, name] of [['.exw button.primary', 'Change them'], ['.exw button.secondary', 'Save anyway']]) {
    // On a busy machine this script's own tap can come later than the 0.4 s the app holds taps back. That was no double tap: try again.
    let late = true;
    for (let t = 1; late && t <= 5; t++) await withApp(async (page) => {
      await design(page, DABBA, 6);
      await preview(page);
      await page.evaluate(() => {
        new MutationObserver((_, o) => document.querySelector('.exw') && (o.disconnect(), (window.__up = performance.now()))).observe(document.body, { childList: true, subtree: true });
        document.addEventListener('click', (e) => e.target.closest('.exw') && (window.__gap ??= e.timeStamp - window.__up), true);
      });
      await page.locator('.pv-actions button.primary').tap();
      await page.locator(sel).waitFor();
      // A real tap at the button's middle, at once (the slide-in is jumped to its end, so the middle is where the button will be).
      await page.evaluate(() => document.getAnimations().forEach((a) => a.effect.getTiming().iterations !== Infinity && a.finish()));
      const box = await page.locator(sel).boundingBox();
      const at = [box.x + box.width / 2, box.y + box.height / 2];
      const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.textContent, at);
      await page.touchscreen.tap(...at);
      await page.waitForTimeout(600);
      const gap = await page.evaluate(() => window.__gap);
      late = gap > 350;
      if (late && t < 5) return console.log(`     tapped ${Math.round(gap)} ms after it appeared, too late to count: again`);
      let s = await state(page);
      check(`double tap: "${name}" tapped as it appears does nothing`, !late && hit === name && s.reminder === 1 && !s.save && s.preview === 1, `${Math.round(gap)} ms after it appeared, under the finger "${hit}"; ${say(s)}`);
      if (s.reminder) await press(page, sel);
      s = await state(page);
      check(`double tap: "${name}" works a moment later`, !s.reminder && (name === 'Save anyway' ? s.save === 1 : !s.preview), say(s));
    });
  }
  // Keyboard and screen reader presses (and a script's .click(), as android/ci/smoke.sh does) carry no tap.
  for (const [name, act] of [
    ['Enter after a moment', async (page) => (await page.waitForTimeout(500), await page.locator('.exw button.secondary').press('Enter'))],
    ['a click with no pointer', (page) => page.evaluate(() => document.querySelector('.exw button.secondary').click())],
  ]) {
    await withApp(async (page) => {
      await design(page, DABBA, 6);
      await preview(page);
      await page.locator('.pv-actions button.primary').tap();
      await page.locator('.exw button.secondary').waitFor();
      await act(page);
      await page.waitForTimeout(600);
      const s = await state(page);
      check(`double tap: ${name} presses "Save anyway"`, !s.reminder && s.save === 1, say(s));
    });
  }
};

parts.change = async () => {
  for (const [label, name, n] of [['design, price on slide 7', DABBA, 6], ['design, first word on slide 2', ROLL, 5], ['single post', ONE, 2]]) {
    await withApp(async (page) => {
      await design(page, name, n);
      await preview(page);
      await save(page);
      await changeThem(page, label);
    });
  }
  // The older carousel: its first word, then, with the cover words changed, one on a later slide.
  await withApp(async (page) => {
    await design(page, OLD, 5);
    await preview(page);
    await save(page);
    let key = await changeThem(page, 'older carousel');
    for (let i = 0; i < 2 && key; i++) {
      await type(page, key, 'mine');
      await preview(page);
      await save(page);
      key = i ? await changeThem(page, 'older carousel, a later slide') : (await change(page), (await look(page)).key);
    }
    const at = await page.locator('.v2-pager.a-row, .v2-pager').first().getAttribute('aria-label');
    check('change, older carousel: that later word is not on slide 1', !/(^|\D)1 (of|\/) ?\d/.test(at ?? '1 of 1'), at ?? '');
  });
  // The whole strip open (the ↔ button): "Change them" still has to show the word.
  for (const [label, name, n] of [['design, whole strip open', DABBA, 6], ['older carousel, whole strip open', OLD, 5]]) {
    await withApp(async (page) => {
      await design(page, name, n);
      await page.locator('button[aria-pressed]:visible:is(.a-whole, .pchip.tog)').first().tap();
      await page.waitForTimeout(600);
      await preview(page);
      await save(page);
      await changeThem(page, label);
    });
  }
};

parts.done = async () => {
  await withApp(async (page) => {
    await design(page, CAR, 5);
    const seen = [];
    let s;
    for (let i = 0; i < 10; i++) {
      await preview(page);
      await save(page);
      s = await state(page);
      if (!s.reminder) break;
      await change(page);
      const l = await look(page);
      if (!l.key || !l.seen || l.keyboard) {
        check(`done: word ${i + 1} selected, visible, keyboard down`, false, `${l.key} ${l.where} keyboard ${l.keyboard}`);
        break;
      }
      seen.push(l.key);
      await type(page, l.key, 'mine');
    }
    check('done: after changing all the words it asks about, no reminder', !!s && !s.reminder && s.save === 1 && seen.length >= 3, `${seen.join(', ')}; ${s && say(s)}`);
  });
};

parts.close = async () => {
  await withApp(async (page) => {
    await design(page, DABBA, 6);
    await preview(page);
    const ways = [
      ['phone Back', () => page.goBack()],
      ['a tap outside', () => page.touchscreen.tap(W / 2, 40)],
      ['Escape', () => page.keyboard.press('Escape')],
    ];
    for (const [name, way] of ways) {
      await preview(page);
      await save(page);
      const open = await count(page, REMINDER);
      await way();
      await page.waitForTimeout(700);
      const s = await state(page);
      check(`close: ${name} closes only the reminder`, open === 1 && !s.reminder && !s.save && s.preview === 1, say(s));
    }
    // The preview's own Back still works after it.
    await preview(page);
    await page.goBack();
    await page.waitForTimeout(700);
    check('close: the next Back closes the preview', !(await count(page, '.pv')) && (await count(page, '.editor.v2')) === 1);
    await preview(page);
    await save(page);
    check('close: closing it is not "Save anyway": it asks again', (await count(page, REMINDER)) === 1);
  });
};

/**
 * "Another design" exists only on posts begun with photos, and it offers only designs for any photo, whose words are never asked
 * about (see `never`). So other example words are brought into one open post the two ways the app has: another look of the festive
 * card (other occasion, other words), and another slide.
 */
parts.again = async () => {
  await withApp(async (page) => {
    await design(page, 'Festive card', 3);
    await preview(page);
    await save(page);
    const before = await listed(page);
    await anyway(page);
    await closeSave(page);
    if (await count(page, '.pv')) await page.goBack();
    await page.waitForTimeout(700);
    await page.locator('.v2-bar .v2-tool', { hasText: /Look|Design|Style/ }).first().tap();
    await page.waitForTimeout(600);
    await page.locator('.a-sheet button:visible', { hasText: /Sankranti|Republic|Greeting/ }).first().tap();
    await page.waitForTimeout(900);
    await preview(page);
    await save(page);
    const s = await state(page);
    const after = s.reminder ? await listed(page) : [];
    check('again: other example words after "Save anyway" ask again (another occasion)', s.reminder === 1 && !s.save && after.join() !== before.join(), `${before.map(flat).join(' / ')} -> ${after.map(flat).join(' / ')}`);
  });
};

parts.never = async () => {
  await withApp(async (page) => {
    await page.setInputFiles('input[data-start-photos]', photos.slice(0, 5));
    await page.waitForSelector('.editor.v2 .swp-two', { state: 'attached', timeout: 60000 });
    await page.waitForTimeout(1500);
    const ask = async (label) => {
      await preview(page);
      await save(page);
      const s = await state(page);
      check(`never: ${label} is not asked on Save`, !s.reminder && s.save === 1, say(s) + (s.reminder ? ' ' + (await listed(page)).join(' / ') : ''));
      await closeSave(page);
      await preview(page);
      await share(page);
      const t = await state(page);
      check(`never: ${label} is not asked on Share`, !t.reminder && t.save === 1, say(t));
      await closeSave(page);
      if (await count(page, '.pv')) await page.goBack();
      await page.waitForTimeout(700);
    };
    await ask('a post begun with photos');
    const name = () => page.evaluate(() => document.querySelector('.a-title')?.textContent ?? '');
    for (let i = 1; i <= 3; i++) {
      await page.locator('.v2-bar .v2-tool', { hasText: 'Photos' }).first().tap().catch(() => {});
      await page.waitForTimeout(500);
      if (!(await page.locator('.swp-two:visible').count())) await page.locator('.v2-bar .v2-tool', { hasText: 'Photos' }).first().tap();
      const was = await name();
      await page.locator('.swp-two:visible button').last().tap();
      await page.waitForTimeout(2500);
      await ask(`"Another design" no. ${i} (${flat(await name()).slice(0, 30) || was})`);
    }
  });
  await withApp(async (page) => {
    // Home reads the side as it starts, so it is set before a reload.
    // Creator is behind a dev flag.
    await page.evaluate(() => (localStorage.setItem('postique.homeSide', 'creator'), localStorage.setItem('postique.dev.creator', '1')));
    await page.reload();
    await page.waitForSelector('.grid .card');
    await openCard(page, 0, 'creator');
    const cls = await page.locator('.editor').getAttribute('class');
    check('never: the card opened is a Creator post', /\bcr-/.test(cls), cls);
    const top = page.locator('.v2-top .v2-preview');
    await top.tap();
    await page.waitForTimeout(1500);
    if (await count(page, '.pv')) await save(page);
    check('never: a Creator post is never asked', (await count(page, REMINDER)) === 0 && (await count(page, '.sheet')) >= 1, `${await count(page, '.sheet')} sheet(s), reminder ${await count(page, REMINDER)}`);
  });
};

/** The longest example word of any template, in the sheet as its first line. */
const longest = (page) =>
  page.evaluate(async () => {
    const { TEMPLATES } = await import('/src/templates/index.ts');
    const all = TEMPLATES.filter((t) => !t.creator).flatMap((t) => (t.fields ?? []).map((f) => String(f.value)));
    return all.sort((a, b) => b.length - a.length)[0].replace(/\s*\n\s*/g, ' ').trim();
  });
/** What a phone's larger text does: every size in the sheet times `by`. */
const enlarge = (page, by) =>
  page.evaluate((by) => {
    const all = [...document.querySelectorAll('.exw .sheet, .exw .sheet *')];
    const sizes = all.map((e) => parseFloat(getComputedStyle(e).fontSize));
    all.forEach((e, i) => ((e.style.fontSize = sizes[i] * by + 'px'), (e.style.lineHeight = e.tagName === 'BUTTON' || e.tagName === 'LI' || e.tagName === 'H2' ? '1.35' : '')));
  }, by);
const measure = (page) =>
  page.evaluate(() => {
    const sheet = document.querySelector('.exw .sheet');
    const r = sheet.getBoundingClientRect();
    const wide = [...sheet.querySelectorAll('h2, ul, li, p, button')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.left < -0.5 || b.right > innerWidth + 0.5 || e.scrollWidth > e.clientWidth + 1;
    });
    const tall = [...sheet.querySelectorAll('h2, li, p, button')].filter((e) => e.scrollHeight > e.clientHeight + 1);
    return {
      sideways: document.documentElement.scrollWidth > innerWidth || sheet.scrollWidth > sheet.clientWidth,
      wide: wide.map((e) => e.tagName),
      tall: tall.map((e) => `${e.tagName} ${e.textContent.slice(0, 20)} ${e.scrollHeight}>${e.clientHeight}`),
      inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && sheet.scrollHeight <= sheet.clientHeight + 1,
      buttons: [...sheet.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)),
    };
  });
parts.layout = async () => {
  await withApp(async (page) => {
    await design(page, DABBA, 6);
    await preview(page);
    await save(page);
    const long = await longest(page);
    for (const [label, text, by] of [
      ['as it is', null, 1],
      [`the longest example word (${long.length} letters)`, long, 1],
      ['a word of 48 letters with no space', 'Thiruvananthapuramthiruvananthapuram123456789012', 1],
      ['page text at 130%', null, 1.3],
      ['the longest example word at 130%', long, 1.3],
    ]) {
      if (await count(page, REMINDER)) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
      await save(page);
      if (text) await page.locator('.exw li').first().evaluate((e, t) => (e.textContent = t), text);
      if (by !== 1) await enlarge(page, by);
      await page.waitForTimeout(400);
      const m = await measure(page);
      check(`layout, ${label}: no sideways overflow`, !m.sideways && !m.wide.length, m.wide.join(' '));
      check(`layout, ${label}: nothing cut`, !m.tall.length && m.inside, m.tall.join(' | ') + (m.inside ? '' : ' sheet does not fit'));
      check(`layout, ${label}: buttons at least 48 px`, m.buttons.length === 2 && m.buttons.every((h) => h >= 48), m.buttons.join(', '));
    }
  });
};

parts.shots = async () => {
  const dir = new URL('./shots/example-words/', import.meta.url).pathname;
  mkdirSync(dir, { recursive: true });
  const shot = (page, n) => page.screenshot({ path: dir + n + '.jpg', type: 'jpeg', quality: 80 });
  for (const [name, n, file] of [[DABBA, 6, 'reminder-price'], [CAR, 5, 'reminder-words']]) {
    await withApp(
      async (page) => {
        await design(page, name, n);
        await preview(page);
        await page.waitForTimeout(1500);
        await save(page);
        await page.waitForTimeout(800);
        await shot(page, file);
        if (file === 'reminder-price') {
          await change(page);
          await page.waitForTimeout(1500);
          await shot(page, 'after-change-them');
        }
      },
      { w: 390, h: 844 },
    );
  }
};

const only = process.argv.slice(2);
for (const [name, fn] of Object.entries(parts)) {
  if (only.length ? !only.includes(name) : name === 'shots') continue;
  try {
    await fn();
  } catch (e) {
    check(`${name} ran`, false, String(e).split('\n').filter((l) => /waiting for|Error/.test(l)).slice(0, 2).join(' ').slice(0, 220));
  }
}
console.log(`${st.n - st.bad}/${st.n} passed (${W})`);
process.exit(st.bad ? 1 : 0);
