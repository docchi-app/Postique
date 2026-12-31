#!/usr/bin/env node
/*
 * Small faults, round 5 (docs/team/features/small-faults-5.md), with touch.
 *   URL=http://localhost:5173 [W=360|412] node qa/small-faults-5.mjs [hole] [back] [edit] [over] [month]   (dev server; default: all)
 */
import './shell-on.mjs';
import { finderFiles } from './design-engine/page.mjs';
import { launch, makeChecker, openCard, openOld, photos } from './drafts-lib.mjs';

process.env.PAGE = '0';
const URL_ = process.env.URL || 'http://localhost:5173';
const W = Number(process.env.W || 390);
const H = W === 360 ? 800 : 844;
const { st, check } = makeChecker();
const parts = {};
const J = JSON.stringify;

async function withApp(fn, init) {
  const L = await launch({ w: W, h: H, init });
  try {
    const p = L.page;
    p.setDefaultTimeout(30000);
    await finderFiles(p);
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    await p.waitForTimeout(700);
    await fn(p);
    check('no page errors', !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 300));
  } finally {
    await L.close();
  }
}
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const editorUp = async (p) => {
  // A draft comes back with its panel as it was left, so only the editor is waited for.
  await p.waitForSelector('.editor.v2', { timeout: 60000 });
  await wait(p, 1500);
};
const startWith = async (p, n) => {
  await p.locator('input[data-start-photos]').first().setInputFiles(photos.slice(0, n));
  await editorUp(p);
};
const listUp = async (p) => !!(await p.locator('.st-body.dm').count());
const homeUp = async (p) => !(await p.locator('.settings').count()) && !(await p.locator('.editor.v2').count()) && !!(await p.locator('.home:not([hidden]) .grid .card').count());
const where = async (p) => ((await p.locator('.editor.v2').count()) ? 'editor' : (await listUp(p)) ? 'drafts list' : (await p.locator('.settings').count()) ? 'settings' : (await p.locator('.tp').count()) ? 'template page' : (await homeUp(p)) ? 'Home' : '?');
const PRESS = {
  'on-screen Back': (p) => p.locator('.v2-back').tap(),
  'browser Back': (p) => p.goBack(),
  'Android Back': (p) => p.evaluate(() => window.__capApp.backButton()),
};
const press = async (p, how) => (await PRESS[how](p), await wait(p, 1200));
/** Back until the post is left: the phone's button folds an open panel first. */
const leave = async (p, how) => {
  for (let i = 0; i < 4 && (await p.locator('.editor.v2').count()); i++) await press(p, how);
};
/** A tap that does not scroll the page to what it taps. */
const click = (p, sel) => p.locator(sel).first().evaluate((e) => e.click());

// Arrange again with an empty photo spot would fill it with a photo that is already in the post.
parts.hole = async () => {
  await withApp(async (p) => {
    await startWith(p, 5);
    const again = p.locator('.swp-two:visible .swp-b').first();
    const state = async () => ({ text: await again.innerText(), off: await again.getAttribute('aria-disabled'), look: /\boff\b/.test(await again.getAttribute('class')) });
    const thumbs = p.locator('.h-panel.hz .h-thumb:not(.spare)');
    check('before: Arrange again works', (await state()).off === 'false', J(await state()));
    await thumbs.nth(1).tap();
    await wait(p, 500);
    await p.locator('.h-actions .chip.danger:visible').first().tap();
    await wait(p, 900);
    // A chosen spot hides the two buttons: it is let go.
    const on = p.locator('.h-panel.hz .h-thumb.on');
    if (await on.count()) await on.first().tap();
    await wait(p, 500);
    const s = await state();
    check('with a spot empty: Arrange again is disabled, in the look of the grey buttons', s.off === 'true' && s.look && s.text === 'Arrange again', J(s));
    const srcs = () => thumbs.evaluateAll((l) => l.map((e) => e.querySelector('canvas')?.toDataURL().slice(-80) ?? '-'));
    const before = await srcs();
    await again.tap({ force: true });
    await wait(p, 2500);
    check('a press changes nothing', J(await srcs()) === J(before));
    await p.locator('.editor.v2 button[aria-label="Undo"]').first().tap();
    await wait(p, 900);
    if (await on.count()) await on.first().tap();
    await wait(p, 500);
    check('with the photo back (Undo) it works again', (await state()).off === 'false', J(await state()));
  });
};

// Back from a post goes to where the post was opened from.
parts.back = async () => {
  await withApp(async (p) => {
    await startWith(p, 5);
    await press(p, 'on-screen Back');
    check('a new post: Back goes Home', await homeUp(p), await where(p));
    // "See all" comes with a second draft.
    await startWith(p, 4);
    await press(p, 'on-screen Back');
    for (const how of Object.keys(PRESS)) {
      // From Home's own row.
      await p.locator('.dr .dc-open').first().tap();
      await editorUp(p);
      await leave(p, how);
      check(`opened from Home, ${how}: Home`, await homeUp(p), await where(p));
      // From the list, with Home scrolled a little.
      await p.evaluate(() => window.scrollTo(0, 120));
      await wait(p, 300);
      await click(p, '.dr-h button');
      await wait(p);
      await p.locator('.dm-main').first().tap();
      await editorUp(p);
      await leave(p, how);
      check(`opened from the list, ${how}: the list`, await listUp(p), await where(p));
      await (how === 'on-screen Back' ? p.locator('.st-top button').tap() : PRESS[how](p));
      await wait(p, 900);
      const y = await p.evaluate(() => window.scrollY);
      check(`and ${how} again: Home, where it was`, (await homeUp(p)) && Math.abs(y - 120) <= 1, `${await where(p)}, scrolled ${y}`);
    }
    // After "Another design" inside the post, both ways (the same draft, and a new one beside it).
    for (const words of [false, true]) {
      await p.locator('.dr-h button').tap();
      await wait(p);
      await p.locator('.dm-main').first().tap();
      await editorUp(p);
      if (words) {
        await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).tap();
        await wait(p);
        const box = p.locator('.v2 .words textarea').first();
        await box.fill('My own words');
        await box.blur();
        await wait(p);
      }
      if (!(await p.locator('.swp-two:visible').count())) await p.locator('.v2-bar .v2-tool', { hasText: 'Photos' }).tap();
      await wait(p);
      const count = async () => p.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).length);
      const n = await count();
      await p.locator('.swp-two:visible .swp-b').last().tap();
      await p.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'));
      await wait(p, 1500);
      check(`Another design${words ? ' as a new draft' : ''}: done`, (await count()) === n + (words ? 1 : 0), `${n} then ${await count()} drafts`);
      await leave(p, 'on-screen Back');
      check(`opened from the list, Another design${words ? ' (new draft)' : ''}, Back: the list`, await listUp(p), await where(p));
      await p.locator('.st-top button').tap();
      await wait(p, 900);
      check('then Home', await homeUp(p), await where(p));
    }
    // Settings, then Drafts: one level a press.
    await p.locator('.home button[aria-label="Settings"]').first().tap();
    await wait(p);
    await p.locator('.setrow', { hasText: 'Drafts' }).first().tap();
    await wait(p);
    await p.locator('.dm-main').first().tap();
    await editorUp(p);
    const seen = [];
    await leave(p, 'browser Back');
    seen.push(await where(p));
    for (let i = 0; i < 2; i++) (await press(p, 'browser Back'), seen.push(await where(p)));
    check('Settings, Drafts, post: Back gives the list, Settings, Home', J(seen) === J(['drafts list', 'settings', 'Home']), seen.join(', '));
    await p.goForward();
    await wait(p, 900);
    check('Forward after that stays on Home', await homeUp(p), await where(p));
  });
};

/** The hook itself, with a `set` that lets an edit land just before the press's own change, as an edit not yet redrawn does. */
parts.edit = async () => {
  await withApp(async (p) => {
    await p.evaluate(() => document.body.append(Object.assign(document.createElement('input'), { type: 'file', multiple: true, id: 'sf5-pick' })));
    await p.setInputFiles('#sf5-pick', photos.slice(0, 8));
    for (const [button, words, edit] of [['other', false, 'photo'], ['other', false, 'words'], ['other', true, 'photo'], ['other', true, 'words'], ['check', false, 'photo'], ['arrange', false, 'photo']]) {
      const got = await p.evaluate(async ([button, words, edit]) => {
        const from = async (file, name) => (await (await fetch(file)).text()).match(new RegExp(`"([^"]*/deps/${name}\\.js[^"]*)"`))[1];
        const React = (await import(await from('/src/ui/useAgain.ts', 'react'))).default;
        const { createRoot } = (await import(await from('/src/main.tsx', 'react-dom_client'))).default;
        const { loadFiles } = await import('/src/engine/photo.ts');
        const { chooseDesigns } = await import('/src/engine/design/choose.ts');
        const { forAny } = await import('/src/engine/design/rank.ts');
        const { OFFERED } = await import('/src/templates/designs/index.ts');
        const { openChoice } = await import('/src/ui/fromPhotos.ts');
        const { useAgain } = await import('/src/ui/useAgain.ts');
        const db = await import('/src/drafts/db.ts');
        await db.deleteDrafts((await db.listDrafts()).map((r) => r.id));
        const opened = await loadFiles([...document.querySelector('#sf5-pick').files]);
        const first = await chooseDesigns(opened, forAny(OFFERED).filter((t) => t.id === 'd-roll-3')).first;
        let api, post, hand, failed = 0, told = 0;
        /** A waiting photo put into the first spot, or a word typed. */
        const EDITS = {
          photo: (x) => ({ ...x, raw: [x.spare[0].img, ...x.raw.slice(1)], spare: [{ img: x.raw[0], crop: 'auto' }, ...x.spare.slice(1)], held: [0], line: undefined }),
          words: (x) => ({ ...x, text: { ...x.text, [Object.keys(x.text)[0]]: 'Typed just then' } }),
        };
        let edited;
        const said = () => told++;
        function Host() {
          const [d, setD] = React.useState(() => openChoice(opened, first));
          post = d;
          const set = (fn) => { if (hand) { const h = hand; hand = null; setD((x) => (edited = h(x))); } setD(fn); };
          api = useAgain(d, set, () => (words ? { title: 'My words' } : null), { moved: said, first: said, design: said, copied: said, failed: () => failed++, full: () => {} });
          return null;
        }
        const root = createRoot(document.body.appendChild(document.createElement('div')));
        root.render(React.createElement(Host));
        await new Promise((r) => setTimeout(r, 100));
        hand = EDITS[edit];
        await api[button]();
        await new Promise((r) => setTimeout(r, 800));
        const out = { pressed: !hand, kept: post === edited, tpl: post.tpl.id, failed, told, drafts: (await db.listDrafts()).length };
        root.unmount();
        return out;
      }, [button, words, edit]);
      const name = { other: words ? 'Another design (new draft)' : 'Another design', check: 'Check again', arrange: 'Arrange again' }[button];
      check(`${name}: ${edit === 'photo' ? 'a photo placed by hand' : 'a word typed'} in that moment stays, and the press says so`, got.pressed && got.kept && got.failed === 1 && got.told === 0 && got.drafts === 0, J(got));
    }
  });
};

const silentFaces = () => {
  const Wk = window.Worker;
  window.Worker = class extends Wk {
    constructor(u, o) { super(u, o); this.face = String(u).includes('face-worker'); }
    postMessage(m, l) { if (!(this.face && window.silent && m.id)) super.postMessage(m, l); }
  };
};
/** The real editor around a post begun with photos (qa/design-engine/swp-draft.ts), the face finder silent. */
async function harness(p, n, over = 0, lang = 'en') {
  await p.goto(new globalThis.URL('qa/design-engine/swp-draft.html', URL_ + '/').href);
  await p.waitForSelector('body[data-ready]', { state: 'attached' });
  await p.evaluate(() => (document.body.prepend(Object.assign(document.createElement('input'), { type: 'file', multiple: true, id: 'f' })), (window.silent = true)));
  await p.setInputFiles('#f', photos.slice(0, n));
  await p.evaluate(([over, lang]) => window.t.begin([...document.getElementById('f').files], over, lang), [over, lang]);
  await p.waitForSelector('.editor.v2 .swp-two');
  await wait(p, 1000);
}
const post = (p) => p.evaluate(() => window.t.state());
const rest = async (p) => {
  await wait(p, 100);
  await p.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true], .swp-line [aria-busy=true]'), null, { timeout: 30000 });
  await wait(p, 300);
};
const tapAgain = async (p, i) => (await p.locator('.swp-two:visible .swp-b').nth(i).evaluate((b) => b.click()), await rest(p));
const line = async (p) => ((await p.locator('.swp-line').count()) ? p.locator('.swp-line').innerText() : '');
const asks = (p) => p.locator('.swp-line button:visible').count();
const everyPhoto = (x) => J([...x.raw, ...x.spare].filter((n) => n !== '-').sort());
/** Every row of the line's words, the button's among them, is on screen and nothing lies over it. */
const whole = (p) =>
  p.evaluate(() => {
    const l = [...document.querySelectorAll('.swp-line')].find((x) => x.offsetWidth);
    const walk = document.createTreeWalker(l, NodeFilter.SHOW_TEXT);
    const rows = [];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(n);
      rows.push(...[...range.getClientRects()].filter((r) => r.width > 1));
    }
    const bad = rows.filter((r) => r.left < 0 || r.right > innerWidth + 0.5 || ![r.left + 2, r.right - 2].every((x) => l.contains(document.elementFromPoint(x, r.top + r.height / 2))));
    return { rows: rows.length, bad: bad.length, high: l.offsetHeight };
  });

// More than 20 picked: the line says that faces were not checked as well.
parts.over = async () => {
  for (const [n, lang, first, late] of [[20, 'en', /^(Only the first 20 photos are used\.|First 20 taken, \d+ did not fit\.)/, /Faces in \d+ photos were not checked\./], [8, 'hi', /^सिर्फ़ पहली 20 फ़ोटो/, /\d+ फ़ोटो में चेहरे नहीं देखे गए।/]]) {
    await withApp(async (p) => {
      await harness(p, n, 5, lang);
      const says = async (when) => {
        const t = await line(p);
        check(`${lang}, ${when}: the first 20, and faces not checked`, first.test(t) && late.test(t) && (await asks(p)) === 1, J(t));
      };
      await says('as it opens');
      const f = await whole(p);
      check(`${lang}: the line is whole on screen`, f.rows > 0 && !f.bad, J(f));
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/over-${lang}-${W}.png` });
      await tapAgain(p, 1);
      await says('after Another design');
      await tapAgain(p, 0);
      await says('after Arrange again');
      const s = await post(p);
      await p.evaluate(() => (window.silent = false));
      for (let i = 0; i < 12 && late.test(await line(p)); i++) {
        await p.locator('.swp-line button').evaluate((b) => b.click());
        await rest(p);
        await wait(p, 1000);
      }
      const t = await line(p);
      const x = await post(p);
      check(`${lang}: after Check again the first 20 are still said, faces no more`, first.test(t) && !late.test(t) && x.line?.row === 2 && x.tpl === s.tpl && everyPhoto(x) === everyPhoto(s), J([t, x.line]));
    }, silentFaces);
  }
};

// A date of a month only, as the app filled it in, is not one of "our example words" (a full date of today is not either).
parts.month = async () => {
  /** The words the reminder lists after all but the month is made the person's own; [] when Save goes straight on. */
  const listed = async (p, card, addN) => {
    if (card === 'Album pages') await openCard(p, card);
    // Home no longer offers these two: an old draft of them opens.
    else await openOld(p, card);
    await editorUp(p);
    await p.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, addN));
    await wait(p, 1500);
    await p.locator('.v2-bar .v2-tool', { hasText: 'Words' }).tap();
    await wait(p, 900);
    const boxes = p.locator('.v2 .words [data-key]');
    const month = [];
    for (let i = 0; i < (await boxes.count()); i++) {
      const b = boxes.nth(i);
      const [key, value, field] = await b.evaluate((e) => [e.dataset.key, e.value, /^(INPUT|TEXTAREA)$/.test(e.tagName)]);
      if (!field) continue;
      if (/(^|\.)(date|month)$/.test(key)) month.push(value);
      else await b.fill('Mine ' + i);
    }
    await p.evaluate(() => document.activeElement?.blur());
    await wait(p, 900);
    await p.locator('.v2-top .v2-preview').tap();
    await p.locator('.pv-actions button.primary').tap();
    await p.locator('.exw [role=dialog], .sheet-wrap:not(.exw) .sheet').first().waitFor();
    return { month, words: await p.locator('.exw li').allTextContents() };
  };
  // A clock of our own: the middle of a month, and its first days (a recap is then about the month before).
  for (const [day, want] of [['2027-03-15', 'MARCH'], ['2027-04-02', 'MARCH']]) {
    for (const [card, n] of [['monthrecap', 6], ['Album pages', 4], ['w0-dump', 4]]) {
      await withApp(async (p) => {
        await p.clock.setFixedTime(new Date(`${day}T10:00:00+05:30`));
        await p.reload();
        await p.waitForSelector('.grid .card');
        await wait(p);
        const r = await listed(p, card, n);
        const months = r.words.filter((w) => r.month.includes(w));
        check(`${day}, ${card}: the month the app wrote (${r.month.join(', ')}) is not listed`, r.month.some((m) => new RegExp(want.slice(0, 3), 'i').test(m)) && !months.length, `listed: ${r.words.join(' · ') || 'nothing'}`);
      });
    }
  }
};

const run = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts);
for (const name of run) {
  console.log(`# ${name}`);
  try {
    await parts[name]();
  } catch (e) {
    check(`${name}: ran to its end`, false, String(e.message ?? e).split('\n').slice(0, 3).join(' ').slice(0, 300));
  }
}
console.log(`\n${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
