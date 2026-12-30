/* node --test qa/design-engine/pages.test.mjs : which pages of a design stay for few photos (pages.ts). */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { arrange, spotsOf } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { LOOK, pageSets, pickPages } = await server.ssrLoadModule('/src/engine/design/pages.ts');
const { forAny, rankOne, seqFor } = await server.ssrLoadModule('/src/engine/design/rank.ts');
const { compileDesign } = await server.ssrLoadModule('/src/engine/design/compile.ts');
const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
const { DESIGNS, OFFERED, LIVE } = await server.ssrLoadModule('/src/templates/designs/index.ts');
const { defaultSeq } = await server.ssrLoadModule('/src/engine/seq.ts');
const LIST = forAny(OFFERED);
/** By name, designs that left Home too: saved posts still open in them. */
const named = (id) => forAny(DESIGNS).find((t) => t.id === id);
const COUNTS = Array.from({ length: 18 }, (_, i) => i + 3);
/** The pages by their number in the design, 1 the first after the cover. */
const nums = (seq) => seq.map((b) => b.v + 1);
const shot = (k, faces = []) => ({ r: { shape: 0.75, faces, light: 'fine', colour: [0, 0, 0], vivid: 0, sharp: 500, soft: false, taken: null, grid: Array.from({ length: 64 }, (_, i) => Math.abs(Math.sin((i + 1) * (k + 1) * 1.7))) }, img: { el: {}, w: 75, h: 100, info: { ow: 750, oh: 1000, state: 'done', refine: 'done', kind: faces.length ? 'face' : 'none', faces, focus: null } } });
const fit = (t, photos) => (seq, stay) => arrange(t, seq, photos, { stay });
const FACE = ['cut', 'hid', 'join', 'word'];
const faces = (made) => made.left.reduce((n, f) => n + (FACE.includes(f.kind) ? f.slots.length : 0), 0);
/** One photo with a wide face near an edge, the others with none. */
const oneFace = (m, at, x, y) => Array.from({ length: m }, (_, i) => shot(i, i === at ? [{ x, y, w: 0.45, h: 0.35 }] : []));

test('P1: every set holds the photos, in the order of the design', () => {
  for (const t of LIST) for (const m of COUNTS) for (const seq of pageSets(t, m)) {
    const spots = spotsOf(t, seq);
    assert.ok(spots.filter((s) => s.large).length <= m && spots.length <= 2 * m && spots.length * 2 >= m, `${t.id} ${m} ${nums(seq)}`);
    assert.ok(seq.length >= t.seq.min);
    assert.deepEqual(nums(seq), [...nums(seq)].sort((a, b) => a - b));
  }
});
test('P2: a face cut on one page only: that page goes, not the last', () => {
  let other = 0;
  for (const t of LIST) for (const m of [3, 4]) for (let at = 0; at < m; at++) for (const [x, y] of [[0, 0], [0.55, 0], [0, 0.6], [0.55, 0.6]]) {
    const sets = pageSets(t, m);
    if (!sets.length) continue;
    const photos = oneFace(m, at, x, y);
    const judged = sets.slice(0, LOOK).map((seq) => fit(t, photos)(seq, true));
    const got = pickPages(t, m, fit(t, photos), true);
    assert.equal(faces(got.made), Math.min(...judged.map(faces)), `${t.id} ${m} photo ${at}`);
    if (faces(judged[0]) && !faces(got.made)) other++;
  }
  assert.ok(other > 5, `${other}`);
});
test('P3: pages that belong together are never split', () => {
  let marked = 0;
  for (const t of LIST) {
    const d = LIVE.find((o) => o.id === t.id);
    for (const m of COUNTS) for (const seq of pageSets(t, m)) for (const k of nums(seq)) for (const n of d.slides[k].needs ?? []) {
      marked++;
      assert.ok(nums(seq).includes(n), `${t.id} ${m}: ${k} without ${n}`);
    }
  }
  assert.ok(marked > 50, `${marked}`);
  const has = (id, m, want) => pageSets(named(id), m).some((s) => nums(s).join() === want);
  assert.ok(!has('d-one-long-sentence-b', 3, '1,2') && has('d-one-long-sentence-b', 4, '1,2,3'), 'no idea / which to leave out');
  assert.ok(!has('d-her-hands', 4, '1,2,3,5'), 'glad I did not, without what was nearly skipped');
  // Two pages that need each other come and go together.
  for (const m of COUNTS) for (const seq of pageSets(named('d-sea-line'), m)) assert.equal(nums(seq).includes(1), nums(seq).includes(2), `sea-line ${m} ${nums(seq)}`);
  assert.ok(has('d-sea-line', 6, '1,2,3'), 'the pair itself');
  assert.deepEqual(pageSets(named('d-window-seat-b'), 3).map((s) => nums(s).join()), ['4'], 'no dark strip: no idea why, alone');
  assert.deepEqual(pageSets(named('d-one-long-sentence-b'), 3).map((s) => nums(s).join()), ['1', '4'], 'no slide of words only');
});
test('P4: the same photos give the same pages', () => {
  for (const t of LIST) for (const m of [3, 4, 7]) {
    const photos = oneFace(m, 1, 0, 0);
    const go = () => { const g = pickPages(t, m, fit(t, photos)); return g && [nums(g.seq), g.made.order]; };
    const one = go();
    assert.deepEqual(go(), one);
    assert.deepEqual(go(), one);
  }
});
test('P5: at least as many designs as before for each number of photos, more for 3 and 4', () => {
  // Section 2 of the logic document. From 17 on it was 4, 4, 3, 3: the owner took the five lighter carousels knowing that big sets get fewer (30 Dec).
  const WAS = { 3: 4, 4: 5, 5: 8, 6: 9, 7: 9, 8: 9, 9: 9, 10: 9, 11: 7, 12: 7, 13: 6, 14: 6, 15: 6, 16: 6, 17: 3, 18: 3, 19: 1, 20: 1 };
  const now = Object.fromEntries(COUNTS.map((m) => [m, LIST.filter((t) => pageSets(t, m).length).length]));
  for (const m of COUNTS) assert.ok(now[m] >= WAS[m] + (m < 5 ? 1 : 0), `${m}: ${now[m]}, was ${WAS[m]}`);
  // The lighter copies are made for 4 photos, so 3 and 4 have two more each (they were 13 and 14).
  assert.deepEqual([now[3], now[4], now[5]], [15, 16, 16]);
});
test('P6: a photo for every spot: no page goes', () => {
  for (const t of LIST) {
    const all = defaultSeq(t.seq);
    const n = spotsOf(t, all).length;
    // A single post is only for as many photos as it shows.
    for (let m = n; m <= (t.seq.max === 1 ? n : Math.min(20, 2 * n)); m++) assert.deepEqual(pageSets(t, m), [all], `${t.id} ${m}`);
  }
});
test('P7: a set that leaves out over 2 photos more than the fullest one never wins', () => {
  // 19 spots: 10 on the cover and end, 1, 4, 1, 1 and 2 on the five pages. Tied together here as in a design with few sets.
  const t = named('d-december-kept-b');
  const tied = (...groups) => ({ ...t, design: { ...t.design, needs: Object.fromEntries(groups.flatMap((g) => g.map((i) => [i, g.filter((k) => k !== i)]))) } });
  const spots = (one, seq) => spotsOf(one, seq).length;
  const picks = (one, m, faultFrom, stay) => spots(one, pickPages(one, m, (seq) => ({ order: [], left: spots(one, seq) >= faultFrom ? [{ kind: 'cut', slots: [0] }] : [] }), stay).seq);
  // 17 photos: with a face cut in every full set, the short one (11 spots, 6 photos left out) is still not taken.
  const short = tied([1, 2, 3, 4]);
  assert.deepEqual([...new Set(pageSets(short, 17).map((q) => spots(short, q)))], [18, 19, 11]);
  for (const stay of [false, true]) assert.ok(picks(short, 17, 18, stay) >= 18, `${stay}`);
  // 18 photos: 2 more left out than by the fullest set may win, 5 may not.
  const two = tied([0, 4], [1, 2, 3]);
  assert.deepEqual(pageSets(two, 18).map((q) => spots(two, q)), [19, 16, 13]);
  for (const stay of [false, true]) {
    assert.equal(picks(two, 18, 17, stay), 16);
    assert.ok(picks(two, 18, 16, stay) >= 16);
  }
});
test('P8: a design that says from N is not offered for fewer photos', () => {
  const d = LIVE.find((o) => o.id === 'd-december-kept-b');
  for (const from of [1, 8, 20]) assert.deepEqual(validateDesign({ ...d, from }), [], `${from}`);
  for (const from of [0, 21, 8.5, '8', null]) assert.match(validateDesign({ ...d, from }).join(' '), /"from"/, `${from}`);
  const plain = compileDesign(d);
  const late = compileDesign({ ...d, from: 8 });
  assert.equal(late.design.from, 8);
  const [t, was] = forAny([late, plain]);
  assert.equal(t.design.from, 8, 'also with the plain words');
  for (let m = 1; m <= 20; m++) {
    if (m < 8) assert.equal(seqFor(t, m), null, `${m}`);
    else assert.deepEqual(pageSets(t, m).map(nums), pageSets(was, m).map(nums), `${m}`);
  }
  const photos = Array.from({ length: 7 }, (_, i) => shot(i));
  assert.ok(rankOne(was, photos));
  assert.equal(rankOne(t, photos), null);
  // The design itself, as Home opens it, has all its slides.
  assert.deepEqual(nums(defaultSeq(t.seq)), nums(defaultSeq(was.seq)));
});
test('no set at all: december for few, a single post for another number', () => {
  for (const id of ['d-december-kept', 'd-december-kept-b']) assert.deepEqual(pageSets(named(id), 5), [], id);
  assert.deepEqual(LIST.flatMap((t) => pageSets(t, 0)), []);
});
