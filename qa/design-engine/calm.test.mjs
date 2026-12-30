/* node --test qa/design-engine/calm.test.mjs : with exactly one photo the calm design comes first (D-132, features/save-and-first.md B). */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { forAny, rank, rankSteps } = await server.ssrLoadModule('/src/engine/design/rank.ts');
const { OFFERED } = await server.ssrLoadModule('/src/templates/designs/index.ts');

const CALM = ['d-right-here', 'd-look-again', 'd-round-again', 'd-round-again-b'];
const ph = (o = {}) => ({ shape: 0.75, faces: [], light: 'fine', colour: [0, 0, 0], vivid: 0, sharp: 500, soft: false, taken: null, grid: Array.from({ length: 64 }, (_, i) => Math.abs(Math.sin(i + 1))), ...o });
const shot = (o = {}) => { const r = ph(o); return { r, img: { el: {}, w: 100 * r.shape, h: 100, info: { ow: 1000 * r.shape, oh: 1000, state: 'done', refine: 'done', kind: r.faces.length ? 'face' : 'none', faces: r.faces, focus: null } } }; };
const LIST = forAny(OFFERED);
/** What the app does: the steps, with the design told early. */
const run = (photos) => { let first; const steps = rankSteps(LIST, photos, undefined, (r) => (first = r)); for (;;) { const s = steps.next(); if (s.done) return { first, all: s.value }; } };
const ids = (list) => list.map((r) => r.tpl.id);
const faulty = (r) => r.made.left.some((f) => ['cut', 'hid', 'join', 'word'].includes(f.kind));
/** Both ways of ranking give the same list, and the design told early is the one it starts with. */
function ranked(o) {
  const photos = [shot(o)];
  const { first, all } = run(photos);
  assert.equal(first.tpl.id, all[0].tpl.id, 'first is the first of the list');
  assert.deepEqual(ids(all), ids(rank(LIST, photos)), 'the steps and rank() agree');
  return all;
}

// The colour of the paper against the photo gave another order before: these are photos where it did.
const PLAIN = { black: {}, white: { colour: [250, 250, 250] }, red: { colour: [200, 30, 30] }, green: { colour: [40, 120, 60] }, wide: { shape: 1.78 }, tall: { shape: 0.46 }, face: { faces: [{ x: 0.3, y: 0.2, w: 0.3, h: 0.25 }] } };
test('one photo: Right here, Look again, Round again, Oh, and, whatever the colour and shape', () => {
  for (const [name, o] of Object.entries(PLAIN)) assert.deepEqual(ids(ranked(o)), CALM, name);
});
test('one photo, blurred or dark: every design has the same photo fault, so the order holds', () => {
  for (const o of [{ soft: true, sharp: 10 }, { light: 'dark' }, { soft: true, sharp: 10, light: 'dark', colour: [250, 250, 250] }]) {
    const all = ranked(o);
    assert.equal(new Set(all.map((r) => r.score.slice(0, 4).join())).size, 1);
    assert.ok(all[0].score[2] > 0, 'the photo fault is counted');
    assert.deepEqual(ids(all), CALM);
  }
});
test('one photo: a face fault counts for more than the order', () => {
  // A face that fills the picture: Right here cuts it, Round again does not.
  const big = ranked({ faces: [{ x: 0.05, y: 0.05, w: 0.9, h: 0.8 }] });
  assert.deepEqual(ids(big), ['d-round-again', 'd-right-here', 'd-round-again-b', 'd-look-again']);
  assert.deepEqual(big.map(faulty), [false, true, true, true]);
  // A face low and to the side of a wide photo: the words of Oh, and are on it.
  const low = ranked({ shape: 1.33, faces: [{ x: 0, y: 0.6, w: 0.3, h: 0.4 }] });
  assert.deepEqual(ids(low), CALM);
  assert.deepEqual(low.map(faulty), [false, false, false, true]);
});
