/* node --test qa/design-engine/arrange.test.mjs : placing and reading rules that need no browser. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { arrange, spotsOf } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { alike, takenAt } = await server.ssrLoadModule('/src/engine/design/read.ts');
const { DESIGNS } = await server.ssrLoadModule('/src/templates/designs/index.ts');
const { bodyEdited, defaultSeq, repeats, seqText, slideList } = await server.ssrLoadModule('/src/engine/seq.ts');
const { slideNow } = await server.ssrLoadModule('/src/engine/design/compile.ts');
const { isWhite } = await server.ssrLoadModule('/src/engine/design/parts.ts');
const { forAny, rank, seqFor } = await server.ssrLoadModule('/src/engine/design/rank.ts');
/** The photo spots that show a blur because their photo was large before, as slide/spot. */
const blurs = (t, seq, imgs) => slideList(t, seq).flatMap((_, i) => { const now = slideNow(t, seq, imgs, i); return now.parts.filter((p) => p.kind === 'photo').flatMap((p, k) => (now.blur?.[k] && !isWhite(p) ? [`${i}/${k}`] : [])); });
const ph = (k, o = {}) => ({ shape: 0.75, faces: [], light: 'fine', colour: [0, 0, 0], vivid: 0, sharp: 500, soft: false, taken: null, grid: Array.from({ length: 64 }, (_, i) => Math.abs(Math.sin((i + 1) * (k + 1) * 1.7))), ...o });
const soft = { sharp: 10, soft: true };
const shot = (k, o = {}) => { const r = ph(k, o); return { r, img: { el: {}, w: 100 * r.shape, h: 100, info: { ow: 1000 * r.shape, oh: 1000, state: 'done', refine: 'done', kind: r.faces.length ? 'face' : 'none', faces: r.faces, focus: null } } }; };
const size = (list, kinds) => list.filter((f) => kinds.includes(f.kind)).reduce((n, f) => n + f.slots.length, 0);
const each = (go) => { assert.equal(DESIGNS.length, 14); for (const t of DESIGNS) { const seq = defaultSeq(t.seq); go(t, seq, spotsOf(t, seq)); } };

test('rule 1: nothing wrong, so the order is the person\'s own', () => each((t, seq, spots) => {
  const a = arrange(t, seq, Array.from({ length: spots.length + 3 }, (_, i) => shot(i, { shape: i % 2 ? 1.33 : 0.75 })));
  assert.deepEqual(a.order, spots.map((_, i) => i), t.id);
  assert.deepEqual(a.left, [], t.id);
}));
test('rule 2: one soft photo on the cover: it leaves, and one or two spots change', () => each((t, seq, spots) => {
  const at = spots.findIndex((s) => s.slide === 0);
  const photos = Array.from({ length: spots.length + 3 }, (_, i) => shot(i, i === at ? soft : {}));
  const a = arrange(t, seq, photos);
  assert.deepEqual(a.order, arrange(t, seq, photos).order);
  assert.notEqual(a.order[at], at, t.id);
  assert.ok(a.order.filter((p, i) => p !== i).length <= 2, t.id);
}));
test('rule 4: never more face faults of any kind than the own order', () => each((t, seq, spots) => {
  const photos = Array.from({ length: spots.length + 2 }, (_, i) => shot(i, { shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
  const a = arrange(t, seq, photos);
  for (const k of ['cut', 'hid', 'join', 'word']) assert.ok(size(a.left, [k]) <= size(a.was, [k]), `${t.id} ${k}`);
}));
test('rule 5: enough photos for the large spots: none is in two of them, and all are used', () => each((t, seq, spots) => {
  const large = spots.filter((s) => s.large).length;
  if (large < 2 || large >= spots.length) return;
  const a = arrange(t, seq, Array.from({ length: large }, (_, i) => shot(i)));
  assert.equal(size(a.left, ['twice']), 0, t.id);
  assert.equal(new Set(a.order).size, large, t.id);
}));
test('groups: every photo stays in its group, and spots named by their words keep theirs', () => {
  each((t, seq, spots) => {
    for (const extra of [0, 4]) {
      const a = arrange(t, seq, Array.from({ length: spots.length + extra }, (_, i) => shot(i, { ...(i % 2 ? soft : {}), shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] })));
      a.order.forEach((p, i) => assert.equal(p < spots.length ? spots[p].group : undefined, spots[i].group, `${t.id} ${i}`));
    }
  });
  const of = (id) => { const t = DESIGNS.find((d) => d.id === id); return spotsOf(t, defaultSeq(t.seq)).map((s) => s.group); };
  assert.deepEqual(of('d-two-cities'), ['her', 'them', 'them', 'her', 'them', 'her', 'them', 'her'], 'slot order: the cover, the end, then the middle slides');
  for (const t of DESIGNS) if (t.id !== 'd-two-cities') assert.ok(!of(t.id).some(Boolean), t.id);
});
test('look-alikes', () => assert.ok(alike(ph(1), ph(1)) && !alike(ph(1), ph(2))));
test('no date in a file that has none', () => assert.equal(takenAt(new Uint8Array([255, 216, 255, 225, 0, 3]).buffer), null));
test('a repeat on a card is not a blur; one on the slide\'s own ground still is', () => {
  const spots = (id) => { const t = DESIGNS.find((d) => d.id === id); const seq = defaultSeq(t.seq); return blurs(t, seq, spotsOf(t, seq).map(() => shot(0).img).fill(shot(0).img)); };
  assert.ok(!spots('d-two-days-udaipur').some((b) => b.startsWith('4/')), 'the chai print');
  assert.ok(spots('d-sea-line').some((b) => b.startsWith('7/')), 'a photo on a sheet as big as the slide');
});
test('few photos: no move makes a blur, or puts a photo large beside itself more often', () => each((t, seq, spots) => {
  for (const m of [2, 3, 4, 5, 6, 8]) {
    const photos = Array.from({ length: m }, (_, i) => shot(i, { shape: i % 2 ? 1.33 : 0.75, ...(i ? {} : soft) }));
    const a = arrange(t, seq, photos);
    const before = blurs(t, seq, spots.map((_, i) => photos[i % m].img));
    assert.deepEqual(blurs(t, seq, a.imgs).filter((b) => !before.includes(b)), [], `${t.id} ${m}`);
    assert.ok(size(a.left, ['next']) <= size(a.was, ['next']), `${t.id} ${m}`);
  }
}));
test('rank: designs that hold the photos, fewest faults first, the same each time', () => {
  for (const m of [1, 3, 5, 10, 20]) {
    const photos = Array.from({ length: m }, (_, i) => shot(i, { shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
    const all = rank(DESIGNS, photos);
    assert.deepEqual(rank(DESIGNS, photos).map((r) => [r.tpl.id, r.made.order]), all.map((r) => [r.tpl.id, r.made.order]));
    for (const { tpl, seq, made } of all) {
      const spots = spotsOf(tpl, seq);
      assert.ok(spots.filter((s) => s.large).length <= m && spots.length * 2 >= m, `${tpl.id} ${m}`);
      assert.equal(made.order.length, spots.length);
    }
    assert.equal(all.length, DESIGNS.filter((t) => seqFor(t, m)).length);
    const face = all.map((r) => size(r.made.left, ['cut', 'hid', 'join', 'word']));
    assert.deepEqual(face, [...face].sort((a, b) => a - b), `${m}`);
  }
});
test('rank: from photos, only designs marked for any photo', () => {
  assert.deepEqual(forAny([{ id: 'a', design: { about: 'any' } }, { id: 'b', design: { about: 'trip' } }, { id: 'c' }]).map((t) => t.id), ['a']);
  const list = forAny(DESIGNS);
  assert.equal(list.length, 9);
  const photos = Array.from({ length: 6 }, (_, i) => shot(i));
  const got = rank(list, photos);
  assert.ok(got.length && got.every((r) => r.tpl.design.about === 'any' && r.tpl.design.isPlain));
  for (const p of list) {
    const t = DESIGNS.find((o) => o.id === p.id);
    const seq = defaultSeq(t.seq);
    assert.ok(!t.design.isPlain && t.design.about !== 'any');
    for (const set of ['en', 'hinglish', 'hindi']) {
      const [a, b] = [seqText(t, seq, set), seqText(p, seq, set)];
      assert.deepEqual(Object.keys(a), Object.keys(b));
      assert.notDeepEqual(a, b);
    }
    assert.ok(!seq.some((s) => bodyEdited(p, s, seqText(p, seq, 'hindi'))), p.id);
  }
});
