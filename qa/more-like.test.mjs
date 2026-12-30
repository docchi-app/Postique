/**
 * "More like this" (src/ui/moreLike.ts) over the real list: always six, never itself, no doubles, the Personal limit on one
 * theme, every template suggested somewhere.
 *   node --test qa/more-like.test.mjs
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const r = await build({
  stdin: {
    contents: "export { SPLIT } from './src/ui/homeSplit'; export { ABOUT } from './src/ui/templateAbout'; export * from './src/ui/moreLike'; export { pagesOf, isCarousel } from './src/engine/types';",
    resolveDir: new URL('..', import.meta.url).pathname,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  logLevel: 'error',
  define: { __APP_BUILD__: '"t"', __NATIVE_BUILD__: 'false', __NATIVE_API__: '2', __COMMIT_TIME__: '0', __PQ_TEST__: 'false' },
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.css': 'empty' },
});
const M = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

const like = (c) => ({ id: c.t.id, ...M.ABOUT[c.t.id], slides: M.isCarousel(c.t) && M.pagesOf(c.t, c.t.layouts?.[0]) > 1 });
const sides = { personal: M.SPLIT.personal.map(like), creator: M.SPLIT.creator.map(like) };

test('always six of the same side, never itself, none twice', () => {
  for (const [side, list] of Object.entries(sides))
    for (const me of list) {
      const six = M.moreLike(me, list, side === 'personal');
      assert.equal(six.length, 6, `${side} ${me.id}`);
      assert.equal(new Set(six).size, 6, `${side} ${me.id}`);
      assert.ok(!six.includes(me.id), `${side} ${me.id} suggests itself`);
      assert.ok(six.every((id) => list.some((t) => t.id === id)), `${side} ${me.id}`);
    }
});

test('Personal: at most four with the same main theme', () => {
  for (const me of sides.personal) {
    const same = M.moreLike(me, sides.personal, true).filter((id) => M.ABOUT[id].themes[0] === me.themes[0]);
    assert.ok(same.length <= 4, `${me.id}: ${same.length}`);
  }
});

test('every template is suggested somewhere', () => {
  const seen = new Set();
  for (const [side, list] of Object.entries(sides)) for (const me of list) for (const id of M.moreLike(me, list, side === 'personal')) seen.add(id);
  const never = [...sides.personal, ...sides.creator].map((t) => t.id).filter((id) => !seen.has(id));
  assert.deepEqual(never, []);
});

test('the rule itself: points, Home order for ties, the limit filled up when the list is short', () => {
  const t = (id, main, second = 'any', look = 'light', form = 'full', slides = true) => ({ id, themes: [main, second], look, form, slides });
  const me = t('me', 'trip', 'friends');
  assert.equal(M.likeness(me, t('x', 'trip')), 11);
  assert.equal(M.likeness(me, t('x', 'food', 'trip', 'dark', 'grid', false)), 4);
  assert.equal(M.likeness(me, t('x', 'friends', 'any', 'dark', 'grid', false)), 4);
  assert.equal(M.likeness(me, t('x', 'quiet', 'any', 'dark', 'grid', false)), 2);
  assert.equal(M.likeness(me, t('x', 'shop', 'any', 'dark', 'grid', false)), 0);
  const trips = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => t(id, 'trip'));
  assert.deepEqual(M.moreLike(me, [me, ...trips, t('z', 'shop')], true), ['a', 'b', 'c', 'd', 'z', 'e']);
  assert.deepEqual(M.moreLike(me, [me, ...trips, t('z', 'shop')], false), ['a', 'b', 'c', 'd', 'e', 'f']);
});
