#!/usr/bin/env node
/*
 * Tap targets of the wave-1 templates, with every photo spot empty (the grey "+" the editor shows once a person has added a photo
 * or two) and with samples: a tap at the middle and near the four corners of each rotated print or photo box must pick that
 * photo's slot (or one drawn on top of it), and a tap just outside its frame must not pick it. Numbers are the ones in
 * src/templates/wave1/*.ts (same style as qa/wave0-taps.mjs).
 *
 * The festive card's arches and the birthday cover's arch are tapped as the arch (`photoShape({ arch })` in src/engine/luma.ts): the middle
 * and the straight sides pick the photo; a tap in either top corner of the box, above the curve, picks nothing.
 *
 *   node qa/wave1-taps.mjs      (env URL, default http://localhost:5173; the dev server serving qa/harness.html)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());

let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
/** A point of a print in its own frame (u, v from the centre) as a point of the strip: rotate, then move. */
const at = (cx, cy, rot, u, v) => [cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot)];
const X = 360;

/**
 * Photos as [slot, cx, cy, w, h, rot, border, bottom]: the photo's box is the print minus its border (`bottom` is the foot of an
 * instant print). For a plain photo box pass border 0.
 */
async function prints(label, args, list, n) {
  for (const mode of ['ph', 'sample']) {
    const use = mode === 'ph' ? Array(n).fill('ph') : [];
    for (const [slot, cx, cy, w, h, rot, b = 8, bb = b] of list) {
      const iw = w - b * 2;
      const ih = h - b - bb;
      // The photo's own centre in the print's frame sits (b - bb) / 2 below the print's centre.
      const oy = (b - bb) / 2;
      const inner = [
        [0, oy],
        ...[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([p, q]) => [p * (iw / 2 - 8), oy + q * (ih / 2 - 8)]),
      ];
      const pts = inner.map(([u, v]) => at(cx, cy, rot, u, v));
      const got = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ ...args, use }, pts]);
      // A point may be under a later (higher) photo: that is correct; the middle must be this one.
      const ok = got.every((g, i) => g === slot || (g > slot && i !== 0));
      check(`${label} photo ${slot + 1} (${mode}): middle and corners`, got[0] === slot && ok, got.join(','));
      // Just outside the frame (past the print's edge by 10 units): never this slot.
      const out = [
        [w / 2 + 10, 0],
        [-w / 2 - 10, 0],
        [0, h / 2 + 10],
        [0, -h / 2 - 10],
      ].map(([u, v]) => at(cx, cy, rot, u, v));
      const o = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ ...args, use }, out]);
      check(
        `${label} photo ${slot + 1} (${mode}): outside the frame`,
        o.every((g) => g !== slot),
        o.join(','),
      );
    }
  }
}

// Scrapbook, 1 slide (the first three prints, drawn 16 higher than in the 3-slide look).
await prints(
  'scrapbook 1 slide',
  { id: 'w1-scrapbook', layout: 'sb-1' },
  [
    [0, 128, 176, 208, 256, -0.04],
    [1, 280, 104, 112, 136, 0.07, 8, 24],
    [2, 272, 272, 120, 112, -0.06],
  ],
  7,
);
await prints(
  'scrapbook 3 slides',
  { id: 'w1-scrapbook', layout: 'sb-3' },
  [
    [0, 128, 192, 208, 256, -0.04],
    [1, 280, 120, 112, 136, 0.07, 8, 24],
    [2, 272, 288, 120, 112, -0.06],
    [3, X + 176, 144, 288, 168, 0.025],
    [4, X + 268, 320, 128, 160, 0.06],
    [5, X + 104, 368, 144, 96, -0.05],
    [6, 2 * X + 180, 168, 232, 200, -0.03, 8, 32],
  ],
  7,
);
// Besties: the group print, and the four booth frames (the strip is tilted -0.035 around (96, 240)).
await prints('besties group', { id: 'w1-besties' }, [[4, X + 180, 192, 296, 256, 0.025, 8, 24]], 5);
{
  const FW = 104,
    FH = 76,
    SB = 8,
    STRIP_W = FW + SB * 2,
    STRIP_H = SB + 4 * FH + 3 * SB + 32;
  const list = [0, 1, 2, 3].map((i) => {
    const ly = SB + i * (FH + SB) - STRIP_H / 2 + FH / 2;
    const [cx, cy] = at(96, 240, -0.035, SB - STRIP_W / 2 + FW / 2, ly);
    return [i, cx, cy, FW, FH, -0.035, 0, 0];
  });
  await prints('besties strip frame', { id: 'w1-besties' }, list, 5);
}
// Birthday: the memory prints.
await prints(
  'birthday memory',
  { id: 'w1-birthday' },
  [
    [1, X + 180, 200, 264, 288, -0.03, 8, 40],
    [2, 2 * X + 128, 184, 184, 224, -0.06, 8, 32],
    [3, 2 * X + 240, 232, 168, 200, 0.05, 8, 32],
  ],
  5,
);
// Before / after: two plain boxes per slide (not rotated).
{
  const pw = (360 - 48 - 8) / 2;
  const list = [];
  for (let k = 0; k < 3; k++) {
    list.push([k * 2, k * X + 24 + pw / 2, 160 + 116, pw, 232, 0, 0, 0]);
    list.push([k * 2 + 1, k * X + 24 + pw + 8 + pw / 2, 160 + 116, pw, 232, 0, 0, 0]);
  }
  await prints('before/after', { id: 'w1-beforeafter', layout: 'ba-3' }, list, 6);
}
// Festive: the straight body of each arch (the lower 55%): inside picks the slot, outside does not.
for (const layout of ['lohri-1', 'lohri-3']) {
  const list =
    layout === 'lohri-1'
      ? [[0, 180, 56 + 120, 184 - 16, 240 - 20, 0, 0, 0]]
      : [
          [0, 180, 56 + 120, 184 - 16, 240 - 20, 0, 0, 0],
          [1, X + 24 + 74, 72 + 108, 148 - 16, 216 - 20, 0, 0, 0],
          [2, X + 360 - 24 - 74, 104 + 108, 148 - 16, 216 - 20, 0, 0, 0],
        ];
  for (const mode of ['ph', 'sample']) {
    const use = mode === 'ph' ? Array(3).fill('ph') : [];
    for (const [slot, cx, cy, w, h] of list) {
      const mids = [
        [cx, cy + h * 0.2],
        [cx - w / 2 + 6, cy + h * 0.3],
        [cx + w / 2 - 6, cy + h * 0.3],
        [cx, cy + h / 2 - 6],
      ];
      const got = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w1-festive', layout, use }, mids]);
      check(
        `festive ${layout} arch ${slot + 1} (${mode}): body`,
        got.every((g) => g === slot),
        got.join(','),
      );
      // The corners above the curve are empty frame and paper, not the photo; the middle of the arch's top is.
      const corners = [
        [cx - w / 2 + 3, cy - h / 2 + 3],
        [cx + w / 2 - 3, cy - h / 2 + 3],
        [cx - w / 2 + 12, cy - h / 2 + 12],
        [cx + w / 2 - 12, cy - h / 2 + 12],
      ];
      const k = (0.42 * w) / h;
      const cn = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w1-festive', layout, use }, corners]);
      check(`festive ${layout} arch ${slot + 1} (${mode}): top corners above the curve select nothing`, cn.every((g) => g !== slot), cn.join(','));
      const crown = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w1-festive', layout, use }, [[cx, cy - h / 2 + h * k * 0.5], [cx - w * 0.3, cy - h / 2 + h * k * 0.9]]]);
      check(`festive ${layout} arch ${slot + 1} (${mode}): the curve's inside (crown) selects the photo`, crown.every((g) => g === slot), crown.join(','));
      const outs = [
        [cx - w / 2 - 14, cy],
        [cx + w / 2 + 14, cy],
        [cx, cy + h / 2 + 14],
      ];
      const o = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w1-festive', layout, use }, outs]);
      check(
        `festive ${layout} arch ${slot + 1} (${mode}): outside`,
        o.every((g) => g !== slot),
        o.join(','),
      );
    }
  }
}
// Birthday cover: the arch window (104, 144, 152 x 192; the curve is a half circle 76 high).
for (const mode of ['ph', 'sample']) {
  const use = mode === 'ph' ? Array(5).fill('ph') : [];
  const [bx, by, bw, bh] = [104, 144, 152, 192];
  const k = bw / 2 / bh;
  const p = (u, v) => [bx + u * bw, by + v * bh];
  const a = { id: 'w1-birthday', use };
  const got = async (pts) => page.evaluate(([a, p]) => window.qa.hits(a, p), [a, pts]);
  const body = await got([p(0.5, 0.6), p(0.04, 0.6), p(0.96, 0.9), p(0.5, 0.98), p(0.5, k * 0.5)]);
  check(`birthday cover arch (${mode}): middle, straight sides and the crown select the photo`, body.every((g) => g === 0), body.join(','));
  const corner = await got([p(0.03, 0.03), p(0.97, 0.03), p(0.05, k * 0.4), p(0.95, k * 0.4)]);
  check(`birthday cover arch (${mode}): top corners above the curve select nothing`, corner.every((g) => g !== 0), corner.join(','));
}
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
