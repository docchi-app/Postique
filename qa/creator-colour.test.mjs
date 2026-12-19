// Unit tests for the Creator A modules (colour from photos, kit colours, kind guess, Today pick).
// Run: node --import ./qa/ts-resolve.mjs --test qa/creator-colour.test.mjs   (Node 22.18+ strips the types itself)
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickColour, rgbToOklch, KIND_COLOUR } from '../src/creator/colourCore.ts';

/** A 64x64 RGBA image: `parts` = [[r,g,b], share] ... filled in blocks. */
function img(parts) {
  const d = new Uint8ClampedArray(64 * 64 * 4);
  let i = 0;
  const total = parts.reduce((n, p) => n + p[1], 0);
  for (const [[r, g, b], share] of parts) {
    const n = Math.round((share / total) * 4096);
    for (let k = 0; k < n && i < 4096; k++, i++) {
      // A little deterministic grain so the cut has something to split.
      const j = (k * 7) % 9 - 4;
      d.set([r + j, g + j, b + j, 255], i * 4);
    }
  }
  while (i < 4096) (d.set([parts[0][0][0], parts[0][0][1], parts[0][0][2], 255], i * 4), i++);
  return d;
}
const hueNear = (h, t, tol = 22) => Math.min(Math.abs(h - t), 360 - Math.abs(h - t)) <= tol;

test('oklch of pure sRGB primaries', () => {
  assert.ok(hueNear(rgbToOklch(255, 0, 0).h, 29, 3));
  assert.ok(hueNear(rgbToOklch(0, 0, 255).h, 264, 3));
  assert.ok(rgbToOklch(128, 128, 128).c < 0.001);
});

test('a coloured product beats a beige background', () => {
  const beige = [225, 205, 180];
  const blue = [30, 70, 190];
  const p = pickColour([img([[beige, 70], [blue, 30]])], 'food');
  assert.equal(p.source, 'photos');
  assert.ok(hueNear(p.h, 264), 'hue ' + p.h);
  assert.ok(p.c >= 0.07 && p.c <= 0.16);
});

test('skin, beige and brown only: the kind palette', () => {
  const brown = [110, 70, 45];
  const beige = [225, 205, 180];
  const skin = [200, 150, 120];
  for (const kind of Object.keys(KIND_COLOUR)) {
    const p = pickColour([img([[brown, 40], [beige, 40], [skin, 20]])], kind);
    assert.equal(p.source, 'kind');
    assert.deepEqual({ h: p.h, c: p.c }, KIND_COLOUR[kind]);
  }
});

test('grey, white and black photos: the kind palette', () => {
  const p = pickColour([img([[[240, 240, 240], 50], [[20, 20, 20], 30], [[128, 128, 128], 20]])], 'clothes');
  assert.equal(p.source, 'kind');
});

test('a clearly coloured terracotta (outside the skin zone) wins when nothing else has chroma', () => {
  const p = pickColour([img([[[200, 90, 40], 60], [[230, 225, 215], 40]])], 'other');
  assert.equal(p.source, 'photos');
});

test('three photos blend; green leaf over beige is green', () => {
  const a = img([[[225, 205, 180], 100]]);
  const b = img([[[60, 150, 70], 50], [[225, 205, 180], 50]]);
  const c = img([[[210, 190, 170], 100]]);
  const p = pickColour([a, b, c], 'beauty');
  assert.equal(p.source, 'photos');
  assert.ok(hueNear(p.h, 142, 25), 'hue ' + p.h);
});

test('deterministic and no photos', () => {
  const a = img([[[200, 30, 60], 40], [[225, 205, 180], 60]]);
  assert.deepEqual(pickColour([a], 'food'), pickColour([a], 'food'));
  assert.equal(pickColour([], 'jewellery').source, 'kind');
});

import { guessKind, guessLang } from '../src/creator/kindGuess.ts';
test('kind and language guessed from the name', () => {
  assert.equal(guessKind('Gulmohar Bakes'), 'food');
  assert.equal(guessKind('Neel Threads'), 'clothes');
  assert.equal(guessKind('मेहर स्टूडियो'), 'beauty');
  assert.equal(guessKind('@riya.wears'), 'creator');
  assert.equal(guessKind('सोनाली स्टोर'), 'other');
  assert.equal(guessKind('सोना ज्वेलर्स'), 'jewellery');
  assert.equal(guessKind('गुलमोहर बेकरी'), 'food');
  assert.equal(guessKind('Acme'), 'other');
  assert.equal(guessKind(''), 'other');
  assert.equal(guessLang('मेहर स्टूडियो'), 'hi');
  assert.equal(guessLang('Gulmohar Bakes'), 'en');
});

import { pickToday, skipped, dayKey } from '../src/creator/todayPick.ts';
test('Today: fresh photo -> New in; skips walk the photos; 3 skips -> photo-free', () => {
  const now = new Date(2026, 11, 19, 10, 0);
  const photos = [{ id: 'a', ts: now.getTime() - 3600e3 }, { id: 'b', ts: now.getTime() - 9 * 864e5 }, { id: 'c', ts: now.getTime() - 12 * 864e5 }];
  let t = pickToday(now, photos, null);
  assert.deepEqual([t.job, t.photo.id], ['cr-newin', 'a']);
  let st = skipped(now, null, photos.length);
  t = pickToday(now, photos, st);
  assert.equal(t.photo.id, 'b');
  assert.notEqual(t.job, 'cr-newin');
  st = skipped(now, st, photos.length);
  assert.equal(pickToday(now, photos, st).photo.id, 'c');
  st = skipped(now, st, photos.length);
  t = pickToday(now, photos, st);
  assert.equal(t.photo, null);
  assert.ok(['cr-prices', 'cr-offer'].includes(t.job));
  // A new day starts again; no photos at all is photo-free; same input = same output.
  const next = new Date(2026, 11, 20, 9, 0);
  assert.equal(pickToday(next, photos, st).skips, 0);
  assert.equal(pickToday(now, [], null).photo, null);
  assert.deepEqual(pickToday(now, photos, st), pickToday(now, photos, st));
  assert.equal(dayKey(now), '2026-12-19');
});

import { kitColourFrom, hcOf } from '../src/creator/kitColour.ts';
const lum = (hex) => {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
test('kit colours: legible on every swatch for every kind palette and hue', () => {
  for (const h of [0, 8, 29, 60, 82, 110, 122, 142, 200, 268, 300, 340]) {
    for (const c of [0.07, 0.11, 0.16]) {
      const k = kitColourFrom(h, c);
      assert.ok(contrast(k.ink, k.tint) >= 12, `ink on tint h${h} c${c}`);
      assert.ok(contrast(k.ink, k.mid) >= 8, `ink on mid h${h} c${c}`);
      assert.ok(contrast(k.paper, k.deep) >= 9, `paper on deep h${h} c${c}`);
      assert.ok(contrast(k.paper, k.bold) >= 5.5, `paper on bold h${h} c${c}`);
      assert.ok(contrast(k.seed, k.tint) >= 3.5, `seed on tint h${h} c${c}`);
    }
  }
  const back = hcOf(kitColourFrom(268, 0.14));
  assert.ok(Math.abs(back.h - 268) < 3);
});
