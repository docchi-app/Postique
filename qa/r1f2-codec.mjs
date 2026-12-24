#!/usr/bin/env node
/*
 * Creator R1 fix-2, S0 test: the contract pins + the codec (+1) + SeqSpec.perPage. Runs real modules in a real page (vite dev server, or URL=...).
 *   node qa/r1f2-codec.mjs            checks
 *   node qa/r1f2-codec.mjs --write    re-pins src/creator/contract-ids.json from the registered templates (only when a change is intended and the lead agreed)
 */
import './shell-on.mjs';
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
    // A pinned single-item key (name/price/d1-d3...) may move to item 1 (`b1.*`): the codec migrates old drafts (section 2 pins that). Any other key may never go.
    const moved = (k) => now.includes('b1.' + ({ title: 'name', sub: 'note' }[k] ?? k));
    ok(`contract-ids: ${id} keeps its ${was.length} field keys (or moves them to item 1)`, !!now && was.every((k) => now.includes(k) || moved(k)), now ? was.filter((k) => !now.includes(k) && !moved(k)).join(',') : 'template gone');
  }
  ok('contract-ids: no template added without a pin', Object.keys(live.templates).every((id) => id in pin.templates));
}

// ---- 2. the codec on real R1 drafts (every job x format, with that template's own fields filled) + edge records
const pinned = JSON.parse(fs.readFileSync(PIN, 'utf8')).templates;
const r = await page.evaluate(async (pinned) => {
  const codec = await import('/src/drafts/codec.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const { ALL_VARIANTS, JOBS } = await import('/src/creator/jobs.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const rows = [];
  for (const v of ALL_VARIANTS) {
    const tpl = TEMPLATES.find((t) => t.id === v.id);
    // an OLD draft: the keys the pin lists (what R1 stored), not the template's keys today
    const text = Object.fromEntries((pinned[v.id] ?? tpl.fields.map((f) => f.key)).map((k) => [k, 'W-' + k]));
    const look = JOBS[v.job].defaults(NEUTRAL_KIT);
    // exactly what R1 wrote: record version 2, creator = { job, fmt, look }
    const json = JSON.stringify({ tpl: v.id, raw: [], filter: 'original', strength: 70, text, accent: tpl.accents[0], watermark: false, type: { pack: 'original', effect: 'none', colour: 'auto', motion: 'original' }, crop: [], creator: { job: v.job, fmt: v.fmt, look } });
    const d = await codec.decode(json, 2, new Map());
    const { docById } = await import('/src/creator/panels/model.ts');
    rows.push({ per: docById(v.id)?.items.perPage.default, id: v.id, keys: Object.keys(text), now: tpl.fields.map((f) => f.key), text: d.text, c: d.creator, v: codec.versionOf(d), look });
  }
  // edge records
  const thrown = async (json, v) => { try { await codec.decode(json, v, new Map()); return 'no'; } catch (e) { return e instanceof codec.CantOpen ? e.message : 'other:' + e; } };
  const tpl = TEMPLATES.find((t) => t.id === 'cr-prices');
  const junk = JSON.stringify({ tpl: 'cr-prices', raw: [], text: {}, creator: { job: 'cr-prices', fmt: 'feed45', look: {}, type: { pair: 'nope', size: 'XL', case: 3, align: 'x' }, perFrame: 99, show: { a: true, b: 'x' } } });
  const dj = await codec.decode(junk, 3, new Map());
  const keep = JSON.stringify({ tpl: 'cr-prices', raw: [], text: { name: 'old', 'b1.name': 'mine' }, creator: { job: 'cr-prices', fmt: 'feed45', look: {} } });
  const dk = await codec.decode(keep, 2, new Map());
  const personal = TEMPLATES.find((t) => t.seq);
  const pj = JSON.stringify({ tpl: personal.id, raw: [], text: { name: 'x', price: '1' } });
  const dp = await codec.decode(pj, 1, new Map());
  // Offer keeps `title` as a shared field: an old Offer title stays the title and never becomes item 1's name
  const od = await codec.decode(JSON.stringify({ tpl: 'cr-offer', raw: [], text: { title: 'T', big: '15', price: '9' }, creator: { job: 'cr-offer', fmt: 'status916', look: {} } }), 2, new Map());
  // an OLD single-item draft (what R1 saved: name/price/d1-d3 + the order steps) opens with its values in item 1 and nothing lost
  const oldNew = JSON.stringify({ tpl: 'cr-newin', raw: [], text: { label: 'New in', name: 'Silk dupatta', price: '₹1,850', d1: 'Hand block print', d2: 'Chanderi', d3: 'Two colours', o1: 'DM us' }, creator: { job: 'cr-newin', fmt: 'feed45', look: {} } });
  const dn = await codec.decode(oldNew, 2, new Map());
  const oldRes = JSON.stringify({ tpl: 'cr-restock', raw: [], text: { name: 'Cookies', price: '₹480' }, creator: { job: 'cr-restock', fmt: 'feed45', look: {} } });
  const dr = await codec.decode(oldRes, 2, new Map());
  const { docById: dd } = await import('/src/creator/panels/model.ts');
  // S1: R1 Offer with 3 photos, R1 Price list with kit rows, perFrame 5 on a photo job
  const fake = (n) => ({ el: document.createElement('canvas'), w: 4, h: 4, n });
  const o3 = await codec.decode(JSON.stringify({ tpl: 'cr-offer', raw: [], text: { title: 'T' }, creator: { job: 'cr-offer', fmt: 'status916', look: {} } }), 2, new Map());
  const pl = await codec.decode(JSON.stringify({ tpl: 'cr-prices', raw: [], text: {}, creator: { job: 'cr-prices', fmt: 'status916', look: {} } }), 2, new Map());
  const p5 = await codec.decode(JSON.stringify({ tpl: 'cr-offer', raw: [], text: {}, creator: { job: 'cr-offer', fmt: 'status916', look: {}, perFrame: 5 } }), 3, new Map());
  return { s1: { offerSeq: o3.seq?.length, offerRaw: o3.raw.length, offerPer: o3.creator.perFrame, offerDefault: dd('cr-offer').items.perPage.default, plSeq: pl.seq?.length, plPer: pl.creator.perFrame, p5: p5.creator.perFrame, p5Tpl: p5.tpl.seq.perPage }, pricesPer: dd('cr-prices').items.perPage.default, offer: od.text, oldNew: dn.text, oldRes: dr.text, rows, junk: dj.creator, keep: dk.text, personal: { creator: dp.creator, text: dp.text, v: codec.versionOf(dp), tplHas: Object.keys(dp.text).includes('b1.name') }, newer: await thrown('{}', 5), designs: await Promise.all(TEMPLATES.filter((t) => t.id.startsWith('d-')).map(async (t) => { const d = await codec.decode(JSON.stringify({ tpl: t.id, raw: [], text: { [t.fields[0].key]: 'mine' } }), 1, new Map()); return { id: t.id, v: codec.versionOf(d), old: d.text[t.fields[0].key], back: (await codec.decode(codec.encode(d, () => ''), 4, new Map())).tpl.id }; })), corrupt: await thrown('{', 2), unknownTpl: await thrown(JSON.stringify({ tpl: 'zzz' }), 3), version: codec.VERSION, restockFields: tpl.fields.map((f) => f.key) };
}, pinned);
ok('S1: an R1 Offer record opens with a seq (>= min items), perFrame = the doc default, and the template agrees', r.s1.offerSeq >= 1 && r.s1.offerPer === r.s1.offerDefault);
ok('S1: perFrame 5 on a photo job opens at the doc default, the template copy carries it', r.s1.p5 === r.s1.offerDefault && r.s1.p5Tpl === r.s1.offerDefault);
ok('S1: an R1 Price list opens with a seq and per-frame = default', !!r.s1.plSeq && r.s1.plSeq >= 1 && r.s1.plPer === r.pricesPer);
ok('codec VERSION is 4', r.version === 4);
const ALIAS = { title: 'name', sub: 'note' };
for (const row of r.rows) {
  // what each OLD key must become: itself when the template still has it (a shared field), else item 1's field (name wins over title), else nothing
  const want = {};
  for (const k of ['name', 'title', 'price', 'sub', 'note', 'd1', 'd2', 'd3']) {
    if (!row.keys.includes(k)) continue;
    if (row.now.includes(k)) want[k] = 'W-' + k;
    else if (row.now.includes('b1.' + (ALIAS[k] ?? k)) && !(('b1.' + (ALIAS[k] ?? k)) in want)) want['b1.' + (ALIAS[k] ?? k)] = 'W-' + k;
  }
  for (const k of row.keys) if (!k.match(/^(name|title|price|sub|note|d1|d2|d3)$/) && row.now.includes(k)) want[k] = 'W-' + k;
  ok(`${row.id}: opens as a v2 creator draft (1 item, defaults)`, row.c && row.c.perFrame === row.per && row.c.type.pair === 'classic' && row.c.type.size === 'M' && row.c.type.align === 'start' && row.c.type.case === 'normal' && Object.keys(row.c.show).length === 0 && JSON.stringify(row.c.look) === JSON.stringify(row.look) && row.v === 3);
  ok(`${row.id}: old words -> ${JSON.stringify(want)}`, Object.entries(want).every(([k, v]) => row.text[k] === v), JSON.stringify(Object.keys(row.text).filter((k) => k.startsWith('b1.'))));
}
ok('Offer: old `title` stays the shared title, never b1.name', r.offer.title === 'T' && r.offer['b1.name'] === undefined && r.offer['b1.price'] === '9');
ok('old New in draft: name/price are item 1; label, d1-d3 and the order steps survive', r.oldNew['b1.name'] === 'Silk dupatta' && r.oldNew['b1.price'] === '₹1,850' && r.oldNew.name === 'Silk dupatta' && r.oldNew.d1 === 'Hand block print' && r.oldNew.d2 === 'Chanderi' && r.oldNew.d3 === 'Two colours' && r.oldNew.label === 'New in' && r.oldNew.o1 === 'DM us');
ok('old Restock draft: name/price are item 1', r.oldRes['b1.name'] === 'Cookies' && r.oldRes['b1.price'] === '₹480');
ok('junk creator values fall back to defaults (never CantOpen)', r.junk.type.pair === 'classic' && r.junk.type.size === 'M' && r.junk.type.case === 'normal' && r.junk.type.align === 'start' && r.junk.perFrame === r.pricesPer && r.junk.show.a === true && !('b' in r.junk.show));
ok('an existing b1.name is never overwritten by the migration', r.keep['b1.name'] === 'mine');
ok('Personal record: no creator, no b1 words, still version 1', !r.personal.creator && !r.personal.tplHas && r.personal.v === 1);
ok('a newer record (v5) is CantOpen "newer"', r.newer === 'newer');
ok(`designs (${r.designs.length}): written as v4, an old v1 draft of one opens with its words`, r.designs.length >= 6 && r.designs.every((d) => d.v === 4 && d.old === 'mine' && d.back === d.id), JSON.stringify(r.designs.filter((d) => d.v !== 4 || d.old !== 'mine' || d.back !== d.id)));
ok('corrupt JSON is CantOpen', r.corrupt === 'corrupt');
ok('unknown template is CantOpen', r.unknownTpl === 'unknown-template');

// ---- 3. SeqSpec.perPage
const s = await page.evaluate(async () => {
  const seq = await import('/src/engine/seq.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const out = [];
  for (const tpl of TEMPLATES.filter((t) => t.seq)) {
    const spec = tpl.seq;
    const was = spec.perPage;
    const n = spec.max;
    spec.perPage = 1; // the baseline: one item per page (doc templates default to more)
    const items = seq.seqOfLength(spec, n);
    const base = { pages: seq.seqPages(spec, items), range: seq.seqRange(spec), photos: seq.photoRange(tpl), list: seq.slideList(tpl, items).length, groups: seq.slidesOf(tpl, items).map((g) => g.length) };
    spec.perPage = 3;
    const three = { pages: seq.seqPages(spec, items), range: seq.seqRange(spec), photos: seq.photoRange(tpl), groups: seq.slidesOf(tpl, items).map((g) => g.map((p) => p.kind[0]).join('')) , slots: seq.slotMap(tpl, items).total };
    spec.perPage = 1;
    const again = { pages: seq.seqPages(spec, items), photos: seq.photoRange(tpl) };
    out.push({ id: tpl.id, head: spec.head.length, tail: spec.tail.length, min: spec.min, max: n, base, three, again, slotsPlain: seq.slotMap(tpl, items).total });
    if (was === undefined) delete spec.perPage; else spec.perPage = was;
  }
  return out;
});
ok('perPage: there are seq templates to test', s.length > 0, s.length + ' templates');
for (const t of s) {
  const bodies = t.max;
  ok(`${t.id}: perPage 1 = today (pages = head + bodies + tail, one body per page)`, t.base.pages === t.head + bodies + t.tail && t.base.list === t.base.pages && t.base.groups.every((g) => g === 1) && t.again.pages === t.base.pages && t.again.photos.min === t.base.photos.min && t.again.photos.max === t.base.photos.max);
  ok(`${t.id}: perPage 3 = head + ceil(${bodies}/3) + tail pages, photo slots unchanged (one per item)`, t.three.pages === t.head + Math.ceil(bodies / 3) + t.tail && t.three.groups.length === t.three.pages && t.three.range.max === t.head + Math.ceil(bodies / 3) + t.tail && t.three.range.min === t.head + Math.ceil(t.min / 3) + t.tail && t.three.photos.max === t.base.photos.max && t.three.slots === t.slotsPlain, t.three.groups.join(' '));
}

// ---- 4. keep-with-next (a price-list heading is never the last row of a frame) + S2.3 items of a new draft
const k = await page.evaluate(async () => {
  const seq = await import('/src/engine/seq.ts');
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const { newDraft } = await import('/src/ui/Editor.tsx');
  const { withItems } = await import('/src/creator/draft.ts');
  const tpl = TEMPLATES.find((t) => t.id === 'cr-prices');
  const items = seq.seqOfLength(tpl.seq, 20);
  const text = {};
  items.forEach((b, i) => ((text[b.id + '.name'] = 'N' + i), (text[b.id + '.price'] = i % 8 === 7 || i === 3 ? '' : '1'))); // rows 4, 8, 16 are headings
  const ends = (t) => seq.slidesOf(tpl, items, t).map((g) => text[g[g.length - 1].id + '.price'] === '' ? 'H' : 'r').join('');
  const lastIsHead = seq.slidesOf(tpl, items, text).filter((g, i, a) => i < a.length - 1).some((g) => text[g[g.length - 1].id + '.price'] === '');
  const offer = TEMPLATES.find((t) => t.id === 'cr-offer');
  const d = withItems(newDraft(offer), 3);
  const d1 = withItems(newDraft(offer), 0);
  const d9 = withItems(newDraft(offer), 9);
  return { plain: seq.seqPages(tpl.seq, items), kept: seq.seqPages(tpl.seq, items, text), lastIsHead, sizes: seq.slidesOf(tpl, items, text).map((g) => g.length), offer: { n: d.seq.length, raw: d.raw.length, crop: d.crop.length, n1: d1.seq.length, n9: d9.seq.length }, chunk: [seq.chunkBodies([1, 2, 3, 4], 3).map((g) => g.length), seq.chunkBodies([1, 2, 3, 4, 5], 2, (x) => x === 2).map((g) => g.join(''))] };
});
ok('keep-with-next: no frame (but the last) ends on a heading', !k.lastIsHead, k.sizes.join(','));
// S2c: with the words the frames are paged by measured height (headings weigh less, frames balanced), so the count can be lower than the per-8 count
ok('keep-with-next: without text the count is today\'s; with text it follows the height (2..3 here, no frame under 3 rows)', k.plain === 3 && k.kept >= 2 && k.kept <= 3 && Math.min(...k.sizes) >= 3, `plain ${k.plain}, kept ${k.kept}, sizes ${k.sizes}`);
ok('chunkBodies: 4 at 3 = 3,1; a heading moves on', JSON.stringify(k.chunk[0]) === '[3,1]' && JSON.stringify(k.chunk[1]) === '["1","23","45"]', JSON.stringify(k.chunk));
ok('S2.3: a photo job takes 1..3 photos as items (raw/crop follow)', k.offer.n === 3 && k.offer.raw === 3 && k.offer.crop === 3 && k.offer.n1 === 1 && k.offer.n9 === 3, JSON.stringify(k.offer));

await browser.close();
await srv.close();
if (errors.length) (console.log('page errors:', errors.slice(0, 3)), fails++);
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
