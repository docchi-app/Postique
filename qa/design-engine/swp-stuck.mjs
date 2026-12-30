#!/usr/bin/env node
/*
 * "Another design" never stuck, no stray drafts, no lost words (touch-text-fixes.md, C1 to C3).
 * Own server, under 2 minutes:  node qa/design-engine/swp-stuck.mjs [count,held,late,mix]     (ROOT=folder: another checkout's app code)
 */
import '../shell-on.mjs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, makeChecker, photos } from '../drafts-lib.mjs';
import { finderFiles } from './page.mjs';
const root = process.env.ROOT ?? fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const { st, check } = makeChecker();
const J = JSON.stringify;
/** A press must be answered within 8 s; the rest is the test's own reading of the page. */
const LIMIT = 9000;

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await finderFiles(page);
  let fontsHeld = false;
  const parked = [];
  await ctx.route('**/fonts/design/*', (r) => (fontsHeld ? parked.push(r) : r.continue()));
  await page.addInitScript(() => {
    localStorage.setItem('postique.lang', 'en');
    window.hold = {};
    window.parked = [];
    const tb = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb, ...a) { if (!window.hold.blob) tb.call(this, cb, ...a); };
    // `idb`: no write reports back until released. `slow`: every write of a photo reports back late.
    const d = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', { configurable: true, get: d.get, set(fn) {
      d.set.call(this, (e) => {
        if (window.hold.idb && this.mode === 'readwrite') return void window.parked.push(() => fn?.call(this, e));
        if (window.hold.slow && this.mode === 'readwrite' && [...this.objectStoreNames].join() === 'photos') return void setTimeout(() => fn?.call(this, e), window.hold.slow);
        fn?.call(this, e);
      });
    } });
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(u, o) { super(u, o); this.pick = String(u).includes('choose.worker'); }
      postMessage(m, l) { if (!(this.pick && window.hold.worker && m.job)) super.postMessage(m, l); }
    };
    window.said = [];
    // Only a message that newly comes up is told: one still up from the press before is not told again.
    window.up = '';
    new MutationObserver(() => { const t = [...document.querySelectorAll('body > div[role=status], .a-title.status')].map((x) => x.textContent).join('|'); if (t === window.up) return; window.up = t; if (t && window.said.at(-1) !== t) window.said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  const p = {
    page, ctx, errors,
    fonts: (held) => { fontsHeld = held; },
    /** A post of 7 photos in the test page. */
    harness: async () => {
      await page.goto(base + 'qa/design-engine/swp-draft.html');
      await page.waitForSelector('body[data-ready]', { state: 'attached' });
      await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'f'; document.body.prepend(i); });
      await page.setInputFiles('#f', photos.slice(0, 7));
      await page.evaluate(() => window.t.begin([...document.getElementById('f').files]));
      await page.waitForSelector('.editor.v2 .swp-two');
      await page.waitForTimeout(1000);
    },
    /** The person's own words in every field. */
    type: async (word) => {
      await page.evaluate((word) => { const d = window.t.draft(); window.t.set({ text: Object.fromEntries(Object.keys(d.text).map((k) => [k, word])) }); }, word);
      await page.waitForTimeout(300);
    },
    turn: async (r) => {
      await page.evaluate((r) => { const k = Object.keys(window.t.draft().text)[0]; window.t.set({ edit: { place: { a: { [k]: { x: 500, y: 500, r } } } } }); }, r);
      await page.waitForTimeout(300);
    },
    records: () => page.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).map((r) => { const j = JSON.parse(r.json); return { id: r.id, status: r.status, text: Object.values(j.text ?? {}) }; })),
    /** The design of the open post; in the app it is read from its draft, id "open". */
    tpl: () => page.evaluate(async () => {
      if (window.t) return window.t.state().tpl;
      if (window.hold.slow || window.hold.idb) return null;
      await (await import('/src/drafts/queue.ts')).saver.flush();
      return (await (await import('/src/drafts/db.ts')).getDraft('open'))?.tplId;
    }),
    /** Presses Another design and waits for the answer. */
    press: async () => {
      const chosen = page.locator('.h-panel.hz .h-thumb.on');
      if (await chosen.count()) { await chosen.first().evaluate((b) => b.click()); await page.waitForTimeout(200); }
      const before = await p.tpl();
      await page.evaluate(() => (window.said = []));
      const t0 = Date.now();
      await page.locator('.swp-two:visible .swp-b').last().evaluate((b) => b.click());
      await page.waitForTimeout(60);
      let busy = false;
      await page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: LIMIT, polling: 50 }).catch(() => (busy = true));
      const ms = Date.now() - t0;
      await page.waitForTimeout(150);
      // A message that was already up stays up: it is what the person reads.
      const told = await page.evaluate(() => window.said.join(' / '));
      const said = told || await page.evaluate(() => [...document.querySelectorAll('body > div[role=status], .a-title.status')].map((x) => x.textContent).join('|'));
      return { busy, ms, said, told, changed: before !== (await p.tpl()) };
    },
    /** The person's own change on screen: another crop for one photo. */
    crop: async () => {
      await page.locator('.h-panel.hz .h-thumb:not(.spare)').nth(1).click();
      await page.locator('.h-actions .crop-seg button:visible').nth(1).click();
      await page.waitForTimeout(400);
    },
    reopen: async () => {
      // The open draft is made the newest, so its card is the first on Home.
      await page.evaluate(async () => { const db = await import('/src/drafts/db.ts'); const r = await db.getDraft('open'); await db.putDraft({ ...r, updated: Date.now() + 2e7 }); });
      await page.reload();
      await page.locator('.dc-open, .dc').first().click();
      await page.waitForSelector('.editor.v2 .swp-two');
      await page.waitForTimeout(1200);
    },
    /** As the person sees it: the new design or a message, in time, and the button works again. */
    answered: (x) => !x.busy && (x.changed || !!x.said),
    leave: async () => { await page.locator('.v2-back').click(); await page.waitForSelector('.dc-open, .dc'); await page.waitForTimeout(700); },
  };
  return p;
}
const show = (x) => `${x.ms} ms ${x.busy ? 'STILL BUSY' : x.changed ? 'new design' : 'same design'}: ${x.said.slice(0, 90) || 'nothing said'}`;
const isNew = (x) => !x.busy && /as a new draft/.test(x.told ?? x.said);

const parts = {
  /** The owner's steps with 7 to 10 drafts on the phone: typed words, several presses, go back, come again. */
  async count() {
    // [name, drafts on the phone with the open one, how many of the others are "Saved", the open one's state]
    const rows = [['8, 2 saved', 8, 2], ['10, 3 saved', 10, 3], ['10, none saved', 10, 0], ['10, the open one and 1 other saved', 10, 1, 'saved']];
    const row = async ([name, n, saved, mine = 'draft']) => {
      const p = await open();
      await p.harness();
      await p.type('MY WORDS');
      await p.page.evaluate((mine) => window.t.seed('open', mine), mine);
      await p.page.goto(base);
      await p.reopen();
      // The other drafts; the "Saved" ones are newer than the open one, so a "Saved" open one is the oldest of them.
      await p.page.evaluate(async ([n, saved, mine]) => {
        const db = await import('/src/drafts/db.ts');
        const [r] = await db.listDrafts();
        for (let i = 1; i < n; i++) {
          const done = i <= saved;
          await db.putDraft({ ...r, id: (done ? 'saved' : 'open') + i, status: done ? 'saved' : 'draft', photoIds: [], updated: done ? Date.now() + 1e7 + i : i });
        }
      }, [n, saved, mine]);
      const unfinished = (l) => l.filter((r) => r.status !== 'saved' && /^open\d/.test(r.id)).length;
      const start = await p.records();
      const full = n - saved >= 10;
      const log = [];
      for (let i = 0; i < 5; i++) log.push({ ...(await p.press()), n: (await p.records()).length });
      const l = await p.records();
      console.log(`    ${name}: ` + log.map((x, i) => `\n      press ${i + 1}: ${show(x)} (${x.n} drafts)`).join(''));
      check(`count ${name}: every press answered`, log.every(p.answered));
      check(`count ${name}: the open draft stays`, l.some((r) => r.id === 'open'));
      check(`count ${name}: no unfinished draft removed`, unfinished(l) === unfinished(start), `${unfinished(start)} to ${unfinished(l)}`);
      if (full) {
        check(`count ${name}: full: says so truly, nothing changes`, log.every((x) => !x.changed && /drafts are full/i.test(x.said) && !/out of space/.test(x.said)) && l.length === n, log[0].said);
        return p.ctx.close();
      }
      check(`count ${name}: one new draft, then only new designs`, isNew(log[0]) && log.slice(1).every((x) => x.changed && !/space|full|did not work/.test(x.said)), log.map((x) => x.said.slice(0, 30)).join(' | '));
      check(`count ${name}: one more draft, at most 10`, l.length === Math.min(10, n + 1), `${l.length}`);
      check(`count ${name}: the words are on screen and in the first draft`, l.filter((r) => r.text.includes('MY WORDS')).length >= 2);
      // A change of the person's own is kept again, once.
      await p.crop();
      const again = await p.press();
      const kept = (await p.records()).length;
      await p.leave();
      await p.reopen();
      const back = [];
      for (let i = 0; i < 3; i++) back.push(await p.press());
      console.log(`      changed a crop: ${show(again)} (${kept} drafts)\n      went back, came again:` + back.map((x) => '\n        ' + show(x)).join(''));
      check(`count ${name}: a change is kept as a draft`, isNew(again), again.said);
      check(`count ${name}: after coming back every press works`, back.every((x) => p.answered(x) && x.changed && !/space|did not work/.test(x.said)), back.map((x) => x.said.slice(0, 30)).join(' | '));
      check(`count ${name}: no page errors`, !p.errors.length, p.errors.join(' | '));
      await p.ctx.close();
    };
    for (let i = 0; i < rows.length; i += 2) await Promise.all(rows.slice(i, i + 2).map(row));
  },
  /** One wait never ends, from the first press on: each press is answered in time and nothing piles up. */
  async held() {
    await Promise.all(['blob', 'idb', 'font', 'worker'].map(async (what) => {
      const p = await open();
      await p.harness();
      await p.type('MY WORDS');
      await p.page.waitForTimeout(1200);
      if (what === 'font') p.fonts(true);
      else await p.page.evaluate((h) => (window.hold[h] = true), what);
      const log = [];
      for (let i = 0; i < 3; i++) log.push(await p.press());
      check(`held ${what}: every press answered`, log.every(p.answered), log.map(show).join(' | '));
      // The wait ends; then the person edits. Whatever was written for a press that got no new design goes.
      if (what === 'idb') await p.page.evaluate(() => ((window.hold.idb = false), window.parked.splice(0).forEach((f) => f())));
      await p.page.waitForTimeout(1500);
      await p.type('AFTER');
      await p.page.waitForTimeout(2500);
      const n = (await p.records()).length, made = log.filter(isNew).length;
      check(`held ${what}: no stray draft`, n === made, `${n} drafts, ${made} told`);
      await p.ctx.close();
    }));
  },
  /** A copy that takes longer than the 8 s: the next press uses it; an edit or leaving removes it. */
  async late() {
    await Promise.all(['press', 'at once', 'edit', 'leave'].map(async (then) => {
      const p = await open();
      await p.harness();
      await p.type('MY WORDS');
      await p.page.evaluate(() => window.t.seed('open', 'draft'));
      await p.page.goto(base);
      await p.reopen();
      // 7 photos, 1.4 s each.
      await p.page.evaluate(() => (window.hold.slow = 1400));
      const click = async () => {
        await p.page.evaluate(() => (window.said = []));
        const t0 = Date.now();
        await p.page.locator('.swp-two:visible .swp-b').last().evaluate((b) => b.click());
        await p.page.waitForTimeout(60);
        await p.page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: LIMIT, polling: 50 }).catch(() => undefined);
        await p.page.waitForTimeout(150);
        return { ms: Date.now() - t0, said: await p.page.evaluate(() => window.said.join(' / ')) };
      };
      const first = await click();
      check(`late ${then}: the slow press says so in time`, /did not work/.test(first.said) && first.ms < LIMIT, J(first));
      if (then === 'edit') await p.crop();
      if (then === 'leave') await p.leave();
      if (then !== 'at once') await p.page.waitForTimeout(7000);
      if (then === 'press' || then === 'at once') {
        const second = await click();
        check(`late ${then}: the next press uses that copy`, /as a new draft/.test(second.said) && second.ms < (then === 'press' ? 3000 : LIMIT), J(second));
      }
      await p.page.waitForTimeout(then === 'press' ? 1500 : 6000);
      const n = (await p.records()).length, want = then === 'press' || then === 'at once' ? 2 : 1;
      check(`late ${then}: no stray draft`, n === want, `${n} drafts, not ${want}`);
      check(`late ${then}: no page errors`, !p.errors.length, p.errors.join(' | '));
      await p.ctx.close();
    }));
  },
  /** 20 presses with edits, turns, undo, app switches, double taps and edits while it works, on a phone 6 times slower. */
  async mix() {
    const p = await open();
    await p.harness();
    await (await p.ctx.newCDPSession(p.page)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const hide = (h) => p.page.evaluate((h) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    const now = () => p.page.evaluate(() => { const { line, again, ...x } = window.t.state(); return { sig: JSON.stringify([x, window.t.draft().edit ?? null]), words: [...new Set(Object.values(x.text))].filter((t) => /^WORDS/.test(t)), own: Object.values(x.text).some((t) => /^WORDS/.test(t)) || !!window.t.draft().edit }; });
    const put = [], typed = new Set();
    const plan = ['type', '', '', 'turn', '', 'undo', '', 'switch', '', 'type', 'double', '', 'during', '', 'undo', 'turn', '', 'switch', 'type', ''];
    const bad = [];
    let count = 0;
    for (const [i, act] of plan.entries()) {
      if (act === 'type') await p.type('WORDS ' + i);
      if (act === 'turn') await p.turn(10 + i);
      if (act === 'undo') { const u = p.page.locator('.v2-top button[aria-label="Undo"]'); if (await u.isEnabled()) await u.click(); await p.page.waitForTimeout(400); }
      if (act === 'switch') { await hide(true); await p.page.waitForTimeout(600); await hide(false); }
      const at = await now();
      const copies = !put.includes(at.sig) && at.own;
      if (copies) at.words.forEach((w) => typed.add(w));
      let x;
      if (act === 'double') {
        await p.page.evaluate(() => { window.said = []; const b = [...document.querySelectorAll('.swp-two')].find((y) => y.offsetWidth).lastChild; b.click(); b.click(); });
        await p.page.waitForTimeout(100);
        await p.page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: LIMIT }).catch(() => undefined);
        await p.page.waitForTimeout(200);
        x = { busy: false, changed: (await now()).sig !== at.sig, said: await p.page.evaluate(() => window.said.join(' / ')), ms: 0 };
      } else if (act === 'during') {
        await p.page.evaluate(() => { window.said = []; [...document.querySelectorAll('.swp-two')].find((y) => y.offsetWidth).lastChild.click(); setTimeout(() => window.t.set({ filter: 'mono' })); });
        await p.page.waitForTimeout(100);
        await p.page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: LIMIT }).catch(() => undefined);
        await p.page.waitForTimeout(1500);
        x = { busy: false, changed: true, said: await p.page.evaluate(() => window.said.join(' / ')), ms: 0 };
      } else x = await p.press();
      // A draft is counted by the message: an edit while it works may or may not be in time.
      if (isNew(x)) count++;
      const n = (await p.records()).length;
      if (!p.answered(x) || (act !== 'during' && (isNew(x) !== copies || !x.changed)) || n !== count) bad.push(`#${i + 1} ${act}: ${show(x)}; ${n} drafts, ${count} told, copy wanted ${copies}`);
      if (x.changed && act !== 'during') put.push((await now()).sig);
      // A post a press saved a copy of is in Drafts as it stands: no second copy is wanted of it.
      if (isNew(x)) put.push(at.sig);
    }
    check('mix: 20 presses: answered, a draft only after a change, none stray', !bad.length, bad.slice(0, 4).join(' | '));
    const kept = (await p.records()).flatMap((r) => r.text);
    const lost = [...typed].filter((w) => !kept.includes(w));
    check('mix: no typed words lost', typed.size >= 3 && !lost.length, `${typed.size} typed, lost: ${lost.join()}`);
    check('mix: no page errors', !p.errors.length, p.errors.join(' | '));
    await p.ctx.close();
  },
};
const want = process.argv[2]?.split(',') ?? Object.keys(parts);
const t0 = Date.now();
const go = (k) => parts[k]().catch((e) => check(`${k}: ran to the end`, false, String(e).slice(0, 300)));
// Times are measured, so little runs side by side; the slowed phone runs alone.
await Promise.all(want.filter((k) => k === 'count').map(go));
await Promise.all(want.filter((k) => k === 'held' || k === 'late').map(go));
if (want.includes('mix')) await go('mix');
await browser.close();
await server.close();
console.log(`${Math.round((Date.now() - t0) / 1000)} s. ` + (st.bad ? `${st.bad} failed` : 'all ok'));
process.exit(st.bad ? 1 : 0);
