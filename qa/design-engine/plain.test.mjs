/* A post with the plain words, saved and opened again: the same words come back. node --test qa/design-engine/plain.test.mjs */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The app's modules touch the page while they load; anything they ask of it answers with itself.
const any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : any), apply: () => any, construct: () => any });
for (const k of ['document', 'window', 'navigator', 'localStorage', 'location', 'matchMedia', 'Image', 'Path2D', 'FontFace', 'OffscreenCanvas', 'addEventListener']) Object.defineProperty(globalThis, k, { value: any, configurable: true });
Object.defineProperty(globalThis, 'location', { value: new URL('http://localhost/'), configurable: true });

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const load = (p) => server.ssrLoadModule(p);
const { decode, encode, templateOf, VERSION } = await load('/src/drafts/codec.ts');
const { plainOf } = await load('/src/engine/design/compile.ts');
const { DESIGNS } = await load('/src/templates/designs/index.ts');
const { defaultSeq, seqText } = await load('/src/engine/seq.ts');

const draftOf = (tpl, text) => ({ tpl, seq: defaultSeq(tpl.seq), raw: [], filter: 'original', strength: 70, text, accent: tpl.accents[0], watermark: true, type: {}, crop: [] });
const open = (json) => decode(json, VERSION, new Map());
const idOf = () => '';

test('plain drafts come back with their own words and name', async () => {
  const list = DESIGNS.filter((t) => t.design.plain);
  assert.equal(list.length, 9);
  for (const d of list) {
    const live = templateOf(d.id);
    const tpl = plainOf(live);
    assert.notEqual(tpl.name, tpl.design.isPlain ? '' : null);
    const seq = defaultSeq(tpl.seq);
    const en = seqText(tpl, seq, 'en');
    const [a, b] = Object.keys(en);
    for (const text of [en, { ...en, [a]: 'changed' }, { ...en, [b]: '' }, seqText(tpl, seq, 'hindi')]) {
      const json = encode(draftOf(tpl, text), idOf);
      assert.equal(JSON.parse(json).plain, true, d.id);
      const got = await open(json);
      assert.deepEqual(got.text, { ...got.text, ...text }, d.id);
      assert.equal(got.tpl, tpl);
      assert.equal(got.tpl.name, tpl.name);
    }
    // an old record has no mark: the live words, also for any key it left out
    const old = await open(JSON.stringify({ ...JSON.parse(encode(draftOf(live, {}), idOf)), text: {} }));
    assert.equal(old.tpl, live);
    for (const f of live.fields) assert.equal(old.text[f.key], f.value);
  }
});
