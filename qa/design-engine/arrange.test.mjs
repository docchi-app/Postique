/* node --test qa/design-engine/arrange.test.mjs : placing and reading rules that need no browser. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { arrange, spotsOf, forCrop } = await server.ssrLoadModule('/src/engine/design/arrange.ts');
const { alike, takenAt } = await server.ssrLoadModule('/src/engine/design/read.ts');
const { DESIGNS } = await server.ssrLoadModule('/src/templates/designs/index.ts');
const { defaultSeq } = await server.ssrLoadModule('/src/engine/seq.ts');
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
  // A large spot tied to its words may have to show a repeat.
  if (large < 2 || large >= spots.length || spots.some((s) => s.large && s.group)) return;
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
  assert.deepEqual(of('d-new-keys').filter(Boolean), ['dining', 'bedroom', 'porch']);
});
test('look-alikes', () => assert.ok(alike(ph(1), ph(1)) && !alike(ph(1), ph(2))));
test('no face: a head is guessed when upright, the middle when wide; the photo itself is untouched', () => {
  const img = { info: { faces: [], state: 'done' } };
  assert.equal(forCrop(img, ph(1)).info.faces.length, 1);
  assert.equal(forCrop(img, ph(1, { shape: 1.5 })).bias, 'centre');
  assert.equal(img.info.faces.length, 0);
});
test('no date in a file that has none', () => assert.equal(takenAt(new Uint8Array([255, 216, 255, 225, 0, 3]).buffer), null));
