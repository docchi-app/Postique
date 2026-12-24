#!/usr/bin/env node
/*
 * What Look (and the text row of Words) can set on a Creator post is what the draft opens with again. Against the dev server (it imports app modules):
 *   npx vite --port 5199 ; node qa/creator-reopen.mjs [template id,...]        (env URL)
 *  1. Every Creator template: every button of the real Look sheet is tapped (style, size, layout, frame, colour, paper, ink, motion); after each, the record
 *     in the drafts database is read back by the app's own reader and must hold the same look and layout. Then the draft is closed and opened: same frame button.
 *  2. The reader alone: every frame on every template, every text option, every layout id; an unknown frame falls back; an old record reads as before.
 */
import './shell-on.mjs';
import { chromium, makeChecker, photos } from './drafts-lib.mjs';
const URL_ = process.env.URL || 'http://localhost:5199/';
const only = process.argv[2]?.split(',');
const { st, check } = makeChecker();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const src = photos.slice(0, 4).map((p) => '/samples/full/' + p.split('/').pop());

const open = async () => {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => (localStorage.setItem('postique.dev.creator', '1'), localStorage.setItem('postique.lang', 'en'), localStorage.setItem('postique.homeSide', 'creator')));
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => check('no page error', false, String(e)));
  await page.goto(URL_);
  return page;
};
/** The stored record's look and layout, and what the app's reader makes of it. */
const record = (page) =>
  page.evaluate(async () => {
    const { decode } = await import('/src/drafts/codec.ts');
    const { listDrafts } = await import('/src/drafts/db.ts');
    const r = (await listDrafts())[0];
    const pick = (c) => JSON.stringify([c.look, c.layout ?? {}, c.type, c.perFrame, c.show, c.fmt], (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
    return { kept: pick(JSON.parse(r.json).creator), read: pick((await decode(r.json, r.v, new Map())).creator) };
  });
const openDraft = async (page) => {
  await page.goto(URL_);
  await page.locator('.dr .dc:not(.broken) .dc-open').first().click({ timeout: 20000 });
  await page.waitForSelector('.editor.v2 .v2-prev', { timeout: 20000 });
  await page.waitForTimeout(700);
  // a draft opens with the sheet it was left with
  const full = page.locator('.cr-look .lk-fr[aria-label=Frame]');
  if (!(await full.count())) {
    const tool = page.locator('.v2-tool', { hasText: /^Look$/ });
    if ((await tool.getAttribute('aria-pressed')) !== 'true') await tool.click();
    await page.locator('.a-sheet button.a-exp').last().click();
  }
  await page.locator('.cr-look .lk-fr[aria-label=Frame]').waitFor();
  await page.waitForTimeout(500);
};
const pressed = (page) => page.locator('.cr-look [aria-label=Frame] [aria-pressed=true]').innerText();

const first = await open();
const variants = (await first.evaluate(async () => (await import('/src/creator/jobs.ts')).ALL_VARIANTS)).filter((v) => !only || only.includes(v.id));

async function template(v) {
  const page = await open();
  await page.evaluate(async ([v, src]) => {
    const { createCreatorDraft } = await import('/src/creator/draft.ts');
    const ph = await Promise.all(src.slice(0, 2).map(async (u) => ({ blob: await (await fetch(u)).blob(), ow: 3000, oh: 4000 })));
    await createCreatorDraft({ job: v.job, fmt: v.fmt, photos: ph });
  }, [v, src]);
  await openDraft(page);
  const buttons = page.locator('.cr-look .lk-row button:not([disabled])');
  const lost = [];
  let n = 0;
  let last = (await record(page)).kept; // the record before the first tap
  for (let i = 0; i < (await buttons.count()); i++) {
    const b = buttons.nth(i);
    if ((await b.getAttribute('aria-pressed')) === 'true') continue;
    const label = await b.evaluate((e) => `${e.parentElement.getAttribute('aria-label')} ${e.getAttribute('aria-label') ?? e.textContent}`);
    await b.evaluate((e) => e.click());
    // written a moment after the tap: until the record differs from the one before it
    let r = await record(page);
    for (let k = 0; k < 40 && r.kept === last; k++) await page.waitForTimeout(100), (r = await record(page));
    if (r.kept === last) lost.push(label + ': not saved');
    else if (r.kept !== r.read) lost.push(`${label}: ${r.kept} read as ${r.read}`);
    last = r.kept;
    n++;
  }
  check(`${v.id}: ${n} Look buttons, each saved and read back the same`, n > 15 && !lost.length, lost.slice(0, 3).join(' | '));
  // The last frame that is not in the job's own short list, closed and opened through the app.
  const want = page.locator('.cr-look [aria-label=Frame] button').last();
  if ((await want.getAttribute('aria-pressed')) !== 'true') await want.evaluate((e) => e.click());
  await page.waitForTimeout(1500);
  const was = await pressed(page);
  await openDraft(page);
  const now = await pressed(page);
  check(`${v.id}: closed and opened, still ${was.replace(/\s+/g, ' ')}`, was === now, now);
  await page.context().close();
}
const queue = variants.slice();
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let v = queue.shift(); v; v = queue.shift()) await template(v).catch((e) => check(`${v.id} finished`, false, String(e).split('\n')[0]));
}));

const r = await first.evaluate(async (variants) => {
  const { decode } = await import('/src/drafts/codec.ts');
  const { JOBS } = await import('/src/creator/jobs.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const { docById, framesOf } = await import('/src/creator/panels/model.ts');
  const { TYPE_PAIRS } = await import('/src/creator/contract.ts');
  const { pairLayoutsFor } = await import('/src/engine/doc/pairLayouts.ts');
  const { chatLayoutsFor } = await import('/src/engine/doc/chatLayouts.ts');
  const { layoutsFor } = await import('/src/engine/doc/layouts.ts');
  const bad = [];
  let frames = 0;
  for (const v of variants) {
    const def = JOBS[v.job].defaults(NEUTRAL_KIT);
    const read = async (c) => (await decode(JSON.stringify({ tpl: v.id, raw: [], text: {}, creator: { job: v.job, fmt: v.fmt, look: def, ...c } }), 3, new Map())).creator;
    for (const frame of framesOf(docById(v.id), v.job)) (frames++, (await read({ look: { ...def, frame } })).look.frame === frame || bad.push(`${v.id} ${frame}`));
    for (const frame of ['nope', 7, undefined]) (await read({ look: { ...def, frame } })).look.frame === def.frame || bad.push(`${v.id} unknown frame ${frame}`);
    JSON.stringify((await read({})).look) === JSON.stringify(def) || bad.push(`${v.id} old look`);
    for (const pair of TYPE_PAIRS) for (const size of ['S', 'M', 'L']) for (const kase of ['normal', 'upper']) for (const align of ['start', 'centre']) {
      const type = { pair, size, case: kase, align };
      JSON.stringify((await read({ type })).type) === JSON.stringify(type) || bad.push(`${v.id} ${JSON.stringify(type)}`);
    }
    for (const n of [1, 2, 3, 4]) for (const o of [...pairLayoutsFor(n), ...chatLayoutsFor(n), ...layoutsFor(n, false), ...layoutsFor(n, true)]) (await read({ layout: { [n]: o.id } })).layout?.[n] === o.id || bad.push(`${v.id} layout ${n} ${o.id}`);
  }
  return { bad, frames };
}, variants);
check(`the reader: ${r.frames} frames on ${variants.length} templates, unknown frames, text options, layouts`, !r.bad.length, r.bad.slice(0, 5).join(' | '));
await browser.close();
console.log(`\n${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
