// Unit tests for the Share sheet's targets (what each button gets).
// Run: node --import ./qa/ts-resolve.mjs --test qa/creator-targets.test.mjs   (Node 22.18+ strips the types itself)
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.__NATIVE_BUILD__ = false; // Vite defines it in the app
const { targetsFor } = await import('../src/creator/share/targets.ts');

const INST = { wa: true, wab: true, ig: true };
const fmts = (onScreen, formats = ['feed45', 'status916', 'reel916']) => Object.fromEntries(targetsFor(formats, INST, onScreen).map((t) => [t.id, t.fmt]));

test('Save writes the format on screen (D-108)', () => {
  assert.equal(fmts('status916').save, 'status916');
  assert.equal(fmts('feed45').save, 'feed45');
  assert.equal(fmts('reel916').save, 'reel916');
});

test('Save falls back to the first format: none, or one the job lacks', () => {
  assert.equal(fmts(undefined).save, 'feed45');
  assert.equal(fmts('story916').save, 'feed45');
  assert.equal(fmts('reel916', ['status916', 'feed45']).save, 'status916');
});

test('the other targets keep their own format whatever is on screen', () => {
  const { save: _, ...rest } = fmts('reel916');
  assert.deepEqual(rest, { wab: 'status916', wa: 'status916', igpost: 'feed45', igstory: 'status916', igreel: 'reel916' });
});
