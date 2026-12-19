#!/usr/bin/env node
/*
 * Unit checks of B2's pure maths (no browser, no dev server): the price list's pagination (8 rows a frame, even split, whole sections where possible),
 * the band step-down (rows never set under 30 px), the Offer geometry tables (the number touches the ring, the L number clears the kicker, nothing
 * under the Reels caption line). The modules are bundled with esbuild into a temp file, like qa/beat.mjs.
 *   node qa/creator-b2-unit.mjs
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(mkdtempSync(join(tmpdir(), 'b2-')), 'b2.mjs');
await build({
  stdin: { contents: `export * from './src/templates/creator/pricesLayout'; export * from './src/templates/creator/offerLayout';`, resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error',
});
globalThis.DOMMatrix ??= class {}; // contract.ts (imported for FMT_PX) builds one at load; the maths never uses it
const B = await import(pathToFileURL(out).href);
let n = 0;
const ok = (name, fn) => (fn(), n++, console.log('ok   ' + name));

const rows = (k) => Array.from({ length: k }, (_, i) => ({ name: 'Item ' + (i + 1), price: String(100 + i) }));
const one = (k) => [{ head: '', rows: rows(k) }];

ok('paginate: ≤ 8 rows is one frame', () => {
  for (let k = 0; k <= 8; k++) assert.equal(B.paginate(one(k)).length, 1, 'rows ' + k);
});
ok('paginate: never more than 8 rows a frame, every row used once, in order', () => {
  for (let k = 1; k <= 36; k++) {
    const f = B.paginate(one(k));
    assert.equal(f.length, Math.ceil(k / 8), 'frames for ' + k);
    assert.ok(f.every((x) => x.rows <= 8), 'cap ' + k);
    assert.equal(f.reduce((a, x) => a + x.rows, 0), k);
    const names = f.flatMap((x) => x.sections.flatMap((s) => s.rows.map((r) => r.name)));
    assert.deepEqual(names, rows(k).map((r) => r.name));
  }
});
ok('paginate: rows are spread evenly (12 = 6 + 6, 9 = 5 + 4, 17 = 6 + 6 + 5)', () => {
  assert.deepEqual(B.paginate(one(12)).map((x) => x.rows), [6, 6]);
  assert.deepEqual(B.paginate(one(9)).map((x) => x.rows), [5, 4]);
  assert.deepEqual(B.paginate(one(17)).map((x) => x.rows), [6, 6, 5]);
});
ok('paginate: a section that continues on the next frame is marked, and breaks fall on section edges when one is near', () => {
  const secs = [{ head: 'A', rows: rows(5) }, { head: 'B', rows: rows(4) }, { head: 'C', rows: rows(3) }];
  const f = B.paginate(secs);
  assert.equal(f.length, 2);
  assert.deepEqual(f.map((x) => x.rows), [5, 7]);
  assert.ok(f[1].sections.every((s) => !s.cont));
  const f2 = B.paginate([{ head: 'A', rows: rows(14) }]);
  assert.equal(f2[1].sections[0].cont, true);
});
ok('rowsPerFrame: Status 8; a 4:5 post as many as set at >= 30 px text-only (the 12-item menu is one frame, in both scripts)', () => {
  assert.equal(B.rowsPerFrame({ fmt: 'status916', hi: false }), 8);
  for (const hi of [false, true]) {
    const cap = B.rowsPerFrame({ fmt: 'feed45', hi });
    assert.ok(cap >= 12, `feed cap ${hi}: ${cap}`);
    assert.ok(B.rowMetrics({ fmt: 'feed45', hi }, 'S', cap, 0, 0).fs >= 30 && B.rowMetrics({ fmt: 'feed45', hi }, 'S', cap + 1, 0, 0).fs < 30, 'cap is the last that fits');
    assert.equal(B.framesFor(one(12), { fmt: 'feed45', hi }).length, 1);
    assert.equal(B.framesFor(one(cap + 1), { fmt: 'feed45', hi }).length, 2);
    assert.equal(B.framesFor(one(12), { fmt: 'status916', hi }).length, 2);
  }
  // the 12-item K1 menu (3 headings) is one text-only frame on the post
  const menu = [{ head: 'A', rows: rows(5) }, { head: 'B', rows: rows(4) }, { head: 'C', rows: rows(3) }];
  const f = B.framesFor(menu, { fmt: 'feed45', hi: false });
  assert.equal(f.length, 1);
  assert.equal(B.bandFor({ fmt: 'feed45', hi: false }, 'L', f), 'S');
});
ok('bandFor: the band steps down L → M → none until rows set at ≥ 30 px, per format and script', () => {
  for (const fmt of ['feed45', 'status916']) for (const hi of [false, true]) for (const rowsN of [3, 5, 6, 7, 8]) {
    const frames = B.paginate(one(rowsN));
    for (const asked of ['S', 'M', 'L']) {
      const got = B.bandFor({ fmt, hi }, asked, frames);
      const order = ['S', 'M', 'L'];
      assert.ok(order.indexOf(got) <= order.indexOf(asked), 'never steps up');
      if (got !== 'S') assert.ok(B.rowMetrics({ fmt, hi }, got, rowsN, 0, 0).fs >= B.MIN_ROW_PX, `${fmt} hi=${hi} ${rowsN} rows band ${got}`);
      // and it is the largest one that fits
      const up = order[order.indexOf(got) + 1];
      if (up && order.indexOf(up) <= order.indexOf(asked)) assert.ok(B.rowMetrics({ fmt, hi }, up, rowsN, 0, 0).fs < B.MIN_ROW_PX, `${fmt} hi=${hi} ${rowsN} rows should not step down from ${up}`);
    }
  }
});
ok('rowMetrics: 8 rows of a text-only frame set at ≥ 30 px in both formats', () => {
  for (const fmt of ['feed45', 'status916']) for (const hi of [false, true]) assert.ok(B.rowMetrics({ fmt, hi }, 'S', 8, 0, 0).fs >= 30, `${fmt} ${hi}`);
});
ok('offer: at M and L the number kisses the ring (never the photo); at S it sits just above the small photo', () => {
  for (const fmt of ['feed45', 'status916', 'reel916']) for (const size of ['S', 'M', 'L']) for (const frame of B.OFFER_FRAMES) {
    const { R, glyphB } = B.offerFrameBox(fmt, size, frame);
    if (size === 'S') assert.ok(R.y - glyphB >= -30 && R.y - glyphB <= 140, `${fmt} S ${frame}: gap ${R.y - glyphB}`);
    else if (frame === 'ticket' || frame === 'stamp') assert.ok(R.y - glyphB >= 0 && R.y - glyphB <= 20, `${fmt} ${size} ${frame}: card starts ${R.y - glyphB} px under the number`);
    else {
      assert.ok(R.y <= glyphB + 1, `${fmt} ${size} ${frame}: frame starts under the number (${R.y} vs ${glyphB})`);
      assert.ok(glyphB - R.y <= 60, `${fmt} ${size} ${frame}: number overlaps the ring by ${glyphB - R.y}`);
    }
  }
});
ok('offer: the Reels cut keeps the CTA above the caption line, the L number clears the kicker', () => {
  for (const size of ['S', 'M', 'L']) {
    const r = B.offerRow('reel916', size);
    assert.ok(r.cta + 72 <= B.REEL_CAPTION_Y, `cta ${size}`);
    assert.ok(r.num + 20 >= r.kick, `number under kicker ${size}`);
  }
  assert.ok(B.offerRow('status916', 'L').numS < B.offerRow('status916', 'M').numS, 'Status L steps the number down');
  assert.ok(B.offerRow('reel916', 'L').numS < B.offerRow('reel916', 'M').numS, 'Reels L steps the number down');
});
console.log(`\n${n} groups passed`);
