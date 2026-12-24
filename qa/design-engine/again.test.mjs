/* node --test qa/design-engine/again.test.mjs : "Arrange again" (again.ts), T7 to T9 and one run through the worker's code. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { again, freeOf } = await server.ssrLoadModule('/src/engine/design/again.ts');
const { arrange, viewOf } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { faultRows, forAny, rankOne, seqFor } = await server.ssrLoadModule('/src/engine/design/rank.ts');
const { DESIGNS } = await server.ssrLoadModule('/src/templates/designs/index.ts');

const shot = (k, o = {}) => {
  const r = { shape: k % 3 ? 0.67 : 1.5, faces: [], light: 'fine', colour: [0, 0, 0], vivid: 0, sharp: 500, soft: false, taken: null, grid: Array.from({ length: 64 }, (_, i) => Math.abs(Math.sin((i + 1) * (k + 1) * 1.7))), ...o };
  return { r, img: { el: {}, w: 100 * r.shape, h: 100, info: { ow: 1000 * r.shape, oh: 1000, state: 'done', refine: 'done', kind: r.faces.length ? 'face' : 'none', faces: r.faces, focus: null } } };
};
/** Photos with a face each, in different places, one of them soft. */
const some = (m) => Array.from({ length: m }, (_, i) => shot(i, { ...(i === 3 ? { sharp: 10, soft: true } : {}), faces: [{ x: 0.1 + (i % 4) * 0.2, y: 0.1 + (i % 3) * 0.2, w: 0.2, h: 0.2 }] }));
const MANY = forAny(DESIGNS).filter((t) => !t.design.single);
const holding = (m) => MANY.flatMap((t) => { const seq = seqFor(t, m); return seq ? [[t, seq]] : []; });
const rows = (t, seq, photos, begin, held) => faultRows(arrange(t, seq, photos, { stay: true, begin, held }).was);
const order = (a, b) => a.map((v, i) => v - b[i]).find((v) => v) ?? 0;

/** Presses as the editor does, until the answer is a word. */
function round(t, seq, photos, first, held = []) {
  const shown = [first];
  for (let k = 1, now = first; ;) {
    const got = again(t, seq, photos, held, now, shown, k);
    if (typeof got === 'string') return { shown, end: got };
    assert.ok(got.k > k && got.k <= photos.length, `${t.id} k ${got.k}`);
    assert.deepEqual([...new Set([...got.order, ...got.unused])].sort((a, b) => a - b), photos.map((_, p) => p), t.id);
    assert.ok(got.unused.every((p) => !got.order.includes(p)), t.id);
    shown.push((now = got.order));
    k = got.k;
  }
}
/** The post as it opens, and a shorter one: the person took the last slide with photos away. */
function posts(m, photos) {
  return holding(m).flatMap(([t, seq]) => {
    const at = seq.findLastIndex((b) => t.seq.body[b.v].slots);
    return [seq, seq.filter((_, i) => i !== at)].map((q) => [t, q, arrange(t, q, photos).order]);
  });
}

test('T7: 7 photos, until the end: all different, none worse than the first, then the first; the second round is the same', () => {
  const photos = some(7);
  let more = 0;
  for (const [t, seq, first] of posts(7, photos)) {
    const { shown, end } = round(t, seq, photos, first);
    assert.equal(end, shown.length > 1 ? 'first' : 'none', t.id);
    assert.equal(new Set(shown.map(String)).size, shown.length, t.id);
    assert.ok(shown.every((o) => o.length === viewOf(t, seq).length), t.id);
    const limit = rows(t, seq, photos, first);
    for (const o of shown) assert.ok(order(rows(t, seq, photos, o), limit) <= 0, t.id);
    assert.deepEqual(round(t, seq, photos, first).shown, shown, t.id);
    more += shown.length - 1;
  }
  assert.ok(more > 30, `${more}`);
});
test('waiting photos come in, and the first press begins with the second photo when nothing is wrong', () => {
  const photos = Array.from({ length: 20 }, (_, i) => shot(i, { shape: 0.75 }));
  for (const [t, seq] of holding(20)) {
    const { order: first } = arrange(t, seq, photos);
    const got = again(t, seq, photos, [], first, [first], 1);
    assert.deepEqual(viewOf(t, seq).map((s) => got.order[s]), first.map((_, v) => (v + 1) % 20), t.id);
    assert.equal(got.k, 2);
    assert.deepEqual(got.unused, photos.map((_, p) => p).filter((p) => !got.order.includes(p)));
  }
});
test('T8: slots 0 and 3 held: the same after every press, their photos in no other free slot', () => {
  const photos = some(7);
  let more = 0;
  for (const [t, seq, first] of posts(7, photos)) {
    if (first.length < 5) continue;
    const held = [0, 3];
    const { shown } = round(t, seq, photos, first, held);
    for (const o of shown.slice(1)) {
      assert.deepEqual([o[0], o[3]], [first[0], first[3]], t.id);
      assert.ok(o.every((p, s) => held.includes(s) || (p !== first[0] && p !== first[3])), t.id);
    }
    more += shown.length - 1;
  }
  assert.ok(more > 10, `${more}`);
});
test('T9: all held, or all photos held: none, and the editor can tell before a press', () => {
  const photos = some(7);
  for (const [t, seq, first] of posts(7, photos)) {
    const all = viewOf(t, seq);
    assert.equal(again(t, seq, photos, all, first, [first], 1), 'none', t.id);
    assert.deepEqual(freeOf(t, seq, 7, all, first).slots, [], t.id);
    assert.deepEqual(freeOf(t, seq, 7, [], first), { slots: all, photos: [0, 1, 2, 3, 4, 5, 6] }, t.id);
    // A slot of a slide that is gone counts for nothing.
    assert.deepEqual(freeOf(t, seq, 7, [99], first), { slots: all, photos: [0, 1, 2, 3, 4, 5, 6] }, t.id);
  }
  const two = some(2);
  const [t, seq] = holding(2)[0];
  const now = arrange(t, seq, two).order;
  const held = [now.indexOf(0), now.indexOf(1)];
  assert.deepEqual(freeOf(t, seq, 2, held, now).photos, []);
  assert.equal(again(t, seq, two, held, now, [now], 1), 'none');
});
test('T9: 2 photos where the swap cuts a face: none', () => {
  let [none, other] = [0, 0];
  for (const [t, seq] of holding(2)) for (let k = 0; k < 24; k++) {
    // A face at the edge of the one, nothing in the other.
    const two = [shot(0, { shape: [0.5, 0.67, 1.5, 2][k % 4] }), shot(1, { shape: [2, 0.6, 1][k % 3], faces: [{ x: (k % 5) * 0.18, y: (k % 7) * 0.1, w: 0.25, h: 0.3 }] })];
    const first = arrange(t, seq, two).order;
    const swap = arrange(t, seq, two, { begin: first.map((p) => 1 - p) });
    const worse = order(faultRows(swap.left), rows(t, seq, two, first)) > 0;
    const got = again(t, seq, two, [], first, [first], 1);
    if (worse) { none++; assert.equal(got, 'none', `${t.id} ${k}`); } else if (typeof got !== 'string') other++;
  }
  assert.ok(none && other, `${none} ${other}`);
});
test("the worker's code gives the same answers, and stops when told", async () => {
  const photos = some(7);
  const told = [];
  let heard = () => {};
  const before = globalThis.self;
  globalThis.self = { postMessage: (m) => { told.push(structuredClone(m)); heard(m); } };
  try {
    await server.ssrLoadModule('/src/engine/design/choose.worker.ts');
    let job = 0;
    const ask = (t, rest) => new Promise((r) => {
      job++;
      heard = (m) => { if (m.job === job && !('step' in m)) r(m); };
      globalThis.self.onmessage({ data: structuredClone({ job, ids: [t.id], plain: [t.id], shots: photos, ...rest }) });
    });
    for (const [t, seq] of holding(7)) {
      const first = rankOne(t, photos).made.order;
      const { shown } = round(t, seq, photos, first);
      const at = { seq, held: [], now: first, shown: [first], k: 1 };
      assert.deepEqual((await ask(t, at)).again, again(t, seq, photos, [], first, [first], 1), t.id);
      const last = { ...at, now: shown.at(-1), shown };
      const from = told.length;
      assert.equal((await ask(t, last)).again, shown.length > 1 ? 'first' : 'none', t.id);
      assert.equal(told.slice(from).filter((m) => m.step).length, 6, 'a sign of life after every attempt');
    }
    const [t, seq] = holding(7)[0];
    const first = rankOne(t, photos).made.order;
    const { shown } = round(t, seq, photos, first);
    const from = told.length;
    void ask(t, { seq, held: [], now: first, shown, k: 1 });
    globalThis.self.onmessage({ data: { stop: job } });
    await new Promise((r) => setTimeout(r, 100));
    assert.deepEqual(told.slice(from), [{ job, step: true }]);
    assert.ok((await ask({ id: 'not-there' }, { seq, held: [], now: first, shown, k: 1 })).error);
  } finally { globalThis.self = before; }
});
