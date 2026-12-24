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

test('every live design: all spots found, all photos used once, same answer twice, no soft photo biggest or on the cover', () => {
  assert.equal(DESIGNS.length, 14);
  for (const t of DESIGNS) {
    const spots = spotsOf(t, defaultSeq(t.seq));
    assert.ok(spots.length && [...spots].every(Boolean), t.id);
    const photos = Array.from({ length: spots.length + 8 }, (_, i) => ph(i, i < 4 ? soft : { shape: i % 2 ? 1.33 : 0.75 }));
    const a = arrange(spots, photos);
    assert.deepEqual(a, arrange(spots, photos));
    assert.deepEqual([...a.order, ...a.unused].sort((x, y) => x - y), photos.map((_, i) => i), t.id);
    const top = Math.max(...spots.map((s) => s.share));
    spots.forEach((s, i) => (s.slide === 0 || s.share > top - 0.01) && assert.ok(!photos[a.order[i]].soft, t.id));
  }
});
test('look-alikes go on slides apart', () => {
  const spots = [0, 1, 2, 3].map((slide) => ({ slide, share: 0.5, shape: 0.75 }));
  const { order } = arrange(spots, [ph(1), ph(1), ph(2), ph(3)]);
  assert.ok(Math.abs(order.indexOf(0) - order.indexOf(1)) > 1);
  assert.ok(alike(ph(1), ph(1)) && !alike(ph(1), ph(2)));
});
test('no face: a head is guessed when upright, the middle when wide; the photo itself is untouched', () => {
  const img = { info: { faces: [], state: 'done' } };
  assert.equal(forCrop(img, ph(1)).info.faces.length, 1);
  assert.equal(forCrop(img, ph(1, { shape: 1.5 })).bias, 'centre');
  assert.equal(img.info.faces.length, 0);
});
test('no date in a file that has none', () => assert.equal(takenAt(new Uint8Array([255, 216, 255, 225, 0, 3]).buffer), null));
