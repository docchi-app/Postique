#!/usr/bin/env node
/*
 * Creator R1 fix-2, S0 test: the contract pins + the codec (+1) + SeqSpec.perPage. Runs real modules in a real page (vite dev server, or URL=...).
 *   node qa/r1f2-codec.mjs            checks
 *   node qa/r1f2-codec.mjs --write    re-pins src/creator/contract-ids.json from the registered templates (only when a change is intended and the lead agreed)
 */
import fs from 'node:fs';
import path from 'node:path';
import { serve, openPage, root } from './creator-lib.mjs';

const PIN = path.join(root, 'src/creator/contract-ids.json');
const write = process.argv.includes('--write');
const srv = await serve(5197);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
let fails = 0;
const ok = (name, cond, extra = '') => (console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')), cond || fails++);

// ---- 1. the pins: template ids + field keys of every Creator variant
const live = await page.evaluate(async () => {
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const { ALL_VARIANTS, JOBS } = await import('/src/creator/jobs.ts');
  const jobs = {};
  for (const j of Object.values(JOBS)) jobs[j.id] = { formats: j.formats, templates: j.templateOf };
  const templates = {};
  for (const v of ALL_VARIANTS) templates[v.id] = (TEMPLATES.find((t) => t.id === v.id)?.fields ?? []).map((f) => f.key);
  return { jobs, templates };
});
if (write) {
  fs.writeFileSync(PIN, JSON.stringify({ note: 'Pinned by qa/r1f2-codec.mjs: Creator template ids and field keys are stored in drafts. Do not edit by hand; change only with the lead (node qa/r1f2-codec.mjs --write).', ...live }, null, 2) + '\n');
  console.log('wrote', PIN);
} else {
  const pin = JSON.parse(fs.readFileSync(PIN, 'utf8'));
  ok('contract-ids: jobs (formats + template ids) unchanged', JSON.stringify(pin.jobs) === JSON.stringify(live.jobs));
  for (const id of Object.keys(pin.templates)) {
    const was = pin.templates[id];
    const now = live.templates[id];
    // A field may be ADDED (the pin lists what drafts already store); a pinned key may never go.
    ok(`contract-ids: ${id} keeps its ${was.length} field keys`, !!now && was.every((k) => now.includes(k)), now ? was.filter((k) => !now.includes(k)).join(',') : 'template gone');
  }
  ok('contract-ids: no template added without a pin', Object.keys(live.templates).every((id) => id in pin.templates));
}

// ---- 2. the codec on real R1 drafts (every job x format, with that template's own fields filled) + edge records
const r = await page.evaluate(async () => {
  const codec = await import('/src/drafts/codec.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const { ALL_VARIANTS, JOBS } = await import('/src/creator/jobs.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const rows = [];
  for (const v of ALL_VARIANTS) {
    const tpl = TEMPLATES.find((t) => t.id === v.id);
    const text = Object.fromEntries(tpl.fields.map((f) => [f.key, 'W-' + f.key]));
    const look = JOBS[v.job].defaults(NEUTRAL_KIT);
    // exactly what R1 wrote: record version 2, creator = { job, fmt, look }
    const json = JSON.stringify({ tpl: v.id, raw: [], filter: 'original', strength: 70, text, accent: tpl.accents[0], watermark: false, type: { pack: 'original', effect: 'none', colour: 'auto', motion: 'original' }, crop: [], creator: { job: v.job, fmt: v.fmt, look } });
    const d = await codec.decode(json, 2, new Map());
    rows.push({ id: v.id, keys: Object.keys(text), text: d.text, c: d.creator, v: codec.versionOf(d), look });
  }
  // edge records
  const thrown = async (json, v) => { try { await codec.decode(json, v, new Map()); return 'no'; } catch (e) { return e instanceof codec.CantOpen ? e.message : 'other:' + e; } };
  const tpl = TEMPLATES.find((t) => t.id === 'cr-restock');
  const junk = JSON.stringify({ tpl: 'cr-restock', raw: [], text: {}, creator: { job: 'cr-restock', fmt: 'feed45', look: {}, type: { pair: 'nope', size: 'XL', case: 3, align: 'x' }, perFrame: 99, show: { a: true, b: 'x' } } });
  const dj = await codec.decode(junk, 3, new Map());
  const keep = JSON.stringify({ tpl: 'cr-restock', raw: [], text: { name: 'old', 'b1.name': 'mine' }, creator: { job: 'cr-restock', fmt: 'feed45', look: {} } });
  const dk = await codec.decode(keep, 2, new Map());
  const personal = TEMPLATES.find((t) => t.seq);
  const pj = JSON.stringify({ tpl: personal.id, raw: [], text: { name: 'x', price: '1' } });
  const dp = await codec.decode(pj, 1, new Map());
  // an OLD single-item draft (what R1 saved: name/price/d1-d3 + the order steps) opens with its values in item 1 and nothing lost
  const oldNew = JSON.stringify({ tpl: 'cr-newin', raw: [], text: { label: 'New in', name: 'Silk dupatta', price: '₹1,850', d1: 'Hand block print', d2: 'Chanderi', d3: 'Two colours', o1: 'DM us' }, creator: { job: 'cr-newin', fmt: 'feed45', look: {} } });
  const dn = await codec.decode(oldNew, 2, new Map());
  const oldRes = JSON.stringify({ tpl: 'cr-restock', raw: [], text: { name: 'Cookies', price: '₹480' }, creator: { job: 'cr-restock', fmt: 'feed45', look: {} } });
  const dr = await codec.decode(oldRes, 2, new Map());
  return { oldNew: dn.text, oldRes: dr.text, rows, junk: dj.creator, keep: dk.text, personal: { creator: dp.creator, text: dp.text, v: codec.versionOf(dp), tplHas: Object.keys(dp.text).includes('b1.name') }, newer: await thrown('{}', 4), corrupt: await thrown('{', 2), unknownTpl: await thrown(JSON.stringify({ tpl: 'zzz' }), 3), version: codec.VERSION, restockFields: tpl.fields.map((f) => f.key) };
});
ok('codec VERSION is 3', r.version === 3);
const mapped = { name: 'b1.name', title: 'b1.name', price: 'b1.price', sub: 'b1.note' };
for (const row of r.rows) {
  const has = (k) => row.keys.includes(k);
  ok(`${row.id}: opens as a v2 creator draft (1 item, defaults)`, row.c && row.c.perFrame === 1 && row.c.type.pair === 'classic' && row.c.type.size === 'M' && row.c.type.align === 'start' && row.c.type.case === 'normal' && Object.keys(row.c.show).length === 0 && JSON.stringify(row.c.look) === JSON.stringify(row.look) && row.v === 3);
  const want = {};
  for (const [from, to] of Object.entries(mapped)) if (has(from) && !(to === 'b1.name' && from === 'title' && has('name'))) want[to] = want[to] ?? 'W-' + from;
  ok(`${row.id}: old words -> item 1 ${JSON.stringify(want)}`, Object.entries(want).every(([k, v]) => row.text[k] === v) && row.keys.every((k) => row.text[k] === 'W-' + k), JSON.stringify(Object.keys(row.text).filter((k) => k.startsWith('b1.'))));
}
ok('old New in draft: name/price are item 1; label, d1-d3 and the order steps survive', r.oldNew['b1.name'] === 'Silk dupatta' && r.oldNew['b1.price'] === '₹1,850' && r.oldNew.name === 'Silk dupatta' && r.oldNew.d1 === 'Hand block print' && r.oldNew.d2 === 'Chanderi' && r.oldNew.d3 === 'Two colours' && r.oldNew.label === 'New in' && r.oldNew.o1 === 'DM us');
ok('old Restock draft: name/price are item 1', r.oldRes['b1.name'] === 'Cookies' && r.oldRes['b1.price'] === '₹480');
ok('junk creator values fall back to defaults (never CantOpen)', r.junk.type.pair === 'classic' && r.junk.type.size === 'M' && r.junk.type.case === 'normal' && r.junk.type.align === 'start' && r.junk.perFrame === 1 && r.junk.show.a === true && !('b' in r.junk.show));
ok('an existing b1.name is never overwritten by the migration', r.keep['b1.name'] === 'mine');
ok('Personal record: no creator, no b1 words, still version 1', !r.personal.creator && !r.personal.tplHas && r.personal.v === 1);
ok('a newer record (v4) is CantOpen "newer"', r.newer === 'newer');
ok('corrupt JSON is CantOpen', r.corrupt === 'corrupt');
ok('unknown template is CantOpen', r.unknownTpl === 'unknown-template');

// ---- 3. SeqSpec.perPage
const s = await page.evaluate(async () => {
  const seq = await import('/src/engine/seq.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const out = [];
  for (const tpl of TEMPLATES.filter((t) => t.seq)) {
    const spec = tpl.seq;
    const n = spec.max;
    const items = seq.seqOfLength(spec, n);
    const base = { pages: seq.seqPages(spec, items), range: seq.seqRange(spec), photos: seq.photoRange(tpl), list: seq.slideList(tpl, items).length, groups: seq.slidesOf(tpl, items).map((g) => g.length) };
    spec.perPage = 3;
    const three = { pages: seq.seqPages(spec, items), range: seq.seqRange(spec), photos: seq.photoRange(tpl), groups: seq.slidesOf(tpl, items).map((g) => g.map((p) => p.kind[0]).join('')) , slots: seq.slotMap(tpl, items).total };
    delete spec.perPage;
    const again = { pages: seq.seqPages(spec, items), photos: seq.photoRange(tpl) };
    out.push({ id: tpl.id, head: spec.head.length, tail: spec.tail.length, min: spec.min, max: n, base, three, again, slotsPlain: seq.slotMap(tpl, items).total });
  }
  return out;
});
ok('perPage: there are seq templates to test', s.length > 0, s.length + ' templates');
for (const t of s) {
  const bodies = t.max;
  ok(`${t.id}: perPage undefined = today (pages = head + bodies + tail, one body per page)`, t.base.pages === t.head + bodies + t.tail && t.base.list === t.base.pages && t.base.groups.every((g) => g === 1) && t.again.pages === t.base.pages && t.again.photos.min === t.base.photos.min && t.again.photos.max === t.base.photos.max);
  ok(`${t.id}: perPage 3 = head + ceil(${bodies}/3) + tail pages, photo slots unchanged (one per item)`, t.three.pages === t.head + Math.ceil(bodies / 3) + t.tail && t.three.groups.length === t.three.pages && t.three.range.max === t.head + Math.ceil(bodies / 3) + t.tail && t.three.range.min === t.head + Math.ceil(t.min / 3) + t.tail && t.three.photos.max === t.base.photos.max && t.three.slots === t.slotsPlain, t.three.groups.join(' '));
}

await browser.close();
await srv.close();
if (errors.length) (console.log('page errors:', errors.slice(0, 3)), fails++);
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
