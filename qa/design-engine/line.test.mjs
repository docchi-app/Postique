/* node --test qa/design-engine/line.test.mjs : which line is said on a post begun with your photos (T6), and its words. */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { lineOf, lineAgain, stays } = await server.ssrLoadModule('/src/engine/design/line.ts');
const { STRINGS } = await server.ssrLoadModule('/src/i18n.ts');

const f = (...kinds) => kinds.map((kind) => ({ kind, slots: [0] }));
/** Three photos in three spots, in the order picked, nothing to say but row 12. */
const v = (o = {}) => ({ order: [0, 1, 2], unused: [], was: [], left: [], doubt: [0, 0, 0], moved: 0, lost: [], nulls: 0, over: 0, took: { late: 0 }, ...o });
const is = (o, row, n) => assert.deepEqual(lineOf(v(o)), { row, n }, JSON.stringify(o));

test('one set of values for each row, singular and plural', () => {
  is({ lost: [3] }, 1, 1);
  is({ lost: [3], nulls: 2 }, 1, 3);
  is({ over: 5 }, 2, 5);
  is({ took: { late: 1 } }, 3, 1);
  is({ took: { late: 4 } }, 3, 4);
  for (const n of [1, 3]) {
    is({ moved: n, was: f('cut') }, 4, n);
    is({ moved: n, was: f('cut', 'hid') }, 4, n);
    is({ moved: n, was: f('join') }, 5, n);
    is({ moved: n, was: f('word') }, 6, n);
    is({ moved: n, was: f('cover', 'large') }, 7, n);
    for (const was of [f('twice'), f('blur', 'next'), f('twins'), f('next', 'twins')]) is({ moved: n, was }, 8, n);
    is({ moved: n }, 9, n);
  }
  is({ unused: [3] }, 10, 1);
  is({ unused: [3, 4] }, 10, 2);
  is({ order: [0, 1, 0] }, 11, 1);
  is({ order: [0, 1, 0, 1, 0] }, 11, 2);
  is({}, 12, 0);
});

test('rows 4 to 8 only when the one reason is gone for certain', () => {
  is({ moved: 2, was: f('cut', 'join') }, 9, 2);
  is({ moved: 2, was: f('cut'), left: f('cut') }, 9, 2);
  is({ moved: 2, was: f('cut', 'hid'), left: f('hid') }, 9, 2);
  is({ moved: 2, was: f('cut'), doubt: [1, 0, 0] }, 9, 2);
  is({ moved: 2, was: f('join'), doubt: [0, 1, 0] }, 9, 2);
  is({ moved: 2, was: f('word'), doubt: [0, 0, 1] }, 9, 2);
  is({ moved: 2, was: f('cover', 'large'), left: f('large') }, 9, 2);
  is({ moved: 2, was: f('twice', 'twins'), left: f('twins') }, 9, 2);
  // A soft or dark photo moved, but what took its place is no better to look at, or is not shown big.
  is({ moved: 2, was: f('cover', 'large'), clearer: false }, 9, 2);
  is({ moved: 2, was: f('cover'), clearer: true }, 7, 2);
  // A fault of another family that stays, or a doubt of another kind, does not spoil the reason.
  is({ moved: 2, was: f('cut', 'word'), left: f('word'), doubt: [0, 1, 1] }, 4, 2);
});

test('pairs of rows: the first true one only', () => {
  is({ lost: [3], over: 2 }, 1, 1);
  // Over 20 and faces not checked: the line says both.
  assert.deepEqual(lineOf(v({ over: 2, took: { late: 3 } })), { row: 2, n: 2, late: 3 });
  assert.deepEqual(lineOf(v({ over: 2, unused: [3], took: { late: 3 } })), { row: 2, n: 2, out: 1, late: 3 });
  is({ over: 2, moved: 2, was: f('cut') }, 2, 2);
  is({ took: { late: 3 }, moved: 2, was: f('cut') }, 3, 3);
  is({ moved: 2, was: f('cut'), unused: [3] }, 10, 1);
  is({ unused: [3], order: [0, 1, 0] }, 10, 1);
  is({ moved: 2, order: [0, 1, 0] }, 11, 1);
});

test('a photo used more than once is said before any move', () => {
  for (const was of [f('cut'), f('join'), f('word'), f('cover'), f('twice'), []]) is({ moved: 4, was, order: [0, 1, 2, 0, 1] }, 11, 2);
  is({ moved: 4, order: [0, 1, 0], unused: [2] }, 10, 1);
  assert.deepEqual(lineOf(v({ over: 2, order: [0, 1, 0] })), { row: 2, n: 2 });
});

test('photos left out are said before any move', () => {
  for (const was of [f('cut'), f('join'), f('word'), f('cover'), f('twice'), []]) is({ moved: 1, was, unused: [3, 4, 5] }, 10, 3);
  // Rows 1 and 2 stay first.
  is({ lost: [3], unused: [4] }, 1, 1);
  assert.deepEqual(lineOf(v({ over: 2, unused: [4] })), { row: 2, n: 2, out: 1 });
  // Faces not checked no longer hides them.
  assert.deepEqual(lineOf(v({ took: { late: 1 }, moved: 1, unused: [4] })), { row: 10, n: 1, late: 1 });
});

test('photos left out and faces not checked: one line says both', () => {
  const both = (o, n, late) => assert.deepEqual(lineOf(v(o)), { row: 10, n, late }, JSON.stringify(o));
  both({ took: { late: 6 }, unused: [3] }, 1, 6);
  both({ took: { late: 1 }, moved: 1, was: f('cut'), unused: [3, 4] }, 2, 1);
  both({ took: { late: 2 }, unused: [3], again: true }, 1, 2);
  // Only one of the two: its own row, with no `late` on it.
  is({ unused: [3] }, 10, 1);
  is({ took: { late: 6 } }, 3, 6);
  // Rows 1 and 2 still win; row 2 carries the faces not checked.
  is({ lost: [3], took: { late: 6 }, unused: [4] }, 1, 1);
  assert.deepEqual(lineOf(v({ over: 2, took: { late: 6 }, unused: [4] })), { row: 2, n: 2, out: 1, late: 6 });
  const { en, hi } = STRINGS;
  assert.equal(en.swp.line[10](1, 6), '1 did not fit, 6 not checked for faces.');
  assert.equal(en.swp.line[10](2, 1), '2 did not fit, 1 not checked for faces.');
  assert.equal(en.swp.line[10](1), '1 photo did not fit. It is under Photos.');
  assert.equal(en.swp.line[10](2), '2 photos did not fit. They are under Photos.');
  // No new Hindi writing: the joint line is the row 10 sentence.
  for (const n of [1, 2]) assert.equal(hi.swp.line[10](n, 6), hi.swp.line[10](n));
});

test('after Arrange again the order is not spoken about', () => {
  const again = { again: true, moved: 3, was: f('cut') };
  is({ ...again, took: { late: 1 } }, 3, 1);
  is({ ...again, unused: [3] }, 10, 1);
  is({ ...again, order: [1, 0, 1] }, 11, 1);
  assert.equal(lineOf(v(again)), null);
});

test('Arrange again round to a first arrangement made by hand: the photo left out is still said', () => {
  // A photo placed by hand takes the line away: that first arrangement has none of its own.
  const hand = { first: true, order: [0, 1], unused: [2] };
  assert.deepEqual(lineAgain(hand), { row: 10, n: 1 });
  assert.equal(lineAgain({ ...hand, unused: [] }), undefined);
  // The first press after the hand: no line on screen, so nothing about faces, whatever was said before the hand.
  assert.deepEqual(lineAgain({ ...hand, first: false }), { row: 10, n: 1 });
  assert.equal(lineAgain({ ...hand, first: false, unused: [] }), undefined);
  // A line on screen carries its own count, and rows 1 and 2 stay.
  assert.deepEqual(lineAgain({ ...hand, before: { row: 10, n: 1, late: 4 } }), { row: 10, n: 1, late: 4 });
  assert.deepEqual(lineAgain({ ...hand, unused: [], before: { row: 3, n: 4 } }), { row: 3, n: 4 });
  assert.deepEqual(lineAgain({ ...hand, first: false, before: { row: 10, n: 1 } }), { row: 10, n: 1 });
  assert.deepEqual(lineAgain({ ...hand, unused: [], first: false, before: { row: 2, n: 5 } }), { row: 2, n: 5 });
  // A first arrangement with a line of its own shows that one again, row 12 included.
  assert.deepEqual(lineAgain({ ...hand, own: { row: 12, n: 0 } }), { row: 12, n: 0 });
});

test('more than 20 picked and one of the 20 left out: one line says both', () => {
  const { en, hi } = STRINGS;
  const said = (l, words = en) => words.swp.line[l.row](l.n, l.late, l.out);
  const both = lineOf(v({ over: 5, unused: [3] }));
  assert.deepEqual(both, { row: 2, n: 5, out: 1 });
  assert.equal(said(both), 'First 20 taken, 1 did not fit.');
  assert.equal(said(lineOf(v({ over: 5, unused: [3, 4] }))), 'First 20 taken, 2 did not fit.');
  // All 20 in: the line as it was.
  assert.equal(said(lineOf(v({ over: 5 }))), 'Only the first 20 photos are used.');
  // Hindi says what it said before.
  assert.equal(said(both, hi), 'सिर्फ़ पहली 20 फ़ोटो ली गई हैं।');
  // Arrange again and Another design keep the row and count the left out anew.
  const again = { first: false, before: both, order: [0, 1] };
  assert.deepEqual(lineAgain({ ...again, unused: [2, 3] }), { row: 2, n: 5, out: 2 });
  assert.deepEqual(lineAgain({ ...again, unused: [] }), { row: 2, n: 5 });
  assert.deepEqual(stays({ row: 2, n: 5 }, 3), { row: 2, n: 5, out: 3 });
  assert.deepEqual(stays({ row: 1, n: 2 }, 3), { row: 1, n: 2 });
  // Faces not checked stays said after the first 20, until a job that did check them.
  assert.deepEqual(stays({ row: 2, n: 5, late: 3 }, 1), { row: 2, n: 5, out: 1, late: 3 });
  assert.deepEqual(stays({ row: 2, n: 5, late: 3 }, 1, 0), { row: 2, n: 5, out: 1 });
  assert.deepEqual(lineAgain({ ...again, unused: [], before: { row: 2, n: 5, late: 3 } }), { row: 2, n: 5, late: 3 });
});

test('one photo and nothing else to say: no line', () => {
  assert.equal(lineOf(v({ order: [0] })), null);
  is({ order: [0], nulls: 1 }, 1, 1);
});

test('words: every row in both languages, singular and plural', () => {
  const { en, hi } = STRINGS;
  assert.equal(en.swp.line[1](1), '1 photo could not be opened.');
  assert.equal(en.swp.line[1](2), '2 photos could not be opened.');
  assert.equal(hi.swp.line[1](1), '1 फ़ोटो नहीं खुली।');
  assert.equal(hi.swp.line[1](2), '2 फ़ोटो नहीं खुलीं।');
  for (let row = 1; row <= 12; row++) {
    assert.match(hi.swp.line[row](2), /[ऀ-ॿ]/, `hi ${row}`);
    for (const n of [1, 2]) assert.ok(!/undefined|NaN/.test(en.swp.line[row](n) + hi.swp.line[row](n)));
    if (![2, 12].includes(row)) assert.ok(en.swp.line[row](1).includes('1 photo ') && en.swp.line[row](2).includes('2 photos '), `en ${row}`);
  }
  assert.deepEqual(Object.keys(hi.swp).sort(), Object.keys(en.swp).sort());
});
