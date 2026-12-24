/* node --test qa/design-engine/arrange.test.mjs : placing and reading rules that need no browser. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { arrange, spotsOf } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { alike, takenAt } = await server.ssrLoadModule('/src/engine/design/read.ts');
const { cropLive } = await server.ssrLoadModule('/src/engine/crop.ts');
const { findPlace, placeOnce } = await server.ssrLoadModule('/src/engine/design/place.ts');
const { priceSlide } = await server.ssrLoadModule('/src/engine/design/price.ts');
const { compileDesign } = await server.ssrLoadModule('/src/engine/design/compile.ts');
const { DESIGNS, LIVE, WAITING } = await server.ssrLoadModule('/src/templates/designs/index.ts');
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
const some = (n) => Array.from({ length: n }, (_, i) => shot(i, { shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
test('single posts: offered for exactly the photos they hold, and not in the app before a yes', async () => {
  const { compileDesign } = await server.ssrLoadModule('/src/engine/design/compile.ts');
  const singles = WAITING.map((d) => compileDesign(d));
  assert.ok(singles.every((t) => !DESIGNS.some((d) => d.id === t.id)));
  const list = forAny([...DESIGNS, ...singles]);
  for (const [m, from] of [[1, 0], [2, 3]]) {
    const got = list.filter((t) => t.seq.max === 1 && seqFor(t, m)).map((t) => t.id);
    assert.deepEqual(got, singles.slice(from, from + 3).map((t) => t.id));
  }
  for (const t of list) if (t.seq.max === 1) for (const m of [0, 3, 4, 5, 8]) assert.equal(seqFor(t, m), null, `${t.id} for ${m}`);
});
test('a photo only ever shown as a blur still has a spot', () => {
  let tried = 0;
  const sharp = (o) => (Array.isArray(o) ? o.flatMap(sharp) : o && typeof o === 'object' ? [...(o.kind === 'photo' && !o.blur && o.same === undefined ? [o] : []), ...Object.values(o).flatMap(sharp)] : []);
  for (const live of LIVE) for (let k = 0; ; k++) {
    const d = structuredClone(live);
    const p = sharp(d.slides)[k];
    if (!p) break;
    p.blur = true;
    const t = compileDesign(d);
    const seq = defaultSeq(t.seq);
    const spots = spotsOf(t, seq);
    const slots = Math.max(...slideList(t, seq).flatMap((s) => s.slots)) + 1;
    assert.equal(Array.from(spots).filter(Boolean).length, slots, `${d.id} ${k}`);
    if (spots.some((s) => !s.share)) tried++;
    if (k > 2) continue;
    const a = arrange(t, seq, some(slots + 1));
    assert.equal(a.order.length, slots);
    assert.ok(a.order.every(Number.isInteger));
  }
  assert.ok(tried > 14, `${tried}`);
});
test('a live preview changes nothing, and is not disturbed', () => each((t, seq, spots) => {
  const plain = arrange(t, seq, some(spots.length + 1));
  const photos = some(spots.length + 1);
  // A preview that has just been told of the faces: every ease is at its start.
  const ease = () => ({ cfg: { bias: 'auto', faces: null, maybe: null, sal: null }, from: { bias: 'auto', faces: null, maybe: null, sal: null }, t0: 1000 });
  for (const p of photos) p.img.info.ease = ease();
  Object.assign(cropLive, { on: true, now: 1000 });
  const live = arrange(t, seq, photos);
  Object.assign(cropLive, { on: false, now: 0 });
  assert.deepEqual([live.order, live.was, live.left], [plain.order, plain.was, plain.left], t.id);
  for (const p of photos) assert.deepEqual(p.img.info.ease, ease());
}));
test('a photo the person dragged is judged where it is, and stays in its spot', () => {
  let seen = 0;
  each((t, seq, spots) => {
    // The face is in the top left corner; the person shows the bottom right, close up.
    const photos = spots.map((_, i) => shot(i, { faces: [{ x: 0.05, y: 0.05, w: 0.2, h: 0.2 }] }));
    photos.forEach((p, i) => { if (i % 2 === 0) p.img.pan = { z: 3, u: 0.9, v: 0.9 }; });
    const a = arrange(t, seq, photos);
    a.order.forEach((p, i) => i % 2 || assert.equal(p, i, t.id));
    const judged = slideList(t, seq).flatMap((_, i) => priceSlide(t, seq, photos.map((p) => p.img), i).faces).filter((f) => f.slot % 2 === 0);
    assert.ok(judged.every((f) => f.gone), t.id);
    seen += judged.length;
  });
  assert.ok(seen > 14);
});
test('arches of two kinds in the same place do not share an answer', () => {
  let differ = 0;
  for (let i = 0; i < 60; i++) {
    const faces = [{ x: 0.02 + (i % 10) * 0.07, y: 0.02 + Math.floor(i / 10) * 0.03, w: 0.25, h: 0.25 }];
    const g = { a: 1, b: 0, c: 0, d: 1, e: 60, f: 60, w: 200, h: 260, dw: 210, dh: 280 };
    const [round, point] = [false, true].map((p) => {
      const near = { cut: { arch: 0.5, point: p }, over: [], words: [], wide: 1080, tall: 450, lift: 0, zoom: 1 };
      const [once, plain] = [placeOnce(faces, g, near, { dx: -5, dy: -8 }), findPlace(faces, g, near, { dx: -5, dy: -8 })];
      assert.deepEqual(once.place, plain.place);
      return JSON.stringify(once.place);
    });
    if (round !== point) differ++;
  }
  assert.ok(differ > 5, `${differ}`);
});
test('a photo shown again is judged only where it is sharp, as it is drawn', () => {
  let blurred = 0;
  each((t, seq, spots) => {
    const photos = some(3);
    const imgs = spots.map((_, i) => photos[i % 3].img);
    slideList(t, seq).forEach((_, i) => {
      const now = slideNow(t, seq, imgs, i);
      const shown = now.parts.filter((p) => p.kind === 'photo');
      const sharp = shown.filter((p, k) => !p.blur && !(now.blur?.[k] && !isWhite(p)));
      blurred += shown.filter((p, k) => now.blur?.[k] && !isWhite(p)).length;
      assert.equal(priceSlide(t, seq, imgs, i).faces.length, sharp.length, `${t.id} ${i}`);
    });
  });
  assert.ok(blurred > 14, `${blurred}`);
});
