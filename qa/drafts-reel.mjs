#!/usr/bin/env node
/*
 * Music R1 W2 AC9: the draft's `reel` field (src/drafts/codec.ts, src/ui/draftEdits.ts), checked in a page of the branch build and, for forward
 * compatibility, in a page of the MAIN build (build A), which must open a record written with `reel`.
 *   - round trip with { long, glitch };
 *   - a record without `reel` -> Short / Auto;
 *   - reel.v 2, tr 'bogus', len 'huge', a non-object -> defaults, never CantOpen;
 *   - a template without `beat` writes no `reel` and ignores one it finds;
 *   - the stored format stays VERSION 1;
 *   - sameEdits sees a length or a transition change (autosave then fires), and equal reels are equal;
 *   - a second build's codec (URL_A) opens a record written by this one, never CantOpen. Reel has been on main since W2/W3, so by default
 *     URL_A is this same build and the record must KEEP its `reel` on the next save. To test a build from before reel (it drops `reel`),
 *     serve an old commit and run with PRE_REEL=1.
 *
 *   URL=http://localhost:5173 node qa/drafts-reel.mjs     (URL_A unset: the same build, a round trip only; it prints a note)
 *   Gate run (qa.md): serve the PREVIOUS main commit (git worktree of main's parent commit, `npx vite --port 5198`) and pass it as URL_A, so a record this
 *   build wrote is opened by the build that is live today:  URL_A=http://localhost:5198 node qa/drafts-reel.mjs
 *   URL=http://localhost:5173 URL_A=http://localhost:5198 PRE_REEL=1 node qa/drafts-reel.mjs      (URL_A = a pre-reel commit served by `vite --port 5198`)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const urlA = process.env.URL_A || url;
const preReel = process.env.PRE_REEL === '1';
if (preReel && new URL(urlA).origin === new URL(url).origin) {
  console.error('PRE_REEL=1 needs URL_A: serve a pre-reel commit on another port and pass its URL');
  process.exit(1);
}
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) bad++;
};
const errors = [];
async function open(base) {
  const pg = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  pg.on('pageerror', (e) => errors.push(base + ' ' + String(e)));
  await pg.goto(base + '/qa/harness.html');
  await pg.waitForFunction(() => window.qa);
  return pg;
}
const page = await open(url);

// Everything below runs in the page, through the app's own modules.
const result = await page.evaluate(async () => {
  const codec = await import('/src/drafts/codec.ts');
  const { newDraft } = await import('/src/ui/Editor.tsx');
  const { sameEdits } = await import('/src/ui/draftEdits.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const tpl = (id) => TEMPLATES.find((t) => t.id === id);
  const idOf = () => 'x';
  const out = {};
  const dec = async (json) => {
    try {
      const d = await codec.decode(json, 1, new Map());
      return { reel: d.reel ?? null, tpl: d.tpl.id };
    } catch (e) {
      return { error: e.constructor.name + ':' + e.message };
    }
  };
  out.version = codec.VERSION;
  const fc = newDraft(tpl('flashcut'));
  out.newReel = fc.reel;
  const w = { ...fc, reel: { len: 'long', tr: 'glitch' } };
  const json = codec.encode(w, idOf);
  out.json = json;
  out.stored = JSON.parse(json).reel;
  out.round = await dec(json);
  const base = JSON.parse(json);
  const variant = (patch) => JSON.stringify({ ...base, ...patch });
  out.noReel = await dec(JSON.stringify({ ...base, reel: undefined }));
  out.v2 = await dec(variant({ reel: { v: 2, len: 'long', tr: 'glitch' } }));
  out.bogusTr = await dec(variant({ reel: { v: 1, len: 'long', tr: 'bogus' } }));
  out.bogusLen = await dec(variant({ reel: { v: 1, len: 'huge', tr: 'zoom' } }));
  out.notObject = await dec(variant({ reel: 'long' }));
  out.nullReel = await dec(variant({ reel: null }));
  out.noV = await dec(variant({ reel: { len: 'long', tr: 'whip' } }));
  // A template without a beat plan.
  const bento = newDraft(tpl('bento'));
  out.bentoNew = bento.reel ?? null;
  out.bentoJson = JSON.parse(codec.encode({ ...bento, reel: { len: 'long', tr: 'glitch' } }, idOf)).reel ?? null;
  const bj = JSON.parse(codec.encode(bento, idOf));
  out.bentoDecoded = await dec(JSON.stringify({ ...bj, reel: { v: 1, len: 'long', tr: 'glitch' } }));
  // sameEdits.
  const a = { ...fc, reel: { len: 'short', tr: 'auto' } };
  out.same = sameEdits(a, { ...a, reel: { len: 'short', tr: 'auto' } });
  out.lenEdit = sameEdits(a, { ...a, reel: { len: 'long', tr: 'auto' } });
  out.trEdit = sameEdits(a, { ...a, reel: { len: 'short', tr: 'glitch' } });
  // Every beat template and every transition survives a round trip.
  out.all = [];
  for (const t of TEMPLATES.filter((x) => x.beat)) {
    for (const len of ['short', 'long'])
      for (const tr of ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade']) {
        const d = await dec(codec.encode({ ...newDraft(t), reel: { len, tr } }, idOf));
        if (d.reel?.len !== len || d.reel?.tr !== tr) out.all.push(`${t.id} ${len} ${tr} -> ${JSON.stringify(d)}`);
      }
  }
  out.beatIds = TEMPLATES.filter((x) => x.beat).map((x) => x.id);
  return out;
});

check('the stored format is still VERSION 1', result.version === 1, String(result.version));
check('a new flashcut draft starts on Short / Auto', result.newReel?.len === 'short' && result.newReel?.tr === 'auto', JSON.stringify(result.newReel));
check('stored as reel: { v: 1, len, tr }', JSON.stringify(result.stored) === JSON.stringify({ v: 1, len: 'long', tr: 'glitch' }), JSON.stringify(result.stored));
check('round trip { long, glitch }', result.round.reel?.len === 'long' && result.round.reel?.tr === 'glitch', JSON.stringify(result.round));
check('an old record without reel opens on Short / Auto', result.noReel.reel?.len === 'short' && result.noReel.reel?.tr === 'auto', JSON.stringify(result.noReel));
for (const k of ['v2', 'bogusTr', 'bogusLen', 'notObject', 'nullReel', 'noV']) check(`${k}: opens on Short / Auto, no CantOpen`, !result[k].error && result[k].reel?.len === 'short' && result[k].reel?.tr === 'auto', JSON.stringify(result[k]));
check('a template without a beat plan has no reel, writes none and ignores one it finds', result.bentoNew === null && result.bentoJson === null && result.bentoDecoded.reel === null && !result.bentoDecoded.error, JSON.stringify([result.bentoNew, result.bentoJson, result.bentoDecoded]));
check('equal reels are the same edit', result.same === true);
check('a length change is an edit (autosave fires)', result.lenEdit === false);
check('a transition change is an edit (autosave fires)', result.trEdit === false);
check(`every beat template (${result.beatIds.join(', ')}) x length x transition round-trips`, result.all.length === 0, result.all.slice(0, 3).join(' | '));

// Compatibility: the other build's codec opens a record this build wrote. A reel-aware build keeps `reel` on its next save; a pre-reel build ignores and drops it.
if (urlA === url && !preReel) console.log('note: URL_A is this same build, so this is a round trip; serve an older commit and set URL_A + PRE_REEL=1 for the cross-build check');
let pageA = null;
try {
  pageA = await open(urlA);
} catch (e) {
  check(`the other build is served at ${urlA} (URL_A)`, false, String(e).slice(0, 120));
}
if (pageA) {
  const main = await pageA.evaluate(async (json) => {
    const codec = await import('/src/drafts/codec.ts');
    try {
      const d = await codec.decode(json, 1, new Map());
      const again = JSON.parse(codec.encode(d, () => 'x'));
      return { ok: true, tpl: d.tpl.id, hasReelAfter: 'reel' in again, version: codec.VERSION };
    } catch (e) {
      return { ok: false, error: e.constructor.name + ':' + e.message };
    }
  }, result.json);
  check('the other build\'s codec opens a record written with reel (no CantOpen)', main.ok && main.tpl === 'flashcut', JSON.stringify(main));
  check(
    preReel ? 'a pre-reel build drops reel on its next save (Short / Auto then), still VERSION 1' : 'a reel-aware build (main) keeps reel on its next save, still VERSION 1',
    main.ok && main.hasReelAfter === !preReel && main.version === 1,
    JSON.stringify(main),
  );
}
check('0 page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
await browser.close();
console.log(bad ? `${bad} FAILED` : 'drafts-reel ok');
process.exit(bad ? 1 : 0);
