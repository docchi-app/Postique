/* node --test qa/design-engine/arrange.test.mjs : placing and reading rules that need no browser. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { arrange, pickOrder, spotsOf, viewOf } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { alike, lightOf, peakOf, takenAt } = await server.ssrLoadModule('/src/engine/design/read.ts');
const { cropLive } = await server.ssrLoadModule('/src/engine/crop.ts');
const { findPlace, placeOnce } = await server.ssrLoadModule('/src/engine/design/place.ts');
const { priceSlide } = await server.ssrLoadModule('/src/engine/design/price.ts');
const { compileDesign } = await server.ssrLoadModule('/src/engine/design/compile.ts');
const { DESIGNS, LIVE, OFFERED, WAITING } = await server.ssrLoadModule('/src/templates/designs/index.ts');
const { bodyEdited, defaultSeq, repeats, seqText, slideList } = await server.ssrLoadModule('/src/engine/seq.ts');
const { slideNow } = await server.ssrLoadModule('/src/engine/design/compile.ts');
const { isWhite } = await server.ssrLoadModule('/src/engine/design/parts.ts');
const { bare, forAny, rank, rankOne, rankSteps, seqFor } = await server.ssrLoadModule('/src/engine/design/rank.ts');
/** The photo spots that show a blur because their photo was large before, as slide/spot. */
const blurs = (t, seq, imgs) => slideList(t, seq).flatMap((_, i) => { const now = slideNow(t, seq, imgs, i); return now.parts.filter((p) => p.kind === 'photo').flatMap((p, k) => (now.blur?.[k] && !isWhite(p) ? [`${i}/${k}`] : [])); });
const ph = (k, o = {}) => ({ shape: 0.75, faces: [], light: 'fine', colour: [0, 0, 0], vivid: 0, sharp: 500, soft: false, taken: null, grid: Array.from({ length: 64 }, (_, i) => Math.abs(Math.sin((i + 1) * (k + 1) * 1.7))), ...o });
const soft = { sharp: 10, soft: true };
const shot = (k, o = {}) => { const r = ph(k, o); return { r, img: { el: {}, w: 100 * r.shape, h: 100, info: { ow: 1000 * r.shape, oh: 1000, state: 'done', refine: 'done', kind: r.faces.length ? 'face' : 'none', faces: r.faces, focus: null } } }; };
const size = (list, kinds) => list.filter((f) => kinds.includes(f.kind)).reduce((n, f) => n + f.slots.length, 0);
const each = (go) => { assert.equal(DESIGNS.length, 50); for (const t of DESIGNS) { const seq = defaultSeq(t.seq); go(t, seq, spotsOf(t, seq)); } };

/** The photos slide by slide, as a person sees them. */
const read = (t, seq, order) => viewOf(t, seq).map((s) => order[s]);
test('T1: nothing wrong, so slide by slide the photos are in the order picked', () => {
  let ran = 0;
  for (const t of [...DESIGNS, ...forAny(OFFERED)]) for (let m = 2; m <= 20; m++) {
    const seq = seqFor(t, m);
    if (!seq) continue;
    const photos = Array.from({ length: m }, (_, i) => shot(i, { shape: i % 2 ? 1.33 : 0.75 }));
    const own = arrange(t, seq, photos, { stay: true });
    assert.deepEqual(read(t, seq, own.order), viewOf(t, seq).map((_, v) => v % m), `${t.id} ${m}`);
    assert.deepEqual([own.moved, own.unused], [0, Array.from({ length: Math.max(0, m - own.order.length) }, (_, i) => own.order.length + i)]);
    const a = arrange(t, seq, photos);
    // With fewer photos than spots a design can show one beside itself: then a move is right.
    if (a.was.length) { assert.ok(m < own.order.length, `${t.id} ${m}`); continue; }
    ran++;
    assert.deepEqual([a.order, a.moved, a.left], [own.order, 0, []], `${t.id} ${m}`);
  }
  assert.ok(ran > 150, `${ran}`);
});
const poor = (list) => list.every((f) => f.kind === 'cover' || f.kind === 'large');
test('T2: photo 0 soft: it leaves the cover, and one or two photos move', () => each((t, seq, spots) => {
  const photos = Array.from({ length: spots.length + 3 }, (_, i) => shot(i, i ? {} : soft));
  const a = arrange(t, seq, photos);
  assert.deepEqual(a.order, arrange(t, seq, photos).order);
  assert.ok(spots.every((s, i) => s.slide || a.order[i] !== 0), t.id);
  assert.ok(a.moved > 0 && a.moved <= 2, `${t.id} ${a.moved}`);
  assert.ok(a.was.length && poor(a.was) && !a.left.length, t.id);
}));
test('rule 4: never more face faults of any kind than the own order', () => each((t, seq, spots) => {
  const photos = Array.from({ length: spots.length + 2 }, (_, i) => shot(i, { shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
  const a = arrange(t, seq, photos);
  for (const k of ['cut', 'hid', 'join', 'word']) assert.ok(size(a.left, [k]) <= size(a.was, [k]), `${t.id} ${k}`);
}));
test('rule 5: enough photos for the large spots: none is in two of them, and all are used', () => each((t, seq, spots) => {
  let large = spots.filter((s) => s.large).length;
  if (large < 2 || large >= spots.length) return;
  // Four small prints between two large photos: with five photos one of the five must show twice beside itself or large. Nobody is offered it with so few, so it is asked at the fewest it is offered for.
  if (t.id === 'd-december-kept-b') { assert.equal(seqFor(t, large), null); while (!seqFor(t, large)) large++; }
  const a = arrange(t, seq, Array.from({ length: large }, (_, i) => shot(i)));
  assert.equal(size(a.left, ['twice']), 0, t.id);
  assert.equal(new Set(a.order).size, large, t.id);
}));
test('groups: every photo stays in its group, and spots named by their words keep theirs', () => {
  each((t, seq, spots) => {
    for (const extra of [0, 4]) {
      const a = arrange(t, seq, Array.from({ length: spots.length + extra }, (_, i) => shot(i, { ...(i % 2 ? soft : {}), shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] })));
      a.order.forEach((p, i) => assert.equal(spots[viewOf(t, seq)[p]]?.group, spots[i].group, `${t.id} ${i}`));
    }
  });
  const of = (id) => { const t = DESIGNS.find((d) => d.id === id); return spotsOf(t, defaultSeq(t.seq)).map((s) => s.group); };
  for (const id of ['d-two-cities', 'd-two-cities-b']) assert.deepEqual(of(id), ['her', 'them', 'them', 'her', 'them', 'her', 'them', 'her'], 'slot order: the cover, the end, then the middle slides');
  assert.deepEqual(of('d-two-cities-c'), ['her', 'them', 'them', 'her', 'them', 'her', 'her', 'them']);
  for (const t of DESIGNS) if (!t.id.startsWith('d-two-cities')) assert.ok(!of(t.id).some(Boolean), t.id);
});
const dark = { light: 'dark' };
/** A print on a cover that has no other: a poor photo has to leave it, however small. */
const onlyCover = (spots, i) => spots[i].slide === 0 && spots.filter((s) => s.slide === 0).length === 1;
test('dark is a photo in which hardly anything is seen, not a night with its lights', () => {
  const px = (...levels) => levels.flatMap(([v, n]) => Array.from({ length: n }, () => [v, v, v, 255]).flat());
  const light = (...levels) => lightOf(Array(64).fill(0.01), peakOf(px(...levels)));
  // Nearly all black, three in a hundred pixels lamps.
  assert.equal(light([8, 990], [230, 34]), 'fine');
  assert.equal(light([95, 100], [10, 924]), 'fine');
  // All of it under a quarter of white, and one bright speck.
  assert.equal(light([12, 500], [45, 520], [255, 4]), 'dark');
  assert.equal(light([0, 1024]), 'dark');
});
test('a soft or dark photo never goes from a small print to a large one', () => {
  let ran = 0;
  each((t, seq, spots) => {
    const v = viewOf(t, seq).findIndex((s) => !spots[s].large && !onlyCover(spots, s));
    if (v < 0) return;
    for (const bad of [soft, dark]) {
      const a = arrange(t, seq, Array.from({ length: spots.length }, (_, i) => shot(i, i === v ? bad : {})));
      assert.ok(spots.every((s, i) => !s.large || a.order[i] !== v), t.id);
      ran++;
    }
  });
  assert.ok(ran >= 4, `${ran}`);
});
test('with every photo soft, one still goes from a small print to a large one that held a soft one, to put a face right', () => {
  const t = DESIGNS.find((d) => d.id === 'd-her-hands');
  const seq = defaultSeq(t.seq);
  const spots = spotsOf(t, seq);
  const view = viewOf(t, seq);
  assert.ok(!spots[view[2]].large);
  // One face, too big for the print it starts in.
  const photos = Array.from({ length: spots.length }, (_, i) => shot(i, { ...soft, ...(i === 2 ? { shape: 1.5, faces: [{ x: 0.15, y: 0.1, w: 0.7, h: 0.8 }] } : {}) }));
  const a = arrange(t, seq, photos);
  assert.ok(size(a.was, ['cut', 'hid']) > 0);
  assert.equal(size(a.left, ['cut', 'hid', 'join', 'word']), 0);
});
test('"a clearer one is shown big" only when the one that took the big spot has pixels enough for it', () => {
  const t = forAny(OFFERED).find((d) => d.id === 'd-one-long-sentence-c');
  const seq = defaultSeq(t.seq);
  const n = spotsOf(t, seq).length;
  const made = (side) => arrange(t, seq, Array.from({ length: n }, (_, i) => {
    const one = shot(i, i ? {} : soft);
    if (i) Object.assign(one.img.info, { ow: 0.75 * side, oh: side });
    return one;
  }));
  assert.deepEqual([made(4000).left, made(4000).clearer], [[], true]);
  // Sharp, but a thumbnail: it would be blown up in the save.
  assert.deepEqual([made(160).left, made(160).clearer], [[], false]);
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
    const before = blurs(t, seq, pickOrder(viewOf(t, seq), m).map((p) => photos[p].img));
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
  const list = forAny(OFFERED);
  // 19 carousels, 4 single posts for one photo, 3 for two.
  assert.equal(list.length, 26);
  const photos = Array.from({ length: 6 }, (_, i) => shot(i));
  const got = rank(list, photos);
  assert.ok(got.length && got.every((r) => r.tpl.design.about === 'any' && (r.tpl.design.isPlain || !Object.keys(seqText(r.tpl, defaultSeq(r.tpl.seq), 'en')).length)));
  for (const p of list) {
    const t = DESIGNS.find((o) => o.id === p.id);
    const seq = defaultSeq(t.seq);
    // The single posts are for any photo as they are, with no second set of words. So is a carousel with no words at all.
    if (t.design.about === 'any') { assert.ok(t.seq.max === 1 || !Object.keys(seqText(t, seq, 'en')).length, t.id); continue; }
    assert.ok(!t.design.isPlain && t.design.about !== 'any');
    for (const set of ['en', 'hinglish', 'hindi']) {
      // Its own list of slides: `slideList` remembers a list by the list itself, whichever template asked first.
      const [a, b] = [seqText(t, seq, set), seqText(p, defaultSeq(p.seq), set)];
      assert.deepEqual(Object.keys(a), Object.keys(b));
      assert.notDeepEqual(a, b);
    }
    assert.ok(!seq.some((s) => bodyEdited(p, s, seqText(p, seq, 'hindi'))), p.id);
  }
});
const some = (n) => Array.from({ length: n }, (_, i) => shot(i, { shape: i % 3 ? 0.67 : 1.5, faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
test('single posts: offered for exactly the photos they hold; one that waits for a yes is not in the app', () => {
  assert.ok(WAITING.every((d) => !DESIGNS.some((t) => t.id === d.id)));
  const list = forAny(OFFERED);
  const got = (m) => list.filter((t) => t.seq.max === 1 && seqFor(t, m)).map((t) => t.id);
  assert.deepEqual([got(1), got(2)], [['d-right-here', 'd-look-again', 'd-round-again', 'd-round-again-b'], ['d-this-and-this', 'd-open-book', 'd-both-kept']]);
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
    const own = pickOrder(viewOf(t, seq), spots.length);
    // The face is in the top left corner; the person shows the bottom right, close up.
    const photos = spots.map((_, i) => shot(i, { faces: [{ x: 0.05, y: 0.05, w: 0.2, h: 0.2 }] }));
    photos.forEach((p, i) => { if (i % 2 === 0) p.img.pan = { z: 3, u: 0.9, v: 0.9 }; });
    const a = arrange(t, seq, photos);
    a.order.forEach((p, i) => own[i] % 2 || assert.equal(p, own[i], t.id));
    const judged = slideList(t, seq).flatMap((_, i) => priceSlide(t, seq, own.map((p) => photos[p].img), i).faces).filter((f) => own[f.slot] % 2 === 0);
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
test('begin and held: the search starts from the order given, and held photos stay and show nowhere else', () => each((t, seq, spots) => {
  for (const m of [4, spots.length + 2]) {
    const photos = some(m).map((p, i) => (i % 3 ? p : { ...p, r: { ...p.r, ...soft } }));
    const view = viewOf(t, seq);
    const own = pickOrder(view, m);
    const held = [view[0], view[3]];
    const kept = held.map((s) => own[s]);
    const free = view.filter((s) => !held.includes(s));
    const others = photos.map((_, p) => p).filter((p) => !kept.includes(p));
    const begin = [...own];
    free.forEach((s, v) => (begin[s] = others[(v + 1) % others.length]));
    const from = arrange(t, seq, photos, { stay: true, begin });
    assert.deepEqual([from.order, from.moved], [begin, 0], t.id);
    const a = arrange(t, seq, photos, { begin, held });
    assert.deepEqual(a.was, from.was, t.id);
    assert.deepEqual(held.map((s) => a.order[s]), kept, t.id);
    assert.ok(free.every((s) => !kept.includes(a.order[s])), t.id);
    assert.deepEqual([...new Set([...a.order, ...a.unused])].sort((x, y) => x - y), photos.map((_, p) => p), t.id);
    assert.ok(a.unused.every((p) => !a.order.includes(p)), t.id);
  }
}));
const isSingle = (t) => t.seq.max === 1;
/** The neutral carousels: real single posts do not change these counts. */
const MANY = forAny(OFFERED).filter((t) => !isSingle(t));
test('T3: how many designs hold 1 to 20 photos, and never more than two spots a photo', () => {
  const list = MANY;
  const fits = Array.from({ length: 20 }, (_, k) => list.map((t) => [t, seqFor(t, k + 1)]).filter(([t, seq]) => seq && (assert.ok(spotsOf(t, seq).length <= 2 * (k + 1), t.id), true)).length);
  // Eight more since D-130 (the ten of the second batch without Out all day and What we ate). 3 photos: 4 while only the last pages could go; now any page may (pages.ts). 4 photos: only designs that show each once (D-119).
  // The five lighter carousels took the place of the old ones (owner, 30 Dec): fewer designs from 17 photos on, more for 3 and 4.
  // All of it and One then many, from 18 photos: two more at 18, 19 and 20.
  assert.deepEqual(fits, [0, 3, 15, 16, 16, 17, 17, 17, 15, 15, 11, 11, 7, 7, 7, 7, 3, 5, 3, 3]);
});
test('4 photos: no design shows one twice, so Two days in Udaipur and Just one photo are not offered (D-119)', () => {
  const photos = Array.from({ length: 4 }, (_, i) => shot(i));
  const { first, all } = ranked(forAny(OFFERED), photos);
  assert.equal(all.length, 16);
  // Their copies, made for 4, are.
  for (const id of ['d-two-days-udaipur-b', 'd-just-one-photo-b']) assert.ok(all.some((r) => r.tpl.id === id), id);
  for (const r of [first, ...all]) {
    assert.ok(!['d-two-days-udaipur', 'd-just-one-photo'].includes(r.tpl.id), r.tpl.id);
    assert.equal(new Set(r.made.order).size, r.made.order.length, `${r.tpl.id} ${r.made.order}`);
  }
});
/** The live single posts, as the app gets them: `single(n)` holds n photos. */
const SINGLES = forAny(OFFERED).filter(isSingle);
const single = (n, k = 0) => SINGLES.filter((t) => spotsOf(t, defaultSeq(t.seq)).length === n)[k];
const ranked = (list, photos) => { let first; const steps = rankSteps(list, photos, undefined, (r) => (first = r)); for (;;) { const s = steps.next(); if (s.done) return { first, all: s.value }; } };
test('T4: a single post for 1 and 2 photos, a carousel from 3 on', () => {
  const list = [...MANY, single(1), single(1, 1), single(2), single(2, 1)];
  const is = (r) => isSingle(r.tpl);
  assert.ok(list.every(Boolean) && SINGLES.every((t) => isSingle(t) && !('single' in t.design)));
  const fine = (m, o = () => ({})) => Array.from({ length: m }, (_, i) => shot(i, { colour: [i * 9, 40, 90], ...o(i) }));
  const [one, two, seven] = [1, 2, 7].map((m) => ranked(list, fine(m)));
  assert.ok(one.all.length === 2 && one.all.every((r) => is(r) && r.made.order.join() === '0'));
  assert.deepEqual(two.all.map(is), [true, true, false, false, false]);
  assert.ok(two.first === two.all[0] && two.all.slice(0, 2).every((r) => r.made.order.length === 2));
  assert.ok(['d-two-cities-d', 'd-window-seat-c'].includes(seven.first.tpl.id), seven.first.tpl.id);
  for (const m of [3, 4, 7, 20]) assert.ok(!ranked(list, fine(m)).all.some(is), `${m}`);
  // A soft photo or two alike: no reason to leave the singles.
  assert.ok(is(ranked(list, fine(2, (i) => (i ? {} : soft))).first));
  assert.ok(is(ranked(list, [shot(0), shot(0)]).first));
  assert.equal(ranked(list, []).all.length, 0);
});
test('T4: the live list: 1 and 2 photos open a single post first, with faces and without', () => {
  const list = forAny(OFFERED);
  for (const m of [1, 2]) for (const photos of [Array.from({ length: m }, (_, i) => shot(i, { colour: [i * 9, 40, 90] })), some(m), some(m).reverse()]) {
    const { first, all } = ranked(list, photos);
    assert.ok(isSingle(first.tpl) && first.made.order.length === m, `${m}: ${first.tpl.id}`);
    // Every single post with as many spots as photos (logic, step 6): 4 hold one photo, 3 hold two. One photo opens nothing else.
    assert.equal(all.filter((r) => isSingle(r.tpl)).length, m === 1 ? 4 : 3);
    if (m === 1) assert.equal(all.length, 4);
  }
  for (const m of [3, 4, 7, 20]) assert.ok(!ranked(list, some(m)).all.some((r) => isSingle(r.tpl)), `${m}`);
});
/** One slide of a live design with two photo spots, as a post of its own. Only for the next test: of 240 invented pairs of photos none is worse in all real single posts than in a carousel. */
const cutOut = () => LIVE.flatMap((d) => d.slides.flatMap((s, i) => {
  try {
    const t = compileDesign({ ...structuredClone(d), id: `one-${d.id}-${i}`, slides: [structuredClone(s)] });
    return spotsOf(t, defaultSeq(t.seq)).length === 2 ? [{ ...t, design: { about: 'any', paper: d.paper } }] : [];
  } catch { return []; }
})).slice(0, 2);
test('T4: a carousel opens for 2 photos only when faces are cut in every single post', () => {
  const list = [...MANY, ...cutOut()];
  const faces = (r) => size(r.made.left, ['cut', 'hid', 'join', 'word']);
  const opened = [0, 0];
  for (let k = 0; k < 40; k++) {
    const photos = [0, 1].map((i) => shot(i, { shape: [0.5, 0.67, 1.5, 2][(k + i) % 4], faces: Array.from({ length: 1 + (k % 3) }, (_, j) => ({ x: 0.02 + j * 0.36, y: ((k * 7 + i * 3) % 10) * 0.07, w: 0.22, h: 0.28 })) }));
    const { first } = ranked(list, photos);
    const made = list.map((t) => rankOne(t, photos)).filter(Boolean);
    const one = isSingle(first.tpl);
    opened[+one]++;
    if (!one) assert.ok(made.filter((r) => isSingle(r.tpl)).every((r) => faces(r) > 0), `${k}`);
    assert.ok(faces(first) <= Math.min(...made.map(faces)), `${k}`);
  }
  assert.ok(opened[0] && opened[1], `${opened}`);
});
/** The worker sets its listener once, when it is loaded. */
let ask;
for (const m of [4, 9]) test(`T5, P4: the same ${m} photos give the same answer and the same pages, in the worker too`, async () => {
  const list = forAny(OFFERED);
  const photos = some(m).map((p, i) => (i % 4 ? p : { ...p, r: { ...p.r, ...soft } }));
  const plain = ({ first, all }) => JSON.parse(JSON.stringify([bare(first), all.map(bare)]));
  const here = plain(ranked(list, photos));
  assert.deepEqual(plain(ranked(list, photos)), here);
  assert.ok(here[1].some((d) => d.was.length && d.moved > 0));
  assert.ok(here[1].every((d) => Array.isArray(d.left) && d.doubt.length === 3));
  if (m === 4) assert.ok(here[1].some((d) => d.seq.length < defaultSeq(list.find((t) => t.id === d.id).seq).length));
  const told = [];
  let end;
  const done = new Promise((r) => (end = r));
  const before = globalThis.self;
  globalThis.self = { postMessage: (m) => { told.push(structuredClone(m)); if ('list' in m || m.error) end(); } };
  try {
    await server.ssrLoadModule('/src/engine/design/choose.worker.ts');
    const ids = list.map((t) => t.id);
    ask ??= globalThis.self.onmessage;
    ask({ data: structuredClone({ job: 1, ids, plain: ids, shots: photos, few: 10 }) });
    await done;
  } finally { globalThis.self = before; }
  assert.equal(told.at(-1).error, undefined);
  assert.deepEqual([told.find((m) => 'first' in m).first, told.at(-1).list], here);
});
